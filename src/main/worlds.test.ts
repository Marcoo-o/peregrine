import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { DEFAULT_STYLE, STYLES, STYLE_PALETTES, windowColors } from '@waxy/core/colourWorlds'

describe('the colour worlds of the desktop', () => {
  it('are in the stylesheet as the palettes of the core make them', () => {
    // A palette that was changed without carrying it over, or a change made by hand to the stylesheet, fails here.
    const run = () =>
      execFileSync(process.execPath, [join(__dirname, '..', '..', 'scripts', 'build-desktop-worlds.mjs'), '--check'], { encoding: 'utf8', stdio: 'pipe' })
    expect(run).not.toThrow()
  })

  it('give the window its colours, for every world and both schemes', () => {
    for (const style of STYLES) {
      for (const dark of [false, true]) {
        const colors = windowColors(style, dark)
        expect(colors.background).toBe(STYLE_PALETTES[style][dark ? 'dark' : 'light'].background)
        for (const value of Object.values(colors)) expect(value).toMatch(/^#[0-9a-f]{6}$/)
        // The bar is below the page: darker than it.
        expect(parseInt(colors.bar.slice(1), 16)).toBeLessThan(parseInt(colors.background.slice(1), 16))
      }
    }
    expect(STYLES).toContain(DEFAULT_STYLE)
  })
})
