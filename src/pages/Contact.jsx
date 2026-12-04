import { useState } from 'react'
import { Link } from 'react-router-dom'
import Breadcrumb from '../components/Breadcrumb.jsx'
import Reveal from '../components/Reveal.jsx'
import { ApplyForm, ENQUIRY_SUCCESS_MESSAGE } from '../components/CourseDetailParts.jsx'
import { SocialIcon } from '../components/Footer.jsx'
import { staggerDelay } from '../hooks/useReveal.js'
import { useCourseList } from '../api/courseList.js'
import {
  COUNSELLOR_PHONE_DISPLAY,
  COUNSELLOR_PHONE_HREF,
  RESPONSE_TIME,
  SOCIAL_LINKS,
  SUPPORT_EMAIL,
  SUPPORT_HOURS,
} from '../data/contact.js'

/*
 * Contact page (/contact).
 * Primary action = the enquiry / apply form (same ApplyForm as course pages, with a programme
 * dropdown). Email, phone and socials are listed as information, not as the main CTA.
 * All contact values come from data/contact.js (shared with Footer, Support, legal pages).
 * Layout: 390px stacked (form first) · 768px stacked, wider · 1024px+: form 7fr / details 5fr.
 */

const GENERAL_ENQUIRY = { name: 'Not sure yet, help me choose' }

const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary'
const onDarkFocus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white'

const icons = {
  mail: 'M4 6h16v12H4z M4 7l8 6 8-6',
  phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z',
  clock: 'M12 21a9 9 0 100-18 9 9 0 000 18z M12 7v5l3 2',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  form: 'M9 4h6v3H9z M7 5H5v15h14V5h-2 M9 12h6 M9 16h4',
  chat: 'M21 12a8 8 0 01-11.6 7.1L4 20l1-4.6A8 8 0 1121 12z M8.5 12h.01 M12 12h.01 M15.5 12h.01',
  award: 'M12 15a6 6 0 100-12 6 6 0 000 12z M8.2 13.9L7 22l5-3 5 3-1.2-8.1',
  help: 'M12 21a9 9 0 100-18 9 9 0 000 18z M9.5 9.5a2.5 2.5 0 114 2c-.9.6-1.5 1.2-1.5 2.5 M12 17h.01',
}

const contactItems = [
  { label: 'Email', value: <>{SUPPORT_EMAIL.split('@')[0]}@<wbr />{SUPPORT_EMAIL.split('@')[1]}</>, href: `mailto:${SUPPORT_EMAIL}`, icon: icons.mail },
  { label: 'Phone / WhatsApp', value: COUNSELLOR_PHONE_DISPLAY, href: COUNSELLOR_PHONE_HREF, icon: icons.phone },
  { label: 'Hours', value: SUPPORT_HOURS, icon: icons.clock },
]

const steps = [
  { title: 'Send your details', text: 'Fill in the form with your name, qualification and the programme you are interested in.', icon: icons.form },
  { title: 'A counsellor replies', text: 'Our team reviews your profile and shares eligibility, fees and batch dates.', icon: icons.chat },
  { title: 'Start learning', text: 'Enrol in the programme that fits your goals and study alongside your clinical work.', icon: icons.award },
]

function Icon({ path, className = 'h-6 w-6' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={path} />
    </svg>
  )
}

