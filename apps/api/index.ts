// Vercel's Express entry point. Vercel only treats this file as the entry when it imports
// express; otherwise it falls back to src/app.ts, which Node cannot run on its own.
// The API itself comes from the bundle that `bun run build` writes to dist/, because Node
// cannot resolve the source's .ts import specifiers or the .ts-only contracts package.
import express from 'express'
import api from './dist/runtime.js'

const app = express()
app.use(api)

export default app
