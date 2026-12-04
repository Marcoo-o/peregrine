/** The groups the list is divided into by time (today, yesterday, ...), and what the list shows because of them. Pure, so that it can be tested. */

export type GroupKey = 'today' | 'yesterday' | 'week' | 'month' | 'older'

/** Which group a date belongs to, counted from the start of today (local time). */
export function groupOf(isoDate: string, now: Date): GroupKey {
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const day = 24 * 60 * 60 * 1000
  const time = new Date(isoDate).getTime()
  if (time >= startOfToday) return 'today'
  if (time >= startOfToday - day) return 'yesterday'
  if (time >= startOfToday - 6 * day) return 'week'
  if (time >= new Date(now.getFullYear(), now.getMonth(), 1).getTime()) return 'month'
  return 'older'
}

export type Entry = { kind: 'group'; key: GroupKey; count: number; folded: boolean } | { kind: 'row'; rowIndex: number }

/**
 * What the list shows: the rows, and above each run of rows of one time its name, when the list is by date. A name that is folded leaves its rows out, and says how many
 * there are in it all the same.
 */
export function entriesFor(dates: string[], byDate: boolean, folded: ReadonlySet<GroupKey>, now: Date): Entry[] {
  if (!byDate) return dates.map((_, rowIndex) => ({ kind: 'row' as const, rowIndex }))
  const keys = dates.map((date) => groupOf(date, now))
  const counts = new Map<GroupKey, number>()
  for (const key of keys) counts.set(key, (counts.get(key) ?? 0) + 1)
  const result: Entry[] = []
  let last: GroupKey | null = null
  keys.forEach((key, rowIndex) => {
    if (key !== last) {
      result.push({ kind: 'group', key, count: counts.get(key) ?? 0, folded: folded.has(key) })
      last = key
    }
    if (!folded.has(key)) result.push({ kind: 'row', rowIndex })
  })
  return result
}
