import { defineConfig } from 'vitepress'
import { colorPreviewPlugin, colorPreviewTransformer } from '../../src/index'

export default defineConfig({
  title: 'markdown-swatches',
  description: 'Color swatches in Markdown, for VitePress, Astro, Docusaurus and marked',
  base: '/vitepress-plugin-color-preview/',
  head: [
    ['meta', { property: 'og:title', content: 'markdown-swatches' }],
    [
      'meta',
      {
        property: 'og:description',
        content: 'Color swatches in Markdown, for VitePress, Astro, Docusaurus and marked',
      },
    ],
    ['meta', { name: 'twitter:card', content: 'summary' }],
  ],
  themeConfig: {
    nav: [
      { text: 'Guide', link: '/getting-started' },
      { text: 'API', link: '/api' },
    ],
    sidebar: [
      {
        text: 'Introduction',
        items: [
          { text: 'Getting Started', link: '/getting-started' },
          { text: 'Astro, Docusaurus and others', link: '/other-generators' },
          { text: 'marked', link: '/marked' },
        ],
      },
      {
        text: 'Features',
        items: [
          { text: 'Inline Colors', link: '/inline' },
          { text: 'Code Blocks', link: '/code-blocks' },
          { text: 'Color Palettes', link: '/palette' },
          { text: 'Color Strips', link: '/strip' },
          { text: 'Token Table', link: '/tokens' },
          { text: 'Token Comparison', link: '/compare' },
          { text: 'Contrast Checker', link: '/contrast' },
          { text: 'Tailwind Classes', link: '/tailwind' },
        ],
      },
      {
        text: 'Understanding',
        items: [
          { text: 'Design Tokens', link: '/understanding-tokens' },
          { text: 'Contrast & WCAG', link: '/understanding-contrast' },
        ],
      },
      {
        text: 'Reference',
        items: [{ text: 'API', link: '/api' }],
      },
    ],
    socialLinks: [
      { icon: 'github', link: 'https://github.com/30Blackbirds/vitepress-plugin-color-preview' },
    ],
  },
  markdown: {
    config(md) {
      md.use(colorPreviewPlugin)
    },
    codeTransformers: [colorPreviewTransformer()],
  },
})
