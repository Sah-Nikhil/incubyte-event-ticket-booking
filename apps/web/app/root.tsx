import { Links, Meta, Outlet, Scripts, ScrollRestoration } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MotionConfig } from 'motion/react'
import '@fontsource-variable/dm-sans/latin.css'
import '@fontsource-variable/space-grotesk/latin.css'
import './style.css'

const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })

export default function Root() {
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
          <MotionConfig reducedMotion="user"><Outlet /></MotionConfig>
        </QueryClientProvider>
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  )
}
