import argon2 from 'argon2'
import type { Pool } from 'pg'
import { registerSchema } from '@turnstile/contracts'

export async function provision(db: Pool, address: string, password: string) {
  const { email } = registerSchema.parse({ email: address, password })
  const hash = await argon2.hash(password, { type: argon2.argon2id })
  await db.query(
    `INSERT INTO accounts(email, name, password_hash, role, email_verified)
     VALUES ($1, 'Admin', $2, 'admin', true) ON CONFLICT (email) DO NOTHING`, [email, hash],
  )
  const { rows } = await db.query('SELECT role FROM accounts WHERE email=$1', [email])
  if (rows[0].role !== 'admin') throw new Error('Admin email belongs to a regular user')
}
export async function seedEvents(_db: Pool, _now: Date) {}
