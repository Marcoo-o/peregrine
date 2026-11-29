import { Pressable, Text } from 'react-native'
import { Icon } from './Icon'
import { useStyles } from './useStyles'
import { useTheme } from './useTheme'

/** The heading of a part of time of a list: what it is, how many messages it has, and the way to fold it away or to open it again. */
export function GroupHeading(props: { label: string; count: number; folded: boolean; onToggle: () => void }) {
  const styles = useStyles()
  const { colors } = useTheme()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${props.label}, ${props.count}`}
      accessibilityState={{ expanded: !props.folded }}
      style={styles.groupHeading}
      onPress={props.onToggle}
    >
      <Icon name={props.folded ? 'chevronRight' : 'chevronDown'} size={18} color={colors.muted} />
      <Text style={styles.groupLabel}>{props.label}</Text>
      <Text style={styles.groupCount}>{props.count}</Text>
    </Pressable>
  )
}
