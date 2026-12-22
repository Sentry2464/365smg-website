'use client'

import { motion } from 'framer-motion'
import {
  ScanSearch,
  Route,
  UserSearch,
  Car,
  Radar,
  BellRing,
  FileText,
  LayoutDashboard,
} from 'lucide-react'
import { staggerContainer, staggerItem, fadeInUp, viewportOnce } from '@/lib/animations'

const capabilities = [
  {
    icon: ScanSearch,
    title: 'AI-Powered Intelligent Search',
    tag: 'Find information, not video',
    body: 'Describe what you are looking for in natural language — "person wearing a red shirt," "white pickup truck" — and AI returns matching events in seconds.',
  },
  {
    icon: Route,
    title: 'AI Journey Tracking',
    tag: 'Movement reconstruction',
    body: 'Automatically reconstruct the movement of a person or vehicle across multiple cameras into a single chronological visual journey.',
  },
  {
    icon: UserSearch,
    title: 'Person of Interest',
    tag: 'Locate across the enterprise',
    body: 'Continuously indexed visual characteristics let investigators retrieve all relevant appearances of an individual across connected cameras.',
  },
  {
    icon: Car,
    title: 'AI Vehicle Intelligence',
    tag: 'Classify & track vehicles',
    body: 'Identify, classify, and organize vehicle activity — with optional License Plate Recognition for rapid vehicle search and historical retrieval.',
  },
  {
    icon: Radar,
    title: 'Real-Time Detection Engine',
    tag: '24/7 event awareness',
    body: 'AI analyzes live streams to detect presence, intrusion, unauthorized access, loitering, crowd density, and object activity — automatically.',
  },
  {
    icon: BellRing,
    title: 'AI Smart Alerts',
    tag: 'Right info, right people',
    body: 'Granular routing delivers the right alert to the right person via push, email, SMS, REST API, or webhooks — minimizing operational noise.',
  },
  {
    icon: FileText,
    title: 'Automated Incident Reports',
    tag: 'Structured documentation',
    body: 'AI organizes detected events into structured incident records with timestamps, images, metadata, and exportable evidence packages.',
  },
  {
    icon: LayoutDashboard,
    title: 'Operational Dashboards',
    tag: 'Video to executive insight',
    body: 'Turn thousands of daily events into meaningful insight — live views, active alerts, incident trends, camera health, and analytics.',
  },
]

export function Capabilities() {
  return (
    <section id="capabilities" className="relative scroll-mt-20 bg-[var(--color-base)] py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <motion.div
          variants={fadeInUp}
          initial="hidden"
          whileInView="visible"
          viewport={viewportOnce}
          className="max-w-2xl"
        >
          <p className="kicker text-[var(--color-cyan)]">Enterprise AI Capabilities</p>
          <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
            A platform that doesn&apos;t just record events — it understands them
          </h2>
          <p className="mt-4 text-[var(--color-ink-muted)]">
            Artificial Intelligence becomes the operational layer that continuously
            interprets, organizes, and delivers meaningful information from every
            connected camera.
          </p>
        </motion.div>

        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={viewportOnce}
          className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          {capabilities.map(({ icon: Icon, title, tag, body }) => (
            <motion.div
              key={title}
              variants={staggerItem}
              whileHover={{ y: -5 }}
              transition={{ duration: 0.25 }}
              className="edge-sheen group relative flex flex-col overflow-hidden rounded-2xl border border-[var(--color-line)] bg-[var(--color-elevated)] p-6 transition-colors duration-300 hover:border-[var(--color-cyan)]/35"
            >
              <div
                className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                style={{
                  background:
                    'radial-gradient(circle at 50% 0%, rgba(56,189,248,0.08), transparent 70%)',
                }}
              />
              <div className="relative mb-5 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--color-cyan)]/20 bg-[var(--color-cyan)]/10">
                <Icon className="h-5 w-5 text-[var(--color-cyan)]" strokeWidth={1.6} />
              </div>
              <h3 className="relative font-display text-base font-semibold leading-snug text-white">
                {title}
              </h3>
              <p className="relative mt-1 text-[0.7rem] font-medium uppercase tracking-wide text-[var(--color-gold)]/70">
                {tag}
              </p>
              <p className="relative mt-3 text-sm leading-relaxed text-[var(--color-ink-muted)]">
                {body}
              </p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}
