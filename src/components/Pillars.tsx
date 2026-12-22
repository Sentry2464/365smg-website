'use client'

import { motion } from 'framer-motion'
import { BrainCircuit, Gauge, ShieldHalf, BadgeCheck } from 'lucide-react'
import { staggerContainer, staggerItem, fadeInUp, viewportOnce } from '@/lib/animations'

const pillars = [
  {
    icon: BrainCircuit,
    title: 'Predictive Intelligence',
    body: 'AI continuously analyzes video activity to surface relevant events, operational anomalies, and potential risks before they escalate into larger incidents.',
  },
  {
    icon: Gauge,
    title: 'Intelligent Operations',
    body: 'Centralized dashboards, automated alerts, mobile access, and enterprise analytics deliver timely, actionable information to authorized users.',
  },
  {
    icon: ShieldHalf,
    title: 'Cyber Resilience',
    body: 'Cybersecurity is embedded throughout the architecture — protecting video streams, edge devices, administrator access, telemetry, and integrations.',
  },
  {
    icon: BadgeCheck,
    title: 'Digital Trust',
    body: 'Open architecture, role-based governance, and secure integrations provide a trusted foundation for long-term digital transformation.',
  },
]

export function Pillars() {
  return (
    <section className="relative border-y border-[var(--color-line)] bg-[var(--color-surface)] py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <motion.div
          variants={fadeInUp}
          initial="hidden"
          whileInView="visible"
          viewport={viewportOnce}
          className="mx-auto max-w-2xl text-center"
        >
          <p className="kicker text-[var(--color-gold)]">The Philosophy</p>
          <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
            From video surveillance to enterprise operational intelligence
          </h2>
          <p className="mt-4 text-[var(--color-ink-muted)]">
            Modern video infrastructure should do more than record. It should see,
            understand, alert, support decisions, and continuously improve.
          </p>
        </motion.div>

        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={viewportOnce}
          className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          {pillars.map(({ icon: Icon, title, body }) => (
            <motion.div
              key={title}
              variants={staggerItem}
              className="edge-sheen group relative overflow-hidden rounded-2xl border border-[var(--color-line)] bg-[var(--color-elevated)] p-6 transition-colors duration-300 hover:border-[var(--color-gold)]/35"
            >
              <div className="mb-5 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--color-gold)]/20 bg-[var(--color-gold)]/10">
                <Icon className="h-5 w-5 text-[var(--color-gold)]" strokeWidth={1.6} />
              </div>
              <h3 className="font-display text-lg font-semibold text-white">{title}</h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[var(--color-ink-muted)]">
                {body}
              </p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}
