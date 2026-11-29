import type { ImapSession } from '@waxy/core/imapSession'
import { listAccounts, type Account } from '../accounts'
import { BodyIndexer } from '../bodyIndex'
import { explainError } from '../errors'
import { listFolders, syncFolders, type Folder } from '../folders'
import { listMessages, unreadCounts } from '../messages'
import { searchMessages } from '../search'
import { MAX_SAVED, removeSavedSearch, renameSavedSearch, saveSearch, savedSearchFor } from '../savedSearches'
import { loadListSettings } from '../settings'
import { loadSidebar, type SidebarData } from '../sidebar'
import { loadOlder, syncFolder } from '../sync'
import { hasOlder, resetText } from '../folderChanges'
import {
  hasOlderInRole,
  listUnified,
  loadOlderRole,
  refreshRole,
  unifiedCount,
  UNIFIED_LIMIT,
  UNIFIED_STEP,
  type RefreshResult,
  type UnifiedRole
} from '../unified'
import { refreshQueueStatus } from './queueStatus'
import type { Services } from './services'
import type { AppStore } from './store'
import { t, msg } from '../i18n'

const NO_CONNECTION_NOTICE = msg('Keine Verbindung. Gezeigt wird, was schon geladen ist.')

/**
 * Which screen is shown when: the list of accounts, the unified inbox, the folders of an account and
 * the messages of a folder. What a screen shows is read from the database first and brought up to date
 * from the servers after, so that a server that is down costs a line that says so and not the screen.
 */
export class Navigator {
  /** Fetches the texts of the messages the lists show, after the lists, so that the previews fill in while they are read. */
  private readonly indexer: BodyIndexer

  constructor(
    private readonly services: Services,
    private readonly store: AppStore
  ) {
    this.indexer = new BodyIndexer(services.db, services.log)
  }

  /** The first screen: the unified inbox when there are accounts to unify, the one account when there is one. */
  async start(): Promise<void> {
    const accounts = await listAccounts(this.services.db)
    if (accounts.length >= 2) await this.showUnified({ refresh: true })
    else if (accounts.length === 1) await this.openAccount(accounts[0])
    else await this.showAccounts()
  }

  /** What the sidebar shows, read from the database each time it is opened. */
  sidebar(): Promise<SidebarData> {
    return loadSidebar(this.services.db)
  }

  /** The list of accounts, or the form when there is none. */
  async showAccounts(error?: string): Promise<void> {
    this.store.setStatusAccount(null)
    const accounts = await listAccounts(this.services.db)
    this.store.showScreen(accounts.length === 0 ? { name: 'login', error } : { name: 'accounts', accounts, error })
  }

  showLogin(): void {
    this.store.showScreen({ name: 'login' })
  }

  /** Leaves the form for the list of accounts, when there is one to go back to, and says whether it did. */
  async leaveLogin(): Promise<boolean> {
    const accounts = await listAccounts(this.services.db)
    if (accounts.length === 0) return false
    await this.showAccounts()
    return true
  }

  /**
   * Connects an account and shows its folders. When it cannot be reached and has folders from before,
   * those are shown with the reason, and what is decided there waits for a connection.
   */
  async openAccount(account: Account): Promise<void> {
    this.store.showScreen({ name: 'loading' })
    this.store.setStatusAccount(account.id)
    try {
      await this.showFolders(account, await this.services.connections.ensure(account))
    } catch (error) {
      await this.showFoldersOffline(account, explainError(error))
    }
  }

  /** With a connection that works: replays what waited for one, takes the folders from the server. */
  async showFolders(account: Account, imap: ImapSession): Promise<void> {
    const { db, mail } = this.services
    this.store.setStatusAccount(account.id)
    await mail.flush(account.id)
    await syncFolders(db, account.id, await imap.listMailboxes())
    await this.showFoldersScreen(account)
    this.refreshStatus()
  }

  /**
   * A folder of an account, opened from the sidebar: the account is connected when it is not, what waited in its
   * queue is replayed, and the folder is fetched. When there is no connection the folder is shown as it was
   * stored, with the reason.
   */
  async openFolder(account: Account, folder: Folder): Promise<void> {
    this.store.setStatusAccount(account.id)
    try {
      await this.services.connections.ensure(account)
      await this.services.mail.flush(account.id)
    } catch (error) {
      await this.showStoredMessages(account, folder, { busy: false, error: explainError(error) })
      this.refreshStatus()
      return
    }
    await this.showMessages(account, folder, { sync: true })
    this.refreshStatus()
  }

  /** The folders as they were last fetched, for going back to them without asking the server. */
  async showStoredFolders(account: Account): Promise<void> {
    await this.showFoldersScreen(account)
  }

  /** The folders that are stored, with how much of each is not read, and what is to be said when the server could not be reached. */
  private async showFoldersScreen(account: Account, offline?: string): Promise<void> {
    const { db } = this.services
    const folders = await listFolders(db, account.id)
    this.store.showScreen({ name: 'folders', account, folders, unread: await unreadCounts(db, account.id), offline })
  }

