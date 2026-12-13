import { useRef, useState, type PointerEvent } from 'react'
import { animate, motion, useMotionValue, useReducedMotion } from 'motion/react'

const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(n, max))

function useLanyard() {
  const reduced = useReducedMotion()
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const grip = useRef<{ id: number, left: number, top: number, scale: number } | null>(null)
  const dragged = useRef(false)
  const [flipped, setFlipped] = useState(false)

  function start(event: PointerEvent<HTMLButtonElement>) {
    if (grip.current || event.button !== 0) return
    dragged.current = false
    const scale = event.currentTarget.offsetWidth / 420 || 1
    grip.current = {
      id: event.pointerId, scale,
      left: event.clientX - x.get() * scale, top: event.clientY - y.get() * scale,
    }
    event.currentTarget.setPointerCapture?.(event.pointerId)
    x.stop()
    y.stop()
  }

  function move(event: PointerEvent<HTMLButtonElement>) {
    const hold = grip.current
    if (hold?.id !== event.pointerId) return
    const dx = (event.clientX - hold.left) / hold.scale
    const dy = (event.clientY - hold.top) / hold.scale
    if (Math.hypot(dx - x.get(), dy - y.get()) * hold.scale > 4) dragged.current = true
    if (!dragged.current) return
    x.set(clamp(dx, -245, 245))
    y.set(clamp(dy, -180, 58))
  }

  function release(event: PointerEvent<HTMLButtonElement>) {
    if (grip.current?.id !== event.pointerId) return
    grip.current = null
    if (reduced) {
      x.jump(0)
      y.jump(0)
      return
    }
    animate(x, 0, { type: 'spring', stiffness: 68, damping: 5, velocity: clamp(x.getVelocity(), -650, 650) })
    animate(y, 0, { type: 'spring', stiffness: 170, damping: 13, velocity: clamp(y.getVelocity(), -400, 400) })
  }

  return {
    reduced, x, y,
    controls: {
      'aria-pressed': flipped,
      onPointerDown: start, onPointerMove: move, onPointerUp: release,
      onPointerCancel: release, onLostPointerCapture: release,
      onClick: (event: React.MouseEvent) => {
        if (!event.detail || !dragged.current) setFlipped(value => !value)
      },
    },
  }
}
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
  const { x, y, controls } = useLanyard()
  return <motion.button type="button" aria-label={`Flip ticket, ${details}`}
    {...controls} style={{ x, y, touchAction: 'none' }}>
    {controls['aria-pressed'] ? code : details}
  </motion.button>
}
