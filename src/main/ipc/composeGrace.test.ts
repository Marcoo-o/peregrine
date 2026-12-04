import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// What the module takes from Electron: the handlers it registers, the quit event and the windows to tell.
const { quitHandlers, quit } = vi.hoisted(() => ({ quitHandlers: [] as Array<(event: { preventDefault: () => void }) => void>, quit: vi.fn() }))
vi.mock('electron', () => ({
  app: { on: (name: string, handler: (event: { preventDefault: () => void }) => void) => name === 'before-quit' && quitHandlers.push(handler), quit },
  BrowserWindow: { getAllWindows: () => [] }
}))
vi.mock('../credentials/secureStore', () => ({ encryptSecret: (plain: string) => Buffer.from(plain), decryptSecret: (b: Buffer) => b.toString() }))

import { IpcChannels } from '@shared/ipcContracts'
import type { ComposeInput } from '@waxy/core/types'
import { closeDb, openDb } from '../db/db'
import type { BetterSqliteDb } from '../db/sqlDb'
import { insertAccount } from '../db/repositories/accountsRepo'
import { upsertFolder } from '../db/repositories/foldersRepo'
import { listGraceSends } from '../db/repositories/sendGraceRepo'
import { registerComposeIpc } from './compose'

type Handler = (event: unknown, arg: never) => unknown

let db: BetterSqliteDb
let handlers: Map<string, Handler>
let queued: Array<{ kind: string; payload: { input: ComposeInput } }>
let accountId: string

let smtp: unknown = undefined
let imap: unknown = undefined

function register(): void {
  handlers = new Map()
  queued = []
  const manager = {
    setSendHandler: () => undefined,
    // By default no connection: the message cannot be sent, so it must be kept.
    getSmtpClient: () => smtp,
    getImapConnection: () => imap,
    enqueueOffline: async (_account: string, kind: string, payload: { input: ComposeInput }) => void queued.push({ kind, payload })
  }
  registerComposeIpc({ handle: (channel: string, handler: Handler) => handlers.set(channel, handler) } as never, db, manager as never)
}

const input = (): ComposeInput => ({
  accountId,
  to: [{ name: '', address: 'to@example.org' }],
  cc: [],
  bcc: [],
  subject: 'Hello',
  textBody: 'Text',
  htmlBody: '<p>Text</p>',
  attachments: []
})

beforeEach(async () => {
  db = openDb(':memory:', null)
  accountId = await insertAccount(db, {
    displayName: 'A',
    emailAddress: 'a@example.org',
    imapHost: 'i',
    imapPort: 993,
    imapSecure: 'tls',
    imapUsername: 'a',
    imapPassword: 'p',
    smtpHost: 's',
    smtpPort: 465,
    smtpSecure: 'tls',
    smtpUsername: 'a',
    smtpPassword: 'p'
  } as never)
  smtp = undefined
  imap = undefined
  quitHandlers.length = 0
  quit.mockReset()
  register()
})
afterEach(() => closeDb())

describe('a message that is waiting out the time in which sending can be taken back', () => {
  it('is written down before the countdown starts, so that the end of the application in between does not lose it', async () => {
    const result = (await handlers.get(IpcChannels.composeSend)!({}, input() as never)) as { pendingId?: string }
    expect(result.pendingId).toBeTruthy()
    expect(await listGraceSends(db)).toHaveLength(1)
    // The countdown is state of the module, which outlives a test.
    await handlers.get(IpcChannels.composeCancelSend)!({}, { pendingId: result.pendingId } as never)
  })

  it('is taken out again when sending is taken back', async () => {
    const { pendingId } = (await handlers.get(IpcChannels.composeSend)!({}, input() as never)) as { pendingId: string }
    expect(await handlers.get(IpcChannels.composeCancelSend)!({}, { pendingId } as never)).toEqual({ cancelled: true })
    expect(await listGraceSends(db)).toHaveLength(0)
  })

  it('is put in the queue of what is sent later when the application is quit with no connection, and not lost', async () => {
    await handlers.get(IpcChannels.composeSend)!({}, input() as never)
    const event = { preventDefault: vi.fn() }
    quitHandlers.at(-1)!(event)
    // The quit is held back until the message is away.
    expect(event.preventDefault).toHaveBeenCalled()
    await vi.waitFor(() => expect(quit).toHaveBeenCalled())
    expect(queued.filter((entry) => entry.kind === 'send')).toHaveLength(1)
    expect(queued[0].payload.input.subject).toBe('Hello')
    expect(await listGraceSends(db)).toHaveLength(0)
  })

  it('is put in the queue at the next start where the application ended without sending it', async () => {
    const { pendingId } = (await handlers.get(IpcChannels.composeSend)!({}, input() as never)) as { pendingId: string }
    // The application ended here: a new start, with the row still in the database.
    const cancelOfFirstStart = handlers.get(IpcChannels.composeCancelSend)!
    register()
    await vi.waitFor(() => expect(queued).toHaveLength(1))
    expect(queued[0].kind).toBe('send')
    expect(queued[0].payload.input.sendNow).toBe(true)
    await vi.waitFor(async () => expect(await listGraceSends(db)).toHaveLength(0))
    // The countdown of the first start is state of the module, which outlives a test.
    await cancelOfFirstStart({}, { pendingId } as never)
  })
})

describe('a message that went out', () => {
  it('is not sent again from the queue because filing the copy failed (the mailbox is closing while the application quits)', async () => {
    await upsertFolder(db, { accountId, imapPath: 'Sent', displayName: 'Sent', specialUse: 'sent', parentId: null, uidValidity: 1, uidNext: 1 })
    const delivered: string[] = []
    smtp = {
      sendMail: async (message: { subject: string }) => (delivered.push(message.subject), { messageId: '<id@example.org>', rawSource: Buffer.from('raw') })
    }
    imap = {
      appendMessage: async () => {
        throw new Error('the connection is closed')
      },
      deleteMessages: async () => undefined
    }
    await handlers.get(IpcChannels.composeSend)!({}, input() as never)
    const event = { preventDefault: vi.fn() }
    quitHandlers.at(-1)!(event)
    await vi.waitFor(() => expect(quit).toHaveBeenCalled())
    expect(delivered).toEqual(['Hello'])
    // Out once, and not queued to go out a second time.
    expect(queued).toHaveLength(0)
    expect(await listGraceSends(db)).toHaveLength(0)
  })
})
