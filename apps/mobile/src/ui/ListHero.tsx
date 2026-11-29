import { useId, type ReactNode } from 'react'
import { Animated, Pressable, Text, TextInput, View, useWindowDimensions } from 'react-native'
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { FONT } from './fonts'
import { Icon, type IconName } from './Icon'
import { SIZE, withAlpha, type Hero } from './theme'
import { useStyles } from './useStyles'
import { useTheme } from './useTheme'
import { msg, t } from '../i18n'

/** How tall the head is below the status bar when it is whole, and when it has given way to the list. The last stretch is the page's own colour, with its rounded corners. */
export const HERO_FULL = 98
export const HERO_SMALL = 62
const EDGE = 14

/** The base of a head as a gradient along the direction that CSS names with an angle: 0 is up, 90 is to the right. */
export function gradientLine(angle: number): { x1: number; y1: number; x2: number; y2: number } {
  const radians = (angle * Math.PI) / 180
  const dx = Math.sin(radians)
  const dy = -Math.cos(radians)
  return { x1: 0.5 - dx / 2, y1: 0.5 - dy / 2, x2: 0.5 + dx / 2, y2: 0.5 + dy / 2 }
}

/** How far a patch of colour reaches, in points: its size is a share of the way to the corner of the head that is farthest from its centre. */
export function patchRadius(blob: { x: number; y: number; size: number }, width: number, height: number): number {
  const cx = (blob.x / 100) * width
  const cy = (blob.y / 100) * height
  const farthest = Math.max(Math.hypot(cx, cy), Math.hypot(width - cx, cy), Math.hypot(cx, height - cy), Math.hypot(width - cx, height - cy))
  return (blob.size / 100) * farthest
}

/** The colours laid over each other: a base, and soft patches that fade into it. */
export function HeroBackground(props: { hero: Hero; width: number; height: number }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '')
  const { hero, width, height } = props
  const line = gradientLine(hero.angle)
  return (
    <Svg width={width} height={height} style={{ position: 'absolute', top: 0, left: 0 }} pointerEvents="none">
      <Defs>
        <LinearGradient id={`base${id}`} x1={line.x1} y1={line.y1} x2={line.x2} y2={line.y2}>
          {hero.stops.map((color, index) => (
            <Stop key={index} offset={hero.stops.length === 1 ? 0 : index / (hero.stops.length - 1)} stopColor={color} />
          ))}
        </LinearGradient>
        {hero.blobs.map((blob, index) => (
          <RadialGradient key={index} id={`blob${id}${index}`} cx={(blob.x / 100) * width} cy={(blob.y / 100) * height} r={patchRadius(blob, width, height)} gradientUnits="userSpaceOnUse">
            <Stop offset={0} stopColor={blob.color} stopOpacity={1} />
            <Stop offset={1} stopColor={blob.color} stopOpacity={0} />
          </RadialGradient>
        ))}
      </Defs>
      <Rect x={0} y={0} width={width} height={height} fill={`url(#base${id})`} />
      {hero.blobs.map((_, index) => (
        <Rect key={index} x={0} y={0} width={width} height={height} fill={`url(#blob${id}${index})`} />
      ))}
    </Svg>
  )
}

/** A card in the colours of the head, with rounded corners: what a page of settings opens with. */
export function HeroCard(props: { children: ReactNode }) {
  const { hero } = useTheme()
  const { width } = useWindowDimensions()
  const inner = width - 2 * SIZE.padding
  return (
    <View style={{ borderRadius: SIZE.card + 4, overflow: 'hidden', marginTop: SIZE.gap, backgroundColor: hero.stops[0] }}>
      <HeroBackground hero={hero} width={inner} height={96} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, minHeight: 96 }}>{props.children}</View>
    </View>
  )
}

