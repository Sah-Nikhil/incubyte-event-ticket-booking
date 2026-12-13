import { useState } from 'react'
type TicketProps = {
  name?: string
  venue?: string
  startsAt?: string
  code?: string
  tickets?: number
}

export default function Ticket({
  name = 'All Access', venue = 'Turnstile', startsAt, code = 'TS-001', tickets = 1,
}: TicketProps) {
  const date = startsAt && new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short',
  }).format(new Date(startsAt)) + ' IST'
  const quantity = tickets === 1 ? '1 ticket' : `${tickets} tickets`
  const details = [name, venue, date, quantity, code].filter(Boolean).join(', ')
  const [flipped, setFlipped] = useState(false)
  return <button type="button" aria-label={`Flip ticket, ${details}`}
    aria-pressed={flipped} onClick={() => setFlipped(value => !value)}>
    {flipped ? code : details}
  </button>
}
