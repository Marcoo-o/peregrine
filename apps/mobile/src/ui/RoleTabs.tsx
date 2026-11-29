import { Pressable, Text, View } from 'react-native'
import { UNIFIED_ROLES, type UnifiedRole } from '../unified'
import { roleIconName } from './folderIcon'
import { roleLabel } from './folderLabel'
import { Icon } from './Icon'
import { useStyles } from './useStyles'
import { useTheme } from './useTheme'

/**
 * One row of tabs for the lists of all accounts, a picture each, so that every one is in reach at once: the one that is open says its name and how many of
 * its messages are not read, and is underlined.
 */
export function RoleTabs(props: { current: UnifiedRole; unread: number; onChoose: (role: UnifiedRole) => void }) {
  const styles = useStyles()
  const { colors } = useTheme()
  return (
    <View accessibilityRole="tablist" style={styles.roleTabs}>
      {UNIFIED_ROLES.map((role) => {
        const on = role === props.current
        const label = roleLabel(role)
        return (
          <Pressable
            key={role}
            accessibilityRole="tab"
            accessibilityLabel={label}
            accessibilityState={{ selected: on }}
            style={[styles.roleTab, on && styles.roleTabOn]}
            onPress={() => (on ? undefined : props.onChoose(role))}
          >
            <Icon name={roleIconName(role)} size={22} color={on ? colors.accent : colors.muted} />
            {on ? (
              <Text style={styles.roleTabText} numberOfLines={1}>
                {label}
              </Text>
            ) : null}
            {on && props.unread > 0 ? <Text style={styles.countOn}>{props.unread}</Text> : null}
          </Pressable>
        )
      })}
    </View>
  )
}
