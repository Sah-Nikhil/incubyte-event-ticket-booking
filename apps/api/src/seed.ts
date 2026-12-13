import { database } from './db.ts'
import { provision } from './provision.ts'

const db = database()
try {
  await provision(db, process.env.ADMIN_EMAIL ?? '', process.env.ADMIN_PASSWORD ?? '')
} finally {
  await db.end()
}
