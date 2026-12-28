# marked

The same swatches and `:::colors` blocks work outside VitePress, in any app that renders markdown with [marked](https://marked.js.org) 15 or later.

```bash
npm install vitepress-plugin-color-preview marked
```

```ts
import { Marked } from 'marked'
import { colorPreviewExtension } from 'vitepress-plugin-color-preview/marked'
import 'vitepress-plugin-color-preview/style.css'

const marked = new Marked(colorPreviewExtension())
const html = marked.parse('The primary color is `#3b82f6`.')
```

## What it covers

| Feature                                 | marked | Needs `setupColorPreview()` |
| --------------------------------------- | ------ | --------------------------- |
| Inline colors and Tailwind classes      | Yes    | No                          |
| Palettes, strips, token tables, compare | Yes    | No                          |
| Contrast tables                         | Yes    | Only for `var()` colors     |
| Tooltips and click to copy              | Yes    | Yes                         |
| Fenced code blocks                      | No     | —                           |

marked leaves code highlighting to you. If you highlight with [Shiki](https://shiki.style), pass it `colorPreviewTransformer()` to get swatches in code blocks as well.

## With your own renderer

Inline code that is not a color goes to the `codespan` renderer you already have, so load the extension after it:

```ts
const marked = new Marked({ renderer: { codespan: ({ text }) => `<kbd>${text}</kbd>` } })
marked.use(colorPreviewExtension())
```

## Cleaning the HTML

If you clean the output with a tool such as DOMPurify, keep the `class` and `style` attributes and the `data-*` attributes. The swatches get their color from `style`, and tooltips read `data-color`.

## Colors and fonts

The style sheet uses the VitePress variables when they exist. Without them, text takes the color of your page. Set these to match your own app:

```css
:root {
  --vp-c-text-1: #1e293b;
  --vp-c-text-2: #64748b;
  --vp-c-border: #e2e8f0;
  --vp-c-bg-soft: #f8fafc;
  --vp-c-bg-elv: #ffffff;
  --vp-font-family-mono: ui-monospace, monospace;
}
```
