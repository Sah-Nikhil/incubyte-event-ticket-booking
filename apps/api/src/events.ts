import { randomInt } from 'node:crypto'
import { z } from 'zod'
import { categories } from '@turnstile/contracts'
import { Router } from 'express'
import { addSeatsSchema, updateEventSchema, createEventSchema, type Event } from '@turnstile/contracts'
import type { Options } from './app.ts'
import { Problem } from './http.ts'

export const eventFields = `id,code,name,venue,category,description,capacity,starts_at AS "startsAt",
  image_url AS "imageUrl", dynamic_pricing AS "dynamicPricing", seats_available AS "seatsAvailable",
  base_price_paise AS "basePricePaise", round(base_price_paise * CASE
    WHEN NOT dynamic_pricing OR capacity=0 THEN 1
    WHEN seats_available <= capacity * 0.10 THEN 1.50
    WHEN seats_available <= capacity * 0.25 THEN 1.25
    WHEN seats_available <= capacity * 0.50 THEN 1.10
    ELSE 1 END)::integer AS "pricePaise"`

function generateCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const segment = () => Array.from({ length: 4 }, () => alphabet[randomInt(alphabet.length)]).join('')
  return 'TRN-' + segment() + '-' + segment()
}

function future(startsAt: string, now: Date) {
  if (new Date(startsAt) <= now) throw new Problem(400, 'PAST_EVENT', 'Choose a future start time.')
}

export function events({ db, now }: Options) {
  const router = Router()
  router.post('/', async (req, res) => {
    const data = createEventSchema.parse(req.body)
    future(data.startsAt, now())
    for (let attempt = 0; attempt < 5; attempt++) {
      const { rows } = await db.query<Event>(
        `INSERT INTO events(code,name,venue,category,starts_at,base_price_paise,capacity,seats_available,description,image_url,dynamic_pricing)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$7,$8,$9,$10) ON CONFLICT (code) DO NOTHING RETURNING ${eventFields}`,
        [
          data.code ?? generateCode(),
          data.name,
          data.venue,
          data.category,
          data.startsAt,
          data.pricePaise,
          data.capacity,
          data.description ?? '',
          data.imageUrl ?? '',
          data.dynamicPricing ?? false,
        ],
      )
      if (rows[0]) {
        res.status(201).json(rows[0])
        return
      }
      if (data.code) break
    }
    throw new Problem(409, 'DUPLICATE_CODE', 'This event code is already in use.')
  })
  const price = z.string().regex(/^\d+$/).transform(Number).pipe(z.int().nonnegative()).optional()
  const search = z.strictObject({
    name: z.string().trim().optional(),
    venue: z.string().trim().optional(),
    category: z.enum(categories).optional(),
    from: z.iso.date().optional(),
    to: z.iso.date().optional(),
    minPrice: price,
    maxPrice: price,
  })
  router.get(['/', '/search'], async (req, res) => {
    const q = search.parse(req.query)
    if ((q.from && q.to && q.from > q.to) || (q.minPrice ?? 0) > (q.maxPrice ?? Infinity)) {
      throw new Problem(400, 'INVALID_RANGE', 'Check your date and price ranges.')
    }
    const { rows } = await db.query(
      `SELECT * FROM (SELECT ${eventFields} FROM events WHERE deleted_at IS NULL AND starts_at > $1) upcoming
       WHERE strpos(lower(name),lower($2)) > 0 AND strpos(lower(venue),lower($3)) > 0
         AND ($4::text IS NULL OR category=$4)
         AND ("startsAt" AT TIME ZONE 'Asia/Kolkata')::date BETWEEN coalesce($5::date,'-infinity') AND coalesce($6::date,'infinity')
         AND "pricePaise" BETWEEN $7::bigint AND $8::bigint
       ORDER BY "startsAt",id`,
      [
        now(),
        q.name ?? '',
        q.venue ?? '',
        q.category,
        q.from,
        q.to,
        q.minPrice ?? 0,
        q.maxPrice ?? Number.MAX_SAFE_INTEGER,
      ],
    )
    res.json(rows)
  })
  async function requireExistingEvent(id: string) {
    const check = await db.query('SELECT FROM events WHERE id=$1 AND deleted_at IS NULL', [id])
    if (!check.rowCount) throw new Problem(404, 'EVENT_NOT_FOUND', 'Event not found.')
  }

  async function rejectedChange(id: string) {
    await requireExistingEvent(id)
    throw new Problem(
      409,
      'CONFIRMED_BOOKINGS',
      'Events with confirmed bookings cannot be moved or deleted.',
    )
  }

  // Only confirmed bookings reduce availability. Recheck this on the row being updated.
  router.put('/:id', async (req, res) => {
    const id = z.uuid().parse(req.params.id)
    const data = updateEventSchema.parse(req.body)
    if (data.startsAt) future(data.startsAt, now())
    const { rows } = await db.query(
      `UPDATE events SET code=coalesce($2,code), name=coalesce($3,name), venue=coalesce($4,venue),
       category=coalesce($5,category), starts_at=coalesce($6,starts_at), base_price_paise=coalesce($7,base_price_paise),
       description=coalesce($8,description), image_url=coalesce($9,image_url), dynamic_pricing=coalesce($10,dynamic_pricing)
       WHERE id=$1 AND deleted_at IS NULL
       AND (capacity=seats_available OR (coalesce($4,venue)=venue AND coalesce($6,starts_at)=starts_at))
       RETURNING ${eventFields}`,
      [
        id,
        data.code,
        data.name,
        data.venue,
        data.category,
        data.startsAt,
        data.pricePaise,
        data.description,
        data.imageUrl,
        data.dynamicPricing,
      ],
    )
    if (!rows[0]) await rejectedChange(id)
    res.json(rows[0])
  })
  router.post('/:id/add-seats', async (req, res) => {
    const id = z.uuid().parse(req.params.id)
    const { seats } = addSeatsSchema.parse(req.body)
    const { rows } = await db.query(
      `UPDATE events SET capacity=capacity+$2, seats_available=seats_available+$2
       WHERE id=$1 AND deleted_at IS NULL AND capacity <= 2147483647 - $2
       RETURNING ${eventFields}`,
      [id, seats],
    )
    if (!rows[0]) {
      await requireExistingEvent(id)
      throw new Problem(400, 'CAPACITY_LIMIT', 'The resulting capacity exceeds 2,147,483,647 seats.')
    }
    res.json(rows[0])
  })
  router.delete('/:id', async (req, res) => {
    const id = z.uuid().parse(req.params.id)
    const result = await db.query(
      'UPDATE events SET deleted_at=$2 WHERE id=$1 AND deleted_at IS NULL AND capacity=seats_available',
      [id, now()],
    )
    if (!result.rowCount) await rejectedChange(id)
    res.sendStatus(204)
  })
  return router
}
