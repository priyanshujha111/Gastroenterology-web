/* ============================================================================
 * MGA contact details: the ONE place to change them. Used by the Footer,
 * Contact, Support, legal pages, course pages, FAQ and the WhatsApp apply form.
 *
 * Values are the ones already shipped in the site's footer (the source of truth).
 * The FAQ previously showed a different number (+91 93100 27474); it now uses
 * this one so every page agrees.
 * ========================================================================== */

export const SUPPORT_EMAIL = 'support@medicalglobalacademy.com'

export const COUNSELLOR_PHONE_DISPLAY = '+91 92899 94218'
export const COUNSELLOR_PHONE_HREF = 'tel:+919289994218'
export const COUNSELLOR_WHATSAPP = '919289994218' // wa.me format: country code + number, no "+"

export const SUPPORT_HOURS = 'Mon–Sat, 10:00 AM – 6:00 PM IST'
export const RESPONSE_TIME = 'We usually respond within 24–48 business hours.'

/** `icon` keys match the SocialIcon switch in components/Footer.jsx. */
export const SOCIAL_LINKS = [
  { label: 'Instagram', icon: 'instagram', href: 'https://www.instagram.com/medicalglobalacademy/' },
  { label: 'LinkedIn', icon: 'linkedin', href: 'https://www.linkedin.com/company/medical-global-academy/posts/?feedView=all' },
  { label: 'X', icon: 'x', href: 'https://x.com/MGA_Courses' },
  { label: 'YouTube', icon: 'youtube', href: 'https://www.youtube.com/@MedicalGlobalAcademy' },
  { label: 'Facebook', icon: 'facebook', href: 'https://www.facebook.com/medicalglobalacademy1' },
]
