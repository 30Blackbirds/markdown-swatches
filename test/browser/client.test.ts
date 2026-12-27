import { readFileSync } from 'node:fs'
import { build } from 'esbuild'
import MarkdownIt from 'markdown-it'
import * as playwright from 'playwright'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { colorPreviewPlugin } from '../../src/index'

type BrowserName = 'chromium' | 'firefox' | 'webkit'
const names = (process.env.BROWSERS ?? 'chromium').split(',') as BrowserName[]

const md = new MarkdownIt().use(colorPreviewPlugin)
const style = readFileSync('src/style.css', 'utf8')
const contrast = (...rows: string[]) =>
  md.render(
    `:::colors-contrast\n| Text | Back | Use |\n| --- | --- | --- |\n${rows.join('\n')}\n:::`,
  )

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
    await open(contrast('| #ffffff | #2563eb | A |', '| black | hsl(0 0% 100%) | B |'))
    expect(await ratios()).toEqual(['5.17:1 AA', '21.00:1 AAA'])
  })

  it('counts what shows through a color', async () => {
    await open(contrast('| rgb(0 0 0 / 10%) | #fff | A |'))
    expect(await ratios()).toEqual(['1.25:1 Fail'])
  })

  it('reads colors that are not computed to rgb', async () => {
    await open(contrast('| oklch(100% 0 0) | oklch(0% 0 0) | A |'))
    expect(await ratios()).toEqual(['21.00:1 AAA'])
  })

  it('gives no ratio for what is not a color', async () => {
    await open(contrast('| #fff | bogus | A |', '| var(--unknown) | #fff | B |'))
    expect(await ratios()).toEqual(['', ''])
  })

  it('comes to rest, also with values it cannot read', async () => {
    await open(contrast('| #fff | bogus | A |'))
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
    }, contrast('| #000 | #fff | A |'))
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