  private async showFoldersOffline(account: Account, reason: string): Promise<void> {
    const folders = await listFolders(this.services.db, account.id)
    if (folders.length === 0) {
      await this.showAccounts(`${account.displayName}: ${reason}`)
      return
    }
    await this.showFoldersScreen(account, reason)
    this.refreshStatus()
  }

  /** The role of the list of all accounts that was shown last, which is the one shown again when none is asked for. */
  private unifiedRole: UnifiedRole = 'inbox'

  /** How many messages the list of all accounts shows: it grows by a step each time the user asks for older ones. */
  private unifiedLimit = UNIFIED_LIMIT

  /**
   * The newest messages of the folders of a role, of every account, in one list: the inboxes unless it is told
   * another role, and the one shown last when it is told none. It is shown at once from what is stored and, when
   * asked, brought up to date after, account by account.
   */
  async showUnified(options: { refresh: boolean; role?: UnifiedRole; search?: boolean }): Promise<void> {
    this.searchOpen = options.search === true
    const { db, connections, mail } = this.services
    if (options.role !== undefined && options.role !== this.unifiedRole) this.unifiedLimit = UNIFIED_LIMIT
    this.unifiedRole = options.role ?? this.unifiedRole
    const role = this.unifiedRole
    this.store.setStatusAccount(null)
    await this.showUnifiedList(options.refresh, [], 'navigating')
    if (!options.refresh) return

    const context = { db, connections, mail, indexer: this.indexer, onIndexed: () => this.showIndexedUnified(role) }
    const results = await refreshRole(
      { ...context, onReset: (folder, reset) => this.services.log.warn(resetText(folder, reset)) },
      await listAccounts(db),
      role
    )
    await this.showUnifiedList(false, results.filter((result) => result.error !== undefined), 'updating')
    this.refreshStatus()
  }

  /**
   * Going to the list always shows it. The update after a fetch only goes onto the list: not over a
   * screen the user has moved on to while the accounts were being fetched.
   */
  private async showUnifiedList(busy: boolean, problems: RefreshResult[], reason: 'navigating' | 'updating'): Promise<void> {
    const { db } = this.services
    const role = this.unifiedRole
    const messages = await listUnified(db, this.unifiedLimit, role)
    // Everything is read before the screen is looked at, so that nothing is waited for between looking and showing.
    const { showPreview } = await loadListSettings(db)
    const more = (await unifiedCount(db, role)) > messages.length || (await hasOlderInRole(db, role))
    if (reason === 'updating' && this.store.screen.name !== 'unified') return
    const searching = this.searchOpen
    this.searchOpen = false
    this.store.showScreen({ name: 'unified', role, messages, showPreview, busy, problems, more, ...(searching ? { searching } : {}) })
  }

  /** Whether the next list of all accounts is shown with its search open; it is for the one list that was asked for. */
  private searchOpen = false

  /** Whether older messages are being fetched, so that scrolling to the end twice does not ask twice. */
  private loadingOlder = false

  /**
   * Shows older messages in the list of all accounts: more of those the phone has when it has more than the list shows, and else a page
   * of older ones fetched for the folder of the role of each account. The list grows by a step either way.
   */
  async showMoreUnified(): Promise<void> {
    const { db, connections } = this.services
    const role = this.unifiedRole
    if (this.loadingOlder) return
    if ((await unifiedCount(db, role)) > this.unifiedLimit) {
      this.unifiedLimit += UNIFIED_STEP
      await this.showUnifiedList(false, [], 'navigating')
      return
    }
    this.loadingOlder = true
    try {
      const shown = this.store.screen
      if (shown.name === 'unified') this.store.showScreen({ ...shown, loadingMore: true })
      const results = await loadOlderRole(
        { db, connections, onReset: (folder, reset) => this.services.log.warn(resetText(folder, reset)) },
        await listAccounts(db),
        role
      )
      this.unifiedLimit += UNIFIED_STEP
      await this.showUnifiedList(false, results.filter((result) => result.error !== undefined), 'updating')
    } finally {
      this.loadingOlder = false
    }
  }

  /** How many searches there have been, so that the newest is the one that is shown whichever finishes last. */
  private searches = 0

  /**
   * The messages that a search finds, from the database. `opening` is the search screen being entered, and
   * `typing` is the result for what has been typed since, which is shown only if it is the newest search and
   * the user is still on the screen for it.
   */
  async showSearch(query: string, reason: 'opening' | 'typing' = 'opening'): Promise<void> {
    const mine = ++this.searches
    const { messages, unsupported } = await searchMessages(this.services.db, query)
    const { showPreview } = await loadListSettings(this.services.db)
    if (mine !== this.searches) return
    if (reason === 'typing' && this.store.screen.name !== 'search') return
    this.store.showScreen({ name: 'search', query, messages, showPreview, unsupported, saved: await savedSearchFor(this.services.db, query) })
  }

