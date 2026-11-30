import { msg } from '../i18n'
import { STYLE_PALETTES } from './stylePalettes'
/**
 * The colours of the screens. They are the colour worlds worked out in the prototypes (`docs/design/prototypes`): each has a light and a dark
 * scheme, and its own head for the lists. The light values have to hold up as text on a light background, the dark ones on a near black one,
 * which is why they are not the same hue at two brightnesses. The test in `theme.test.ts` measures it.
 */
export interface Palette {
  /** The page. */
  background: string
  /** What stands out of the page: fields, buttons, the bar at the top. */
  surface: string
  /** What sits below it: a field that is switched off, the track of a switch. */
  sunken: string
  text: string
  /** What is said in passing: who wrote, when, what a setting means. */
  muted: string
  border: string
  /** The colour of what can be done, and of what is chosen. It can be read as text on the page, so it needs no second colour for links. */
  accent: string
  /** The colour of what is written on the accent. */
  onAccent: string
  /** The accent as a tint, for what is chosen or has something to say. */
  accentSoft: string
  danger: string
  dangerSoft: string
  success: string
  warning: string
}

export type SchemeName = 'light' | 'dark'

/** The head of a list: colours laid over each other (a base running in a direction, and soft patches of colour on it), and what is drawn on it. */
export interface Hero {
  /** The direction of the base in degrees, as CSS counts them: 0 runs up, 90 to the right. */
  angle: number
  /** The colours of the base, from where it starts to where it ends. */
  stops: string[]
  /** Patches of colour on the base: where they are (in percent of the head), their colour and how far they reach (in percent). */
  blobs: Array<{ x: number; y: number; color: string; size: number }>
  /** The colour of the text and the pictures on it, which can be read on the base and on each patch. */
  text: string
  /** The colour of the round fields behind the buttons, which lets the head show through. */
  chip: string
}

/** What a colour world sets for one scheme. */
export interface StyleColors {
  background: string
  surface: string
  text: string
  muted: string
  border: string
  accent: string
  onAccent: string
  accentSoft: string
  hero: Hero
}

export interface Theme {
  scheme: SchemeName
  style: StyleName
  colors: Palette
  hero: Hero
}

/** The colour worlds to choose from. */
export type StyleName = 'lagune' | 'tinte' | 'beerenglut' | 'abendhimmel' | 'nebel' | 'waldlicht'

export const STYLES: readonly StyleName[] = ['lagune', 'tinte', 'beerenglut', 'abendhimmel', 'nebel', 'waldlicht']

/** The names of the worlds as they are shown, which are looked up in the catalog of the language. */
export const STYLE_LABELS: Record<StyleName, string> = {
  lagune: msg('Lagune'),
  tinte: msg('Tinte'),
  beerenglut: msg('Beerenglut'),
  abendhimmel: msg('Abendhimmel'),
  nebel: msg('Nebel'),
  waldlicht: msg('Waldlicht')
}

/** The one a person starts with. */
export const DEFAULT_STYLE: StyleName = 'lagune'

/** `#rrggbb` with an opacity, which React Native reads as `#rrggbbaa`. */
export function withAlpha(hex: string, opacity: number): string {
  const alpha = Math.round(opacity * 255)
  return `${hex}${alpha.toString(16).padStart(2, '0')}`
}

/** Two `#rrggbb` colours mixed, `amount` of the second. */
export function mixColors(first: string, second: string, amount: number): string {
  const channel = (hex: string, index: number): number => parseInt(hex.slice(1 + index * 2, 3 + index * 2), 16)
  return `#${[0, 1, 2]
    .map((index) =>
      Math.round(channel(first, index) + (channel(second, index) - channel(first, index)) * amount)
        .toString(16)
        .padStart(2, '0')
    )
    .join('')}`
}

function build(scheme: SchemeName, styleName: StyleName): Theme {
  const given = STYLE_PALETTES[styleName][scheme]
  const { hero, ...base } = given
  if (scheme === 'dark') {
    return {
      scheme: 'dark',
      style: styleName,
      hero,
      colors: {
        ...base,
        sunken: mixColors(base.background, '#000000', 0.3),
        danger: '#e08080',
        dangerSoft: '#3a2323',
        success: '#7ec89a',
        warning: '#d9a441'
      }
    }
  }
  return {
    scheme: 'light',
    style: styleName,
    hero,
    colors: {
      ...base,
      sunken: mixColors(base.background, '#000000', 0.04),
      danger: '#b23b3b',
      dangerSoft: '#fbeaea',
      success: '#2a7a4f',
      // The desktop's #b0791f is 3.4 to 1 on a light background, which is not enough for text.
      warning: '#926318'
    }
  }
}

const themes = new Map<string, Theme>()

/** The theme for what the system has chosen. It has chosen light when it does not say. */
export function themeFor(scheme: string | null | undefined, style: StyleName = DEFAULT_STYLE): Theme {
  const name: SchemeName = scheme === 'dark' ? 'dark' : 'light'
  const known: StyleName = STYLE_PALETTES[style] ? style : DEFAULT_STYLE
  const key = `${name}:${known}`
  let theme = themes.get(key)
  if (!theme) {
    theme = build(name, known)
    themes.set(key, theme)
  }
  return theme
}

/** The sizes the screens are made of, so that a gap or a corner is the same wherever it is. */
export const SIZE = {
  /** Corners of buttons, fields and banners: rounded squares, not rounded rectangles that tip over into pills. */
  radius: 12,
  /** Corners of what holds other things: a card, a group of settings. */
  card: 16,
  /** The corners of a picture of a person or a company, which is a rounded square too. */
  avatar: 14,
  /** The corners of a small mark such as a tag. */
  tag: 8,
  /** The corners of what comes up from the bottom. */
  sheet: 24,
  /** The least height of anything that is tapped, which is what Android asks for. */
  target: 48,
  gap: 8,
  padding: 16
} as const

/** The colour that stands for a world in a list of them: the middle of the base of its head in light. */
export const STYLE_PREVIEW: Record<StyleName, string> = Object.fromEntries(
  STYLES.map((style) => [style, STYLE_PALETTES[style].light.hero.stops[Math.floor(STYLE_PALETTES[style].light.hero.stops.length / 2)]])
) as Record<StyleName, string>
