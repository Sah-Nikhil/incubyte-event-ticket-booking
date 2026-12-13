import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { categories, type Event } from '@turnstile/contracts'
import { useState } from 'react'
import { request } from './http'
import { Button } from './button'
import { Modal } from './Modal'
import { date, money } from './format'

function payload(form: FormData) {
  const code = String(form.get('code')).trim()
  return {
    ...(code && {code}),
    name: form.get('name'),
    venue: form.get('venue'),
    category: form.get('category'),
    description: form.get('description'),
    imageUrl: form.get('imageUrl'),
    startsAt: new Date(form.get('start') + ':00+05:30').toISOString(),
    pricePaise: Math.round(Number(form.get('price')) * 100),
    dynamicPricing: form.has('dynamic'),
    capacity: Number(form.get('capacity')),
  }
}

function Fields() {
  return <>
    <label>Event name<input required maxLength={160} name="name" /></label>
    <div className="pair">
      <label>Event code<input name="code" maxLength={48} pattern="[A-Za-z0-9_\\-]+" placeholder="Auto-generated" /></label>
      <label>Category<select name="category">{categories.map(c => <option key={c}>{c}</option>)}</select></label>
    </div>
    <label>Venue<input name="venue" required maxLength={200} /></label>
    <label>Date and time (IST)<input name="start" type="datetime-local" required /></label>
    <div className="pair">
      <label>Base price (₹)<input required name="price" min="0" max="10000000" step="0.01" type="number" /></label>
      <label>Capacity<input name="capacity" min="0" type="number" required /></label>
    </div>
    <label className="flex items-center gap-2"><input type="checkbox" name="dynamic" />Dynamic pricing</label>
    <p className="text-sm">At 50%, 75% and 90% sold, prices rise 10%, 25% and 50% above the base price.</p>
    <label>Description<textarea name="description" maxLength={3000} /></label>
    <label>Poster URL<input name="imageUrl" type="url" pattern="https://.+" placeholder="https://" /></label>
  </>
}

export function Admin() {
  const [open, setOpen] = useState(false)
  const client = useQueryClient()
  const { data, error, isPending } = useQuery({
    queryKey: ['events', ''], queryFn: () => request<Event[]>('/events'),
  })
  const save = useMutation({
    mutationFn: (form: FormData) => request('/events', payload(form)),
    onSuccess: () => {
      setOpen(false)
      void client.invalidateQueries({queryKey: ['events']})
    },
  })
  return <section className="wrap page">
    <h1>Manage events</h1>
    <Button className="mb-5" onClick={() => {save.reset(); setOpen(true)}}>Create event</Button>
    {isPending && <p role="status">Loading events…</p>}
    {error && <p role="alert">{error.message}</p>}
    {data?.map(event => <article key={event.id} className="paper row">
      <div><p className="eyebrow">{event.code} · {date(event.startsAt)}</p>
        <h2>{event.name}</h2><p>{event.venue}</p>
      </div>
      <p>{money(event.pricePaise)} · {event.seatsAvailable} of {event.capacity} seats available</p>
    </article>)}
    {open && <Modal title="Create event" close={() => setOpen(false)} busy={save.isPending}>
      <form className="grid gap-3" onSubmit={e => {
        e.preventDefault()
        if (!save.isPending) save.mutate(new FormData(e.currentTarget))
      }}>
        <Fields />
        {save.error && <p role="alert">{save.error.message}</p>}
        <Button disabled={save.isPending}>Publish event</Button>
      </form>
    </Modal>}
  </section>
}