  /** Keeps what is searched for, to be run again from the sidebar, and says so on the search. */
  async saveCurrentSearch(): Promise<void> {
    const shown = this.store.screen
    if (shown.name !== 'search') return
    const { saved, reason } = await saveSearch(this.services.db, shown.query)
    const notice = saved ? t('Die Suche steht jetzt in der Seitenleiste.') : reason === 'full' ? t('Es lassen sich höchstens {MAX_SAVED} Suchen behalten.', { MAX_SAVED }) : t('Es gibt nichts zu behalten.')
    if (this.store.screen === shown) this.store.showScreen({ ...shown, saved: saved ?? undefined, notice })
  }

  /** Gives the saved search that is shown another name, which is what the sidebar says. */
  async renameCurrentSearch(name: string): Promise<void> {
    const shown = this.store.screen
    if (shown.name !== 'search' || !shown.saved) return
    const renamed = await renameSavedSearch(this.services.db, shown.saved.id, name)
    if (renamed && this.store.screen === shown) this.store.showScreen({ ...shown, saved: renamed, notice: t('Die Suche heißt jetzt „{name}“.', { name: renamed.name }) })
  }

  /** Takes the saved search that is shown away. */
  async removeCurrentSearch(): Promise<void> {
    const shown = this.store.screen
    if (shown.name !== 'search' || !shown.saved) return
    await removeSavedSearch(this.services.db, shown.saved.id)
    if (this.store.screen === shown) this.store.showScreen({ ...shown, saved: undefined, notice: t('Die Suche ist aus der Seitenleiste entfernt.') })
  }

  /** The messages of a folder from the database, and a sync with the server when asked to and there is one. */
  async showMessages(account: Account, folder: Folder, options: { sync: boolean }): Promise<void> {
    const imap = this.services.connections.get(account.id)
    if (!options.sync) return this.showStoredMessages(account, folder, { busy: false })
    if (!imap) return this.showStoredMessages(account, folder, { busy: false, error: t(NO_CONNECTION_NOTICE) })

    await this.showStoredMessages(account, folder, { busy: true })
    try {
      await syncFolder(imap, this.services.db, folder, (reset) => this.services.log.warn(resetText(folder, reset)))
      await this.showStoredMessages(account, folder, { busy: false })
      void this.indexer.run(imap, folder).then((stored) => (stored > 0 ? this.showIndexedMessages(account, folder) : undefined))
    } catch (error) {
      await this.showStoredMessages(account, folder, { busy: false, error: explainError(error) })
    }
  }

  /** The list of a folder again, with the previews that have come in, when it is still the one on the screen. */
  private async showIndexedMessages(account: Account, folder: Folder): Promise<void> {
    const shown = this.store.screen
    if (shown.name !== 'messages' || shown.folder.id !== folder.id) return
    await this.showStoredMessages(account, folder, { busy: shown.busy, error: shown.error })
  }

  /** The list of all accounts again, with the previews that have come in, when it is still the one on the screen. */
  private async showIndexedUnified(role: UnifiedRole): Promise<void> {
    const shown = this.store.screen
    if (shown.name !== 'unified' || shown.role !== role) return
    await this.showUnifiedList(shown.busy, shown.problems, 'updating')
  }

  private async showStoredMessages(
    account: Account,
    folder: Folder,
    status: { busy: boolean; error?: string; loadingOlder?: boolean }
  ): Promise<void> {
    const { db } = this.services
    const folders = await listFolders(db, account.id)
    const folderNames = Object.fromEntries(folders.map((f) => [f.id, f.displayName]))
    const messages = await listMessages(db, folder.id)
    const { showPreview } = await loadListSettings(db)
    const older = await hasOlder(db, folder.id)
    this.store.showScreen({ name: 'messages', account, folder, messages, showPreview, folders, folderNames, hasOlder: older, ...status })
  }

  /**
   * Loads a page of older messages of the open folder and shows the list again with them. Asked for by scrolling to the end of the list or by its
   * button: only one load at a time, and none without a connection, which is said.
   */
  async loadOlderMessages(account: Account, folder: Folder): Promise<void> {
    if (this.loadingOlder) return
    const imap = this.services.connections.get(account.id)
    if (!imap) {
      await this.showStoredMessages(account, folder, { busy: false, error: t(NO_CONNECTION_NOTICE) })
      return
    }
    this.loadingOlder = true
    try {
      await this.showStoredMessages(account, folder, { busy: false, loadingOlder: true })
      await loadOlder(imap, this.services.db, folder, (reset) => this.services.log.warn(resetText(folder, reset)))
      await this.showStoredMessages(account, folder, { busy: false })
    } catch (error) {
      await this.showStoredMessages(account, folder, { busy: false, error: explainError(error) })
    } finally {
      this.loadingOlder = false
    }
  }

  /** Reads what waits in the queue into the store, without making anybody wait for it. */
  refreshStatus(): void {
    void refreshQueueStatus(this.services, this.store)
  }
}
