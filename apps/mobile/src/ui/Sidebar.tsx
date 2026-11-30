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
import { accountInitial, onAccountColor } from './accountTile'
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

/**
 * One line of the list that switches between all accounts and one: a tile (in the colour of the account with its first letter, or the picture for all of them),
 * the name and under it the address when it is not what the name says already, how many messages are not read, a warning when it is not connected, and a tick
 * where the list is of this one. They are under each other, so that every account is seen however many there are and however long its name is.
 */
function Scope(props: {
  label: string
  detail?: string
  color?: string
  count: number
  chosen: boolean
  connected?: boolean
  onPress: () => void
}) {
  const styles = useStyles()
  const { colors } = useTheme()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={props.connected === undefined ? props.label : `${props.label}, ${props.connected ? t('Verbunden') : t('Nicht verbunden')}`}
      accessibilityState={{ selected: props.chosen }}
      style={[styles.sidebarRow, styles.scopeRow, props.chosen && styles.sidebarRowChosen]}
      onPress={props.onPress}
    >
      <View style={[styles.scopeTile, { backgroundColor: props.color ?? colors.accentSoft }]}>
        {props.color ? (
          <Text style={[styles.scopeLetter, { color: onAccountColor(props.color) }]}>{accountInitial(props.label)}</Text>
        ) : (
          <Icon name="unified" size={16} color={colors.accent} />
        )}
      </View>
      <View style={[styles.fill, { justifyContent: 'center' }]}>
        <Text style={[styles.sidebarLabel, { flex: 0 }, props.chosen && styles.sidebarLabelChosen]} numberOfLines={1}>
          {props.label}
        </Text>
        {props.detail ? (
          <Text style={styles.scopeDetail} numberOfLines={1}>
            {props.detail}
          </Text>
        ) : null}
      </View>
      {props.connected === false ? <View style={[styles.statusDot, { backgroundColor: colors.warning }]} /> : null}
      {props.count > 0 ? <Text style={styles.count}>{props.count}</Text> : null}
      {props.chosen ? <Icon name="check" size={18} color={colors.accent} /> : null}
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
        <Scope label={t('Alle Konten')} count={data?.unified.inbox ?? 0} chosen={scope === 'all'} onPress={() => setPicked('all')} />
        {data?.accounts.map(({ account, unread }) => (
          <Scope
            key={account.id}
            label={account.displayName}
            detail={account.emailAddress !== account.displayName ? account.emailAddress : undefined}
            color={account.color}
            connected={props.connected.includes(account.id)}
            count={Object.values(unread).reduce((sum, n) => sum + n, 0)}
            chosen={scope === account.id}
            onPress={() => setPicked(account.id)}
          />
        ))}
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
        <Row label={t('Konten')} icon="folder" depth={0} chosen={false} count={0} onPress={props.onAccounts} />
        <Row label={t('Konto hinzufügen')} icon="plus" depth={0} chosen={false} count={0} onPress={props.onAddAccount} />
        <Row label={t('Einstellungen')} icon="settings" depth={0} chosen={false} count={0} onPress={props.onSettings} />
      </ScrollView>
    </View>
  )
}