function HeroButton(props: { name: IconName; label: string; color: string; chip: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={props.label}
      onPress={props.onPress}
      style={{ width: SIZE.target, height: SIZE.target, borderRadius: SIZE.avatar, backgroundColor: props.chip, alignItems: 'center', justifyContent: 'center' }}
    >
      <Icon name={props.name} size={22} color={props.color} />
    </Pressable>
  )
}

/** The search of a list, in the head: what is typed, the way to change it, and the way to close the search. */
export interface HeroSearch {
  query: string
  onChange: (query: string) => void
  onClose: () => void
  placeholder: string
  /** The three filters under the field, each on or off, and what a tap on one does. */
  filters?: { unread: boolean; starred: boolean; attachments: boolean; onToggle: (which: 'unread' | 'starred' | 'attachments') => void }
}

const FILTER_BUTTONS: ReadonlyArray<{ which: 'unread' | 'starred' | 'attachments'; icon: IconName; label: string }> = [
  { which: 'unread', icon: 'unread', label: msg('Ungelesen') },
  { which: 'starred', icon: 'star', label: msg('Markiert') },
  { which: 'attachments', icon: 'attachment', label: msg('Anhänge') }
]

/** How tall the head is below the status bar while it holds the search: the field, and the filters under it when there are any. */
export const searchHeight = (top: number, filters: boolean): number => top + 14 + SIZE.target + (filters ? 10 + 40 : 0) + EDGE + 6

/**
 * The head while it holds a search: the field with the way to close it (or a button of the caller's, to go back), and three buttons under it for what to show: the
 * unread, the marked and the ones with a file. They are outlined in the colour of the text of the head, and the ones that are on are ticked and have a full outline.
 */
export function HeroSearchHead(props: { search: HeroSearch; back?: { label: string; onPress: () => void }; autoFocus?: boolean }) {
  const { colors, hero } = useTheme()
  const insets = useSafeAreaInsets()
  const { width } = useWindowDimensions()
  const { search } = props
  const height = searchHeight(insets.top, search.filters !== undefined)
  return (
    <View style={{ height, overflow: 'hidden', backgroundColor: hero.stops[0] }}>
      <HeroBackground hero={hero} width={width} height={height} />
      <View style={{ paddingTop: insets.top + 14, paddingHorizontal: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
          {props.back ? <HeroButton name="back" label={props.back.label} color={hero.text} chip={hero.chip} onPress={props.back.onPress} /> : null}
          <View
            style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, height: SIZE.target, paddingHorizontal: 14, marginLeft: props.back ? 6 : 6, borderRadius: SIZE.card, backgroundColor: colors.surface }}
          >
            <Icon name="search" size={20} color={colors.muted} />
            <TextInput
              autoFocus={props.autoFocus ?? true}
              accessibilityLabel={t('Diese Liste durchsuchen')}
              placeholder={search.placeholder}
              placeholderTextColor={colors.muted}
              returnKeyType="search"
              autoCapitalize="none"
              autoCorrect={false}
              value={search.query}
              onChangeText={search.onChange}
              style={{ flex: 1, color: colors.text, fontFamily: FONT.regular, fontSize: 16, paddingVertical: 0 }}
            />
          </View>
          {props.back ? null : (
            <Pressable accessibilityRole="button" onPress={search.onClose} style={{ minHeight: SIZE.target, justifyContent: 'center', paddingHorizontal: 12 }}>
              <Text style={{ color: hero.text, fontFamily: FONT.extrabold, fontSize: 15 }}>{t('Abbrechen')}</Text>
            </Pressable>
          )}
        </View>
        {search.filters ? (
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 10, paddingHorizontal: 6 }}>
            {FILTER_BUTTONS.map((button) => {
              const on = search.filters![button.which]
              return (
                <Pressable
                  key={button.which}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  onPress={() => search.filters!.onToggle(button.which)}
                  style={{
                    flex: 1,
                    height: 40,
                    borderRadius: SIZE.radius,
                    borderWidth: 1.5,
                    borderColor: on ? hero.text : withAlpha(hero.text, 0.4),
                    backgroundColor: on ? withAlpha(hero.text, 0.14) : 'transparent',
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6
                  }}
                >
                  <Icon name={on ? 'check' : button.icon} size={16} color={hero.text} />
                  <Text numberOfLines={1} style={{ color: hero.text, fontFamily: on ? FONT.extrabold : FONT.semibold, fontSize: 13 }}>
                    {t(button.label)}
                  </Text>
                </Pressable>
              )
            })}
          </View>
        ) : null}
      </View>
      <View
        pointerEvents="none"
        style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: EDGE, backgroundColor: colors.background, borderTopLeftRadius: SIZE.sheet, borderTopRightRadius: SIZE.sheet }}
      />
    </View>
  )
}

