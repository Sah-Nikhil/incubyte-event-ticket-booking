import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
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
