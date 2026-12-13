import type { Event } from '@turnstile/contracts'
import { categories } from '@turnstile/contracts'
import { useState } from 'react'

const inks = [
  ['#c1aaff','#35169e'], ['#ff9e70','#781737'], ['#ffafdb','#72209d'],
  ['#daff7d','#064f35'], ['#a4ddff','#2239bd'], ['#ffe87c','#d64f22'],
  ['#fe947d','#55299a'], ['#8ce3be','#005966'], ['#ffcbea','#ad155f'],
]

export function Poster({ event }: { event: Event }) {
  const [broken, setBroken] = useState(false)
  const kind = categories.indexOf(event.category)
  const seed = Array.from(event.code).reduce((sum, c) => sum + c.charCodeAt(0), 0)
  const [bg, fg] = inks[kind] || inks[0]
  return <div className="poster" style={{background: bg}}>
    {event.imageUrl && !broken ? <img alt="" src={event.imageUrl} loading="lazy" onError={() => setBroken(true)} /> :
      <svg aria-hidden="true" viewBox="0 0 360 180" preserveAspectRatio="xMidYMid slice">
        <g transform={`translate(200, 90) rotate(${seed % 180})`}>
          {Array.from({length: 28}, (_, i) => (
            <rect key={i} x={-88 + i * 2} y={-96 + i * 2} width={230 - i * 4} height={140 - i * 3}
              rx={seed % 3 === 1 ? 80 : 5} transform={`rotate(${i * (5 + seed % 9)})`}
              stroke={fg} strokeWidth={3.5} fill={bg} />
          ))}
        </g>
        <path d="M53 66l6 19 19 6-19 6-6 19-6-19-19-6 19-6Z" fill={fg} />
      </svg>}
    <span>{event.category}</span>
  </div>
}
