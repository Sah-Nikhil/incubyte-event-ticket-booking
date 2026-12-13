import { createApp } from '../src/app.ts'
import { provision, seedEvents } from '../src/provision.ts'
import request from 'supertest'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { fixture } from './fixture.ts'

const credentials = { email: 'asha@example.com', password: 'BrightWind123!' }
let site: Awaited<ReturnType<typeof fixture>>
beforeAll(async () => { site = await fixture() })
afterAll(async () => { await site?.close() })

test('registration issues a session for a regular user and rejects duplicate addresses', async () => {
  const api = request(site.app)
  const response = await api.post('/api/auth/register').send(credentials).expect(201)
  expect(response.body).toMatchObject({
    user: { email: credentials.email, role: 'user', emailVerified: false },
    token: expect.any(String),
  })
  expect(response.headers['set-cookie'][0]).toContain('HttpOnly')
  expect(response.body.user).not.toHaveProperty('passwordHash')
  await api.post('/api/auth/register').send({ ...credentials, email: 'ASHA@example.com' }).expect(409)
})
test('login grants cookie and bearer access until logout', async () => {
  const api = request(site.app)
  const login = { ...credentials, email: 'login@example.com' }
  await api.post('/api/auth/register').send(login).expect(201)
  await api.post('/api/auth/login').send({ ...login, password: 'wrong' }).expect(401)
  const result = await api.post('/api/auth/login').send(login).expect(200)
  const cookie = result.headers['set-cookie'][0]
  const bearer = 'Bearer ' + result.body.token
  await api.get('/api/auth/me').set('Cookie', cookie).expect(200, result.body.user)
  await api.get('/api/auth/me').set('Authorization', bearer).expect(200, result.body.user)
  await api.post('/api/auth/logout').set('Cookie', cookie).set('Origin', 'https://untrusted.example').expect(403)
  await api.post('/api/auth/logout').set('Cookie', cookie).set('Origin', 'http://localhost:5173').expect(204)
  await api.get('/api/auth/me').set('Authorization', bearer).expect(401)
})
test('demo registration needs no sender and reports verification as unavailable', async () => {
  const demo = request(createApp({ ...site.options, emailDisabled: true, requireVerification: false }))
  const email = 'demo-guest@example.test'
  const { body } = await demo.post('/api/auth/register').send({ ...credentials, email }).expect(201)
  expect(body.user).toMatchObject({ emailVerified: false, verificationAvailable: false })
  expect(site.inbox.has(email)).toBe(false)
  const session = await demo.get('/api/auth/me').auth(body.token, {type: 'bearer'}).expect(200)
  expect(session.body.verificationAvailable).toBe(false)
  await demo.post('/api/auth/resend').auth(body.token, {type:'bearer'}).expect(409)
  const id = await publish(await manager())
  await demo.post('/api/events/' + id + '/book').auth(body.token, {type:'bearer'}).send({tickets:1}).expect(201)
})
test('verification links rotate on resend and work only once', async () => {
  const api = request(site.app)
  const email = 'verify@example.com'
  const { body } = await api.post('/api/auth/register').send({ ...credentials, email }).expect(201)
  const verification = () => '/api/auth/verify' + new URL(site.inbox.get(email)!).search
  expect(site.inbox.has(email)).toBe(true)
  const initial = verification()
  await api.post('/api/auth/resend').auth(body.token, { type: 'bearer' }).expect(204)
  await api.get(initial).expect(400)
  await api.get(verification()).expect(200, { ...body.user, emailVerified: true })
  await api.get(verification()).expect(400)
})
test('an email link expires after 24 hours without verifying the account', async () => {
  const api = request(site.app)
  const email = 'expired@example.com'
  const { body } = await api.post('/api/auth/register').send({ ...credentials, email }).expect(201)
  try {
    site.setTime('2030-01-02T00:00:00Z')
    await api.get('/api/auth/verify' + new URL(site.inbox.get(email)!).search).expect(400)
    const current = await api.get('/api/auth/me').auth(body.token, { type: 'bearer' }).expect(200)
    expect(current.body.emailVerified).toBe(false)
  } finally {
    site.setTime('2030-01-01T00:00:00Z')
  }
})

