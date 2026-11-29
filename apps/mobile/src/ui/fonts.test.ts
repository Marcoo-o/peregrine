import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { FONT, fontFor, fonted } from './fonts'

describe('the typeface', () => {
  it('has a family for each weight a style can ask for, and the nearer one for what lies between', () => {
    expect(fontFor(undefined)).toBe(FONT.regular)
    expect(fontFor('normal')).toBe(FONT.regular)
    expect(fontFor('400')).toBe(FONT.regular)
    expect(fontFor('500')).toBe(FONT.semibold)
    expect(fontFor('600')).toBe(FONT.semibold)
    expect(fontFor('700')).toBe(FONT.bold)
    expect(fontFor('bold')).toBe(FONT.bold)
    expect(fontFor('800')).toBe(FONT.extrabold)
    expect(fontFor(900)).toBe(FONT.extrabold)
    expect(fontFor('nonsense')).toBe(FONT.regular)
  })

  it('gives every text style its family and takes the weight out, and leaves what is not a text, and what names a family, as it is', () => {
    const styles = {
      title: { fontSize: 24, fontWeight: '700', color: '#000' },
      plain: { fontSize: 15 },
      weightOnly: { fontWeight: '600' },
      mono: { fontFamily: 'monospace', fontSize: 13 },
      box: { padding: 8, borderRadius: 12 }
    }
    const result = fonted(styles)
    expect(result.title).toEqual({ fontSize: 24, color: '#000', fontFamily: FONT.bold })
    expect(result.plain).toEqual({ fontSize: 15, fontFamily: FONT.regular })
    expect(result.weightOnly).toEqual({ fontFamily: FONT.semibold })
    expect(result.mono).toBe(styles.mono)
    expect(result.box).toBe(styles.box)
  })

  it('is shipped as the files Android looks for, with its licence', () => {
    const fonts = join(__dirname, '..', '..', 'android', 'app', 'src', 'main', 'assets', 'fonts')
    for (const family of Object.values(FONT)) expect(existsSync(join(fonts, `${family}.ttf`))).toBe(true)
    expect(existsSync(join(fonts, 'ofl-bricolage-grotesque.txt'))).toBe(true)
  })
})
