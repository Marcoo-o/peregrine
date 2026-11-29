import type { PgpStatus } from '@waxy/core/types'
import { saveContact } from '../contactBook'
import { printDocumentOf } from '../printing'
import { decodeUtf8 } from '@waxy/imap/utf8'
import { safeFilename } from '@waxy/core/safeFilename'
import { parseAddress } from '@waxy/smtp/headers'
import { loadSafety } from '../safety'
import { refusalForOpening } from '@waxy/core/attachmentSafety'
import { SNIFF_BYTES } from '@waxy/core/fileType'
import type { Account } from '../accounts'
import { getAccount, listAccounts } from '../accounts'
import { attachmentContent, listAttachments, type AttachmentInfo } from '../attachments'
import { refusalText } from '../attachmentText'
import { storeBody } from '../bodyIndex'
import { describeError, explainError } from '../errors'
import { FLAGGED, SEEN } from '../flags'
import type { TaskLink } from '../tasks'
import { getFolder, getFolderBySpecialUse, listFolders, type Folder } from '../folders'
import type { MailActions } from '../mailActions'
import { getMessage, neighboursOf, snoozeMessages, type StoredMessage } from '../messages'
import { readMessage } from '../messageText'
import { readProtected } from '../pgp/readProtected'
import { assessMessage, isOwnAddress, knownDomainsOf } from '../reading/assessment'
import type { SearchHit } from '../search'
import { FIRST_CONTACT_COUNT, isFirstContact, messagesFrom } from '../senderHistory'
import type { UnifiedMessage } from '../unified'
import type { MessageTarget } from '../background/notifications'
import type { Navigator } from './Navigator'
import type { MessageOrigin, MessageState, MoveState, SourceState, ThreadState } from './screens'
import type { Services } from './services'
import type { AppStore } from './store'
import { t } from '../i18n'

/** What can be done to an open message. */
type OnOpenMessage = MessageState | MoveState

/**
 * Working on one message: opening it, marking it, moving or deleting it, and saving or opening what is
 * attached to it. Every change to mail goes through the actions of the queue, so it shows at once and
 * reaches the server when there is a connection.
 */
export class MessageController {
  constructor(
    private readonly services: Services,
    private readonly store: AppStore,
    private readonly navigator: Navigator
  ) {}

  /** Opens a message of the unified list, which knows its account and folder by id. */
  async openFromUnified(message: UnifiedMessage): Promise<void> {
    const { db } = this.services
    const account = await getAccount(db, message.accountId)
    const folder = await getFolder(db, message.folderId)
    if (account && folder) await this.open(account, folder, message, 'unified')
  }

  /** Opens a message that a search found, and remembers the search, which leaving the message goes back to. */
  async openFromSearch(message: SearchHit, query: string): Promise<void> {
    const { db } = this.services
    const account = await getAccount(db, message.accountId)
    const folder = await getFolder(db, message.folderId)
    if (account && folder) await this.open(account, folder, message, 'search', query)
  }

  /** Opens the message a notification was tapped for, if the application still has it. */
  async openTarget(target: MessageTarget): Promise<void> {
    const { db } = this.services
    const account = await getAccount(db, target.accountId)
    const folder = await getFolder(db, target.folderId)
    if (!account || !folder) return
    const summary = await getMessage(db, folder.id, target.uid)
    if (summary) await this.open(account, folder, summary, 'folder')
  }

