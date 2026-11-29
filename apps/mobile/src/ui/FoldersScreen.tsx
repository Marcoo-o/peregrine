import { useMemo, useRef, useState } from 'react'
import { Animated, FlatList, Pressable, Text, View } from 'react-native'
import type { FoldersState } from '../app/screens'
import { buildFolderTree, visibleRows } from '../folderTree'
import type { Folder } from '../folders'
import { ActionBar } from './ActionBar'
import { ActionSheet } from './ActionSheet'
import { ConfirmDialog } from './ConfirmDialog'
import { useDrawer } from './drawer'
import { folderIconName } from './folderIcon'
import { folderLabel } from './folderLabel'
import { ListHero } from './ListHero'
import { ListRow } from './ListRow'
import { useStyles } from './useStyles'
import { t, tn } from '../i18n'

export function FoldersScreen(props: {
  state: FoldersState
  onOpen: (folder: Folder) => void
  onSearch: () => void
  onSettings: () => void
  onRemove: () => void
  onEdit: () => void
  onNewFolder: () => void
  /** What can be done to one folder: a long press on it. */
  onFolderTools: (folder: Folder) => void
  onSenders: () => void
  onConnect: () => void
  onCompose: () => void
}) {
  const styles = useStyles()
  const drawer = useDrawer()
  const scrollY = useRef(new Animated.Value(0)).current
  const { account, folders, unread, offline } = props.state
  // The paths of the folders that are closed. Folders start open, so that nothing is hidden that has not been closed.
  const [closed, setClosed] = useState<ReadonlySet<string>>(new Set())
  const [confirmingRemove, setConfirmingRemove] = useState(false)
  const [menu, setMenu] = useState(false)
  const rows = useMemo(() => visibleRows(buildFolderTree(folders), closed, unread), [folders, closed, unread])
  const nested = rows.some((row) => row.expanded !== null)
  const unreadTotal = Object.values(unread).reduce((sum, count) => sum + count, 0)

  const toggle = (path: string) =>
    setClosed((current) => {
      const next = new Set(current)
      if (!next.delete(path)) next.add(path)
      return next
    })

  return (
    <View style={styles.fill}>
      <ListHero
        title={account.displayName}
        subtitle={unreadTotal > 0 ? t('{count} ungelesen', { count: unreadTotal }) : tn(folders.length, '{count} Ordner', '{count} Ordner')}
        scrollY={scrollY}
        onMenu={drawer.open}
        onSearch={props.onSearch}
        extra={{ icon: 'more', label: t('Konto'), onPress: () => setMenu(true) }}
      />
      {offline ? (
        // One line: what is the matter, in words, and the way to try again. What the system wrote after it, in brackets, is for the log and not for this page.
        <View style={[styles.status, styles.bleedPad, styles.offlineLine]}>
          <Text style={[styles.statusProblem, styles.fill, { marginTop: 0 }]} numberOfLines={2}>
            {offline.replace(/\s*\(.*\)\s*$/s, '')}
          </Text>
          <Pressable accessibilityRole="button" hitSlop={8} onPress={props.onConnect}>
            <Text style={styles.link}>{t('Erneut verbinden')}</Text>
          </Pressable>
        </View>
      ) : null}
      <FlatList
        data={rows}
        contentContainerStyle={[styles.listBottom, styles.bleedPad]}
        onScroll={(event) => scrollY.setValue(event.nativeEvent.contentOffset.y)}
        scrollEventThrottle={16}
        keyExtractor={(row) => row.node.path}
        renderItem={({ item }) => {
          const { node } = item
          return (
            <ListRow
              title={node.folder ? folderLabel(node.folder) : node.label}
              icon={node.folder ? folderIconName(node.folder) : 'folder'}
              count={item.count}
              depth={item.depth}
              // Room for the button is made for every row when any has one, so that the names line up.
              expanded={nested ? item.expanded : undefined}
              onToggle={() => toggle(node.path)}
              // A name that only holds others has nothing to open: it opens and closes.
              onPress={() => (node.folder ? props.onOpen(node.folder) : toggle(node.path))}
              onLongPress={node.folder ? () => props.onFolderTools(node.folder as Folder) : undefined}
            />
          )
        }}
      />
      <ActionBar context="list" fixed={['compose', 'search', 'settings']} handlers={{ compose: props.onCompose, search: props.onSearch, settings: props.onSettings }} />
      <ActionSheet
        visible={menu}
        actions={[
          { label: t('Ordner anlegen'), onPress: props.onNewFolder },
          { label: t('Absender und Signatur'), onPress: props.onSenders },
          { label: t('Konto bearbeiten'), onPress: props.onEdit },
          { label: t('Konto entfernen'), danger: true, onPress: () => setConfirmingRemove(true) }
        ]}
        onClose={() => setMenu(false)}
      />
      <ConfirmDialog
        visible={confirmingRemove}
        title={t('{displayName} entfernen?', { displayName: account.displayName })}
        text={t('Das Konto, seine gespeicherten Nachrichten und alles, was noch auf eine Verbindung wartet, werden von diesem Gerät gelöscht. Auf dem Mailserver bleibt alles, wie es ist.')}
        answers={[
          { label: t('Abbrechen'), onPress: () => setConfirmingRemove(false) },
          {
            label: t('Konto entfernen'),
            variant: 'danger',
            onPress: () => {
              setConfirmingRemove(false)
              props.onRemove()
            }
          }
        ]}
      />
    </View>
  )
}
