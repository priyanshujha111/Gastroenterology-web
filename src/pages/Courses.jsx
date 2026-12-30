import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import Breadcrumb from '../components/Breadcrumb.jsx'
import CourseFeedState from '../components/CourseFeedState.jsx'
import CTASection from '../components/CTASection.jsx'
import CourseImage from '../components/CourseImage.jsx'
import { COUNSELLOR_PHONE_DISPLAY, useCourseList } from '../api/courseList.js'
import { COURSE_TYPES, courseTypeFromPath, courseTypePath, sameType } from '../data/courseTypes.js'

const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary'

// Fixed tabs: "All" plus one per course type.
const TYPE_TABS = [{ type: 'All', label: 'All' }, ...COURSE_TYPES]
const SEARCH_DEBOUNCE_MS = 180

/** Old /courses?type=Fellowship links → the new path. Other query params (e.g. utm_*) are kept. */
function oldTypeRedirect({ pathname, search, hash }) {
  const params = new URLSearchParams(search)
  const path = courseTypePath(params.get('type'))
  if (path === '/courses' || courseTypeFromPath(pathname) !== 'All') return null
  params.delete('type')
  return { pathname: path, search: params.toString(), hash }
}

export default function Courses() {
  const { status, courses, error, retry } = useCourseList()
  const location = useLocation()
  const navigate = useNavigate()
  // Active tab lives in the URL path (/courses/fellowships), so the footer's "Courses types" links open the right tab.
  const activeType = courseTypeFromPath(location.pathname)
  const setActiveType = (type) => navigate(courseTypePath(type), { replace: true, state: { fromTab: true } })

  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  useEffect(() => {
    const id = setTimeout(() => setDebouncedQuery(query.trim()), SEARCH_DEBOUNCE_MS)
    return () => clearTimeout(id)
  }, [query])

  // Arriving by a link (not a tab click) starts with an empty search, so old text can't hide the results.
  const { key, state } = location
  useEffect(() => {
    if (state?.fromTab) return
    setQuery('')
    setDebouncedQuery('')
  }, [key, state])

  // Tab counts are per type over the whole list (not narrowed by the search).
  const typeCounts = useMemo(() => {
    const counts = { All: courses.length }
    for (const { type } of TYPE_TABS.slice(1)) counts[type] = courses.filter((c) => sameType(c.type, type)).length
    return counts
  }, [courses])

  const visible = useMemo(() => {
    const q = debouncedQuery.toLowerCase()
    return courses.filter(
      (c) =>
        (activeType === 'All' || sameType(c.type, activeType)) &&
        (!q || (c.name || '').toLowerCase().includes(q)),
    )
  }, [courses, activeType, debouncedQuery])

  const clearSearch = () => {
    setQuery('')
    setDebouncedQuery('')
  }
  const clearAll = () => {
    clearSearch()
    setActiveType('All')
  }
  const activeLabel = TYPE_TABS.find((t) => t.type === activeType)?.label

  const redirectTo = oldTypeRedirect(location)
  if (redirectTo) return <Navigate to={redirectTo} replace />

  return (
    <>
      <title>Gastroenterology Courses | MGA Gastroenterology</title>
      <meta
        name="description"
        content="Explore Gastroenterology certificate, fellowship and PG diploma programmes for doctors from Medical Global Academy."
      />

      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-linear-to-br from-[#0B1F3A] via-[#0C2A44] to-[#0A3B47] text-white">
        <div aria-hidden="true" className="pointer-events-none absolute -top-32 -right-24 -z-10 h-96 w-96 rounded-full bg-[#14B8A6]/25 blur-3xl" />
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-5 sm:py-14 lg:px-6 lg:py-20">
          <Breadcrumb tone="dark" items={[{ label: 'Courses' }]} />
          <h1 className="mt-5 font-display text-3xl leading-tight font-medium sm:text-4xl lg:text-5xl">
            Gastroenterology programmes for doctors
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/80 sm:text-lg">
            Certificate, fellowship and PG diploma programmes from Medical Global Academy, built around your clinical work.
          </p>
        </div>
      </section>

      {/* Listing */}
      <section className="bg-linear-to-b from-[#F4FBFA] via-white to-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-5 sm:py-14 lg:px-6 lg:py-20">
          <p className="mb-6 max-w-3xl border-l-2 border-primary/30 pl-3 text-sm leading-relaxed sm:mb-8 sm:text-xs text-pretty text-text/60">
            Please Note: This is not a 2-year Government PG Diploma program. The course is a professional
            upskilling/certification 1-Year program designed for eligible medical professionals.
          </p>
          {status !== 'ready' ? (
            <CourseFeedState status={status} error={error} onRetry={retry} />
          ) : (
            <>
              {/* Tabs + search. Phones: tabs scroll sideways in one row, search full width below.
                  640px+: tabs wrap. 1024px+: tabs left, search right. */}
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div
                  role="group"
                  aria-label="Filter by programme type"
                  className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 scrollbar-none sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:py-0 [&::-webkit-scrollbar]:hidden"
                >
                  {TYPE_TABS.map(({ type, label }) => {
                    const active = type === activeType
                    const count = typeCounts[type] ?? 0
                    return (
                      <button
                        key={type}
                        type="button"
                        aria-pressed={active}
                        disabled={type !== 'All' && count === 0}
                        onClick={() => setActiveType(type)}
                        className={`h-11 shrink-0 rounded-full px-4 text-sm font-semibold whitespace-nowrap sm:h-10 sm:px-5 transition disabled:cursor-not-allowed disabled:opacity-50 ${focusRing} ${
                          active
                            ? 'bg-primary text-white shadow-soft'
                            : 'bg-white text-secondary ring-1 ring-primary/15 hover:bg-[#F4FBFA]'
                        }`}
                      >
                        {label} <span className={`font-medium ${active ? 'text-white/80' : 'text-text/60'}`}>({count})</span>
                      </button>
                    )
                  })}
                </div>

                <div className="relative w-full lg:w-80">
                  <label htmlFor="course-search" className="sr-only">
                    Search courses by name
                  </label>
                  <SearchIcon className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-text/50" />
                  <input
                    id="course-search"
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search courses, e.g. endoscopy"
                    autoComplete="off"
                    enterKeyHint="search"
                    className="h-11 w-full rounded-full bg-white pr-11 pl-11 text-base text-text shadow-soft ring-1 ring-primary/15 transition placeholder:text-text/50 focus:ring-2 focus:ring-primary focus:outline-none sm:text-sm [&::-webkit-search-cancel-button]:appearance-none"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={clearSearch}
                      aria-label="Clear search"
                      className={`absolute top-1/2 right-1 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-text/60 transition hover:bg-[#F4FBFA] hover:text-text ${focusRing}`}
                    >
                      <CloseIcon />
                    </button>
                  )}
                </div>
              </div>

              <p className="mt-4 text-sm text-text/70" aria-live="polite">
                {visible.length} {visible.length === 1 ? 'programme' : 'programmes'}
                {debouncedQuery && <> matching &ldquo;{debouncedQuery}&rdquo;</>}
              </p>

              {visible.length > 0 ? (
                <ul className="mt-5 grid gap-5 sm:mt-6 sm:gap-6 md:grid-cols-2 lg:grid-cols-3 lg:gap-8">
                  {visible.map((course) => (
                    <li key={course.id ?? course.slug}>
                      <CourseListCard course={course} />
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="mt-6 flex flex-col items-center rounded-2xl bg-white px-6 py-14 text-center shadow-soft ring-1 ring-black/5">
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <SearchIcon className="h-5 w-5" />
                  </span>
                  <h2 className="mt-4 text-lg font-bold text-[#0B1F3A]">No courses found</h2>
                  <p className="mt-2 max-w-md text-sm leading-relaxed text-text/70">
                    No {activeType === 'All' ? '' : `${activeLabel} `}courses match &ldquo;{debouncedQuery}&rdquo;. Try a
                    different word, or clear the search and filters.
                  </p>
                  <button
                    type="button"
                    onClick={clearAll}
                    className={`mt-6 h-11 rounded-full bg-primary px-5 text-sm font-semibold text-white shadow-soft transition hover:bg-primary-dark ${focusRing}`}
                  >
                    Clear search and filters
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </section>

      <CTASection
        title="Not sure which programme fits you?"
        text={`Talk to our counsellor on ${COUNSELLOR_PHONE_DISPLAY} and we will help you choose.`}
        buttonLabel="Book a Seat"
        compact
      />
    </>
  )
}

function SearchIcon({ className = 'h-4 w-4' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  )
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  )
}

function ClockIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  )
}

function CourseListCard({ course }) {
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl bg-white shadow-soft ring-1 ring-black/5 transition duration-300 ease-out hover:-translate-y-1 hover:shadow-soft-lg motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      {/* Image + type badge */}
      <div className="relative aspect-[16/10] overflow-hidden">
        <CourseImage
          course={course}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105 motion-reduce:transition-none"
        />
        <div className="absolute top-3 left-3 flex flex-wrap gap-2">
          {course.type && (
            <span className="rounded-full bg-[#1E5BB8] px-3.5 py-1 text-xs font-semibold text-white shadow-soft">
              {course.type}
            </span>
          )}
          {course.popular && (
            <span className="rounded-full bg-gold-light px-3.5 py-1 text-xs font-semibold text-secondary">
              Popular
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        {/* Pills */}
        <div className="flex flex-wrap gap-2">
          {course.durationLabel && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF2F7] px-3 py-1.5 text-xs font-semibold text-[#0B1F3A]">
              <ClockIcon />
              {course.durationLabel}
            </span>
          )}
          <span className="inline-flex items-center rounded-full bg-[#EEF2F7] px-3 py-1.5 text-xs font-semibold text-text/60">
            All levels
          </span>
        </div>

        <h2 className="mt-4 text-lg leading-snug font-bold text-[#0B1F3A] sm:text-xl">{course.name}</h2>

        {course.description && (
          <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-text/70">{course.description}</p>
        )}

        <Link
          to={`/courses/${course.slug}`}
          className={`mt-auto inline-flex min-h-11 items-center gap-1.5 self-start rounded pt-4 text-sm font-bold text-[#F26B3A] transition hover:gap-2.5 ${focusRing}`}
        >
          View program <span aria-hidden="true">→</span>
        </Link>
      </div>
    </article>
  )
}