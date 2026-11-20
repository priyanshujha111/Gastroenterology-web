import { useEffect, useRef, useState } from 'react'

const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** Animates from the last shown value to `target` once `run` is true (ease-out, ~1.4 s). */
export function useCountUp(target, run, duration = 1400) {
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
