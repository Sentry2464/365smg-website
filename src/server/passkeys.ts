import { randomBytes } from 'node:crypto'
import type { Database } from 'better-sqlite3'
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
  type AuthenticationResponseJSON,
  type RegistrationResponseJSON,
} from '@simplewebauthn/server'
import { isoBase64URL, isoUint8Array } from '@simplewebauthn/server/helpers'
import { isLocked, LOCKED_MESSAGE, sessionForPasskey, type Current } from './auth'
import { audit } from './core.mjs'
import { getUser } from './store'

// Passkeys (WebAuthn): Face ID, fingerprint or Windows Hello on the person's own device.
// A passkey is both factors at once: something you have (the device) and something you are
// or know (the biometric or device PIN, required here). Discoverable, so sign-in needs no
// email first. SMG_PASSKEYS=0 turns them off; codes by email and the app keep working.

const CHALLENGE_MINUTES = 5
const RP_NAME = '365 SMG Client Portal'

export const passkeysEnabled = () => process.env.SMG_PASSKEYS !== '0'

/** The site passkeys belong to: SMG_PUBLIC_URL (https://portal.365securitymg.com). */
function relyingParty() {
  const url = new URL(process.env.SMG_PUBLIC_URL || 'https://portal.365securitymg.com')
  return { rpID: url.hostname, origin: url.origin }
}

const iso = (d: Date) => d.toISOString()

function saveChallenge(db: Database, challenge: string, purpose: 'register' | 'login', userId: string | null) {
  const id = randomBytes(18).toString('base64url')
  db.prepare('DELETE FROM webauthn_challenges WHERE expires_at <= ?').run(iso(new Date()))
  db.prepare('INSERT INTO webauthn_challenges (id, challenge, user_id, purpose, expires_at) VALUES (?, ?, ?, ?, ?)').run(
    id,
    challenge,
    userId,
    purpose,
    iso(new Date(Date.now() + CHALLENGE_MINUTES * 60_000)),
  )
  return id
}

/** Takes a challenge out (each works once); null if unknown, expired or for something else. */
function takeChallenge(db: Database, id: string, purpose: 'register' | 'login') {
  const row = db.prepare('DELETE FROM webauthn_challenges WHERE id = ? RETURNING *').get(id) as
    | { challenge: string; user_id: string | null; purpose: string; expires_at: string }
    | undefined
  if (!row || row.purpose !== purpose || row.expires_at <= iso(new Date())) return null
  return row
}

interface PasskeyRow {
  id: string
  user_id: string
  public_key: string
  counter: number
  transports: string | null
  label: string | null
  created_at: string
  last_used_at: string | null
}

export const listPasskeys = (db: Database, userId: string) =>
  db
    .prepare('SELECT id, label, created_at, last_used_at FROM passkeys WHERE user_id = ? ORDER BY created_at')
    .all(userId) as Pick<PasskeyRow, 'id' | 'label' | 'created_at' | 'last_used_at'>[]

// ---------- adding a passkey (signed in) ----------

export async function registrationOptions(db: Database, c: Current) {
  const { rpID } = relyingParty()
  const existing = db.prepare('SELECT id, transports FROM passkeys WHERE user_id = ?').all(c.user.id) as Pick<
    PasskeyRow,
    'id' | 'transports'
  >[]
  const options = await generateRegistrationOptions({
    rpName: RP_NAME,
    rpID,
    userName: c.user.email,
    userDisplayName: c.user.name,
    userID: isoUint8Array.fromUTF8String(c.user.id),
    attestationType: 'none',
    // One passkey per device: the browser says so if this one already has it.
    excludeCredentials: existing.map((p) => ({ id: p.id, transports: p.transports ? JSON.parse(p.transports) : undefined })),
    authenticatorSelection: { residentKey: 'required', userVerification: 'required' },
  })
  return { options, challengeId: saveChallenge(db, options.challenge, 'register', c.user.id) }
}

/** A short name for the device, from its browser, so people can tell their passkeys apart. */
export function deviceLabel(ua: string | null | undefined) {
  const s = ua ?? ''
  const os = /iPhone/.test(s) ? 'iPhone' : /iPad/.test(s) ? 'iPad' : /Android/.test(s) ? 'Android' : /Mac OS X/.test(s) ? 'Mac' : /Windows/.test(s) ? 'Windows' : /Linux/.test(s) ? 'Linux' : 'Device'
  const browser = /Edg\//.test(s) ? 'Edge' : /Chrome\//.test(s) ? 'Chrome' : /Firefox\//.test(s) ? 'Firefox' : /Safari\//.test(s) ? 'Safari' : ''
  return browser ? `${os} · ${browser}` : os
}

