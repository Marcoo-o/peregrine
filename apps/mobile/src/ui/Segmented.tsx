import { Pressable, Text, View } from 'react-native'
import { Icon } from './Icon'
import { useStyles } from './useStyles'
import { useTheme } from './useTheme'

/**
 * A choice of a few short things, as one bar with equal parts and the chosen one marked: for what is one of two to four, where a row of pills that wrap would
 * be of different widths and break wherever the screen is narrow. A part has room for two lines, for the words that are long.
 */
export function Segmented<T extends string>(props: { options: ReadonlyArray<{ value: T; label: string }>; value: T; onChange: (value: T) => void }) {
  const styles = useStyles()
  return (
    <View accessibilityRole="radiogroup" style={styles.segmented}>
      {props.options.map((option) => {
        const chosen = option.value === props.value
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: chosen }}
            style={[styles.segment, chosen && styles.segmentChosen]}
            onPress={() => props.onChange(option.value)}
          >
            <Text numberOfLines={2} style={[styles.segmentText, chosen && styles.segmentTextChosen]}>
              {option.label}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}

/** A choice with a colour for each, as tiles in a grid of three: a dot of the colour over the name, the chosen one marked. */
export function ColorGrid<T extends string>(props: {
  options: ReadonlyArray<{ value: T; label: string; color: string }>
  value: T
  onChange: (value: T) => void
}) {
  const styles = useStyles()
  return (
    <View accessibilityRole="radiogroup" style={styles.colorGrid}>
      {props.options.map((option) => {
        const chosen = option.value === props.value
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: chosen }}
            style={[styles.colorTile, chosen && styles.colorTileChosen]}
            onPress={() => props.onChange(option.value)}
          >
            <View style={[styles.colorSwatch, { backgroundColor: option.color }]} />
            <Text numberOfLines={1} style={[styles.segmentText, chosen && styles.segmentTextChosen]}>
              {option.label}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}

/** A choice of several, one to a line with a tick at the end of the chosen one: for what is too many for a bar, such as the orders a list can have. */
export function OptionRows<T extends string>(props: { options: ReadonlyArray<{ value: T; label: string }>; value: T; onChange: (value: T) => void }) {
  const styles = useStyles()
  const { colors } = useTheme()
  return (
    <View accessibilityRole="radiogroup">
      {props.options.map((option) => {
        const chosen = option.value === props.value
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: chosen }}
            style={styles.optionRow}
            onPress={() => props.onChange(option.value)}
          >
            <Text style={[styles.optionText, chosen && styles.optionTextChosen]}>{option.label}</Text>
            {chosen ? <Icon name="check" size={20} color={colors.accent} /> : null}
          </Pressable>
        )
      })}
    </View>
  )
}
