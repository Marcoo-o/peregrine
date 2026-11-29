import { Modal, Pressable, ScrollView, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { ListFilter } from '../listFilter'
import { NO_FILTER } from '../listFilter'
import { SORT_CHOICES } from '../listSort'
import { Chip } from './controls'
import { OptionRows } from './Segmented'
import { useSort } from './sort'
import { useTags } from './tags'
import { useStyles } from './useStyles'
import { t } from '../i18n'

/**
 * How a list is narrowed and ordered, in a sheet from the bottom that the bar opens: what is shown (unread, starred, with a file, one tag), and in which order. It is the
 * one place for it, so that the list itself carries nothing of it but a line that says what is on.
 */
export function FilterSheet(props: { visible: boolean; filter: ListFilter; onFilter: (filter: ListFilter) => void; onClose: () => void }) {
  const styles = useStyles()
  const { bottom } = useSafeAreaInsets()
  const tags = useTags()
  const { sort, setSort } = useSort()
  const { filter } = props
  const on = filter.unread || filter.starred || filter.attachments || filter.tag !== null
  return (
    <Modal transparent visible={props.visible} animationType="fade" onRequestClose={props.onClose}>
      <Pressable style={styles.sheetBackdrop} onPress={props.onClose}>
        <Pressable style={[styles.sheet, { paddingBottom: 24 + bottom, maxHeight: '90%' }]} onPress={() => undefined}>
          <ScrollView keyboardShouldPersistTaps="handled">
            <Text accessibilityRole="header" style={styles.dialogTitle}>
              {t('Filtern und sortieren')}
            </Text>
            <Text style={styles.section}>{t('Zeigen')}</Text>
            <View style={styles.actions}>
              <Chip label={t('Ungelesen')} icon="unread" active={filter.unread} onPress={() => props.onFilter({ ...filter, unread: !filter.unread })} />
              <Chip label={t('Markiert')} icon="star" active={filter.starred} onPress={() => props.onFilter({ ...filter, starred: !filter.starred })} />
              <Chip label={t('Anhänge')} icon="attachment" active={filter.attachments} onPress={() => props.onFilter({ ...filter, attachments: !filter.attachments })} />
            </View>
            {tags.length > 0 ? (
              <>
                <Text style={styles.section}>{t('Tags')}</Text>
                <View style={styles.actions}>
                  {tags.map((tag) => (
                    <Chip
                      key={tag.id}
                      label={tag.name}
                      dot={tag.color}
                      active={filter.tag === tag.keyword}
                      onPress={() => props.onFilter({ ...filter, tag: filter.tag === tag.keyword ? null : tag.keyword })}
                    />
                  ))}
                </View>
              </>
            ) : null}
            <Text style={styles.section}>{t('Reihenfolge')}</Text>
            <OptionRows
              options={SORT_CHOICES.map((choice) => ({ value: `${choice.sort.field}:${choice.sort.direction}`, label: t(choice.label) }))}
              value={`${sort.field}:${sort.direction}`}
              onChange={(value) => {
                const found = SORT_CHOICES.find((choice) => `${choice.sort.field}:${choice.sort.direction}` === value)
                if (found) setSort(found.sort)
              }}
            />
          </ScrollView>
          {on ? (
            <Pressable accessibilityRole="button" style={styles.buttonSecondary} onPress={() => props.onFilter(NO_FILTER)}>
              <Text style={styles.buttonTextSecondary}>{t('Zurücksetzen')}</Text>
            </Pressable>
          ) : null}
          <Pressable accessibilityRole="button" style={styles.button} onPress={props.onClose}>
            <Text style={styles.buttonText}>{t('Fertig')}</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  )
}
