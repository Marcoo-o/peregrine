import type { FilterRule, PgpStatus } from '@waxy/core/types'
import type { Account } from '../accounts'
import type { AttachmentInfo } from '../attachments'
import type { PushState } from '../background/devices'
import type { Draft } from '../draft'
import type { ListSettings, NotificationSettings, SendSettings } from '../settings'
import type { Folder } from '../folders'
import type { AutoBackupSettings } from '../autoBackup'
import type { DayTask } from '../tasks'
import type { BookContact } from '../contactBook'
import type { Identity } from '../identities'
import type { SavedSearch } from '../savedSearches'
import type { LockSettings } from '../lock'
import type { ContactKey, OwnKey } from '../pgp/keyStore'
import type { KeyState, ScannedKey } from '../pgp/pgpService'
import type { MessageAssessment } from '../reading/assessment'
import type { Neighbours, StoredMessage } from '../messages'
import type { ReadableMessage } from '../messageText'
import type { SearchHit, SearchResult } from '../search'
import type { RefreshResult, UnifiedMessage, UnifiedRole } from '../unified'

/**
 * What the application can be showing. One of these is the whole of what a screen needs, so that a
 * screen is a function of it and has no state of its own that matters to anybody else.
 */

/** Where a message was opened from, and so where leaving it goes back to. */
export type MessageOrigin = 'folder' | 'unified' | 'search'

export interface LoadingState {
  name: 'loading'
}

export interface AccountsState {
  name: 'accounts'
  accounts: Account[]
  error?: string
}

export interface LoginState {
  name: 'login'
  error?: string
}

export interface UnifiedState {
  name: 'unified'
  /** Which folders of the accounts the list holds: the inboxes, the sent folders, and so on. */
  role: UnifiedRole
  messages: UnifiedMessage[]
  /** Whether the lines of text under the subjects are shown. */
  showPreview: boolean
  busy: boolean
  /** The accounts that could not be brought up to date, each with its reason. */
  problems: RefreshResult[]
  /** There are older messages than the list shows, on the phone or on the servers. */
  more: boolean
  /** Older messages are being loaded. */
  loadingMore?: boolean
  /** The list is opened with its search open, which is where the search of the other pages goes. */
  searching?: boolean
}

export interface SearchState {
  name: 'search'
  /** What was typed. */
  query: string
  messages: SearchHit[]
  showPreview: boolean
  /** The parts of the search that the phone cannot do, which it was made without. */
  unsupported: SearchResult['unsupported']
  /** The saved search this is, when it was kept. */
  saved?: SavedSearch
  /** What was said about keeping it, in a line. */
  notice?: string
}

export interface FoldersState {
  name: 'folders'
  account: Account
  folders: Folder[]
  /** How many messages of each folder are not read, by the id of the folder. A folder with none is left out. */
  unread: Record<string, number>
  /** Why the account could not be reached, when what is shown is only what was fetched before. */
  offline?: string
}

export interface MessagesState {
  name: 'messages'
  account: Account
  folder: Folder
  messages: StoredMessage[]
  showPreview: boolean
  /** The account's folders, for the tabs that lead from one to another. */
  folders: Folder[]
  /** The names of the account's folders by id, for saying where a message is on its way to. */
  folderNames: Record<string, string>
  busy: boolean
  /** The server has older messages in this folder than the phone has loaded. */
  hasOlder: boolean
  /** Older messages are being loaded. */
  loadingOlder?: boolean
  error?: string
}

/** What identifies the message that is open, whichever screen it is open on. */
interface OpenMessage {
  account: Account
  folder: Folder
  summary: StoredMessage
  origin: MessageOrigin
  /** The search the message was found by, which leaving it goes back to. */
  searchQuery?: string
  /** Where it is among the messages of its folder and the ones beside it, for a message that was opened from the folder. */
  neighbours?: Neighbours
}

