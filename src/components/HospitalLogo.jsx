import { useState } from 'react'

/**
 * A hospital's logo, or (when the API gives no logo, or the image fails to load) an
 * initials badge that fills the same box, so cards and pills stay the same size.
 * The parent sets the box size; this fills it.
 */
const STOP_WORDS = new Set(['the', 'of', 'and', '&', 'for', 'at', 'in'])

export function hospitalInitials(name) {
  return name
    .replace(/\(.*?\)/g, ' ')
    .split(/\s+/)
    .filter((w) => w && !STOP_WORDS.has(w.toLowerCase()) && /[a-z0-9]/i.test(w))
    .slice(0, 2)
    .map((w) => w.replace(/[^a-z0-9]/gi, '').charAt(0).toUpperCase())
    .join('')
}

export default function HospitalLogo({ hospital, decorative = false, initialsClassName = 'text-base', fallbackClassName = 'h-full w-full rounded-[inherit]' }) {
  const [failed, setFailed] = useState(false)

  if (hospital.logo && !failed) {
    return (
      <img
        src={hospital.logo}
        alt={decorative ? '' : hospital.name}
        loading="lazy"
        decoding="async"
        draggable="false"
        onError={() => setFailed(true)}
        className="max-h-full max-w-full object-contain"
      />
    )
  }

  return (
    <span
      aria-hidden="true"
      className={`flex ${fallbackClassName} items-center justify-center bg-linear-to-br from-primary to-primary-dark font-display font-semibold tracking-wide text-white ${initialsClassName}`}
    >
      {hospitalInitials(hospital.name) || (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 21V7l8-4 8 4v14" />
          <path d="M12 8v6M9 11h6M9 21v-4h6v4" />
        </svg>
      )}
    </span>
  )
}
