import userEvent from '@testing-library/user-event'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'
import Ticket from './Ticket'

afterEach(cleanup)

test('the admission ticket gives readers the booking details without WebGL', () => {
  render(<Ticket name="Forest Echoes" venue="Pune" startsAt="2027-03-08T20:00:00Z" code="PNE-12" tickets={2} />)
  const pass = screen.getByRole('button', { name: /flip ticket/i })
  expect(pass.getAttribute('aria-label')).toContain('Forest Echoes, Pune, 9 Mar 2027, 01:30 IST, 2 tickets, PNE-12')
})

test('keyboard users can flip the ticket and return to the front', async () => {
  const user = userEvent.setup()
  render(<Ticket />)
  const ticket = screen.getByRole('button', { name: /flip ticket/i })
  await user.tab()
  await user.keyboard('{Enter}')
  expect(ticket.getAttribute('aria-pressed')).toBe('true')
  await user.keyboard(' ')
  expect(ticket.getAttribute('aria-pressed')).toBe('false')
})

test('releasing a dragged ticket keeps the same face visible', async () => {
  const user = userEvent.setup()
  render(<Ticket />)
  const ticket = screen.getByRole('button', { name: /flip ticket/i })
  await user.pointer([
    { target: ticket, keys: '[MouseLeft>]', coords: { x: 25, y: 20 } },
    { target: ticket, coords: { x: 100, y: 70 } },
    { keys: '[/MouseLeft]' },
  ])
  expect(ticket.getAttribute('aria-pressed')).toBe('false')
  await user.click(ticket)
  expect(ticket.getAttribute('aria-pressed')).toBe('true')
})
