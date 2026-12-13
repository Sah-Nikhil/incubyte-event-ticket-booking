// Vercel's Express entry point. It loads the API bundle that `bun run build` writes to dist/,
// because Node cannot run the source's .ts import specifiers or the .ts-only contracts package.
export { default } from './dist/runtime.js'
