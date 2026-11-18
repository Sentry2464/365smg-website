import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { AddPasskey } from '@/app/portal/account/AddPasskey'
import { skipPasskeyOffer } from '@/app/portal/account/actions'
import { passkeysEnabled } from '@/server/passkeys'
import { homePath, requireUser } from '@/server/session'
import { AuthShell } from '../AuthShell'

export const metadata: Metadata = { title: 'Faster sign-in | 365 SMG Client Portal' }

// Shown once after signing in with a code: offers a passkey so next time is one tap.
export default async function PasskeyOfferPage() {
  const c = await requireUser()
  if (!passkeysEnabled()) redirect(homePath(c.user.role))
  return (
    <AuthShell
      title="Sign in faster next time"
      intro={
        <p>
          Use Face ID, your fingerprint or your device PIN instead of a password and code. It only works on this
          device, and your fingerprint or face never leaves it.
        </p>
      }
    >
      <AddPasskey onDoneHref={homePath(c.user.role)} />
      <form action={skipPasskeyOffer}>
        <button type="submit" className="cp-btn cp-btn--ghost cp-auth__submit">
          Not now
        </button>
      </form>
      <p className="cp-help">You can turn this on later from Sign-in &amp; security in the menu.</p>
    </AuthShell>
  )
}
