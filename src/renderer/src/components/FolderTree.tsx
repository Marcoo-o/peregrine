import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Archive, ChevronRight, Clock, FileEdit, Folder, Inbox, Layers, Search, Send, ShieldAlert, Star, Trash2, type LucideIcon } from 'lucide-react'
import type { AccountSummary, ConnectionState, FolderNode, SpecialUse } from '@waxy/core/types'
import type { SavedSearch } from '@waxy/core/savedSearches'
import ConnectionIndicator from '@renderer/components/ConnectionIndicator'
import { UNIFIED_SPECIAL_USES, viewKey, type MailboxView, type UnifiedSpecialUse } from '@renderer/state/mailboxStore'
import { accountLabel, accountTitle, folderLabel } from '@renderer/util/folderLabel'
import { useTagsStore } from '@renderer/state/tagsStore'

interface FolderTreeProps {
  accounts: AccountSummary[]
  folders: FolderNode[]
  savedSearches: SavedSearch[]
  /** Messages waiting to come back. Zero hides the entry. An empty list is not a place. */
  snoozedCount: number
  view: MailboxView | null
  connectionStates: Record<string, ConnectionState | undefined>
  /** When off, only the per-account trees are shown. */
  unifiedEnabled: boolean
  onSelect: (view: MailboxView) => void
  onFolderContextMenu: (folder: FolderNode, x: number, y: number) => void
  onSavedSearchContextMenu: (search: SavedSearch, x: number, y: number) => void
  onAccountContextMenu: (account: AccountSummary, x: number, y: number) => void
  /** Messages were dropped on a folder; the caller performs the move. */
  onDropMessages: (folder: FolderNode) => void
}

const specialUseIcon: Record<string, LucideIcon> = {
  inbox: Inbox,
  sent: Send,
  drafts: FileEdit,
  trash: Trash2,
  junk: ShieldAlert,
  archive: Archive
}

const EXPANDED_STORAGE_KEY = 'waxy.folderTree.collapsed'

/**
 * What is collapsed on the very first start: the per account rows under the unified folders.
 *
 * Everything used to be open by default, which with twelve accounts means six unified folders
 * with twelve rows each, so **seventy two rows** before the first real account even appears.
 * The unified folders themselves stay visible, because they are the point of the view. Their
 * breakdown by account is a follow up question that is rarely asked.
 */
function defaultCollapsed(): Set<string> {
  return new Set(UNIFIED_SPECIAL_USES.map((specialUse) => `unified:${specialUse}:children`))
}

function loadCollapsed(): Set<string> {
  try {
    const raw = window.localStorage.getItem(EXPANDED_STORAGE_KEY)
    // Only preset on the very first start. Anyone who has expanded these rows once should find
    // them expanded after a restart, including when nothing is collapsed and the stored list
    // therefore looks empty.
    if (raw === null) return defaultCollapsed()
    return new Set(JSON.parse(raw) as string[])
  } catch {
    return defaultCollapsed()
  }
}

function buildChildrenMap(folders: FolderNode[]): Map<string | null, FolderNode[]> {
  const map = new Map<string | null, FolderNode[]>()
  for (const folder of folders) {
    const siblings = map.get(folder.parentId) ?? []
    siblings.push(folder)
    map.set(folder.parentId, siblings)
  }
  // Special-use folders first (inbox, drafts, sent, …), everything else alphabetically,
  // the ordering every mail client uses.
  const rank = (folder: FolderNode): number => {
    const index = UNIFIED_SPECIAL_USES.indexOf(folder.specialUse as UnifiedSpecialUse)
    return index === -1 ? UNIFIED_SPECIAL_USES.length : index
  }
  for (const siblings of map.values()) {
    siblings.sort((a, b) => rank(a) - rank(b) || a.displayName.localeCompare(b.displayName))
  }
  return map
}

interface RowProps {
  label: string
  /** What appears on hover when the label does not say everything. */
  title?: string
  icon: LucideIcon
  depth: number
  selected: boolean
  unreadCount: number
  onClick: () => void
  expandable?: boolean
  expanded?: boolean
  onToggleExpand?: () => void
  colorDot?: string
  trailing?: JSX.Element
  onContextMenu?: (event: MouseEvent<HTMLElement>) => void
  /** Set on real folders only: unified nodes are not a place mail can be moved to. */
  onDrop?: () => void
}

