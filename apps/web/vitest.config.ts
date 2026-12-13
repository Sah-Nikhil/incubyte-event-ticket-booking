import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    coverage: { include: ['app/**'], exclude: ['app/**/*.test.tsx'], reporter: ['text-summary', 'json-summary'] },
  },
})