  /**
   * Opens a message: marks it read, which is made here at once and told to the server through the
   * queue, and fetches its text, which needs the server and says why when it cannot have it.
   */
  async open(
    account: Account,
    folder: Folder,
    summary: StoredMessage,
    origin: MessageOrigin,
    searchQuery?: string
  ): Promise<void> {
    // The place among the messages of the folder is for going to the one before or after, which only a message that was opened from the folder has.
    const neighbours = origin === 'folder' ? await neighboursOf(this.services.db, folder.id, summary.uid).catch(() => undefined) : undefined
    const opened = { account, folder, summary, origin, searchQuery, neighbours }
    this.store.showScreen({ name: 'message', ...opened })
    if (!summary.flags.includes(SEEN)) this.markRead(folder, summary)
    try {
      const imap = await this.services.connections.ensure(account)
      const full = await imap.fetchFullMessage(folder.imapPath, summary.uid)
      if (!full) throw new Error(t('Die Nachricht gibt es auf dem Server nicht mehr'))
      const outer = readMessage(full.source)
      // A message that is signed or encrypted is read for that, and an encrypted one is shown with its content opened.
      const reading = await readProtected(this.services.db, account, full.source, outer)
      const source = reading.source
      const message = reading.text !== undefined ? { ...outer, text: reading.text, html: null } : source === full.source ? outer : readMessage(source)
      // The text is in hand: keeping it costs nothing, and the list shows the first of it from now on. What was encrypted is
      // not kept: it would be written down in the clear where nobody asked for it, and searched.
      if (!reading.status.startsWith('encrypted')) {
        void storeBody(this.services.db, folder.id, summary.uid, message.text).catch((error) =>
          this.services.log.error(describeError(error))
        )
      }
      const accounts = await listAccounts(this.services.db)
      const knownDomains = knownDomainsOf(accounts)
      // What the user wrote themselves, a draft or a copy in the sent folder, is not a first message from anybody.
      const sender = parseAddress(message.from).address
      const firstContact = !isOwnAddress(accounts, sender) && isFirstContact(await messagesFrom(this.services.db, sender, FIRST_CONTACT_COUNT))
      this.store.showScreen({
        name: 'message',
        ...opened,
        message,
        assessment: assessMessage(message, knownDomains, firstContact),
        knownDomains,
        protection: reading.status,
        source,
        raw: full.source,
        attachments: this.attachmentsShown(this.attachmentsOf(source), reading.status)
      })
    } catch (error) {
      this.store.showScreen({ name: 'message', ...opened, error: explainError(error) })
    }
  }

  private markRead(folder: Folder, summary: StoredMessage): void {
    this.services.mail.setFlags(folder, [summary.uid], [SEEN], []).catch((error) => this.services.log.error(describeError(error)))
  }

  /**
   * What of the attachments the reader is shown. The signature of a signed message is part of what the message says of itself,
   * and the two parts of the envelope of an encrypted message that could not be opened are all it has: neither is a file the
   * reader asked for.
   */
  private attachmentsShown(attachments: AttachmentInfo[], status: PgpStatus): AttachmentInfo[] {
    if (status === 'none') return attachments
    if (status === 'encrypted-failed') return []
    return attachments.filter((info) => info.contentType !== 'application/pgp-signature')
  }

  /** The attachments of a message. One that cannot be read for them is shown without, and not refused. */
  private attachmentsOf(source: Uint8Array): AttachmentInfo[] {
    try {
      return listAttachments(source)
    } catch (error) {
      this.services.log.error(`reading the attachments failed: ${describeError(error)}`)
      return []
    }
  }

  /** Back to the list the message was opened from, which shows what was done to it. */
  async leave(from: OnOpenMessage): Promise<void> {
    if (from.origin === 'unified') await this.navigator.showUnified({ refresh: false })
    else if (from.origin === 'search') await this.navigator.showSearch(from.searchQuery ?? '')
    else await this.navigator.showMessages(from.account, from.folder, { sync: false })
  }

  async markUnread(state: MessageState): Promise<void> {
    await this.leaveAfter(state, (mail) => mail.setFlags(state.folder, [state.summary.uid], [], [SEEN]))
  }

  async delete(state: MessageState): Promise<void> {
    await this.leaveAfter(state, (mail) => mail.remove(state.folder, [state.summary.uid]))
  }

  /** Stars the message or takes the star off, and stays on it. */
  async toggleFlagged(state: MessageState): Promise<void> {
    const { mail, db } = this.services
    const flagged = state.summary.flags.includes(FLAGGED)
    await mail.setFlags(state.folder, [state.summary.uid], flagged ? [] : [FLAGGED], flagged ? [FLAGGED] : [])
    const fresh = await getMessage(db, state.folder.id, state.summary.uid)
    if (fresh) this.store.showScreen({ ...state, summary: fresh })
  }

  /** Sets a tag on the open message, or takes it off, and stays on it. */
  async setTag(state: MessageState, keyword: string, on: boolean): Promise<void> {
    const { mail, db } = this.services
    await mail.setFlags(state.folder, [state.summary.uid], on ? [keyword] : [], on ? [] : [keyword])
    const fresh = await getMessage(db, state.folder.id, state.summary.uid)
    if (fresh) this.store.showScreen({ ...state, summary: fresh })
  }

