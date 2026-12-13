import { Router } from 'express'
import { z } from 'zod'
import { bookSchema, type Event } from '@turnstile/contracts'
import type { Options } from './app.ts'
import { transaction } from './db.ts'
import { eventFields } from './events.ts'
import { Problem } from './http.ts'

const bookingFields = `id, tickets, total_paise::float8 AS "totalPaise", booked_at AS "bookedAt", status`

export function bookings(options: Options) {
  const { db, now } = options
  const router = Router()

  router.post('/events/:id/book', async (req, res) => {
    if (options.requireVerification && !res.locals.user.emailVerified) {
      throw new Problem(403, 'EMAIL_UNVERIFIED', 'Verify your email before booking.')
    }
    const id = z.uuid().parse(req.params.id)
    const { tickets, expectedPricePaise } = bookSchema.parse(req.body)
    const result = await transaction(db, async client => {
      const { rows } = await client.query<Event>(
        `SELECT ${eventFields} FROM events WHERE id=$1 AND deleted_at IS NULL FOR UPDATE`, [id],
      )
      const event = rows[0]
      if (!event) throw new Problem(404, 'EVENT_NOT_FOUND', 'Event not found.')
      const bookedAt = now()
      if (new Date(event.startsAt).getTime() - bookedAt.getTime() <= 30 * 60_000) {
        throw new Problem(409, 'BOOKING_CLOSED', 'Booking closes 30 minutes before the event.')
      }
      if (tickets > event.seatsAvailable) {
        throw new Problem(409, 'INSUFFICIENT_SEATS', 'There are not enough seats available.')
      }
      if (expectedPricePaise !== undefined && expectedPricePaise !== event.pricePaise) {
        throw new Problem(409, 'PRICE_CHANGED', 'Review the updated ticket price before booking.', event.pricePaise)
      }
      if (!Number.isSafeInteger(event.pricePaise * tickets)) {
        throw new Problem(400, 'TOTAL_TOO_LARGE', 'Reduce the ticket quantity.')
      }
      const inserted = await client.query(
        `INSERT INTO bookings(user_id,event_id,tickets,unit_price_paise,booked_at)
         VALUES ($1,$2,$3,$4,$5) RETURNING ${bookingFields}`,
        [res.locals.user.id, id, tickets, event.pricePaise, bookedAt],
      )
      const updated = await client.query(
        `UPDATE events SET seats_available=seats_available-$2 WHERE id=$1 RETURNING ${eventFields}`, [id, tickets],
      )
      return { ...inserted.rows[0], event: updated.rows[0] }
    })
    res.status(201).json(result)
  })

  router.get('/bookings/me', async (_req, res) => {
    const { rows } = await db.query(
      `SELECT b.*, row_to_json(e) AS event FROM
       (SELECT ${bookingFields}, event_id AS ref FROM bookings WHERE user_id=$1) b
       JOIN (SELECT ${eventFields} FROM events) e ON b.ref=e.id
       ORDER BY b."bookedAt" DESC, b.id`, [res.locals.user.id],
    )
    res.json(rows.map(({ ref: _ref, ...booking }) => booking))
  })
  router.post('/bookings/:id/cancel', async (req, res) => {
    const id = z.uuid().parse(req.params.id)
    const result = await transaction(db, async client => {
      const { rows } = await client.query(
        `SELECT b.user_id,b.status,b.tickets,e.id AS event_id,e.starts_at
         FROM bookings b JOIN events e ON e.id=b.event_id WHERE b.id=$1 FOR UPDATE`, [id],
      )
      const booking = rows[0]
      if (!booking) throw new Problem(404, 'BOOKING_NOT_FOUND', 'Booking not found.')
      if (booking.user_id !== res.locals.user.id) throw new Problem(403, 'NOT_OWNER', 'Only the owner can cancel.')
      if (booking.status !== 'confirmed') throw new Problem(409, 'ALREADY_CANCELLED', 'Booking already cancelled.')
      if (booking.starts_at.getTime() - now().getTime() <= 60 * 60_000) {
        throw new Problem(409, 'CANCELLATION_CLOSED', 'Cancellation closes one hour before the event.')
      }
      const updated = await client.query(
        `UPDATE bookings SET status='cancelled' WHERE id=$1 RETURNING ${bookingFields}`, [id],
      )
      const event = await client.query(
        `UPDATE events SET seats_available=seats_available+$2 WHERE id=$1 RETURNING ${eventFields}`,
        [booking.event_id, booking.tickets],
      )
      return { ...updated.rows[0], event: event.rows[0] }
    })
    res.json(result)
  })
  return router
}
