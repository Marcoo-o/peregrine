/**
 * The typeface of the application, Bricolage Grotesque, which is shipped with it (`android/app/src/main/assets/fonts`, under the SIL Open Font License). Android finds
 * a font by the name of its file, and a weight by a family of its own, so each of the four weights is one family. Apart from the styles and the platform so that it can be tested.
 */
export const FONT = {
  regular: 'Bricolage-Regular',
  semibold: 'Bricolage-SemiBold',
  bold: 'Bricolage-Bold',
  extrabold: 'Bricolage-ExtraBold'
} as const

/** The family for what a style asks of the weight: what is not asked is regular, and what is between the weights we have goes to the nearer one. */
export function fontFor(weight: string | number | undefined): string {
  const value = typeof weight === 'number' ? weight : weight === 'bold' ? 700 : Number.parseInt(weight ?? '400', 10)
  if (!Number.isFinite(value) || value < 500) return FONT.regular
  if (value < 700) return FONT.semibold
  if (value < 800) return FONT.bold
  return FONT.extrabold
}

/**
 * Every style that holds text given the family for its weight. The weight itself is taken out, because Android would otherwise make a bold of the bold.
 * A style that names a family already (the monospace of a fingerprint) is left, and so is anything that is not a text.
 */
export function fonted<T extends object>(styles: T): T {
  const entries = Object.entries(styles).map(([name, style]) => {
    const text = style as { fontSize?: number; fontWeight?: string | number; fontFamily?: string }
    if (text.fontFamily !== undefined || (text.fontSize === undefined && text.fontWeight === undefined)) return [name, style]
    const { fontWeight, ...rest } = text
    return [name, { ...rest, fontFamily: fontFor(fontWeight) }]
  })
  return Object.fromEntries(entries) as T
}
