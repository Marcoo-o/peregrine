import { useState } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'
import type { Account } from '../accounts'
import { buildFolderTree, visibleRows } from '../folderTree'
import type { Folder } from '../folders'
import type { SidebarData } from '../sidebar'
import { UNIFIED_ROLES, type UnifiedRole } from '../unified'
import type { Location } from './drawer'
import { folderIconName, roleIconName } from './folderIcon'
import { folderLabel, roleLabel } from './folderLabel'
import { Icon, type IconName } from './Icon'
import { useStyles } from './useStyles'
import { useTheme } from './useTheme'
import { t } from '../i18n'

/** How far a row is moved in for each level it sits below another. */
const INDENT = 18

/** One row of the sidebar: how deep it is, what opens it, its picture, its name, and how many are unread. */
function Row(props: {
  label: string
  icon: IconName
  depth: number
  chosen: boolean
  count: number
  expanded?: boolean | null
  onToggle?: () => void
  onPress: () => void
}) {
  const styles = useStyles()
  const { colors } = useTheme()
  const tone = props.chosen ? colors.accent : colors.muted
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: props.chosen }}
      style={[styles.sidebarRow, props.chosen && styles.sidebarRowChosen, { paddingLeft: 12 + props.depth * INDENT }]}
      onPress={props.onPress}
    >
      {props.expanded !== undefined ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={props.expanded ? t('Zuklappen') : t('Aufklappen')}
          disabled={props.expanded === null}
          hitSlop={8}
          style={styles.expander}
          onPress={props.onToggle}
        >
          {props.expanded === null ? null : <Icon name={props.expanded ? 'chevronDown' : 'chevronRight'} size={14} color={colors.muted} />}
        </Pressable>
      ) : null}
      <Icon name={props.icon} size={18} color={tone} />
      <Text style={[styles.sidebarLabel, props.chosen && styles.sidebarLabelChosen]} numberOfLines={1}>
        {props.label}
      </Text>
      {props.count > 0 ? <Text style={styles.count}>{props.count}</Text> : null}
      {props.chosen ? <Icon name="check" size={18} color={colors.accent} /> : null}
    </Pressable>
  )
}

/** One account in the row that switches between them, with its colour and how many of its messages are not read; the first of them is all. */
function Scope(props: { label: string; color?: string; count: number; chosen: boolean; connected?: boolean; onPress: () => void }) {
  const styles = useStyles()
  const { colors } = useTheme()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={props.connected === undefined ? props.label : `${props.label}, ${props.connected ? t('Verbunden') : t('Nicht verbunden')}`}
      accessibilityState={{ selected: props.chosen }}
      hitSlop={4}
      style={[styles.chip, props.chosen && styles.chipActive]}
      onPress={props.onPress}
    >
      <View style={styles.chipContent}>
        {props.color ? <View style={[styles.tagDot, { backgroundColor: props.color }]} /> : <Icon name="unified" size={16} color={props.chosen ? colors.accent : colors.text} />}
        <Text style={props.chosen ? styles.chipTextActive : styles.chipText}>{props.label}</Text>
        {props.count > 0 ? <Text style={styles.count}>{props.count}</Text> : null}
        {props.connected === false ? <View style={[styles.statusDot, { backgroundColor: colors.warning }]} /> : null}
      </View>
    </Pressable>
  )
}

/**
 * The sidebar, with what the desktop's has: the folders that are one for all accounts, and then every account, with
 * its colour and whether it is connected, and its folders as a tree with their pictures and how many of them are
 * unread. Where the user is, is marked. What is closed is closed here and nowhere else.
 */
