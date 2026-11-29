import type { ReactNode } from 'react'
import { Pressable, Text, View, useWindowDimensions } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Icon, type IconName } from './Icon'
import { HeroBackground } from './ListHero'
import { SIZE } from './theme'
import { useStyles } from './useStyles'
import { useTheme } from './useTheme'

/** How tall the head of a screen with something to do is, below the status bar. */
const HEIGHT = 68

/** A button on the right of the head: a picture on a chip of the head, as the way out is. What cannot be done now is dimmed, and does nothing. */
export function HeadButton(props: { icon: IconName; label: string; onPress: () => void; disabled?: boolean }) {
  const { hero } = useTheme()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={props.label}
      accessibilityState={{ disabled: props.disabled === true }}
      disabled={props.disabled}
      onPress={props.onPress}
      style={{ width: SIZE.target, height: SIZE.target, borderRadius: SIZE.avatar, backgroundColor: hero.chip, alignItems: 'center', justifyContent: 'center', opacity: props.disabled ? 0.55 : 1 }}
    >
      <Icon name={props.icon} size={22} color={hero.text} />
    </Pressable>
  )
}

/**
 * The head of a screen that is for one thing (writing a message, reading one): the colours of the world that was chosen, the way out (back, or close) on the left,
 * what the screen is, and room on the right for what is done there. It reaches up under the status bar, as the head of a list does, and is a slimmer one.
 */
export function ScreenHead(props: { title: string; subtitle?: string; leave: { icon: IconName; label: string; onPress: () => void }; children?: ReactNode }) {
  const styles = useStyles()
  const { colors, hero } = useTheme()
  const insets = useSafeAreaInsets()
  const { width } = useWindowDimensions()
  const height = insets.top + HEIGHT
  return (
    <View style={{ height, overflow: 'hidden', backgroundColor: hero.stops[0] }}>
      <HeroBackground hero={hero} width={width} height={height} />
      <View style={{ paddingTop: insets.top + (HEIGHT - SIZE.target) / 2 - 4, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 6 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={props.leave.label}
          onPress={props.leave.onPress}
          style={{ width: SIZE.target, height: SIZE.target, borderRadius: SIZE.avatar, backgroundColor: hero.chip, alignItems: 'center', justifyContent: 'center' }}
        >
          <Icon name={props.leave.icon} size={22} color={hero.text} />
        </Pressable>
        <View style={{ flex: 1, paddingLeft: 8 }}>
          <Text accessibilityRole="header" numberOfLines={1} style={[styles.screenHeadTitle, { color: hero.text }]}>
            {props.title}
          </Text>
          {props.subtitle ? (
            <Text numberOfLines={1} style={[styles.heroSub, { color: hero.text }]}>
              {props.subtitle}
            </Text>
          ) : null}
        </View>
        {props.children}
      </View>
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 10, backgroundColor: colors.background, borderTopLeftRadius: SIZE.sheet, borderTopRightRadius: SIZE.sheet }} />
    </View>
  )
}
