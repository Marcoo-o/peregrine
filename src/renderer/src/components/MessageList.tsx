import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { List, useListRef, type RowComponentProps } from 'react-window'
import { Archive, ArrowDown, ArrowUp, Check, ChevronDown, ChevronRight, Clock, FolderInput, Mail, MailOpen, Paperclip, Star, Trash2 } from 'lucide-react'
import type { AccountSummary, Density, MessageSortField, MessageSummary } from '@waxy/core/types'
import { avatarColor, initialsOf } from '@waxy/core/avatarColor'
import { DEFAULT_STYLE, STYLES } from '@waxy/core/colourWorlds'
import { useMailboxStore } from '@renderer/state/mailboxStore'
import { useSettingsStore } from '@renderer/state/settingsStore'
import { useElementSize } from '@renderer/hooks/useElementSize'
import { formatListDate } from '@renderer/util/format'
import { threadRows } from '@renderer/util/threading'
import { folderLabel } from '@renderer/util/folderLabel'
import { useTagsStore } from '@renderer/state/tagsStore'

interface MessageListProps {
  messages: MessageSummary[]
  accounts: AccountSummary[]
  /** True while a unified view mixes several accounts, which then get a colour stripe. */
  showAccountColors: boolean
  onOpen: (message: MessageSummary) => void
  onEndReached: () => void
  onToggleFlag: (message: MessageSummary) => void
  onDeleteRow: (message: MessageSummary) => void
  onArchiveRow: (message: MessageSummary) => void
  onToggleReadRow: (message: MessageSummary) => void
  onContextMenu: (message: MessageSummary, x: number, y: number) => void
  /** Called when rows are dropped onto a folder in the sidebar. */
  onDragMessages: (ids: string[]) => void
}

// react-window needs concrete pixel heights, so the density tokens are mirrored here rather
// than read back from CSS, and they are multiplied by the font scale: a card is made of lines
// of text, which grow with it.
//
// A card is the picture of the sender with three lines beside it: who and when, the subject and
// what the message begins with. Without the preview (or with "only the subject") it is two.
const CARD_HEIGHTS: Record<Density, { full: number; short: number }> = {
  comfortable: { full: 84, short: 62 },
  cozy: { full: 76, short: 56 },
  compact: { full: 66, short: 48 }
}

/** The height of the line that names a group (today, yesterday, ...), before the font scale. */
const GROUP_HEIGHT = 36

type GroupKey = 'today' | 'yesterday' | 'week' | 'month' | 'older'

/** Which group a date belongs to, counted from the start of today (local time). */
function groupOf(isoDate: string, now: Date): GroupKey {
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const day = 24 * 60 * 60 * 1000
  const time = new Date(isoDate).getTime()
  if (time >= startOfToday) return 'today'
  if (time >= startOfToday - day) return 'yesterday'
  if (time >= startOfToday - 6 * day) return 'week'
  if (time >= new Date(now.getFullYear(), now.getMonth(), 1).getTime()) return 'month'
  return 'older'
}

type Entry = { kind: 'group'; key: GroupKey; count: number; folded: boolean } | { kind: 'row'; rowIndex: number }

/** The fields the list can be sorted by, and the column text that names each. */
const SORT_FIELDS: Array<{ field: MessageSortField; label: string }> = [
  { field: 'date', label: 'date' },
  { field: 'from', label: 'participants' },
  { field: 'subject', label: 'subject' },
  { field: 'size', label: 'size' }
]

/** Weekday and time. The two things one wants from a reminder, in the width of a badge. */
function formatSnooze(until: number): string {
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(until))
}

function participantsOf(message: MessageSummary, ownAddresses: Set<string>): string {
  const from = message.fromName || message.fromAddress
  // Sent and drafts folders are about who the mail went to, not who it came from.
  if (ownAddresses.has(message.fromAddress.toLowerCase()) && message.to.length > 0) {
    return `→ ${message.to.map((a) => a.name || a.address).join(', ')}`
  }
  return from
}

