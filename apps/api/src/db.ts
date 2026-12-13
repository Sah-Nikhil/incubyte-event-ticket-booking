import { readFile } from 'node:fs/promises'
import { Pool, type PoolClient } from 'pg'

export function database() {
  if (!process.env.DATABASE_URL) throw new Error('Set DATABASE_URL')
  const connection = new URL(process.env.DATABASE_URL)
  const ca = process.env.DATABASE_CA
  // pg's URI SSL flags would replace the explicit certificate configuration.
  if (ca) {
    for (const option of ['sslmode', 'sslrootcert', 'sslcert', 'sslkey']) {
      connection.searchParams.delete(option)
    }
  }
  return new Pool({
    connectionString: connection.toString(),
    ...(ca ? {ssl: {ca, rejectUnauthorized: true}} : {}),
    max: 5,
  })
}

export async function transaction<T>(db: Pool, run: (client: PoolClient) => Promise<T>) {
  const client = await db.connect()
  try {
    await client.query('BEGIN')
    const result = await run(client)
    await client.query('COMMIT')
    return result
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}

export async function migrate(db: Pool) {
  await transaction(db, async client => {
    await client.query('SELECT pg_advisory_xact_lock(957831)')
    await client.query('CREATE TABLE IF NOT EXISTS migrations (filename text PRIMARY KEY)')
    for (const filename of migrations) {
      const applied = await client.query('SELECT 1 FROM migrations WHERE filename = $1', [filename])
      if (applied.rowCount) continue
      const path = new URL('../migrations/' + filename, import.meta.url)
      await client.query(await readFile(path, 'utf8'))
      await client.query('INSERT INTO migrations VALUES ($1)', [filename])
    }
  })
}

const migrations: string[] = ['001_accounts.sql', '002_revocations.sql', '003_verification.sql', '004_events.sql', '005_event_columns.sql', '006_deletion.sql', '007_bookings.sql', '008_limits.sql']
