import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, expect, it, vi } from 'vitest'
import Site from './Site'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

function visit(path: string, responses: unknown[] = []) {
  const fetch = vi.fn(async () => {
    const next = responses.shift()
    return next instanceof Response ? next : Response.json(next ?? {})
  })
  vi.stubGlobal('fetch', fetch)
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<MemoryRouter initialEntries={[path]}>
    <QueryClientProvider client={client}><Site /></QueryClientProvider>
  </MemoryRouter>)
  return fetch
}

const guest = () => new Response(null, { status: 401 })

it('keeps events private and offers registration to guests', async () => {
  const fetch = visit('/events', [guest()])
  expect(await screen.findByRole('link', { name: /create account/i })).toBeTruthy()
  expect(fetch.mock.calls).toEqual([['/api/auth/me']])
})

import userEvent from '@testing-library/user-event'

const me = { name: 'Anu', email: 'anu@example.org', role: 'user', emailVerified: true }

it('hides verification controls when the demo has no email delivery', async () => {
  visit('/events', [{...me, emailVerified: false, verificationAvailable: false}, []])
  expect(await screen.findByRole('heading', {name: 'Upcoming events'})).toBeTruthy()
  expect(screen.queryByRole('button', {name: 'Resend verification email'})).toBeNull()
})

it.each(['register', 'login'])('submits %s credentials and opens discovery', async mode => {
  const user = userEvent.setup()
  const fetch = visit('/' + mode, [guest(), { user: me }, []])
  await user.type(await screen.findByLabelText('Email'), me.email)
  await user.type(screen.getByLabelText('Password'), 'passphrase')
  await user.click(screen.getByRole('button', { name: mode === 'register' ? 'Create account' : 'Log in' }))
  expect(await screen.findByRole('heading', { name: 'Upcoming events' })).toBeTruthy()
  expect(fetch.mock.calls[1]).toEqual(['/api/auth/' + mode, expect.objectContaining({
    body: JSON.stringify({ email: me.email, password: 'passphrase' }),
  })])
})

const show = {
  id: 'e1', code: 'HI', name: 'Supernova', category: 'Music', venue: 'Pune',
  pricePaise: 32550, basePricePaise: 32550, seatsAvailable: 5, capacity: 20,
  startsAt: '2099-01-04T13:30:00Z', imageUrl: '', description: '', dynamicPricing: false,
}

it('combines discovery filters with prices in paise and distinguishes full and closed events', async () => {
  const user = userEvent.setup()
  const fetch = visit('/events', [me, [show], [
    {...show, seatsAvailable: 0},
    {...show, id: 'e2', name: 'Later', startsAt: new Date(Date.now() + 120000).toISOString()},
  ]])
  expect(await screen.findByText(show.name)).toBeTruthy()
  await user.type(screen.getByLabelText('Event name'), 'Sup')
  await user.click(screen.getByRole('button', { name: 'Filters' }))
  await user.type(screen.getByLabelText('Venue'), 'Pune')
  await user.type(screen.getByLabelText('Max price (₹)'), '325.50')
  await user.click(screen.getByRole('button', { name: 'Search' }))
  expect((await screen.findByRole<HTMLButtonElement>('button', { name: 'Sold out' })).disabled).toBe(true)
  expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Booking closed' }).disabled).toBe(true)
  expect(fetch.mock.calls.at(-1)).toEqual(['/api/events/search?name=Sup&venue=Pune&maxPrice=32550'])
  expect(screen.queryByText('Manage events')).toBeNull()
})

it('applies the current search draft when selecting a category', async () => {
  const user = userEvent.setup()
  const fetch = visit('/events', [me, [show], [show]])
  await user.type(await screen.findByLabelText('Event name'), 'Sup')
  await user.click(screen.getByRole('button', { name: 'Music' }))
  expect(fetch.mock.calls.at(-1)).toEqual(['/api/events/search?name=Sup&category=Music'])
})

