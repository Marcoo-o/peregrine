import { t } from '../i18n'

/** What a message of a list is divided by: when it came, in parts that get coarser the older it is. */
export interface TimeGroup<T> {
  /** What identifies the part: a name for the recent ones, and the year for the rest. */
  key: string
  /** The words for it, in the language of the application. */
  label: string
  items: T[]
}

const DAY = 24 * 60 * 60 * 1000

/** The start of the calendar day of a moment, in the local time. */
function dayStart(ms: number): number {
  const date = new Date(ms)
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
}

/**
 * The part of the list a moment belongs to: today, yesterday, the rest of the last seven days, the rest of the month, the rest of the year, and
 * then each year by itself. A message without a date has no place in time and is last, in a part of its own.
 */
export function groupKey(dateMs: number | null, now: Date): string {
  if (dateMs === null) return 'none'
  const days = Math.round((dayStart(now.getTime()) - dayStart(dateMs)) / DAY)
  if (days <= 0) return 'today'
  if (days === 1) return 'yesterday'
  if (days < 7) return 'week'
  const date = new Date(dateMs)
  if (date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth()) return 'month'
  if (date.getFullYear() === now.getFullYear()) return 'year'
  return String(date.getFullYear())
}

/** The words for a part. */
export function groupLabel(key: string): string {
  switch (key) {
    case 'today':
      return t('Heute')
    case 'yesterday':
      return t('Gestern')
    case 'week':
      return t('Diese Woche')
    case 'month':
      return t('Dieser Monat')
    case 'year':
      return t('Dieses Jahr')
    case 'none':
      return t('Ohne Datum')
    default:
      return key
  }
}

/**
 * The items divided into the parts of time they belong to, in the order they come in: a part is a run of items, so that a list that is not ordered by
 * date (by sender, say) is not rearranged by being divided, and gets a heading wherever the time changes.
 */
export function groupByTime<T>(items: readonly T[], dateOf: (item: T) => number | null, now: Date): TimeGroup<T>[] {
  const groups: TimeGroup<T>[] = []
  for (const item of items) {
    const key = groupKey(dateOf(item), now)
    const last = groups[groups.length - 1]
    if (last && last.key === key) last.items.push(item)
    else groups.push({ key, label: groupLabel(key), items: [item] })
  }
  return groups
}

/** What a list is made of once it is divided: a heading for each part, and its items below it unless the part is folded. */
export type ListEntry<T> = { kind: 'heading'; key: string; label: string; count: number; folded: boolean } | { kind: 'item'; item: T }

/** The groups as the flat list a list view draws, the items of a folded group left out, with the number they would have been in its heading. */
export function entriesOf<T>(groups: readonly TimeGroup<T>[], folded: ReadonlySet<string>): Array<ListEntry<T>> {
  return groups.flatMap((group): Array<ListEntry<T>> => {
    const isFolded = folded.has(group.key)
    return [
      { kind: 'heading', key: group.key, label: group.label, count: group.items.length, folded: isFolded },
      ...(isFolded ? [] : group.items.map((item): ListEntry<T> => ({ kind: 'item', item })))
    ]
  })
}