const eventInput = {
  code: '  jaZz-1 ', name: 'Moon Jazz', category: 'Music', venue: 'Pune Hall',
  startsAt: '2030-02-15T19:00:00+05:30', pricePaise: 12000, capacity: 10,
}

async function member() {
  const { body } = await request(site.app).post('/api/auth/register')
    .send({ ...credentials, email: crypto.randomUUID() + '@example.com' }).expect(201)
  return 'Bearer ' + body.token
}
test('protected routes reject anonymous and invalid sessions and restrict event writes', async () => {
  const api = request(site.app)
  const token = await member()
  const routes = [
    () => api.get('/api/events'), () => api.get('/api/events/search'),
    () => api.get('/api/bookings/me'), () => api.post('/api/events/x/book'),
    () => api.post('/api/bookings/x/cancel'),
    () => api.post('/api/events'), () => api.put('/api/events/x'),
    () => api.delete('/api/events/x'), () => api.post('/api/events/x/add-seats'),
  ]
  for (const route of routes) {
    await route().expect(401)
    await route().set('Authorization', 'Bearer invalid').expect(401)
  }
  for (const route of routes.slice(5)) await route().set('Authorization', token).expect(403)
  await api.post('/api/auth/register').send({ ...credentials, role: 'admin' }).expect(400)
})
const admin = { ...credentials, email: 'admin@example.com' }
async function manager() {
  await provision(site.db, admin.email, admin.password)
  const { body } = await request(site.app).post('/api/auth/login').send(admin).expect(200)
  expect(body.user).toMatchObject({ role: 'admin', emailVerified: true })
  return 'Bearer ' + body.token
}
test('provisioning an admin is repeatable and never promotes registered users', async () => {
  await manager()
  await manager()
  const account = { ...credentials, email: 'claimed@example.com' }
  await request(site.app).post('/api/auth/register').send(account).expect(201)
  await expect(provision(site.db, account.email, account.password)).rejects.toThrow()
  const { body } = await request(site.app).post('/api/auth/login').send(account).expect(200)
  expect(body.user.role).toBe('user')
})
test('creation normalizes unique codes and initializes availability', async () => {
  const token = await manager()
  const create = (data: object) => request(site.app).post('/api/events').set('Authorization', token).send(data)
  const { body } = await create(eventInput).expect(201)
  expect(body).toMatchObject({ code: 'JAZZ-1', seatsAvailable: 10, basePricePaise: 12000 })
  await create({ ...eventInput, code: 'JAZZ-1' }).expect(409)
  await create({ ...eventInput, code: 'past', startsAt: '2029-12-30T00:00:00Z' }).expect(400)
  const free = await create({ ...eventInput, code: undefined, pricePaise: 0 }).expect(201)
  expect(free.body.code).toBeTruthy()
})
async function publish(token: string, overrides: object = {}) {
  const { body } = await request(site.app).post('/api/events').set('Authorization', token)
    .send({ ...eventInput, code: undefined, ...overrides }).expect(201)
  return body.id as string
}

