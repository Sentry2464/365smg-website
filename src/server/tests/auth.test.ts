import type { Database } from 'better-sqlite3'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  changePassword,
  confirmMfaSetup,
  emailCodeStatus,
  maskEmail,
  mfaMethod,
  nextStep,
  passwordLogin,
  pendingMfaSecret,
  sendEmailCode,
  sessionFromToken,
  switchToEmailCodes,
  trustDevice,
  trustedDeviceCount,
  verifyEmailCode,
  verifyMfa,
} from '../auth'
import { openDatabase } from '../core.mjs'
import { createClient, createUser, getUser, resetMfa, resetPassword, setUserDisabled } from '../store'
import { encryptSecret } from '../secrets'
import { currentStep, totpAt } from '../totp'

let db: Database
const admin = { id: 'system' }

async function newClientUser() {
  const client = createClient(db, admin, { name: 'Acme HOA', industry: 'Residential community', industryPlural: '', managerEmail: '' })
  return createUser(db, null, { email: 'pat@acme.test', name: 'Pat Lee', role: 'client', clientId: client.id })
}

const newStaffUser = () => createUser(db, null, { email: 'sam@365securitymg.com', name: 'Sam Ortiz', role: 'admin', clientId: null })

/** A sender that records the codes instead of emailing them. */
function mailbox() {
  const sent: { to: string; code: string }[] = []
  return { sent, send: async (to: string, code: string) => void sent.push({ to, code }), last: () => sent.at(-1)!.code }
}

const tokenOf = (r: { ok: boolean }) => (r as unknown as { token: string }).token

/** Walks a new client through the password change and the first emailed code. */
async function enrolClient(temp: string, box = mailbox()) {
  const login = await passwordLogin(db, 'pat@acme.test', temp)
  let c = sessionFromToken(db, tokenOf(login))!
  expect(nextStep(c)).toBe('password')
  expect(await changePassword(db, c, 'correct horse battery', 'correct horse battery')).toBeNull()
  c = sessionFromToken(db, tokenOf(login))!
  expect(nextStep(c)).toBe('mfa') // clients: no app to set up
  expect((await sendEmailCode(db, c, {}, box.send)).ok).toBe(true)
  const done = verifyEmailCode(db, sessionFromToken(db, tokenOf(login))!, box.last())
  if (!done.ok) throw new Error(done.error)
  return { token: done.token, box }
}

/** Walks a new staff member through password change and authenticator setup. */
async function enrol(email: string, temp: string) {
  const login = await passwordLogin(db, email, temp)
  if (!login.ok) throw new Error(login.error)
  let c = sessionFromToken(db, login.token)!
  expect(nextStep(c)).toBe('password')
  expect(await changePassword(db, c, 'correct horse battery', 'correct horse battery')).toBeNull()
  c = sessionFromToken(db, login.token)!
  expect(nextStep(c)).toBe('mfa-setup')
  const secret = pendingMfaSecret(db, c)
  c = sessionFromToken(db, login.token)!
  const done = confirmMfaSetup(db, c, totpAt(secret, currentStep()))
  if (!done.ok) throw new Error(done.error)
  return { secret, token: done.token }
}

beforeEach(() => {
  db = openDatabase(':memory:')
})

describe('login (staff: authenticator app)', () => {
  it('walks a new staff member through password, authenticator and code', async () => {
    const { temporaryPassword } = await newStaffUser()
    const { secret, token } = await enrol('sam@365securitymg.com', temporaryPassword)
    expect(nextStep(sessionFromToken(db, token)!)).toBe('done')

    // A later sign-in needs the password and then a fresh code.
    const again = await passwordLogin(db, 'SAM@365securitymg.com', 'correct horse battery')
    expect(again.ok).toBe(true)
    const c = sessionFromToken(db, tokenOf(again))!
    expect(nextStep(c)).toBe('mfa')
    // The code used during setup can't be replayed.
    expect(verifyMfa(db, c, totpAt(secret, currentStep())).ok).toBe(false)
    const fresh = verifyMfa(db, sessionFromToken(db, tokenOf(again))!, totpAt(secret, currentStep() + 1))
    expect(fresh.ok).toBe(true)
    expect(getUser(db, c.user.id)!.mfa_method).toBe('totp')
  })

  it('stores the authenticator secret encrypted', async () => {
    const { temporaryPassword } = await newStaffUser()
    const { secret } = await enrol('sam@365securitymg.com', temporaryPassword)
    const stored = getUser(db, (db.prepare('SELECT id FROM users').get() as { id: string }).id)!.totp_secret!
    expect(stored.startsWith('v1.')).toBe(true)
    expect(stored).not.toContain(secret)
  })

  it('can’t send itself email codes', async () => {
    const { temporaryPassword } = await newStaffUser()
    await enrol('sam@365securitymg.com', temporaryPassword)
    const c = sessionFromToken(db, tokenOf(await passwordLogin(db, 'sam@365securitymg.com', 'correct horse battery')))!
    expect((await sendEmailCode(db, c, {}, mailbox().send)).ok).toBe(false)
  })
})

