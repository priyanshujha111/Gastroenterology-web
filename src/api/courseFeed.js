/* ============================================================================
 * The one request for GET https://24x7.medicalglobalacademy.com/api/course-list
 * (full catalogue, ≈820 KB, no pagination, CORS: *). Shared by courseList.js
 * (Home / Courses / CourseDetail) and lms.js (About feed + "MGA at a Glance"),
 * so the list is downloaded once per visit however the visitor navigates.
 * A failed request clears the cache so a retry really retries.
 * ========================================================================== */

export const COURSE_API_URL =
  import.meta.env.VITE_COURSE_API_URL || 'https://24x7.medicalglobalacademy.com/api/course-list'

let allCoursesPromise = null

export function fetchAllCourses(force = false) {
  if (force || !allCoursesPromise) {
    allCoursesPromise = fetch(COURSE_API_URL, { headers: { Accept: 'application/json' } })
      .then((res) => {
        if (!res.ok) throw new Error(`Course API returned HTTP ${res.status}`)
        return res.json()
      })
      .then((json) => {
        const list = Array.isArray(json) ? json : json?.data || json?.courses
        if (!Array.isArray(list)) throw new Error('Unexpected course API response: expected an array')
        return list
      })
      .catch((err) => {
        allCoursesPromise = null
        throw err
      })
  }
  return allCoursesPromise
}
