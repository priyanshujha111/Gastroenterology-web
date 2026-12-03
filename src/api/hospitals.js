import { useCallback, useEffect, useState } from 'react'

/* ============================================================================
 * GET https://24x7.medicalglobalacademy.com/api/hospitals (CORS: *)
 * → { status: true, data: [{ name, location, logo: string | null }] }
 * `location` is normalised to a trimmed string ('' when missing).
 * One shared request per visit; a failed request clears the cache so a retry
 * really retries (same pattern as courseFeed.js).
 * ========================================================================== */
export const HOSPITALS_API_URL =
  import.meta.env.VITE_HOSPITALS_API_URL || 'https://24x7.medicalglobalacademy.com/api/hospitals'

let hospitalsPromise = null

function isHttpUrl(value) {
  return typeof value === 'string' && /^https?:\/\//i.test(value.trim())
}

export function fetchHospitals(force = false) {
  if (force || !hospitalsPromise) {
    hospitalsPromise = fetch(HOSPITALS_API_URL, { headers: { Accept: 'application/json' } })
      .then((res) => {
        if (!res.ok) throw new Error(`Hospitals API returned HTTP ${res.status}`)
        return res.json()
      })
      .then((json) => {
        const list = Array.isArray(json) ? json : json?.data
        if (!Array.isArray(list)) throw new Error('Unexpected hospitals API response: expected an array')
        return list
          .filter((h) => h && typeof h.name === 'string' && h.name.trim())
          .map((h) => ({
            name: h.name.trim(),
            location: typeof h.location === 'string' ? h.location.trim() : '',
            logo: isHttpUrl(h.logo) ? h.logo.trim() : null,
          }))
      })
      .catch((err) => {
        hospitalsPromise = null
        throw err
      })
  }
  return hospitalsPromise
}

/** status: 'loading' | 'ready' | 'error'. retry() re-fetches after an error. */
export function useHospitals() {
  const [state, setState] = useState({ status: 'loading', hospitals: [] })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    fetchHospitals(attempt > 0)
      .then((hospitals) => active && setState({ status: 'ready', hospitals }))
      .catch((err) => {
        if (import.meta.env.DEV) console.warn('[hospitals]', err)
        if (active) setState({ status: 'error', hospitals: [] })
      })
    return () => {
      active = false
    }
  }, [attempt])

  const retry = useCallback(() => {
    setState({ status: 'loading', hospitals: [] })
    setAttempt((n) => n + 1)
  }, [])

  return { ...state, retry }
}