function MessageList({
  messages,
  accounts,
  showAccountColors,
  onOpen,
  onEndReached,
  onToggleFlag,
  onDeleteRow,
  onArchiveRow,
  onToggleReadRow,
  onContextMenu,
  onDragMessages
}: MessageListProps): JSX.Element {
  const { t, i18n } = useTranslation()
  const settings = useSettingsStore((s) => s.settings)
  const { density, showPreviewText, subjectOnly, threadView } = settings
  const { sort, toggleSort, selectedIds, activeId, setSelection, folders, totalCount } = useMailboxStore()
  const [containerRef, { height }] = useElementSize<HTMLDivElement>()
  const listRef = useListRef(null)
  const notifiedForLength = useRef<number>(-1)
  const lastClickedIndex = useRef<number>(0)
  const [collapsedThreads, setCollapsedThreads] = useState<Set<string>>(new Set())
  const [foldedGroups, setFoldedGroups] = useState<Set<GroupKey>>(new Set())

  const showPreviewLine = showPreviewText && !subjectOnly
  const rowHeight = Math.round(CARD_HEIGHTS[density][showPreviewLine ? 'full' : 'short'] * settings.fontScale)
  const world = STYLES.includes(settings.style) ? settings.style : DEFAULT_STYLE
  const ownAddresses = new Set(accounts.map((account) => account.emailAddress.toLowerCase()))
  const accountColors = new Map(accounts.map((account) => [account.id, account.color]))
  const accountNames = new Map(accounts.map((a) => [a.id, a.displayName || a.emailAddress]))
  const folderNames = new Map(folders.map((f) => [f.id, folderLabel(f, t)]))
  const tagsByKeyword = useTagsStore((s) => s.byKeyword)()
  const selected = new Set(selectedIds)

  // In thread view the visible rows are conversations, so every index below refers to this
  // list rather than to `messages` directly.
  const rows = useMemo(
    () => (threadView ? threadRows(messages, collapsedThreads) : messages.map((message) => ({ message, depth: 0, threadId: message.id, threadSize: 1 }))),
    [messages, threadView, collapsedThreads]
  )

  // What the list shows: the rows, and above each run of rows of one time its name, when the list is by date. A name folds its rows away.
  const entries = useMemo<Entry[]>(() => {
    if (sort.field !== 'date') return rows.map((_, rowIndex) => ({ kind: 'row' as const, rowIndex }))
    const now = new Date()
    const counts = new Map<GroupKey, number>()
    const keys = rows.map((row) => groupOf(row.message.date, now))
    for (const key of keys) counts.set(key, (counts.get(key) ?? 0) + 1)
    const result: Entry[] = []
    let last: GroupKey | null = null
    rows.forEach((_, rowIndex) => {
      const key = keys[rowIndex]
      if (key !== last) {
        result.push({ kind: 'group', key, count: counts.get(key) ?? 0, folded: foldedGroups.has(key) })
        last = key
      }
      if (!foldedGroups.has(key)) result.push({ kind: 'row', rowIndex })
    })
    return result
  }, [rows, sort.field, foldedGroups])

  function toggleGroup(key: GroupKey): void {
    setFoldedGroups((previous) => {
      const next = new Set(previous)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  /**
   * What a screen reader reads out for one row.
   *
   * The cells alone would be read as a run of unlabelled fragments, and the two things that
   * decide whether a message is worth opening, whether it is unread and whether it carries
   * an attachment, are shown as a dot and an icon and so are read as nothing at all.
   */
  function rowLabel(row: (typeof rows)[number]): string {
    const { message } = row
    const parts = [
      message.isRead ? '' : t('mailbox.unread'),
      message.fromName || message.fromAddress,
      message.subject || t('mailbox.noSubject'),
      message.hasAttachments ? t('mailbox.hasAttachment') : '',
      message.isFlagged ? t('mailbox.flagged') : '',
      row.threadSize > 1 ? t('mailbox.threadSize', { count: row.threadSize }) : ''
    ]
    return parts.filter((part) => part).join(', ')
  }

  function toggleThread(threadId: string): void {
    setCollapsedThreads((prev) => {
      const next = new Set(prev)
      if (next.has(threadId)) next.delete(threadId)
      else next.add(threadId)
      return next
    })
  }

  // Keep the keyboard-driven active row in view as the user walks the list.
  useEffect(() => {
    if (!activeId) return
    const index = entries.findIndex((entry) => entry.kind === 'row' && rows[entry.rowIndex].message.id === activeId)
    if (index >= 0) listRef.current?.scrollToRow({ index, align: 'smart' })
  }, [activeId, entries, rows])

  function handleRowsRendered(visibleRows: { startIndex: number; stopIndex: number }): void {
    const nearEnd = visibleRows.stopIndex >= entries.length - 8
    if (nearEnd && notifiedForLength.current !== messages.length) {
      notifiedForLength.current = messages.length
      onEndReached()
    }
  }

  function handleRowClick(index: number, event: MouseEvent): void {
    const message = rows[index].message
    if (event.shiftKey) {
      const [from, to] = [lastClickedIndex.current, index].sort((a, b) => a - b)
      setSelection(
        rows.slice(from, to + 1).map((row) => row.message.id),
        message.id
      )
      return
    }
    if (event.ctrlKey || event.metaKey) {
      const next = selected.has(message.id) ? selectedIds.filter((id) => id !== message.id) : [...selectedIds, message.id]
      lastClickedIndex.current = index
      setSelection(next, message.id)
      return
    }
    lastClickedIndex.current = index
    setSelection([message.id], message.id)
    onOpen(message)
  }

  if (messages.length === 0) {
    return <p className="message-list-empty">{t('mailbox.noMessages')}</p>
  }

  function Row({ ariaAttributes, index, style }: RowComponentProps): JSX.Element {
    const entry = entries[index]
    if (entry.kind === 'group') {
      return (
        <div style={style} role="presentation">
          <button className={entry.folded ? 'group-head folded' : 'group-head'} aria-expanded={!entry.folded} onClick={() => toggleGroup(entry.key)}>
            <ChevronDown size={15} strokeWidth={2} />
            {t(`mailbox.group.${entry.key}`)}
            <span className="group-count">{entry.count}</span>
          </button>
        </div>
      )
    }
    const rowIndex = entry.rowIndex
    const row = rows[rowIndex]
    const message = row.message
    const who = message.fromName || message.fromAddress
    const classNames = ['message-row']
    if (selected.has(message.id)) classNames.push('selected')
    if (message.id === activeId) classNames.push('active')
    if (!message.isRead) classNames.push('unread')

    return (
      <div
        style={style}
        className={classNames.join(' ')}
        // Only the visible rows exist in the DOM, so the count and the position have to be
        // stated; react-window works those out and hands them over. Its role is replaced:
        // these rows are selectable, and a plain list item cannot say that it is selected.
        {...ariaAttributes}
        role="option"
        // Referenced by aria-activedescendant on the list, which is how a screen reader is
        // told which row is current without the focus ever leaving the list itself.
        id={`message-row-${message.id}`}
        aria-selected={selected.has(message.id)}
        aria-label={rowLabel(row)}
        draggable
        onDragStart={(event) => {
          // Dragging an unselected row acts on that row, not on the stale selection.
          const ids = selected.has(message.id) ? selectedIds : [message.id]
          if (!selected.has(message.id)) setSelection(ids, message.id)
          onDragMessages(ids)
          event.dataTransfer.effectAllowed = 'move'
          event.dataTransfer.setData('text/plain', ids.join(','))
        }}
        onClick={(event) => handleRowClick(rowIndex, event)}
        onDoubleClick={() => onOpen(message)}
        onContextMenu={(event) => {
          event.preventDefault()
          if (!selected.has(message.id)) setSelection([message.id], message.id)
          onContextMenu(message, event.clientX, event.clientY)
        }}
      >
        {/* The stripe of the account, where a unified view mixes several. */}
        <span
          className="message-row-account"
          style={{
            background: showAccountColors ? (accountColors.get(message.accountId) ?? 'transparent') : 'transparent'
          }}
        />
        <span className="card-avatar" style={{ background: avatarColor(who, world) }} aria-hidden="true">
          <span className="card-initials">{initialsOf(who)}</span>
          <span className="card-tick">
            <Check size={18} strokeWidth={2.5} />
          </span>
        </span>
        <div className="card-body">
          <div className="card-line card-who">
            <b className="message-row-participants">{participantsOf(message, ownAddresses)}</b>
            <span className="message-row-date">{formatListDate(message.date, i18n.language, settings.dateFormat)}</span>
          </div>
          <div className="card-line card-subject" style={{ paddingLeft: `${row.depth * 0.9}rem` }}>
            {/* Still listed here because it is still here: the move was decided without a
                connection and has not reached the server yet. Saying where it is headed beats
                letting it vanish into no folder at all. */}
            {message.pendingMoveTo !== null && (
              <span
                className="message-row-pending-move"
                title={t('mailbox.pendingMoveTo', {
                  folder: folderNames.get(message.pendingMoveTo) ?? ''
                })}
              >
                <FolderInput size={10} strokeWidth={2} />
                {folderNames.get(message.pendingMoveTo) ?? ''}
              </span>
            )}
            {/* A message put aside is only visible in the reminder list and in a search, and
                in both the time is the reason it is there. */}
            {message.snoozedUntil !== null && (
              <span className="message-row-snooze" title={t('snooze.until', { when: formatSnooze(message.snoozedUntil) })}>
                <Clock size={10} strokeWidth={2} />
                {formatSnooze(message.snoozedUntil)}
              </span>
            )}
            {/* Dots rather than chips: the colour is what carries the information, and full
                labels would crowd out the subject itself. */}
            {message.tagKeywords.map((keyword) => {
              const tag = tagsByKeyword.get(keyword)
              if (!tag) return null
              return <span key={keyword} className="message-row-tag" style={{ background: tag.color }} title={tag.name} />
            })}
            {row.threadSize > 1 && (
              <button
                className="thread-toggle"
                title={t('mailbox.toggleThread')}
                onClick={(event) => {
                  event.stopPropagation()
                  toggleThread(row.threadId)
                }}
              >
                <ChevronRight size={12} strokeWidth={2} className={collapsedThreads.has(row.threadId) ? 'chevron-toggle' : 'chevron-toggle expanded'} />
                {row.threadSize}
              </button>
            )}
            <span className="message-row-subject">{message.subject || t('mailbox.noSubject')}</span>
            {message.hasAttachments && (
              <span className="message-row-attachment">
                <Paperclip size={13} strokeWidth={1.75} />
              </span>
            )}
            {message.isFlagged && (
              <span className="message-row-flag">
                <Star size={13} strokeWidth={1.75} fill="currentColor" />
              </span>
            )}
          </div>
          {showPreviewLine && <div className="card-line card-preview message-row-preview">{message.previewText || '\u00a0'}</div>}
        </div>
        {!message.isRead && <span className="card-unread-dot" aria-hidden="true" />}
        {/* What the pointer finds on a card: flag and delete, over the date. */}
        <span className="card-hover">
          <button
            aria-label={t('mailbox.archive')}
            title={t('mailbox.archive')}
            onClick={(event) => {
              event.stopPropagation()
              onArchiveRow(message)
            }}
          >
            <Archive size={16} strokeWidth={1.75} />
          </button>
          <button
            className="row-delete-button"
            aria-label={t('mailbox.delete')}
            title={t('mailbox.delete')}
            onClick={(event) => {
              event.stopPropagation()
              onDeleteRow(message)
            }}
          >
            <Trash2 size={16} strokeWidth={1.75} />
          </button>
          <button
            aria-label={message.isRead ? t('mailbox.markUnread') : t('mailbox.markRead')}
            title={message.isRead ? t('mailbox.markUnread') : t('mailbox.markRead')}
            onClick={(event) => {
              event.stopPropagation()
              onToggleReadRow(message)
            }}
          >
            {message.isRead ? <Mail size={16} strokeWidth={1.75} /> : <MailOpen size={16} strokeWidth={1.75} />}
          </button>
          <button
            className={message.isFlagged ? 'flag-button flagged' : 'flag-button'}
            aria-label={t('mailbox.toggleFlag')}
            title={t('mailbox.toggleFlag')}
            onClick={(event) => {
              event.stopPropagation()
              onToggleFlag(message)
            }}
          >
            <Star size={16} strokeWidth={1.75} fill={message.isFlagged ? 'currentColor' : 'none'} />
          </button>
        </span>
      </div>
    )
  }

  return (
    <div className="message-table" data-account-colors={showAccountColors ? 'on' : 'off'} data-multi={selectedIds.length > 1 ? 'on' : 'off'}>
      <div className="message-sortbar">
        <span>{t('mailbox.messageCount', { count: totalCount })}</span>
        <span className="grow" />
        <label className="message-sort-field">
          <select value={sort.field} aria-label={t('mailbox.sortBy')} onChange={(event) => toggleSort(event.target.value as MessageSortField)}>
            {SORT_FIELDS.map(({ field, label }) => (
              <option key={field} value={field}>
                {t(`mailbox.columns.${label}`)}
              </option>
            ))}
          </select>
        </label>
        <button
          className="icon-button"
          onClick={() => toggleSort(sort.field)}
          title={t(sort.direction === 'asc' ? 'mailbox.sortAscending' : 'mailbox.sortDescending')}
          aria-label={t(sort.direction === 'asc' ? 'mailbox.sortAscending' : 'mailbox.sortDescending')}
        >
          {sort.direction === 'asc' ? <ArrowUp size={14} strokeWidth={1.75} /> : <ArrowDown size={14} strokeWidth={1.75} />}
        </button>
      </div>
      <div className="message-table-body" ref={containerRef}>
        {height > 0 && (
          <List
            listRef={listRef}
            role="listbox"
            aria-multiselectable
            aria-label={t('mailbox.messageListLabel')}
            // The list takes the focus itself and points at the current row rather than
            // moving the focus onto it: the rows are recycled while scrolling, so a focused
            // row would lose the focus the moment it is reused for a different message.
            tabIndex={0}
            aria-activedescendant={activeId ? `message-row-${activeId}` : undefined}
            // The class lands on the scrolling element itself. Only there does the reserved
            // strip take effect. On the container around it, it does nothing.
            className="message-scroll"
            style={{ height, width: '100%' }}
            rowCount={entries.length}
            rowHeight={(index) => (entries[index]?.kind === 'group' ? Math.round(GROUP_HEIGHT * settings.fontScale) : rowHeight)}
            rowComponent={Row}
            rowProps={{}}
            overscanCount={8}
            onRowsRendered={handleRowsRendered}
          />
        )}
      </div>
    </div>
  )
}

export default MessageList
