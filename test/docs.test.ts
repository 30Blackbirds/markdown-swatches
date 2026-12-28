import { readdirSync, readFileSync } from 'node:fs'
import MarkdownIt from 'markdown-it'
import { describe, expect, it } from 'vitest'
import { colorPreviewPlugin } from '../src/index'

const md = new MarkdownIt({ html: true }).use(colorPreviewPlugin)
const pages = [
  'README.md',
  ...readdirSync('docs')
    .filter((file) => file.endsWith('.md'))
    .map((file) => `docs/${file}`),
]

describe('documentation', () => {
  // A formatter once put the end of the blocks inside the tables
  it.each(pages)('%s has all its blocks drawn', (page) => {
    const source = readFileSync(page, 'utf8')
    const outsideCode = source.replace(/^(`{3,})[^]*?^\1$/gm, '')
    const blocks = outsideCode.match(/^:::colors/gm)?.length ?? 0
    const html = md.render(source)
    const drawn = html.match(/<div class="color-(?:palette|strip|token-table)/g)?.length ?? 0
    expect(drawn).toBe(blocks)
    expect(html.replace(/<pre>[^]*?<\/pre>/g, '')).not.toMatch(/<(p|td)[^>]*>:::(?:colors|<)/)
  })
})
