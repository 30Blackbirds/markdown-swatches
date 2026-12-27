import type MarkdownIt from 'markdown-it'
import type StateBlock from 'markdown-it/lib/rules_block/state_block.mjs'
import { paletteVariant, renderInlineColor, renderPalette } from './render'

/**
 * markdown-it plugin that adds color swatch previews to:
 * 1. Inline code blocks containing CSS color values or Tailwind classes
 * 2. :::colors palette containers (and variants: compare, contrast, strip)
 */
export function colorPreviewPlugin(md: MarkdownIt): void {
  inlineCodeRule(md)
  paletteContainerRule(md)
}

/** Override inline code renderer to inject swatches */
function inlineCodeRule(md: MarkdownIt): void {
  const defaultRenderer = md.renderer.rules.code_inline

  md.renderer.rules.code_inline = (tokens, idx, options, env, self) => {
    const { content } = tokens[idx]
    return (
      renderInlineColor(content) ??
      defaultRenderer?.(tokens, idx, options, env, self) ??
      `<code>${md.utils.escapeHtml(content)}</code>`
    )
  }
}

/** Add :::colors palette container block rule (with variant dispatch) */
function paletteContainerRule(md: MarkdownIt): void {
  md.block.ruler.before(
    'fence',
    'color_palette',
    (state: StateBlock, startLine: number, endLine: number, silent: boolean) => {
      const startPos = state.bMarks[startLine] + state.tShift[startLine]
      const startMax = state.eMarks[startLine]
      const variant = paletteVariant(state.src.slice(startPos, startMax))
      if (!variant) return false
      if (silent) return true

      // Find closing :::
      let nextLine = startLine + 1
      while (nextLine < endLine) {
        const pos = state.bMarks[nextLine] + state.tShift[nextLine]
        const max = state.eMarks[nextLine]
        const line = state.src.slice(pos, max).trim()
        if (line === ':::') break
        nextLine++
      }

      // Collect content lines
      const contentLines: string[] = []
      for (let i = startLine + 1; i < nextLine; i++) {
        const pos = state.bMarks[i] + state.tShift[i]
        const max = state.eMarks[i]
        contentLines.push(state.src.slice(pos, max))
      }

      const token = state.push('color_palette', 'div', 0)
      token.content = contentLines.join('\n')
      token.meta = { variant }
      token.map = [startLine, nextLine + 1]
      state.line = nextLine + 1

      return true
    },
  )

  md.renderer.rules.color_palette = (tokens, idx) =>
    renderPalette(tokens[idx].meta.variant, tokens[idx].content)
}
