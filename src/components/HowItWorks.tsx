'use client'

import { motion } from 'framer-motion'
import { Video, Cpu, Database, BellRing, Share2, LineChart } from 'lucide-react'
import { staggerContainer, staggerItem, fadeInUp, viewportOnce } from '@/lib/animations'

const steps = [
  { icon: Video, step: '01', title: 'Capture', body: 'Existing IP cameras continuously capture video across your facilities — no replacement required.' },
  { icon: Cpu, step: '02', title: 'Intelligent Analysis', body: 'AI analyzes incoming streams in real time, identifying events, anomalies, and relevant activity.' },
  { icon: Database, step: '03', title: 'Operational Intelligence', body: 'AI-generated metadata is organized and correlated with recordings for rapid search and reporting.' },
  { icon: BellRing, step: '04', title: 'Intelligent Notification', body: 'When predefined conditions are met, alerts are automatically routed to the right personnel.' },
  { icon: Share2, step: '05', title: 'Enterprise Integration', body: 'Events are securely shared with third-party systems through REST APIs and configurable webhooks.' },
  { icon: LineChart, step: '06', title: 'Decision Support', body: 'Dashboards, reports, and mobile access deliver real-time visibility for faster, data-driven decisions.' },
]

export function HowItWorks() {
  return (
    <section id="how" className="relative scroll-mt-20 bg-[var(--color-base)] py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <motion.div
          variants={fadeInUp}
          initial="hidden"
          whileInView="visible"
          viewport={viewportOnce}
          className="mx-auto max-w-2xl text-center"
        >
          <p className="kicker text-[var(--color-cyan)]">Platform Data Flow</p>
          <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
            A secure, intelligent workflow — from capture to decision
          </h2>
          <p className="mt-4 text-[var(--color-ink-muted)]">
            Six connected stages transform raw video into actionable operational intelligence.
          </p>
        </motion.div>

        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={viewportOnce}
          className="relative mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          {steps.map(({ icon: Icon, step, title, body }) => (
            <motion.div
              key={step}
              variants={staggerItem}
              className="edge-sheen group relative overflow-hidden rounded-2xl border border-[var(--color-line)] bg-[var(--color-elevated)] p-6"
            >
              <span className="pointer-events-none absolute right-4 top-3 font-display text-5xl font-bold text-white/[0.04]">
                {step}
              </span>
              <div className="mb-5 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--color-line)] bg-white/[0.03]">
                <Icon className="h-5 w-5 text-[var(--color-gold)]" strokeWidth={1.6} />
              </div>
              <h3 className="font-display text-lg font-semibold text-white">{title}</h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[var(--color-ink-muted)]">{body}</p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}
