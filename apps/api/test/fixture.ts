import { randomUUID } from 'node:crypto'
import { Pool } from 'pg'
import { migrate } from '../src/db.ts'
import { createApp } from '../src/app.ts'

export async function fixture() {
  const connectionString = process.env.TEST_DATABASE_URL
  if (!connectionString || !/^\/\w+_test$/.test(new URL(connectionString).pathname)) {
    throw new Error('Set TEST_DATABASE_URL to a separate PostgreSQL database ending in _test')
  }
  for (const url of [process.env.DATABASE_URL, process.env.PRODUCTION_DATABASE_URL]) {
    if (url && new URL(url).pathname === new URL(connectionString).pathname) {
      throw new Error('Refusing to test against the application database')
    }
  }
  const schema = 'test_' + randomUUID().replaceAll('-', '')
  const connect = () => new Pool({ connectionString, options: '-c search_path=' + schema })
  let db = connect()
  await db.query('CREATE SCHEMA ' + schema)
  await migrate(db)
  let clock = new Date('2030-01-01T00:00:00Z')
  const inbox = new Map<string, string>()
  const options = {
    db,
    requireVerification: false,
    secret: randomUUID(),
    origin: 'http://localhost:5173',
    now: () => clock,
    async sendVerification(email: string, link: string) { inbox.set(email, link) },
  }
  return {
    app: createApp(options),
    peer() {
      const peer = connect()
      return { app: createApp({ ...options, db: peer }), close: () => peer.end() }
    },
    get db() { return db },
    inbox,
    options,
    setTime(iso: string) { clock = new Date(iso) },
    async restart() {
      await db.end()
      db = connect()
      options.db = db
      return createApp(options)
    },
    close: () => db.end(),
  }
}
