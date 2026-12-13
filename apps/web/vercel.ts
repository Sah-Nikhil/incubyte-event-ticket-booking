// The backend deployment URL belongs to the web deployment, never to the browser bundle.
const api = new URL(process.env.API_URL ?? '')
if (api.protocol !== 'https:' || api.pathname !== '/' || api.username || api.password) {
  throw new Error('Set API_URL to the HTTPS origin of the Turnstile API deployment')
}

export const config = {
  buildCommand: 'bun run build',
  outputDirectory: 'build/client',
  rewrites: [
    { source: '/api/:path*', destination: api.origin + '/api/:path*' },
    { source: '/(.*)', destination: '/index.html' },
  ],
}