export default function Contact() {
  const { courses } = useCourseList()
  const courseNames = [...new Set(courses.map((c) => c.name).filter(Boolean))]
  const [submitted, setSubmitted] = useState(false)
  const [formKey, setFormKey] = useState(0)

  const resetForm = () => {
    setSubmitted(false)
    setFormKey((k) => k + 1)
  }

  return (
    <>
      <title>Contact Us | MGA Gastroenterology</title>
      <meta
        name="description"
        content="Contact Medical Global Academy about Gastroenterology certificate, fellowship and PG diploma programmes. Send an enquiry, email or call our counsellor."
      />

      {/* 1 ── Header band (same pattern as Support / Hospitals) */}
      <section className="relative isolate overflow-hidden bg-linear-to-b from-support to-transparent">
        <div aria-hidden="true" className="pointer-events-none absolute -top-32 -right-32 -z-10 h-96 w-96 rounded-full bg-primary-light/15 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute top-24 -left-40 -z-10 h-72 w-72 rounded-full bg-gold-light/10 blur-3xl" />
        <div className="mx-auto max-w-7xl px-4 pt-8 pb-8 sm:px-5 sm:pt-12 sm:pb-10 md:pt-16 md:pb-14 lg:px-6">
          <Breadcrumb items={[{ label: 'Contact' }]} />
          <p className="mt-5 text-xs font-semibold tracking-[0.2em] text-secondary uppercase sm:mt-6">Contact us</p>
          <h1 className="mt-3 font-display text-3xl leading-tight font-medium text-primary sm:text-4xl md:text-5xl">
            Let&rsquo;s find the right programme for you
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-text/70 md:text-lg">
            Send us an enquiry and a counsellor will get back to you with course details, eligibility and batch dates.
          </p>
        </div>
      </section>

      {/* 2 ── Enquiry form (primary) + contact details */}
      <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-5 sm:pb-16 md:pb-20 lg:px-6">
        <div className="grid items-start gap-6 sm:gap-8 lg:grid-cols-[7fr_5fr] lg:gap-10">
          <Reveal
            id="enquiry"
            className="relative min-w-0 scroll-mt-28 overflow-hidden rounded-3xl bg-white p-5 shadow-soft-lg ring-1 ring-primary/10 sm:p-8 md:p-10"
          >
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-linear-to-r from-primary via-primary-light to-gold-light" />
            {submitted ? (
              <div className="flex flex-col items-start py-6" role="status">
                <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <Icon path={icons.check} className="h-7 w-7" />
                </span>
                <h2 className="mt-5 font-display text-2xl font-medium text-primary md:text-3xl">Thank you!</h2>
                <p className="mt-3 max-w-lg text-base leading-relaxed text-text/75">
                  {ENQUIRY_SUCCESS_MESSAGE}
                  {' '}{RESPONSE_TIME}
                </p>
                <button
                  type="button"
                  onClick={resetForm}
                  className={`mt-6 inline-flex h-12 w-full items-center justify-center rounded-xl bg-white px-6 text-sm font-semibold text-secondary sm:mt-8 sm:w-auto ring-1 ring-secondary/20 transition hover:shadow-soft ${focusRing}`}
                >
                  Send another enquiry
                </button>
              </div>
            ) : (
              <>
                <p className="text-xs font-semibold tracking-[0.2em] text-secondary uppercase">Enquiry form</p>
                <h2 className="mt-2 font-display text-2xl font-medium text-primary md:text-3xl">Apply or ask a question</h2>
                <p className="mt-2 text-base leading-relaxed text-text/70">
                  Pick a programme, or leave it on &ldquo;help me choose&rdquo; and we will suggest one.
                </p>
                <ApplyForm
                  key={formKey}
                  course={GENERAL_ENQUIRY}
                  courseOptions={courseNames}
                  submitLabel="Send enquiry"
                  onSubmitted={() => setSubmitted(true)}
                />
              </>
            )}
          </Reveal>

          {/* Details card: navy, amber icons (gold-light on secondary 7.11:1), body white/85. */}
          <Reveal
            as="aside"
            delay={120}
            aria-labelledby="contact-details-heading"
            className="relative isolate min-w-0 overflow-hidden rounded-3xl bg-secondary p-5 text-white shadow-soft-lg sm:p-8 md:p-10"
          >
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-gold-light/70 to-transparent" />
            <div aria-hidden="true" className="pointer-events-none absolute -top-24 -right-24 -z-10 h-64 w-64 rounded-full bg-primary/40 blur-3xl" />

            <h2 id="contact-details-heading" className="font-display text-2xl font-medium md:text-3xl">
              Contact details
            </h2>
            <dl className="mt-6 grid gap-5">
              {contactItems.map((c) => (
                <div key={c.label} className="flex items-start gap-4">
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/10 text-gold-light ring-1 ring-white/15">
                    <Icon path={c.icon} className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <dt className="text-xs font-semibold tracking-wider text-white/70 uppercase">{c.label}</dt>
                    <dd className="mt-1 text-base leading-relaxed wrap-anywhere text-white">
                      {c.href ? (
                        <a href={c.href} className={`inline-block rounded py-0.5 font-medium underline-offset-4 hover:underline ${onDarkFocus}`}>
                          {c.value}
                        </a>
                      ) : (
                        c.value
                      )}
                    </dd>
                  </div>
                </div>
              ))}
            </dl>

            <p className="mt-6 text-sm text-white/85">{RESPONSE_TIME}</p>

            <div className="mt-8 border-t border-white/15 pt-6">
              <h3 className="text-xs font-semibold tracking-wider text-white/70 uppercase">Follow us</h3>
              <ul className="mt-4 flex flex-wrap gap-2.5">
                {SOCIAL_LINKS.map((s) => (
                  <li key={s.label}>
                    <a
                      href={s.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Medical Global Academy on ${s.label} (opens in a new tab)`}
                      className={`flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white ring-1 ring-white/15 transition duration-200 hover:-translate-y-0.5 hover:bg-white/20 hover:text-gold-light motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${onDarkFocus}`}
                    >
                      <SocialIcon name={s.icon} />
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8 rounded-2xl bg-white/5 p-5 ring-1 ring-white/10">
              <p className="flex items-center gap-2 font-semibold text-white">
                <Icon path={icons.help} className="h-5 w-5 text-gold-light" /> Already a student?
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-white/80">
                For login, app, payment or certificate issues, visit our support page.
              </p>
              <Link
                to="/support"
                className={`mt-2 inline-flex min-h-11 items-center gap-1.5 rounded text-sm font-semibold text-gold-light hover:underline ${onDarkFocus}`}
              >
                Go to Support <span aria-hidden="true">→</span>
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 3 ── What happens next. 390px: 1 col · 768px+: 3 cols. */}
      <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-5 sm:pb-16 md:pb-24 lg:px-6">
        <h2 className="text-center font-display text-2xl font-medium text-primary md:text-3xl">What happens next</h2>
        <ol className="mt-6 grid gap-4 sm:mt-8 sm:gap-5 md:grid-cols-3 md:gap-6">
          {steps.map((s, i) => (
            <Reveal
              as="li"
              key={s.title}
              delay={staggerDelay(i)}
              className="group relative rounded-3xl bg-white p-5 shadow-soft ring-1 ring-primary/10 transition sm:p-6 duration-300 ease-out hover:-translate-y-1 hover:shadow-soft-lg motion-reduce:transition-none motion-reduce:hover:translate-y-0 md:p-7"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary transition duration-300 group-hover:bg-linear-to-br group-hover:from-primary group-hover:to-primary-dark group-hover:text-white">
                  <Icon path={s.icon} />
                </span>
                <span aria-hidden="true" className="font-display text-3xl font-semibold text-primary/15 tabular-nums">
                  0{i + 1}
                </span>
              </div>
              <h3 className="mt-5 font-display text-lg leading-snug font-semibold text-primary">{s.title}</h3>
              <p className="mt-1.5 text-base leading-relaxed text-text/75 sm:text-sm">{s.text}</p>
            </Reveal>
          ))}
        </ol>
      </section>
    </>
  )
}
