import { randomBytes } from 'node:crypto'
import { z } from 'zod'
import { categories } from '@turnstile/contracts'
import { Router } from 'express'
import { createEventSchema, type Event } from '@turnstile/contracts'
import type { Options } from './app.ts'
import { Problem } from './http.ts'

export const eventFields = '*, "basePricePaise" AS "pricePaise"'

function future(startsAt: string, now: Date) {
  if (new Date(startsAt) <= now) throw new Problem(400, 'PAST_EVENT', 'Choose a future start time.')
}

export function events({ db, now }: Options) {
  const router = Router()
  router.post('/', async (req, res) => {
    const data = createEventSchema.parse(req.body)
    future(data.startsAt, now())
    const { rows } = await db.query<Event>(
      `INSERT INTO events(code,name,venue,category,"startsAt","basePricePaise",capacity,"seatsAvailable",description,"imageUrl","dynamicPricing")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$7,$8,$9,$10) RETURNING ${eventFields}`,
      [data.code ?? randomBytes(6).toString('hex').toUpperCase(), data.name, data.venue, data.category,
        data.startsAt, data.pricePaise, data.capacity, data.description ?? '', data.imageUrl ?? '', data.dynamicPricing ?? false],
    )
    res.status(201).json(rows[0])
  })
  const price = z.string().regex(/^\d+$/).transform(Number).pipe(z.int().nonnegative()).optional()
  const search = z.strictObject({
    name: z.string().trim().optional(), venue: z.string().trim().optional(),
    category: z.enum(categories).optional(), from: z.iso.date().optional(), to: z.iso.date().optional(),
    minPrice: price, maxPrice: price,
  })
  router.get(['/', '/search'], async (req, res) => {
    const q = search.parse(req.query)
    if ((q.from && q.to && q.from > q.to) || (q.minPrice ?? 0) > (q.maxPrice ?? Infinity)) {
      throw new Problem(400, 'INVALID_RANGE', 'Check your date and price ranges.')
    }
    const { rows } = await db.query(
      `SELECT * FROM (SELECT ${eventFields} FROM events WHERE "startsAt" > $1) upcoming
       WHERE strpos(lower(name),lower($2)) > 0 AND strpos(lower(venue),lower($3)) > 0
         AND ($4::text IS NULL OR category=$4)
         AND ("startsAt" AT TIME ZONE 'Asia/Kolkata')::date BETWEEN coalesce($5::date,'-infinity') AND coalesce($6::date,'infinity')
         AND "pricePaise" BETWEEN $7::bigint AND $8::bigint
       ORDER BY "startsAt",id`, [now(), q.name ?? '', q.venue ?? '', q.category,
        q.from, q.to, q.minPrice ?? 0, q.maxPrice ?? Number.MAX_SAFE_INTEGER],
    )
    res.json(rows)
  })
  return router
}
