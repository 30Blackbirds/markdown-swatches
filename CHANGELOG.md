# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/),
and this project adheres to [Semantic Versioning](https://semver.org/).

## [0.8.1] - 2026-12-28

### Changed

- The repository and the documentation have moved to [30Blackbirds/markdown-swatches](https://github.com/30Blackbirds/markdown-swatches) and [30blackbirds.github.io/markdown-swatches](https://30blackbirds.github.io/markdown-swatches/). The code is the same as in 0.8.0
- A new README, with pictures and a setup for each generator

## [0.8.0] - 2026-12-28

### Added

- Swatches and `:::colors` blocks in Astro, Starlight, Docusaurus and other generators, in Markdown and in MDX: `remarkColorPreview` from `markdown-swatches/remark`, and `satteriColorPreview` from `markdown-swatches/satteri`
- The dark style is also used with `data-theme="dark"`

### Changed

- The package has a new name, `markdown-swatches`, since it is not only for VitePress. Install it instead of `vitepress-plugin-color-preview` and change the name in your imports. Nothing else is different
- Outside VitePress, text in tables and labels takes the color of the page, so that it can be read on a dark one

## [0.7.0] - 2026-12-28

### Added

- Swatches and table cells can be used with the keyboard. Tab goes to a block, the arrow keys move inside it, Enter or space copies, and Esc closes the tooltip
- Screen readers read a swatch as a button with its color, then the formats and contrast, and say when something is copied

### Changed

- The badges for contrast are darker and a little larger, so that they are easy to read themselves
- Column headers are marked as such, and columns without a name no longer have an empty header

### Fixed

- The tables on the documentation page about contrast are back

## [0.6.0] - 2026-12-28

### Added

- Contrast ratios in `:::colors-contrast` are in the HTML, so they show up without JavaScript, in feeds and in apps that use the marked extension. The client script only works out colors that a browser has to look up, such as `var(--brand)`

## [0.5.2] - 2026-12-28

### Fixed

- Names such as `#add-btn` and `#fade-in`, entities such as `&#1234;` and private methods such as `this.#add()` get no swatch in code blocks
- `rgb()`, `hsl()`, `oklch()` and `oklab()` are found with decimals, percentages, angle units and `none`
- Colors with spaces, such as `rgb(0, 89, 179)`, and Tailwind classes work in `:::colors`, and colors with spaces in `:::colors-strip`

### Changed

- TypeScript finds the types first in `exports`, and the changelog is in the package

## [0.5.1] - 2026-12-27

### Fixed

- The marked extension no longer slows down long documents
- Contrast ratios: a value that is not a color gets no ratio, colors with transparency are counted as they look, and formats such as `oklch()` get one too
- Contrast ratios and `var()` swatches also show up after going to a page with another layout
- The contrast column is in line with the rest of the table
- Click to copy works on plain http and without permission to the clipboard, where the browser allows it

## [0.5.0] - 2026-12-27

### Added

- `vitepress-plugin-color-preview/marked`: the same inline swatches and `:::colors` blocks for apps that render markdown with marked 15 or later
- Tests, run in CI and before publishing

### Changed

- The HTML for swatches and palettes is made in one place that both adapters use. The output in VitePress is the same as before
- `markdown-it` and `marked` are optional peer dependencies
- Links point to the 30Blackbirds organization

### Fixed

- A palette value that contains `;` is shown as text, without a swatch
- The tooltip sets its preview color through the style API

## [0.4.1] - 2026-03-03

### Fixed

- The npm package includes the README

## [0.4.0] - 2026-03-03

### Added

- `:::colors-strip`: a continuous color bar
- `:::colors-compare`: token variants side by side
- `:::colors-contrast`: WCAG contrast ratios for pairs of colors
- Click a table cell to copy its text
- Swatches for `var(--*)` references in code blocks

## [0.3.2] - 2026-03-01

### Added

- Click on any swatch to pin the tooltip open (shows formats + WCAG contrast)
- Click the same swatch again or click elsewhere to dismiss
- Hover still works for quick previews

### Fixed

- Tooltip preview now uses CSS `--swatch` variable for correct checkered background on transparent colors

## [0.3.1] - 2026-03-01

### Fixed

- Tooltip and click-to-copy now use `[data-color]` attribute selector instead of class-based matching, ensuring interactivity works for all swatch types including design token tables

## [0.3.0] - 2026-03-01

### Added

- Design token table: use markdown table syntax inside `:::colors` blocks
- Token tables support color swatch, token name, CSS variable, purpose, and any custom columns
- Header and separator rows are optional
- Tailwind classes work in the color column
- Hover tooltips and click-to-copy on token table swatches
- New docs page for Design Tokens feature

## [0.2.0] - 2026-03-01

### Added

- Getting Started page with installation and configuration guide
- API Reference page with all exported functions documented
- Usage sections on all feature pages (inline, code blocks, palettes, tailwind)
- `llms.txt` and `llms-full.txt` for AI agent consumption
- Top navigation with Guide and API links
- GitHub social link in docs

### Changed

- Restructured docs sidebar into Introduction, Features, and Reference sections
- Updated homepage with feature list and Get Started action
- Fixed Shiki transformer link to shiki.style

### Fixed

- Upgraded npm in publish workflow for OIDC trusted publishing (requires npm >= 11.5.1)

## [0.1.4] - 2026-03-01

### Changed

- Renamed `playground/` to `docs/`

## [0.1.3] - 2026-03-01

### Added

- Live demo link in README and npm homepage
- GitHub Pages deployment for docs

## [0.1.2] - 2026-03-01

### Added

- Screenshots in README (front, tailwind, tooltip)
- Contributors section in README

## [0.1.1] - 2026-03-01

### Added

- README with full usage documentation
- CONTRIBUTING.md
- GitHub issue templates and PR template
- Prettier, ESLint, commitlint, husky setup

## [0.1.0] - 2026-03-01

### Added

- Inline code color swatches (hex, rgb, hsl, oklch, oklab, named colors)
- Fenced code block swatches via Shiki transformer
- `:::colors` palette container
- Tailwind CSS class detection (all default v3 colors)
- Click-to-copy on swatches
- Hover tooltip with WCAG contrast ratios (AA/AAA badges)
- Hover tooltip with format conversion (HEX, RGB, HSL)
- Dark mode support for VitePress
- VitePress docs site
