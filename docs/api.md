# API Reference

## Server-side exports

Imported from `vitepress-plugin-color-preview`.

### `colorPreviewPlugin`

A markdown-it plugin that adds color swatches to inline code and enables `:::colors` palette blocks (including `:::colors-strip`, `:::colors-compare`, and `:::colors-contrast` variants).

```ts
import { colorPreviewPlugin } from 'vitepress-plugin-color-preview'

// In VitePress config:
markdown: {
  config(md) {
    md.use(colorPreviewPlugin)
  }
}
```

### `colorPreviewTransformer()`

A [Shiki transformer](https://shiki.style/guide/transformers) that adds color swatches inside fenced code blocks and marks `var(--*)` references for runtime resolution. Returns a transformer object.

```ts
import { colorPreviewTransformer } from 'vitepress-plugin-color-preview'

// In VitePress config:
markdown: {
  codeTransformers: [colorPreviewTransformer()]
}
```

### `extractColor(text)`

Checks if a string is an exact color value. Returns the color string or `null`.

```ts
import { extractColor } from 'vitepress-plugin-color-preview'

extractColor('#ff6600') // '#ff6600'
extractColor('rebeccapurple') // 'rebeccapurple'
extractColor('rgb(255, 0, 0)') // 'rgb(255, 0, 0)'
extractColor('not a color') // null
extractColor('hello') // null
```

### `findColorsInText(text)`

Finds all color values within a string. Returns an array of matches with position info.

```ts
import { findColorsInText } from 'vitepress-plugin-color-preview'

findColorsInText('color: #ff6600; background: rgb(0, 128, 255);')
// [
//   { value: '#ff6600', index: 7, length: 7 },
//   { value: 'rgb(0, 128, 255)', index: 27, length: 16 }
// ]
```

### `isNamedColor(text)`

Checks if a string is a valid CSS named color.

```ts
import { isNamedColor } from 'vitepress-plugin-color-preview'

isNamedColor('coral') // true
isNamedColor('rebeccapurple') // true
isNamedColor('banana') // false
```

### `extractTailwindColor(className)`

Resolves a Tailwind CSS utility class to its hex color. Returns the hex string or `null`. Supports all default Tailwind v3 colors.

```ts
import { extractTailwindColor } from 'vitepress-plugin-color-preview'

extractTailwindColor('bg-blue-500') // '#3b82f6'
extractTailwindColor('text-red-600') // '#dc2626'
extractTailwindColor('border-black') // '#000000'
extractTailwindColor('p-4') // null
extractTailwindColor('bg-custom-500') // null
```

## marked

Imported from `vitepress-plugin-color-preview/marked`.

### `colorPreviewExtension()`

A [marked](https://marked.js.org) extension with the same inline swatches and `:::colors` blocks as `colorPreviewPlugin`. See [marked](/marked).

```ts
import { colorPreviewExtension } from 'vitepress-plugin-color-preview/marked'

marked.use(colorPreviewExtension())
```

## remark

Imported from `vitepress-plugin-color-preview/remark`.

### `remarkColorPreview`

A [remark](https://github.com/remarkjs/remark) plugin with the same inline swatches and `:::colors` blocks, for Markdown and MDX. See [Astro, Docusaurus and others](/other-generators).

| Option | Default | What it does                                                                                            |
| ------ | ------- | ------------------------------------------------------------------------------------------------------- |
| `jsx`  | `false` | Keeps inline colors away from a code component of the site. Needed in Docusaurus, and only works in MDX |

## Sätteri

Imported from `vitepress-plugin-color-preview/satteri`.

### `satteriColorPreview()`

The same for [Sätteri](https://satteri.bruits.org), the Markdown parser in Astro.

## Client-side exports

Imported from `vitepress-plugin-color-preview/client`.

### `setupColorPreview()`

Initializes interactive features using event delegation on `document`. Call once after the DOM is ready.

```ts
import { setupColorPreview } from 'vitepress-plugin-color-preview/client'

// In VitePress theme:
onMounted(() => setupColorPreview())
```

**Features enabled:**

| Feature          | Trigger               | Description                                              |
| ---------------- | --------------------- | -------------------------------------------------------- |
| Hover tooltip    | Mouse over any swatch | Shows HEX, RGB, HSL conversions and WCAG contrast ratios |
| Click to copy    | Click any swatch      | Copies the color value to clipboard with visual feedback |
| Keyboard         | Tab, arrow keys       | Tab goes to a block, and the arrow keys move inside it   |
| Copy and close   | Enter, space, Esc     | Copies like a click, and closes the tooltip              |
| Cell copy        | Click any table cell  | Copies cell text on `[data-copy]` elements               |
| WCAG badges      | Included in tooltip   | AA/AAA compliance badges against white and black         |
| Contrast cells   | `:::colors-contrast`  | WCAG ratio and badge for colors such as `var(--brand)`   |
| CSS var swatches | `var(--*)` in code    | Resolves CSS variables and injects swatches at runtime   |

## CSS

Imported from `vitepress-plugin-color-preview/style.css`.

```ts
import 'vitepress-plugin-color-preview/style.css'
```

This import is **required** for swatches to render correctly. It includes styles for:

- Inline code swatches (checkered background for transparency)
- Fenced code block swatches
- `:::colors` palette layout
- `:::colors-strip` continuous color bars
- `:::colors-compare` and `:::colors-contrast` tables
- Hover tooltips
- Click-to-copy feedback animation (swatches and table cells)
- Dark mode support (the class `dark`, or `data-theme="dark"`)
