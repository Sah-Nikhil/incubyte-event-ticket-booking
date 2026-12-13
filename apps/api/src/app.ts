import { auth } from './auth.ts'
import { errors } from './http.ts'
import express from 'express'
import type { Pool } from 'pg'

export interface Options {
  db: Pool
  secret: string
  origin: string
  now: () => Date
  sendVerification: (email: string, link: string) => Promise<void>
}

export function createApp(options: Options) {
  const app = express()
  app.use(express.json({ limit: '32kb' }))
  app.use('/api/auth', auth(options))
  app.use(errors)
  return app
}
