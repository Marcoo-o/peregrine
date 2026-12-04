import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { tagCoverage, type Tag } from '../tags'
import { ActionBar } from './ActionBar'
import { Icon } from './Icon'
import { SnoozeSheet } from './SnoozeSheet'
import { TagSheet } from './TagSheet'
import { useTags } from './tags'
import type { Selection } from './useSelection'
import { useStyles } from './useStyles'
import { useTheme } from './useTheme'
import { t } from '../i18n'

/** The top of a list while messages are chosen, in the accent: the way out of the choice, how many, and choosing all. */
export function SelectionHeader(props: { selection: Selection; total: number }) {
  const styles = useStyles()
  const { colors } = useTheme()
  const insets = useSafeAreaInsets()
  const { selection } = props
  return (
    <View style={[styles.selectionBar, { paddingTop: insets.top + 6 }]}>
      <Pressable accessibilityRole="button" accessibilityLabel={t('Auswahl beenden')} style={styles.iconButton} onPress={selection.clear}>
        <Icon name="close" size={22} color={colors.onAccent} />
      </Pressable>
      <Text accessibilityRole="header" style={styles.selectionTitle}>
        {t('{count} ausgewählt', { count: selection.picked.length })}
      </Text>
      {selection.picked.length < props.total ? (
        <Pressable accessibilityRole="button" style={styles.selectionAction} onPress={selection.chooseAll}>
          <Text style={styles.selectionActionText}>{t('Alle')}</Text>
        </Pressable>
      ) : null}
    </View>
  )
}

/** What can be done to the messages that are chosen, at the bottom, where the thumb is. */
export function SelectionBar(props: {
  selection: Selection
  /** The flags of each message that is chosen, which say which tags they have. */
  flagLists: string[][]
  /** Whether the list is the one of the messages that are put aside, where they are brought back and not put aside. */
  snoozedList?: boolean
  onCreateTag: (name: string, color: string) => Promise<Tag | undefined>
}) {
  const _styles = useStyles()
  const tags = useTags()
  const [tagging, setTagging] = useState(false)
  const [snoozing, setSnoozing] = useState(false)
  const { selection } = props
  return (
    <>
      <SnoozeSheet visible={snoozing} onChoose={(until) => void selection.snooze(until)} onClose={() => setSnoozing(false)} />
      <TagSheet
        visible={tagging}
        tags={tags}
        coverage={(keyword) => tagCoverage(props.flagLists, keyword)}
        onSet={(keyword, on) => void selection.setTag(keyword, on)}
        onCreate={props.onCreateTag}
        onClose={() => setTagging(false)}
      />
      <ActionBar
        context="selection"
        labels={props.snoozedList ? { snooze: t('Zurückholen') } : undefined}
        handlers={{
          read: () => void selection.markRead(true),
          unread: () => void selection.markRead(false),
          star: () => void selection.toggleStar(),
          tag: () => setTagging(true),
          snooze: () => (props.snoozedList ? void selection.snooze(null) : setSnoozing(true)),
          archive: () => void selection.archive(),
          junk: () => void selection.markAsJunk(),
          delete: () => void selection.remove()
        }}
      />
    </>
  )
}
