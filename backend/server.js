require('dotenv').config()

const crypto = require('crypto')
const express = require('express')
const cors = require('cors')
const helmet = require('helmet')
const rateLimit = require('express-rate-limit')
const nodemailer = require('nodemailer')
const mysql = require('mysql2/promise')
const { body, validationResult, matchedData } = require('express-validator')

/* ---------------------------------------------------------------------------
 * Config
 * ------------------------------------------------------------------------- */
const REQUIRED_ENV = ['DB_HOST', 'DB_NAME', 'DB_USER', 'DB_PASSWORD', 'ALLOWED_ORIGIN', 'ADMIN_KEY']
const missing = REQUIRED_ENV.filter((k) => !process.env[k])
if (missing.length) {
  console.error(`Missing required env vars: ${missing.join(', ')}. Copy .env.example to .env and fill it in.`)
  process.exit(1)
}

const PORT = Number(process.env.PORT) || 4000
const SITE = 'gastroenterologynow'
const LEADS_TABLE = 'leads' // storage table; API routes keep the /api/enquiry naming
const ALLOWED_ORIGINS = process.env.ALLOWED_ORIGIN.split(',').map((o) => o.trim().replace(/\/$/, '')).filter(Boolean)

// Known site domains -> short label stored in leads.site (one backend serves all of them).
const SITE_BY_HOST = {
  'gastroenterologycoursess.com': 'gastroenterology',
  'www.gastroenterologycoursess.com': 'gastroenterology',
  'neurologycoursess.com': 'neurology',
  'www.neurologycoursess.com': 'neurology',
  'oncologycourses.com': 'oncology',
  'www.oncologycourses.com': 'oncology',
  'cardiologycoursess.com': 'cardiology',
  'www.cardiologycoursess.com': 'cardiology',
  'surgerycoursess.com': 'surgery',
  'www.surgerycoursess.com': 'surgery',
}

// leads.site -> prefix of the promo codes given to campaign leads, e.g. NEURO-XMAS-7F3K2.
// Any other site (e.g. localhost) gets DEFAULT_SITE_CODE.
const SITE_CODES = {
  gastroenterology: 'GASTRO',
  'gastroenterologynow.online': 'GASTRO',
  'www.gastroenterologynow.online': 'GASTRO',
  neurology: 'NEURO',
  oncology: 'ONCO',
  cardiology: 'CARD',
  surgery: 'SURG',
}
const DEFAULT_SITE_CODE = 'MGA'
const PROMO_CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789' // no 0/O or 1/I/L: codes get read out over the phone
const PROMO_CODE_ATTEMPTS = 5
const COUNSELLOR_PHONE = '+91 93100 27474'

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 3306,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  connectionLimit: 5,
  waitForConnections: true,
  charset: 'utf8mb4',
  // Store and read DATETIMEs as UTC regardless of the MySQL server's own time zone.
  timezone: 'Z',
  enableKeepAlive: true,
})
pool.on('connection', (conn) => conn.query("SET time_zone = '+00:00'"))

/*
 * EMAIL_MODE=test → Ethereal (nodemailer.createTestAccount): nothing is really delivered,
 *                   each alert logs a preview URL you can open in a browser.
 * EMAIL_MODE=live → real SMTP from SMTP_* env vars.
 */
const EMAIL_MODE = (process.env.EMAIL_MODE || 'live').toLowerCase()
if (!['test', 'live'].includes(EMAIL_MODE)) {
  console.error(`EMAIL_MODE must be "test" or "live" (got "${process.env.EMAIL_MODE}").`)
  process.exit(1)
}
const ALERT_EMAIL_TO = process.env.ALERT_EMAIL_TO || (EMAIL_MODE === 'test' ? 'alerts@example.test' : '')

let mailerPromise = null
function getMailer() {
  if (!mailerPromise) {
    mailerPromise = (async () => {
      if (EMAIL_MODE === 'test') {
        const acct = await nodemailer.createTestAccount()
        console.log(`EMAIL_MODE=test: using Ethereal test inbox ${acct.user} (no real emails are sent).`)
        return {
          from: acct.user,
          transport: nodemailer.createTransport({
            host: acct.smtp.host,
            port: acct.smtp.port,
            secure: acct.smtp.secure,
            auth: { user: acct.user, pass: acct.pass },
          }),
        }
      }
      if (!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS && ALERT_EMAIL_TO)) return null
      const port = Number(process.env.SMTP_PORT) || 465
      return {
        from: process.env.SMTP_USER,
        transport: nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port,
          secure: port === 465, // 465 = implicit TLS; 587 = STARTTLS
          auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
          connectionTimeout: 10_000,
          greetingTimeout: 10_000,
          socketTimeout: 15_000,
        }),
      }
    })().catch((err) => {
      mailerPromise = null // retry on the next lead
      throw err
    })
  }
  return mailerPromise
}
if (EMAIL_MODE === 'live' && !(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS && ALERT_EMAIL_TO)) {
  console.warn('SMTP not fully configured: leads will be saved but no email alerts sent.')
}

