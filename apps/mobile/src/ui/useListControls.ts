import { useEffect, useMemo, useState } from 'react'
import { BackHandler } from 'react-native'
import { filterNames, matchesQuery, NO_FILTER } from '../listFilter'
import { useTags } from './tags'

/**
 * What a list has to be narrowed by, which the person chooses: the filters (behind the bar, with a line over the list that says which are on), and the words typed
 * into the search of the head, which shows only the messages of this list that have them. The back button closes the search before it does anything else.
 */
export function useListControls<T extends { sender: string; subject: string; preview: string }>(messages: readonly T[], startSearching: boolean = false) {
  const [filter, setFilter] = useState(NO_FILTER)
  const [query, setQuery] = useState('')
  const [searching, setSearching] = useState(startSearching)
  const [filterOpen, setFilterOpen] = useState(false)
  const [viewOpen, setViewOpen] = useState(false)
  const tags = useTags()
  const found = useMemo(() => (query.trim() === '' ? messages : messages.filter((message) => matchesQuery(message, query))), [messages, query])
  const names = filterNames(filter, tags.find((tag) => tag.keyword === filter.tag)?.name)

  const closeSearch = () => {
    setSearching(false)
    setQuery('')
  }
  useEffect(() => {
    if (!searching) return undefined
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      setSearching(false)
      setQuery('')
      return true
    })
    return () => subscription.remove()
  }, [searching])

  return {
    filter,
    setFilter,
    query,
    setQuery,
    searching,
    openSearch: () => setSearching(true),
    closeSearch,
    filterOpen,
    setFilterOpen,
    viewOpen,
    setViewOpen,
    /** The messages the words of the search leave; the filters are applied to these. */
    found,
    /** What the filters that are on are called, none when none is. */
    names,
    /** Whether the list is narrowed by anything, which is when it can be widened again. */
    narrowed: names.length > 0 || query.trim() !== '',
    reset: () => {
      setFilter(NO_FILTER)
      closeSearch()
    }
  }
}
