import { toHast, type HastElement } from './hast'
import { paletteVariant, renderInlineColor, renderPalette } from './render'

/** What the adapters for remark and Sätteri have in common. Both make the same tree of Markdown. */

export interface MarkdownNode {
  type: string
  value?: string
  children?: MarkdownNode[]
  position?: { start: { offset?: number }; end: { offset?: number } }
  data?: object
}

/** A node that says which element it becomes. That works in MDX too, where HTML does not. */
export interface ElementNode extends MarkdownNode {
  data: {
    hName: string
    hProperties: HastElement['properties']
    hChildren: HastElement['children']
  }
}

/** `count` nodes from `index` on make way for `nodes` */
export interface Edit {
  index: number
  count: number
  nodes: MarkdownNode[]
}

function elementNode(html: string): ElementNode {
  const { tagName, properties, children } = toHast(html)
  const data = { hName: tagName, hProperties: properties, hChildren: children }
  return { type: 'paragraph', children: [], data }
}

/** Inline code with a swatch, or `null` when it is not a color */
export function inlineColorNode(node: MarkdownNode): ElementNode | null {
  const html = renderInlineColor(node.value ?? '')
  return html ? elementNode(html) : null
}

const start = (node: MarkdownNode) => node.position?.start.offset ?? 0
const end = (node: MarkdownNode) => node.position?.end.offset ?? 0

/** The line of the source from an offset on, and where the next one starts */
function lineAt(source: string, offset: number): { line: string; next: number } {
  const newline = source.indexOf('\n', offset)
  const next = newline < 0 ? source.length : newline + 1
  return { line: source.slice(offset, next).replace(/^[\s>]+/, ''), next }
}

const CLOSING = /^[^\S\n>]*(?:>[^\S\n]*)*:::[^\S\n]*(?:\n|$)/m

/**
 * The `:::colors` blocks between these nodes. A parser that does not know them makes
 * paragraphs and tables of a block, and one with directives makes a container, so the block
 * is read from the source, and takes the place of every node that begins in it.
 */
export function findPalettes(nodes: readonly MarkdownNode[], source: string): Edit[] {
  const edits: Edit[] = []
  const last = nodes[nodes.length - 1]

  for (let index = 0; index < nodes.length; index++) {
    const first = nodes[index]
    if (first.type !== 'paragraph' && first.type !== 'containerDirective') continue

    // A block without an end runs to the end of what it is in
    const limit = end(first.type === 'containerDirective' ? first : last)
    const palettes: MarkdownNode[] = []
    let offset = start(first)
    while (offset < limit) {
      const { line, next } = lineAt(source, offset)
      const variant = paletteVariant(line)
      if (!variant) break
      const body = source.slice(next, limit)
      const closing = CLOSING.exec(body)
      const content = body
        .slice(0, closing?.index)
        .replace(/\r\n?/g, '\n')
        .replace(/^[\s>]+/gm, '')
      const html = renderPalette(variant, content)
      if (html) palettes.push(elementNode(html))
      offset = closing ? next + closing.index + closing[0].length : limit
    }
    if (offset === start(first)) continue

    let count = 1
    while (index + count < nodes.length && start(nodes[index + count]) < offset) count++
    edits.push({ index, count, nodes: [...palettes, ...after(nodes[index + count - 1], offset)] })
    index += count - 1
  }
  return edits
}

/** What is left of a node when a block ends inside it, since no empty line came after `:::` */
function after(node: MarkdownNode, offset: number): MarkdownNode[] {
  if (end(node) <= offset) return []
  const rows = node.type === 'table' ? (node.children ?? []) : [node]
  const children = rows.flatMap((row) => {
    if (end(row) <= offset) return []
    const inline =
      node.type === 'table'
        ? (row.children ?? []).flatMap((cell) => cell.children ?? [])
        : (row.children ?? [])
    return [...inline.flatMap((child) => cut(child, offset)), { type: 'text', value: '\n' }]
  })
  return children.some(({ value }) => value?.trim() !== '')
    ? [{ type: 'paragraph', children: children.slice(0, -1) }]
    : []
}

function cut(node: MarkdownNode, offset: number): MarkdownNode[] {
  if (start(node) >= offset) return [node]
  if (end(node) <= offset || node.type !== 'text') return []
  // The text has as many lines after the block as the source has
  const lines = (node.value ?? '').split('\n')
  const value = lines.slice(lines.map((line) => line.trim()).lastIndexOf(':::') + 1).join('\n')
  return [{ type: 'text', value }]
}
