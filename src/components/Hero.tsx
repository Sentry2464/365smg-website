'use client'

import { motion } from 'framer-motion'
import { ArrowRight, PlayCircle, ShieldCheck } from 'lucide-react'
import { staggerContainer, staggerItem, fadeInUp } from '@/lib/animations'

const mantra = ['See.', 'Understand.', 'Act.', 'Improve.']

export function Hero() {
  return (
    <section
      id="top"
      className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-[var(--color-base)] pt-16"
    >
      {/* Atmospheric grid + scan */}
      <div className="grid-backdrop absolute inset-0 opacity-70" />
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 70% 55% at 50% 38%, rgba(201,162,39,0.10) 0%, transparent 70%)',
        }}
      />
      <div
        className="absolute left-1/2 top-0 h-[2px] w-[70%] -translate-x-1/2"
        style={{
          background:
            'linear-gradient(90deg, transparent, rgba(56,189,248,0.5), transparent)',
          animation: 'scan 7s ease-in-out infinite',
        }}
      />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-[var(--color-base)] to-transparent" />

      <div className="relative z-10 mx-auto w-full max-w-5xl px-5 text-center sm:px-8">
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
        >
          {/* Eyebrow */}
          <motion.div
            variants={staggerItem}
            className="mx-auto mb-7 inline-flex items-center gap-2 rounded-full border border-[var(--color-line)] bg-white/[0.03] px-4 py-1.5 backdrop-blur-sm"
          >
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--color-cyan)] opacity-60" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[var(--color-cyan)]" />
            </span>
            <span className="text-xs tracking-wide text-[var(--color-ink-soft)]">
              Enterprise AI Video Intelligence &amp; Cybersecurity Platform
            </span>
          </motion.div>

          {/* Headline */}
          <motion.h1
            variants={staggerItem}
            className="font-display text-[clamp(2.6rem,7vw,5.5rem)] font-bold leading-[0.98] tracking-tight text-white"
          >
            Beyond Surveillance.
            <br />
            <span className="text-gold-grad">Into Intelligence.</span>
          </motion.h1>

          {/* Subhead */}
          <motion.p
            variants={staggerItem}
            className="mx-auto mt-7 max-w-2xl text-base leading-relaxed text-[var(--color-ink-soft)] sm:text-lg"
          >
            Sentry365.ai transforms your existing IP camera infrastructure into an
            intelligent, cyber-resilient operational platform — detecting risks,
            accelerating investigations, and delivering actionable intelligence
            before situations escalate into incidents.
          </motion.p>

          {/* CTAs */}
          <motion.div
            variants={staggerItem}
            className="mt-9 flex flex-col items-center justify-center gap-3.5 sm:flex-row"
          >
            <a
              href="#contact"
              className="group inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--color-gold)] px-7 py-3.5 text-sm font-semibold text-[#0A0E1A] transition-all duration-300 hover:bg-[var(--color-gold-light)] hover:shadow-[0_0_36px_-8px_rgba(201,162,39,0.7)] sm:w-auto"
            >
              Request a Demo
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </a>
            <a
              href="#platform"
              className="group inline-flex w-full items-center justify-center gap-2 rounded-full border border-[var(--color-line)] px-7 py-3.5 text-sm font-semibold text-white transition-all duration-300 hover:border-[var(--color-cyan)]/50 hover:bg-white/[0.03] sm:w-auto"
            >
              <PlayCircle className="h-4 w-4 text-[var(--color-cyan)]" />
              Explore the Platform
            </a>
          </motion.div>

          {/* Trust line */}
          <motion.div
            variants={staggerItem}
            className="mt-8 inline-flex items-center gap-2 text-xs text-[var(--color-ink-faint)]"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-[var(--color-secure)]" />
            Cybersecurity embedded by design · Modernize, not replace · A 365 Security Management Group platform
          </motion.div>
        </motion.div>
      </div>

      {/* Mantra strip */}
      <motion.div
        variants={fadeInUp}
        initial="hidden"
        animate="visible"
        transition={{ delay: 0.8 }}
        className="relative z-10 mt-14 flex w-full max-w-3xl items-center justify-center gap-3 px-5 sm:gap-8"
      >
        {mantra.map((word, i) => (
          <div key={word} className="flex items-center gap-3 sm:gap-8">
            <span className="font-display text-sm font-medium tracking-[0.18em] text-[var(--color-ink-soft)] sm:text-base">
              {word}
            </span>
            {i < mantra.length - 1 && (
              <span className="h-1 w-1 rounded-full bg-[var(--color-gold)]/60" />
            )}
          </div>
        ))}
      </motion.div>
    </section>
  )
}
