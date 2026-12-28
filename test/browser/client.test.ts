import { readFileSync } from 'node:fs'
import { build } from 'esbuild'
import MarkdownIt from 'markdown-it'
import * as playwright from 'playwright'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { colorPreviewPlugin } from '../../src/index'
import { NAMED_COLORS } from '../../src/named-colors'

type BrowserName = 'chromium' | 'firefox' | 'webkit'
const names = (process.env.BROWSERS ?? 'chromium').split(',') as BrowserName[]

const md = new MarkdownIt().use(colorPreviewPlugin)
const style = readFileSync('src/style.css', 'utf8')
const contrast = (...rows: string[]) =>
  md.render(
    `:::colors-contrast\n| Text | Back | Use |\n| --- | --- | --- |\n${rows.join('\n')}\n:::`,
  )

/** The same without the ratios, as for colors that only the browser knows */
const forBrowser = (...rows: string[]) =>
  contrast(...rows).replace(/ data-initialized>.*?<\/td>/g, '></td>')

let script: string
beforeAll(async () => {
  const { outputFiles } = await build({
    entryPoints: ['src/client.ts'],
    bundle: true,
    format: 'iife',
    globalName: 'client',
    write: false,
  })
  script = outputFiles[0].text
})

describe.each(names)('client in %s', (name) => {
  let browser: playwright.Browser
  let page: playwright.Page
  beforeAll(async () => {
    browser = await playwright[name].launch()
  })
  afterAll(() => browser.close())
  beforeEach(async () => {
    await page?.close()
    page = await browser.newPage()
  })

  async function open(html: string) {
    await page.setContent(`<style>${style}</style><main>${html}</main>`)
    await page.addScriptTag({ content: `${script};client.setupColorPreview()` })
  }
  const ratios = () => page.locator('.color-contrast-cell').allTextContents()
  const tooltip = () => page.locator('.color-preview-tooltip.visible')

  it('works out contrast ratios', async () => {
    await open(forBrowser('| #ffffff | #2563eb | A |', '| black | hsl(0 0% 100%) | B |'))
    expect(await ratios()).toEqual(['5.17:1 AA', '21.00:1 AAA'])
  })

  it('gives the ratio in the HTML too, and leaves it alone', async () => {
    await page.setContent(contrast('| #ffffff | #2563eb | A |'))
    expect(await ratios()).toEqual(['5.17:1 AA'])
    await open(contrast('| #ffffff | #2563eb | A |').replace('5.17', '9.99'))
    expect(await ratios()).toEqual(['9.99:1 AA'])
  })

  it('works out ratios for variables', async () => {
    await open(
      '<style>:root { --brand: #2563eb }</style>' + contrast('| #fff | var(--brand) | A |'),
    )
    expect(await ratios()).toEqual(['5.17:1 AA'])
  })

  it('agrees with the HTML about every kind of color', async () => {
    const steps = [0, 13.5, 40, 77, 100]
    const colors = [
      ...NAMED_COLORS.keys(),
      ...[
        '#abc',
        '#abc8',
        '#12345678',
        'rgb(1, 20, 200, 0.4)',
        'rgb(10% 50% 90%)',
        'rgb(none 9.5 300)',
      ],
      ...['hsl(0.4turn 50% 40%)', 'hsl(200grad 50% 40%)', 'hsl(2rad 50% 40%)', 'hsl(-30 90% 40%)'],
      ...[
        'oklab(60% 40% -20%)',
        'oklab(0.6 none 0.1 / 50%)',
        'oklch(70% 50% 1.5rad)',
        'hsl(200 50 40)',
      ],
      ...steps.flatMap((a) =>
        steps.flatMap((b) => [
          `rgb(${a} ${b} ${a + b})`,
          `hsl(${a * 3.6}, ${b}%, ${(a + b) / 2}%)`,
          `oklch(${a}% ${b / 400} ${a + b})`,
          `oklab(${a}% ${(b - 50) / 200} ${(50 - a) / 200} / ${b}%)`,
        ]),
      ),
    ]
    const rows = colors.map((color) => `| ${color} | #fff | |`)
    await open(forBrowser(...rows))
    const inBrowser = await ratios()
    await page.setContent(contrast(...rows))
    const inHtml = await ratios()

    const far = colors
      .map((color, i) => ({ color, html: inHtml[i], browser: inBrowser[i] }))
      .filter(({ html, browser }) => {
        // One step of 255 in a color may be rounded the other way
        const [a, b] = [parseFloat(html), parseFloat(browser)]
        return !(Math.abs(a - b) <= 0.015 * b)
      })
    expect(far).toEqual([])
  })

  it('counts what shows through a color', async () => {
    await open(forBrowser('| rgb(0 0 0 / 10%) | #fff | A |'))
    expect(await ratios()).toEqual(['1.25:1 Fail'])
  })

  it('reads colors that are not computed to rgb', async () => {
    await open(forBrowser('| oklch(100% 0 0) | oklch(0% 0 0) | A |'))
    expect(await ratios()).toEqual(['21.00:1 AAA'])
  })

  it('gives no ratio for what is not a color', async () => {
    await open(forBrowser('| #fff | bogus | A |', '| var(--unknown) | #fff | B |'))
    expect(await ratios()).toEqual(['', ''])
  })

  it('comes to rest, also with values it cannot read', async () => {
    await open(forBrowser('| #fff | bogus | A |'))
    const changes = await page.evaluate(async () => {
      let count = 0
      new MutationObserver((records) => (count += records.length)).observe(document.body, {
        childList: true,
        subtree: true,
      })
      await new Promise((resolve) => setTimeout(resolve, 200))
      return count
    })
    expect(changes).toBe(0)
  })

  it('works out ratios on a page that replaces the first', async () => {
    await open('<div class="vp-doc"></div>')
    await page.evaluate((html) => {
      document.querySelector('main')!.innerHTML = `<div class="vp-doc">${html}</div>`
    }, forBrowser('| #000 | #fff | A |'))
    await expect.poll(ratios).toEqual(['21.00:1 AAA'])
  })

  it('keeps the contrast column in line', async () => {
    await open(contrast('| #000 | #fff | A |'))
    const heights = await page
      .locator('tbody td')
      .evaluateAll((cells) => cells.map((cell) => cell.getBoundingClientRect().height))
    expect(new Set(heights).size).toBe(1)
  })

  it('shows the formats of a color, and nothing for other values', async () => {
    await open(`${md.render('`#3b82f6`')}<i data-color="primary">x</i>`)
    await page.locator('i').hover()
    expect(await tooltip().count()).toBe(0)
    await page.locator('.color-swatch').hover()
    await tooltip().waitFor()
    expect(await tooltip().textContent()).toContain('hsl(217, 91%, 60%)')
  })

  it('shows the color of a variable in code, when it has one', async () => {
    await open(
      '<style>:root { --brand: #3b82f6 }</style><i data-var="--brand">a</i><b data-var="--unknown">b</b>',
    )
    expect(await page.locator('i .color-swatch').getAttribute('data-color')).toBe('#3b82f6')
    expect(await page.locator('b .color-swatch').count()).toBe(0)
  })

  it('shows text from a page as text', async () => {
    await open(md.render(':::colors\n"><img/src="x"onerror="window.ran=true">\n:::'))
    await page.locator('.palette-swatch').hover()
    await page.waitForTimeout(100)
    expect(await page.locator('.color-preview-tooltip img').count()).toBe(0)
    expect(await page.evaluate(() => 'ran' in window)).toBe(false)
  })

  it('copies without access to the clipboard', async () => {
    await open(md.render('`#3b82f6`'))
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'clipboard', { value: undefined })
      document.addEventListener('copy', () => {
        document.title =
          String(getSelection()) || (document.activeElement as HTMLTextAreaElement).value
      })
    })
    await page.locator('.color-swatch').click()
    await page.locator('.color-swatch.copied').waitFor()
    expect(await page.title()).toBe('#3b82f6')
  })
})
