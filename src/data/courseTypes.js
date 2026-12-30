// Course-type filter pages. `type` is the exact LMS API value, `label` is what visitors see,
// `slug` is the last part of the page URL (/courses/fellowships).
export const COURSE_TYPES = [
  { type: 'Fellowship', label: 'Fellowship', slug: 'fellowships' },
  { type: 'Certificate', label: 'Certificate', slug: 'certificates' },
  { type: 'Pg Diploma', label: 'PG Diploma', slug: 'pg-diplomas' },
]

export const sameType = (a = '', b = '') => a.trim().toLowerCase() === b.trim().toLowerCase()

/** 'Fellowship' → '/courses/fellowships'; 'All' or an unknown type → '/courses'. */
export function courseTypePath(type) {
  const match = COURSE_TYPES.find((t) => sameType(t.type, type ?? ''))
  return match ? `/courses/${match.slug}` : '/courses'
}

const normalisePath = (pathname) => pathname.toLowerCase().replace(/\/+$/, '')

/** '/courses/fellowships' → 'Fellowship'; any other path → 'All'. */
export function courseTypeFromPath(pathname) {
  const path = normalisePath(pathname)
  return COURSE_TYPES.find((t) => path === `/courses/${t.slug}`)?.type ?? 'All'
}

/** True for /courses and the type pages, false for a single course page. */
export function isCourseListPath(pathname) {
  return normalisePath(pathname) === '/courses' || courseTypeFromPath(pathname) !== 'All'
}
