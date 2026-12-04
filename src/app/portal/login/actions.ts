'use server'

import { redirect } from 'next/navigation'
import type { AuthenticationResponseJSON, PublicKeyCredentialRequestOptionsJSON } from '@simplewebauthn/server'
import {
  changePassword,
  confirmMfaSetup,
  mfaMethod,
  nextStep,
  passwordLogin,
  sendEmailCode,
  sessionFromToken,
  trustDevice,
  verifyEmailCode,
  verifyMfa,
  type Current,
} from '@/server/auth'
import { db } from '@/server/db'
import { sendSignInCode } from '@/server/notify'
import { finishLogin, listPasskeys, loginOptions, passkeysEnabled } from '@/server/passkeys'
import {
  clearChallengeCookie,
  homePath,
  PASSKEY_OFFER_PATH,
  passkeyOfferSnoozed,
  readChallengeId,
  readToken,
  readTrustedToken,
  requestMeta,
  requireStep,
  setChallengeCookie,
  setSessionCookie,
  setTrustedCookie,
  stepPath,
} from '@/server/session'

export type AuthState = { error?: string; notice?: string }

/** Where a session goes next. Entering the email-code step sends the code. */
async function goToNextStep(token: string, { justSignedIn = false } = {}) {
  const c = sessionFromToken(db(), token)
  if (!c) redirect('/portal/login')
  const step = nextStep(c)
  if (step === 'mfa' && mfaMethod(c.user) === 'email') {
    // Quiet: a code sent moments ago (e.g. a double submit) isn't sent again. A failure shows
    // on the code page, which has its own "Email me a code" button.
    await sendEmailCode(db(), c, await requestMeta(), sendSignInCode, { quiet: true })
  }
  if (step === 'done' && justSignedIn && (await offerPasskey(c))) redirect(PASSKEY_OFFER_PATH)
  redirect(step === 'done' ? homePath(c.user.role) : stepPath[step])
}

/** After a code sign-in: offer a passkey unless they have one or said "not now". */
async function offerPasskey(c: Current) {
  return passkeysEnabled() && listPasskeys(db(), c.user.id).length === 0 && !(await passkeyOfferSnoozed())
}

async function rememberIf(form: FormData, c: Current) {
  if (form.get('remember') !== '1') return
  const { token, maxAgeSeconds } = trustDevice(db(), c.user, await requestMeta())
  await setTrustedCookie(token, maxAgeSeconds)
}

export async function login(_: AuthState, form: FormData): Promise<AuthState> {
  const meta = await requestMeta()
  const result = await passwordLogin(
    db(),
    String(form.get('email') ?? ''),
    String(form.get('password') ?? ''),
    meta,
    await readTrustedToken(),
  )
  if (!result.ok) return { error: result.error }
  await setSessionCookie(result.token)
  await goToNextStep(result.token)
  return {}
}

export async function setNewPassword(_: AuthState, form: FormData): Promise<AuthState> {
  const c = await requireStep('password')
  const { ip } = await requestMeta()
  const error = await changePassword(db(), c, String(form.get('password') ?? ''), String(form.get('confirm') ?? ''), ip)
  if (error) return { error }
  await goToNextStep((await readToken())!)
  return {}
}

export async function finishMfaSetup(_: AuthState, form: FormData): Promise<AuthState> {
  const c = await requireStep('mfa-setup')
  const result = confirmMfaSetup(db(), c, String(form.get('code') ?? ''), await requestMeta())
  if (!result.ok) return { error: result.error }
  await rememberIf(form, c)
  await setSessionCookie(result.token)
  await goToNextStep(result.token, { justSignedIn: true })
  return {}
}

/** The second step: a code from the authenticator app or from the email, whichever they use. */
export async function checkCode(_: AuthState, form: FormData): Promise<AuthState> {
  const c = await requireStep('mfa')
  const code = String(form.get('code') ?? '')
  const meta = await requestMeta()
  const result = mfaMethod(c.user) === 'email' ? verifyEmailCode(db(), c, code, meta) : verifyMfa(db(), c, code, meta)
  if (!result.ok) return { error: result.error }
  await rememberIf(form, c)
  await setSessionCookie(result.token)
  await goToNextStep(result.token, { justSignedIn: true })
  return {}
}

export async function emailNewCode(): Promise<AuthState> {
  const c = await requireStep('mfa')
  const sent = await sendEmailCode(db(), c, await requestMeta(), sendSignInCode)
  return sent.ok ? { notice: 'We sent a new code. It can take a minute to arrive; check your junk folder too.' } : { error: sent.error }
}

// ---------- passkeys ----------

export async function startPasskeyLogin(): Promise<{ options?: PublicKeyCredentialRequestOptionsJSON; error?: string }> {
  if (!passkeysEnabled()) return { error: 'Passkeys are turned off. Sign in with your email and password.' }
  const { options, challengeId } = await loginOptions(db())
  await setChallengeCookie(challengeId)
  return { options }
}

export async function finishPasskeyLogin(response: AuthenticationResponseJSON): Promise<{ error?: string }> {
  if (!passkeysEnabled()) return { error: 'Passkeys are turned off. Sign in with your email and password.' }
  const challengeId = await readChallengeId()
  await clearChallengeCookie()
  if (!challengeId) return { error: 'That took too long. Try again.' }
  const result = await finishLogin(db(), challengeId, response, await requestMeta())
  if (!result.ok) return { error: result.error }
  await setSessionCookie(result.token)
  await goToNextStep(result.token)
  return {}
}
