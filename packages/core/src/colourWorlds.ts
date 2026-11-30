/**
 * The colour worlds of the application, for the phone and the desktop: six worlds, each with a light and a dark scheme, as the prototypes in `docs/design/prototypes` worked
 * them out. They are here, and not in either application, so that the two cannot drift apart: the phone reads them as objects, the desktop's stylesheet is made from them
 * (`npm run worlds`), and the window colours of the desktop's main process come from them as well.
 */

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

/** The colour worlds to choose from. */
export type StyleName = 'lagune' | 'tinte' | 'beerenglut' | 'abendhimmel' | 'nebel' | 'waldlicht'

export const STYLES: readonly StyleName[] = ['lagune', 'tinte', 'beerenglut', 'abendhimmel', 'nebel', 'waldlicht']

/** The one a person starts with. */
export const DEFAULT_STYLE: StyleName = 'lagune'

const channel = (hex: string, index: number): number => parseInt(hex.slice(1 + index * 2, 3 + index * 2), 16)

/** Two `#rrggbb` colours mixed, `amount` of the second. */
export function mixColors(first: string, second: string, amount: number): string {
  return `#${[0, 1, 2]
    .map((index) =>
      Math.round(channel(first, index) + (channel(second, index) - channel(first, index)) * amount)
        .toString(16)
        .padStart(2, '0')
    )
    .join('')}`
}

/** The shade below the page (a bar, a switched-off field): the page darkened, more on a dark scheme, where it has to be seen against something near black. */
export const sunkenOf = (background: string, dark: boolean): string => mixColors(background, '#000000', dark ? 0.3 : 0.04)

/** What the colours of the window need of a world and a scheme: the page, the bar at the top and what is drawn on it. */
export function windowColors(style: StyleName, dark: boolean): { background: string; bar: string; symbol: string } {
  const colors = STYLE_PALETTES[style][dark ? 'dark' : 'light']
  return { background: colors.background, bar: sunkenOf(colors.background, dark), symbol: colors.muted }
}


/**
 * The colour worlds, as the prototypes in `docs/design/prototypes` worked them out: the page, what stands out of it, the text, the accent, and the head of the lists as a net of
 * colours laid over each other. Every pair that carries text was measured for contrast (`theme.test.ts` does it again). The accent is the one that can be read as text; the prototypes
 * had a lighter one for fills, which is not needed here.
 */