const booking = {
  id: 'b1', tickets: 2, status: 'confirmed', totalPaise: 65100, event: show, bookedAt: '2026-12-31T12:00:00Z',
}

it('shows both deadlines, confirms quantity at quoted price and displays the booked total', async () => {
  const user = userEvent.setup()
  const fetch = visit('/events', [me, [show], booking, []])
  await user.click(await screen.findByRole('button', {name: 'Book'}))
  expect(screen.getByText(/Booking closes.*6:30/i)).toBeTruthy()
  expect(screen.getByText(/Cancel before.*6:00/i)).toBeTruthy()
  await user.clear(screen.getByLabelText('Tickets'))
  await user.type(screen.getByLabelText('Tickets'), '2')
  expect(screen.getByText('₹651')).toBeTruthy()
  await user.click(screen.getByRole('button', {name: 'Confirm booking'}))
  expect(await screen.findByText('Booking confirmed')).toBeTruthy()
  expect(fetch.mock.calls[2]).toEqual(['/api/events/e1/book', expect.objectContaining({
    body: JSON.stringify({tickets: 2, expectedPricePaise: 32550}),
  })])
})

it('shows original totals and cancels only eligible bookings', async () => {
  const user = userEvent.setup()
  const partial = {...booking, id: 'b2', event: {...show, startsAt: new Date(Date.now() + 2700000).toISOString()}}
  const cancelled = {...booking, status: 'cancelled'}
  const fetch = visit('/bookings', [me, [{...booking, event: {...show, pricePaise: 100}}, partial], cancelled, [cancelled, partial]])
  expect(await screen.findAllByText('₹651')).toHaveLength(2)
  await user.click(screen.getByRole('button', {name: 'Cancel booking'}))
  await user.click(screen.getByRole('button', {name: 'Confirm cancellation'}))
  expect(await screen.findByText('Cancelled')).toBeTruthy()
  expect(screen.queryByRole('button', {name: 'Cancel booking'})).toBeNull()
  expect(fetch.mock.calls[2]).toEqual(['/api/bookings/b1/cancel', expect.objectContaining({method: 'POST'})])
})

const admin = {...me, role: 'admin'}

it('publishes an event with an IST start and optional dynamic pricing', async () => {
  const user = userEvent.setup()
  const fetch = visit('/admin', [admin, [], show, [show]])
  await user.click(await screen.findByRole('button', {name: 'Create event'}))
  await user.type(screen.getByLabelText('Event name'), show.name)
  await user.type(screen.getByLabelText('Venue'), show.venue)
  fireEvent.change(screen.getByLabelText('Date and time (IST)'), {target: {value: '2099-01-04T19:00'}})
  await user.type(screen.getByLabelText('Base price (₹)'), '325.50')
  await user.type(screen.getByLabelText('Capacity'), '20')
  await user.click(screen.getByLabelText('Dynamic pricing'))
  await user.click(screen.getByRole('button', {name: 'Publish event'}))
  expect(await screen.findByText(show.name)).toBeTruthy()
  const call = fetch.mock.calls[2] as unknown as [string, RequestInit]
  expect(call[0]).toBe('/api/events')
  expect(JSON.parse(String(call[1].body))).toMatchObject({
    pricePaise: 32550, startsAt: '2099-01-04T13:30:00.000Z', capacity: 20, dynamicPricing: true,
  })
})

it('shows a typed event code in its canonical uppercase form and submits it that way', async () => {
  const user = userEvent.setup()
  const fetch = visit('/admin', [admin, [], show, [show]])
  await user.click(await screen.findByRole('button', {name: 'Create event'}))
  const code = screen.getByLabelText<HTMLInputElement>('Event code')
  await user.type(code, ' ind-101 ')
  expect(code.value).toBe('IND-101')
  await user.type(screen.getByLabelText('Event name'), show.name)
  await user.type(screen.getByLabelText('Venue'), show.venue)
  fireEvent.change(screen.getByLabelText('Date and time (IST)'), {target: {value: '2099-01-04T19:00'}})
  await user.type(screen.getByLabelText('Base price (₹)'), '100')
  await user.type(screen.getByLabelText('Capacity'), '5')
  await user.click(screen.getByRole('button', {name: 'Publish event'}))
  expect(await screen.findByText(show.name)).toBeTruthy()
  const call = fetch.mock.calls[2] as unknown as [string, RequestInit]
  expect(JSON.parse(String(call[1].body))).toMatchObject({code: 'IND-101'})
})

