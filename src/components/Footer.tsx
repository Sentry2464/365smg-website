'use client'

import { SentryLogo, SMGBadge } from './Logo'

const cols = [
  {
    title: 'Platform',
    links: [
      { label: 'AI Capabilities', href: '#capabilities' },
      { label: 'How It Works', href: '#how' },
      { label: 'Cybersecurity', href: '#security' },
      { label: 'At a Glance', href: '#platform' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: '365 Security Management Group', href: '#' },
      { label: 'Request a Demo', href: '#contact' },
      { label: 'Contact Sales', href: 'mailto:info@sentry365.ai' },
    ],
  },
]

export function Footer() {
  return (
    <footer className="border-t border-[var(--color-line)] bg-[var(--color-surface)]">
      <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-[1.4fr_1fr_1fr_auto]">
          {/* Brand */}
          <div>
            <SentryLogo />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-[var(--color-ink-muted)]">
              Enterprise AI Video Intelligence &amp; Cybersecurity Platform. Transforming
              existing camera infrastructure into actionable operational intelligence.
            </p>
            <p className="mt-5 text-xs uppercase tracking-[0.2em] text-[var(--color-gold)]/70">
              Beyond Surveillance. Into Intelligence.
            </p>
          </div>

          {cols.map((col) => (
            <div key={col.title}>
              <h4 className="font-display text-sm font-semibold text-white">{col.title}</h4>
              <ul className="mt-4 space-y-3">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <a
                      href={l.href}
                      className="text-sm text-[var(--color-ink-muted)] transition-colors hover:text-white"
                    >
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          {/* Attribution badge */}
          <div className="flex flex-col items-start gap-3 lg:items-center">
            <SMGBadge className="h-24 w-24 opacity-90" />
            <p className="text-center text-[0.7rem] leading-snug text-[var(--color-ink-faint)]">
              A platform delivered by
              <br />
              365 Security Management Group
            </p>
          </div>
        </div>

        <div className="mt-14 flex flex-col items-center justify-between gap-4 border-t border-[var(--color-line)] pt-8 sm:flex-row">
          <p className="text-xs text-[var(--color-ink-faint)]">
            © {new Date().getFullYear()} 365 Security Management Group · Sentry365.ai. All rights reserved.
          </p>
          <p className="text-xs text-[var(--color-ink-faint)]">
            Lic. B1400302 / DS1900071
          </p>
        </div>
      </div>
    </footer>
  )
}