/* ---------------------------------------------------------------------------
 * App + middleware
 * ------------------------------------------------------------------------- */
const app = express()

// Behind Nginx: trust the one proxy hop so req.ip is the visitor's real IP
// (needed for rate limiting and the ip_address column).
app.set('trust proxy', 1)
app.disable('x-powered-by')

app.use(helmet())
app.use(
  cors({
    origin: (origin, cb) => cb(null, !origin || ALLOWED_ORIGINS.includes(origin)),
    methods: ['GET', 'POST'],
    allowedHeaders: ['Content-Type'],
  }),
)
app.use(express.json({ limit: '10kb' }))

const enquiryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, error: 'Too many enquiries from this network. Please try again in a few minutes.' },
})

// Slows down anyone guessing the admin key.
const adminLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, error: 'Too many requests.' },
})

/* ---------------------------------------------------------------------------
 * Helpers
 * ------------------------------------------------------------------------- */
function safeEqual(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest()
  const hb = crypto.createHash('sha256').update(String(b)).digest()
  return crypto.timingSafeEqual(ha, hb)
}

function requireAdminKey(req, res, next) {
  const key = req.query.key || req.get('x-admin-key')
  if (!key || typeof key !== 'string' || !safeEqual(key, process.env.ADMIN_KEY)) {
    return res.status(401).json({ success: false, error: 'Unauthorized' })
  }
  next()
}

// Which site a request came from: Origin hostname first, else Host (port stripped).
// Unknown hosts (e.g. localhost) return the raw hostname, capped to fit leads.site VARCHAR(50).
function siteFromRequest(req) {
  let host = ''
  const origin = req.headers.origin
  if (origin && origin !== 'null') {
    try {
      host = new URL(origin).hostname
    } catch {
      host = ''
    }
  }
  if (!host) host = String(req.headers.host || '').replace(/:\d+$/, '')
  host = host.trim().toLowerCase().replace(/\.$/, '')
  return SITE_BY_HOST[host] || host.slice(0, 50) || 'unknown'
}

// Quote a CSV cell; neutralise values Excel would run as a formula.
function csvCell(value) {
  if (value === null || value === undefined) return ''
  let s = value instanceof Date ? value.toISOString() : String(value)
  if (/^[=@\t\r]/.test(s) || /^[+-][^\d\s]/.test(s)) s = `'${s}`
  return `"${s.replace(/"/g, '""')}"`
}

const COLUMNS = [
  'id',
  'doctor_name',
  'email',
  'mobile_number',
  'country',
  'course_programme',
  'highest_qualification',
  'site',
  'ip_address',
  'created_at',
]

async function sendAlertEmail(e) {
  const mailer = await getMailer()
  if (!mailer) return
  const lines = [
    `New enquiry from ${e.site}`,
    '',
    `Doctor name:           ${e.doctor_name}`,
    `Email:                 ${e.email}`,
    `Mobile number:         ${e.mobile_number}`,
    `Country:               ${e.country}`,
    `Course programme:      ${e.course_programme}`,
    `Highest qualification: ${e.highest_qualification}`,
    '',
    `Enquiry #${e.id}, received ${new Date(e.created_at).toUTCString()}`,
  ]
  const info = await mailer.transport.sendMail({
    from: `"Gastroenterology Now enquiries" <${mailer.from}>`,
    to: ALERT_EMAIL_TO,
    replyTo: e.email,
    subject: `New enquiry: ${e.doctor_name} – ${e.course_programme}`.slice(0, 200),
    text: lines.join('\n'),
  })
  const preview = nodemailer.getTestMessageUrl(info)
  if (preview) console.log(`Lead #${e.id} test email preview: ${preview}`)
}

