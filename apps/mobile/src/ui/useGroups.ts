import { useCallback, useMemo, useSyncExternalStore } from 'react'
import { LayoutAnimation } from 'react-native'
import { entriesOf, groupByTime, type ListEntry } from './timeGroups'
import { useLook } from './useTheme'

type Listener = () => void

/**
 * Which parts of time are folded away, for all the lists, until the application is closed: a list that is left and come back to keeps its parts folded, and what a person
 * folded in the inbox stays folded when the list is brought up to date. Outside React for the same reason as the look.
 */
let folded: ReadonlySet<string> = new Set()
const listeners = new Set<Listener>()

export const foldedGroups = {
  get current(): ReadonlySet<string> {
    return folded
  },
  toggle(key: string): void {
    const next = new Set(folded)
    if (!next.delete(key)) next.add(key)
    folded = next
    listeners.forEach((listener) => listener())
  },
  clear(): void {
    if (folded.size === 0) return
    folded = new Set()
    listeners.forEach((listener) => listener())
  },
  subscribe(listener: Listener): () => void {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }
}

/**
 * The items of a list as what it draws: divided by time with a heading for each part when the user wants that, else only the items. A part that was folded
 * has only its heading. The way to fold or open one is `toggle`.
 */
export function useGroupedEntries<T>(
  items: readonly T[],
  dateOf: (item: T) => number | null
): { entries: Array<ListEntry<T>>; grouped: boolean; toggle: (key: string) => void } {
  const { groupByTime: grouped } = useLook()
  const hidden = useSyncExternalStore(foldedGroups.subscribe, () => foldedGroups.current)
  const entries = useMemo(
    () => (grouped ? entriesOf(groupByTime(items, dateOf, new Date()), hidden) : items.map((item): ListEntry<T> => ({ kind: 'item', item }))),
    // `dateOf` is a function of the item that does not change what it returns.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [items, grouped, hidden]
  )
  // A part that is folded or opened gives way softly and does not jump.
  const toggle = useCallback((key: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.create(180, LayoutAnimation.Types.easeInEaseOut, LayoutAnimation.Properties.opacity))
    foldedGroups.toggle(key)
  }, [])
  return { entries, grouped, toggle }
}
