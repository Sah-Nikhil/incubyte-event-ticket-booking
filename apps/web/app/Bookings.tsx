import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { Event, Booking } from '@turnstile/contracts'
import { useState } from 'react'
import { Link } from 'react-router'
import { request } from './http'
import { Button } from './button'
import { Modal } from './Modal'
import { closes, date, money, useClock } from './format'
import Ticket from './Ticket'

export function Checkout({ event, close }: { event: Event, close: () => void }) {
  const [quantity, setQuantity] = useState('1')
  const now = useClock()
  const client = useQueryClient()
  const tickets = Number(quantity)
  const book = useMutation({
    mutationFn: () => request<Booking>('/events/' + event.id + '/book', {tickets, expectedPricePaise: event.pricePaise}),
    onSettled: () => {
      void client.invalidateQueries({ queryKey: ['events'] })
      void client.invalidateQueries({ queryKey: ['bookings'] })
    },
  })
  const confirmation = book.data
  const closed = now >= closes(event.startsAt, 30)
  const finalSale = now >= closes(event.startsAt, 60)
  return <Modal title={confirmation ? 'Booking confirmed' : event.name} close={close} busy={book.isPending}>
    {confirmation ? <>
      <div className="pass"><Ticket {...confirmation.event} tickets={confirmation.tickets} /></div>
      <p className="my-4 text-lg text-center">{confirmation.tickets} × {event.name} · {money(confirmation.totalPaise)}</p>
      <Button asChild className="w-full"><Link to="/bookings">My Bookings</Link></Button>
    </> : <form className="grid gap-4" onSubmit={e => {
      e.preventDefault()
      if (!closed && !book.isPending) book.mutate()
    }}>
      <p>{event.venue} · {date(event.startsAt)}</p>
      <p>{event.description}</p>
      <div className="notice">
        <p>Booking closes {date(closes(event.startsAt, 30))}</p>
        <p>Cancel before {date(closes(event.startsAt, 60))}</p>
        {finalSale && <strong>This booking cannot be cancelled.</strong>}
      </div>
      <label>Tickets<input type="number" min="1" max={event.seatsAvailable} required value={quantity}
        disabled={book.isPending} onChange={e => setQuantity(e.target.value)} /></label>
      <p>{event.seatsAvailable} seats available · {money(event.pricePaise)} each{event.dynamicPricing ? ' (dynamic price)' : ''}</p>
      <p className="flex justify-between text-xl">Total price <strong>{money(tickets * event.pricePaise)}</strong></p>
      {book.error && <p role="alert">{book.error.message} Close and reopen this event to see the latest price and availability.</p>}
      <Button disabled={closed || book.isPending}>{closed ? 'Booking closed' : book.isPending ? 'Booking…' : 'Confirm booking'}</Button>
    </form>}
  </Modal>
}
