import { describe, expect, it } from 'vitest'
import type { FetchedMessage, MailboxEntry } from '@waxy/core/imapSession'
import { addAccount } from './accounts'
import { syncFolders } from './folders'
import { neighboursOf, saveMessages, snoozeMessages } from './messages'
import { migratedDatabase } from './testing/testDb'

const entry = (path: string): MailboxEntry => ({ path, name: path, parentPath: null, flags: [], specialUse: null })
const header = (uid: number): FetchedMessage => ({
  uid,
  flags: [],
  size: 100,
  hasAttachment: false,
  envelope: { subject: `Message ${uid}`, date: new Date(2026, 9, 1, 12, 0), from: [{ address: 'anna@sender.test' }] }
})

async function folderWith(uids: number[]) {
  const { db } = await migratedDatabase()
  const account = await addAccount(
    db,
    {
      displayName: 'Work',
      emailAddress: 'work@example.org',
      imapHost: 'imap.example.org',
      imapPort: 993,
      imapSecure: 'tls',
      imapUsername: 'work',
      smtpHost: null,
      smtpPort: null,
      smtpSecure: null,
      smtpUsername: null,
      password: 'secret',
      smtpPassword: null
    },
    { now: 1 }
  )
  const [folder] = await syncFolders(db, account.id, [entry('INBOX')])
  await saveMessages(db, folder, uids.map(header))
  return { db, folder }
}

describe('where an open message is among those of its folder', () => {
  it('counts from the newest, and names the newer and the older beside it', async () => {
    const { db, folder } = await folderWith([1, 2, 3, 4, 5])
    const middle = await neighboursOf(db, folder.id, 3)
    expect(middle.position).toBe(3)
    expect(middle.total).toBe(5)
    expect(middle.newer?.uid).toBe(4)
    expect(middle.older?.uid).toBe(2)
  })

  it('has no newer one for the newest and no older one for the oldest', async () => {
    const { db, folder } = await folderWith([1, 2, 3])
    const newest = await neighboursOf(db, folder.id, 3)
    expect(newest).toMatchObject({ position: 1, total: 3, newer: undefined })
    expect(newest.older?.uid).toBe(2)
    const oldest = await neighboursOf(db, folder.id, 1)
    expect(oldest).toMatchObject({ position: 3, total: 3, older: undefined })
    expect(oldest.newer?.uid).toBe(2)
  })

  it('does not count a message that is put aside, which is not in the folder until its moment', async () => {
    const { db, folder } = await folderWith([1, 2, 3, 4])
    await snoozeMessages(db, [{ folderId: folder.id, uid: 3 }], Date.now() + 3_600_000)
    const result = await neighboursOf(db, folder.id, 2)
    expect(result.total).toBe(3)
    expect(result.newer?.uid).toBe(4)
  })
})
