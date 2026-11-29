import { useMemo, useRef } from 'react'
import { Animated, FlatList, Pressable, Text, View } from 'react-native'
import type { UnifiedState } from '../app/screens'
import { NO_FILTER } from '../listFilter'
import { conversationRows } from '../threads'
import type { Tag } from '../tags'
import type { UnifiedMessage, UnifiedRole } from '../unified'
import { ActionBar } from './ActionBar'
import { ActiveFilterLine } from './ActiveFilterLine'
import { useDrawer } from './drawer'
import { EmptyListNote } from './EmptyListNote'
import { FilterSheet } from './FilterSheet'
import { ViewSheet } from './ViewSheet'
import { OlderFooter } from './OlderFooter'
import { roleLabel } from './folderLabel'
import { GroupHeading } from './GroupHeading'
import { greetingFor, unreadIn, unreadText } from './greeting'
import { Icon } from './Icon'
import { ListHero } from './ListHero'
import { useSort } from './sort'
import { MessageRow } from './MessageRow'
import { RoleTabs } from './RoleTabs'
import { SelectionBar, SelectionHeader } from './SelectionBar'
import { backAtText } from './snoozeText'
import { SwipeableRow } from './SwipeableRow'
import { useGroupedEntries } from './useGroups'
import { useListControls } from './useListControls'
import { useSelection, type SelectionActions } from './useSelection'
import { useStyles } from './useStyles'
import { useTheme } from './useTheme'
import { t } from '../i18n'

