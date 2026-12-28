# Agent Guidelines

## Project Overview

Plugin that renders color swatches next to CSS color values and Tailwind classes in markdown, for VitePress (markdown-it), marked, and generators with remark or Sätteri (Astro, Docusaurus). Published on npm as `vitepress-plugin-color-preview`.

## Architecture

```
src/
├── colors.ts        # Color detection regex patterns, extractColor, findColorsInText
├── named-colors.ts  # The named CSS colors and their hex values
├── rgb.ts           # Any supported color as red, green, blue and alpha, without a browser
├── contrast.ts      # WCAG ratio and badge, shared by render.ts and client.ts
├── tailwind.ts      # Tailwind v3 default palette + extractTailwindColor
├── render.ts        # HTML for swatches and :::colors blocks, free of any markdown parser
├── plugin.ts        # markdown-it adapter
├── marked.ts        # marked adapter
├── remark.ts        # remark adapter (Docusaurus, Astro), also for MDX
├── satteri.ts       # Sätteri adapter (Astro)
├── tree.ts          # What remark and Sätteri share: finds blocks in the tree, makes nodes
├── hast.ts          # Reads the HTML of render.ts as elements, since MDX takes no HTML
├── transformer.ts   # Shiki transformer (fenced code block swatches)
├── keyboard.ts      # Browser-side: tab order, arrow keys and names of swatches
├── client.ts        # Browser-side: hover tooltips, contrast of var() colors, format conversion, click-to-copy
├── style.css        # All styles including dark mode support
└── index.ts         # Public API exports (server-side only)
```

Three entry points are built by tsup:

- `dist/index.js` — server-side (markdown-it plugin + Shiki transformer + utilities)
- `dist/marked.js` — marked extension
- `dist/remark.js`, `dist/satteri.js` — plugins for remark and Sätteri
- `dist/client.js` — browser-side (setupColorPreview interactive features)
- `dist/style.css` — copied from src during build

## Key Concepts

- **Shared core**: new output goes in `render.ts`, never in an adapter. `test/adapters.test.ts` checks that both adapters give the same HTML
- **Inline code**: the adapters pass inline code to `renderInlineColor`, which puts `<span class="color-swatch">` before color text
- **Fenced code blocks**: `transformer.ts` uses Shiki's `span` hook to inject swatches into tokenized code
- **Palette container**: `plugin.ts` registers a block rule for `:::colors ... :::` syntax
- **Tailwind detection**: Matches utility class patterns like `bg-blue-500` and resolves to hex via the palette map
- **Client interactivity**: Uses DOM event delegation (mouseover/mouseout/click) — works with VitePress SPA navigation
- **Color parsing on client**: Uses browser's CSS engine (`el.style.color` + `getComputedStyle`) to parse any CSS color to RGB

## Commands

```bash
npm run build        # Build with tsup (ESM + DTS + CSS copy)
npm run dev          # Watch mode
npm run typecheck    # tsc --noEmit
npm test             # Vitest
npm run test:browser # client.ts in Chromium; BROWSERS=chromium,firefox,webkit for more
npm run lint         # ESLint on src/ and test/
npm run format       # Prettier on src/, test/ and root config files
```

## Docs

Local VitePress site in `docs/` that imports directly from `src/` for development:

```bash
cd docs && npm install && npm run dev
```

Deployed automatically to GitHub Pages on push to main.

## Conventions

- ESM only (`"type": "module"`)
- No semicolons (Prettier config: `semi: false`)
- Single quotes, trailing commas
- Conventional commits enforced by commitlint (e.g. `feat:`, `fix:`, `docs:`, `chore:`)
- Pre-commit hook runs lint-staged (ESLint + Prettier on staged files)
- Never add `Co-Authored-By` to commits

## Adding a New Color Format

1. Add regex pattern in `src/colors.ts`
2. Add it to the `COLOR_PATTERN` combined regex (order matters — longer patterns first)
3. Test in playground with inline code and fenced code blocks
4. If the format needs special client-side parsing, the browser's `getComputedStyle` handles it automatically

## Adding a New Tailwind Utility Prefix

Add the prefix to `TW_PREFIXES` in `src/tailwind.ts`.

## Publishing

```bash
npm version patch|minor|major
npm run build
npm publish
git push origin main --tags
```
