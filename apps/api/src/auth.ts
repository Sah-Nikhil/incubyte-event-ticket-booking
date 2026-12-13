import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { parse } from 'cookie'
import { Problem } from './http.ts'
import { Router, type RequestHandler, type Response } from 'express'
import argon2 from 'argon2'
import jwt from 'jsonwebtoken'
import { loginSchema, registerSchema, type User } from '@turnstile/contracts'
import type { Options } from './app.ts'

const fields = 'id, email, name, role, email_verified AS "emailVerified"'

export function authorize({ db, secret }: Options): RequestHandler {
  return async (req, res, next) => {
    const header = req.get('authorization')
    const token = header ? header.match(/^Bearer (.+)$/i)?.[1] : parse(req.headers.cookie ?? '').session
    const denied = new Problem(401, 'UNAUTHORIZED', 'Sign in to continue.')
    if (!token) throw denied
    let payload
    try {
      payload = jwt.verify(token, secret, { algorithms: ['HS256'] })
    } catch {
      throw denied
    }
    if (typeof payload === 'string' || !payload.jti || !payload.sub || !payload.exp) throw denied
    const { rows } = await db.query<User>(
      `SELECT ${fields} FROM accounts WHERE id=$1 AND NOT EXISTS (SELECT FROM revoked_sessions WHERE id=$2)`,
      [payload.sub, payload.jti],
    )
    if (!rows[0]) throw denied
    res.locals.user = rows[0]
    res.locals.session = payload
    next()
  }
}

export function auth(options: Options) {
  const { db, secret, origin } = options
  const router = Router()
  const profile = (user: User) => options.emailDisabled ? { ...user, verificationAvailable: false } : user
  const cookie = { httpOnly: true, secure: origin.startsWith('https:'), sameSite: 'lax' as const, path: '/api' }

  function session(res: Response, user: User) {
    const token = jwt.sign({}, secret, { jwtid: randomUUID(), subject: user.id, expiresIn: '8h' })
    res.cookie('session', token, { ...cookie, maxAge: 8 * 3600_000 })
    res.json({ user: profile(user), token })
  }

  const digest = (value: string) => createHash('sha256').update(value).digest('hex')

  async function throttle(key: string, limit: number) {
    const now = options.now()
    await db.query('DELETE FROM request_limits WHERE expires_at <= $1', [now])
    const result = await db.query(
      `INSERT INTO request_limits VALUES ($1, 1, $2)
       ON CONFLICT (key) DO UPDATE SET attempts=request_limits.attempts+1
       WHERE request_limits.attempts < $3`, [key, new Date(now.getTime() + 60_000), limit],
    )
    if (!result.rowCount) throw new Problem(429, 'RATE_LIMITED', 'Too many attempts. Try again in one minute.')
  }

  async function sendLink(user: User) {
    const token = randomBytes(32).toString('hex')
    const result = await db.query(
      'UPDATE accounts SET verification_hash=$1, verification_expires=$2 WHERE id=$3 AND NOT email_verified',
      [digest(token), new Date(options.now().getTime() + 86400_000), user.id],
    )
    if (!result.rowCount) return
    try {
      await options.sendVerification(user.email, origin + '/verify?token=' + token)
    } catch {
      throw new Problem(503, 'EMAIL_FAILED', 'Your account exists. Sign in and resend the verification email.')
    }
  }

  router.get('/verify', async (req, res) => {
    if (options.emailDisabled) throw new Problem(409, 'EMAIL_DISABLED', 'Email verification is off in this demo.')
    const token = typeof req.query.token === 'string' ? req.query.token : ''
    const { rows } = await db.query<User>(
      `UPDATE accounts SET email_verified=true, verification_hash=NULL, verification_expires=NULL
       WHERE verification_hash=$1 AND verification_expires>$2 RETURNING ${fields}`, [digest(token), options.now()],
    )
    if (!rows[0]) throw new Problem(400, 'INVALID_LINK', 'This link is invalid or has expired.')
    res.json(rows[0])
  })

  router.post('/register', async (req, res) => {
    const { name, email, password } = registerSchema.parse(req.body)
    const hash = await argon2.hash(password, { type: argon2.argon2id })
    const result = await db.query<User>(
      `INSERT INTO accounts (email, name, password_hash) VALUES ($1,$2,$3) RETURNING ${fields}`,
      [email, name ?? email.split('@')[0], hash],
    )
    if (!options.emailDisabled) await sendLink(result.rows[0])
    session(res.status(201), result.rows[0])
  })

  router.post('/login', async (req, res) => {
    const { email, password } = loginSchema.parse(req.body)
    const key = 'login:' + digest(email)
    await throttle(key, 5)
    const { rows } = await db.query<User & { password_hash: string }>(
      `SELECT ${fields}, password_hash FROM accounts WHERE email=$1`, [email],
    )
    if (!rows[0] || !await argon2.verify(rows[0].password_hash, password)) {
      throw new Problem(401, 'INVALID_CREDENTIALS', 'Incorrect email or password.')
    }
    await db.query('DELETE FROM request_limits WHERE key=$1', [key])
    const { password_hash: _hash, ...user } = rows[0]
    session(res, user)
  })

  router.use(authorize(options))
  router.post('/resend', async (_req, res) => {
    if (options.emailDisabled) throw new Problem(409, 'EMAIL_DISABLED', 'Email verification is off in this demo.')
    await throttle('resend:' + res.locals.user.id, 1)
    await sendLink(res.locals.user)
    res.sendStatus(204)
  })
  router.get('/me', (_req, res) => { res.json(profile(res.locals.user)) })
  router.post('/logout', async (_req, res) => {
    const { jti, exp } = res.locals.session
    await db.query('INSERT INTO revoked_sessions VALUES ($1,to_timestamp($2)) ON CONFLICT DO NOTHING', [jti, exp])
    res.clearCookie('session', cookie).sendStatus(204)
  })
  return router
}
