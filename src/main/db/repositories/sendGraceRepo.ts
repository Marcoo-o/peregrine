import type { ComposeInput } from '@waxy/core/types'
import type { SqlDb } from '../sqlDb'

/** The messages waiting out the time in which sending can be taken back, so that they survive the end of the application (see migration 022). */

export async function addGraceSend(db: SqlDb, input: ComposeInput): Promise<number> {
  const result = await db.run('INSERT INTO send_grace (payload, created_at) VALUES (?, ?)', JSON.stringify(input), Date.now())
  return Number(result.lastInsertRowid)
}

export async function removeGraceSend(db: SqlDb, id: number): Promise<void> {
  await db.run('DELETE FROM send_grace WHERE id = ?', id)
}

/** What is still here: the messages whose countdown did not end in a send or in the queue, because the application ended first. Oldest first. */
export async function listGraceSends(db: SqlDb): Promise<Array<{ id: number; input: ComposeInput }>> {
  const rows = (await db.all('SELECT id, payload FROM send_grace ORDER BY id')) as Array<{ id: number; payload: string }>
  const found: Array<{ id: number; input: ComposeInput }> = []
  for (const row of rows) {
    try {
      found.push({ id: row.id, input: JSON.parse(row.payload) as ComposeInput })
    } catch {
      // A row that cannot be read is dropped by the caller with the others; it cannot be sent.
      found.push({ id: row.id, input: null as unknown as ComposeInput })
    }
  }
  return found
}
