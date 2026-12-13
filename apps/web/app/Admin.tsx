import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { categories, type Event } from '@turnstile/contracts'
import { useState } from 'react'
import { request } from './http'
import { Button } from './button'
import { Modal } from './Modal'
import { date, money } from './format'

// Event codes have one canonical form: uppercase with no whitespace. The API normalizes
// the same way, so the field shows exactly what will be stored.
const canonicalCode = (value: string) => value.replace(/\s+/g, '').toUpperCase()

function showCanonicalCode(e: React.FormEvent<HTMLInputElement>) {
  const input = e.currentTarget
  const next = canonicalCode(input.value)
  if (next === input.value) return
  // Keep the caret where the user was typing, minus any whitespace removed before it.
  const caret = canonicalCode(input.value.slice(0, input.selectionStart ?? input.value.length)).length
  input.value = next
  input.setSelectionRange(caret, caret)
}

function payload(form: FormData) {
  const code = canonicalCode(String(form.get('code')))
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
    ...(form.has('capacity') && {capacity: Number(form.get('capacity'))}),
  }
}

function Fields({event}: {event?: Event}) {
  const locked = event && event.capacity > event.seatsAvailable
  const start = event && new Date(Date.parse(event.startsAt) + 330 * 60000).toISOString().slice(0, 16)
  return <>
    <label>Event name<input required maxLength={160} defaultValue={event?.name} name="name" /></label>
    <div className="pair">
      <label>Event code<input defaultValue={event?.code} required={!!event} name="code" maxLength={48} pattern="[A-Z0-9_\-]+" placeholder="Auto-generated"
        onInput={showCanonicalCode} autoCapitalize="characters" autoComplete="off" spellCheck={false}
        title="Letters, numbers, hyphens and underscores" /></label>
      <label>Category<select defaultValue={event?.category} name="category">{categories.map(c => <option key={c}>{c}</option>)}</select></label>
    </div>
    <label>Venue<input readOnly={locked} defaultValue={event?.venue} name="venue" required maxLength={200} /></label>
    {locked && <p>Venue and start time are fixed while confirmed bookings exist.</p>}
    <label>Date and time (IST)<input readOnly={locked} defaultValue={start} name="start" type="datetime-local" required /></label>
    <div className="pair">
      <label>Base price (₹)<input required defaultValue={event && event.basePricePaise / 100} name="price" min="0" max="10000000" step="0.01" type="number" /></label>
      {!event && <label>Capacity<input name="capacity" min="0" type="number" required /></label>}
    </div>
    <label className="flex items-center gap-2"><input type="checkbox" defaultChecked={event?.dynamicPricing} name="dynamic" />Dynamic pricing</label>
    <p className="text-sm">At 50%, 75% and 90% sold, prices rise 10%, 25% and 50% above the base price.</p>
    <label>Description<textarea defaultValue={event?.description} name="description" maxLength={3000} /></label>
    <label>Poster URL<input defaultValue={event?.imageUrl} name="imageUrl" type="url" pattern="https://.+" placeholder="https://" /></label>
  </>
}

const actions = {Create: 'Publish event', Edit: 'Save changes', 'Add seats': 'Confirm seats', Delete: 'Delete event'}
type Action = keyof typeof actions

export function Admin() {
  const [selected, select] = useState<Event>()
  const [action, setAction] = useState<Action>('Create')
  function start(next: Action, event?: Event) {
    save.reset()
    setAction(next)
    select(event)
    setOpen(true)
  }
  const [open, setOpen] = useState(false)
  const client = useQueryClient()
  const { data, error, isPending } = useQuery({
    queryKey: ['events', ''], queryFn: () => request<Event[]>('/events'),
  })
  const save = useMutation({
    mutationFn: (form: FormData) => {
      if (!selected) return request('/events', payload(form))
      const path = '/events/' + selected.id
      if (action === 'Delete') return request(path, {}, 'DELETE')
      if (action === 'Add seats') return request(path + '/add-seats', {seats: Number(form.get('seats'))})
      return request(path, payload(form), 'PUT')
    },
    onSuccess: () => {
      setOpen(false)
      void client.invalidateQueries({queryKey: ['events']})
    },
  })
  return <section className="wrap page">
    <h1>Manage events</h1>
    <Button className="mb-5" onClick={() => start('Create')}>Create event</Button>
    {isPending && <p role="status">Loading events…</p>}
    {error && <p role="alert">{error.message}</p>}
    {data?.map(event => <article key={event.id} className="paper row">
      <div><p className="eyebrow">{event.code} · {date(event.startsAt)}</p>
        <h2>{event.name}</h2><p>{event.venue}</p>
      </div>
      <p>{money(event.pricePaise)} · {event.seatsAvailable} of {event.capacity} seats available</p>
      <div className="flex flex-wrap gap-1">
        {(['Edit', 'Add seats', 'Delete'] as const).map(key =>
          <Button key={key} variant="outline" size="sm" onClick={() => start(key, event)}>{key}</Button>)}
      </div>
    </article>)}
    {open && <Modal title={action === 'Add seats' ? action : action + ' event'} close={() => setOpen(false)} busy={save.isPending}>
      <form className="grid gap-3" onSubmit={e => {
        e.preventDefault()
        if (!save.isPending) save.mutate(new FormData(e.currentTarget))
      }}>
        {action === 'Delete' ? <p>Delete {selected?.name} from discovery? This cannot be undone.</p> :
          action === 'Add seats' ? <label>Seats to add<input type="number" min="1" name="seats" required /></label> :
          <Fields event={selected} />}
        {save.error && <p role="alert">{save.error.message}</p>}
        <Button disabled={save.isPending} variant={action === 'Delete' ? 'destructive' : 'default'}>{actions[action]}</Button>
      </form>
    </Modal>}
  </section>
}
