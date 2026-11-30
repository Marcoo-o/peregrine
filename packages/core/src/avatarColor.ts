import type { StyleName } from './colourWorlds'

/**
 * The colours of the pictures of people who have none of their own: each colour world keeps them in its own family of colours (a hue and how far it ranges around it),
 * so that a list is of one piece, and a person has the same colour wherever they are. The lightness is low enough for white initials to be read on any hue.
 */
export const STYLE_AVATARS: Record<StyleName, { hue: number; span: number; saturation: number }> = {
  lagune: { hue: 170, span: 40, saturation: 45 },
  tinte: { hue: 215, span: 40, saturation: 35 },
  beerenglut: { hue: 335, span: 40, saturation: 50 },
  abendhimmel: { hue: 215, span: 40, saturation: 50 },
  nebel: { hue: 190, span: 30, saturation: 25 },
  waldlicht: { hue: 105, span: 50, saturation: 40 }
}

const LIGHTNESS = 30

/** A number from 0 to 359 that a text always has the same of. */
export function hueOf(text: string): number {
  let hue = 0
  for (const character of text) hue = (hue * 31 + character.charCodeAt(0)) % 360
  return hue
}

function hslToHex(hue: number, saturation: number, lightness: number): string {
  const s = saturation / 100
  const l = lightness / 100
  const k = (n: number): number => (n + hue / 30) % 12
  const a = s * Math.min(l, 1 - l)
  const channel = (n: number): string =>
    Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1))))
      .toString(16)
      .padStart(2, '0')
  return `#${channel(0)}${channel(8)}${channel(4)}`
}

/** The colour of the picture of somebody who has none, in the world the user chose. */
export function avatarColor(name: string, style: StyleName): string {
  const { hue, span, saturation } = STYLE_AVATARS[style]
  return hslToHex((hue + (hueOf(name) % span)) % 360, saturation, LIGHTNESS)
}

/** The letters in the picture: the first of up to two words of a name, or the first of an address. */
export function initialsOf(name: string): string {
  const text = name.trim()
  if (text === '') return '?'
  if (text.includes('@')) return text.charAt(0).toUpperCase()
  const words = text.split(/\s+/).filter((word) => /\p{L}/u.test(word))
  if (words.length === 0) return text.charAt(0).toUpperCase()
  return words
    .slice(0, 2)
    .map((word) => (Array.from(word.replace(/^[^\p{L}]+/u, ''))[0] ?? '').toUpperCase())
    .join('')
}
