/** The relative luminance of a `#rrggbb` colour, as WCAG defines it. */
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** White or black, whichever can be read on the colour of an account. A colour that is not `#rrggbb` is taken as dark. */
export function onAccountColor(color: string): '#ffffff' | '#000000' {
  if (!/^#[0-9a-f]{6}$/i.test(color)) return '#ffffff'
  const light = luminance(color)
  // The contrast with white is 1.05 / (light + 0.05), with black (light + 0.05) / 0.05: the one that is higher is taken.
  return 1.05 / (light + 0.05) >= (light + 0.05) / 0.05 ? '#ffffff' : '#000000'
}

/** The letter on the tile of an account: the first letter of what it is called, in capitals; the first that is a letter or a digit. */
export function accountInitial(name: string): string {
  const found = name.match(/[\p{L}\p{N}]/u)
  return found ? found[0].toUpperCase() : '?'
}
