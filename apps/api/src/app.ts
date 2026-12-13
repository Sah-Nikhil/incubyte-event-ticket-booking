import express from 'express'
import type { Pool } from 'pg'

export interface Options {
  db: Pool
  secret: string
  origin: string
  now: () => Date
  sendVerification: (email: string, link: string) => Promise<void>
}

export function createApp(_options: Options) {
  const app = express()
  app.use(express.json({ limit: '32kb' }))
  return app
}
