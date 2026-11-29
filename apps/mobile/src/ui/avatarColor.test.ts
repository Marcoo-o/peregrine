import { describe, expect, it } from 'vitest'
import { avatarColor, hueOf, initialsOf, STYLE_AVATARS } from './avatarColor'
import { STYLES } from './theme'

/** The relative luminance of a `#rrggbb` colour, as WCAG defines it. */
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

describe('the pictures of people who have none', () => {
  it('gives a person the same colour every time, and different people different ones', () => {
    expect(avatarColor('Dana Ortiz', 'lagune')).toBe(avatarColor('Dana Ortiz', 'lagune'))
    const colours = new Set(
      ['Dana Ortiz', 'Sam Fischer', 'Lena Brandt', 'Jonas Weber', 'Maren Schulz', 'Paketdienst'].map((name) => avatarColor(name, 'lagune'))
    )
    expect(colours.size).toBeGreaterThan(3)
  })

  it('keeps each world to its family of colours', () => {
    for (const style of STYLES) {
      const { hue, span } = STYLE_AVATARS[style]
      const hues = Array.from({ length: 200 }, (_, n) => (hue + (hueOf(`person ${n}`) % span)) % 360)
      expect(Math.max(...hues.map((h) => Math.min((h - hue + 360) % 360, 360)))).toBeLessThan(span)
      expect(avatarColor('x', style)).toMatch(/^#[0-9a-f]{6}$/)
    }
  })

  it('lets white letters be read on every colour it makes, in every world', () => {
    for (const style of STYLES) {
      for (let n = 0; n < 400; n++) {
        const colour = avatarColor(`Absender ${n} ${String.fromCharCode(65 + (n % 26))}`, style)
        expect(1.05 / (luminance(colour) + 0.05), `${style} ${colour}`).toBeGreaterThanOrEqual(4.5)
      }
    }
  })

  it('takes the first letters of up to two words, or the first of an address', () => {
    expect(initialsOf('Dana Ortiz')).toBe('DO')
    expect(initialsOf('Northwind Weekly Digest')).toBe('NW')
    expect(initialsOf('paketdienst')).toBe('P')
    expect(initialsOf('dana@example.net')).toBe('D')
    expect(initialsOf('  ')).toBe('?')
    expect(initialsOf('Ünal Çelik')).toBe('ÜÇ')
    expect(initialsOf('"Müller, Anna"')).toBe('MA')
    expect(initialsOf('123 456')).toBe('1')
  })
})
