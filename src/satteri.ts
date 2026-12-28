import { findPalettes, inlineColorNode, type MarkdownNode } from './tree'

export type { MarkdownNode }

type Node = Readonly<MarkdownNode>

/** The part of Sätteri that is used here. Its own type for new nodes is not needed to install this. */
interface Context {
  readonly source: string
  replaceNode(node: Node, by: never): void
  removeNode(node: Node): void
}

/**
 * Plugin for Sätteri, the Markdown parser in Astro, with the same swatches and `:::colors`
 * blocks as the markdown-it plugin, in Markdown and in MDX.
 *
 * ```ts
 * satteri({ mdastPlugins: [satteriColorPreview()] })
 * ```
 */
export function satteriColorPreview() {
  return {
    name: 'vitepress-plugin-color-preview',
    options: { position: true },
    before(root: Node, context: Context): void {
      const visit = (parent: Node): void => {
        const children = parent.children ?? []
        const taken = new Set<Node>()
        for (const { index, count, nodes } of findPalettes(children, context.source)) {
          const [first, ...others] = children.slice(index, index + count)
          context.replaceNode(first, nodes as never)
          for (const other of others) context.removeNode(other)
          for (const node of [first, ...others]) taken.add(node)
        }
        for (const child of children) if (!taken.has(child)) visit(child)
      }
      visit(root)
    },
    inlineCode(node: Node, context: Context): void {
      const color = inlineColorNode(node)
      if (color) context.replaceNode(node, color as never)
    },
  }
}
