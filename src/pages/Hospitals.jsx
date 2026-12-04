import { useMemo, useState } from 'react'
import Breadcrumb from '../components/Breadcrumb.jsx'
import CTASection from '../components/CTASection.jsx'
import Reveal from '../components/Reveal.jsx'
import HospitalLogo from '../components/HospitalLogo.jsx'
import { staggerDelay } from '../hooks/useReveal.js'
import { useHospitals } from '../api/hospitals.js'

/*
 * Hospital network page (/hospitals).
 * Every hospital from GET /api/hospitals as a logo card, with a search box.
 * Each card shows the logo, name and location (address).
 */
const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary'

function HospitalCard({ hospital, index }) {
  return (
    <li className="h-full">
      <Reveal delay={staggerDelay(index % 8)} className="h-full">
        <article className="group relative flex h-full flex-col items-center overflow-hidden rounded-2xl bg-white p-3 text-center shadow-soft ring-1 ring-primary/10 transition duration-300 ease-out hover:-translate-y-1 hover:shadow-soft-lg hover:ring-primary/30 sm:rounded-3xl sm:p-5 md:p-6">
          {/* Teal → amber top line that appears on hover */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-linear-to-r from-primary via-primary-light to-gold-light transition-transform duration-500 ease-out group-hover:scale-x-100"
          />
          <div className="flex h-24 w-full items-center justify-center rounded-xl bg-linear-to-b from-support/70 to-white p-3 ring-1 ring-primary/5 sm:h-28 sm:rounded-2xl sm:p-4 md:h-32">
            <HospitalLogo
              hospital={hospital}
              initialsClassName="text-2xl md:text-3xl"
              fallbackClassName="h-16 w-16 rounded-2xl shadow-soft sm:h-20 sm:w-20 md:h-24 md:w-24"
            />
          </div>
          <h2 className="mt-3 flex min-h-[3rem] items-center font-display text-[0.9375rem] leading-snug sm:mt-5 sm:text-base font-medium text-secondary md:text-lg">
            {hospital.name}
          </h2>
          {hospital.location && (
            <address className="mt-2 flex items-start justify-center gap-1.5 text-sm leading-snug text-text/65 not-italic">
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="mt-0.5 shrink-0 text-primary"
              >
                <path d="M12 21s-7-6.1-7-11.5a7 7 0 0 1 14 0C19 14.9 12 21 12 21z" />
                <circle cx="12" cy="9.5" r="2.5" />
              </svg>
              <span>{hospital.location}</span>
            </address>
          )}
        </article>
      </Reveal>
    </li>
  )
}

export default function Hospitals() {
  const { status, hospitals, retry } = useHospitals()
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return q
      ? hospitals.filter((h) => h.name.toLowerCase().includes(q) || h.location.toLowerCase().includes(q))
      : hospitals
  }, [hospitals, query])

  return (
    <>
      <title>Our Hospital Network | MGA Gastroenterology</title>
      <meta
        name="description"
        content="Hospitals and clinics across India in the Medical Global Academy network."
      />

      {/* 1 ── Header band (same pattern as Support / Sitemap), with live counts */}
      <section className="relative isolate overflow-hidden bg-linear-to-b from-support to-transparent">
        <div aria-hidden="true" className="pointer-events-none absolute -top-32 -right-32 -z-10 h-96 w-96 rounded-full bg-primary-light/15 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute top-24 -left-40 -z-10 h-72 w-72 rounded-full bg-gold-light/10 blur-3xl" />
        <div className="mx-auto max-w-7xl px-4 pt-8 pb-8 sm:px-5 sm:pt-12 sm:pb-10 md:pt-16 md:pb-14 lg:px-6">
          <Breadcrumb items={[{ label: 'Hospitals' }]} />
          <div className="mt-5 flex flex-col gap-6 sm:mt-6 sm:gap-8 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold tracking-[0.2em] text-secondary uppercase">Hospital network</p>
              <h1 className="mt-3 font-display text-3xl leading-tight font-medium text-primary sm:text-4xl md:text-5xl">
                Our hospital network
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-text/70 md:text-lg">
                Hospitals and clinics across India that are part of the Medical Global Academy network.
              </p>
            </div>

            {status === 'ready' && (
              <dl className="flex shrink-0 gap-3 max-sm:w-full">
                <div className="min-w-0 flex-1 rounded-2xl bg-white px-5 py-4 shadow-soft ring-1 ring-primary/10 sm:flex-none sm:px-6">
                  <dt className="text-xs font-semibold tracking-[0.16em] text-text/60 uppercase">Hospitals</dt>
                  <dd className="mt-1 font-display text-3xl font-semibold text-primary">{hospitals.length}</dd>
                </div>
                <div className="min-w-0 flex-1 rounded-2xl bg-secondary px-5 py-4 shadow-soft sm:flex-none sm:px-6">
                  <dt className="text-xs font-semibold tracking-[0.16em] text-white/70 uppercase">Across</dt>
                  <dd className="mt-1 font-display text-3xl font-semibold text-gold-light">India</dd>
                </div>
              </dl>
            )}
          </div>
        </div>
      </section>

      {/* 2 ── Search + grid */}
      <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-5 sm:pb-16 md:pb-20 lg:px-6">
        {status === 'ready' && (
          <div className="mb-6 flex flex-col gap-3 sm:mb-8 sm:flex-row sm:items-center sm:justify-between">
            <label className="relative block w-full sm:max-w-sm">
              <span className="sr-only">Search hospitals</span>
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-text/50"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="M20 20l-3.5-3.5" />
              </svg>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by hospital name or city"
                className="h-12 w-full rounded-xl bg-white pr-4 pl-11 text-base text-text shadow-soft ring-1 ring-primary/15 placeholder:text-text/50 focus:ring-2 focus:ring-primary focus:outline-none"
              />
            </label>
            <p aria-live="polite" className="text-sm text-text/60">
              Showing <span className="font-semibold text-secondary">{filtered.length}</span> of {hospitals.length}
            </p>
          </div>
        )}

        {status === 'loading' && (
          <ul aria-busy="true" aria-label="Loading hospitals" className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">
            {Array.from({ length: 8 }, (_, i) => (
              <li key={i} className="h-56 animate-pulse rounded-3xl bg-white/70 shadow-soft md:h-64" />
            ))}
          </ul>
        )}

        {status === 'error' && (
          <div className="flex flex-col items-center rounded-3xl bg-white/80 px-6 py-12 text-center sm:px-8 sm:py-16 shadow-soft">
            <p className="font-display text-2xl text-primary">We couldn’t load the hospital list right now</p>
            <p className="mt-2 max-w-md text-base leading-relaxed text-text/70">Please try again in a moment.</p>
            <button
              type="button"
              onClick={retry}
              className={`mt-8 inline-flex h-12 items-center rounded-xl bg-primary px-6 text-sm font-semibold text-white shadow-soft transition duration-300 hover:-translate-y-0.5 hover:bg-primary-dark hover:shadow-soft-lg ${focusRing}`}
            >
              Try again
            </button>
          </div>
        )}

        {status === 'ready' &&
          (filtered.length > 0 ? (
            <ul className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">
              {filtered.map((h, i) => (
                <HospitalCard key={`${h.name}-${i}`} hospital={h} index={i} />
              ))}
            </ul>
          ) : (
            <div className="rounded-3xl bg-white/80 px-6 py-12 text-center sm:px-8 sm:py-14 shadow-soft ring-1 ring-primary/10">
              <p className="font-display text-xl text-primary">No hospital matches “{query.trim()}”</p>
              <button
                type="button"
                onClick={() => setQuery('')}
                className={`mt-6 inline-flex h-11 items-center rounded-xl bg-white px-5 text-sm font-semibold text-secondary ring-1 ring-secondary/20 transition hover:shadow-soft ${focusRing}`}
              >
                Clear search
              </button>
            </div>
          ))}
      </section>

      <CTASection
        title={
          <>
            Take the Next Step in Your <strong>Medical Learning Journey.</strong>
          </>
        }
        text="Explore our Gastroenterology programmes and learn through structured medical education."
        buttonLabel="Explore Courses"
        to="/courses"
        compact
      />
    </>
  )
}
