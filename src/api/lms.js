import { useEffect, useState } from 'react'
import { courseImageUrl } from './courseList.js'
import { fetchAllCourses } from './courseFeed.js'

/* ============================================================================
 * MGA LMS: Gastroenterology course feed
 * ----------------------------------------------------------------------------
 * GET https://24x7.medicalglobalacademy.com/api/course-list
 *
 * Observed response (inspected 2026-11-06):
 *   - A plain top-level ARRAY of course objects (321 on 2026-11-06; 509 / ~820 KB on 2026-11-20).
 *   - No pagination: page / per_page / limit are ignored; the full array is always returned.
 *   - CORS: Access-Control-Allow-Origin: * (checked 2026-11-20), so the browser can fetch it directly.
 *   - NO server-side filtering: ?category=, ?category_id=, ?department=,
 *     ?specialty=, ?search=, ?filter= are all ignored. We filter client-side.
 *   - Per course: id, name, slug, type ('Fellowship' | 'Pg Diploma' | 'Certificate'),
 *     category ({ id, name, … } or null), category_id, department (JSON array
 *     *as a string*, or null), description (plain text, hard-wrapped with \r\n),
 *     fee, total_fee, online_cpd, hybrid_cpd, duration (6 | 12, no unit),
 *     start_date, image (bare filename), image_alt, top_courses (0 | 1), actd, …
 *   - No `mode` field and no course URL field.
 * ========================================================================== */

export const LMS_CONFIG = {
  baseUrl: 'https://24x7.medicalglobalacademy.com',
  endpoint: '/api/course-list',
}

/* ── Which courses belong on this site ─────────────────────────────────────── */

const SPECIALTY = 'gastroenterology'

/**
 * Explicit allowlist for GI courses the category rule can't catch.
 *   203  Fellowship in Pediatric Gastroenterology: its category is "Pediatrics"
 *        (Gastroenterology appears only in its department list), so the category
 *        rule misses it, but it's a gastroenterology programme and belongs here.
 * Deliberately NOT included (decided with the MGA team):
 *   55   Fellowship in GI Surgery (belongs to the Surgery vertical)
 *   91   Fellowship in GI Oncology, 322 Fellowship in Clinical Nutrition
 */
const EXTRA_COURSE_IDS = new Set([203])

/**
 * A course is Gastroenterology when:
 *   - its category name is "Gastroenterology" (case-insensitive), OR
 *   - it has NO category and its name contains "Gastroenterology"
 *     (e.g. id 225 "Certificate In Gastroenterology", which is uncategorised), OR
 *   - its id is in EXTRA_COURSE_IDS.
 */
export function matchesGastroenterology(raw) {
  if (EXTRA_COURSE_IDS.has(raw?.id)) return true
  const categoryName = raw?.category?.name
  if (categoryName) return categoryName.trim().toLowerCase() === SPECIALTY
  return typeof raw?.name === 'string' && raw.name.toLowerCase().includes(SPECIALTY)
}

/* ── Response → app shape ──────────────────────────────────────────────────── */

// (The "expected a top-level array" check now lives in courseFeed.js.)

// TODO: Confirm with LMS team whether online_cpd/hybrid_cpd are full program prices
// and whether currency is always INR. Until then we show only `fee`, labelled
// "Registration Fee", formatted as INR.
const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })

/** Description is hard-wrapped with \r\n mid-sentence; join it back into flowing text. */
const cleanText = (s) => (typeof s === 'string' ? s.replace(/\s*\r?\n\s*/g, ' ').replace(/\s{2,}/g, ' ').trim() : '')

/**
 * Mode is derived (the API has no mode field):
 *   both online_cpd and hybrid_cpd > 0 → "Online · Hybrid"
 *   only one > 0                       → that one alone
 *   both 0 (certificates)              → undefined, so no mode badge is shown
 */
function deriveMode(raw) {
  const online = raw.online_cpd > 0
  const hybrid = raw.hybrid_cpd > 0
  if (online && hybrid) return 'Online · Hybrid'
  if (online) return 'Online'
  if (hybrid) return 'Hybrid'
  return undefined
}

/**
 * Normalised course used by CourseCard / Courses / CourseDetail:
 *   { id, slug, name, type, description, duration, durationMonths, fee, feeLabel,
 *     mode, startDate, featured, url, imageUrl, imageAlt }
 */
export function mapCourse(raw) {
  const months = Number.isFinite(raw.duration) && raw.duration > 0 ? raw.duration : undefined
  return {
    id: raw.id,
    slug: raw.slug,
    name: cleanText(raw.name),
    imageUrl: courseImageUrl(raw.image), // raw.image is a bare filename
    imageAlt: raw.image_alt || cleanText(raw.name),
    type: raw.type || undefined,
    description: cleanText(raw.description),
    durationMonths: months,
    duration: months ? `${months} months` : undefined, // unit assumed: months
    fee: raw.fee > 0 ? inr.format(raw.fee) : undefined,
    feeLabel: 'Registration Fee',
    mode: deriveMode(raw),
    startDate: raw.start_date || undefined,
    featured: raw.top_courses === 1,
    // Detail route is /courses/:slug (CourseDetail looks courses up by slug, same as Courses.jsx).
    url: raw.slug ? `/courses/${raw.slug}` : `/courses/${raw.id}`,
  }
}

