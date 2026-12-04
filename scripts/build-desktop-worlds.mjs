/**
 * Writes the colour worlds of the desktop's stylesheet from the palettes of the core, which the phone reads as well (packages/core/src/colourWorlds.ts).
 *
 *     npm run worlds           writes the file
 *     npm run worlds -- --check   writes nothing, and exits with 1 when the file is not what the palettes make (a test does this)
 *
 * The result, src/renderer/src/styles/worlds.css, is kept in the repository so that the build needs nothing extra, and a test checks that it is what this writes:
 * a change to a palette that was not carried over here is found, and so is a change that was made to the CSS by hand.
 *
 * Each world sets the tokens of the stylesheet (`--bg`, `--bg-elevated`, `--text`, ...) for the light scheme, for the dark one when it is chosen, and for the dark one
 * when the system is dark and "system" is chosen, and its head (`--hero`) as the colours laid over each other that the phone draws.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const { STYLE_PALETTES, STYLES, sunkenOf } = await import(pathToFileURL(join(root, 'packages', 'core', 'src', 'colourWorlds.ts')).href)

/** The head as CSS: patches of colour (radial gradients) over a base that runs in a direction. */
function hero(h) {
  const patches = h.blobs.map((b) => `radial-gradient(circle at ${b.x}% ${b.y}%, ${b.color} 0%, transparent ${b.size}%)`)
  return [...patches, `linear-gradient(${h.angle}deg, ${h.stops.join(', ')})`].join(',\n      ')
}

function tokens(colors, dark) {
  return `  --bg: ${colors.background};
  --bg-elevated: ${colors.surface};
  --bg-sunken: ${sunkenOf(colors.background, dark)};
  --text: ${colors.text};
  --text-muted: ${colors.muted};
  --border: ${colors.border};
  --accent: ${colors.accent};
  --accent-contrast: ${colors.onAccent};
  --accent-soft: ${colors.accentSoft};
  --hero: ${hero(colors.hero)};
  --hero-text: ${colors.hero.text};
  --hero-chip: ${colors.hero.chip};`
}

let css = `/* The colour worlds. Made by scripts/build-desktop-worlds.mjs from packages/core/src/colourWorlds.ts (npm run worlds). Do not edit it by hand. */\n`
for (const name of STYLES) {
  const { light, dark } = STYLE_PALETTES[name]
  css += `
/* ---------- ${name} ---------- */
:root[data-style='${name}'] {
${tokens(light, false)}
}

:root[data-style='${name}'][data-theme='dark'] {
${tokens(dark, true)}
}

@media (prefers-color-scheme: dark) {
  :root[data-style='${name}'][data-theme='system'],
  :root[data-style='${name}']:not([data-theme]) {
${tokens(dark, true).replace(/^/gm, '  ')}
  }
}
`
}
const target = join(root, 'src', 'renderer', 'src', 'styles', 'worlds.css')
if (process.argv.includes('--check')) {
  const kept = readFileSync(target, 'utf8').split(String.fromCharCode(13, 10)).join(String.fromCharCode(10))
  if (kept !== css) {
    console.error('worlds.css is not what the palettes make: run `npm run worlds`')
    process.exit(1)
  }
  console.log('worlds.css is as the palettes make it')
} else {
  writeFileSync(target, css)
  console.log(`worlds.css written: ${STYLES.length} worlds`)
}