const list = (token: string) => request(site.app).get('/api/events').set('Authorization', token)
test('discovery lists upcoming events and combines inclusive IST filters', async () => {
  const token = await manager()
  const id = await publish(token, { name: 'Mango', venue: 'Chennai beach', category: 'Sports',
    pricePaise: 3000, capacity: 0, startsAt: '2030-01-02T18:30:00Z' })
  await publish(token, { name: 'Mango', venue: 'Delhi', startsAt: '2030-01-01T01:00:00Z' })
  site.setTime('2030-01-01T01:00:00Z')
  const { body } = await list(token).expect(200)
  site.setTime('2030-01-01T00:00:00Z')
  expect(body[0]).toMatchObject({ id, seatsAvailable: 0 })
  const search = async (filters: object) => {
    const result = await request(site.app).get('/api/events/search').set('Authorization', token).query(filters).expect(200)
    return result.body.map((row: {id:string}) => row.id)
  }
  const filters = { name: 'ANG', venue: 'BEac', category: 'Sports', from: '2030-01-03', to: '2030-01-03', minPrice: 3000, maxPrice: 3000 }
  expect(await search(filters)).toEqual([id])
  for (const invalid of [{name:'peach'}, {venue:'Delhi'}, {category:'Music'}, {to:'2030-01-02'},
    {from:'2030-01-04'}, {maxPrice:2999}, {minPrice:3001}]) {
    expect(await search(invalid)).not.toContain(id)
  }
})
test('generated event codes use readable Turnstile identifiers', async () => {
  const token = await manager()
  const id = await publish(token)
  const { body } = await list(token).expect(200)
  expect(body.find((e: {id: string}) => e.id === id).code).toMatch(/^TRN-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/)
})
test('seed data includes twenty distinct future events and limited inventory', async () => {
  const token = await manager()
  const day = new Date('2030-01-01T00:00:00Z')
  await seedEvents(site.db, day)
  await seedEvents(site.db, day)
  const { body } = await list(token).expect(200)
  const shows = body.filter((e: {code: string}) => e.code.startsWith('IND-'))
  expect(shows).toHaveLength(20)
  expect(shows).toContainEqual(expect.objectContaining({ seatsAvailable: 0 }))
  expect(shows).toContainEqual(expect.objectContaining({ seatsAvailable: 3 }))
})
test('the seeded sold-out event is sold out by real bookings, even when seeded twice', async () => {
  const token = await manager()
  const day = new Date('2030-01-01T00:00:00Z')
  await seedEvents(site.db, day)
  await seedEvents(site.db, day)
  const { body } = await list(token).expect(200)
  const soldOut = body.find((e: {code: string}) => e.code === 'IND-103')
  expect(soldOut).toMatchObject({ seatsAvailable: 0, capacity: 120 })
  const { rows } = await site.db.query(
    `SELECT coalesce(sum(tickets), 0)::int AS sold FROM bookings WHERE event_id = $1 AND status = 'confirmed'`,
    [soldOut.id],
  )
  expect(rows[0].sold).toBe(120)
})
const edit = (token: string, id: string, input: object) =>
  request(site.app).put('/api/events/' + id).set('Authorization', token).send(input)
const remove = (token: string, id: string) =>
  request(site.app).delete('/api/events/' + id).set('Authorization', token)
const add = (token: string, id: string, seats: number) =>
  request(site.app).post('/api/events/' + id + '/add-seats').set('Authorization', token).send({ seats })
test('management preserves unique codes and inventory on edits', async () => {
  const token = await manager()
  const id = await publish(token, { code: 'CHANGE' })
  await publish(token, { code: 'OTHER' })
  await edit(token, id, { code: '  other ' }).expect(409)
  await edit(token, id, { capacity: 20 }).expect(400)
  const result = await edit(token, id, { code: 'change', category: 'Sports', pricePaise: 0 }).expect(200)
  expect(result.body).toMatchObject({ code: 'CHANGE', category: 'Sports', pricePaise: 0, seatsAvailable: 10 })
})
test('adding seats raises both counts by the same positive integer', async () => {
  const token = await manager()
  const id = await publish(token)
  for (const count of [0, -1, 0.5]) await add(token, id, count).expect(400)
  const { body } = await add(token, id, 50).expect(200)
  expect(body).toMatchObject({ capacity: 60, seatsAvailable: 60 })
})
test('an addition beyond the capacity limit fails without changing inventory', async () => {
  const token = await manager()
  const id = await publish(token)
  await add(token, id, 2_147_483_647).expect(400)
  expect(await availability(token, id)).toBe(10)
})
test('deletion hides the event and prevents later edits', async () => {
  const token = await manager()
  const id = await publish(token)
  await remove(token, id).expect(204)
  const { body } = await list(token).expect(200)
  expect(body).not.toContainEqual(expect.objectContaining({ id }))
  await add(token, id, 1).expect(404)
  await edit(token, id, { name: 'Gone' }).expect(404)
})
const book = (token: string, id: string, tickets: number, expectedPricePaise?: number) =>
  request(site.app).post('/api/events/' + id + '/book').set('Authorization', token).send({ tickets, expectedPricePaise })
