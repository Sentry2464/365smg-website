import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto'
import type { Database } from 'better-sqlite3'
import { audit, hashPassword, verifyPassword } from './core.mjs'
import { decryptSecret, encryptSecret, keyedHash } from './secrets'
import { findUserByEmail, getUser, type UserRow } from './store'
import { newTotpSecret, verifyTotp } from './totp'

// Login: password, then (first time) a new password, then a second step:
//   - clients: a 6-digit code emailed to them (or an authenticator app, if they set one up);
//   - staff: an authenticator app (set up at their first sign-in).
// "Remember this device" skips the second step on that browser for 30 days (clients) or
// 7 days (staff). A passkey (Face ID, fingerprint, Windows Hello; passkeys.ts) signs in
// in one step. A session only counts as signed in once mfa_passed = 1.

const MAX_FAILURES = 5
const LOCK_MINUTES = 15
const PENDING_MINUTES = 15 // a session that has only passed the password step
const SESSION_HOURS = 12 // absolute lifetime after the code step
const IDLE_HOURS = 2
export const MIN_PASSWORD_LENGTH = 12
const CODE_MINUTES = 10 // an emailed code works this long, once
const CODE_TRIES = 5 // wrong entries before an emailed code is cancelled
const RESEND_SECONDS = 30
const SENDS_PER_HOUR = 5

/** How long "remember this device" lasts: shorter for staff, who see every client. */
export const trustDays = (user: Pick<UserRow, 'role'>) =>
  user.role === 'client'
    ? Number(process.env.SMG_TRUST_DAYS_CLIENT) || 30
    : Number(process.env.SMG_TRUST_DAYS_STAFF) || 7

type Meta = { ip?: string | null; ua?: string | null }

/** The user's second step: 'totp', 'email', or null for staff who haven't set up the app yet. */
export function mfaMethod(user: Pick<UserRow, 'mfa_method' | 'totp_enabled_at' | 'role'>): 'totp' | 'email' | null {
  if (user.mfa_method) return user.mfa_method
  if (user.totp_enabled_at) return 'totp'
  return user.role === 'client' ? 'email' : null
}

export interface SessionRow {
  token_hash: string
  user_id: string
  mfa_passed: number
  created_at: string
  last_seen_at: string
  expires_at: string
}

export interface Current {
  session: SessionRow
  user: UserRow
}

export type Step = 'password' | 'mfa-setup' | 'mfa' | 'done'

const iso = (d: Date) => d.toISOString()
const minutesFromNow = (m: number) => iso(new Date(Date.now() + m * 60_000))
const hashToken = (token: string) => createHash('sha256').update(token).digest('hex')

// A real hash to compare against when the email is unknown, so timing doesn't reveal which emails exist.
let dummyHash: Promise<string> | null = null

export function nextStep(c: Current): Step {
  if (c.user.must_change_password) return 'password'
  if (mfaMethod(c.user) === null) return 'mfa-setup'
  if (!c.session.mfa_passed) return 'mfa'
  return 'done'
}