export interface MessageState extends OpenMessage {
  name: 'message'
  message?: ReadableMessage
  /** The source of the message and the attachments found in it, for saving and opening them. */
  source?: Uint8Array
  /** The message as the server has it, which is what is shown as its source and saved as a file; it is `source` unless that was opened from an encrypted one. */
  raw?: Uint8Array
  attachments?: AttachmentInfo[]
  /** What is known of the message from its headers: what the server made of it and who it says it is from. */
  assessment?: MessageAssessment
  /** The domains of the user's addresses, which a sender or a link is measured against for looking like one. */
  knownDomains?: string[]
  /** What the message says of its signature and its encryption; the message above is then the content that was opened. */
  protection?: PgpStatus
  /** What was said about the last thing done with an attachment. */
  notice?: string
  error?: string
}

export interface MoveState extends OpenMessage {
  name: 'move'
  /** The folders the message can be moved to. */
  targets: Folder[]
  /** The message screen this one was opened from, which going back shows again as it was. */
  returnTo: MessageState
}

/** The pages the settings are in: what belongs together, one page each. No page is the overview of them. */
export type SettingsPage = 'appearance' | 'lists' | 'addresses' | 'security' | 'notifications'

export interface SettingsState {
  name: 'settings'
  /** The page that is open, or null for the overview. */
  page: SettingsPage | null
  settings: NotificationSettings
  /** What is set about the lists of messages. */
  list: ListSettings
  /** What is set about sending. */
  sending: SendSettings
  /** What is set about locking the application, and whether the device has a screen lock to do it with. */
  lock: LockSettings
  lockAvailable: boolean
  /** Whether the system lets the application read the address book, whatever is switched on here. */
  contactsPermitted: boolean
  accounts: Account[]
  /** Whether the system lets the application show notifications at all, whatever is switched on here. */
  permitted: boolean
  /** How the phone is told of new mail at once: by the system's push service, or by connections of its own that are switched on. */
  push: PushState
  /** What was said about the last thing done, or nothing. */
  notice?: string
}

/** What the automatic keeping of a draft has done last, which the compose screen says in a line. */
export type AutosaveStatus =
  | { status: 'saving' }
  | { status: 'waiting' }
  | { status: 'saved'; at: number }
  | { status: 'failed'; error: string }

export interface ComposeState {
  name: 'compose'
  /** Which writing of a message this is, so that what finishes later is put on it and not on another that began since. */
  session: string
  account: Account
  /** The screen that is shown again when the message has gone into the queue or is given up. */
  returnTo: Screen
  draft: Draft
  /** The identities of the account, which the sender is chosen from. */
  identities: Identity[]
  /** The drafts folder this message was opened from, when it was opened from a draft: leaving it shows that folder again. */
  fromDraft?: Folder
  /** Where the server keeps the last revision of this message that was kept: sending or keeping it again replaces it. */
  saved?: { folder: Folder; uid: number }
  /** The message as it was last kept, which is what has been changed since when the user has written on. */
  savedDraft?: Draft
  autosave?: AutosaveStatus
  /** The server did not say where it put the draft, so a later revision cannot replace it: nothing more is kept by itself. */
  noAutosave?: boolean
  busy: boolean
  error?: string
}

/** The OpenPGP keys: those of the accounts, the public keys of the people the user writes to, and keys that were read and wait to be placed. */
export interface KeysState {
  name: 'keys'
  accounts: Account[]
  /** The keys of each account, by the id of the account, the newest first. */
  own: Record<string, OwnKey[]>
  contacts: ContactKey[]
  /** What the user wants of every message: signed, encrypted. */
  defaults: { sign: boolean; encrypt: boolean }
  /** The key the user chose to sign with for each account, and to encrypt to for each address; what is not chosen is the newest that can be used. */
  choice: { signing: Record<string, string>; recipient: Record<string, string> }
  /** What each key is good for now, by fingerprint: expired, withdrawn. */
  states: Record<string, KeyState>
  /** What was read from a file or from pasted text, not stored yet: the user says where each key belongs. */
  found?: ScannedKey[]
  /** What is being done that takes long, said on the screen. */
  working?: string
  notice?: string
  error?: string
}

/** The contacts the user keeps. */
export interface ContactsState {
  name: 'contacts'
  contacts: BookContact[]
  /** What was done last, in a line. */
  notice?: string
  error?: string
}

