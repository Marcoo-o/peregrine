import { describe, expect, it } from 'vitest'
import { defaultRect, fit, MARGIN, MIN_HEIGHT, MIN_WIDTH, parseRect } from './dockRect'

const view = { width: 1500, height: 900 }

describe('the place of the docked writing window', () => {
  it('is at the right on the floor of the window at first, with the margin beside it', () => {
    const rect = defaultRect(view)
    expect(rect.left + rect.width).toBe(view.width - MARGIN)
    expect(rect.top + rect.height).toBe(view.height)
  })

  it('is not wider than a small window', () => {
    const rect = defaultRect({ width: 500, height: 400 })
    expect(rect.width).toBeLessThanOrEqual(500 - 2 * MARGIN)
    expect(rect.left).toBeGreaterThanOrEqual(0)
  })

  it('stays wholly in view where it was dragged out of it', () => {
    expect(fit({ left: -300, top: -50, width: 560, height: 500 }, view)).toMatchObject({ left: 0, top: 0 })
    const far = fit({ left: 5000, top: 5000, width: 560, height: 500 }, view)
    expect(far.left + far.width).toBeLessThanOrEqual(view.width)
    expect(far.top + far.height).toBeLessThanOrEqual(view.height)
  })

  it('is not made smaller than the minimum, nor larger than the window', () => {
    expect(fit({ left: 0, top: 0, width: 10, height: 10 }, view)).toMatchObject({ width: MIN_WIDTH, height: MIN_HEIGHT })
    expect(fit({ left: 0, top: 0, width: 9000, height: 9000 }, view)).toMatchObject({ width: view.width, height: view.height })
  })

  it('comes back into the window when the window gets smaller', () => {
    const small = fit({ left: 1000, top: 300, width: 560, height: 560 }, { width: 800, height: 700 })
    expect(small.left + small.width).toBeLessThanOrEqual(800)
    expect(small.top + small.height).toBeLessThanOrEqual(700)
  })

  it('is read from what was stored, and is nothing where that is not a rectangle', () => {
    expect(parseRect('{"left":1,"top":2,"width":500,"height":400}')).toEqual({ left: 1, top: 2, width: 500, height: 400 })
    expect(parseRect(null)).toBeNull()
    expect(parseRect('not json')).toBeNull()
    expect(parseRect('{"left":"a","top":2,"width":500,"height":400}')).toBeNull()
    expect(parseRect('null')).toBeNull()
  })
})