const history = (token: string) => request(site.app).get('/api/bookings/me').set('Authorization', token)
const cancel = (token: string, id: string) =>
  request(site.app).post('/api/bookings/' + id + '/cancel').set('Authorization', token)
async function availability(token: string, id: string) {
  const { body } = await list(token).expect(200)
  return body.find((e: { id: string }) => e.id === id).seatsAvailable
}
test('booking preserves paid totals and user history across an API restart', async () => {
  const token = await manager()
  const id = await publish(token)
  for (const count of [0, -1, 1.1]) await book(token, id, count).expect(400)
  await book(token, id, 11).expect(409)
  expect(await availability(token, id)).toBe(10)
  const { body } = await book(token, id, 2).expect(201)
  expect(body).toMatchObject({ tickets: 2, totalPaise: 24000, status: 'confirmed', event: { id, seatsAvailable: 8 } })
  await edit(token, id, { pricePaise: 15000 }).expect(200)
  site.app = await site.restart()
  const login = await request(site.app).post('/api/auth/login').send(admin).expect(200)
  const fresh = 'Bearer ' + login.body.token
  const result = await history(fresh).expect(200)
  expect(result.body).toContainEqual(expect.objectContaining({ id: body.id, totalPaise: 24000 }))
  expect(await availability(fresh, id)).toBe(8)
  await history(await member()).expect(200, [])
})
test('cancellation is owner only and restores seats exactly once', async () => {
  const adminToken = await manager()
  const token = await member()
  const id = await publish(adminToken)
  const { body } = await book(token, id, 3).expect(201)
  await cancel(adminToken, body.id).expect(403)
  expect(await availability(token, id)).toBe(7)
  const responses = await Promise.all([cancel(token, body.id), cancel(token, body.id)])
  expect(responses.map(r => r.status).sort()).toEqual([200, 409])
  expect(await availability(token, id)).toBe(10)
  const records = await history(token).expect(200)
  expect(records.body).toMatchObject([{ id: body.id, status: 'cancelled', tickets: 3 }])
})
test('cutoffs close cancellation one hour and booking thirty minutes before the start', async () => {
  const token = await manager()
  const id = await publish(token)
  const other = await publish(token)
  const early = await book(token, id, 2).expect(201)
  const late = await book(token, other, 2).expect(201)
  try {
    site.setTime('2030-02-15T17:59:59+05:30')
    await cancel(token, early.body.id).expect(200)
    site.setTime('2030-02-15T18:00:00+05:30')
    await cancel(token, late.body.id).expect(409)
    expect(await availability(token, other)).toBe(8)
    site.setTime('2030-02-15T18:29:59+05:30')
    await book(token, id, 1).expect(201)
    site.setTime('2030-02-15T18:30:00+05:30')
    await book(token, other, 1).expect(409)
    expect(await availability(token, other)).toBe(8)
    site.setTime('2030-02-15T19:00:01+05:30')
    await book(token, id, 1).expect(409)
    await cancel(token, late.body.id).expect(409)
  } finally {
    site.setTime('2030-01-01T00:00:00Z')
  }
})
test('confirmed bookings prevent moving or deleting an event', async () => {
  const token = await manager()
  const id = await publish(token)
  const purchase = await book(token, id, 1).expect(201)
  await edit(token, id, { venue: 'Other' }).expect(409)
  await edit(token, id, { startsAt: '2030-02-16T12:00:00Z' }).expect(409)
  await edit(token, id, { venue: eventInput.venue, startsAt: eventInput.startsAt, pricePaise: 12345 }).expect(200)
  await remove(token, id).expect(409)
  await cancel(token, purchase.body.id).expect(200)
  await remove(token, id).expect(204)
  const { body } = await history(token).expect(200)
  expect(body).toContainEqual(expect.objectContaining({ id: purchase.body.id, status: 'cancelled' }))
})
test('dynamic pricing recalculates at each threshold and rejects stale quotes', async () => {
  const token = await manager()
  const id = await publish(token, { dynamicPricing: true, pricePaise: 1001, capacity: 20 })
  const first = await book(token, id, 10, 1001).expect(201)
  expect(first.body).toMatchObject({ totalPaise: 10010, event: { pricePaise: 1101 } })
  const stale = await book(token, id, 1, 1001).expect(409)
  expect(stale.body).toMatchObject({ code: 'PRICE_CHANGED', pricePaise: 1101 })
  expect(await availability(token, id)).toBe(10)
  const second = await book(token, id, 5, 1101).expect(201)
  expect(second.body.event.pricePaise).toBe(1251)
  const third = await book(token, id, 3, 1251).expect(201)
  expect(third.body.event.pricePaise).toBe(1502)
  const reversed = await cancel(token, first.body.id).expect(200)
  expect(reversed.body.event.pricePaise).toBe(1001)
})
test('verified email is required for bookings when enabled', async () => {
  const token = await manager()
  const id = await publish(token)
  const api = request(site.app)
  const email = 'gate@example.com'
  const { body } = await api.post('/api/auth/register').send({ ...credentials, email }).expect(201)
  const bearer = 'Bearer ' + body.token
  site.options.requireVerification = true
  try {
    const denied = await book(bearer, id, 1).expect(403)
    expect(denied.body.code).toBe('EMAIL_UNVERIFIED')
    await api.get('/api/auth/verify' + new URL(site.inbox.get(email)!).search).expect(200)
    await book(bearer, id, 1).expect(201)
  } finally {
    site.options.requireVerification = false
  }
})
test('throttling limits failed sign-ins and verification resends independently', async () => {
  const api = request(site.app)
  const email = 'throttle@example.com'
  const { body } = await api.post('/api/auth/register').send({ ...credentials, email }).expect(201)
  const attempt = () => api.post('/api/auth/login').send({ email, password: 'incorrect' })
  for (let i = 0; i < 5; i++) await attempt().expect(401)
  await attempt().expect(429)
  const resend = () => api.post('/api/auth/resend').auth(body.token, { type: 'bearer' })
  await resend().expect(204)
  await resend().expect(429)
  try {
    site.setTime('2030-01-01T00:01:01Z')
    await resend().expect(204)
    await api.post('/api/auth/login').send({ ...credentials, email }).expect(200)
  } finally {
    site.setTime('2030-01-01T00:00:00Z')
  }
})
test('simultaneous buyers on independent connections cannot both claim the last seat', async () => {
  const id = await publish(await manager(), { capacity: 1 })
  const tokens = await Promise.all([member(), member()])
  const peer = site.peer()
  try {
    const responses = await Promise.all([site.app, peer.app].map((app, i) =>
      request(app).post('/api/events/' + id + '/book').set('Authorization', tokens[i]).send({ tickets: 1 })))
    expect(responses.map(r => r.status).sort()).toEqual([201, 409])
    expect(responses.find(r => r.status === 409)?.body.code).toBe('INSUFFICIENT_SEATS')
    expect(await availability(tokens[0], id)).toBe(0)
    for (const [i, token] of tokens.entries()) {
      const { body } = await history(token).expect(200)
      if (responses[i].status === 201) expect(body).toMatchObject([{ event: { id }, tickets: 1 }])
      else expect(body).toEqual([])
    }
  } finally {
    await peer.close()
  }
})