describe('login (clients: code by email)', () => {
  it('signs a new client in with a code by email, no app needed', async () => {
    const { temporaryPassword, user } = await newClientUser()
    const { token, box } = await enrolClient(temporaryPassword)
    expect(nextStep(sessionFromToken(db, token)!)).toBe('done')
    expect(box.sent).toEqual([{ to: 'pat@acme.test', code: expect.stringMatching(/^\d{6}$/) }])
    expect(getUser(db, user.id)!.mfa_method).toBe('email')
    // Only a keyed hash of the code is kept.
    expect(JSON.stringify(db.prepare('SELECT * FROM email_codes').all())).not.toContain(box.last())
  })

  it('makes each code work once, for 10 minutes, and five tries', async () => {
    const { temporaryPassword } = await newClientUser()
    const { box } = await enrolClient(temporaryPassword)
    const login = async () => sessionFromToken(db, tokenOf(await passwordLogin(db, 'pat@acme.test', 'correct horse battery')))!

    // Used once: the same code again fails.
    const c = await login()
    const used = box.last()
    expect(verifyEmailCode(db, c, used).ok).toBe(false)

    // Expired after 10 minutes.
    db.prepare('UPDATE email_codes SET sent_at = ?').run(new Date(Date.now() - 60_000).toISOString())
    expect((await sendEmailCode(db, c, {}, box.send)).ok).toBe(true)
    db.prepare('UPDATE email_codes SET expires_at = ?').run(new Date(Date.now() - 1000).toISOString())
    expect(verifyEmailCode(db, c, box.last())).toEqual({ ok: false, error: expect.stringMatching(/expired/) })

    // Five wrong tries cancel the code, even if the right one comes next.
    db.prepare('UPDATE email_codes SET sent_at = ?').run(new Date(Date.now() - 60_000).toISOString())
    expect((await sendEmailCode(db, c, {}, box.send)).ok).toBe(true)
    const right = box.last()
    const wrong = right === '000000' ? '111111' : '000000'
    for (let i = 0; i < 4; i++) expect(verifyEmailCode(db, c, wrong).ok).toBe(false)
    expect(verifyEmailCode(db, c, wrong).ok).toBe(false)
    expect(verifyEmailCode(db, c, right)).toEqual({ ok: false, error: expect.stringMatching(/expired|Too many/) })
  })

  it('limits how often codes are sent', async () => {
    const { temporaryPassword } = await newClientUser()
    const { box } = await enrolClient(temporaryPassword)
    const c = sessionFromToken(db, tokenOf(await passwordLogin(db, 'pat@acme.test', 'correct horse battery')))!
    const age = (s: number) => db.prepare('UPDATE email_codes SET sent_at = ?').run(new Date(Date.now() - s * 1000).toISOString())
    db.prepare('DELETE FROM email_codes').run()
    expect((await sendEmailCode(db, c, {}, box.send)).ok).toBe(true)
    // Again at once: refused, but the automatic send after the password is quietly fine.
    expect(await sendEmailCode(db, c, {}, box.send)).toEqual({ ok: false, error: expect.stringMatching(/just sent/) })
    const before = box.sent.length
    expect((await sendEmailCode(db, c, {}, box.send, { quiet: true })).ok).toBe(true)
    expect(box.sent.length).toBe(before)
    // Five an hour.
    for (let i = 0; i < 4; i++) {
      age(60)
      expect((await sendEmailCode(db, c, {}, box.send)).ok).toBe(true)
    }
    age(60)
    expect(await sendEmailCode(db, c, {}, box.send)).toEqual({ ok: false, error: expect.stringMatching(/Too many codes/) })
    expect(emailCodeStatus(db, c.user.id)).not.toBeNull()
  })

  it('says so when the email can’t be sent, and keeps no code', async () => {
    const { temporaryPassword } = await newClientUser()
    const login = await passwordLogin(db, 'pat@acme.test', temporaryPassword)
    await changePassword(db, sessionFromToken(db, tokenOf(login))!, 'correct horse battery', 'correct horse battery')
    const failing = async () => {
      throw new Error('Graph down')
    }
    const r = await sendEmailCode(db, sessionFromToken(db, tokenOf(login))!, {}, failing)
    expect(r).toEqual({ ok: false, error: expect.stringMatching(/couldn’t send/) })
    expect(db.prepare('SELECT COUNT(*) AS n FROM email_codes').get()).toEqual({ n: 0 })
  })

  it('counts wrong codes toward the account lockout', async () => {
    const { temporaryPassword } = await newClientUser()
    const { box } = await enrolClient(temporaryPassword)
    const c = sessionFromToken(db, tokenOf(await passwordLogin(db, 'pat@acme.test', 'correct horse battery')))!
    db.prepare('DELETE FROM email_codes').run()
    await sendEmailCode(db, c, {}, box.send)
    const wrong = box.last() === '000000' ? '111111' : '000000'
    for (let i = 0; i < 5; i++) verifyEmailCode(db, c, wrong)
    expect(getUser(db, c.user.id)!.locked_until).not.toBeNull()
  })

  it('masks the address on the code page', () => {
    expect(maskEmail('pat@acme.test')).toBe('pa*@acme.test')
    expect(maskEmail('jorge.smith@365securitymg.com')).toBe('jo***@365securitymg.com')
  })

  it('keeps an existing authenticator app for clients until they switch to email', async () => {
    const { temporaryPassword, user } = await newClientUser()
    await enrolClient(temporaryPassword)
    // A client who set up the app before email codes existed.
    db.prepare(`UPDATE users SET mfa_method = 'totp', totp_secret = ?, totp_enabled_at = ? WHERE id = ?`).run(
      encryptSecret('JBSWY3DPEHPK3PXP'),
      new Date().toISOString(),
      user.id,
    )
    const c = sessionFromToken(db, tokenOf(await passwordLogin(db, 'pat@acme.test', 'correct horse battery')))!
    expect(mfaMethod(c.user)).toBe('totp')
    expect(verifyMfa(db, c, totpAt('JBSWY3DPEHPK3PXP', currentStep())).ok).toBe(true)
    switchToEmailCodes(db, c)
    expect(getUser(db, user.id)).toMatchObject({ mfa_method: 'email', totp_secret: null, totp_enabled_at: null })
  })
})