export function Sidebar(props: {
  data: SidebarData | null
  location: Location
  /** The accounts that are connected now. */
  connected: string[]
  onUnified: (role: UnifiedRole) => void
  onSearch: (query: string) => void
  onFolder: (account: Account, folder: Folder) => void
  onAccounts: () => void
  onAddAccount: () => void
  onSettings: () => void
  onTasks: () => void
}) {
  const styles = useStyles()
  const { colors } = useTheme()
  // Closed accounts by their id, and closed folders by the id of the account and their path, so that they do not clash.
  const [closed, setClosed] = useState<ReadonlySet<string>>(new Set())
  const toggle = (key: string) =>
    setClosed((current) => {
      const next = new Set(current)
      if (!next.delete(key)) next.add(key)
      return next
    })
  const { data } = props
  // What the folders below are of: all accounts, or one. Where the user is decides it until they pick another.
  const [picked, setPicked] = useState<string | null>(null)
  const ownerId = data?.accounts.find(({ folders }) => folders.some((folder) => folder.id === props.location.folderId))?.account.id
  const scope = picked ?? ownerId ?? 'all'
  const scoped = data?.accounts.find(({ account }) => account.id === scope)

  return (
    <View style={styles.sidebar}>
      <ScrollView contentContainerStyle={{ paddingVertical: 16 }}>
        <Text accessibilityRole="header" style={styles.sidebarTitle}>
          {t('Menü')}
        </Text>
        <Text style={styles.sidebarSection}>{t('Konto')}</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.sidebarScopes}>
          <Scope label={t('Alle')} count={data?.unified.inbox ?? 0} chosen={scope === 'all'} onPress={() => setPicked('all')} />
          {data?.accounts.map(({ account, unread }) => (
            <Scope
              key={account.id}
              label={account.displayName}
              color={account.color}
              connected={props.connected.includes(account.id)}
              count={Object.values(unread).reduce((sum, n) => sum + n, 0)}
              chosen={scope === account.id}
              onPress={() => setPicked(account.id)}
            />
          ))}
        </ScrollView>
        <Text style={styles.sidebarSection}>{t('Ordner')}</Text>
        {scope === 'all'
          ? UNIFIED_ROLES.map((role) => (
              <Row
                key={role}
                label={roleLabel(role)}
                icon={roleIconName(role)}
                depth={0}
                chosen={props.location.role === role}
                count={data?.unified[role] ?? 0}
                onPress={() => props.onUnified(role)}
              />
            ))
          : null}
        {scoped
          ? (() => {
              const { account, folders, unread } = scoped
              const prefix = `${account.id}/`
              const paths = new Set([...closed].filter((key) => key.startsWith(prefix)).map((key) => key.slice(prefix.length)))
              return visibleRows(buildFolderTree(folders), paths, unread).map((row) => (
                <Row
                  key={row.node.path}
                  label={row.node.folder ? folderLabel(row.node.folder) : row.node.label}
                  icon={row.node.folder ? folderIconName(row.node.folder) : 'folder'}
                  depth={row.depth}
                  chosen={row.node.folder !== null && props.location.folderId === row.node.folder.id}
                  count={row.count}
                  expanded={row.expanded}
                  onToggle={() => toggle(prefix + row.node.path)}
                  onPress={() => (row.node.folder ? props.onFolder(account, row.node.folder) : toggle(prefix + row.node.path))}
                />
              ))
            })()
          : null}

        {data && data.tags.length > 0 ? (
          <>
            <Text style={styles.sidebarSection}>{t('Tags')}</Text>
            {data.tags.map(({ tag, count }) => (
              <Pressable
                key={tag.id}
                accessibilityRole="button"
                accessibilityLabel={tag.name}
                style={[styles.sidebarRow, { paddingLeft: 12 }]}
                onPress={() => props.onSearch(`tag:${tag.name.includes(' ') ? `"${tag.name}"` : tag.name}`)}
              >
                <View style={[styles.tagDot, { backgroundColor: tag.color }]} />
                <Text style={styles.sidebarLabel} numberOfLines={1}>
                  {tag.name}
                </Text>
                {count > 0 ? <Text style={styles.count}>{count}</Text> : null}
              </Pressable>
            ))}
          </>
        ) : null}

        {data && data.searches.length > 0 ? (
          <>
            <Text style={styles.sidebarSection}>{t('Suchen')}</Text>
            {data.searches.map((search) => (
              <Row key={search.id} label={search.name} icon="search" depth={0} chosen={false} count={0} onPress={() => props.onSearch(search.query)} />
            ))}
          </>
        ) : null}


        <View style={styles.sidebarDivider} />
        <Row label={t('Aufgaben')} icon="today" depth={0} chosen={false} count={0} onPress={props.onTasks} />
        <Row label={t('Konten')} icon="folder" depth={0} chosen={false} count={0} onPress={props.onAccounts} />
        <Row label={t('Konto hinzufügen')} icon="plus" depth={0} chosen={false} count={0} onPress={props.onAddAccount} />
        <Row label={t('Einstellungen')} icon="settings" depth={0} chosen={false} count={0} onPress={props.onSettings} />
      </ScrollView>
    </View>
  )
}
