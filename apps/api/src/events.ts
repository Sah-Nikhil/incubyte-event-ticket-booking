import { randomBytes } from 'node:crypto'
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
  return router
}
