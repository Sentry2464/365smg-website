'use client'

import { motion } from 'framer-motion'
import {
  BrainCircuit,
  Building2,
  ShieldCheck,
  Plug,
  Coins,
  Handshake,
  RefreshCw,
} from 'lucide-react'
import { staggerContainer, staggerItem, fadeInUp, viewportOnce } from '@/lib/animations'

const glance = [
  { icon: BrainCircuit, title: 'Artificial Intelligence', body: 'Transform live and recorded video into real-time operational intelligence.' },
  { icon: Building2, title: 'Enterprise Architecture', body: 'Unlimited authorized users, RBAC, centralized administration, and scale.' },
  { icon: ShieldCheck, title: 'Cybersecurity by Design', body: 'End-to-end encryption, hardened edge, SIEM/XDR, continuous resilience.' },
  { icon: Plug, title: 'Open Integration', body: 'IP cameras, NVRs, access control, REST APIs, and enterprise applications.' },
  { icon: Coins, title: 'Scalable Licensing', body: 'Pay only for active connected cameras, with flexibility to expand.' },
  { icon: Handshake, title: 'Single Technology Partner', body: 'One accountable organization for design, delivery, training, and support.' },
]

const stats = [
  { value: 'Existing', label: 'Works with your current IP cameras' },
  { value: '120 → 160', label: 'Scale path without redesign' },
  { value: 'Per-camera', label: 'Transparent, active-camera licensing' },
  { value: 'One partner', label: 'Full lifecycle accountability' },
]

export function Platform() {
  return (
    <section id="platform" className="relative scroll-mt-20 bg-[var(--color-base)] py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        {/* Modernize, not Replace banner */}
        <motion.div
          variants={fadeInUp}
          initial="hidden"
          whileInView="visible"
          viewport={viewportOnce}
          className="edge-sheen relative overflow-hidden rounded-3xl border border-[var(--color-gold)]/20 bg-gradient-to-br from-[var(--color-elevated)] to-[var(--color-surface)] p-8 sm:p-12"
        >
          <div
            className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full opacity-40"
            style={{ background: 'radial-gradient(circle, rgba(201,162,39,0.18), transparent 70%)' }}
          />
          <div className="relative flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[var(--color-gold)]/30 bg-[var(--color-gold)]/10 px-3 py-1">
                <RefreshCw className="h-3.5 w-3.5 text-[var(--color-gold)]" />
                <span className="text-xs font-medium tracking-wide text-[var(--color-gold)]">
                  Modernize, not Replace
                </span>
              </div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Preserve your investment. Gain a modern platform.
              </h2>
              <p className="mt-3 text-[var(--color-ink-muted)]">
                Sentry365.ai adds an intelligent software layer to the cameras you
                already own — minimizing disruption while unlocking AI, cybersecurity,
                and enterprise integration.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-4 sm:min-w-[22rem]">
              {stats.map((s) => (
                <div key={s.label} className="rounded-xl border border-[var(--color-line)] bg-[var(--color-base)]/60 p-4">
                  <p className="font-display text-lg font-bold text-gold-grad">{s.value}</p>
                  <p className="mt-1 text-[0.72rem] leading-snug text-[var(--color-ink-muted)]">{s.label}</p>
                </div>
              ))}
            </div>
          </div>
        </motion.div>

        {/* At a glance */}
        <motion.div
          variants={fadeInUp}
          initial="hidden"
          whileInView="visible"
          viewport={viewportOnce}
          className="mx-auto mt-20 max-w-2xl text-center"
        >
          <p className="kicker text-[var(--color-gold)]">Sentry365.ai at a Glance</p>
          <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
            One platform. One dashboard. One technology partner.
          </h2>
        </motion.div>

        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={viewportOnce}
          className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          {glance.map(({ icon: Icon, title, body }) => (
            <motion.div
              key={title}
              variants={staggerItem}
              className="edge-sheen flex items-start gap-4 rounded-2xl border border-[var(--color-line)] bg-[var(--color-elevated)] p-5 transition-colors duration-300 hover:border-[var(--color-gold)]/30"
            >
              <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--color-gold)]/20 bg-[var(--color-gold)]/10">
                <Icon className="h-5 w-5 text-[var(--color-gold)]" strokeWidth={1.6} />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white">{title}</h3>
                <p className="mt-1.5 text-[0.82rem] leading-relaxed text-[var(--color-ink-muted)]">{body}</p>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}
