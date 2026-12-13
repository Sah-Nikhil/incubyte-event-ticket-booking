import { bookings } from './bookings.ts'
import { events } from './events.ts'
import { auth, authorize } from './auth.ts'
import { errors, Problem } from './http.ts'
import express from 'express'
import type { Pool } from 'pg'

export interface Options {
  db: Pool
  secret: string
  origin: string
  requireVerification?: boolean
  emailDisabled?: boolean
  now: () => Date
  sendVerification: (email: string, link: string) => Promise<void>
}

export function createApp(options: Options) {
  const app = express()
  app.use((req, res, next) => {
    res.set('Cache-Control', 'no-store')
    const origin = req.get('origin')
    const usesCookie = req.headers.cookie && !req.headers.authorization
    if (!['GET', 'HEAD'].includes(req.method) && (origin || usesCookie) && origin !== options.origin) {
      throw new Problem(403, 'INVALID_ORIGIN', 'Use the Turnstile website for this request.')
    }
    next()
  })
  app.use(express.json({ limit: '32kb' }))
  app.use('/api/auth', auth(options))
  app.use(['/api/events', '/api/bookings'], authorize(options))
  app.use('/api/events', (req, res, next) => {
    const booking = req.method === 'POST' && /^\/[^/]+\/book\/?$/i.test(req.path)
    if (!booking && !['GET', 'HEAD'].includes(req.method) && res.locals.user.role !== 'admin') {
      throw new Problem(403, 'ADMIN_REQUIRED', 'Only admins can manage events.')
    }
    next()
  })
  app.use('/api/events', events(options))
  app.use('/api', bookings(options))
  app.use(errors)
  return app
}