it.each([
  ['Edit', 'Save changes', 'PUT', '/api/events/e1'],
  ['Add seats', 'Confirm seats', 'POST', '/api/events/e1/add-seats'],
  ['Delete', 'Delete event', 'DELETE', '/api/events/e1'],
])('confirms admin actions for %s on the chosen event', async (action, confirm, method, url) => {
  const user = userEvent.setup()
  const fetch = visit('/admin', [admin, [show], show, []])
  await user.click(await screen.findByRole('button', {name: action}))
  if (action === 'Add seats') await user.type(screen.getByLabelText('Seats to add'), '7')
  if (action === 'Edit') expect(screen.getByLabelText<HTMLInputElement>('Venue').readOnly).toBe(true)
  await user.click(screen.getByRole('button', {name: confirm}))
  expect(fetch.mock.calls[2]).toEqual([url, expect.objectContaining({method})])
})

it('routes landing visitors to account creation without exposing upcoming events', async () => {
  const user = userEvent.setup()
  visit('/', [guest()])
  await user.click(await screen.findByRole('link', {name: 'Explore events'}))
  expect(await screen.findByLabelText('Email')).toBeTruthy()
  expect(screen.getByRole('button', {name: 'Create account'})).toBeTruthy()
})

it('handles verification links without requiring an existing session', async () => {
  const fetch = visit('/verify?token=hello', [guest(), me])
  expect(await screen.findByText('Email verified')).toBeTruthy()
  expect(fetch.mock.calls.at(-1)).toEqual(['/api/auth/verify?token=hello'])
})

it('lets an unverified user resend a verification link', async () => {
  const user = userEvent.setup()
  const fetch = visit('/events', [{...me, emailVerified:false}, [], new Response(null, {status:204})])
  await user.click(await screen.findByRole('button', { name: 'Resend verification email' }))
  expect(await screen.findByText(/New link sent/)).toBeTruthy()
  expect(fetch.mock.calls[2]).toEqual(['/api/auth/resend', expect.objectContaining({method:'POST'})])
})

it('requires fresh confirmation of a revised dynamic price', async () => {
  const user = userEvent.setup()
  const fetch = visit('/events', [me, [show], Response.json({
    code:'PRICE_CHANGED', message:'Price changed.', pricePaise: 38000,
  }, {status:409}), [show], {...booking, tickets:1, totalPaise:38000}, [show]])
  await user.click(await screen.findByRole('button', {name: 'Book'}))
  const confirm = screen.getByRole('button', {name:'Confirm booking'})
  await user.click(confirm)
  expect(await screen.findByText('₹380')).toBeTruthy()
  expect(screen.getByRole('alert').textContent).toMatch(/review/i)
  await user.click(confirm)
  expect(await screen.findByText('Booking confirmed')).toBeTruthy()
  expect(fetch.mock.calls[4]).toEqual(['/api/events/e1/book', expect.objectContaining({
    body: JSON.stringify({tickets: 1, expectedPricePaise: 38000}),
  })])
})

it('toggles password visibility without clearing the entered value', async () => {
  const user = userEvent.setup()
  visit('/login', [guest()])
  const input = await screen.findByLabelText<HTMLInputElement>('Password')
  await user.type(input, 'demo')
  await user.click(screen.getByRole('button', {name:'Show password'}))
  expect(input.type).toBe('text')
  await user.click(screen.getByRole('button', {name:'Hide password'}))
  expect(input.type).toBe('password')
  expect(input.value).toBe('demo')
})