  /** Puts the open message aside until a moment, and goes back to the list it was opened from, which does not have it now. */
  async snooze(state: MessageState, until: number): Promise<void> {
    await snoozeMessages(this.services.db, [{ folderId: state.folder.id, uid: state.summary.uid }], until)
    await this.leave(state)
  }

  /** Brings the open message back now, and stays on it. */
  async unsnooze(state: MessageState): Promise<void> {
    const { db } = this.services
    await snoozeMessages(db, [{ folderId: state.folder.id, uid: state.summary.uid }], null)
    const fresh = await getMessage(db, state.folder.id, state.summary.uid)
    if (fresh) this.store.showScreen({ ...state, summary: fresh })
  }

  /** Puts the message into the archive of its account, or says that there is none. */
  async archive(state: MessageState): Promise<void> {
    await this.moveToRole(state, '\\Archive', t('Für dieses Konto ist kein Archivordner vorhanden'))
  }

  /** Puts the message into the spam folder of its account, or says that there is none. */
  async markAsJunk(state: MessageState): Promise<void> {
    await this.moveToRole(state, '\\Junk', t('Für dieses Konto ist kein Spam-Ordner vorhanden'))
  }

  private async moveToRole(state: MessageState, role: string, missing: string): Promise<void> {
    const target = await getFolderBySpecialUse(this.services.db, state.account.id, role)
    if (!target) {
      this.showNotice(state, missing)
      return
    }
    await this.move(this.asMove(state), target)
  }

  /** What a move needs of a message that is open, without the choice of a folder having been shown. */
  private asMove(state: MessageState): MoveState {
    const { account, folder, summary, origin, searchQuery } = state
    return { name: 'move', account, folder, summary, origin, searchQuery, targets: [], returnTo: state }
  }

  /** Shows the folders the message can go to. */
  async startMove(state: MessageState): Promise<void> {
    const folders = await listFolders(this.services.db, state.account.id)
    const targets = folders.filter((folder) => folder.id !== state.folder.id)
    const { account, folder, summary, origin, searchQuery } = state
    this.store.showScreen({ name: 'move', account, folder, summary, origin, searchQuery, targets, returnTo: state })
  }

  async move(state: MoveState, target: Folder): Promise<void> {
    await this.leaveAfter(state, (mail) => mail.move(state.folder, [state.summary.uid], target))
  }

  /** Back from the choice of a folder to the message, as it was. */
  cancelMove(state: MoveState): void {
    this.store.showScreen(state.returnTo)
  }

  /** Runs an action on the open message, and then shows the list again, where its effect is to be seen. */
  private async leaveAfter(state: OnOpenMessage, action: (mail: MailActions) => Promise<void>): Promise<void> {
    try {
      await action(this.services.mail)
    } catch (error) {
      this.services.log.error(describeError(error))
    }
    await this.leave(state)
  }

  /** Shows the messages of a conversation, from the list that it is a row of, which is shown again when it is left. */
  showThread(thread: Omit<ThreadState, 'name'>): void {
    this.store.showScreen({ name: 'thread', ...thread })
  }

  closeThread(state: ThreadState): void {
    this.store.showScreen(state.returnTo)
  }

  /** Opens one message of a conversation, as it is opened from the list the conversation was in. */
  async openFromThread(state: ThreadState, item: ThreadState['items'][number]): Promise<void> {
    const { db } = this.services
    const account = await getAccount(db, item.accountId)
    const folder = await getFolder(db, item.folderId)
    if (account && folder) await this.open(account, folder, item.message, state.origin)
  }

  /** Keeps the sender of the open message as a contact, and says so on the message. */
  async addSenderToContacts(state: MessageState): Promise<void> {
    if (!state.message) return
    const { name, address } = parseAddress(state.message.from)
    const result = await saveContact(this.services.db, { name: name ?? '', address })
    this.showNotice(state, 'problem' in result ? result.problem : t('{n} ist bei den Kontakten.', { n: result.saved.name || result.saved.address }))
  }