function TreeRow({
  label,
  title,
  icon: Icon,
  depth,
  selected,
  unreadCount,
  onClick,
  expandable,
  expanded,
  onToggleExpand,
  colorDot,
  trailing,
  onContextMenu,
  onDrop
}: RowProps): JSX.Element {
  const { t } = useTranslation()
  const [dropActive, setDropActive] = useState(false)

  return (
    <div
      className={dropActive ? 'folder-row drop-target' : 'folder-row'}
      style={{ paddingLeft: `${depth * 0.85}rem` }}
      // The nesting is drawn with an indent, which a screen reader cannot see. The level and
      // the open state have to be said outright, or the tree reads as a flat list.
      role="treeitem"
      aria-level={depth + 1}
      aria-selected={selected}
      aria-expanded={expandable ? expanded : undefined}
      // Without a label of its own the name is assembled from every child, which reads as
      // "expand Posteingang, Posteingang, 4". The count is the only thing worth adding.
      aria-label={unreadCount > 0 ? t('mailbox.folderUnread', { name: label, count: unreadCount }) : label}
      onContextMenu={onContextMenu}
      onDragOver={
        onDrop
          ? (event) => {
              event.preventDefault()
              event.dataTransfer.dropEffect = 'move'
              setDropActive(true)
            }
          : undefined
      }
      onDragLeave={onDrop ? () => setDropActive(false) : undefined}
      onDrop={
        onDrop
          ? (event) => {
              event.preventDefault()
              setDropActive(false)
              onDrop()
            }
          : undefined
      }
    >
      <button
        className="folder-caret-button"
        aria-hidden={!expandable}
        tabIndex={expandable ? 0 : -1}
        aria-label={expanded ? t('mailbox.collapse', { name: label }) : t('mailbox.expand', { name: label })}
        onClick={(event) => {
          event.stopPropagation()
          onToggleExpand?.()
        }}
      >
        {expandable && <ChevronRight size={12} strokeWidth={2} className={expanded ? 'chevron-toggle expanded' : 'chevron-toggle'} />}
      </button>
      <button className={selected ? 'folder-item selected' : 'folder-item'} title={title} onClick={onClick}>
        {colorDot && <span className="account-color-dot" style={{ background: colorDot }} />}
        <Icon size={14} className="folder-icon" strokeWidth={1.75} />
        <span className="folder-label">{label}</span>
        {trailing}
        {unreadCount > 0 && <span className="folder-item-count">{unreadCount}</span>}
      </button>
    </div>
  )
}

