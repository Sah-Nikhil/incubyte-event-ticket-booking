import { database, migrate } from './db.ts'

const db = database()
try {
  await migrate(db)
} finally {
  await db.end()
}
