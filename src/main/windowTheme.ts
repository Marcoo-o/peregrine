import { BrowserWindow, nativeTheme } from 'electron'
import type { ThemeMode } from '@waxy/core/types'
import { DEFAULT_STYLE, STYLES, windowColors, type StyleName } from '@waxy/core/colourWorlds'

/**
 * The colours of the window come from the colour world that is chosen, the same palettes the stylesheet is made from (`--bg`, `--bg-sunken` and `--text-muted`).
 *
 * They are needed in two places that cannot reach each other: the stylesheet belongs to the renderer, the window colour to the main process, and the main process reads no
 * CSS. Both read the palettes of the core, so they cannot drift apart; when they do, you see it immediately as a flash on open.
 */
let currentStyle: StyleName = DEFAULT_STYLE

/** The height of the application's own top bar, so the buttons sit inside it, not above it. */
const TITLEBAR_HEIGHT = 44

/**
 * The window buttons in the application's colours.
 *
 * Otherwise Windows paints the title bar itself and takes the accent colour from the system
 * settings, which is why an active window came up purple no matter how the application was
 * configured. `nativeTheme.themeSource` does not help against that, it only knows light and
 * dark. Only `titleBarStyle: 'hidden'` together with this overlay hands the surface over.
 * Windows then paints the three buttons and nothing else, in the colours given here.
 */
export function titleBarOverlay(): { color: string; symbolColor: string; height: number } {
  const colors = windowColors(currentStyle, nativeTheme.shouldUseDarkColors)
  return { color: colors.bar, symbolColor: colors.symbol, height: TITLEBAR_HEIGHT }
}

/**
 * The shade a new window is painted in before its content is there.
 *
 * Without `backgroundColor` Electron paints white. On a dark theme every window then flashes
 * light as it opens, and for the main window that lasts as long as the application takes to
 * start.
 */
export function windowBackground(): string {
  return windowColors(currentStyle, nativeTheme.shouldUseDarkColors).background
}

/**
 * Brings the window frames in line with the application's theme.
 *
 * Windows paints the title bar itself, and without this call it follows the system setting. An
 * application set to dark got a light title bar as soon as Windows was set to light.
 * `ThemeMode` and `themeSource` know the same three values, "system" included, so the mapping
 * is literal.
 */
export function applyWindowTheme(theme: ThemeMode, style?: StyleName): void {
  nativeTheme.themeSource = theme
  // A value that is not one of the worlds (stored by another version) is the one a person starts with.
  if (style !== undefined) currentStyle = STYLES.includes(style) ? style : DEFAULT_STYLE

  // Windows that are already open, too. `backgroundColor` is set when a window is created and
  // otherwise stays on the shade of that moment. It shows when the window is resized, where
  // the newly exposed area stands in that colour until the content is repainted.
  const background = windowBackground()
  const overlay = titleBarOverlay()
  for (const window of BrowserWindow.getAllWindows()) {
    window.setBackgroundColor(background)
    // Only windows with their own title bar have an overlay, and Electron throws for the rest.
    // The composer and the profile chooser keep the native bar.
    try {
      window.setTitleBarOverlay(overlay)
    } catch {
      // No overlay on this window, nothing to do.
    }
  }
}