describe('remembered devices', () => {
  it('skips the second step on a remembered device: 30 days for clients, 7 for staff', async () => {
    const { temporaryPassword, user } = await newClientUser()
    await enrolClient(temporaryPassword)
    const { token, maxAgeSeconds } = trustDevice(db, user, {})
    expect(maxAgeSeconds).toBe(30 * 86_400)
    const login = await passwordLogin(db, 'pat@acme.test', 'correct horse battery', {}, token)
    expect(nextStep(sessionFromToken(db, tokenOf(login))!)).toBe('done')
    // Without it, or with a made-up one, the code is still needed.
    for (const t of [undefined, 'made-up']) {
      const plain = await passwordLogin(db, 'pat@acme.test', 'correct horse battery', {}, t)
      expect(nextStep(sessionFromToken(db, tokenOf(plain))!)).toBe('mfa')
    }
    // The password is still checked.
    expect((await passwordLogin(db, 'pat@acme.test', 'wrong password', {}, token)).ok).toBe(false)

    const staff = await newStaffUser()
    expect(trustDevice(db, staff.user, {}).maxAgeSeconds).toBe(7 * 86_400)
  })

  it('belongs to one person, expires, and is forgotten on a password change or reset', async () => {
    const { temporaryPassword, user } = await newClientUser()
    await enrolClient(temporaryPassword)
    const staff = await newStaffUser()
    await enrol('sam@365securitymg.com', staff.temporaryPassword)
    const theirs = trustDevice(db, staff.user, {}).token
    const other = await passwordLogin(db, 'pat@acme.test', 'correct horse battery', {}, theirs)
    expect(nextStep(sessionFromToken(db, tokenOf(other))!)).toBe('mfa')

    const mine = trustDevice(db, user, {}).token
    db.prepare('UPDATE trusted_devices SET expires_at = ? WHERE user_id = ?').run(new Date(Date.now() - 1000).toISOString(), user.id)
    const expired = await passwordLogin(db, 'pat@acme.test', 'correct horse battery', {}, mine)
    expect(nextStep(sessionFromToken(db, tokenOf(expired))!)).toBe('mfa')

    trustDevice(db, user, {})
    expect(trustedDeviceCount(db, user.id)).toBe(1)
    await resetPassword(db, admin, user.id)
    expect(trustedDeviceCount(db, user.id)).toBe(0)
  })

  it('doesn’t skip the new-password step', async () => {
    const { temporaryPassword, user } = await newClientUser()
    await enrolClient(temporaryPassword)
    const { token } = trustDevice(db, user, {})
    const temp = await resetPassword(db, admin, user.id) // also forgets devices
    const t2 = trustDevice(db, user, {}).token
    const login = await passwordLogin(db, 'pat@acme.test', temp, {}, t2)
    expect(nextStep(sessionFromToken(db, tokenOf(login))!)).toBe('password')
    expect(token).not.toBe(t2)
  })
})

