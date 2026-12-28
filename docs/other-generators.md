# Astro, Docusaurus and others

The same swatches and `:::colors` blocks work in site generators that read Markdown with [remark](https://github.com/remarkjs/remark) or [Sätteri](https://satteri.bruits.org), in `.md` and in `.mdx` files.

```sh
npm install vitepress-plugin-color-preview
```

Every generator needs three things: a plugin for Markdown, the style sheet, and one call to `setupColorPreview()` if you want tooltips and click to copy.

## Astro

```js
// astro.config.mjs
import { satteri } from '@astrojs/markdown-satteri'
import { defineConfig } from 'astro/config'
import { colorPreviewTransformer } from 'vitepress-plugin-color-preview'
import { satteriColorPreview } from 'vitepress-plugin-color-preview/satteri'

export default defineConfig({
  markdown: {
    processor: satteri({ mdastPlugins: [satteriColorPreview()] }),
    // Swatches in code blocks
    shikiConfig: { transformers: [colorPreviewTransformer()] },
  },
})
```

Then, in the layout of your pages:

```astro
---
import 'vitepress-plugin-color-preview/style.css'
---

<slot />

<script>
  import { setupColorPreview } from 'vitepress-plugin-color-preview/client'
  setupColorPreview()
</script>
```

If your site uses remark, the processor is this one:

```js
import { unified } from '@astrojs/markdown-remark'
import { remarkColorPreview } from 'vitepress-plugin-color-preview/remark'

const processor = unified({ remarkPlugins: [remarkColorPreview] })
```

### Starlight

The Markdown plugin is the same. The style sheet goes in `customCss`:

```js
starlight({
  title: 'My docs',
  customCss: ['vitepress-plugin-color-preview/style.css'],
})
```

## Docusaurus

```js
// docusaurus.config.js
import { remarkColorPreview } from 'vitepress-plugin-color-preview/remark'

export default {
  clientModules: ['./src/colors.js'],
  presets: [
    [
      'classic',
      {
        docs: { remarkPlugins: [[remarkColorPreview, { jsx: true }]] },
        theme: { customCss: './src/css/custom.css' },
      },
    ],
  ],
}
```

```js
// src/colors.js
import { setupColorPreview } from 'vitepress-plugin-color-preview/client'

export function onRouteDidUpdate() {
  setupColorPreview()
}
```

```css
/* src/css/custom.css */
@import 'vitepress-plugin-color-preview/style.css';
```

Docusaurus has a component of its own for code, and it would show an inline color as a whole code block. `jsx: true` keeps the color away from it. Docusaurus highlights code blocks with Prism, so there are no swatches in those.

## Anything else with remark

```js
import rehypeStringify from 'rehype-stringify'
import remarkGfm from 'remark-gfm'
import remarkParse from 'remark-parse'
import remarkRehype from 'remark-rehype'
import { unified } from 'unified'
import { remarkColorPreview } from 'vitepress-plugin-color-preview/remark'

const html = await unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkColorPreview)
  .use(remarkRehype)
  .use(rehypeStringify)
  .process(markdown)
```

A plugin that cleans the HTML, such as `rehype-sanitize`, has to keep `class`, `style` and the `data-*` attributes.

## Light and dark

Text takes the color of your page. The dark style is used when a parent has the class `dark` or `data-theme="dark"`. See [Colors and fonts](/marked#colors-and-fonts) to set your own.

## Good to know

- Leave an empty line before `:::colors`, as in VitePress.
- A plugin that changes other parts of the page does no harm, but one that gives remark a different text than the file has must run after this one.
