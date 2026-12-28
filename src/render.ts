import { extractColor } from './colors'
import { renderContrast } from './contrast'
import { toRgba } from './rgb'
import { extractTailwindColor } from './tailwind'

/**
 * The HTML for swatches and `:::colors` blocks. It knows nothing about the
 * markdown parser, so every adapter (markdown-it, marked) gives the same output.
 */

export type PaletteVariant = 'colors' | 'colors-compare' | 'colors-contrast' | 'colors-strip'

const PALETTE_OPENING = /^:::(colors(?:-compare|-contrast|-strip)?)\s*$/

/** The palette a line opens, or `null` when it opens none */
export function paletteVariant(line: string): PaletteVariant | null {
  return (line.trim().match(PALETTE_OPENING)?.[1] as PaletteVariant | undefined) ?? null
}

const HTML_ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
}

function escapeHtml(text: string): string {
  return text.replace(/[&<>"]/g, (char) => HTML_ESCAPES[char])
}

/** The attributes that colour a swatch. A value that would end the declaration gets none. */
function swatch(color: string): string {
  if (color.includes(';')) return ''
  const escaped = escapeHtml(color)
  return `style="--swatch: ${escaped}" data-color="${escaped}"`
}

/** The colors in a line of text. Spaces inside brackets, as in `rgb(0, 0, 0)`, do not end one. */
function splitColors(content: string): string[] {
  return content.match(/(?:\([^()\n]*(?:\([^()\n]*\)[^()\n]*)*\)|\S)+/g) ?? []
}

interface ParsedTable {
  headerCells: string[] | null
  dataRows: string[][]
}

/** Parse a | col1 | col2 | ... | line into trimmed cells */
function parseTableRow(line: string): string[] {
  return line
    .split('|')
    .slice(1, -1) // drop empty first/last from leading/trailing |
    .map((cell) => cell.trim())
}

/** Detect if a row is a markdown table separator (e.g. | --- | --- |) */
function isSeparatorRow(cells: string[]): boolean {
  return cells.every((cell) => /^:?-+:?$/.test(cell))
}

/** Parse all table rows into header + data rows. Reused by all table renderers. */
function parseAllRows(lines: string[]): ParsedTable {
  let headerCells: string[] | null = null
  const dataRows: string[][] = []
  let foundSeparator = false

  for (const line of lines) {
    const cells = parseTableRow(line)
    if (cells.length === 0) continue
    if (isSeparatorRow(cells)) {
      foundSeparator = true
      continue
    }

    // First non-separator row before a separator is the header
    if (!foundSeparator && !headerCells && dataRows.length === 0) {
      // Check if first cell is a color — if so, there's no header row
      const firstCell = cells[0]
      const isColor = extractColor(firstCell) !== null || extractTailwindColor(firstCell) !== null
      if (!isColor) {
        headerCells = cells
        continue
      }
    }

    dataRows.push(cells)
  }

  return { headerCells, dataRows }
}

/** Test if a cell value resolves to a color */
function isColorCell(value: string): boolean {
  return extractColor(value) !== null || extractTailwindColor(value) !== null
}

/** Render a swatch + code for a color cell */
function renderColorCell(raw: string): string {
  const escaped = escapeHtml(raw)
  const resolvedColor = extractTailwindColor(raw) ?? raw
  return (
    `<td><div class="color-token-color">` +
    `<span class="color-token-swatch" ${swatch(resolvedColor)}></span>` +
    `<code>${escaped}</code>` +
    `</div></td>`
  )
}

/** Render :::colors table as a design token table with swatches */
function renderTokenTable(lines: string[]): string {
  const { headerCells, dataRows } = parseAllRows(lines)

  // In the token table, first column is always color
  let html = `<div class="color-token-table"><table>`

  // Header
  html += `<thead><tr><th scope="col">Color</th>`
  if (headerCells) {
    for (const h of headerCells.slice(1)) {
      html += `<th scope="col">${escapeHtml(h)}</th>`
    }
  } else if (dataRows.length > 0) {
    for (let i = 1; i < dataRows[0].length; i++) {
      html += `<td></td>`
    }
  }
  html += `</tr></thead>`

  // Body
  html += `<tbody>`
  for (const row of dataRows) {
    const color = row[0]
    html += `<tr>`
    html += renderColorCell(color)

    for (let i = 1; i < row.length; i++) {
      const cellText = escapeHtml(row[i])
      html += `<td data-copy="${cellText}">${cellText}</td>`
    }
    html += `</tr>`
  }
  html += `</tbody></table></div>`

  return html
}

/** Render :::colors-strip as a continuous horizontal color bar */
function renderStrip(content: string): string {
  const colors = splitColors(content)
  if (colors.length === 0) return ''

  let html = `<div class="color-strip">`
  for (const c of colors) {
    const escaped = escapeHtml(c)
    const resolved = extractTailwindColor(c) ?? c
    html +=
      `<div class="strip-segment">` +
      `<div class="strip-color" ${swatch(resolved)}></div>` +
      `<span class="strip-label">${escaped}</span>` +
      `</div>`
  }
  html += `</div>`
  return html
}

/** Render :::colors-compare as a table with auto-detected color columns */
function renderCompareTable(lines: string[]): string {
  const { headerCells, dataRows } = parseAllRows(lines)
  if (dataRows.length === 0) return ''

  // Auto-detect which columns are color columns using first data row
  const colorCols = new Set<number>()
  for (let i = 0; i < dataRows[0].length; i++) {
    if (isColorCell(dataRows[0][i])) {
      colorCols.add(i)
    }
  }

  let html = `<div class="color-token-table color-compare-table"><table>`

  // Header
  if (headerCells) {
    html += `<thead><tr>`
    for (const h of headerCells) {
      html += `<th scope="col">${escapeHtml(h)}</th>`
    }
    html += `</tr></thead>`
  }

  // Body
  html += `<tbody>`
  for (const row of dataRows) {
    html += `<tr>`
    for (let i = 0; i < row.length; i++) {
      if (colorCols.has(i)) {
        html += renderColorCell(row[i])
      } else {
        const cellText = escapeHtml(row[i])
        html += `<td data-copy="${cellText}">${cellText}</td>`
      }
    }
    html += `</tr>`
  }
  html += `</tbody></table></div>`

  return html
}

/** Render :::colors-contrast as a WCAG contrast check table */
function renderContrastTable(lines: string[]): string {
  const { headerCells, dataRows } = parseAllRows(lines)
  if (dataRows.length === 0) return ''

  // First two columns are fg/bg colors, rest are metadata
  const extraHeaders = headerCells ? headerCells.slice(2) : []

  let html = `<div class="color-token-table color-contrast-table"><table>`

  // Header
  html += `<thead><tr><th scope="col">Pair</th><th scope="col">Contrast</th>`
  for (const h of extraHeaders) {
    html += `<th scope="col">${escapeHtml(h)}</th>`
  }
  html += `</tr></thead>`

  // Body
  html += `<tbody>`
  for (const row of dataRows) {
    const fg = row[0] ?? ''
    const bg = row[1] ?? ''
    const fgResolved = extractTailwindColor(fg) ?? fg
    const bgResolved = extractTailwindColor(bg) ?? bg
    const fgEsc = escapeHtml(fgResolved)
    const bgEsc = escapeHtml(bgResolved)

    html += `<tr>`

    // Pair cell — two swatches side by side
    html += `<td><div class="color-contrast-pair">`
    html += `<span class="color-token-swatch" ${swatch(fgResolved)}></span>`
    html += `<span class="color-token-swatch" ${swatch(bgResolved)}></span>`
    html += `<code>${escapeHtml(fg)} / ${escapeHtml(bg)}</code>`
    html += `</div></td>`

    // Contrast cell — without a ratio, the client script asks the browser about the colors
    const text = toRgba(fgResolved)
    const background = toRgba(bgResolved)
    const ratio = text && background ? renderContrast(text, background) : ''
    const done = ratio ? ' data-initialized' : ''
    html += `<td class="color-contrast-cell" data-fg="${fgEsc}" data-bg="${bgEsc}"${done}>${ratio}</td>`

    // Remaining metadata columns
    for (let i = 2; i < row.length; i++) {
      const cellText = escapeHtml(row[i])
      html += `<td data-copy="${cellText}">${cellText}</td>`
    }

    html += `</tr>`
  }
  html += `</tbody></table></div>`

  return html
}

/** Render simple palette — space-separated colors as large swatches */
function renderSimplePalette(content: string): string {
  const swatches = splitColors(content)
    .map((c) => {
      const escaped = escapeHtml(c)
      return (
        `<div class="palette-item">` +
        `<div class="palette-swatch" ${swatch(extractTailwindColor(c) ?? c)}></div>` +
        `<span class="palette-label">${escaped}</span>` +
        `</div>`
      )
    })
    .join('')

  return `<div class="color-palette">${swatches}</div>`
}

/** Inline code with a swatch in front, or `null` when the code is not a color */
export function renderInlineColor(code: string): string | null {
  const color = extractColor(code) ?? extractTailwindColor(code)
  if (!color) return null
  return `<code class="color-preview"><span class="color-swatch" ${swatch(color)}></span>${escapeHtml(code)}</code>`
}

/** The content of a `:::colors` block, or one of its variants, as HTML */
export function renderPalette(variant: PaletteVariant, content: string): string {
  if (variant === 'colors-strip') return renderStrip(content)

  const lines = content.split('\n').filter((line) => line.trim())
  const isTable = lines.every((line) => line.trim().startsWith('|'))
  if (!isTable) return renderSimplePalette(content)

  switch (variant) {
    case 'colors-compare':
      return renderCompareTable(lines)
    case 'colors-contrast':
      return renderContrastTable(lines)
    default:
      return renderTokenTable(lines)
  }
}
