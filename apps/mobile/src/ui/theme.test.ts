import { describe, expect, it } from 'vitest'
import { mixColors, STYLES, themeFor, withAlpha, type Palette } from './theme'

/** The relative luminance of a `#rrggbb` colour, as WCAG defines it. */
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** A colour with an opacity (`#rrggbbaa`) laid over a colour without one, as it is seen. */
function over(top: string, under: string): string {
  const alpha = parseInt(top.slice(7, 9) || 'ff', 16) / 255
  const mix = [1, 3, 5].map((start) => Math.round(parseInt(top.slice(start, start + 2), 16) * alpha + parseInt(under.slice(start, start + 2), 16) * (1 - alpha)))
  return `#${mix.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`
}

function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (light + 0.05) / (dark + 0.05)
}

/** What is read, on what it is read on. 4.5 is what WCAG asks of text of this size. */
const READABLE: [text: keyof Palette, on: keyof Palette][] = [
  ['text', 'background'],
  ['text', 'surface'],
  ['muted', 'background'],
  ['muted', 'surface'],
  ['accent', 'background'],
  ['accent', 'surface'],
  ['accent', 'accentSoft'],
  ['text', 'accentSoft'],
  ['muted', 'accentSoft'],
  ['onAccent', 'accent'],
  ['danger', 'background'],
  ['danger', 'dangerSoft'],
  ['success', 'background'],
  ['warning', 'background']
]

describe('the colours of the screens', () => {
  for (const style of STYLES) {
    for (const scheme of ['light', 'dark'] as const) {
      const theme = themeFor(scheme, style)
      for (const [text, on] of READABLE) {
        it(`${text} can be read on ${on} in ${style}, ${scheme}`, () => {
          expect(contrast(theme.colors[text], theme.colors[on])).toBeGreaterThanOrEqual(4.5)
        })
      }
      it(`the text of the head can be read on every colour of it in ${style}, ${scheme}`, () => {
        const { hero } = theme
        for (const color of [...hero.stops, ...hero.blobs.map((blob) => blob.color)]) expect(contrast(hero.text, color)).toBeGreaterThanOrEqual(4.5)
      })
    }
  }

  for (const style of STYLES) {
    for (const scheme of ['light', 'dark'] as const) {
      const { hero } = themeFor(scheme, style)
      const behind = [...hero.stops, ...hero.blobs.map((blob) => blob.color)]
      // The picture of a button in the head (the way out, search, settings) is on a chip laid over the head, wherever on the head it is.
      it(`the pictures on the chips of the head can be seen on every colour of the head in ${style}, ${scheme}`, () => {
        for (const color of behind) expect(contrast(hero.text, over(hero.chip, color))).toBeGreaterThanOrEqual(4.5)
      })
    }
  }

  it('is light unless the system says dark', () => {
    expect(themeFor('dark').scheme).toBe('dark')
    expect(themeFor('light').scheme).toBe('light')
    expect(themeFor(null).scheme).toBe('light')
    expect(themeFor(undefined).scheme).toBe('light')
  })

  it('mixes two colours', () => {
    expect(mixColors('#000000', '#ffffff', 0.5)).toBe('#808080')
    expect(mixColors('#102030', '#102030', 0.7)).toBe('#102030')
  })

  it('has the tint of the accent as the accent with an opacity', () => {
    expect(withAlpha('#2f5d9f', 0.12)).toBe('#2f5d9f1f')
    expect(withAlpha('#000000', 1)).toBe('#000000ff')
    expect(withAlpha('#000000', 0)).toBe('#00000000')
  })
})