describe('account safety', () => {
  it('rejects wrong passwords with one message and locks after five', async () => {
    const { temporaryPassword } = await newClientUser()
    const unknown = await passwordLogin(db, 'nobody@acme.test', 'x')
    const wrong = await passwordLogin(db, 'pat@acme.test', 'x')
    expect(unknown).toEqual(wrong)
    for (let i = 0; i < 4; i++) await passwordLogin(db, 'pat@acme.test', 'x')
    const locked = await passwordLogin(db, 'pat@acme.test', temporaryPassword)
    expect(locked.ok).toBe(false)
    expect((locked as { error: string }).error).toMatch(/Too many attempts/)
    // A wrong password on a locked account looks like any other wrong password.
    expect(await passwordLogin(db, 'pat@acme.test', 'x')).toEqual(unknown)
  })

  it('counts parallel wrong passwords, so they can’t get around the lockout', async () => {
    const { temporaryPassword } = await newClientUser()
    await Promise.all(Array.from({ length: 5 }, () => passwordLogin(db, 'pat@acme.test', 'x')))
    const after = await passwordLogin(db, 'pat@acme.test', temporaryPassword)
    expect((after as { error: string }).error).toMatch(/Too many attempts/)
  })

  it('resets every sign-in method and ends sessions; disabling ends sessions too', async () => {
    const { temporaryPassword, user } = await newClientUser()
    const { token } = await enrolClient(temporaryPassword)
    trustDevice(db, user, {})
    db.prepare(`INSERT INTO passkeys (id, user_id, public_key, created_at) VALUES ('pk1', ?, 'x', ?)`).run(user.id, new Date().toISOString())
    resetMfa(db, admin, user.id)
    expect(sessionFromToken(db, token)).toBeNull()
    expect(trustedDeviceCount(db, user.id)).toBe(0)
    expect(db.prepare('SELECT COUNT(*) AS n FROM passkeys').get()).toEqual({ n: 0 })
    // A client goes back to codes by email.
    const login = await passwordLogin(db, 'pat@acme.test', 'correct horse battery')
    expect(nextStep(sessionFromToken(db, tokenOf(login))!)).toBe('mfa')
    setUserDisabled(db, admin, user.id, true)
    expect(sessionFromToken(db, tokenOf(login))).toBeNull()
    expect((await passwordLogin(db, 'pat@acme.test', 'correct horse battery')).ok).toBe(false)

    // A staff member sets up the app again.
    const staff = await newStaffUser()
    await enrol('sam@365securitymg.com', staff.temporaryPassword)
    resetMfa(db, admin, staff.user.id)
    const s = await passwordLogin(db, 'sam@365securitymg.com', 'correct horse battery')
    expect(nextStep(sessionFromToken(db, tokenOf(s))!)).toBe('mfa-setup')
  })

  it('refuses weak or unchanged passwords', async () => {
    const { temporaryPassword } = await newClientUser()
    const login = await passwordLogin(db, 'pat@acme.test', temporaryPassword)
    const c = sessionFromToken(db, tokenOf(login))!
    expect(await changePassword(db, c, 'short', 'short')).toMatch(/at least/)
    expect(await changePassword(db, c, 'pat-is-great-1234', 'pat-is-great-1234')).toMatch(/email name/)
    expect(await changePassword(db, c, temporaryPassword, temporaryPassword)).toMatch(/different/)
    expect(await changePassword(db, c, 'correct horse battery', 'nope')).toMatch(/match/)
  })
})
