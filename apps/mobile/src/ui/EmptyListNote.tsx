import { Pressable, Text, View } from 'react-native'
import { Icon } from './Icon'
import { useStyles } from './useStyles'
import { useTheme } from './useTheme'
import { t } from '../i18n'

/**
 * What a list says when it shows nothing: that the folder is empty, or that nothing is left of it after the search and the filters, with the way to widen it
 * again. Nothing while the messages are still being fetched, which the list's own spinner says.
 */
export function EmptyListNote(props: { busy: boolean; total: number; narrowed?: boolean; onReset?: () => void }) {
  const styles = useStyles()
  const { colors } = useTheme()
  if (props.busy && props.total === 0) return null
  const narrowed = props.total > 0 && props.narrowed === true
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Icon name={narrowed ? 'search' : 'inbox'} size={36} color={colors.accent} />
      </View>
      <Text accessibilityRole="header" style={styles.emptyTitle}>
        {narrowed ? t('Nichts passt.') : t('Hier ist nichts.')}
      </Text>
      <Text style={styles.emptyText}>{narrowed ? t('Zur Suche und den Filtern gibt es keine Nachricht.') : t('Dieser Ordner ist leer.')}</Text>
      {narrowed && props.onReset ? (
        <Pressable accessibilityRole="button" style={styles.buttonSecondary} onPress={props.onReset}>
          <Text style={styles.buttonTextSecondary}>{t('Zurücksetzen')}</Text>
        </Pressable>
      ) : null}
    </View>
  )
}
