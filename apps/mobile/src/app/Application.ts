import type { SqlDb } from '@peregrine/core/sqlDb'
import { AccountSetup } from './AccountSetup'
import { describeError } from '../errors'
import { ComposeController } from './ComposeController'
import { ProtectionDefaults } from '../pgp/protectionDefaults'
import { ContactsController } from './ContactsController'
import { FilterRulesController } from './FilterRulesController'
import { applyAutoBackup } from '../autoBackup'
import { BackupController } from './BackupController'
import { TasksController } from './TasksController'
import { FolderController } from './FolderController'
import { LockController } from './LockController'
import { SenderController } from './SenderController'
import { barConfig, loadBar } from '../actionBar'
import { loadSort } from '../listSort'
import { language, loadLanguageChoice } from '../i18n'
import { appearance, fontScale, loadAppearance, loadFontScale, loadLook, look } from '../appearance'
import { loadSafety } from '../safety'
import { loadListSettings } from '../settings'
import { loadConversations } from '../threads'
import { Identities } from './Identities'
import { KeysController } from './KeysController'
import { MessageController } from './MessageController'
import { Navigator } from './Navigator'
import { discardFailedActions, refreshQueueStatus } from './queueStatus'
import { accountsNeedingConnection, connectAndRun, Reconnector, type ReconnectTimers } from './Reconnector'
import { SelectionController } from './SelectionController'
import { createServices, type Platform, type Services } from './services'
import { SettingsController } from './SettingsController'
import { TagController } from './TagController'
import type { AppStore } from './store'
import { photos } from '../ui/photos'

/**
 * The application without its screens: the services it is made of and the controllers that change
 * what is shown. The screens get the controllers and call them, and know nothing else about it.
 */
export class Application {
  readonly navigator: Navigator
  readonly messages: MessageController
  readonly compose: ComposeController
  readonly accounts: AccountSetup
  readonly folders: FolderController
  readonly contacts: ContactsController
  readonly filters: FilterRulesController
  readonly tasks: TasksController
  readonly backup: BackupController
  readonly lock: LockController
  readonly senders: SenderController
  readonly settings: SettingsController
  readonly selection: SelectionController
  readonly tags: TagController
  readonly keys: KeysController
  /** What a new message starts with, which the screen for keys sets and the screen for writing asks. */
  readonly protection: ProtectionDefaults
  readonly identities: Identities

  constructor(
    readonly services: Services,
    readonly store: AppStore,
    private readonly reconnector: Reconnector
  ) {
    this.navigator = new Navigator(services, store)
    this.messages = new MessageController(services, store, this.navigator)
    this.protection = new ProtectionDefaults(services.db)
    this.identities = new Identities(services.db)
    this.lock = new LockController(services, store)
    this.compose = new ComposeController(services, store, this.navigator, this.protection, this.identities)
    this.accounts = new AccountSetup(services, store, this.navigator, this.identities)
    this.settings = new SettingsController(services, store, this.navigator, this.lock)
    this.selection = new SelectionController(services, store, this.navigator)
    this.tags = new TagController(services, store)
    this.keys = new KeysController(services, store, this.protection)
    this.folders = new FolderController(services, store, this.navigator)
    this.contacts = new ContactsController(services, store)
    this.filters = new FilterRulesController(services, store)
    this.tasks = new TasksController(services, store, this.messages)
    this.backup = new BackupController(services, store, () => this.reloadSettings())
    this.senders = new SenderController(services, store, this.navigator, this.identities)
  }

  /** Reads again what is held in memory of what the database has: the tags, the identities, how it looks and how lists are shown. After a backup was put back. */
  async reloadSettings(): Promise<void> {
    await this.tags.load()
    await this.protection.load()
    await this.identities.load()
    this.store.setSort(await loadSort(this.services.db))
    this.store.setSafety(await loadSafety(this.services.db))
    this.store.setConversations(await loadConversations(this.services.db))
    appearance.set(await loadAppearance(this.services.db))
    fontScale.set(await loadFontScale(this.services.db))
    look.set(await loadLook(this.services.db))
    barConfig.set(await loadBar(this.services.db))
    language.apply(await loadLanguageChoice(this.services.db))
  }

