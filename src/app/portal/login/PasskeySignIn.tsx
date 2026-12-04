'use client'

import { useState, useSyncExternalStore } from 'react'
import { browserSupportsWebAuthn, startAuthentication } from '@simplewebauthn/browser'
import { finishPasskeyLogin, startPasskeyLogin } from './actions'

const noSubscribe = () => () => {}

/** "Sign in with Face ID or fingerprint": a passkey sign-in, shown where the browser supports it. */
export function PasskeySignIn() {
  const supported = useSyncExternalStore(noSubscribe, browserSupportsWebAuthn, () => false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  if (!supported) return null

  async function signIn() {
    setBusy(true)
    setError('')
    try {
      const start = await startPasskeyLogin()
      if (!start.options) return setError(start.error ?? 'Passkeys aren’t available right now.')
      const response = await startAuthentication({ optionsJSON: start.options })
      const done = await finishPasskeyLogin(response) // redirects on success
      if (done?.error) setError(done.error)
    } catch (err) {
      // The person closed the prompt, or this device has no passkey for the portal.
      const name = err instanceof Error ? err.name : ''
      if (name !== 'NotAllowedError' && name !== 'AbortError') setError('That didn’t work. Sign in with your email and password instead.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="cp-auth__passkey">
      <div className="cp-auth__or" aria-hidden="true">
        <span>or</span>
      </div>
      <button type="button" className="cp-btn cp-btn--ghost cp-auth__submit" onClick={signIn} disabled={busy}>
        {busy ? 'Waiting for your device…' : 'Sign in with Face ID or fingerprint'}
      </button>
      {error && (
        <p className="cp-error cp-auth__error" role="alert">
          {error}
        </p>
      )}
      <p className="cp-help">Works once you&apos;ve turned it on for this device after signing in.</p>
    </div>
  )
}
