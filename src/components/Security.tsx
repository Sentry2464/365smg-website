'use client'

import { motion } from 'framer-motion'
import { Lock, KeyRound, Cpu, Network, Activity, ShieldAlert } from 'lucide-react'
import { staggerContainer, staggerItem, fadeInLeft, viewportOnce } from '@/lib/animations'

const controls = [
  { icon: Lock, title: 'End-to-End Encryption', body: 'Enterprise-grade SSL/TLS protects video streams, telemetry, sessions, and APIs — edge to server to user.' },
  { icon: KeyRound, title: 'Identity & Access Governance', body: 'Role-Based Access Control (RBAC) grants each user only the cameras, reports, and functions their role requires.' },
  { icon: Cpu, title: 'Cyber-Resilient Edge', body: 'Hardened edge architecture, continuous health monitoring, and anomaly detection protect every connected device.' },
  { icon: Network, title: 'Secure Integration', body: 'Protected REST APIs and webhooks keep interoperability under your IT team’s governance — no vendor lock-in.' },
  { icon: Activity, title: 'SIEM · XDR · DFIR', body: 'Maintenance includes Security Information & Event Management, Extended Detection & Response, and forensics.' },
  { icon: ShieldAlert, title: 'Continuous Monitoring', body: 'Threat visibility, posture assessment, configuration validation, and incident support across the lifecycle.' },
]

export function Security() {
  return (
    <section id="security" className="relative scroll-mt-20 border-y border-[var(--color-line)] bg-[var(--color-surface)] py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <motion.div
            variants={fadeInLeft}
            initial="hidden"
            whileInView="visible"
            viewport={viewportOnce}
          >
            <p className="kicker text-[var(--color-secure)]">Cybersecurity by Design</p>
            <h2 className="mt-4 font-display text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl">
              Security is not a feature. It is the foundation.
            </h2>
            <p className="mt-5 text-[var(--color-ink-muted)]">
              Every camera, recorder, workstation, and account is part of your digital
              ecosystem. Sentry365.ai treats video infrastructure as critical
              infrastructure — protecting confidentiality, integrity, and availability
              at every layer.
            </p>
            <div className="mt-8 inline-flex items-center gap-3 rounded-xl border border-[var(--color-secure)]/25 bg-[var(--color-secure)]/[0.06] px-4 py-3">
              <ShieldAlert className="h-5 w-5 text-[var(--color-secure)]" />
              <span className="text-sm text-[var(--color-ink-soft)]">
                Protecting more than cameras — protecting operational continuity and institutional trust.
              </span>
            </div>
          </motion.div>

          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={viewportOnce}
            className="grid gap-4 sm:grid-cols-2"
          >
            {controls.map(({ icon: Icon, title, body }) => (
              <motion.div
                key={title}
                variants={staggerItem}
                className="edge-sheen rounded-2xl border border-[var(--color-line)] bg-[var(--color-elevated)] p-5 transition-colors duration-300 hover:border-[var(--color-secure)]/30"
              >
                <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--color-secure)]/20 bg-[var(--color-secure)]/10">
                  <Icon className="h-5 w-5 text-[var(--color-secure)]" strokeWidth={1.6} />
                </div>
                <h3 className="text-sm font-semibold text-white">{title}</h3>
                <p className="mt-2 text-[0.82rem] leading-relaxed text-[var(--color-ink-muted)]">{body}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  )
}
