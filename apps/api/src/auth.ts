import { Router, type Response } from 'express'
import argon2 from 'argon2'
import jwt from 'jsonwebtoken'
import { registerSchema, type User } from '@turnstile/contracts'
import type { Options } from './app.ts'

const fields = 'id, email, name, role, email_verified AS "emailVerified"'

export function auth({ db, secret, origin }: Options) {
  const router = Router()
  const cookie = { httpOnly: true, secure: origin.startsWith('https:'), sameSite: 'lax' as const, path: '/api' }

  function session(res: Response, user: User) {
    const token = jwt.sign({}, secret, { subject: user.id, expiresIn: '8h' })
    res.cookie('session', token, { ...cookie, maxAge: 8 * 3600_000 })
    res.json({ user, token })
  }

  router.post('/register', async (req, res) => {
    const { name, email, password } = registerSchema.parse(req.body)
    const hash = await argon2.hash(password, { type: argon2.argon2id })
    const result = await db.query<User>(
      `INSERT INTO accounts (email, name, password_hash) VALUES ($1,$2,$3) RETURNING ${fields}`,
      [email, name ?? email.split('@')[0], hash],
    )
    session(res.status(201), result.rows[0])
  })
  return router
}
