/** WCAG contrast. Used where the HTML is made and in the browser, so both give the same ratio. */

export interface RGB {
  r: number
  g: number
  b: number
}

export interface RGBA extends RGB {
  a: number
}

export const WHITE: RGB = { r: 255, g: 255, b: 255 }
export const BLACK: RGB = { r: 0, g: 0, b: 0 }

/** What a color looks like on top of another */
export function blend(color: RGBA, under: RGB): RGB {
  const mix = (top: number, bottom: number) => top * color.a + bottom * (1 - color.a)
  return { r: mix(color.r, under.r), g: mix(color.g, under.g), b: mix(color.b, under.b) }
}

function linearize(c: number): number {
  const s = c / 255
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
}

function relativeLuminance({ r, g, b }: RGB): number {
  return 0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b)
}

export function contrastRatio(c1: RGB, c2: RGB): number {
  const l1 = relativeLuminance(c1)
  const l2 = relativeLuminance(c2)
  const lighter = Math.max(l1, l2)
  const darker = Math.min(l1, l2)
  return (lighter + 0.05) / (darker + 0.05)
}

function wcagLevel(ratio: number): string {
  if (ratio >= 7) return 'AAA'
  if (ratio >= 4.5) return 'AA'
  if (ratio >= 3) return 'AA18'
  return 'Fail'
}

export function wcagBadge(ratio: number): string {
  const level = wcagLevel(ratio)
  return `<span class="cpt-wcag cpt-wcag--${level.toLowerCase()}">${level}</span>`
}

/** The ratio and badge for text on a background, as HTML */
export function renderContrast(text: RGBA, background: RGBA): string {
  // A background that lets light through is taken to lie on white
  const under = blend(background, WHITE)
  const ratio = contrastRatio(blend(text, under), under)
  return `<span class="cpt-contrast-ratio">${ratio.toFixed(2)}:1</span> ${wcagBadge(ratio)}`
}
