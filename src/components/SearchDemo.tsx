'use client'

import { motion } from 'framer-motion'
import { Search, Sparkles, Clock } from 'lucide-react'
import { fadeInUp, fadeInRight, viewportOnce } from '@/lib/animations'

const results = [
  { cam: 'CAM-04 · Main Lobby', time: '09:14:22', match: '98%' },
  { cam: 'CAM-11 · East Corridor', time: '09:15:07', match: '96%' },
  { cam: 'CAM-18 · Loading Area', time: '09:16:41', match: '93%' },
]

export function SearchDemo() {
  return (
    <section className="relative overflow-hidden border-y border-[var(--color-line)] bg-[var(--color-surface)] py-24">
      <div className="grid-backdrop-gold absolute inset-0 opacity-40" />
      <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 sm:px-8 lg:grid-cols-2">
        {/* Copy */}
        <motion.div
          variants={fadeInUp}
          initial="hidden"
          whileInView="visible"
          viewport={viewportOnce}
        >
          <p className="kicker text-[var(--color-gold)]">Intelligence in Action</p>
          <h2 className="mt-4 font-display text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl">
            Investigations that took hours now take seconds
          </h2>
          <p className="mt-5 text-[var(--color-ink-muted)]">
            Instead of scrubbing through recordings by camera and timestamp, authorized
            users simply describe what they need. Sentry365.ai analyzes indexed video
            metadata and returns matching events instantly.
          </p>

          <div className="mt-8 flex items-center gap-6">
            <div>
              <p className="font-display text-4xl font-bold text-[var(--color-ink-faint)] line-through decoration-2">
                3 hrs
              </p>
              <p className="mt-1 text-xs uppercase tracking-wide text-[var(--color-ink-faint)]">
                Manual review
              </p>
            </div>
            <div className="text-[var(--color-gold)]">→</div>
            <div>
              <p className="font-display text-4xl font-bold text-gold-grad">15 sec</p>
              <p className="mt-1 flex items-center gap-1 text-xs uppercase tracking-wide text-[var(--color-secure)]">
                <Clock className="h-3 w-3" /> With Sentry365.ai
              </p>
            </div>
          </div>
        </motion.div>

        {/* Mock search UI */}
        <motion.div
          variants={fadeInRight}
          initial="hidden"
          whileInView="visible"
          viewport={viewportOnce}
          className="edge-sheen relative rounded-2xl border border-[var(--color-line)] bg-[var(--color-base)]/80 p-5 shadow-2xl backdrop-blur-sm"
        >
          {/* Window chrome */}
          <div className="mb-4 flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: '#334155' }} />
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: '#334155' }} />
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: '#334155' }} />
            <span className="ml-2 text-xs text-[var(--color-ink-faint)]">Sentry365.ai · Intelligent Search</span>
          </div>

          {/* Search bar */}
          <div className="flex items-center gap-3 rounded-xl border border-[var(--color-cyan)]/30 bg-white/[0.03] px-4 py-3">
            <Search className="h-4 w-4 shrink-0 text-[var(--color-cyan)]" />
            <span className="text-sm text-[var(--color-ink-soft)]">
              person carrying a backpack near the main lobby
            </span>
          </div>

          <div className="mt-3 flex items-center gap-2 text-xs text-[var(--color-ink-faint)]">
            <Sparkles className="h-3.5 w-3.5 text-[var(--color-gold)]" />
            AI matched 3 events across 120 cameras in 0.8s
          </div>

          {/* Results */}
          <div className="mt-4 space-y-2.5">
            {results.map((r, i) => (
              <motion.div
                key={r.cam}
                initial={{ opacity: 0, x: 16 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.2 + i * 0.12, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                className="flex items-center gap-3 rounded-xl border border-[var(--color-line)] bg-[var(--color-elevated)] p-3"
              >
                <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-md bg-[#0A1120]">
                  <div className="grid-backdrop absolute inset-0 opacity-60" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="h-5 w-3.5 rounded-sm border border-[var(--color-cyan)]/70" />
                  </div>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-white">{r.cam}</p>
                  <p className="text-[0.7rem] text-[var(--color-ink-faint)]">{r.time}</p>
                </div>
                <span className="rounded-full bg-[var(--color-secure)]/10 px-2 py-0.5 text-[0.7rem] font-semibold text-[var(--color-secure)]">
                  {r.match}
                </span>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  )
}
