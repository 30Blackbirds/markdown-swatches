import type { HastElement } from './hast'
import { findPalettes, inlineColorNode, type ElementNode, type MarkdownNode } from './tree'

export type { MarkdownNode }

export interface RemarkColorOptions {
  /**
   * Write inline colors as JSX, so that MDX does not give them to a component of its own for
   * code. Docusaurus needs this, and it only works in MDX. Default: `false`.
   */
  jsx?: boolean
}

function asJsx({ data }: ElementNode): MarkdownNode {
  const attributes = Object.entries(data.hProperties).map(([name, value]) => ({
    type: 'mdxJsxAttribute',
    name,
    value,
  }))
  const children = data.hChildren.map(asMarkdown)
  // MDX sets this mark on elements that are written as JSX in the page
  const explicit = { _mdxExplicitJsx: true }
  return {
    type: 'mdxJsxTextElement',
    name: data.hName,
    attributes,
    children,
    data: explicit,
  } as MarkdownNode
}

function asMarkdown(node: HastElement['children'][number]): MarkdownNode {
  if (node.type === 'text') return { type: 'text', value: node.value }
  const data = { hName: node.tagName, hProperties: node.properties, hChildren: node.children }
  return { type: 'emphasis', children: [], data } as MarkdownNode
}

/**
 * remark plugin with the same swatches and `:::colors` blocks as the markdown-it plugin,
 * in Markdown and in MDX.
 *
 * ```ts
 * remarkPlugins: [remarkColorPreview]
 * ```
 */
export function remarkColorPreview(
  options?: RemarkColorOptions,
): (tree: MarkdownNode, file: { value: unknown }) => void {
  return (tree, file) => {
    const source = String(file.value)
    const visit = (parent: MarkdownNode): void => {
      if (!parent.children) return
      // From the end, so that the places of the others stay the same
      for (const { index, count, nodes } of findPalettes(parent.children, source).reverse()) {
        parent.children.splice(index, count, ...nodes)
      }
      parent.children.forEach((node, i, siblings) => {
        const color = node.type === 'inlineCode' ? inlineColorNode(node) : null
        if (color) siblings[i] = options?.jsx ? asJsx(color) : color
        else visit(node)
      })
    }
    visit(tree)
  }
}
