import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import type { Event, Booking } from '@turnstile/contracts'
import { useState } from 'react'
import { Link } from 'react-router'
import { PriceChanged, request } from './http'
import { Button } from './button'
import { Modal } from './Modal'
import { closes, date, money, useClock } from './format'
import Ticket from './Ticket'

export function Checkout({ event, close }: { event: Event, close: () => void }) {
  const [pricePaise, setPrice] = useState(event.pricePaise)
  const [quantity, setQuantity] = useState('1')
  const now = useClock()
  const client = useQueryClient()
  const tickets = Number(quantity)
  const book = useMutation({
    mutationFn: () => request<Booking>('/events/' + event.id + '/book', {tickets, expectedPricePaise: pricePaise}),
    onError: error => {
      if (error instanceof PriceChanged) setPrice(error.pricePaise)
    },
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
      <p>{event.seatsAvailable} seats available · {money(pricePaise)} each{event.dynamicPricing ? ' (dynamic price)' : ''}</p>
      <p className="flex justify-between text-xl">Total price <strong>{money(tickets * pricePaise)}</strong></p>
      {book.error && <p role="alert">{book.error.message}</p>}
      <Button disabled={closed || book.isPending}>{closed ? 'Booking closed' : book.isPending ? 'Booking…' : 'Confirm booking'}</Button>
    </form>}
  </Modal>
}

export function Bookings() {
  const client = useQueryClient()
  const now = useClock()
  const [selected, select] = useState<Booking>()
  const { data, error, isPending } = useQuery({
    queryKey: ['bookings'],
    queryFn: () => request<Booking[]>('/bookings/me'),
  })
  const cancel = useMutation({
    mutationFn: (id: string) => request('/bookings/' + id + '/cancel', {}),
    onSuccess: () => {
      select(undefined)
      void client.invalidateQueries({ queryKey: ['bookings'] })
      void client.invalidateQueries({ queryKey: ['events'] })
    },
  })
  return <section className="wrap page">
    <h1>My Bookings</h1>
    {isPending && <p role="status">Finding your bookings…</p>}
    {error && <p role="alert">{error.message}</p>}
    {data?.length === 0 && <p>No bookings yet. <Link className="underline" to="/events">Explore events</Link></p>}
    {data?.map(booking => {
      const {event, id, tickets, bookedAt, totalPaise, status} = booking
      const confirmed = status === 'confirmed'
      const deadline = closes(event.startsAt, 60)
      return <article key={id} className="row paper">
        <div>
          <span className={confirmed ? 'tag confirmed' : 'tag'}>{confirmed ? 'Confirmed' : 'Cancelled'}</span>
          <h2 className="mt-3">{event.name}</h2>
          <p>{event.venue} · {date(event.startsAt)}</p>
          <p className="text-sm mt-3">Booked {date(bookedAt)}</p>
        </div>
        <div>
          <strong className="text-2xl">{money(totalPaise)}</strong>
          <p>{tickets} {tickets === 1 ? 'ticket' : 'tickets'}</p>
        </div>
        {confirmed && (now < deadline ? <div>
          <Button variant="outline" onClick={() => { cancel.reset(); select(booking) }}>Cancel booking</Button>
          <p className="text-sm mt-2">Cancel before {date(deadline)}</p>
        </div> : <p>Cancellation closed</p>)}
      </article>
    })}
    {selected && <Modal title="Cancel booking?" busy={cancel.isPending} close={() => select(undefined)}>
      <p>All tickets for {selected.event.name} will be cancelled. You cannot undo this.</p>
      {cancel.error && <p role="alert">{cancel.error.message}</p>}
      <Button className="mt-4" variant="destructive" disabled={cancel.isPending || now >= closes(selected.event.startsAt, 60)}
        onClick={() => cancel.mutate(selected.id)}>Confirm cancellation</Button>
    </Modal>}
  </section>
}
