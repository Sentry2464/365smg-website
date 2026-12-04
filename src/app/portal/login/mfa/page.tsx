import type { Metadata } from 'next'
import { emailCodeStatus, maskEmail, mfaMethod, trustDays } from '@/server/auth'
import { db } from '@/server/db'
import { requireStep } from '@/server/session'
import { checkCode, emailNewCode } from '../actions'
import { AuthForm } from '../AuthForm'
import { AuthShell } from '../AuthShell'
import { CodeField } from '../CodeField'
import { RememberDevice } from '../RememberDevice'

export const metadata: Metadata = { title: 'Enter your code | 365 SMG Client Portal' }

export default async function MfaPage() {
  const c = await requireStep('mfa')
  const days = trustDays(c.user)
  if (mfaMethod(c.user) === 'email') {
    const sent = emailCodeStatus(db(), c.user.id)
    return (
      <AuthShell
        title="Check your email"
        intro={
          <p>
            {sent ? 'We emailed a 6-digit code to ' : 'We’ll email a 6-digit code to '}
            <b>{maskEmail(c.user.email)}</b>. {sent ? 'Enter it below. It works for 10 minutes.' : ''}
          </p>
        }
      >
        <AuthForm action={checkCode} submitLabel="Sign in">
          <CodeField />
          <RememberDevice days={days} />
        </AuthForm>
        <AuthForm action={emailNewCode} submitLabel={sent ? 'Email me a new code' : 'Email me a code'} variant="ghost" />
        <p className="cp-help">
          No email after a couple of minutes? Check your junk folder. Still nothing? Call the 24/7 operations line.
        </p>
      </AuthShell>
    )
  }
  return (
    <AuthShell
      title="Enter your code"
      intro={<p>Open your authenticator app and enter the 6-digit code for the 365 SMG Client Portal.</p>}
    >
      <AuthForm action={checkCode} submitLabel="Sign in">
        <CodeField />
        <RememberDevice days={days} />
      </AuthForm>
      <p className="cp-help">
        Lost your phone? Call the 24/7 operations line and we&apos;ll reset your sign-in after confirming who you are.
      </p>
    </AuthShell>
  )
}
