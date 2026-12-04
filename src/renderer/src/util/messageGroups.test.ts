import { describe, expect, it } from 'vitest'
import { entriesFor, groupOf } from './messageGroups'

// Wednesday, 2026-12-09, 15:00 local time.
const now = new Date(2026, 11, 9, 15, 0, 0)
const at = (day: number, hour = 12, month = 11): string => new Date(2026, month, day, hour).toISOString()

describe('which group a date belongs to', () => {
  it('is today from the start of the day, yesterday before it, and then the week, the month and older', () => {
    expect(groupOf(at(9, 0), now)).toBe('today')
    expect(groupOf(at(8, 23), now)).toBe('yesterday')
    expect(groupOf(at(8, 0), now)).toBe('yesterday')
    expect(groupOf(at(4, 12), now)).toBe('week') // five days ago
    expect(groupOf(at(2, 12), now)).toBe('month') // a week ago, in this month
    expect(groupOf(at(20, 12, 10), now)).toBe('older')
  })
})

describe('what the list shows', () => {
  const dates = [at(9, 10), at(9, 8), at(8, 9), at(2, 9), at(1, 9)]

  it('names each run of rows once, with how many are in it', () => {
    const entries = entriesFor(dates, true, new Set(), now)
    expect(entries.filter((entry) => entry.kind === 'group').map((entry) => (entry.kind === 'group' ? [entry.key, entry.count] : null))).toEqual([
      ['today', 2],
      ['yesterday', 1],
      ['month', 2]
    ])
    expect(entries.filter((entry) => entry.kind === 'row')).toHaveLength(5)
  })

  it('puts the name before the first row of its group', () => {
    const entries = entriesFor(dates, true, new Set(), now)
    expect(entries[0]).toMatchObject({ kind: 'group', key: 'today' })
    expect(entries[1]).toMatchObject({ kind: 'row', rowIndex: 0 })
    expect(entries[3]).toMatchObject({ kind: 'group', key: 'yesterday' })
  })

  it('leaves out the rows of a group that is folded, and still says how many it had', () => {
    const entries = entriesFor(dates, true, new Set(['today' as const]), now)
    expect(entries[0]).toMatchObject({ kind: 'group', key: 'today', count: 2, folded: true })
    expect(entries[1]).toMatchObject({ kind: 'group', key: 'yesterday' })
    expect(entries.filter((entry) => entry.kind === 'row').map((entry) => (entry.kind === 'row' ? entry.rowIndex : -1))).toEqual([2, 3, 4])
  })

  it('has no names where the list is not by date', () => {
    const entries = entriesFor(dates, false, new Set(), now)
    expect(entries.every((entry) => entry.kind === 'row')).toBe(true)
    expect(entries).toHaveLength(5)
  })
})
