import type { User } from '@turnstile/contracts'

export class PriceChanged extends Error {
  constructor(readonly pricePaise: number) {
    super('The ticket price changed. Review the new total before confirming again.')
  }
}

export async function request<T>(path: string, body?: unknown, method = 'POST'): Promise<T> {
  const response = body === undefined ? await fetch('/api' + path) : await fetch('/api' + path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (response.status === 204) return undefined as T
  const data = await response.json().catch(() => null)
  if (!response.ok) {
    if (response.status === 401 && path === '/auth/me') return null as T
    if (response.status === 401 && !path.startsWith('/auth/')) location.replace('/login')
    if (response.status === 409 && data?.code === 'PRICE_CHANGED' && Number.isInteger(data.pricePaise)) {
      throw new PriceChanged(data.pricePaise)
    }
    throw new Error(data?.message || 'Cannot reach the service. Please try again.')
  }
  return data
}

export function session() {
  return request<User | null>('/auth/me')
}
