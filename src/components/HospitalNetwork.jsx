import { useState } from 'react'
import { Link } from 'react-router-dom'
import SectionHeading from './SectionHeading.jsx'
import Reveal from './Reveal.jsx'
import { useHospitals } from '../api/hospitals.js'

/**
 * Home page "Our hospital network": an endless logo + name carousel (marquee) fed live
 * from /api/hospitals, with a link to the full /hospitals page.
 * - The list is rendered twice and the track slides by -50%, so the loop is seamless.
 *   The second copy is aria-hidden; screen readers get the list once.
 * - Speed scales with the number of hospitals (about 4s per pill), pauses on hover/focus.
 * - prefers-reduced-motion: no animation, the strip scrolls sideways by hand instead.
 * - No fade, mask or blur at the edges: a card there is simply cut off by the screen edge.
 * - Compact cards, the same sizes on every MGA specialty site: 12px corners, 8px padding round the
 *   logo (10px on phones), 12px between logo and name, an 80×40 logo box (68×32 logo area inside),
 *   8px between cards.
 * - Loading: skeleton pills. Error or empty list: the section is not rendered.
 */
const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary'

const marqueeCss = `
@keyframes hospital-marquee { from { transform: translateX(0); } to { transform: translateX(-50%); } }
.hospital-marquee-track { animation: hospital-marquee var(--marquee-duration, 100s) linear infinite; }
.hospital-marquee:hover .hospital-marquee-track,
.hospital-marquee:focus-within .hospital-marquee-track { animation-play-state: paused; }
@media (prefers-reduced-motion: reduce) {
  .hospital-marquee-track { animation: none; }
  .hospital-marquee { overflow-x: auto; }
}
`

const logoBoxClass = 'grid h-10 w-20 shrink-0 place-items-center overflow-hidden rounded-[8px] px-1.5 py-1'

// The hospital's logo, or its first letter in a tinted box when there is no logo or it fails to
// load. (The /hospitals page keeps its own HospitalLogo with initials.)
function HospitalLogoBox({ hospital }) {
  const [failed, setFailed] = useState(false)
  const showLogo = hospital.logo && !failed

  return (
    <span className={`${logoBoxClass} ${showLogo ? 'bg-white ring-1 ring-primary/10' : 'bg-primary/10'}`}>
      {showLogo ? (
        <img
          src={hospital.logo}
          alt=""
          loading="lazy"
          decoding="async"
          draggable="false"
          onError={() => setFailed(true)}
          className="max-h-8 max-w-[68px] object-contain"
        />
      ) : (
        <span aria-hidden="true" className="font-display text-base font-bold text-primary-dark">
          {hospital.name.charAt(0).toUpperCase()}
        </span>
      )}
    </span>
  )
}

function HospitalPill({ hospital, hidden }) {
  return (
    <li
      aria-hidden={hidden || undefined}
      className="mx-1 flex shrink-0 items-center gap-3 rounded-[12px] bg-white py-2.5 pr-4 pl-2.5 sm:py-2 sm:pl-2 shadow-soft ring-1 ring-primary/10 transition duration-300 ease-out hover:-translate-y-0.5 hover:shadow-soft-lg hover:ring-primary/30"
    >
      <HospitalLogoBox hospital={hospital} />
      <span className="font-display text-[14.5px] font-medium whitespace-nowrap text-secondary lg:text-[15.5px]">{hospital.name}</span>
    </li>
  )
}

export default function HospitalNetwork() {
  const { status, hospitals } = useHospitals()

  if (status === 'error' || (status === 'ready' && hospitals.length === 0)) return null

  return (
    <section aria-label="Hospital network" className="relative isolate overflow-hidden bg-support py-12 sm:py-16 md:py-20">
      <style>{marqueeCss}</style>
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-gold-light/50 to-transparent" />
      <div aria-hidden="true" className="pointer-events-none absolute -top-40 left-1/2 -z-10 h-80 w-160 -translate-x-1/2 rounded-full bg-primary-light/10 blur-3xl" />

      <Reveal className="px-4 sm:px-5 lg:px-6">
        <SectionHeading
          align="center"
          eyebrow="Hospital network"
          title={
            <>
              Our <strong>hospital network</strong>
            </>
          }
          intro={
            status === 'ready'
              ? `${hospitals.length} hospitals and clinics across India in the Medical Global Academy network.`
              : 'Hospitals and clinics across India in the Medical Global Academy network.'
          }
        />
      </Reveal>

      <div className="hospital-marquee mt-8 overflow-hidden py-3 sm:mt-10 md:mt-12">
        {status === 'loading' ? (
          <ul aria-busy="true" aria-label="Loading hospitals" className="flex w-max">
            {Array.from({ length: 6 }, (_, i) => (
              <li key={i} className="mx-1 h-[62px] w-72 shrink-0 animate-pulse rounded-[12px] bg-white/70 shadow-soft sm:h-[58px]" />
            ))}
          </ul>
        ) : (
          <ul
            className="hospital-marquee-track flex w-max items-center"
            style={{ '--marquee-duration': `${Math.max(40, hospitals.length * 4)}s` }}
          >
            {[...hospitals, ...hospitals].map((h, i) => (
              <HospitalPill key={`${h.name}-${i}`} hospital={h} hidden={i >= hospitals.length} />
            ))}
          </ul>
        )}
      </div>

      <div className="mt-8 flex justify-center px-4 sm:mt-10">
        <Link
          to="/hospitals"
          className={`group inline-flex h-12 w-full max-w-xs items-center justify-center gap-2 rounded-xl bg-primary px-7 font-semibold text-white shadow-soft active:scale-[0.98] sm:w-auto transition duration-300 ease-out hover:-translate-y-0.5 hover:bg-primary-dark hover:shadow-soft-lg ${focusRing}`}
        >
          View all hospitals
          <span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1">→</span>
        </Link>
      </div>
    </section>
  )
}
