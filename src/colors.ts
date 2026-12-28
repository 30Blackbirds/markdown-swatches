import { NAMED_COLORS } from './named-colors'

/** The parts of a CSS color, as sources for a regular expression */

const NUMBER = String.raw`[+-]?(?:\d+(?:\.\d+)?|\.\d+)`
const PERCENT = `${NUMBER}%`
const VALUE = `(?:${NUMBER}%?|none)`
const HUE = `(?:${NUMBER}(?:deg|grad|rad|turn)?|none)`

/** `name(a, b, c)`, with an optional `, alpha` */
const withCommas = (name: string, ...parts: string[]) =>
  String.raw`\b${name}\(\s*${parts.join(String.raw`\s*,\s*`)}\s*(?:,\s*${NUMBER}%?\s*)?\)`

/** `name(a b c)`, with an optional `/ alpha` */
const withSpaces = (name: string, ...parts: string[]) =>
  String.raw`\b${name}\(\s*${parts.join(String.raw`\s+`)}\s*(?:\/\s*${VALUE}\s*)?\)`

/** 8, 6, 4 or 3 digits, and not the start of a name such as `#add-btn` */
const HEX = String.raw`#(?:[\da-f]{8}|[\da-f]{6}|[\da-f]{3,4})(?![\w-])`

/** Matches CSS color values within a larger string */
const COLOR_PATTERN = new RegExp(
  [
    HEX,
    withCommas('rgba?', NUMBER, NUMBER, NUMBER),
    withCommas('rgba?', PERCENT, PERCENT, PERCENT),
    withSpaces('rgba?', VALUE, VALUE, VALUE),
    withCommas('hsla?', HUE, PERCENT, PERCENT),
    withSpaces('hsla?', HUE, VALUE, VALUE),
    withSpaces('oklch', VALUE, VALUE, HUE),
    withSpaces('oklab', VALUE, VALUE, VALUE),
  ].join('|'),
  'gi',
)

/**
 * What stands in front of something that only looks like a color: `&#1234;`,
 * `this.#add` and `my-rgb(0 0 0)`. Checked here, as older Safari cannot look behind.
 */
function isPartOfOther(text: string, { index, 0: value }: RegExpExecArray): boolean {
  const before = text.charAt(index - 1)
  return value.startsWith('#') ? before === '&' || before === '.' : before === '-'
}

/**
 * Check if an entire string is exactly a named CSS color.
 */
export function isNamedColor(text: string): boolean {
  return NAMED_COLORS.has(text.trim().toLowerCase())
}

/**
 * Extract the first CSS color value from a string,
 * or return the string itself if it's a named color.
 * Only matches if the color IS the entire content.
 */
export function extractColor(text: string): string | null {
  const trimmed = text.trim()

  if (isNamedColor(trimmed)) {
    return trimmed
  }

  COLOR_PATTERN.lastIndex = 0
  const match = COLOR_PATTERN.exec(trimmed)

  if (match && match[0].length === trimmed.length) {
    return match[0]
  }

  return null
}

export interface ColorMatch {
  value: string
  index: number
  length: number
}

/**
 * Find all CSS color values within a string.
 * Used for fenced code blocks where colors appear within larger text.
 */
export function findColorsInText(text: string): ColorMatch[] {
  const results: ColorMatch[] = []
  COLOR_PATTERN.lastIndex = 0

  let match: RegExpExecArray | null
  while ((match = COLOR_PATTERN.exec(text)) !== null) {
    if (isPartOfOther(text, match)) continue
    results.push({
      value: match[0],
      index: match.index,
      length: match[0].length,
    })
  }

  return results
}
