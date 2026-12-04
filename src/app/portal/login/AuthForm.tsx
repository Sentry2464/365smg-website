'use client'

import { useActionState, type ReactNode } from 'react'
import { useFormStatus } from 'react-dom'
import type { AuthState } from './actions'

function Submit({ label, variant }: { label: string; variant: 'gold' | 'ghost' }) {
  const { pending } = useFormStatus()
  return (
    <button type="submit" className={`cp-btn cp-btn--${variant} cp-auth__submit`} disabled={pending}>
      {pending ? 'Checking…' : label}
    </button>
  )
}

export function AuthForm({
  action,
  submitLabel,
  children,
  variant = 'gold',
}: {
  action: (state: AuthState, form: FormData) => Promise<AuthState>
  submitLabel: string
  children?: ReactNode
  variant?: 'gold' | 'ghost'
}) {
  const [state, formAction] = useActionState(action, {})
  return (
    <form action={formAction} className="cp-form">
      {children}
      {state.error && (
        <p className="cp-error cp-auth__error" role="alert">
          {state.error}
        </p>
      )}
      {state.notice && (
        <p className="cp-help cp-auth__notice" role="status">
          {state.notice}
        </p>
      )}
      <Submit label={submitLabel} variant={variant} />
    </form>
  )
}
