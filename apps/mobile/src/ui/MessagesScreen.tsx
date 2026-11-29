import { useMemo, useRef, useState } from 'react'
import { Animated, FlatList, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { MessagesState } from '../app/screens'
import { NO_FILTER } from '../listFilter'
import { conversationRows } from '../threads'
import type { StoredMessage } from '../messages'
import type { Tag } from '../tags'
import { ActionBar } from './ActionBar'
import { useDrawer } from './drawer'
import { EmptyListNote } from './EmptyListNote'
import { OlderFooter } from './OlderFooter'
import { folderLabel } from './folderLabel'
import { GroupHeading } from './GroupHeading'
import { unreadIn } from './greeting'
import { ListHead } from './ListHead'
import { ListHero } from './ListHero'
import { useSort } from './sort'
import { MessageRow } from './MessageRow'
import { SelectionBar, SelectionHeader } from './SelectionBar'
import { SwipeableRow } from './SwipeableRow'
import { useGroupedEntries } from './useGroups'
import { useSelection, type SelectionActions } from './useSelection'
import { useStyles } from './useStyles'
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
  onSearch: () => void
  onSettings: () => void
  onCompose: () => void
  onCreateTag: (name: string, color: string) => Promise<Tag | undefined>
  onOpen: (message: StoredMessage) => void
  /** Loads a page of older messages of the folder. */
  onOlder: () => void
  /** Shows the messages of a conversation of the list. */
  onThread: (messages: StoredMessage[]) => void
}) {
  const styles = useStyles()
  const insets = useSafeAreaInsets()
  const drawer = useDrawer()
  const scrollY = useRef(new Animated.Value(0)).current
  const { account, folder, messages, showPreview, folderNames, busy, error, hasOlder, loadingOlder } = props.state
  const [filter, setFilter] = useState(NO_FILTER)
  const { sort, conversations } = useSort()
  const listed = useMemo(() => conversationRows(messages, filter, sort, conversations), [messages, filter, sort, conversations])
  const conversationOf = useMemo(() => new Map(listed.map((row) => [row.message.uid, row])), [listed])
  // What the choice needs of a message: where it is, which the list of one folder does not say of each of them.
  const rows = useMemo(
    () => listed.map((row) => ({ message: row.message, accountId: account.id, folderId: folder.id, uid: row.message.uid })),
    [listed, account.id, folder.id]
  )
  const selection = useSelection(rows, props.actions)
  const { entries, toggle } = useGroupedEntries(rows, (row) => row.message.dateMs)

  return (
    <View style={styles.fill}>
      {selection.selecting ? (
        <View style={[styles.bleedPad, { paddingTop: insets.top + 8 }]}>
          <SelectionHeader selection={selection} total={rows.length} />
        </View>
      ) : (
        <ListHero
          title={folderLabel(folder)}
          subtitle={`${account.displayName}${unreadIn(messages) > 0 ? `, ${t('{count} ungelesen', { count: unreadIn(messages) })}` : ''}`}
          scrollY={scrollY}
          onMenu={drawer.open}
          onSearch={props.onSearch}
          onSettings={props.onSettings}
        />
      )}
      <View style={styles.bleedPad}>
        <ListHead
          chipsOnly
          title={folderLabel(folder)}
          subtitle={account.displayName}
          total={messages.length}
          shown={rows.length}
          filter={filter}
          onFilter={setFilter}
        />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {selection.notice ? <Text style={styles.error}>{selection.notice}</Text> : null}
      </View>
      <FlatList
        data={entries}
        extraData={selection.picked}
        contentContainerStyle={styles.listBottom}
        keyExtractor={(entry) => (entry.kind === 'heading' ? `h:${entry.key}` : String(entry.item.uid))}
        refreshing={busy}
        onRefresh={props.onRefresh}
        onScroll={(event) => scrollY.setValue(event.nativeEvent.contentOffset.y)}
        scrollEventThrottle={16}
        // Scrolling to the end loads on, but not under a filter: a filter that shows little would load a whole mailbox to fill itself.
        onEndReached={() => (filter === NO_FILTER && hasOlder && !busy && !loadingOlder ? props.onOlder() : undefined)}
        onEndReachedThreshold={0.6}
        ListEmptyComponent={<EmptyListNote busy={busy} total={messages.length} />}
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
        <ActionBar context="list" handlers={{ compose: props.onCompose, search: props.onSearch, refresh: props.onRefresh, settings: props.onSettings }} />
      )}
    </View>
  )
}
