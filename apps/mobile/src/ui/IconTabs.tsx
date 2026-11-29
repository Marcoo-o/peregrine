import { Pressable, Text, View } from 'react-native'
import { Icon, type IconName } from './Icon'
import { useStyles } from './useStyles'
import { useTheme } from './useTheme'

export interface TabItem {
  key: string
  icon: IconName
  label: string
}

/**
 * One row of tabs, a picture each, so that every one is in reach at once: the one that is open says its name and how many of its messages are not read, and is
 * underlined. Nothing is open when `current` is none of them, which is the case in a folder of the user's own.
 */
export function IconTabs(props: { tabs: TabItem[]; current: string | null; unread: number; onChoose: (key: string) => void }) {
  const styles = useStyles()
  const { colors } = useTheme()
  return (
    <View accessibilityRole="tablist" style={styles.roleTabs}>
      {props.tabs.map((tab) => {
        const on = tab.key === props.current
        return (
          <Pressable
            key={tab.key}
            accessibilityRole="tab"
            accessibilityLabel={tab.label}
            accessibilityState={{ selected: on }}
            style={[styles.roleTab, on && styles.roleTabOn]}
            onPress={() => (on ? undefined : props.onChoose(tab.key))}
          >
            <Icon name={tab.icon} size={22} color={on ? colors.accent : colors.muted} />
            {on ? (
              <Text style={styles.roleTabText} numberOfLines={1}>
                {tab.label}
              </Text>
            ) : null}
            {on && props.unread > 0 ? <Text style={styles.countOn}>{props.unread}</Text> : null}
          </Pressable>
        )
      })}
    </View>
  )
}
