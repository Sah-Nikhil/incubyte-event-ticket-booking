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