/** The rules that sort the mail of an account as it arrives. */
export interface FilterRulesState {
  name: 'filterRules'
  accounts: Account[]
  /** The account whose rules are shown. */
  account: Account
  rules: FilterRule[]
  /** The folders of the account, to choose where a rule moves a message to. */
  folders: Folder[]
  busy?: boolean
  notice?: string
  error?: string
}

/** The backup of what the user made, and putting one back. */
export interface BackupState {
  name: 'backup'
  /** The scheduled backup: what the user chose, the folder, and whether a password is kept for it. */
  auto: { settings: AutoBackupSettings; folder: string | null; hasPassword: boolean }
  notice?: string
  error?: string
  /** What is being done that takes a moment, said on the screen. */
  busy?: string
}

/** The daily list: what is due on a day. */
export interface TasksState {
  name: 'tasks'
  /** The day the list is for, `YYYY-MM-DD`. */
  day: string
  tasks: DayTask[]
  notice?: string
  error?: string
}

/** The messages of one conversation, to open one of them from. */
export interface ThreadState {
  name: 'thread'
  subject: string
  /** The messages, the newest first, with where each is, since a conversation of the list of all accounts can be in several. */
  items: Array<{ message: StoredMessage; accountId: string; folderId: string; accountName?: string; accountColor?: string }>
  /** Which list it was opened from, which a message that is opened goes back to, and the screen to show again when this is left. */
  origin: 'folder' | 'unified'
  returnTo: Screen
}

/** The source of a message, as it is on the server: the headers and the parts, to read what the other screens leave out. */
export interface SourceState {
  name: 'source'
  /** The message it is of, which is shown again when this is left. */
  message: MessageState
  text: string
  /** Only the first part of a message that is very large is shown. */
  truncated: boolean
}

/** The messages that wait for a moment, which can be taken back to be written on again. */
export interface ScheduledState {
  name: 'scheduled'
  items: Array<{ id: number; accountId: string; dueAt: number; to: string; subject: string }>
  /** The screen to show again when this one is left. */
  returnTo: Screen
  notice?: string
}

/** The addresses an account sends under, with the name and signature of each. */
export interface IdentitiesState {
  name: 'identities'
  account: Account
  identities: Identity[]
  /** What was done last, in a line. */
  notice?: string
  error?: string
}

/** What can be done to a folder, or, with none, a new folder to make. */
export interface FolderToolsState {
  name: 'folderTools'
  account: Account
  /** The folder the screen is about, or null for the making of a new one. */
  folder: Folder | null
  /** The folders of the account, for choosing where a new one sits and for checking a name against the ones next to it. */
  folders: Folder[]
  busy?: boolean
  error?: string
  /** What was done last, in a line, when it left the screen where it is. */
  notice?: string
}

/** Changing an account: its name and colour, its servers and its logins. */
export interface EditAccountState {
  name: 'editAccount'
  account: Account
  /** What is being tried against the servers before it is kept. */
  busy?: boolean
  error?: string
}

/** The tags of the user, which are shown from the store, and how many messages have each, by keyword in lower case. */
export interface TagsState {
  name: 'tags'
  counts: Record<string, number>
}

export type Screen =
  | LoadingState
  | AccountsState
  | LoginState
  | UnifiedState
  | SearchState
  | FoldersState
  | MessagesState
  | MessageState
  | MoveState
  | ComposeState
  | SettingsState
  | KeysState
  | EditAccountState
  | IdentitiesState
  | ScheduledState
  | SourceState
  | ThreadState
  | ContactsState
  | FilterRulesState
  | TasksState
  | BackupState
  | FolderToolsState
  | TagsState

/** The screens that are about the mail of the accounts and so show what waits in the queue. */
export function showsQueueStatus(screen: Screen): boolean {
  return (
    screen.name === 'unified' ||
    screen.name === 'search' ||
    screen.name === 'folders' ||
    screen.name === 'messages' ||
    screen.name === 'message' ||
    screen.name === 'move'
  )
}
