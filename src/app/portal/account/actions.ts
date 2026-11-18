'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import type { PublicKeyCredentialCreationOptionsJSON, RegistrationResponseJSON } from '@simplewebauthn/server'
import { forgetDevices, switchToEmailCodes } from '@/server/auth'
import { audit } from '@/server/core.mjs'
import { db } from '@/server/db'
import { finishRegistration, passkeysEnabled, registrationOptions, removePasskey } from '@/server/passkeys'
import {
  clearChallengeCookie,
  homePath,
  readChallengeId,
  requestMeta,
  requireUser,
  setChallengeCookie,
  snoozePasskeyOffer,
} from '@/server/session'

export async function startPasskeyRegistration(): Promise<{ options?: PublicKeyCredentialCreationOptionsJSON; error?: string }> {
  const c = await requireUser()
  if (!passkeysEnabled()) return { error: 'Passkeys are turned off for now.' }
  const { options, challengeId } = await registrationOptions(db(), c)
  await setChallengeCookie(challengeId)
  return { options }
}

export async function finishPasskeyRegistration(response: RegistrationResponseJSON): Promise<{ error?: string }> {
  const c = await requireUser()
  if (!passkeysEnabled()) return { error: 'Passkeys are turned off for now.' }
  const challengeId = await readChallengeId()
  await clearChallengeCookie()
  if (!challengeId) return { error: 'That took too long. Try again.' }
  const result = await finishRegistration(db(), c, challengeId, response, await requestMeta())
  if (!result.ok) return { error: result.error }
  revalidatePath('/portal/account')
  return {}
}

/** "Not now" on the passkey offer: don't ask again on this browser for 30 days. */
export async function skipPasskeyOffer() {
  const c = await requireUser()
  await snoozePasskeyOffer()
  redirect(homePath(c.user.role))
}

export async function deletePasskey(form: FormData) {
  const c = await requireUser()
  removePasskey(db(), c, String(form.get('id') ?? ''), await requestMeta())
  revalidatePath('/portal/account')
}

export async function forgetRememberedDevices() {
  const c = await requireUser()
  forgetDevices(db(), c.user.id)
  const { ip } = await requestMeta()
  audit(db(), { actorId: c.user.id, clientId: c.user.client_id, action: 'user.forget_devices', ip })
  revalidatePath('/portal/account')
}

export async function chooseEmailCodes() {
  const c = await requireUser(['client'])
  switchToEmailCodes(db(), c, await requestMeta())
  revalidatePath('/portal/account')
}
