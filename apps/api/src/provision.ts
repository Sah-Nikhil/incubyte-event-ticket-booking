import { randomBytes } from 'node:crypto'
import argon2 from 'argon2'
import type { Pool } from 'pg'
import { registerSchema } from '@turnstile/contracts'
import { transaction } from './db.ts'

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
// Prices are in rupees. Times are local hours in India.
const programme = [
  ['Midnight Frequencies', 'Music', 'Mehboob Studios, Mumbai', 1499, 220, 20, 'An evening of live synths and analogue drum machines.'],
  ['The Sunday Roast', 'Comedy', 'The Habitat, Mumbai', 499, 3, 19, 'Six comics trade stories about the city and its people.'],
  ['Monsoon League Final', 'Sports', 'Kanteerava Stadium, Bengaluru', 799, 120, 17, 'Cheer from the east stand as the final two clubs compete for the cup.'],
  ['Ink and Indigo', 'Workshops', 'Jawahar Kala Kendra, Jaipur', 1200, 18, 10, 'Carve a block and print a cotton scarf. Materials included.'],
  ['Letters from Home', 'Theatre', 'Prithvi Theatre, Mumbai', 650, 95, 18, 'A bilingual play about two sisters and a box of letters.'],
  ['Design Assembly', 'Conferences', 'India Habitat Centre, Delhi', 2500, 340, 9, 'A day of talks on inclusive design and public spaces.'],
  ['Raag at Dawn', 'Music', 'Sunder Nursery, Delhi', 0, 80, 7, 'An open-air recital of morning ragas on the lawn.'],
  ['Lantern Bazaar', 'Festivals', 'Dilli Haat, Delhi', 250, 500, 16, 'Local makers, regional food and a lantern parade after sunset.'],
  ['Clay Stories', 'Art and culture', 'Kochi Biennale Pavilion, Kochi', 350, 26, 14, 'Walk through an exhibition of contemporary ceramics with the curator.'],
  ['Backwater Paddle', 'Sports', 'Vembanad Lake, Alappuzha', 1800, 8, 7, 'A guided kayaking circuit with equipment and breakfast included.'],
  ['Laugh Lines', 'Comedy', 'The Comedy Theatre, Hyderabad', 599, 120, 20, 'Stand-up in English and Hindi with a local opening act.'],
  ['The Last Tram', 'Theatre', 'Academy of Fine Arts, Kolkata', 450, 140, 19, 'A Bengali drama set on a tram through north Kolkata.'],
  ['Saltwater Sessions', 'Music', 'Kala Academy, Panaji', 999, 90, 18, 'Acoustic guitars, hand percussion and a sunset set by the river.'],
  ['Code by the Coast', 'Conferences', 'Chennai Trade Centre, Chennai', 1999, 450, 10, 'Engineering talks, live demos and a roundtable on developer tools.'],
  ['Coffee Lab', 'Workshops', 'Indiranagar, Bengaluru', 850, 12, 11, 'Compare three Indian estates and practise pour-over brewing.'],
  ['City Sketch Walk', 'Art and culture', 'Shaniwar Wada, Pune', 0, 30, 8, 'Bring a sketchbook for a guided walk through the old city.'],
  ['Riverfront 10K', 'Sports', 'Sabarmati Riverfront, Ahmedabad', 750, 225, 6, 'A timed run along the river with water stations and finish medals.'],
  ['Night Book Exchange', 'Other', 'Church Street, Bengaluru', 100, 40, 18, 'Bring a book to trade and meet independent publishers.'],
  ['Harvest Table', 'Festivals', 'Leisure Valley, Chandigarh', 399, 240, 13, 'A community lunch with Punjabi folk dance and live dhol.'],
  ['Strings of the Desert', 'Music', 'Mehrangarh Fort, Jodhpur', 2250, 160, 19, 'An intimate folk concert in the fort courtyard.'],
] as const

// Events that start sold out. Their seats are taken by real confirmed bookings, so
// capacity minus confirmed tickets always equals the seats available.
const soldOut = new Set(['IND-103'])
// Ticket counts of the seeded bookings that fill a sold-out event, oldest first.
function crowd(capacity: number) {
  const first = Math.ceil(capacity / 2)
  const second = Math.ceil((capacity - first) / 2)
  return [first, second, capacity - first - second].filter(tickets => tickets > 0)
}

// The account that holds the seeded bookings. Its password is random and never stored,
// so nobody can sign in as it.
async function audience(db: Pick<Pool, 'query'>) {
  const hash = await argon2.hash(randomBytes(32).toString('hex'), { type: argon2.argon2id })
  await db.query(
    `INSERT INTO accounts(email, name, password_hash, role, email_verified)
     VALUES ('audience@turnstile.test', 'Seeded audience', $1, 'user', true) ON CONFLICT (email) DO NOTHING`, [hash],
  )
  const { rows } = await db.query(`SELECT id FROM accounts WHERE email = 'audience@turnstile.test'`)
  return rows[0].id as string
}

export async function seedEvents(db: Pool, now: Date) {
  for (const [index, [name, category, venue, price, seats, hour, description]] of programme.entries()) {
    const code = 'IND-' + (index + 101)
    const sold = soldOut.has(code)
    const startsAt = new Date(now.getTime() + (2 + index * 2) * 86400_000)
    startsAt.setUTCHours(hour - 6, 30, 0, 0)
    await transaction(db, async client => {
      const created = await client.query(
        `INSERT INTO events(code,name,category,venue,base_price_paise,capacity,seats_available,starts_at,description)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT (code) DO NOTHING RETURNING id`,
        [code, name, category, venue, price * 100, seats, sold ? 0 : seats, startsAt, description],
      )
      // Book a sold-out event only when this run created it, so reseeding never double-books.
      if (!sold || !created.rowCount) return
      const user = await audience(client)
      for (const [order, tickets] of crowd(seats).entries()) {
        await client.query(
          `INSERT INTO bookings(user_id, event_id, tickets, unit_price_paise, booked_at)
           VALUES ($1, $2, $3, $4, $5)`,
          [user, created.rows[0].id, tickets, price * 100, new Date(now.getTime() - (3 - order) * 86400_000)],
        )
      }
    })
  }
}
