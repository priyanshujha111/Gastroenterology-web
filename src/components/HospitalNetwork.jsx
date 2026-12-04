import { Link } from 'react-router-dom'
import SectionHeading from './SectionHeading.jsx'
import Reveal from './Reveal.jsx'
import HospitalLogo from './HospitalLogo.jsx'
import { useHospitals } from '../api/hospitals.js'

/**
 * Home page "Our hospital network": an endless logo + name carousel (marquee) fed live
 * from /api/hospitals, with a link to the full /hospitals page.
 * - The list is rendered twice and the track slides by -50%, so the loop is seamless.
 *   The second copy is aria-hidden; screen readers get the list once.
 * - Speed scales with the number of hospitals (about 4s per pill), pauses on hover/focus.
 * - prefers-reduced-motion: no animation, the strip scrolls sideways by hand instead.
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

function HospitalPill({ hospital, hidden }) {
  return (
    <li
      aria-hidden={hidden || undefined}
      className="mx-2 flex shrink-0 items-center gap-3 rounded-full bg-white py-1.5 pr-5 pl-1.5 sm:mx-2.5 sm:gap-4 sm:py-2 sm:pr-7 sm:pl-2 shadow-soft ring-1 ring-primary/10 transition duration-300 ease-out hover:-translate-y-0.5 hover:shadow-soft-lg hover:ring-primary/30 md:mx-3"
    >
      <span className="flex h-10 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white p-1.5 sm:h-12 sm:w-20 ring-1 ring-primary/10">
        <HospitalLogo hospital={hospital} decorative initialsClassName="text-sm" />
      </span>
      <span className="font-display text-base font-medium whitespace-nowrap text-secondary md:text-lg">{hospital.name}</span>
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

      <div className="hospital-marquee mt-8 overflow-hidden py-3 sm:mt-10 mask-[linear-gradient(to_right,transparent,black_6%,black_94%,transparent)] md:mt-12">
        {status === 'loading' ? (
          <ul aria-busy="true" aria-label="Loading hospitals" className="flex w-max">
            {Array.from({ length: 6 }, (_, i) => (
              <li key={i} className="mx-2.5 h-16 w-72 shrink-0 animate-pulse rounded-full bg-white/70 shadow-soft md:mx-3" />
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
