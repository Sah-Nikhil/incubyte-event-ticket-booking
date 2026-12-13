import {defineConfig, devices} from '@playwright/test'
import {existsSync} from 'node:fs'
import {randomBytes} from 'node:crypto'

if (existsSync('apps/api/.env')) process.loadEnvFile('apps/api/.env')
const database = process.env.E2E_DATABASE_URL
if (!database || !/^\/\w+_e2e$/.test(new URL(database).pathname) ||
  [process.env.DATABASE_URL, process.env.TEST_DATABASE_URL].includes(database)) {
  throw new Error('Use an isolated E2E_DATABASE_URL ending in _e2e')
}
const baseURL = 'http://127.0.0.1:4173'
export default defineConfig({
  testDir: 'e2e',
  timeout: 45000,
  workers: 1,
  reporter: [['list'], ['html',{open:'never'}]],
  use: {baseURL, trace:'retain-on-failure', screenshot:'only-on-failure'},
  projects: [
    {name:'desktop', use:{...devices['Desktop Chrome'],viewport:{width:1440,height:900}}},
    {name:'mobile', use:{...devices['Pixel 5']}}
  ],
  webServer: [
    {
      command: 'bun run migrate && bun run seed && bun run start',
      cwd: 'apps/api',
      env: {DATABASE_URL: database, WEB_ORIGIN:baseURL, PORT:'4101',
        ADMIN_EMAIL:'organizer@example.test',ADMIN_PASSWORD:'Demo-only-473!',
        RESEND_API_KEY:'',EMAIL_FROM:'',JWT_SECRET:randomBytes(32).toString('hex'),
        NODE_ENV:'test', REQUIRE_EMAIL_VERIFICATION:'false'},
      port:4101,
    },
    {
      command:'bunx vite preview --host 127.0.0.1 --port 4173 --strictPort --outDir build/client',
      cwd:'apps/web',
      env:{API_URL:'http://127.0.0.1:4101'},
      url:baseURL
    }
  ]
})
