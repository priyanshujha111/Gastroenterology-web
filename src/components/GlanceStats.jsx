import { useEffect, useRef, useState } from 'react'
import { useReveal } from '../hooks/useReveal.js'
import { useCourseCounts } from '../api/lms.js'

/*
 * "MGA at a Glance": live programme counts from the LMS, on the footer's navy/teal palette
 * with the mint accent (#5EEAD4) used by the footer CTA pill.
 * Numbers count up from 0 the first time the panel scrolls into view
 * (IntersectionObserver via useReveal + requestAnimationFrame, no library).
 * 375px: 2 × 2 · 768px+: 4 in a row.
 */

const icons = {
  book: 'M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2V5z M4 19a2 2 0 012-2h13 M8 7h7',
  cap: 'M12 3L2 8l10 5 10-5-10-5z M6 10.5V16c0 1.5 2.7 3 6 3s6-1.5 6-3v-5.5',
  ribbon: 'M12 15a6 6 0 100-12 6 6 0 000 12z M8.2 13.9L7 22l5-3 5 3-1.2-8.1',
  scroll: 'M8 3h10a2 2 0 012 2v2h-4 M16 7v12a2 2 0 01-2 2H6a2 2 0 01-2-2v-2h10 M8 3a2 2 0 00-2 2v12 M9 8h4 M9 12h4',
}

const ITEMS = [
  { key: 'total', label: 'Active Programs', icon: icons.book },
  { key: 'fellowship', label: 'Fellowships', icon: icons.cap },
  { key: 'certificate', label: 'Certificates', icon: icons.ribbon },
  { key: 'pgDiploma', label: 'PG Diplomas', icon: icons.scroll },
]

const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** Animates from the last shown value to `target` once `run` is true (ease-out, ~1.4 s). */
function useCountUp(target, run, duration = 1400) {
  const [value, setValue] = useState(0)
  const shown = useRef(0)

  useEffect(() => {
    if (!run || target == null) return undefined
    const from = shown.current
    const frame = { id: 0, start: 0 }
    const tick = (now) => {
      frame.start ||= now
      const p = reducedMotion() ? 1 : Math.min(1, (now - frame.start) / duration)
      const v = Math.round(from + (target - from) * (1 - (1 - p) ** 3))
      shown.current = v
      setValue(v)
      if (p < 1) frame.id = requestAnimationFrame(tick)
    }
    frame.id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame.id)
  }, [target, run, duration])

  return value
}

function Stat({ label, icon, target, run }) {
  const value = useCountUp(target, run)
  return (
    <li className="flex min-w-0 flex-col items-center rounded-2xl border border-white/10 bg-white/5 px-3 py-5 text-center transition-colors duration-300 hover:border-[#5EEAD4]/40 hover:bg-white/10 motion-reduce:transition-none">
      <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#14B8A6]/15 text-[#5EEAD4] ring-1 ring-[#14B8A6]/30">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d={icon} />
        </svg>
      </span>
      <p className="mt-4 font-display text-3xl leading-none font-semibold tracking-tight tabular-nums md:text-4xl lg:text-3xl xl:text-4xl">
        {target == null ? (
          <span aria-hidden="true" className="inline-block h-[1em] w-16 animate-pulse rounded-md bg-white/15 align-middle motion-reduce:animate-none" />
        ) : (
          <>
            <span aria-hidden="true">
              {value.toLocaleString('en-IN')}
              <span className="text-[#5EEAD4]">+</span>
            </span>
            <span className="sr-only">{target.toLocaleString('en-IN')}+</span>
          </>
        )}
      </p>
      <p className="mt-2 text-sm leading-snug text-white/70">{label}</p>
    </li>
  )
}

export default function GlanceStats({ className = '' }) {
  const { counts } = useCourseCounts()
  const { ref, visible } = useReveal({ threshold: 0.3 })

  return (
    <div
      ref={ref}
      aria-busy={!counts}
      className={`relative isolate overflow-hidden rounded-3xl bg-linear-to-br from-[#0B1F3A] via-[#0C2A44] to-[#0A3B47] p-6 text-white shadow-soft-lg ring-1 ring-[#14B8A6]/20 sm:p-8 ${className}`}
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-[#14B8A6]/70 to-transparent" />
      <div aria-hidden="true" className="pointer-events-none absolute -top-24 -right-20 -z-10 h-64 w-64 rounded-full bg-[#14B8A6]/20 blur-3xl" />

      <h3 className="inline-flex items-center gap-3 text-xs font-semibold tracking-[0.22em] text-[#5EEAD4] uppercase">
        <span aria-hidden="true" className="h-px w-8 bg-[#5EEAD4]" />
        MGA at a Glance
      </h3>

      <ul className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
        {ITEMS.map((item) => (
          <Stat key={item.key} label={item.label} icon={item.icon} target={counts?.[item.key] ?? null} run={visible} />
        ))}
      </ul>
    </div>
  )
}