function createSession(db: Database, userId: string, mfaPassed: boolean, meta: { ip?: string | null; ua?: string | null }) {
  const token = randomBytes(32).toString('base64url')
  const now = new Date()
  db.prepare(
    `INSERT INTO sessions (token_hash, user_id, mfa_passed, created_at, last_seen_at, expires_at, ip, user_agent)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    hashToken(token),
    userId,
    mfaPassed ? 1 : 0,
    iso(now),
    iso(now),
    mfaPassed ? minutesFromNow(SESSION_HOURS * 60) : minutesFromNow(PENDING_MINUTES),
    meta.ip ?? null,
    meta.ua?.slice(0, 300) ?? null,
  )
  return token
}

function recordFailure(db: Database, user: UserRow, action: string, ip?: string | null) {
  // Count in the database, not from the row read before the (async) password check, so
  // parallel guesses each count.
  const { failed_logins } = db
    .prepare('UPDATE users SET failed_logins = failed_logins + 1 WHERE id = ? RETURNING failed_logins')
    .get(user.id) as { failed_logins: number }
  if (failed_logins >= MAX_FAILURES) {
    db.prepare('UPDATE users SET failed_logins = 0, locked_until = ? WHERE id = ?').run(minutesFromNow(LOCK_MINUTES), user.id)
    audit(db, { actorId: user.id, clientId: user.client_id, action: 'login.locked', ip })
  }
  audit(db, { actorId: user.id, clientId: user.client_id, action, ip })
}

const isLocked = (user: UserRow) => !!user.locked_until && user.locked_until > iso(new Date())

export const LOCKED_MESSAGE = `Too many attempts. Try again in ${LOCK_MINUTES} minutes or call the 24/7 operations line.`

export async function passwordLogin(
  db: Database,
  email: string,
  password: string,
  meta: Meta = {},
  /** The browser's "remember this device" token, if it has one. */
  trustedToken?: string | null,
): Promise<{ ok: true; token: string } | { ok: false; error: string }> {
  const generic = { ok: false as const, error: 'That email and password don’t match. Check them and try again.' }
  const user = findUserByEmail(db, email)
  if (!user || user.disabled_at) {
    dummyHash ??= hashPassword('not-a-real-password')
    await verifyPassword(password, await dummyHash)
    audit(db, { action: 'login.unknown_email', ip: meta.ip, detail: { email: email.slice(0, 200) } })
    return generic
  }
  const passwordOk = await verifyPassword(password, user.password_hash)
  // Re-read after the slow hash: a parallel attempt may have locked the account meanwhile.
  // Only someone who knows the password learns that it's locked, so the message doesn't
  // reveal which emails have accounts.
  if (isLocked(getUser(db, user.id) ?? user)) {
    audit(db, { actorId: user.id, clientId: user.client_id, action: 'login.while_locked', ip: meta.ip })
    return passwordOk ? { ok: false, error: LOCKED_MESSAGE } : generic
  }
  if (!passwordOk) {
    recordFailure(db, user, 'login.bad_password', meta.ip)
    return generic
  }
  db.prepare('UPDATE users SET failed_logins = 0, locked_until = NULL WHERE id = ?').run(user.id)
  // A remembered device skips the second step (not while a new password is still due).
  if (!user.must_change_password && mfaMethod(user) && trustedToken && isTrusted(db, user.id, trustedToken)) {
    db.prepare('UPDATE users SET last_login_at = ? WHERE id = ?').run(iso(new Date()), user.id)
    audit(db, { actorId: user.id, clientId: user.client_id, action: 'login.trusted_device', ip: meta.ip })
    return { ok: true, token: createSession(db, user.id, true, meta) }
  }
  audit(db, { actorId: user.id, clientId: user.client_id, action: 'login.password_ok', ip: meta.ip })
  return { ok: true, token: createSession(db, user.id, false, meta) }
}

export function sessionFromToken(db: Database, token: string | undefined | null): Current | null {
  if (!token) return null
  const session = db.prepare('SELECT * FROM sessions WHERE token_hash = ?').get(hashToken(token)) as SessionRow | undefined
  if (!session) return null
  const now = new Date()
  const idleLimit = iso(new Date(now.getTime() - IDLE_HOURS * 3_600_000))
  if (session.expires_at <= iso(now) || session.last_seen_at <= idleLimit) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(session.token_hash)
    return null
  }
  const user = getUser(db, session.user_id)
  if (!user || user.disabled_at) return null
  if (now.getTime() - Date.parse(session.last_seen_at) > 60_000) {
    db.prepare('UPDATE sessions SET last_seen_at = ? WHERE token_hash = ?').run(iso(now), session.token_hash)
  }
  return { session, user }
}

export function endSession(db: Database, token: string | undefined | null) {
  if (token) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashToken(token))
}

export function passwordProblem(password: string, c: Current) {
  if (password.length < MIN_PASSWORD_LENGTH) return `Use at least ${MIN_PASSWORD_LENGTH} characters.`
  if (password.toLowerCase().includes(c.user.email.split('@')[0].toLowerCase())) return 'Don’t include your email name in the password.'
  return null
}

export async function changePassword(db: Database, c: Current, password: string, confirm: string, ip?: string | null) {
  if (password !== confirm) return 'The two passwords don’t match.'
  const problem = passwordProblem(password, c)
  if (problem) return problem
  if (await verifyPassword(password, c.user.password_hash)) return 'Choose a password different from the temporary one.'
  db.prepare('UPDATE users SET password_hash = ?, must_change_password = 0 WHERE id = ?').run(await hashPassword(password), c.user.id)
  // Sign out other devices, and forget remembered ones.
  db.prepare('DELETE FROM sessions WHERE user_id = ? AND token_hash != ?').run(c.user.id, c.session.token_hash)
  forgetDevices(db, c.user.id)
  audit(db, { actorId: c.user.id, clientId: c.user.client_id, action: 'user.change_password', ip })
  return null
}

/** Returns the pending authenticator secret, creating one if needed. */
export function pendingMfaSecret(db: Database, c: Current) {
  if (c.user.totp_enabled_at) throw new Error('two-step login is already set up')
  if (c.user.totp_secret) return decryptSecret(c.user.totp_secret)
  const secret = newTotpSecret()
  db.prepare('UPDATE users SET totp_secret = ? WHERE id = ?').run(encryptSecret(secret), c.user.id)
  return secret
}

function passMfa(db: Database, c: Current, step: number | null, meta: Meta, how: string) {
  const now = iso(new Date())
  db.prepare(
    'UPDATE users SET totp_last_step = COALESCE(?, totp_last_step), failed_logins = 0, last_login_at = ? WHERE id = ?',
  ).run(step, now, c.user.id)
  // New token after the second factor, so a token seen before sign-in is worthless.
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(c.session.token_hash)
  audit(db, { actorId: c.user.id, clientId: c.user.client_id, action: 'login.success', ip: meta.ip, detail: { how } })
  return createSession(db, c.user.id, true, meta)
}

/** A signed-in session for a user who proved both factors at once (a passkey). */
export function sessionForPasskey(db: Database, user: UserRow, meta: Meta) {
  db.prepare('UPDATE users SET failed_logins = 0, locked_until = NULL, last_login_at = ? WHERE id = ?').run(iso(new Date()), user.id)
  audit(db, { actorId: user.id, clientId: user.client_id, action: 'login.success', ip: meta.ip, detail: { how: 'passkey' } })
  return createSession(db, user.id, true, meta)
}

export { isLocked }

export function confirmMfaSetup(
  db: Database,
  c: Current,
  code: string,
  meta: { ip?: string | null; ua?: string | null } = {},
): { ok: true; token: string } | { ok: false; error: string } {
  if (c.user.totp_enabled_at || !c.user.totp_secret) return { ok: false, error: 'Start the setup again.' }
  const step = verifyTotp(decryptSecret(c.user.totp_secret), code, null)
  if (step == null) return { ok: false, error: 'That code didn’t work. Check the time on your phone and enter the newest code.' }
  db.prepare(`UPDATE users SET totp_enabled_at = ?, mfa_method = 'totp' WHERE id = ?`).run(iso(new Date()), c.user.id)
  audit(db, { actorId: c.user.id, clientId: c.user.client_id, action: 'user.enable_mfa', ip: meta.ip })
  return { ok: true, token: passMfa(db, c, step, meta, 'totp') }
}

export function verifyMfa(
  db: Database,
  c: Current,
  code: string,
  meta: { ip?: string | null; ua?: string | null } = {},
): { ok: true; token: string } | { ok: false; error: string } {
  if (isLocked(c.user)) return { ok: false, error: LOCKED_MESSAGE }
  if (mfaMethod(c.user) !== 'totp' || !c.user.totp_secret) return { ok: false, error: 'Two-step login isn’t set up.' }
  const step = verifyTotp(decryptSecret(c.user.totp_secret), code, c.user.totp_last_step)
  if (step == null) {
    recordFailure(db, c.user, 'login.bad_code', meta.ip)
    return { ok: false, error: 'That code didn’t work. Enter the newest 6-digit code from your authenticator app.' }
  }
  return { ok: true, token: passMfa(db, c, step, meta, 'totp') }
}

// ---------- codes by email ----------

const codeHash = (userId: string, code: string) => keyedHash('email-code', `${userId}:${code}`)

interface EmailCodeRow {
  code_hash: string
  expires_at: string
  attempts: number
  sent_at: string
  window_start: string
  window_sends: number
}

/** "pa***@acme.com": enough to recognise the address on the code page. */
export function maskEmail(email: string) {
  const [name, domain] = email.split('@')
  return `${name.slice(0, 2)}${'*'.repeat(Math.max(1, Math.min(3, name.length - 2)))}@${domain}`
}

/** Whether a live code was sent, and when, for the code page. */
export function emailCodeStatus(db: Database, userId: string) {
  const row = db.prepare('SELECT * FROM email_codes WHERE user_id = ?').get(userId) as EmailCodeRow | undefined
  return row && row.expires_at > iso(new Date()) && row.attempts < CODE_TRIES ? { sentAt: row.sent_at } : null
}

/**
 * Emails a fresh 6-digit code (replacing any earlier one). At most one every 30 seconds and
 * five an hour. `quiet` (the automatic send after the password) skips a code sent moments ago.
 */
export async function sendEmailCode(
  db: Database,
  c: Current,
  meta: Meta,
  send: (to: string, code: string, minutes: number) => Promise<void>,
  { quiet = false }: { quiet?: boolean } = {},
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (mfaMethod(c.user) !== 'email') return { ok: false, error: 'Your account uses an authenticator app.' }
  const now = new Date()
  const row = db.prepare('SELECT * FROM email_codes WHERE user_id = ?').get(c.user.id) as EmailCodeRow | undefined
  if (row && now.getTime() - Date.parse(row.sent_at) < RESEND_SECONDS * 1000) {
    return quiet ? { ok: true } : { ok: false, error: 'We just sent a code. Give it a minute to arrive before asking for another.' }
  }
  const inWindow = row && now.getTime() - Date.parse(row.window_start) < 3_600_000
  if (inWindow && row.window_sends >= SENDS_PER_HOUR) {
    return { ok: false, error: 'Too many codes requested. Try again in an hour, or call the 24/7 operations line.' }
  }
  const code = String(randomInt(0, 1_000_000)).padStart(6, '0')
  db.prepare(
    `INSERT INTO email_codes (user_id, code_hash, expires_at, attempts, sent_at, window_start, window_sends)
     VALUES (@user, @hash, @expires, 0, @now, @window, @sends)
     ON CONFLICT(user_id) DO UPDATE SET code_hash = @hash, expires_at = @expires, attempts = 0, sent_at = @now,
       window_start = @window, window_sends = @sends`,
  ).run({
    user: c.user.id,
    hash: codeHash(c.user.id, code),
    expires: iso(new Date(now.getTime() + CODE_MINUTES * 60_000)),
    now: iso(now),
    window: inWindow ? row.window_start : iso(now),
    sends: inWindow ? row.window_sends + 1 : 1,
  })
  try {
    await send(c.user.email, code, CODE_MINUTES)
  } catch (err) {
    db.prepare('DELETE FROM email_codes WHERE user_id = ?').run(c.user.id)
    console.error('[auth] sign-in code email failed:', err instanceof Error ? err.message : err)
    return { ok: false, error: 'We couldn’t send the email just now. Try again shortly, or call the 24/7 operations line.' }
  }
  audit(db, { actorId: c.user.id, clientId: c.user.client_id, action: 'login.email_code_sent', ip: meta.ip })
  return { ok: true }
}

export function verifyEmailCode(
  db: Database,
  c: Current,
  code: string,
  meta: Meta = {},
): { ok: true; token: string } | { ok: false; error: string } {
  if (isLocked(c.user)) return { ok: false, error: LOCKED_MESSAGE }
  if (mfaMethod(c.user) !== 'email') return { ok: false, error: 'Your account uses an authenticator app.' }
  const row = db.prepare('SELECT * FROM email_codes WHERE user_id = ?').get(c.user.id) as EmailCodeRow | undefined
  if (!row || row.expires_at <= iso(new Date()) || row.attempts >= CODE_TRIES) {
    return { ok: false, error: 'That code has expired. Send yourself a new one.' }
  }
  const given = codeHash(c.user.id, code.replace(/\s/g, ''))
  if (!timingSafeEqual(Buffer.from(given), Buffer.from(row.code_hash))) {
    db.prepare('UPDATE email_codes SET attempts = attempts + 1 WHERE user_id = ?').run(c.user.id)
    recordFailure(db, c.user, 'login.bad_email_code', meta.ip)
    return { ok: false, error: 'That code didn’t match. Check the newest email from us and try again.' }
  }
  db.prepare('DELETE FROM email_codes WHERE user_id = ?').run(c.user.id) // works once
  if (!c.user.mfa_method) db.prepare(`UPDATE users SET mfa_method = 'email' WHERE id = ?`).run(c.user.id)
  return { ok: true, token: passMfa(db, c, null, meta, 'email') }
}

/** A client who set up an authenticator app switches to codes by email (staff keep the app). */
export function switchToEmailCodes(db: Database, c: Current, meta: Meta = {}) {
  if (c.user.role !== 'client') throw new Error('staff accounts keep the authenticator app')
  db.prepare(
    `UPDATE users SET mfa_method = 'email', totp_secret = NULL, totp_enabled_at = NULL, totp_last_step = NULL WHERE id = ?`,
  ).run(c.user.id)
  audit(db, { actorId: c.user.id, clientId: c.user.client_id, action: 'user.mfa_email', ip: meta.ip })
}

// ---------- remembered devices ----------

const deviceHash = (token: string) => keyedHash('trusted-device', token)

/** Remembers this browser for the user; returns the cookie value and its lifetime. */
export function trustDevice(db: Database, user: Pick<UserRow, 'id' | 'role' | 'client_id'>, meta: Meta) {
  const token = randomBytes(32).toString('base64url')
  const now = new Date()
  const days = trustDays(user)
  db.prepare(
    `INSERT INTO trusted_devices (token_hash, user_id, created_at, expires_at, ip, user_agent) VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(deviceHash(token), user.id, iso(now), iso(new Date(now.getTime() + days * 86_400_000)), meta.ip ?? null, meta.ua?.slice(0, 300) ?? null)
  audit(db, { actorId: user.id, clientId: user.client_id, action: 'user.trust_device', ip: meta.ip, detail: { days } })
  return { token, maxAgeSeconds: days * 86_400 }
}

function isTrusted(db: Database, userId: string, token: string) {
  const row = db.prepare('SELECT user_id, expires_at FROM trusted_devices WHERE token_hash = ?').get(deviceHash(token)) as
    | { user_id: string; expires_at: string }
    | undefined
  if (!row || row.user_id !== userId) return false
  if (row.expires_at <= iso(new Date())) {
    db.prepare('DELETE FROM trusted_devices WHERE token_hash = ?').run(deviceHash(token))
    return false
  }
  db.prepare('UPDATE trusted_devices SET last_used_at = ? WHERE token_hash = ?').run(iso(new Date()), deviceHash(token))
  return true
}

export function forgetDevices(db: Database, userId: string) {
  db.prepare('DELETE FROM trusted_devices WHERE user_id = ?').run(userId)
}

export const trustedDeviceCount = (db: Database, userId: string) =>
  (db.prepare('SELECT COUNT(*) AS n FROM trusted_devices WHERE user_id = ? AND expires_at > ?').get(userId, iso(new Date())) as {
    n: number
  }).n
