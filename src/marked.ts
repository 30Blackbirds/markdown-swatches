import type { MarkedExtension, Tokens } from 'marked'
import { paletteVariant, renderInlineColor, renderPalette, type PaletteVariant } from './render'

interface PaletteToken extends Tokens.Generic {
  variant: PaletteVariant
  content: string
}

/**
 * marked extension with the same swatches and `:::colors` blocks as the
 * markdown-it plugin.
 *
 * Usage:
 * ```ts
 * marked.use(colorPreviewExtension())
 * ```
 */
export function colorPreviewExtension(): MarkedExtension {
  return {
    renderer: {
      // `false` hands the code on to the renderer that was there before
      codespan: ({ text }) => renderInlineColor(text) ?? false,
    },
    extensions: [
      {
        name: 'colorPalette',
        level: 'block',
        tokenizer(source): PaletteToken | undefined {
          // marked asks at every block, so look at the start before anything longer
          const opening = /^ {0,3}(:::colors.*)(?:\n|$)/.exec(source)
          const variant = opening && paletteVariant(opening[1])
          if (!variant) return undefined

          // A block without an end runs to the end of the document
          const start = opening[0].length
          const closing = /^[^\S\n]*:::[^\S\n]*(?:\n|$)/m.exec(source.slice(start))
          const end = closing ? start + closing.index : source.length
          return {
            type: 'colorPalette',
            raw: source.slice(0, end + (closing?.[0].length ?? 0)),
            variant,
            content: source.slice(start, end).replace(/^[^\S\n]+/gm, ''),
          }
        },
        renderer(token) {
          const { variant, content } = token as PaletteToken
          return renderPalette(variant, content)
        },
      },
    ],
  }
}
