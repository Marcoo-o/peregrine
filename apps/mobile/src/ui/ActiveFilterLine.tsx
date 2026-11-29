import { Pressable, Text, View } from 'react-native'
import { useStyles } from './useStyles'
import { t } from '../i18n'

/** The line over a list that is narrowed by filters: which, and the way to take them off. Nothing where no filter is on. */
export function ActiveFilterLine(props: { names: string[]; onReset: () => void }) {
  const styles = useStyles()
  if (props.names.length === 0) return null
  return (
    <View style={styles.activeFilter}>
      <Text style={styles.activeFilterText} numberOfLines={1}>
        {t('Gefiltert: {names}', { names: props.names.join(', ') })}
      </Text>
      <Pressable accessibilityRole="button" accessibilityLabel={t('Filter zurücksetzen')} hitSlop={8} style={styles.activeFilterReset} onPress={props.onReset}>
        <Text style={styles.activeFilterResetText}>{t('Zurücksetzen')}</Text>
      </Pressable>
    </View>
  )
}