function FolderTree({
  accounts,
  folders,
  savedSearches,
  snoozedCount,
  view,
  connectionStates,
  unifiedEnabled,
  onSelect,
  onFolderContextMenu,
  onSavedSearchContextMenu,
  onAccountContextMenu,
  onDropMessages
}: FolderTreeProps): JSX.Element {
  const { t } = useTranslation()
  const [collapsed, setCollapsed] = useState<Set<string>>(loadCollapsed)
  // What the folders below belong to: every account, united, or one account. It follows what is open (a folder of an account is that account's, the united folders
  // are all of them) and keeps the last one while a search or the reminders are shown.
  const [scope, setScope] = useState<string>('all')
  const tags = useTagsStore((s) => s.tags)

  function toggle(key: string): void {
    setCollapsed((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      window.localStorage.setItem(EXPANDED_STORAGE_KEY, JSON.stringify(Array.from(next)))
      return next
    })
  }

  const activeKey = viewKey(view)
  useEffect(() => {
    if (view?.kind === 'unified') setScope('all')
    else if (view?.kind === 'folder') {
      const folder = folders.find((f) => f.id === view.folderId)
      if (folder) setScope(folder.accountId)
    }
  }, [view, folders])
  const accountOf = (accountId: string): AccountSummary | undefined => accounts.find((a) => a.id === accountId)

  const treeRef = useRef<HTMLElement>(null)

  const visibleItems = (): HTMLElement[] => Array.from(treeRef.current?.querySelectorAll<HTMLElement>('[role="treeitem"]') ?? [])

  /**
   * Keeps exactly one row reachable by Tab.
   *
   * A tree is one stop in the tab order, not one per folder: with twelve accounts the other
   * way round means eighty Tab presses to get past the sidebar. Which row that stop is has
   * to follow the selection, so tabbing in lands where the user last was rather than at the
   * top of the list.
   */
  useEffect(() => {
    const items = visibleItems()
    const current = items.find((item) => item.getAttribute('aria-selected') === 'true') ?? items[0]
    for (const item of items) item.tabIndex = item === current ? 0 : -1
  })

  /** The button that opens and closes a row, so the arrow keys can press it. */
  function caretOf(item: HTMLElement): HTMLElement | null {
    return item.querySelector<HTMLElement>('.folder-caret-button')
  }

  /**
   * What a tree is expected to answer to.
   *
   * Worked out from the DOM rather than from the model behind it. The sidebar is built by
   * four separate render paths, unified folders, saved searches, the standing entries and
   * the accounts, and each nests differently. What they agree on is the row markup, so that
   * is what this reads.
   */
  function handleTreeKey(event: ReactKeyboardEvent<HTMLElement>): void {
    const items = visibleItems()
    const current = items.findIndex((item) => item.contains(document.activeElement))
    if (current === -1) return

    const item = items[current]
    const expanded = item.getAttribute('aria-expanded')
    const move = (index: number): void => {
      event.preventDefault()
      items[Math.min(items.length - 1, Math.max(0, index))]?.focus()
    }

    switch (event.key) {
      case 'ArrowDown':
        return move(current + 1)
      case 'ArrowUp':
        return move(current - 1)
      case 'Home':
        return move(0)
      case 'End':
        return move(items.length - 1)
      case 'ArrowRight':
        // Closed: open it. Open: step into it, which is the row below by construction.
        if (expanded === 'false') {
          event.preventDefault()
          caretOf(item)?.click()
          return
        }
        if (expanded === 'true') return move(current + 1)
        return
      case 'ArrowLeft': {
        if (expanded === 'true') {
          event.preventDefault()
          caretOf(item)?.click()
          return
        }
        // Otherwise up to the parent, which is the nearest row above at a shallower level.
        const level = Number(item.getAttribute('aria-level') ?? '1')
        for (let i = current - 1; i >= 0; i -= 1) {
          if (Number(items[i].getAttribute('aria-level') ?? '1') < level) return move(i)
        }
        return
      }
      case 'Enter':
      case ' ':
        event.preventDefault()
        item.querySelector<HTMLElement>('.folder-item')?.click()
        return
    }
  }

  function renderBranch(childrenMap: Map<string | null, FolderNode[]>, parentId: string | null, depth: number): JSX.Element[] {
    return (childrenMap.get(parentId) ?? []).flatMap((folder) => {
      const children = childrenMap.get(folder.id) ?? []
      const key = `folder:${folder.id}`
      const isCollapsed = collapsed.has(key)
      const Icon = specialUseIcon[folder.specialUse ?? ''] ?? Folder
      const rows = [
        <TreeRow
          key={key}
          label={folderLabel(folder, t)}
          icon={Icon}
          depth={depth}
          selected={activeKey === key}
          unreadCount={folder.unreadCount}
          expandable={children.length > 0}
          expanded={!isCollapsed}
          onToggleExpand={() => toggle(key)}
          onClick={() => onSelect({ kind: 'folder', folderId: folder.id })}
          onContextMenu={(event) => {
            event.preventDefault()
            onFolderContextMenu(folder, event.clientX, event.clientY)
          }}
          onDrop={() => onDropMessages(folder)}
        />
      ]
      if (children.length > 0 && !isCollapsed) {
        rows.push(...renderBranch(childrenMap, folder.id, depth + 1))
      }
      return rows
    })
  }

  if (folders.length === 0) {
    return <p className="folder-tree-empty">{t('mailbox.noFolders')}</p>
  }

  // A unified node only earns its place when more than one account contributes to it.
  const unifiedGroups = UNIFIED_SPECIAL_USES.map((specialUse) => ({
    specialUse,
    members: folders.filter((folder) => folder.specialUse === (specialUse as SpecialUse))
  })).filter((group) => group.members.length > 1)
  const showAll = unifiedEnabled && unifiedGroups.length > 0
  // What is shown: all accounts united when that is chosen and there is something to unite, otherwise one account (the chosen one, or the first).
  const scopeAccount = scope === 'all' ? undefined : accountOf(scope)
  const united = showAll && (scope === 'all' || !scopeAccount)
  const shownAccount = united ? undefined : (scopeAccount ?? accounts[0])

  const inboxOf = (accountId: string): FolderNode | undefined => folders.find((folder) => folder.accountId === accountId && folder.specialUse === 'inbox')
  const unreadOf = (accountId: string): number => inboxOf(accountId)?.unreadCount ?? 0
  const allUnread = accounts.reduce((sum, account) => sum + unreadOf(account.id), 0)

  function chooseAll(): void {
    setScope('all')
    onSelect({ kind: 'unified', specialUse: 'inbox' })
  }

  function chooseAccount(account: AccountSummary): void {
    setScope(account.id)
    const inbox = inboxOf(account.id)
    if (inbox) onSelect({ kind: 'folder', folderId: inbox.id })
  }

  const shownFolders = shownAccount ? folders.filter((folder) => folder.accountId === shownAccount.id) : []

  return (
    <nav className="folder-tree" role="tree" aria-label={t('mailbox.folderTreeLabel')} ref={treeRef} onKeyDown={handleTreeKey}>
      <div className="side-label" role="none">
        {t('mailbox.sectionAccounts')}
      </div>
      {showAll && (
        <div className="folder-row scope-row" role="treeitem" aria-level={1} aria-selected={united} aria-label={t('mailbox.allAccounts')}>
          <button className={united ? 'folder-item scope selected' : 'folder-item scope'} onClick={chooseAll}>
            <span className="scope-tile scope-tile-all">
              <Layers size={15} strokeWidth={2} />
            </span>
            <span className="scope-name">
              <span className="scope-title">{t('mailbox.allAccounts')}</span>
            </span>
            {allUnread > 0 && <span className="folder-item-count">{allUnread}</span>}
          </button>
        </div>
      )}
      {accounts.map((account) => {
        const selected = !united && shownAccount?.id === account.id
        const unread = unreadOf(account.id)
        const name = account.displayName || account.emailAddress
        return (
          <div
            className="folder-row scope-row"
            key={account.id}
            role="treeitem"
            aria-level={1}
            aria-selected={selected}
            aria-label={[
              accountLabel(account),
              t(`settings.connectionState.${connectionStates[account.id] ?? 'connecting'}`),
              unread > 0 ? t('mailbox.unreadCount', { count: unread }) : ''
            ]
              .filter((part) => part)
              .join(', ')}
            onContextMenu={(event) => {
              event.preventDefault()
              onAccountContextMenu(account, event.clientX, event.clientY)
            }}
          >
            <button
              className={selected ? 'folder-item scope selected' : 'folder-item scope'}
              title={accountTitle(account)}
              onClick={() => chooseAccount(account)}
            >
              <span className="scope-tile" style={{ background: account.color }}>
                {Array.from(name.trim())[0]?.toUpperCase() ?? '?'}
              </span>
              <span className="scope-name">
                <span className="scope-title">{name}</span>
                {name !== account.emailAddress && <span className="scope-sub">{account.emailAddress}</span>}
              </span>
              <ConnectionIndicator state={connectionStates[account.id]} />
              {unread > 0 && <span className="folder-item-count">{unread}</span>}
            </button>
          </div>
        )
      })}

      <div className="side-label" role="none">
        {t('mailbox.sectionFolders')}
      </div>
      {united &&
        unifiedGroups.map((group) => {
          const key = `unified:${group.specialUse}`
          const unread = group.members.reduce((sum, folder) => sum + folder.unreadCount, 0)
          return (
            <TreeRow
              key={key}
              label={t(`mailbox.specialUse.${group.specialUse}`)}
              icon={specialUseIcon[group.specialUse] ?? Folder}
              depth={0}
              selected={activeKey === key}
              unreadCount={unread}
              onClick={() => onSelect({ kind: 'unified', specialUse: group.specialUse })}
            />
          )
        })}
      {shownAccount && shownFolders.length === 0 && (
        // An account without folders is not left out: it says that nothing has been fetched yet.
        <p className="folder-account-empty">{t('mailbox.noFoldersYet')}</p>
      )}
      {shownAccount && shownFolders.length > 0 && renderBranch(buildChildrenMap(shownFolders), null, 0)}

      {snoozedCount > 0 && (
        <TreeRow
          label={t('snooze.folder')}
          icon={Clock}
          depth={0}
          selected={activeKey === 'snoozed'}
          // The count is what makes the entry worth having: it says how much is coming back, without opening it.
          unreadCount={snoozedCount}
          onClick={() => onSelect({ kind: 'snoozed' })}
        />
      )}

      {tags.length > 0 && (
        <>
          <div className="side-label" role="none">
            {t('mailbox.sectionTags')}
          </div>
          {tags.map((tag) => (
            <div className="folder-row" key={tag.id} role="treeitem" aria-level={1} aria-selected={activeKey === `tag:${tag.keyword}`} aria-label={tag.name}>
              <button
                className={activeKey === `tag:${tag.keyword}` ? 'folder-item selected' : 'folder-item'}
                onClick={() => onSelect({ kind: 'tag', keyword: tag.keyword })}
              >
                <span className="tag-square" style={{ background: tag.color }} />
                <span className="folder-label">{tag.name}</span>
              </button>
            </div>
          ))}
        </>
      )}

      {savedSearches.length > 0 && (
        <>
          <div className="side-label" role="none">
            {t('savedSearch.group')}
          </div>
          {savedSearches.map((search) => (
            <TreeRow
              key={search.id}
              label={search.name}
              icon={Search}
              depth={0}
              selected={activeKey === `search:${search.id}`}
              unreadCount={0}
              colorDot={search.color}
              onClick={() => onSelect({ kind: 'search', searchId: search.id })}
              onContextMenu={(event) => {
                event.preventDefault()
                onSavedSearchContextMenu(search, event.clientX, event.clientY)
              }}
            />
          ))}
        </>
      )}
    </nav>
  )
}

export default FolderTree
