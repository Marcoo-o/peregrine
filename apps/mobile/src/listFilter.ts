import { FLAGGED, SEEN } from './flags'
import { t, tn } from './i18n'

/** The filters of a list, as the desktop has them above its list: what is not read, what is starred, what has a file. */
export interface ListFilter {
  unread: boolean
  starred: boolean
  attachments: boolean
  /** The keyword of one tag, which narrows the list to the messages that have it, or null. One at a time, not several. */
  tag: string | null
}

export const NO_FILTER: ListFilter = { unread: false, starred: false, attachments: false, tag: null }

const hasFlag = (flags: string[], flag: string): boolean => flags.some((candidate) => candidate.toLowerCase() === flag.toLowerCase())

/** What of a list is left by the filters that are on. Each one narrows further, and the order of the list is kept. */
export function filterMessages<T extends { flags: string[]; hasAttachment: boolean }>(messages: readonly T[], filter: ListFilter): T[] {
  return messages.filter(
    (message) =>
      (!filter.unread || !hasFlag(message.flags, SEEN)) &&
      (!filter.starred || hasFlag(message.flags, FLAGGED)) &&
      (!filter.attachments || message.hasAttachment) &&
      (filter.tag === null || hasFlag(message.flags, filter.tag))
  )
}

/** How many messages a list has, as a line for its top. `of` is how many there are before a filter took some away. */
export function countText(count: number, of: number = count): string {
  if (count === 0 && of === 0) return t('Keine Nachrichten')
  return count === of ? tn(count, '{count} Nachricht', '{count} Nachrichten') : t('{count} von {of} Nachrichten', { count, of })
}

/** Whether a message answers what was typed into the search of a list: every word of it is somewhere in who wrote it, what it is about or its first lines, whatever the case. */
export function matchesQuery(message: { sender: string; subject: string; preview: string }, query: string): boolean {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (words.length === 0) return true
  const text = `${message.sender} ${message.subject} ${message.preview}`.toLowerCase()
  return words.every((word) => text.includes(word))
}

/** What the filters that are on are called, in the order the sheet has them, for the line that says that a list is narrowed. `tagName` is the name of the tag that is on, if it is known. */
export function filterNames(filter: ListFilter, tagName?: string): string[] {
  return [
    ...(filter.unread ? [t('Ungelesen')] : []),
    ...(filter.starred ? [t('Markiert')] : []),
    ...(filter.attachments ? [t('Anhänge')] : []),
    ...(filter.tag !== null ? [tagName ?? filter.tag] : [])
  ]
}
