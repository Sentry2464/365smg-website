'use client'

import { useEffect, useState } from 'react'
import { platformAuthenticatorIsAvailable, startRegistration } from '@simplewebauthn/browser'
import { finishPasskeyRegistration, startPasskeyRegistration } from './actions'

/**
 * Adds a passkey for this device. `onDone` runs after success (the offer page goes home);
 * without it the account page shows a confirmation.
 */
export function AddPasskey({ onDoneHref, label = 'Turn on Face ID / fingerprint sign-in' }: { onDoneHref?: string; label?: string }) {
  const [available, setAvailable] = useState<boolean | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)
  useEffect(() => {
    platformAuthenticatorIsAvailable().then(setAvailable, () => setAvailable(false))
  }, [])

  if (available === null) return null
  if (!available)
    return (
      <p className="cp-help">
        This device doesn&apos;t offer Face ID, fingerprint or Windows Hello to websites. You can add a passkey from your
        phone or another computer instead.
      </p>
    )

  async function add() {
    setBusy(true)
    setMessage(null)
    try {
      const start = await startPasskeyRegistration()
      if (!start.options) return setMessage({ ok: false, text: start.error ?? 'Passkeys aren’t available right now.' })
      const response = await startRegistration({ optionsJSON: start.options })
      const done = await finishPasskeyRegistration(response)
      if (done.error) return setMessage({ ok: false, text: done.error })
      if (onDoneHref) window.location.assign(onDoneHref)
      else setMessage({ ok: true, text: 'Done. Next time, choose “Sign in with Face ID or fingerprint”.' })
    } catch (err) {
      const name = err instanceof Error ? err.name : ''
      if (name === 'InvalidStateError') setMessage({ ok: true, text: 'This device already has a passkey for the portal.' })
      else if (name !== 'NotAllowedError' && name !== 'AbortError') setMessage({ ok: false, text: 'That didn’t work. Try again later.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="cp-security__add">
      <button type="button" className="cp-btn cp-btn--gold" onClick={add} disabled={busy}>
        {busy ? 'Waiting for your device…' : label}
      </button>
      {message && (
        <p className={message.ok ? 'cp-help' : 'cp-error'} role={message.ok ? 'status' : 'alert'}>
          {message.text}
        </p>
      )}
    </div>
  )
}
