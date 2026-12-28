import { readdirSync, readFileSync } from 'node:fs'
import MarkdownIt from 'markdown-it'
import { Marked } from 'marked'
import { describe, expect, it } from 'vitest'
import { colorPreviewPlugin } from '../src/index'
import { colorPreviewExtension } from '../src/marked'

const markdownIt = new MarkdownIt().use(colorPreviewPlugin)
const marked = new Marked(colorPreviewExtension())

const adapters: [string, (source: string) => string][] = [
  ['markdown-it', (source) => markdownIt.render(source)],
  ['marked', (source) => marked.parse(source, { async: false })],
]

const PALETTES = /<div class="color-(?:palette|strip|token-table)[^]*?(?=\n<|\n*$|<p>|<h\d)/g
const SWATCHES = /<code class="color-preview">.*?<\/code>/g

describe.each(adapters)('%s', (_name, render) => {
  it('puts a swatch in front of a color in inline code', () => {
    expect(render('The brand is `#3b82f6`.')).toContain(
      '<code class="color-preview"><span class="color-swatch" style="--swatch: #3b82f6" data-color="#3b82f6"></span>#3b82f6</code>',
    )
  })

  it('shows the color of a Tailwind class', () => {
    expect(render('`bg-blue-500`')).toContain('data-color="#3b82f6"></span>bg-blue-500</code>')
  })

  it('leaves other inline code as it was', () => {
    expect(render('`a < b`')).toBe('<p><code>a &lt; b</code></p>\n')
  })

  it('shows a palette', () => {
    const html = render(':::colors\n#ef4444 #22c55e\n:::\n\nAfter')
    expect(html.match(/class="palette-swatch"/g)).toHaveLength(2)
    expect(html).toContain('<p>After</p>')
  })

  it('shows a strip', () => {
    const html = render(':::colors-strip\n#1e3a8a bg-blue-500\n:::')
    expect(html).toContain('data-color="#1e3a8a"')
    expect(html).toContain('data-color="#3b82f6"')
  })

  it.each(['colors', 'colors-strip'])('keeps a color with spaces in one piece in %s', (variant) => {
    const html = render(
      `:::${variant}\nrgb(0, 89, 179) hsl(142 71% 45%) var(--a, rgb(0, 0, 0))\n:::`,
    )
    expect([...html.matchAll(/data-color="([^"]+)"/g)].map(([, color]) => color)).toEqual([
      'rgb(0, 89, 179)',
      'hsl(142 71% 45%)',
      'var(--a, rgb(0, 0, 0))',
    ])
  })

  it('shows Tailwind classes in a palette', () => {
    const html = render(':::colors\nbg-blue-500\n:::')
    expect(html).toContain('data-color="#3b82f6"')
    expect(html).toContain('bg-blue-500</span>')
  })

  it('shows a token table with its own headings', () => {
    const html = render(':::colors\n| Color | Token |\n| --- | --- |\n| #0059b3 | primary |\n:::')
    expect(html).toContain('<th scope="col">Token</th>')
    expect(html).toContain('<td data-copy="primary">primary</td>')
  })

  it('finds the color columns of a comparison', () => {
    const html = render(
      ':::colors-compare\n| Token | Default |\n| --- | --- |\n| primary | #2563eb |\n:::',
    )
    expect(html).toContain('<td data-copy="primary">')
    expect(html).toContain('data-color="#2563eb"')
  })

  const contrastCell = (text: string, back: string) =>
    render(`:::colors-contrast\n| Text | Back |\n| --- | --- |\n| ${text} | ${back} |\n:::`).match(
      /<td class="color-contrast-cell".*?<\/td>/,
    )?.[0]

  it.each([
    ['#ffffff', '#2563eb', '5.17:1</span> <span class="cpt-wcag cpt-wcag--aa">AA<'],
    ['black', 'hsl(0 0% 100%)', '21.00:1</span> <span class="cpt-wcag cpt-wcag--aaa">AAA<'],
    ['white', 'bg-blue-600', '5.17:1</span> <span class="cpt-wcag cpt-wcag--aa">AA<'],
    ['rgb(0 0 0 / 10%)', '#fff', '1.25:1</span> <span class="cpt-wcag cpt-wcag--fail">Fail<'],
    ['oklch(100% 0 0)', 'oklch(0% 0 0)', '21.00:1</span>'],
    ['#949494', '#fff', '3.03:1</span> <span class="cpt-wcag cpt-wcag--aa18">AA18<'],
  ])('writes the ratio of %s on %s', (text, back, expected) => {
    expect(contrastCell(text, back)).toContain(
      `data-initialized><span class="cpt-contrast-ratio">${expected}`,
    )
  })

  it.each(['var(--brand)', 'bogus', 'lab(50% 20 20)'])(
    'leaves the ratio of %s to the client',
    (color) => {
      expect(contrastCell('#fff', color)).toBe(
        `<td class="color-contrast-cell" data-fg="#fff" data-bg="${color}"></td>`,
      )
    },
  )

  it('lets a block without an end run to the end', () => {
    expect(render(':::colors\n#ef4444')).toContain('data-color="#ef4444"')
  })

  it('leaves other containers alone', () => {
    expect(render(':::tip\nHello\n:::')).not.toContain('color-')
    expect(render('Text\n:::colors\n#ef4444\n:::')).not.toContain('color-palette')
  })

  it('escapes what is written in a block', () => {
    const html = render(':::colors\n"><img/src=x>\n:::')
    expect(html).not.toContain('<img')
    expect(html).toContain('data-color="&quot;&gt;&lt;img/src=x&gt;"')
  })

  it('keeps a value from adding declarations of its own', () => {
    const html = render(':::colors\nred;position:fixed\n:::')
    expect(html).not.toContain('style=')
    expect(html).toContain('red;position:fixed</span>')
  })
})

describe('the adapters', () => {
  const colors = (html: string) => [
    ...(html.match(PALETTES) ?? []),
    ...(html.match(SWATCHES) ?? []),
  ]
  const pages = readdirSync('docs')
    .filter((name) => name.endsWith('.md'))
    .map((name) => {
      const source = readFileSync(`docs/${name}`, 'utf8').replace(/^---\n[^]*?\n---\n/, '')
      const [first, second] = adapters.map(([, render]) => colors(render(source)))
      return { name, first, second }
    })
    .filter(({ first, second }) => first.length + second.length > 0)

  it('have pages with colors to compare', () => {
    expect(pages.length).toBeGreaterThan(8)
  })

  it.each(pages)('show the same colors on docs/$name', ({ first, second }) => {
    expect(second).toEqual(first)
  })
})

describe('marked on a long document', () => {
  it('does not read the rest of the document again at every block', () => {
    const source = 'A paragraph with `#3b82f6` in it.\n\n'.repeat(4000)
    const time = (parser: Marked) => {
      const start = performance.now()
      parser.parse(source)
      return performance.now() - start
    }
    const plain = new Marked()
    time(plain)
    // It was 60 times slower before; the margin is for a busy machine
    expect(time(marked)).toBeLessThan(10 * Math.max(time(plain), 20))
  })
})