/**
 * The head of a list: a net of colours of the world that was chosen, with the way to the sidebar, what the list is, and the search and the settings. It is
 * centred between the status bar and the rounded edge of the page below, and gives way to a slimmer one as the list is scrolled, which `scrollY` tells it. While
 * the list is searched the head holds the field for it instead, and the way to close it.
 */
export function ListHero(props: {
  title: string
  subtitle?: string
  scrollY: Animated.Value
  onMenu: () => void
  /** Opens the search, which the head then holds. */
  onSearch: () => void
  onSettings?: () => void
  /** One more button after the search, for what only this list has. */
  extra?: { icon: IconName; label: string; onPress: () => void }
  search?: HeroSearch
}) {
  const styles = useStyles()
  const { colors, hero } = useTheme()
  const insets = useSafeAreaInsets()
  const { width } = useWindowDimensions()
  const full = insets.top + HERO_FULL
  const small = insets.top + HERO_SMALL
  const clamp = { extrapolate: 'clamp' } as const
  const height = props.scrollY.interpolate({ inputRange: [0, 40], outputRange: [full, small], ...clamp })
  const paddingTop = props.scrollY.interpolate({ inputRange: [0, 40], outputRange: [insets.top + 18, insets.top + (HERO_SMALL - EDGE - SIZE.target) / 2], ...clamp })
  const subtitleOpacity = props.scrollY.interpolate({ inputRange: [0, 24], outputRange: [1, 0], ...clamp })
  const { search } = props
  if (search) return <HeroSearchHead search={search} />
  return (
    <Animated.View style={{ height, overflow: 'hidden', backgroundColor: hero.stops[0] }}>
      <HeroBackground hero={hero} width={width} height={full} />
      <Animated.View style={{ paddingTop, flexDirection: 'row', alignItems: 'center', gap: 2, paddingHorizontal: 6 }}>
        {search ? null : (
          <>
            <HeroButton name="menu" label={t('Menü')} color={hero.text} chip={hero.chip} onPress={props.onMenu} />
            <View style={{ flex: 1, paddingLeft: 12 }}>
              <Animated.Text accessibilityRole="header" numberOfLines={1} style={[styles.heroTitle, { color: hero.text }]}>
                {props.title}
              </Animated.Text>
              {props.subtitle ? (
                <Animated.Text numberOfLines={1} style={[styles.heroSub, { color: hero.text, opacity: subtitleOpacity }]}>
                  {props.subtitle}
                </Animated.Text>
              ) : null}
            </View>
            <HeroButton name="search" label={t('Suchen')} color={hero.text} chip={hero.chip} onPress={props.onSearch} />
            {props.extra ? <HeroButton name={props.extra.icon} label={props.extra.label} color={hero.text} chip={hero.chip} onPress={props.extra.onPress} /> : null}
            {props.onSettings ? <HeroButton name="settings" label={t('Einstellungen')} color={hero.text} chip={hero.chip} onPress={props.onSettings} /> : null}
          </>
        )}
      </Animated.View>
      <View
        pointerEvents="none"
        style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: EDGE, backgroundColor: colors.background, borderTopLeftRadius: SIZE.sheet, borderTopRightRadius: SIZE.sheet }}
      />
    </Animated.View>
  )
}
