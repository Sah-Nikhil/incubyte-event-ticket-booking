import { database } from './db.ts'
import { provision, seedEvents } from './provision.ts'

const db = database()
try {
  await provision(db, process.env.ADMIN_EMAIL ?? '', process.env.ADMIN_PASSWORD ?? '')
  await seedEvents(db, new Date())
} finally {
  await db.end()
}
