import { useState } from 'react'

const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '')

const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary'

const QUALIFICATIONS = ['MBBS', 'MD', 'MS', 'DNB', 'BDS', 'Other']

const inputClass =
  'mt-1.5 h-12 w-full rounded-xl border border-primary/20 bg-white px-3.5 text-base font-normal text-text sm:h-11 sm:text-sm placeholder:text-text/40 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20'

/* ============================================================================
 * APPLY FORM
 * Submitting POSTs the enquiry to the enquiry API (VITE_API_URL + /api/enquiry),
 * which saves it and emails the team. On success the fields are cleared, a thank-you
 * message is shown and `onSubmitted(form)` is called.
 *
 * `courseOptions` (optional, array of course names): shows a programme dropdown
 * instead of the read-only field; `course.name` is then the default choice.
 * ========================================================================== */
export const ENQUIRY_SUCCESS_MESSAGE = 'Thank you, our counsellor will contact you shortly.'

export function ApplyForm({ course, courseOptions, onSubmitted, submitLabel = 'Submit application' }) {
  const emptyForm = {
    name: '',
    email: '',
    phone: '',
    country: 'India',
    qualification: '',
    programme: course.name,
  }
  const [form, setForm] = useState(emptyForm)
  const [website, setWebsite] = useState('') // honeypot: humans never see or fill this
  const [status, setStatus] = useState('idle') // idle | sending | success | error
  const [errorMessage, setErrorMessage] = useState('')

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }))
    if (status === 'success' || status === 'error') setStatus('idle')
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    if (status === 'sending') return
    setStatus('sending')
    setErrorMessage('')

    try {
      if (!API_URL) throw new Error('config')
      const res = await fetch(`${API_URL}/api/enquiry`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          doctor_name: form.name,
          email: form.email,
          mobile_number: form.phone,
          country: form.country,
          course_programme: form.programme,
          highest_qualification: form.qualification,
          website,
        }),
        signal: AbortSignal.timeout(20000),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.success) {
        setErrorMessage(data.error || 'Sorry, we could not send your enquiry. Please try again.')
        setStatus('error')
        return
      }
      const submitted = form
      setForm(emptyForm)
      setWebsite('')
      setStatus('success')
      onSubmitted?.(submitted)
    } catch {
      setErrorMessage('Sorry, we could not send your enquiry. Please check your connection and try again.')
      setStatus('error')
    }
  }

  const sending = status === 'sending'

  return (
    <form onSubmit={onSubmit} className="mt-5 grid gap-4">
      {/* Honeypot: kept off-screen and out of the tab order; bots that fill it are discarded by the API.
          Its name/label deliberately avoid words like "website" or "url": browser autofill and password
          managers fill fields they recognise even when hidden, which made real visitors look like bots.
          The value is still sent to the API under the `website` key. */}
      <div aria-hidden="true" className="absolute left-[-9999px] h-px w-px overflow-hidden">
        <label>
          Leave this empty
          <input type="text" name="hp_check_field" tabIndex={-1} autoComplete="off" data-lpignore="true" data-1p-ignore="true" data-form-type="other" value={website} onChange={(e) => setWebsite(e.target.value)} />
        </label>
      </div>
      <label className="block text-sm font-semibold text-secondary">
        Doctor full name *
        <input required value={form.name} onChange={set('name')} placeholder="e.g. Dr. Rajesh Kumar" className={inputClass} />
      </label>
      <label className="block text-sm font-semibold text-secondary">
        Email *
        <input required type="email" value={form.email} onChange={set('email')} placeholder="Email address" className={inputClass} />
      </label>
      <label className="block text-sm font-semibold text-secondary">
        Mobile number *
        <input required type="tel" inputMode="tel" value={form.phone} onChange={set('phone')} placeholder="+91 Mobile no." className={inputClass} />
      </label>
      <label className="block text-sm font-semibold text-secondary">
        Country *
        <input required value={form.country} onChange={set('country')} className={inputClass} />
      </label>
      <label className="block text-sm font-semibold text-secondary">
        Course programme
        {courseOptions?.length ? (
          <select value={form.programme} onChange={set('programme')} className={inputClass}>
            <option value={course.name}>{course.name}</option>
            {courseOptions
              .filter((n) => n !== course.name)
              .map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
          </select>
        ) : (
          <input readOnly value={course.name} className={`${inputClass} bg-[#F4FBFA] text-text/70`} />
        )}
      </label>
      <label className="block text-sm font-semibold text-secondary">
        Highest qualification *
        <select required value={form.qualification} onChange={set('qualification')} className={inputClass}>
          <option value="" disabled>Select qualification</option>
          {QUALIFICATIONS.map((q) => (
            <option key={q} value={q}>{q}</option>
          ))}
        </select>
      </label>

      <button
        type="submit"
        disabled={sending}
        aria-busy={sending}
        className={`mt-2 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-linear-to-r from-[#14B8A6] to-[#0F7F86] px-6 font-semibold text-white shadow-lg shadow-primary/25 transition duration-300 ease-out hover:-translate-y-0.5 hover:from-[#0FA796] hover:to-[#0B6E75] active:scale-[0.98] disabled:cursor-wait disabled:opacity-75 disabled:hover:translate-y-0 motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${focusRing}`}
      >
        {sending ? (
          <>
            <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white motion-reduce:animate-none" />
            Sending…
          </>
        ) : (
          <>
            {submitLabel} <span aria-hidden="true">→</span>
          </>
        )}
      </button>
      <div aria-live="polite">
        {status === 'success' && (
          <p role="status" className="rounded-xl bg-[#D9F3EF] px-4 py-3 text-sm font-semibold text-[#0B6E75]">
            {ENQUIRY_SUCCESS_MESSAGE}
          </p>
        )}
        {status === 'error' && (
          <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
            {errorMessage}
          </p>
        )}
      </div>
    </form>
  )
}

/* ============================================================================
//  * SMALL PIECES
 * ========================================================================== */
export function Block({ title, children }) {
  return (
    <div>
      <h2 className="mb-4 flex items-center gap-3 font-display text-xl leading-snug font-medium text-primary sm:mb-5 sm:text-2xl">
        <span aria-hidden="true" className="h-6 w-1 shrink-0 rounded-full bg-linear-to-b from-[#14B8A6] to-[#0F7F86]" />
        {title}
      </h2>
      {children}
    </div>
  )
}

export function CheckIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  )
}

export function CheckDot() {
  return (
    <span aria-hidden="true" className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#D9F3EF] text-[#0F9D8F]">
      <CheckIcon size={12} />
    </span>
  )
}