import Reveal from './Reveal.jsx'
import { PlaceholderTag } from './Placeholder.jsx'
import { staggerDelay, useReveal } from '../hooks/useReveal.js'
import { useCountUp } from '../hooks/useCountUp.js'
import { stats, STATS_ARE_PLACEHOLDERS } from '../data/stats.js'

/** Counts 0 → value (e.g. "12,500") once `run` is true; screen readers get the final figure. */
function CountUpValue({ value, suffix, run }) {
  const target = Number(String(value).replace(/,/g, ''))
  const shown = useCountUp(target, run)
  return (
    <>
      <span aria-hidden="true">
        {shown.toLocaleString('en-IN')}
        <span className="font-normal">{suffix}</span>
      </span>
      <span className="sr-only">{value}{suffix}</span>
    </>
  )
}

/**
 * Stat strip (About page). Reads the single source in src/data/stats.js.
 * Numbers count up from 0 the first time the strip scrolls into view.
 * Pass className for page-specific positioning, e.g. "-mt-20" to overlap a hero.
 */
export default function StatStrip({ className = '' }) {
  const { ref, visible } = useReveal({ threshold: 0.3 })
  return (
    <section aria-label="At a glance" className={`relative z-10 px-4 sm:px-5 lg:px-6 ${className}`}>
      <div className="mx-auto max-w-7xl">
        <dl ref={ref} className="grid grid-cols-2 gap-3 sm:gap-4 md:gap-6 lg:grid-cols-4">
          {stats.map((s, i) => (
            <Reveal key={s.label} delay={staggerDelay(i)} className="min-w-0 rounded-3xl bg-white p-4 shadow-soft ring-1 ring-primary/10 sm:p-6 md:p-8">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-secondary/10 text-secondary sm:h-12 sm:w-12 sm:rounded-2xl">
                <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d={s.icon} />
                </svg>
              </span>
              <div className="mt-4 flex flex-col-reverse sm:mt-6">
                <dt className="mt-1 text-sm leading-snug text-text/60">{s.label}</dt>
                <dd className="font-display text-2xl font-semibold tracking-tight text-primary tabular-nums sm:text-3xl md:text-4xl xl:text-5xl">
                  <CountUpValue value={s.value} suffix={s.suffix} run={visible} />
                </dd>
              </div>
            </Reveal>
          ))}
        </dl>
        {STATS_ARE_PLACEHOLDERS && (
          <div className="mt-6 text-center text-text/50">
            <PlaceholderTag>Placeholder figures, replace before launch</PlaceholderTag>
          </div>
        )}
      </div>
    </section>
  )
}
