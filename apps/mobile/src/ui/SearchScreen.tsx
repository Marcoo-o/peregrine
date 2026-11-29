import { useEffect, useState } from 'react'
import { FlatList, Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import type { SearchState } from '../app/screens'
import type { SearchHit } from '../search'
import { folderLabel } from './folderLabel'
import { Button } from './controls'
import { HeroSearchHead } from './ListHero'
import { Chip } from './controls'
import { useTags } from './tags'
import { hasOperator, tagOperator, toggleOperator } from '../searchOperators'
import { GroupHeading } from './GroupHeading'
import { MessageRow } from './MessageRow'
import { useGroupedEntries } from './useGroups'
import { useStyles } from './useStyles'
import { useTheme } from './useTheme'
import { t, tn, msg } from '../i18n'

/** How long typing has to stop before what was typed is searched for, so that a word is not searched for letter by letter. */
const TYPING_PAUSE_MS = 250

const UNREAD = 'ist:ungelesen'
const STARRED = 'ist:markiert'
const ATTACHMENT = 'hat:anhang'

export const SEARCH_HELP = msg(
  'Wörter suchen im Betreff, beim Absender und im Text der Nachrichten, die schon geladen sind. Dazu geht von:, betreff:, hat:anhang, ist:ungelesen, ist:markiert, tag:Name, vor:2026-10-01 und nach:2026-09-01. Mehrere Angaben grenzen weiter ein.'
)

const UNSUPPORTED: Record<SearchState['unsupported'][number], string> = {
  to: msg('Nach Empfängern (an:) lässt sich auf dem Handy noch nicht suchen. Die Suche lief ohne diese Angabe.')
}

/** Looking through the messages that are on the phone, with the syntax of the desktop's search. */
export function SearchScreen(props: {
  state: SearchState
  onSearch: (query: string) => void
  onOpen: (message: SearchHit) => void
  onBack: () => void
  /** Keeps the search, or takes the kept one away. */
  onSave: () => void
  onRemove: () => void
  /** Gives the kept search a name. */
  onRename: (name: string) => void
}) {
  const styles = useStyles()
  const { colors } = useTheme()
  const tags = useTags()
  const { query, messages, unsupported, saved, notice } = props.state
  const [typed, setTyped] = useState(query)
  const { entries, toggle } = useGroupedEntries(messages, (message) => message.dateMs)
  const [naming, setNaming] = useState(false)
  const [called, setCalled] = useState('')

  // What is typed is searched for after a pause. It is not searched for again when it is what is shown already,
  // which it is when the screen has come back from a message.
  useEffect(() => {
    if (typed === query) return undefined
    const timer = setTimeout(() => props.onSearch(typed), TYPING_PAUSE_MS)
    return () => clearTimeout(timer)
  }, [typed, query, props])

  return (
    <View style={styles.fill}>
      <HeroSearchHead
        autoFocus={query === ''}
        back={{ label: t('Zurück'), onPress: props.onBack }}
        search={{
          query: typed,
          onChange: setTyped,
          onClose: props.onBack,
          placeholder: t('Suchen'),
          filters: {
            unread: hasOperator(typed, UNREAD),
            starred: hasOperator(typed, STARRED),
            attachments: hasOperator(typed, ATTACHMENT),
            onToggle: (which) => setTyped((now) => toggleOperator(now, { unread: UNREAD, starred: STARRED, attachments: ATTACHMENT }[which]))
          }
        }}
      />
      <View style={[styles.fill, styles.bleedPad, { paddingTop: 8 }]}>
        {tags.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.filters}>
            {tags.map((tag) => (
              <Chip
                key={tag.id}
                label={tag.name}
                dot={tag.color}
                active={hasOperator(typed, tagOperator(tag.name))}
                onPress={() => setTyped((now) => toggleOperator(now, tagOperator(tag.name)))}
              />
            ))}
          </ScrollView>
        ) : null}
        {query.trim() !== '' ? (
          <View style={styles.resultsLine}>
            <Text style={[styles.hint, styles.fill]}>{tn(messages.length, '{count} Treffer', '{count} Treffer')}</Text>
            {saved ? null : (
              <Pressable accessibilityRole="button" hitSlop={8} onPress={props.onSave}>
                <Text style={styles.link}>{t('Suche in der Seitenleiste behalten')}</Text>
              </Pressable>
            )}
          </View>
        ) : null}
      {query.trim() !== '' ? (
        saved ? (
          <>
            <Button label={t('Aus der Seitenleiste entfernen')} variant="secondary" onPress={props.onRemove} />
            {naming ? (
              <>
                <TextInput
                  autoFocus
                  placeholder={t('Name in der Seitenleiste')}
                  placeholderTextColor={colors.muted}
                  style={styles.input}
                  value={called}
                  onChangeText={setCalled}
                  onSubmitEditing={() => {
                    props.onRename(called)
                    setNaming(false)
                  }}
                />
                <Button
                  label={t('Name speichern')}
                  variant="secondary"
                  onPress={() => {
                    props.onRename(called)
                    setNaming(false)
                  }}
                />
              </>
            ) : (
              <Button
                label={t('Umbenennen')}
                variant="secondary"
                onPress={() => {
                  setCalled(saved.name)
                  setNaming(true)
                }}
              />
            )}
          </>
        ) : null
      ) : null}
      {notice ? <Text style={styles.hint}>{notice}</Text> : null}
      {unsupported.map((field) => (
        <Text key={field} style={styles.hint}>
          {t(UNSUPPORTED[field])}
        </Text>
      ))}
      <FlatList
        data={entries}
        keyboardShouldPersistTaps="handled"
        keyExtractor={(entry) => (entry.kind === 'heading' ? `h:${entry.key}` : `${entry.item.folderId}:${entry.item.uid}`)}
        ListEmptyComponent={
          <Text style={styles.hint}>{query.trim() === '' ? t(SEARCH_HELP) : t('Nichts gefunden.')}</Text>
        }
        renderItem={({ item: entry }) => {
          if (entry.kind === 'heading') return <GroupHeading label={entry.label} count={entry.count} folded={entry.folded} onToggle={() => toggle(entry.key)} />
          const item = entry.item
          return (
            <MessageRow
              bleed
              message={item}
              folderId={item.folderId}
              sender={item.sender}
              showPreview={props.state.showPreview}
              account={`${item.accountName}, ${folderLabel(item.folder)}`}
              accountColor={item.accountColor}
              pendingNote={item.pendingMoveTo ? t('wird verschoben, sobald es geht') : undefined}
              onPress={() => props.onOpen(item)}
            />
          )
        }}
      />
      </View>
    </View>
  )
}