/* ── Fetching (one shared request for the whole app) ───────────────────────── */

// The raw list download itself lives in courseFeed.js (shared with courseList.js).
let coursesPromise = null

/** Gastroenterology courses only, mapped for the cards. */
export function fetchGastroCourses() {
  if (!coursesPromise) {
    coursesPromise = fetchAllCourses()
      .then((all) => {
        const matched = all.filter(matchesGastroenterology)
        if (import.meta.env.DEV) {
          console.info(`[lms] ${all.length} courses from API, ${matched.length} matched Gastroenterology`)
        }
        // Courses flagged top_courses first, otherwise keep API order.
        return matched.map(mapCourse).sort((a, b) => Number(b.featured) - Number(a.featured))
      })
      .catch((err) => {
        coursesPromise = null
        throw err
      })
  }
  return coursesPromise
}

/**
 * React hook around fetchGastroCourses.
 * status: 'loading' | 'ready' | 'empty' | 'error'
 * ('empty' = the API answered but nothing matched; pages show "listings on their way".)
 */
export function useGastroCourses() {
  const [state, setState] = useState({ status: 'loading', courses: [], error: null })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    fetchGastroCourses()
      .then((courses) => {
        if (active) setState({ status: courses.length ? 'ready' : 'empty', courses, error: null })
      })
      .catch((error) => {
        if (active) setState({ status: 'error', courses: [], error })
      })
    return () => {
      active = false
    }
  }, [attempt])

  const retry = () => {
    setState((s) => ({ ...s, status: 'loading' }))
    setAttempt((n) => n + 1)
  }

  return { ...state, retry }
}

/* ── "MGA at a Glance" counts (whole MGA catalogue, not just GI) ───────────── */

// Shown if the API fails, is blocked or takes too long. Never zeros, never an error.
// Live figures as of 2026-11-20; update when the catalogue changes noticeably.
export const FALLBACK_COURSE_COUNTS = { total: 509, fellowship: 398, certificate: 47, pgDiploma: 64 }

const COUNTS_CACHE_KEY = 'mga:course-counts:v1'
const COUNTS_TIMEOUT_MS = 8000

function readCachedCounts() {
  try {
    const c = JSON.parse(sessionStorage.getItem(COUNTS_CACHE_KEY))
    return c && Number(c.total) > 0 ? c : null
  } catch {
    return null
  }
}

export function countCourseTypes(all) {
  const counts = { total: all.length, fellowship: 0, certificate: 0, pgDiploma: 0 }
  for (const c of all) {
    const t = String(c?.type ?? '').trim().toLowerCase()
    if (t === 'fellowship') counts.fellowship += 1
    else if (t === 'certificate') counts.certificate += 1
    else if (t === 'pg diploma') counts.pgDiploma += 1
  }
  return counts
}

function fetchCourseCounts() {
  return fetchAllCourses().then((all) => {
    const counts = countCourseTypes(all)
    if (!counts.total) throw new Error('Course API returned an empty list')
    try {
      sessionStorage.setItem(COUNTS_CACHE_KEY, JSON.stringify(counts))
    } catch {
      /* storage blocked (private mode etc.): counts just aren't cached */
    }
    return counts
  })
}

/**
 * status: 'loading' | 'live' | 'fallback'. `counts` is null only while loading.
 * Session cache → instant. Failure or >8 s → fallback numbers. If the live data
 * lands after the timeout, it replaces the fallback (the count-up animates across).
 */
export function useCourseCounts() {
  const [state, setState] = useState(() => {
    const cached = readCachedCounts()
    return cached ? { status: 'live', counts: cached } : { status: 'loading', counts: null }
  })

  useEffect(() => {
    if (readCachedCounts()) return undefined
    let active = true
    const timer = setTimeout(() => {
      if (active) setState((s) => (s.status === 'loading' ? { status: 'fallback', counts: FALLBACK_COURSE_COUNTS } : s))
    }, COUNTS_TIMEOUT_MS)
    fetchCourseCounts()
      .then((counts) => active && setState({ status: 'live', counts }))
      .catch((err) => {
        if (import.meta.env.DEV) console.warn('[lms] course counts unavailable, using fallback', err)
        if (active) setState({ status: 'fallback', counts: FALLBACK_COURSE_COUNTS })
      })
      .finally(() => clearTimeout(timer))
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [])

  return state
}
