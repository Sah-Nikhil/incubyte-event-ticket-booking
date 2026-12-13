import { Checkout } from './Bookings'
import { useQuery } from '@tanstack/react-query'
import { categories, type Event } from '@turnstile/contracts'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { MapPin, SlidersHorizontal, Search } from 'lucide-react'
import { Button } from './button'
import { request } from './http'
import { closes, date, money, useClock } from './format'
import { Poster } from './Poster'

function Filters() {
  const [params, setParams] = useSearchParams()
  const [open, toggle] = useState([...params.keys()].some(key => !['name', 'category'].includes(key)))
  function search(form: HTMLFormElement) {
    const next = new URLSearchParams()
    new FormData(form).forEach((value, key) => {
      const input = String(value).trim()
      if (input) next.set(key, key.endsWith('Price') ? String(Math.round(Number(input) * 100)) : input)
    })
    setParams(next)
  }
  return <form key={params.toString()} className="filters" onSubmit={e => { e.preventDefault(); search(e.currentTarget) }}>
    <div className="search">
      <input aria-label="Event name" name="name" placeholder="Search by event name" defaultValue={params.get('name') || ''} />
      <Button variant="outline" type="button" aria-expanded={open} onClick={() => toggle(!open)}><SlidersHorizontal />Filters</Button>
      <Button><Search />Search</Button>
    </div>
    <div className="options" hidden={!open}>
      <label>Venue<input name="venue" defaultValue={params.get('venue') || ''} /></label>
      <label>From (IST)<input type="date" name="from" defaultValue={params.get('from') || ''} /></label>
      <label>To (IST)<input type="date" name="to" defaultValue={params.get('to') || ''} /></label>
      {['minPrice', 'maxPrice'].map(key =>
        <label key={key}>{key === 'minPrice' ? 'Min' : 'Max'} price (₹)
          <input type="number" min="0" step="0.01" name={key} defaultValue={params.has(key) ? Number(params.get(key)) / 100 : ''} />
        </label>)}
    </div>
    <div className="categories">
      {['', ...categories].map(value => <button type="button" key={value}
        aria-pressed={(params.get('category') || '') === value}
        onClick={() => {
          const next = new URLSearchParams(params)
          if (value) next.set('category', value)
          else next.delete('category')
          setParams(next)
        }}>{value || 'All events'}</button>)}
      <input type="hidden" name="category" value={params.get('category') || ''} />
    </div>
  </form>
}

export function Events() {
  const [params, setParams] = useSearchParams()
  const [selected, select] = useState<Event>()
  const now = useClock()
  const query = params.toString()
  const { data, isPending, error } = useQuery({
    queryKey: ['events', query],
    queryFn: () => request<Event[]>(query ? '/events/search?' + query : '/events'),
    refetchInterval: 30000,
  })

  return <section className="wrap page">
    <h1>Upcoming events</h1>
    <Filters />
    <div className="flex items-center justify-between my-5 min-h-11">
      <p role="status">{isPending ? 'Finding events…' : data && `${data.length} event${data.length === 1 ? '' : 's'}`}</p>
      {query && <Button variant="ghost" size="sm" onClick={() => setParams({})}>Clear filters</Button>}
    </div>
    {error && <p role="alert">{error.message}</p>}
    {data?.length === 0 && <p>No events found. Try a different search.</p>}
    <div className="cards">
      {data?.map(event => {
        const unavailable = !event.seatsAvailable ? 'Sold out' : now >= closes(event.startsAt, 30) ? 'Booking closed' : ''
        return <article key={event.id}>
          <Poster event={event} />
          <div className="card-body">
            <p className="eyebrow">{date(event.startsAt)}</p>
            <h2>{event.name}</h2>
            <p className="flex gap-1 items-center"><MapPin size={16} className="shrink-0" />{event.venue}</p>
            <div className="stub">
              <div><strong className="text-xl">{money(event.pricePaise)}</strong>
                <p className="text-sm">{event.seatsAvailable} seats available</p>
              </div>
              <Button onClick={() => select(event)} disabled={!!unavailable}>{unavailable || 'Book'}</Button>
            </div>
          </div>
        </article>
      })}
    </div>
    {selected && <Checkout event={selected} close={() => select(undefined)} />}
  </section>
}