export async function finishRegistration(
  db: Database,
  c: Current,
  challengeId: string,
  response: RegistrationResponseJSON,
  meta: { ip?: string | null; ua?: string | null },
): Promise<{ ok: true } | { ok: false; error: string }> {
  const challenge = takeChallenge(db, challengeId, 'register')
  if (!challenge || challenge.user_id !== c.user.id) return { ok: false, error: 'That took too long. Try again.' }
  const { rpID, origin } = relyingParty()
  let result
  try {
    result = await verifyRegistrationResponse({
      response,
      expectedChallenge: challenge.challenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
      requireUserVerification: true,
    })
  } catch (err) {
    console.warn('[passkeys] registration rejected:', err instanceof Error ? err.message : err)
    return { ok: false, error: 'This device’s passkey couldn’t be checked. Try again, or keep using your current sign-in.' }
  }
  if (!result.verified) return { ok: false, error: 'This device’s passkey couldn’t be checked.' }
  const { credential, credentialDeviceType, credentialBackedUp } = result.registrationInfo
  db.prepare(
    `INSERT INTO passkeys (id, user_id, public_key, counter, transports, device_type, backed_up, label, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    credential.id,
    c.user.id,
    isoBase64URL.fromBuffer(credential.publicKey),
    credential.counter,
    credential.transports ? JSON.stringify(credential.transports) : null,
    credentialDeviceType,
    credentialBackedUp ? 1 : 0,
    deviceLabel(meta.ua),
    iso(new Date()),
  )
  audit(db, { actorId: c.user.id, clientId: c.user.client_id, action: 'user.add_passkey', ip: meta.ip })
  return { ok: true }
}

export function removePasskey(db: Database, c: Current, id: string, meta: { ip?: string | null } = {}) {
  const gone = db.prepare('DELETE FROM passkeys WHERE id = ? AND user_id = ?').run(id, c.user.id).changes
  if (gone) audit(db, { actorId: c.user.id, clientId: c.user.client_id, action: 'user.remove_passkey', ip: meta.ip })
  return gone > 0
}

// ---------- signing in with a passkey ----------

export async function loginOptions(db: Database) {
  const { rpID } = relyingParty()
  // No allowCredentials: the device offers the passkeys it holds for this site.
  const options = await generateAuthenticationOptions({ rpID, userVerification: 'required' })
  return { options, challengeId: saveChallenge(db, options.challenge, 'login', null) }
}

const NOT_RECOGNISED = 'That passkey isn’t recognised here. Sign in with your email and password instead.'

export async function finishLogin(
  db: Database,
  challengeId: string,
  response: AuthenticationResponseJSON,
  meta: { ip?: string | null; ua?: string | null },
): Promise<{ ok: true; token: string } | { ok: false; error: string }> {
  const challenge = takeChallenge(db, challengeId, 'login')
  if (!challenge) return { ok: false, error: 'That took too long. Try again.' }
  const passkey = db.prepare('SELECT * FROM passkeys WHERE id = ?').get(response.id) as PasskeyRow | undefined
  if (!passkey) {
    audit(db, { action: 'login.unknown_passkey', ip: meta.ip })
    return { ok: false, error: NOT_RECOGNISED }
  }
  const user = getUser(db, passkey.user_id)
  if (!user || user.disabled_at) return { ok: false, error: NOT_RECOGNISED }
  if (isLocked(user)) return { ok: false, error: LOCKED_MESSAGE }
  const { rpID, origin } = relyingParty()
  let result
  try {
    result = await verifyAuthenticationResponse({
      response,
      expectedChallenge: challenge.challenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
      credential: {
        id: passkey.id,
        publicKey: isoBase64URL.toBuffer(passkey.public_key),
        counter: passkey.counter,
        transports: passkey.transports ? JSON.parse(passkey.transports) : undefined,
      },
      requireUserVerification: true,
    })
  } catch (err) {
    console.warn('[passkeys] sign-in rejected:', err instanceof Error ? err.message : err)
    audit(db, { actorId: user.id, clientId: user.client_id, action: 'login.bad_passkey', ip: meta.ip })
    return { ok: false, error: NOT_RECOGNISED }
  }
  if (!result.verified) {
    audit(db, { actorId: user.id, clientId: user.client_id, action: 'login.bad_passkey', ip: meta.ip })
    return { ok: false, error: NOT_RECOGNISED }
  }
  db.prepare('UPDATE passkeys SET counter = ?, last_used_at = ? WHERE id = ?').run(
    result.authenticationInfo.newCounter,
    iso(new Date()),
    passkey.id,
  )
  return { ok: true, token: sessionForPasskey(db, user, meta) }
}
