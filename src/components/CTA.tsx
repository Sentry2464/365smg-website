'use client'

import { motion } from 'framer-motion'
import { ArrowRight, Mail } from 'lucide-react'
import { fadeInUp, viewportOnce } from '@/lib/animations'

export function CTA() {
  return (
    <section
      id="contact"
      className="relative scroll-mt-20 overflow-hidden border-t border-[var(--color-line)] bg-[var(--color-base)] py-28"
    >
      <div className="grid-backdrop absolute inset-0 opacity-50" />
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 60% 50% at 50% 100%, rgba(201,162,39,0.12), transparent 70%)',
        }}
      />

      <motion.div
        variants={fadeInUp}
        initial="hidden"
        whileInView="visible"
        viewport={viewportOnce}
        className="relative mx-auto max-w-3xl px-5 text-center sm:px-8"
      >
        <p className="kicker text-[var(--color-cyan)]">Welcome to Sentry365.ai</p>
        <h2 className="mx-auto mt-5 max-w-2xl font-display text-3xl font-bold leading-tight tracking-tight text-white sm:text-5xl">
          The future of video is not recording.
          <br />
          <span className="text-gold-grad">The future of video is understanding.</span>
        </h2>
        <p className="mx-auto mt-6 max-w-xl text-[var(--color-ink-muted)]">
          Let&apos;s transform your existing surveillance infrastructure into an
          intelligent, cyber-resilient operational platform. Request a private demo
          or briefing with our team.
        </p>

        <div className="mt-10 flex flex-col items-center justify-center gap-3.5 sm:flex-row">
          <a
            href="mailto:info@sentry365.ai?subject=Sentry365.ai%20Demo%20Request"
            className="group inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--color-gold)] px-8 py-4 text-sm font-semibold text-[#0A0E1A] transition-all duration-300 hover:bg-[var(--color-gold-light)] hover:shadow-[0_0_40px_-8px_rgba(201,162,39,0.7)] sm:w-auto"
          >
            Request a Demo
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </a>
          <a
            href="mailto:info@sentry365.ai"
            className="group inline-flex w-full items-center justify-center gap-2 rounded-full border border-[var(--color-line)] px-8 py-4 text-sm font-semibold text-white transition-all duration-300 hover:border-[var(--color-cyan)]/50 hover:bg-white/[0.03] sm:w-auto"
          >
            <Mail className="h-4 w-4 text-[var(--color-cyan)]" />
            Contact Sales
          </a>
        </div>

        <p className="mt-8 font-display text-sm tracking-wide text-[var(--color-ink-faint)]">
          Technology that Protects. Intelligence that Empowers. Partnership that Endures.
        </p>
      </motion.div>
    </section>
  )
}
