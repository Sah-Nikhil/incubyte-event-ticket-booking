import { reactRouter } from '@react-router/dev/vite'
import tailwind from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [tailwind(), reactRouter()],
  server: { proxy: { '/api': process.env.API_URL || 'http://localhost:4000' } },
  preview: { proxy: { '/api': process.env.API_URL || 'http://localhost:4000' } },
})