// Campaign leads only: sends the lead their own promo code.
// The lead's name is left out on purpose. Anyone can submit any name with someone else's
// address, so including it would let spammers send their own text from our mailbox.
async function sendPromoEmail(e) {
  const mailer = await getMailer()
  if (!mailer) throw new Error('SMTP is not configured')
  const info = await mailer.transport.sendMail({
    from: `"Medical Global Academy" <${mailer.from}>`,
    to: { name: '', address: e.email },
    subject: 'Your 20% Discount Code - Medical Global Academy',
    text: [
      'Hello Doctor,',
      '',
      'Thank you for your enquiry with Medical Global Academy. Here is your 20% discount code:',
      '',
      `    ${e.promo_code}`,
      '',
      'To get 20% off, simply share this code with your MGA counsellor. They will be in touch',
      `with you shortly, or you can reach them on ${COUNSELLOR_PHONE}.`,
      '',
      'Warm regards,',
      'Medical Global Academy',
    ].join('\n'),
  })
  const preview = nodemailer.getTestMessageUrl(info)
  if (preview) console.log(`Lead #${e.id} promo code email preview: ${preview}`)
}

function generatePromoCode(site) {
  const random = Array.from({ length: 5 }, () => PROMO_CODE_CHARS[crypto.randomInt(PROMO_CODE_CHARS.length)]).join('')
  return `${SITE_CODES[site] || DEFAULT_SITE_CODE}-XMAS-${random}`
}

// Column names come from our own objects below, never from the request.
async function insertLead(fields) {
  const columns = Object.keys(fields)
  const [result] = await pool.execute(
    `INSERT INTO ${LEADS_TABLE} (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`,
    Object.values(fields),
  )
  return { id: result.insertId, ...fields, created_at: new Date() }
}

// Saves a campaign lead with a promo code no other lead has. The unique key on promo_code
// covers the case where two requests pick the same code at the same moment.
async function insertCampaignLead(fields, campaign) {
  for (let attempt = 1; attempt <= PROMO_CODE_ATTEMPTS; attempt++) {
    const promo_code = generatePromoCode(fields.site)
    const [taken] = await pool.execute(`SELECT 1 FROM ${LEADS_TABLE} WHERE promo_code = ? LIMIT 1`, [promo_code])
    if (taken.length) continue
    try {
      return await insertLead({ ...fields, campaign, promo_code })
    } catch (err) {
      if (err.code !== 'ER_DUP_ENTRY') throw err
    }
  }
  throw new Error(`no unused promo code found in ${PROMO_CODE_ATTEMPTS} attempts`)
}

/* ---------------------------------------------------------------------------
 * Routes
 * ------------------------------------------------------------------------- */
app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1')
    res.json({ ok: true })
  } catch {
    res.status(503).json({ ok: false })
  }
})

// Required, trimmed string field with a max length.
const requiredText = (field, label, max) =>
  body(field)
    .isString().withMessage(`${label} is required`).bail()
    .trim()
    .notEmpty().withMessage(`${label} is required`).bail()
    .isLength({ max }).withMessage(`${label} is too long`)

const enquiryValidation = [
  requiredText('doctor_name', 'Doctor full name', 120),
  requiredText('email', 'Email', 254).bail().isEmail().withMessage('Enter a valid email address'),
  requiredText('mobile_number', 'Mobile number', 25)
    .bail()
    .custom((v) => {
      const digits = v.replace(/\D/g, '').length
      if (!/^\+?[\d\s\-().]+$/.test(v) || digits < 7 || digits > 15) throw new Error('Enter a valid mobile number')
      return true
    }),
  requiredText('country', 'Country', 80),
  requiredText('course_programme', 'Course programme', 200),
  requiredText('highest_qualification', 'Highest qualification', 80),
  // Optional: only sent by promo forms. Missing, null or blank = ordinary enquiry.
  body('campaign')
    .optional({ values: 'null' })
    .isString().withMessage('Campaign must be text').bail()
    .trim()
    .isLength({ max: 64 }).withMessage('Campaign is too long'),
]

