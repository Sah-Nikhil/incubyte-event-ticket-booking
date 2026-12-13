import { useEffect, useState } from 'react'

export function money(paise: number) {
  return paise ? '₹' + (paise / 100).toLocaleString('en-IN', {minimumFractionDigits: paise % 100 ? 2 : 0}) : 'Free'
}

export function date(time: string | number) {
  return new Date(time).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric',
    hour: 'numeric', minute: '2-digit', hour12: true,
  }) + ' IST'
}

export function useClock() {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])
  return now
}

export const closes = (start: string, minutes: 30 | 60) => Date.parse(start) - minutes * 60000
