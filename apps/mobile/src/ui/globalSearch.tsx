import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { BackHandler, FlatList, Text } from 'react-native'
import type { SearchHit } from '../search'
import { hasOperator, toggleOperator } from '../searchOperators'
import { t } from '../i18n'
import { folderLabel } from './folderLabel'
import { GroupHeading } from './GroupHeading'
import type { HeroSearch } from './ListHero'
import { MessageRow } from './MessageRow'
import { SEARCH_HELP } from './SearchScreen'
import { useStyles } from './useStyles'
import { useGroupedEntries } from './useGroups'

/** What the search in the head of a list asks of the application: what a search finds, and to open one of the messages it found. */
export interface GlobalSearchControl {
  run: (query: string) => Promise<SearchHit[]>
  open: (hit: SearchHit) => void
}

export const GlobalSearchContext = createContext<GlobalSearchControl>({ run: async () => [], open: () => undefined })

/** How long typing has to stop before what was typed is searched for. */
const TYPING_PAUSE_MS = 250

const UNREAD = 'ist:ungelesen'
const STARRED = 'ist:markiert'
const ATTACHMENT = 'hat:anhang'

/** The search with the operator in it when the filter is on, and as it is when it is not. */
const withFilter = (query: string, operator: string, on: boolean): string => (on && !hasOperator(query, operator) ? toggleOperator(query, operator) : query)

/**
 * The search of a list, in its head and across all accounts. The head holds the field and the three filters; what is typed and what the filters say are one search
 * (the filters are the operators of the search syntax), run after a pause in the typing. The hits are shown by `GlobalResults` where the list was, so that a search is
 * not a place of its own: the way out of it is the way back to the list.
 */
export function useGlobalSearch() {
  const control = useContext(GlobalSearchContext)
  const [searching, setSearching] = useState(false)
  const [typed, setTyped] = useState('')
  const [flags, setFlags] = useState({ unread: false, starred: false, attachments: false })
  const [hits, setHits] = useState<SearchHit[]>([])
  const query = useMemo(
    () => withFilter(withFilter(withFilter(typed, UNREAD, flags.unread), STARRED, flags.starred), ATTACHMENT, flags.attachments),
    [typed, flags]
  )

  const close = () => {
    setSearching(false)
    setTyped('')
    setFlags({ unread: false, starred: false, attachments: false })
    setHits([])
  }

  useEffect(() => {
    if (!searching) return undefined
    if (query.trim() === '') {
      setHits([])
      return undefined
    }
    let current = true
    const timer = setTimeout(() => {
      control.run(query).then(
        (found) => current && setHits(found),
        () => current && setHits([])
      )
    }, TYPING_PAUSE_MS)
    return () => {
      current = false
      clearTimeout(timer)
    }
  }, [query, searching, control])

  // The back key closes the search before it does anything else.
  useEffect(() => {
    if (!searching) return undefined
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      close()
      return true
    })
    return () => subscription.remove()
  }, [searching])

  const hero: HeroSearch | undefined = searching
    ? {
        query: typed,
        onChange: setTyped,
        onClose: close,
        placeholder: t('Alle Konten durchsuchen'),
        filters: { ...flags, onToggle: (which) => setFlags((now) => ({ ...now, [which]: !now[which] })) }
      }
    : undefined

  return { active: searching, open: () => setSearching(true), hero, hits, query, typed, openHit: control.open }
}

/** The hits of the search in the head of a list, where the list was: by time, as a list shows its messages, with the account and the folder of each. */
export function GlobalResults(props: { search: ReturnType<typeof useGlobalSearch>; showPreview: boolean }) {
  const styles = useStyles()
  const { hits, query } = props.search
  const { entries, toggle } = useGroupedEntries(hits, (hit) => hit.dateMs)
  return (
    <FlatList
      data={entries}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.listBottom}
      keyExtractor={(entry) => (entry.kind === 'heading' ? `h:${entry.key}` : `${entry.item.folderId}:${entry.item.uid}`)}
      ListEmptyComponent={<Text style={[styles.hint, styles.bleedPad]}>{query.trim() === '' ? t(SEARCH_HELP) : t('Nichts gefunden.')}</Text>}
      renderItem={({ item: entry }) => {
        if (entry.kind === 'heading') return <GroupHeading label={entry.label} count={entry.count} folded={entry.folded} onToggle={() => toggle(entry.key)} />
        const hit = entry.item
        return (
          <MessageRow
            bleed
            message={hit}
            folderId={hit.folderId}
            sender={hit.sender}
            showPreview={props.showPreview}
            account={`${hit.accountName}, ${folderLabel(hit.folder)}`}
            accountColor={hit.accountColor}
            onPress={() => props.search.openHit(hit)}
          />
        )
      }}
    />
  )
}
