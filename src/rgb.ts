import { extractColor } from './colors'
import type { RGBA } from './contrast'
import { NAMED_COLORS } from './named-colors'

/** Reads the colors that `extractColor` finds, without a browser */

const DEGREES: Record<string, number> = { deg: 1, grad: 0.9, rad: 180 / Math.PI, turn: 360 }

const clamp = (value: number, max: number) => Math.min(Math.max(value, 0), max)

/** A number, or a percentage of `whole`. `none` is 0. */
function amount(part: string, whole: number): number {
  if (part === 'none') return 0
  return part.endsWith('%') ? (parseFloat(part) / 100) * whole : parseFloat(part)
}

function degrees(part: string): number {
  if (part === 'none') return 0
  return parseFloat(part) * (DEGREES[part.replace(/^[^a-z]+/, '')] ?? 1)
}

function hexToRgba(hex: string): RGBA {
  const digits = hex.slice(1)
  const pairs = digits.length < 6 ? [...digits].map((d) => d + d) : (digits.match(/../g) ?? [])
  const [r, g, b, a = 255] = pairs.map((pair) => parseInt(pair, 16))
  return { r, g, b, a: a / 255 }
}

/** The formula in CSS Color 4 */
function hslToRgb(hue: number, saturation: number, lightness: number): number[] {
  const s = clamp(saturation, 100) / 100
  const l = clamp(lightness, 100) / 100
  return [0, 8, 4].map((n) => {
    const k = (((n + hue / 30) % 12) + 12) % 12
    return 255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))
  })
}

/** By way of linear sRGB. What a screen with sRGB cannot show is cut off, as browsers do. */
function oklabToRgb(lightness: number, a: number, b: number): number[] {
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((c) => 255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055))
}

function functionToRgb(name: string, parts: string[]): number[] {
  const [first, second, third] = parts
  switch (name) {
    case 'rgb':
      return [first, second, third].map((part) => amount(part, 255))
    case 'hsl':
      return hslToRgb(degrees(first), amount(second, 100), amount(third, 100))
    case 'oklab':
      return oklabToRgb(clamp(amount(first, 1), 1), amount(second, 0.4), amount(third, 0.4))
    default: {
      const chroma = Math.max(amount(second, 0.4), 0)
      const hue = (degrees(third) * Math.PI) / 180
      return oklabToRgb(clamp(amount(first, 1), 1), chroma * Math.cos(hue), chroma * Math.sin(hue))
    }
  }
}

/** A color as red, green, blue and alpha, or `null` when only a browser can tell, as for `var()` */
export function toRgba(text: string): RGBA | null {
  const color = extractColor(text)?.toLowerCase()
  if (!color) return null

  const hex = NAMED_COLORS.get(color) ?? color
  if (hex.startsWith('#')) return hexToRgba(hex)

  const [name, ...parts] = color.split(/[\s,/()]+/).filter(Boolean)
  const [r, g, b] = functionToRgb(name.replace(/^(rgb|hsl)a$/, '$1'), parts).map((value) =>
    Math.round(clamp(value, 255)),
  )
  return { r, g, b, a: parts[3] === undefined ? 1 : clamp(amount(parts[3], 1), 1) }
}