  /**
   * Starts the application: removes what was left behind, makes the platform's schedule for looking for new
   * mail what the settings say, shows the first screen, and opens the message a notification was tapped for
   * when it is that which started the application.
   */
  async start(): Promise<void> {
    // The pictures of the people messages are from come from the address book, when it may be read and the user wants them.
    photos.attach(async (addresses) => {
      const { db, deviceContacts } = this.services
      if (!(await loadListSettings(db)).deviceContacts || !(await deviceContacts.permitted())) return {}
      return deviceContacts.photos(addresses)
    })
    // Before anything is shown: a locked application does not flash its mail while it starts.
    await this.lock.start()
    await this.services.sweepCopies()
    await this.settings.applySchedule()
    await this.settings.applyPush()
    await this.reloadSettings()
    // The next scheduled backup is armed again, which the platform may have lost (a reinstall); a failure of the scheduler must not keep the application from starting.
    await applyAutoBackup(this.services.db, this.services.backupFolder).catch(() => undefined)
    await this.navigator.start()
    await this.openLaunchTarget()
    await this.openIncoming()
    // What was held back when the application was closed is due when it is opened again, and the timer for the next one is set.
    await this.services.mail.armDue()
  }

  /**
   * Starts the message that another application asked for, a link to an address or something shared with this one. Asked at
   * the start and whenever the application comes to the front, where such a request arrives when it is running already.
   */
  async openIncoming(): Promise<void> {
    try {
      // Not over a message that is being written: what was typed so far is on the screen and nowhere else. The request waits for the next time.
      if (this.store.screen.name === 'compose') return
      const incoming = await this.services.files.consumeIncoming()
      if (incoming) await this.compose.startFromIncoming(incoming)
    } catch (error) {
      this.services.log.error(`what another application shared could not be opened: ${describeError(error)}`)
    }
  }

  /**
   * Opens the message a notification was tapped for, which the platform keeps until it is asked. Called at
   * the start and whenever the application comes to the front, where a tap on a notification arrives when
   * it is running already.
   */
  async openLaunchTarget(): Promise<void> {
    try {
      const target = await this.services.notifications.consumeLaunchTarget()
      if (!target) return
      await this.messages.openTarget(target)
      // The button "Reply" of a notification: the message is open now, and its text is there to be quoted when the server gave it.
      const screen = this.store.screen
      if (target.reply && screen.name === 'message') this.compose.startReply(screen)
    } catch (error) {
      this.services.log.error(`the message of a notification could not be opened: ${describeError(error)}`)
    }
  }

  /**
   * The application came to the front: what waits for a connection is tried at once, and not after the pause that a
   * failed try would have been followed by.
   */
  async comeToFront(): Promise<void> {
    await this.lock.cameBack()
    await this.openLaunchTarget()
    await this.openIncoming()
    await this.reconnector.wake()
  }

  /** Gives up on the actions that failed too often, and with them the files they carried. */
  async discardFailedActions(): Promise<void> {
    await discardFailedActions(this.services, this.store)
    await this.services.sweepCopies()
  }

  /** Lets go of what is open: the timers of the queue and of connecting again, and every connection. */
  stop(): void {
    this.reconnector.stop()
    this.services.queue.stop()
    this.services.connections.dropAll()
  }
}

/** Builds the application on a database that is open, and wires what the services report into the store. */
export function createApplication(
  db: SqlDb,
  platform: Platform,
  store: AppStore,
  /** What waits between two tries to connect again: the platform's timers, unless a test holds them. */
  timers?: ReconnectTimers
): Application {
  const reconnector = new Reconnector({
    needing: () => accountsNeedingConnection(db, services.connections),
    connect: (account) => connectAndRun(services.connections, services.mail)(account),
    log: platform.log,
    timers
  })
  const services: Services = createServices(db, platform, {
    connectionsChanged: (connectedIds) => {
      store.setConnected(connectedIds)
      reconnector.schedule()
    },
    queueChanged: async () => {
      await refreshQueueStatus(services, store)
      reconnector.schedule()
    }
  })
  return new Application(services, store, reconnector)
}
