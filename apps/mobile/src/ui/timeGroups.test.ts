import { describe, expect, it } from 'vitest'
import { entriesOf, groupByTime, groupKey, groupLabel } from './timeGroups'

const now = new Date(2026, 10, 28, 15, 30)
const at = (year: number, month: number, day: number, hour = 12): number => new Date(year, month, day, hour).getTime()

describe('the parts of time a list is divided into', () => {
  it('puts a moment into today, yesterday, the last week, the month, the year, or its own year', () => {
    expect(groupKey(at(2026, 10, 28, 0), now)).toBe('today')
    expect(groupKey(at(2026, 10, 28, 23), now)).toBe('today')
    expect(groupKey(at(2026, 10, 27, 23), now)).toBe('yesterday')
    expect(groupKey(at(2026, 10, 22), now)).toBe('week')
    expect(groupKey(at(2026, 10, 21), now)).toBe('month')
    expect(groupKey(at(2026, 10, 1), now)).toBe('month')
    expect(groupKey(at(2026, 9, 31), now)).toBe('year')
    expect(groupKey(at(2026, 0, 1), now)).toBe('year')
    expect(groupKey(at(2025, 11, 31), now)).toBe('2025')
    expect(groupKey(at(2019, 5, 1), now)).toBe('2019')
    expect(groupKey(null, now)).toBe('none')
  })

  it('counts a week as the last seven days even where it crosses into the month before', () => {
    const early = new Date(2026, 10, 3, 9)
    expect(groupKey(at(2026, 9, 30), early)).toBe('week')
    expect(groupKey(at(2026, 9, 20), early)).toBe('year')
  })

  it('has words for each part, and the year for a year', () => {
    expect(groupLabel('today')).toBe('Heute')
    expect(groupLabel('yesterday')).toBe('Gestern')
    expect(groupLabel('week')).toBe('Diese Woche')
    expect(groupLabel('month')).toBe('Dieser Monat')
    expect(groupLabel('year')).toBe('Dieses Jahr')
    expect(groupLabel('none')).toBe('Ohne Datum')
    expect(groupLabel('2025')).toBe('2025')
  })

  it('divides a list in the order it comes in, with a heading wherever the time changes', () => {
    const items = [
      { id: 1, at: at(2026, 10, 28) },
      { id: 2, at: at(2026, 10, 28, 8) },
      { id: 3, at: at(2026, 10, 27) },
      { id: 4, at: at(2025, 3, 2) },
      { id: 5, at: at(2024, 3, 2) },
      { id: 6, at: null }
    ]
    const groups = groupByTime(items, (item) => item.at, now)
    expect(groups.map((group) => [group.key, group.items.map((item) => item.id)])).toEqual([
      ['today', [1, 2]],
      ['yesterday', [3]],
      ['2025', [4]],
      ['2024', [5]],
      ['none', [6]]
    ])
  })

  it('does not rearrange a list that is not ordered by date: a part that comes again is a new heading', () => {
    const items = [{ at: at(2026, 10, 28) }, { at: at(2025, 1, 1) }, { at: at(2026, 10, 28, 9) }]
    expect(groupByTime(items, (item) => item.at, now).map((group) => group.key)).toEqual(['today', '2025', 'today'])
  })

  it('is empty for nothing', () => {
    expect(groupByTime([], () => 0, now)).toEqual([])
  })

  it('draws a heading and its items, and only the heading with its number for a part that is folded', () => {
    const groups = groupByTime([{ at: at(2026, 10, 28) }, { at: at(2026, 10, 28, 9) }, { at: at(2025, 1, 1) }], (item) => item.at, now)
    const open = entriesOf(groups, new Set())
    expect(open.map((entry) => entry.kind)).toEqual(['heading', 'item', 'item', 'heading', 'item'])
    const folded = entriesOf(groups, new Set(['today']))
    expect(folded.map((entry) => entry.kind)).toEqual(['heading', 'heading', 'item'])
    expect(folded[0]).toEqual({ kind: 'heading', key: 'today', label: 'Heute', count: 2, folded: true })
  })
})
