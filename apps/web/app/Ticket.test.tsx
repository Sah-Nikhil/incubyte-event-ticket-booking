import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import Ticket from './Ticket'

test('the admission ticket gives readers the booking details without WebGL', () => {
  render(<Ticket name="Forest Echoes" venue="Pune" startsAt="2027-03-08T20:00:00Z" code="PNE-12" tickets={2} />)
  const pass = screen.getByRole('button', { name: /flip ticket/i })
  expect(pass.getAttribute('aria-label')).toContain('Forest Echoes, Pune, 9 Mar 2027, 01:30 IST, 2 tickets, PNE-12')
})
