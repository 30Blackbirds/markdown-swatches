# markdown-swatches

Write a color in Markdown and see it. `markdown-swatches` puts a swatch next to every color code, and turns lists of colors into palettes, token tables and contrast checks. For VitePress, Astro, Starlight, Docusaurus, and anything else with markdown-it, remark or marked.

[![npm version](https://img.shields.io/npm/v/markdown-swatches)](https://www.npmjs.com/package/markdown-swatches)
[![CI](https://github.com/30Blackbirds/markdown-swatches/actions/workflows/ci.yml/badge.svg)](https://github.com/30Blackbirds/markdown-swatches/actions/workflows/ci.yml)
[![license](https://img.shields.io/npm/l/markdown-swatches)](LICENSE)

![Markdown with color codes on the left, and the same text with swatches, a palette and a contrast table on the right](https://raw.githubusercontent.com/30Blackbirds/markdown-swatches/main/images/front.png)

**[See it live](https://30blackbirds.github.io/markdown-swatches/)** · [Documentation](https://30blackbirds.github.io/markdown-swatches/getting-started) · [Changelog](CHANGELOG.md)

## Why use it

- **Nothing new to learn.** A color in backticks gets its swatch, also in Markdown you have already written.
- **Made for design systems.** Palettes, token tables, states side by side and WCAG contrast come from plain Markdown.
- **Useful when you point at it.** See the color as HEX, RGB and HSL with its contrast, and click to copy.
- **Works without a mouse, and in the dark.** Everything can be reached with the keyboard, and the dark style follows your site.

## Quick start with VitePress

```bash
npm install markdown-swatches
```

```ts
// .vitepress/config.ts
import { defineConfig } from 'vitepress'
import { colorPreviewPlugin, colorPreviewTransformer } from 'markdown-swatches'

export default defineConfig({
  markdown: {
    config(md) {
      md.use(colorPreviewPlugin)
    },
    // Swatches in code blocks
    codeTransformers: [colorPreviewTransformer()],
  },
})
```

```ts
// .vitepress/theme/index.ts
import DefaultTheme from 'vitepress/theme'
import { onMounted } from 'vue'
import { setupColorPreview } from 'markdown-swatches/client'
import 'markdown-swatches/style.css'

export default {
  extends: DefaultTheme,
  setup() {
    onMounted(() => setupColorPreview())
  },
}
```

Now write `` `#3b82f6` `` on a page. `setupColorPreview()` adds tooltips and click to copy. Leave it out if you only want the swatches.

## Use it with something else

| You use            | Import                                                  | Setup                                                                                                 |
| ------------------ | ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Astro              | `satteriColorPreview` from `markdown-swatches/satteri`  | [Astro](https://30blackbirds.github.io/markdown-swatches/other-generators#astro)                      |
| Starlight          | `satteriColorPreview` from `markdown-swatches/satteri`  | [Starlight](https://30blackbirds.github.io/markdown-swatches/other-generators#starlight)              |
| Docusaurus         | `remarkColorPreview` from `markdown-swatches/remark`    | [Docusaurus](https://30blackbirds.github.io/markdown-swatches/other-generators#docusaurus)            |
| remark or MDX      | `remarkColorPreview` from `markdown-swatches/remark`    | [remark](https://30blackbirds.github.io/markdown-swatches/other-generators#anything-else-with-remark) |
| marked 15 or later | `colorPreviewExtension` from `markdown-swatches/marked` | [marked](https://30blackbirds.github.io/markdown-swatches/marked)                                     |
| markdown-it        | `colorPreviewPlugin` from `markdown-swatches`           | `md.use(colorPreviewPlugin)`                                                                          |

## What you can write

### Colors in text and code

```md
The primary color is `#3b82f6`, and the button uses `bg-blue-500`.
```

| Format       | Examples                                                           |
| ------------ | ------------------------------------------------------------------ |
| Hex          | `#f00` `#ff6600` `#ff660080`                                       |
| RGB          | `rgb(255, 100, 0)` `rgba(255, 100, 0, 0.5)` `rgb(255 100 0 / 50%)` |
| HSL          | `hsl(30, 100%, 50%)` `hsl(30 100% 50% / 50%)`                      |
| OKLCH, OKLAB | `oklch(70% 0.15 30)` `oklab(70% 0.1 -0.05)`                        |
| Named        | `cornflowerblue` `rebeccapurple`                                   |
| Tailwind     | `bg-blue-500` `text-emerald-600` `border-rose-400`                 |

Colors in CSS, SCSS, JS and TS code blocks get a swatch too. So does `var(--my-color)`, when the page defines the variable.

### Palettes and strips

```md
:::colors
#ef4444 #f97316 #eab308 #22c55e #3b82f6 #8b5cf6 #ec4899
:::

:::colors-strip
#1e3a8a #1d4ed8 #3b82f6 #93c5fd #dbeafe
:::
```

### Token tables

```md
:::colors
| Color   | Token   | CSS Variable    | Purpose             |
| ------- | ------- | --------------- | ------------------- |
| #0059b3 | primary | --color-primary | Primary brand color |
| #22c55e | success | --color-success | Success feedback    |
:::
```

### States side by side

```md
:::colors-compare
| Token   | Default | Hover   | Active  |
| ------- | ------- | ------- | ------- |
| primary | #2563eb | #1d4ed8 | #1e40af |
| danger  | #dc2626 | #b91c1c | #991b1b |
:::
```

### Contrast

```md
:::colors-contrast
| Foreground | Background | Usage            |
| ---------- | ---------- | ---------------- |
| #ffffff    | #2563eb    | White on primary |
| #1e293b    | #ffffff    | Body text        |
:::
```

The ratio is calculated for you, and marked AA or AAA.

## Point, click or use the keyboard

![A tooltip over a green swatch, with the color as HEX, RGB and HSL and its contrast against white and black](https://raw.githubusercontent.com/30Blackbirds/markdown-swatches/main/images/tooltip.png)

Hover to see the values, and click to copy. With the keyboard, Tab goes to a block, the arrow keys move inside it, Enter copies and Esc closes the tooltip.

## Use the color parser on its own

```ts
import { extractColor, extractTailwindColor, findColorsInText } from 'markdown-swatches'

extractColor('rebeccapurple') // 'rebeccapurple'
extractColor('not a color') // null
extractTailwindColor('bg-blue-500') // '#3b82f6'
findColorsInText('color: #ff6600;') // [{ value: '#ff6600', index: 7, length: 7 }]
```

All functions are in the [API reference](https://30blackbirds.github.io/markdown-swatches/api).

## Coming from vitepress-plugin-color-preview?

This is the same package with a new name. Install `markdown-swatches`, and change the name in your imports.

## Contributing

Ideas, bug reports and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md), and have a look at [static-mermaid](https://github.com/30Blackbirds/static-mermaid) if your pages need diagrams too.

<!-- ALL-CONTRIBUTORS-LIST:START -->
<table>
  <tr>
    <td align="center"><a href="https://github.com/allanasp"><img src="https://github.com/allanasp.png" width="80px;" alt=""/><br /><sub><b>Allan Asp</b></sub></a></td>
  </tr>
</table>
<!-- ALL-CONTRIBUTORS-LIST:END -->

## License

[MIT](LICENSE)
