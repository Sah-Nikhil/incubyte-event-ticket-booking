import { createApp } from './app.ts'
import { database } from './db.ts'

const { JWT_SECRET, WEB_ORIGIN, RESEND_API_KEY, EMAIL_FROM, NODE_ENV, REQUIRE_EMAIL_VERIFICATION } = process.env
const production = NODE_ENV === 'production'
const emailDisabled = process.env.TURNSTILE_DEMO === 'true'
if (!JWT_SECRET || JWT_SECRET.length < 32) throw new Error('JWT_SECRET must be at least 32 characters')
if (production && (!WEB_ORIGIN?.startsWith('https://') || (!emailDisabled && (!RESEND_API_KEY || !EMAIL_FROM)))) {
  throw new Error('Configure HTTPS WEB_ORIGIN, RESEND_API_KEY and EMAIL_FROM for production')
}

export default createApp({
  db: database(),
  secret: JWT_SECRET,
  origin: new URL(WEB_ORIGIN || 'http://localhost:5173').origin,
  now: () => new Date(),
  emailDisabled,
  requireVerification: !emailDisabled && (REQUIRE_EMAIL_VERIFICATION === undefined ? production : REQUIRE_EMAIL_VERIFICATION === 'true'),
  async sendVerification(email, link) {
    if (!RESEND_API_KEY || !EMAIL_FROM) {
      console.info('Local email verification link:', link)
      return
    }
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + RESEND_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: EMAIL_FROM, to: [email], subject: 'Verify your Turnstile email',
        text: 'Confirm your email address within 24 hours at ' + link,
      }),
      signal: AbortSignal.timeout(8000),
    })
    if (!response.ok) throw new Error('Verification delivery failed')
  },
})