app.post('/api/enquiry', enquiryLimiter, (req, res, next) => {
  // Honeypot: real visitors never see the "website" field, bots fill it in.
  // Pretend it worked so the bot doesn't adapt, but save nothing.
  const hp = req.body?.website
  if (hp !== undefined && hp !== null && String(hp).trim() !== '') {
    // Log enough to spot a false positive (e.g. browser autofill) and follow up with a real person.
    const email = typeof req.body?.email === 'string' ? req.body.email.slice(0, 254) : ''
    console.warn(
      `Honeypot triggered from ${req.ip}; lead discarded. website=${JSON.stringify(String(hp).slice(0, 100))} email=${JSON.stringify(email)}`,
    )
    return res.json({ success: true })
  }
  next()
}, enquiryValidation, async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    const list = errors.array({ onlyFirstError: true }).map((e) => ({ field: e.path, message: e.msg }))
    return res.status(400).json({ success: false, error: list[0].message, errors: list })
  }

  const d = matchedData(req, { locations: ['body'] })
  const fields = {
    doctor_name: d.doctor_name,
    email: d.email,
    mobile_number: d.mobile_number,
    country: d.country,
    course_programme: d.course_programme,
    highest_qualification: d.highest_qualification,
    site: siteFromRequest(req),
    ip_address: req.ip || null,
  }
  let lead
  try {
    lead = d.campaign ? await insertCampaignLead(fields, d.campaign) : await insertLead(fields)
  } catch (err) {
    console.error('Failed to save lead:', err.message)
    return res.status(500).json({ success: false, error: 'Could not save your enquiry. Please try again shortly.' })
  }
  console.log(`Lead #${lead.id} saved.`)

  // The lead is safely stored; an email failure must not turn into an error for the visitor.
  const emails = [
    sendAlertEmail(lead).catch((err) => {
      console.error(`Lead #${lead.id} saved, but the alert email failed:`, err.message)
    }),
  ]
  if (lead.promo_code) {
    emails.push(
      sendPromoEmail(lead).catch((err) => {
        console.error(`Lead #${lead.id} saved, but the promo code email to the lead FAILED (code ${lead.promo_code}):`, err.message)
      }),
    )
  }
  await Promise.all(emails)

  res.json(lead.promo_code ? { success: true, promoCode: lead.promo_code } : { success: true })
})

app.get('/api/enquiries', adminLimiter, requireAdminKey, async (_req, res) => {
  try {
    const [rows] = await pool.query(`SELECT ${COLUMNS.join(', ')} FROM ${LEADS_TABLE} ORDER BY created_at DESC, id DESC`)
    res.json({ success: true, count: rows.length, enquiries: rows })
  } catch (err) {
    console.error('Failed to list leads:', err.message)
    res.status(500).json({ success: false, error: 'Database error' })
  }
})

app.get('/api/enquiries/export', adminLimiter, requireAdminKey, async (_req, res) => {
  try {
    const [rows] = await pool.query(`SELECT ${COLUMNS.join(', ')} FROM ${LEADS_TABLE} ORDER BY created_at DESC, id DESC`)
    const csv = [COLUMNS.join(','), ...rows.map((r) => COLUMNS.map((c) => csvCell(r[c])).join(','))].join('\r\n')
    const stamp = new Date().toISOString().slice(0, 10)
    res.setHeader('Content-Type', 'text/csv; charset=utf-8')
    res.setHeader('Content-Disposition', `attachment; filename="enquiries-${stamp}.csv"`)
    res.setHeader('Cache-Control', 'no-store')
    res.send('﻿' + csv) // BOM so Excel reads UTF-8 names correctly
  } catch (err) {
    console.error('Failed to export leads:', err.message)
    res.status(500).json({ success: false, error: 'Database error' })
  }
})

app.use((_req, res) => res.status(404).json({ success: false, error: 'Not found' }))

// Malformed JSON, oversized bodies, anything unexpected.
app.use((err, _req, res, _next) => {
  const status = err.status || err.statusCode || 500
  if (status >= 500) console.error(err)
  res.status(status).json({ success: false, error: status >= 500 ? 'Server error' : 'Bad request' })
})

/* ---------------------------------------------------------------------------
 * Start
 * ------------------------------------------------------------------------- */
const server = app.listen(PORT, '127.0.0.1', () => {
  console.log(`Enquiry API listening on http://127.0.0.1:${PORT} (allowed origins: ${ALLOWED_ORIGINS.join(', ')})`)
  pool.query('SELECT 1').then(
    () => console.log('Connected to MySQL.'),
    (err) => console.error('WARNING: cannot reach MySQL:', err.message),
  )
  getMailer()
    .then((m) => m?.transport.verify())
    .then(
      (ok) => ok && console.log(`SMTP connection OK (EMAIL_MODE=${EMAIL_MODE}).`),
      (err) => console.error('WARNING: SMTP check failed:', err.message),
    )
})

function shutdown() {
  server.close(() => pool.end().finally(() => process.exit(0)))
}
process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
