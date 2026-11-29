import { useMemo, useRef } from 'react'
import { Animated, FlatList, Pressable, Text, View } from 'react-native'
import type { MessagesState } from '../app/screens'
import type { Folder } from '../folders'
import { NO_FILTER } from '../listFilter'
import { conversationRows } from '../threads'
import type { StoredMessage } from '../messages'
import type { Tag } from '../tags'
import { ActionBar } from './ActionBar'
import { ActiveFilterLine } from './ActiveFilterLine'
import { useDrawer } from './drawer'
import { EmptyListNote } from './EmptyListNote'
import { FilterSheet } from './FilterSheet'
import { ViewSheet } from './ViewSheet'
import { FolderTabs } from './FolderTabs'
import { OlderFooter } from './OlderFooter'
import { folderLabel } from './folderLabel'
import { GroupHeading } from './GroupHeading'
import { unreadIn } from './greeting'
import { Icon } from './Icon'
import { ListHero } from './ListHero'
import { useSort } from './sort'
import { MessageRow } from './MessageRow'
import { SelectionBar, SelectionHeader } from './SelectionBar'
import { SwipeableRow } from './SwipeableRow'
import { useGroupedEntries } from './useGroups'
import { useListControls } from './useListControls'
import { useSelection, type SelectionActions } from './useSelection'
import { useStyles } from './useStyles'
import { useTheme } from './useTheme'
import { t } from '../i18n'

/** What is said about a message whose move waits for a connection: where it is going. */
function pendingNote(message: StoredMessage, folderNames: Record<string, string>): string | undefined {
  if (!message.pendingMoveTo) return undefined
  return t('→ {n}, sobald es geht', { n: folderNames[message.pendingMoveTo] ?? t('anderer Ordner') })
}

export function MessagesScreen(props: {
  state: MessagesState
  actions: SelectionActions
  onRefresh: () => void
  /** Searches all mailboxes for what was typed, which the search of this list leads to. */
  onSearchAll: (query: string) => void
  onSettings: () => void
  onCompose: () => void
  /** Shows another folder of the account, which is what its tabs do. */
  onFolder: (folder: Folder) => void
  onCreateTag: (name: string, color: string) => Promise<Tag | undefined>
  onOpen: (message: StoredMessage) => void
  /** Loads a page of older messages of the folder. */
  onOlder: () => void
  /** Shows the messages of a conversation of the list. */
  onThread: (messages: StoredMessage[]) => void
}) {
  const styles = useStyles()
  const { colors } = useTheme()
  const drawer = useDrawer()
  const scrollY = useRef(new Animated.Value(0)).current
  const { account, folder, folders, messages, showPreview, folderNames, busy, error, hasOlder, loadingOlder } = props.state
  const controls = useListControls(messages)
  const { filter } = controls
  const { sort, conversations } = useSort()
  const listed = useMemo(() => conversationRows(controls.found, filter, sort, conversations), [controls.found, filter, sort, conversations])
  const conversationOf = useMemo(() => new Map(listed.map((row) => [row.message.uid, row])), [listed])
  // What the choice needs of a message: where it is, which the list of one folder does not say of each of them.
  const rows = useMemo(() => listed.map((row) => ({ message: row.message, accountId: account.id, folderId: folder.id, uid: row.message.uid })), [listed, account.id, folder.id])
  const selection = useSelection(rows, props.actions)
  const { entries, toggle } = useGroupedEntries(rows, (row) => row.message.dateMs)
  const unread = unreadIn(messages)

  return (
    <View style={styles.fill}>
      {selection.selecting ? (
        <SelectionHeader selection={selection} total={rows.length} />
      ) : (
        <>
          <ListHero
            title={folderLabel(folder)}
            subtitle={`${account.displayName}${unread > 0 ? `, ${t('{count} ungelesen', { count: unread })}` : ''}`}
            scrollY={scrollY}
            onMenu={drawer.open}
            onSearch={controls.openSearch}
            onSettings={props.onSettings}
            search={controls.searching ? { query: controls.query, onChange: controls.setQuery, onClose: controls.closeSearch, placeholder: t('Suchen in {name}', { name: folderLabel(folder) }) } : undefined}
          />
          <FolderTabs folders={folders} current={folder} unread={unread} onChoose={props.onFolder} />
        </>
      )}
      <ActiveFilterLine names={controls.names} onReset={() => controls.setFilter(NO_FILTER)} />
      {(error && error !== t('Keine Verbindung. Gezeigt wird, was schon geladen ist.')) || selection.notice ? (
        <View style={styles.bleedPad}>
          {error && error !== t('Keine Verbindung. Gezeigt wird, was schon geladen ist.') ? <Text style={styles.error}>{error}</Text> : null}
          {selection.notice ? <Text style={styles.error}>{selection.notice}</Text> : null}
        </View>
      ) : null}
      <FlatList
        data={entries}
        extraData={selection.picked}
        contentContainerStyle={styles.listBottom}
        keyboardShouldPersistTaps="handled"
        keyExtractor={(entry) => (entry.kind === 'heading' ? `h:${entry.key}` : String(entry.item.uid))}
        refreshing={busy}
        onRefresh={props.onRefresh}
        onScroll={(event) => scrollY.setValue(event.nativeEvent.contentOffset.y)}
        scrollEventThrottle={16}
        // Scrolling to the end loads on, but not under a filter or a search: a filter that shows little would load a whole mailbox to fill itself.
        onEndReached={() => (!controls.narrowed && hasOlder && !busy && !loadingOlder ? props.onOlder() : undefined)}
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
        ListFooterComponent={<OlderFooter more={hasOlder} loading={loadingOlder === true} onLoad={props.onOlder} />}
        renderItem={({ item: entry }) => {
          if (entry.kind === 'heading') return <GroupHeading label={entry.label} count={entry.count} folded={entry.folded} onToggle={() => toggle(entry.key)} />
          const item = entry.item
          return (
            <SwipeableRow disabled={selection.selecting} onArchive={() => selection.archiveMessage(item)} onDelete={() => selection.removeMessage(item)}>
              <MessageRow
                bleed
                message={item.message}
                folderId={folder.id}
                sender={item.message.sender}
                showPreview={showPreview}
                pendingNote={pendingNote(item.message, folderNames)}
                choosing={selection.selecting}
                chosen={selection.isChosen(item)}
                count={conversationOf.get(item.uid)?.count}
                conversationUnread={conversationOf.get(item.uid)?.unread}
                onPress={() => {
                  const conversation = conversationOf.get(item.uid)
                  if (selection.selecting) selection.toggle(item)
                  else if (conversation && conversation.count > 1) props.onThread(conversation.messages)
                  else props.onOpen(item.message)
                }}
                onLongPress={() => selection.toggle(item)}
              />
            </SwipeableRow>
          )
        }}
      />
      {selection.selecting ? (
        <SelectionBar selection={selection} flagLists={selection.picked.map((row) => row.message.flags)} onCreateTag={props.onCreateTag} />
      ) : (
        <ActionBar
          context="list"
          handlers={{ compose: props.onCompose, search: controls.openSearch, refresh: props.onRefresh, settings: props.onSettings, filter: () => controls.setFilterOpen(true), view: () => controls.setViewOpen(true) }}
          on={{ filter: controls.names.length > 0 }}
        />
      )}
      <FilterSheet visible={controls.filterOpen} filter={filter} onFilter={controls.setFilter} onClose={() => controls.setFilterOpen(false)} />
      <ViewSheet visible={controls.viewOpen} showPreview={showPreview} onClose={() => controls.setViewOpen(false)} />
    </View>
  )
}