export const STYLE_PALETTES: Record<StyleName, { light: StyleColors; dark: StyleColors }> = {
  lagune: {
    light: {
      background: '#f1f9f7',
      surface: '#fcfffe',
      text: '#10302c',
      muted: '#4d6d68',
      border: '#d6ebe6',
      accent: '#0f7169',
      onAccent: '#ffffff',
      accentSoft: '#d9f2ee',
      hero: {
        angle: 120,
        stops: ['#bff0e3', '#7fd8d2', '#6cc6e8'],
        blobs: [
          { x: 12, y: 15, color: '#e8ffd0', size: 55 },
          { x: 88, y: 8, color: '#a7e3ff', size: 50 },
          { x: 60, y: 115, color: '#5fd0c0', size: 60 }
        ],
        text: '#07302b',
        chip: '#ffffff66'
      }
    },
    dark: {
      background: '#0c1b1b',
      surface: '#122524',
      text: '#e4f4f1',
      muted: '#8fb2ad',
      border: '#1d3634',
      accent: '#5fd4c4',
      onAccent: '#101010',
      accentSoft: '#14403f',
      hero: {
        angle: 120,
        stops: ['#0e4a4a', '#115a63', '#17606f'],
        blobs: [
          { x: 12, y: 15, color: '#2a7a5a', size: 55 },
          { x: 88, y: 8, color: '#1d6a8a', size: 50 },
          { x: 60, y: 115, color: '#0c766e', size: 60 }
        ],
        text: '#eafffb',
        chip: '#00000040'
      }
    }
  },
  tinte: {
    light: {
      background: '#f5f3ec',
      surface: '#fffefa',
      text: '#151b2b',
      muted: '#565e70',
      border: '#e1ddd0',
      accent: '#2447b8',
      onAccent: '#ffffff',
      accentSoft: '#e0e6fa',
      hero: {
        angle: 160,
        stops: ['#1b2a49', '#1f3157', '#243a68'],
        blobs: [
          { x: 15, y: 20, color: '#2c4577', size: 55 },
          { x: 85, y: 10, color: '#31508a', size: 45 },
          { x: 60, y: 115, color: '#223a66', size: 60 }
        ],
        text: '#f3f5fb',
        chip: '#ffffff24'
      }
    },
    dark: {
      background: '#0f1420',
      surface: '#171e2e',
      text: '#e9edf7',
      muted: '#9aa5bd',
      border: '#263049',
      accent: '#8aa4ff',
      onAccent: '#101010',
      accentSoft: '#1e2a52',
      hero: {
        angle: 160,
        stops: ['#0b1020', '#111a33', '#16223f'],
        blobs: [
          { x: 15, y: 20, color: '#1d2d57', size: 55 },
          { x: 85, y: 10, color: '#233a6e', size: 45 },
          { x: 60, y: 115, color: '#142447', size: 60 }
        ],
        text: '#eef1fb',
        chip: '#ffffff1f'
      }
    }
  },
  beerenglut: {
    light: {
      background: '#fbf6f4',
      surface: '#fffdfc',
      text: '#331622',
      muted: '#765364',
      border: '#f0e4e1',
      accent: '#a82552',
      onAccent: '#ffffff',
      accentSoft: '#fae4e8',
      hero: {
        angle: 125,
        stops: ['#ffd5c4', '#ffb8b4', '#f89cb0'],
        blobs: [
          { x: 10, y: 15, color: '#ffecbc', size: 50 },
          { x: 90, y: 5, color: '#ffcdd8', size: 50 },
          { x: 70, y: 115, color: '#ffaa9c', size: 60 }
        ],
        text: '#3a0f1c',
        chip: '#ffffff66'
      }
    },
    dark: {
      background: '#1b1015',
      surface: '#26171d',
      text: '#f9eaee',
      muted: '#c3a3ae',
      border: '#3d2630',
      accent: '#ff8aa8',
      onAccent: '#101010',
      accentSoft: '#46202e',
      hero: {
        angle: 125,
        stops: ['#6d2038', '#7a2548', '#6a2a50'],
        blobs: [
          { x: 10, y: 15, color: '#9a4a20', size: 50 },
          { x: 90, y: 5, color: '#8a2a4a', size: 50 },
          { x: 70, y: 115, color: '#a03a3a', size: 60 }
        ],
        text: '#ffeef2',
        chip: '#00000040'
      }
    }
  },
  abendhimmel: {
    light: {
      background: '#f3f6fb',
      surface: '#fcfdff',
      text: '#172036',
      muted: '#526080',
      border: '#dde4f2',
      accent: '#2a52c9',
      onAccent: '#ffffff',
      accentSoft: '#dde6fb',
      hero: {
        angle: 150,
        stops: ['#cfdcff', '#b4c8ff', '#ffc9b0'],
        blobs: [
          { x: 12, y: 15, color: '#e6f0ff', size: 55 },
          { x: 88, y: 10, color: '#ffd9c2', size: 50 },
          { x: 55, y: 115, color: '#9ab6ff', size: 60 }
        ],
        text: '#131c3a',
        chip: '#ffffff66'
      }
    },
    dark: {
      background: '#0e1322',
      surface: '#151b30',
      text: '#e8edfa',
      muted: '#9ba8c8',
      border: '#242c48',
      accent: '#8ea8ff',
      onAccent: '#101010',
      accentSoft: '#1f2a52',
      hero: {
        angle: 150,
        stops: ['#16255a', '#1f3270', '#5a3328'],
        blobs: [
          { x: 12, y: 15, color: '#2e4aa0', size: 55 },
          { x: 88, y: 10, color: '#7a3a2a', size: 50 },
          { x: 55, y: 115, color: '#243a8a', size: 60 }
        ],
        text: '#eef2ff',
        chip: '#00000040'
      }
    }
  },
  nebel: {
    light: {
      background: '#f3f5f5',
      surface: '#fdfefe',
      text: '#161d1f',
      muted: '#566468',
      border: '#dde3e4',
      accent: '#0e7564',
      onAccent: '#ffffff',
      accentSoft: '#dcefe9',
      hero: {
        angle: 135,
        stops: ['#dfe6e8', '#c3d0d4', '#b2e0d2'],
        blobs: [
          { x: 10, y: 20, color: '#f4f8f8', size: 55 },
          { x: 90, y: 8, color: '#cfe8e0', size: 50 },
          { x: 65, y: 115, color: '#9cc8d6', size: 60 }
        ],
        text: '#121b1d',
        chip: '#ffffff73'
      }
    },
    dark: {
      background: '#0f1314',
      surface: '#161c1d',
      text: '#e8eeee',
      muted: '#98a6a8',
      border: '#252e30',
      accent: '#5fd6bd',
      onAccent: '#101010',
      accentSoft: '#173a36',
      hero: {
        angle: 135,
        stops: ['#1d2a2c', '#22373a', '#1f3f3a'],
        blobs: [
          { x: 10, y: 20, color: '#2c4244', size: 55 },
          { x: 90, y: 8, color: '#1c5a50', size: 50 },
          { x: 65, y: 115, color: '#1f4a5a', size: 60 }
        ],
        text: '#eef5f5',
        chip: '#00000040'
      }
    }
  },
  waldlicht: {
    light: {
      background: '#f5f4ea',
      surface: '#fdfcf4',
      text: '#1c2418',
      muted: '#5a6248',
      border: '#e5e2c8',
      accent: '#2f6b3c',
      onAccent: '#ffffff',
      accentSoft: '#e1ecd0',
      hero: {
        angle: 125,
        stops: ['#e4dca0', '#a9c98a', '#6fb08a'],
        blobs: [
          { x: 12, y: 15, color: '#fff0a0', size: 55 },
          { x: 88, y: 8, color: '#c8e0a0', size: 50 },
          { x: 60, y: 115, color: '#5aa88a', size: 60 }
        ],
        text: '#17220f',
        chip: '#ffffff66'
      }
    },
    dark: {
      background: '#101510',
      surface: '#171d16',
      text: '#ecf1e0',
      muted: '#a4af8e',
      border: '#272f22',
      accent: '#8fd49a',
      onAccent: '#101010',
      accentSoft: '#213a26',
      hero: {
        angle: 125,
        stops: ['#1d3a22', '#2a4a24', '#4a4220'],
        blobs: [
          { x: 12, y: 15, color: '#5a5a1a', size: 55 },
          { x: 88, y: 8, color: '#2a6a3a', size: 50 },
          { x: 60, y: 115, color: '#1f5a44', size: 60 }
        ],
        text: '#f3f8e6',
        chip: '#00000040'
      }
    }
  }
}
