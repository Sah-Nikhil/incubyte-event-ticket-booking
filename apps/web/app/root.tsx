import type { ReactNode } from 'react'
import { Links, Meta, Outlet, Scripts, ScrollRestoration } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MotionConfig } from 'motion/react'
import '@fontsource-variable/dm-sans'
import '@fontsource-variable/space-grotesk'
import './style.css'

const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })

export function Layout({children}: {children: ReactNode}) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width,initial-scale=1" />
        <title>Turnstile | Live events in India</title>
        <Meta />
        <Links />
      </head>
      <body>
        <QueryClientProvider client={client}>
          <MotionConfig reducedMotion="user">{children}</MotionConfig>
        </QueryClientProvider>
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  )
}

export function HydrateFallback() {
  return <p role="status" className="p-10">Opening Turnstile…</p>
}

export default function Root() {
  return <Outlet />
}
