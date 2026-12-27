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
          const lines = source.split('\n')
          const variant = /^ {0,3}:/.test(lines[0]) ? paletteVariant(lines[0]) : null
          if (!variant) return undefined

          // A block without an end runs to the end of the document
          const closing = lines.findIndex((line, index) => index > 0 && line.trim() === ':::')
          const end = closing === -1 ? lines.length : closing
          const raw = lines.slice(0, end + 1).join('\n')
          return {
            type: 'colorPalette',
            raw: raw.length < source.length ? `${raw}\n` : raw,
            variant,
            content: lines
              .slice(1, end)
              .map((line) => line.trimStart())
              .join('\n'),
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
