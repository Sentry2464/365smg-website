import type { Metadata } from 'next'
import Link from 'next/link'
import { mfaMethod, trustDays, trustedDeviceCount } from '@/server/auth'
import { db } from '@/server/db'
import { listPasskeys, passkeysEnabled } from '@/server/passkeys'
import { homePath, requireUser } from '@/server/session'
import { AuthShell } from '../login/AuthShell'
import { deletePasskey, forgetRememberedDevices, chooseEmailCodes } from './actions'
import { AddPasskey } from './AddPasskey'

export const metadata: Metadata = { title: 'Sign-in & security | 365 SMG Client Portal' }

const day = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('en-US', { dateStyle: 'medium', timeZone: 'America/New_York' }) : 'never'

export default async function AccountPage() {
  const c = await requireUser()
  const method = mfaMethod(c.user)
  const passkeys = listPasskeys(db(), c.user.id)
  const remembered = trustedDeviceCount(db(), c.user.id)
  return (
    <AuthShell title="Sign-in & security">
      <section className="cp-security">
        <h2 className="cp-security__title">Your second step</h2>
        <p>
          {method === 'email'
            ? `After your password we email a 6-digit code to ${c.user.email}.`
            : 'After your password you enter a 6-digit code from your authenticator app.'}
        </p>
        {method === 'totp' && c.user.role === 'client' && (
          <form action={chooseEmailCodes}>
            <button type="submit" className="cp-btn cp-btn--ghost">
              Use codes by email instead
            </button>
          </form>
        )}
      </section>

      {passkeysEnabled() && (
        <section className="cp-security">
          <h2 className="cp-security__title">Face ID / fingerprint (passkeys)</h2>
          <p>Sign in with one tap on devices you&apos;ve set up, without a password or code.</p>
          {passkeys.length > 0 && (
            <ul className="cp-security__list">
              {passkeys.map((p) => (
                <li key={p.id}>
                  <span>
                    <b>{p.label ?? 'Passkey'}</b>
                    <span className="cp-help">
                      Added {day(p.created_at)} · last used {day(p.last_used_at)}
                    </span>
                  </span>
                  <form action={deletePasskey}>
                    <input type="hidden" name="id" value={p.id} />
                    <button type="submit" className="cp-btn cp-btn--ghost">
                      Remove
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          )}
          <AddPasskey label={passkeys.length ? 'Add this device too' : 'Turn on for this device'} />
        </section>
      )}

      <section className="cp-security">
        <h2 className="cp-security__title">Remembered devices</h2>
        <p>
          {remembered === 0
            ? 'No devices are remembered.'
            : `${remembered} device${remembered === 1 ? '' : 's'} can sign in with just your password for up to ${trustDays(c.user)} days.`}
        </p>
        {remembered > 0 && (
          <form action={forgetRememberedDevices}>
            <button type="submit" className="cp-btn cp-btn--ghost">
              Forget all remembered devices
            </button>
          </form>
        )}
      </section>

      <p className="cp-help">
        Lost a phone or computer? Remove its passkey here, or call the 24/7 operations line and we&apos;ll reset your
        sign-in.
      </p>
      <Link href={homePath(c.user.role)} className="cp-btn cp-btn--gold cp-auth__submit">
        Back to the portal
      </Link>
    </AuthShell>
  )
}