/** The folders of one role of all accounts in one list, newest first, each message marked with its account. */
export function UnifiedScreen(props: {
  state: UnifiedState
  actions: SelectionActions
  onRefresh: () => void
  /** Searches all mailboxes for what was typed, which the search of this list leads to. */
  onSearchAll: (query: string) => void
  onSettings: () => void
  onCompose: () => void
  onRole: (role: UnifiedRole) => void
  onCreateTag: (name: string, color: string) => Promise<Tag | undefined>
  onOpen: (message: UnifiedMessage) => void
  /** Shows the messages of a conversation of the list. */
  onThread: (messages: UnifiedMessage[]) => void
  /** Shows older messages, loading them where the phone has no more. */
  onOlder: () => void
}) {
  const styles = useStyles()
  const { colors } = useTheme()
  const drawer = useDrawer()
  const scrollY = useRef(new Animated.Value(0)).current
  const { role, messages, busy, problems, more, loadingMore } = props.state
  const controls = useListControls(messages)
  const { filter } = controls
  const { sort, conversations } = useSort()
  const listed = useMemo(() => conversationRows(controls.found, filter, sort, conversations), [controls.found, filter, sort, conversations])
  const conversationOf = useMemo(() => new Map(listed.map((row) => [`${row.message.folderId}:${row.message.uid}`, row])), [listed])
  const shown = useMemo(() => listed.map((row) => row.message), [listed])
  const selection = useSelection(shown, props.actions)
  const { entries, toggle } = useGroupedEntries(shown, (message) => message.dateMs)
  const unread = unreadIn(messages)

  return (
    <View style={styles.fill}>
      {selection.selecting ? (
        <SelectionHeader selection={selection} total={shown.length} />
      ) : (
        <>
          <ListHero
            title={role === 'inbox' ? greetingFor(new Date().getHours()) : roleLabel(role)}
            subtitle={role === 'inbox' ? unreadText(unread) : t('Alle Konten')}
            scrollY={scrollY}
            onMenu={drawer.open}
            onSearch={controls.openSearch}
            onSettings={props.onSettings}
            search={controls.searching ? { query: controls.query, onChange: controls.setQuery, onClose: controls.closeSearch, placeholder: t('Suchen in {name}', { name: roleLabel(role) }) } : undefined}
          />
          <RoleTabs current={role} unread={unread} onChoose={props.onRole} />
        </>
      )}
      <ActiveFilterLine names={controls.names} onReset={() => controls.setFilter(NO_FILTER)} />
      {problems.length > 0 || selection.notice ? (
        <View style={styles.bleedPad}>
          {problems.map((problem) => (
            <Text key={problem.accountId} style={styles.error}>
              {problem.accountName}: {problem.error}
            </Text>
          ))}
          {selection.notice ? <Text style={styles.error}>{selection.notice}</Text> : null}
        </View>
      ) : null}
      <FlatList
        data={entries}
        extraData={selection.picked}
        contentContainerStyle={styles.listBottom}
        keyboardShouldPersistTaps="handled"
        keyExtractor={(entry) => (entry.kind === 'heading' ? `h:${entry.key}` : `${entry.item.folderId}:${entry.item.uid}`)}
        refreshing={busy}
        onRefresh={props.onRefresh}
        onScroll={(event) => scrollY.setValue(event.nativeEvent.contentOffset.y)}
        scrollEventThrottle={16}
        onEndReached={() => (!controls.narrowed && more && !busy && !loadingMore ? props.onOlder() : undefined)}
        onEndReachedThreshold={0.6}
        ListHeaderComponent={
          controls.query.trim() !== '' ? (
            <Pressable accessibilityRole="button" style={styles.searchAll} onPress={() => props.onSearchAll(controls.query)}>
              <Icon name="search" size={20} color={colors.accent} />
              <Text style={styles.searchAllText} numberOfLines={1}>
                {t('In allen Postfächern suchen: „{query}“', { query: controls.query.trim() })}
              </Text>
            </Pressable>
          ) : undefined
        }
        ListEmptyComponent={<EmptyListNote busy={busy} total={messages.length} narrowed={controls.narrowed} onReset={controls.reset} />}
        ListFooterComponent={<OlderFooter more={more} loading={loadingMore === true} onLoad={props.onOlder} />}
        renderItem={({ item: entry }) => {
          if (entry.kind === 'heading') return <GroupHeading label={entry.label} count={entry.count} folded={entry.folded} onToggle={() => toggle(entry.key)} />
          const item = entry.item
          return (
            <SwipeableRow disabled={selection.selecting} onArchive={() => selection.archiveMessage(item)} onDelete={() => selection.removeMessage(item)}>
              <MessageRow
                bleed
                message={item}
                folderId={item.folderId}
                sender={item.sender}
                showPreview={props.state.showPreview}
                account={item.accountName}
                accountColor={item.accountColor}
                pendingNote={item.pendingMoveTo ? t('wird verschoben, sobald es geht') : role === 'snoozed' && item.snoozedUntil !== null ? backAtText(item.snoozedUntil) : undefined}
                choosing={selection.selecting}
                chosen={selection.isChosen(item)}
                count={conversationOf.get(`${item.folderId}:${item.uid}`)?.count}
                conversationUnread={conversationOf.get(`${item.folderId}:${item.uid}`)?.unread}
                onPress={() => {
                  const conversation = conversationOf.get(`${item.folderId}:${item.uid}`)
                  if (selection.selecting) selection.toggle(item)
                  else if (conversation && conversation.count > 1) props.onThread(conversation.messages)
                  else props.onOpen(item)
                }}
                onLongPress={() => selection.toggle(item)}
              />
            </SwipeableRow>
          )
        }}
      />
      {selection.selecting ? (
        <SelectionBar selection={selection} snoozedList={role === 'snoozed'} flagLists={selection.picked.map((message) => message.flags)} onCreateTag={props.onCreateTag} />
      ) : (
        <ActionBar
          context="list"
          handlers={{ compose: props.onCompose, search: controls.openSearch, refresh: props.onRefresh, settings: props.onSettings, filter: () => controls.setFilterOpen(true), view: () => controls.setViewOpen(true) }}
          on={{ filter: controls.names.length > 0 }}
        />
      )}
      <FilterSheet visible={controls.filterOpen} filter={filter} onFilter={controls.setFilter} onClose={() => controls.setFilterOpen(false)} />
      <ViewSheet visible={controls.viewOpen} showPreview={props.state.showPreview} onClose={() => controls.setViewOpen(false)} />
    </View>
  )
}