  /**
   * Asks the list the open message came from to take the address off, with the one request that "one click" is, and says on the message what came of
   * it. The address was read from the message and checked (`parseUnsubscribe`), and `unsubscriber` checks it once more.
   */
  async unsubscribeOneClick(state: MessageState, target: { url: string; host: string }): Promise<void> {
    try {
      await this.services.unsubscriber.post(target.url)
      this.showNotice(state, t('Abgemeldet: {host} hat die Anfrage angenommen. Bis keine Nachrichten mehr kommen, kann es ein paar Tage dauern.', { host: target.host }))
    } catch (error) {
      this.showNotice(state, t('Abmelden bei {host} ging nicht: {n}', { host: target.host, n: explainError(error) }))
    }
  }

  /** Puts the open message on the list for today, as a task that opens it, and says so on the message. */
  async addToTasks(state: MessageState, add: (link: TaskLink, subject: string) => Promise<string>): Promise<void> {
    const messageId = state.summary.messageId ?? null
    const said = await add({ accountId: state.account.id, folderId: state.folder.id, uid: state.summary.uid, messageId }, state.summary.subject)
    this.showNotice(state, said)
  }

  /** Hands the message, as it is read, to the print service, which prints it or saves it as a PDF as the user chooses there. */
  async print(state: MessageState): Promise<void> {
    if (!state.message) return
    try {
      const { jobName, html } = printDocumentOf(state.message)
      await this.services.printer.print(jobName, html)
    } catch (error) {
      this.showNotice(state, t('Drucken ging nicht: {n}', { n: explainError(error) }))
    }
  }

  /** The most of a source that is shown: a message with a large attachment is not a text to read, and would hold the screen. */
  static readonly SOURCE_LIMIT = 200_000

  /** Shows the message as the server has it, which is how a header or a part that the other screens leave out is looked at. */
  showSource(state: MessageState): void {
    if (!state.raw) return
    const bytes = state.raw.subarray(0, MessageController.SOURCE_LIMIT)
    this.store.showScreen({ name: 'source', message: state, text: decodeUtf8(bytes), truncated: state.raw.length > bytes.length })
  }

  closeSource(state: SourceState): void {
    this.store.showScreen(state.message)
  }

  /** Saves the message as a file, `.eml`, where the user chooses: what mail programs open and what a bug report or a lawyer asks for. */
  async saveSource(state: MessageState): Promise<void> {
    if (!state.raw) return
    const name = `${safeFilename(state.message?.subject || state.summary.subject, 'nachricht').replace(/\.eml$/i, '')}.eml`
    try {
      const saved = await this.services.files.save(name, 'message/rfc822', state.raw)
      this.showNotice(state, saved ? t('Gespeichert: {name}', { name }) : undefined)
    } catch (error) {
      this.showNotice(state, t('Speichern ging nicht: {n}', { n: explainError(error) }))
    }
  }

  /** Saves an attachment where the user chooses. Keeping a file is their decision, so there is no check. */
  async saveAttachment(state: MessageState, info: AttachmentInfo): Promise<void> {
    const content = this.contentOf(state, info)
    if (!content) return
    try {
      const saved = await this.services.files.save(info.filename, info.contentType, content)
      this.showNotice(state, saved ? t('Gespeichert: {filename}', { filename: info.filename }) : undefined)
    } catch (error) {
      this.showNotice(state, t('Speichern ging nicht: {n}', { n: explainError(error) }))
    }
  }

  /** Hands an attachment to another application, unless it would start a program or is not what its name says. */
  async openAttachment(state: MessageState, info: AttachmentInfo): Promise<void> {
    const content = this.contentOf(state, info)
    if (!content) return
    const refused = (await loadSafety(this.services.db)).warnRiskyAttachments ? refusalForOpening(info.filename, content.subarray(0, SNIFF_BYTES)) : null
    if (refused) {
      this.showNotice(state, refusalText(refused))
      return
    }
    try {
      await this.services.files.open(info.filename, info.contentType, content)
      this.showNotice(state, undefined)
    } catch (error) {
      this.showNotice(state, t('Öffnen ging nicht: {n}', { n: explainError(error) }))
    }
  }

  private contentOf(state: MessageState, info: AttachmentInfo): Uint8Array | undefined {
    return state.source ? attachmentContent(state.source, info.id) : undefined
  }

  /** Says something about the last thing done, unless the user has moved on to another screen meanwhile. */
  private showNotice(state: MessageState, notice: string | undefined): void {
    if (this.store.screen !== state) return
    this.store.showScreen({ ...state, notice })
  }
}
