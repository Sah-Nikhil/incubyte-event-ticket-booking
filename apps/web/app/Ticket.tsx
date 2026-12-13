import { useEffect, useId, useRef, useState, type PointerEvent } from 'react'
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react'

const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(n, max))

function useLanyard() {
  const reduced = useReducedMotion()
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const grip = useRef<{ id: number, left: number, top: number, scale: number } | null>(null)
  const dragged = useRef(false)
  const [flipped, setFlipped] = useState(false)

  useEffect(() => {
    if (reduced !== false) return
    // Give the pass a gentle initial swing without moving it before hydration.
    const swing = animate(x, 0, { type: 'spring', velocity: 420, stiffness: 68, damping: 5 })
    return () => swing.stop()
  }, [reduced, x])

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
    x.set(clamp(dx, -166, 166))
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


const ink = '#191720'
const lime = '#dbff71'
const lilac = '#c8b9ff'
const edge = 'M25 1H395Q419 1 419 25V452a20 20 0 0 0 0 40V575Q419 599 395 599H25Q1 599 1 575V492a20 20 0 0 0 0-40V25Q1 1 25 1Z'

function trim(value: string, limit: number) {
  return value.length > limit ? value.slice(0, limit - 1) + '…' : value
}

function Face({ name, venue, code, tickets, date, back = false }: Required<Omit<TicketProps, 'startsAt'>> & { date?: string, back?: boolean }) {
  const id = useId()
  const title = trim(name, 22)
  const paper = back ? ink : lime
  const print = back ? lime : ink
  return <svg viewBox="0 0 420 600" fill={print} style={{
    position: 'absolute', inset: 0, width: '100%', height: '100%', backfaceVisibility: 'hidden',
    transform: back ? 'rotateY(180deg) translateZ(1px)' : 'translateZ(1px)',
    fontFamily: '"Space Grotesk Variable", sans-serif', fontWeight: 700,
  }}>
    <defs>
      <linearGradient id={id} x2=".95" y2=".42">
        <stop stopColor="white" stopOpacity=".22" />
        <stop offset=".34" stopColor="white" stopOpacity="0" />
        <stop offset=".78" stopColor="white" stopOpacity=".09" />
        <stop offset="1" stopColor={ink} stopOpacity=".11" />
      </linearGradient>
    </defs>
    <path d={edge} fill={back ? '#55525e' : '#94a84e'} transform="translate(0 3)" />
    <path d={edge} fill={paper} stroke={back ? '#55525e' : '#edffb1'} strokeWidth="2" />
    <rect x="167" y="19" width="86" height="16" rx="8" fill="#0c0b10" stroke="#ffffff88" strokeWidth="2" />
    <g transform="translate(25 56) scale(1.04)">
      {[0,90,180,270].map(angle => <path key={angle} transform={`rotate(${angle} 20 20)`} d="M2 5H24L31 12H9Z" />)}
    </g>
    <text x="73" y="91" fontSize="42" letterSpacing="-2.4">Turnstile</text>
    <g transform="translate(352 77)" fill="none" stroke={print} strokeWidth="4" strokeLinecap="round">
      {[0,1,2,3].map(i => <path key={i} d={`M${i*9} ${-7-i*4}q${5+i*2} ${7+i*4} 0 ${14+i*8}`} />)}
    </g>
    {back ? <g>
      <path d="M25 125H395" stroke={lilac} />
      <text x="25" y="182" fill={lilac} fontSize="19" letterSpacing="3">EVENT CODE</text>
      <text x="23" y="246" fontSize={Math.min(64, 470 / code.length)}>{code}</text>
      <text x="25" y="310" fontSize="26" textLength={name.length > 18 ? 365 : undefined} lengthAdjust="spacingAndGlyphs" fill="white">{trim(name, 23)}</text>
      <text x="25" y="356" fontSize="23" textLength={venue.length > 21 ? 365 : undefined} lengthAdjust="spacingAndGlyphs" fill="white">{trim(venue, 28)}</text>
      <text x="25" y="405" fontSize="22">{date ?? 'GENERAL ADMISSION'}</text>
    </g> : <g>
      <rect x="24" y="116" width="372" height="218" rx="12" />
      <g transform="translate(210 225) rotate(-19) scale(.94)" fill="none" stroke={lilac} strokeWidth="3.2">
        {Array.from({ length: 42 }, (_, i) => {
          const a = i * Math.PI / 21
          return <ellipse key={i} rx="53" ry="32" transform={`translate(${109*Math.cos(a)} ${45*Math.sin(a)}) rotate(${i*180/42+48})`} />
        })}
      </g>
      {['translate(75 162)', 'translate(346 282) scale(.75)'].map(transform =>
        <path key={transform} transform={transform} fill={lime} d="M0-31Q2-3 29 0Q2 3 0 31Q-2 3-29 0Q-2-3 0-31" />)}
      <text x="23" y="398" fontSize={Math.min(68, 600 / title.length)} textLength={title.length > 9 ? 368 : undefined} lengthAdjust="spacingAndGlyphs" letterSpacing="-1.6">{title}</text>
      <text x="26" y="438" fontSize="21" letterSpacing={date ? 0 : 3}>
        {date ?? 'GENERAL ADMISSION'}
      </text>
    </g>}
    <path d="M28 472H392" stroke={print} strokeWidth="2" strokeDasharray="8 7" />
    <g transform="translate(27 496)">
      {Array.from({ length: 53 }, (_, i) => <rect key={i} x={i*4.65} width={[3,1,2,4,1,3,1][i%7]} height="48" />)}
      <text y="81" fontSize="19" letterSpacing="2">{trim(code, 15)}</text>
    </g>
    <text textAnchor="middle" x="342" y="515" fontSize="18" letterSpacing="2">ADMIT</text>
    <text textAnchor="middle" x="342" y="577" fontSize={Math.min(62, 128 / String(tickets).length)} letterSpacing="-.04em">{String(tickets).padStart(2, '0')}</text>
    <path d={edge} fill={`url(#${id})`} />
  </svg>
}

export default function Ticket({
  name = 'All Access', venue = 'Turnstile', startsAt, code = 'TS-001', tickets = 1,
}: TicketProps) {
  const date = startsAt && new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short',
  }).format(new Date(startsAt)) + ' IST'
  const quantity = tickets === 1 ? '1 ticket' : `${tickets} tickets`
  const details = [name, venue, date, quantity, code].filter(Boolean).join(', ')
  const { x, y, controls, reduced } = useLanyard()
  const id = useId()
  // Keep the strap pinned while the ticket swings through an arc.
  const roll = useTransform(x, value => reduced ? 0 : -7 - value / 13)
  const horizontal = useTransform(x, value => `${value / 4.2}%`)
  const vertical = useTransform(() => `${(y.get() - x.get() ** 2 / 1450) / 6}%`)
  const band = useTransform(() => {
    const angle = roll.get() * Math.PI / 180
    const anchor = 210 - x.get() - Math.sin(angle) * 615
    const bend = 210 - x.get() / 3 - Math.min(0, y.get()) * 0.6
    return `M210 -52 C210 -132 ${bend} -205 ${anchor} -335 L${anchor} -1100`
  })
  const twist = useTransform(x, value => reduced ? 0 : value / 10)
  const face = { name, venue, tickets, date, code }

  return <div style={{ containerType: 'size', width: '100%', height: '100%', overflow: 'hidden' }}>
    <div style={{ position: 'absolute', width: 'min(46cqh, 59cqw)', aspectRatio: '420 / 600',
      left: '50%', top: '56%', transform: 'translate(-50%, -50%)' }}>
      <motion.button type="button" aria-label={`Flip ticket, ${details}`} {...controls}
        className="cursor-grab active:cursor-grabbing"
        style={{ width: '100%', height: '100%', position: 'relative', userSelect: 'none',
          touchAction: 'none', padding: 0, border: 0, background: 'transparent', borderRadius: '6%',
          x: horizontal, y: vertical, rotate: roll, filter: 'drop-shadow(6px 14px 13px #24184838)' }}>
        <svg aria-hidden="true" viewBox="0 0 420 600" style={{
          position: 'absolute', inset: 0, overflow: 'visible', pointerEvents: 'none', width: '100%',
        }}>
          <defs>
            <linearGradient id={id + 'chrome'}>
              {['#75717d','#f8faff','#b0afbb','#55525c','#fff','#818092','#e7e8ed'].map((color, i) =>
                <stop key={i} offset={i / 6} stopColor={color} />)}
            </linearGradient>
            <motion.path id={id} d={band} />
          </defs>
          <use href={`#${id}`} stroke={ink} strokeWidth="64" fill="none" />
          <use href={`#${id}`} stroke="#595664" strokeWidth="57" strokeDasharray="1 3" fill="none" />
          <use href={`#${id}`} stroke="#24222b" strokeWidth="49" fill="none" />
          <text fill={lime} fontWeight="700" fontSize="25" letterSpacing="1" dy="9">
            <textPath href={`#${id}`} startOffset="30">{'✦ TURNSTILE '.repeat(7)}</textPath>
          </text>
          <g stroke={`url(#${id}chrome)`}>
            <rect x="177" y="-78" width="66" height="51" rx="11" fill="none" strokeWidth="10" />
            <path d="M210 -27V14" strokeWidth="26" />
          </g>
          <rect x="179" y="-89" width="62" height="40" rx="5" fill={ink} />
          <path d="M182 -86L238 -53M182 -53L238 -86" stroke="#54515e" strokeWidth="2" strokeDasharray="4 2" />
        </svg>
        <motion.span aria-hidden="true" style={{ display: 'block', position: 'absolute', inset: 0,
          perspective: 1100, rotateY: twist, transformStyle: 'preserve-3d' }}>
          <motion.span initial={false} animate={{ rotateY: controls['aria-pressed'] ? 180 : 0 }}
            transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 120, damping: 17 }}
            style={{ display: 'block', position: 'absolute', inset: 0, transformStyle: 'preserve-3d' }}>
            <Face {...face} />
            <Face {...face} back />
          </motion.span>
        </motion.span>
        <svg aria-hidden="true" viewBox="0 0 420 600" style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
          <rect x="191" y="-24" width="38" height="54" rx="7" fill={`url(#${id}chrome)`} stroke="#65616a" strokeWidth="2" />
          <circle cx="210" cy="-5" r="6" fill="#d0cdd8" stroke="#73727b" strokeWidth="2" />
        </svg>
      </motion.button>
    </div>
  </div>
}
