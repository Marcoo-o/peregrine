/** Where the docked writing window stands and how big it is, in pixels of the window of the application. Pure, so that it can be tested: the size of the window is handed in. */

export interface Rect {
  left: number
  top: number
  width: number
  height: number
}

export interface Viewport {
  width: number
  height: number
}

export const MIN_WIDTH = 420
export const MIN_HEIGHT = 340
export const MARGIN = 24

/** The first place: at the right, on the floor of the window, as the prototype draws it. */
export function defaultRect(view: Viewport): Rect {
  const width = Math.min(560, view.width - 2 * MARGIN)
  const height = Math.min(640, Math.round(view.height * 0.76))
  return { left: view.width - width - MARGIN, top: view.height - height, width, height }
}

/** Keeps a rectangle inside the window: not smaller than the minimum (where the window allows), not larger than the window, and wholly in view. */
export function fit(rect: Rect, view: Viewport): Rect {
  const width = Math.min(Math.max(rect.width, MIN_WIDTH), view.width)
  const height = Math.min(Math.max(rect.height, MIN_HEIGHT), view.height)
  return {
    width,
    height,
    left: Math.min(Math.max(rect.left, 0), view.width - width),
    top: Math.min(Math.max(rect.top, 0), view.height - height)
  }
}

/** A stored rectangle, or null where what was stored is not one (not numbers, not JSON, nothing). */
export function parseRect(raw: string | null): Rect | null {
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as Partial<Rect> | null
    if (!parsed || ![parsed.left, parsed.top, parsed.width, parsed.height].every((value) => typeof value === 'number' && Number.isFinite(value))) return null
    return parsed as Rect
  } catch {
    return null
  }
}
