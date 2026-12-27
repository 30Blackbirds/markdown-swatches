import { describe, expect, it } from 'vitest'
import { extractColor, extractTailwindColor, findColorsInText } from '../src/index'

describe('extractColor', () => {
  it.each([
    '#f00',
    '#ff6600',
    '#ff660080',
    'rgb(255, 100, 0)',
    'rgba(255, 100, 0, 0.5)',
    'rgb(255 100 0 / 50%)',
    'hsl(30, 100%, 50%)',
    'hsl(30 100% 50% / 50%)',
    'oklch(70% 0.15 30)',
    'oklab(70% 0.1 -0.05)',
    'rebeccapurple',
    '#f008',
    'rgb(239.5, 68, 68)',
    'rgb(100%, 0%, 0%)',
    'rgb(0 0 0 / .5)',
    'rgba(255 100 0 / 50%)',
    'rgb(255, 100, 0, 50%)',
    'hsl(142.5, 71.2%, 45.1%)',
    'hsl(142deg 71% 45%)',
    'hsl(-0.5turn 71% 45%)',
    'hsl(none 0% 50%)',
    'oklch(0.7 37.5% 30deg)',
    'oklch(70% 0.15 none / none)',
    'RGB(255 100 0)',
  ])('finds %s', (color) => {
    expect(extractColor(color)).toBe(color)
  })

  it.each([
    'not a color',
    '#ff660',
    'color: #ff6600',
    '#ff6600;',
    '#add-btn',
    'rgb(wrong)',
    'rgb(1, 2)',
    'rgb(100%, 0, 0)',
    'hsl(142, 71, 45)',
    'oklch(1.2.3 0 0)',
  ])('finds nothing in %s', (text) => {
    expect(extractColor(text)).toBeNull()
  })
})

describe('extractTailwindColor', () => {
  it('gives the hex value of a color class', () => {
    expect(extractTailwindColor('bg-blue-500')).toBe('#3b82f6')
    expect(extractTailwindColor('border-black')).toBe('#000000')
  })

  it('leaves other classes alone', () => {
    expect(extractTailwindColor('p-4')).toBeNull()
    expect(extractTailwindColor('bg-custom-500')).toBeNull()
  })
})

describe('findColorsInText', () => {
  it('says where each color is', () => {
    expect(findColorsInText('color: #ff6600; background: rgb(0, 128, 255);')).toEqual([
      { value: '#ff6600', index: 7, length: 7 },
      { value: 'rgb(0, 128, 255)', index: 28, length: 16 },
    ])
  })

  it.each([
    '#add-btn, #fade-in, #bead-list { }',
    '<a href="#c0ffee-x">',
    '#add_btn',
    '&#1234;',
    'this.#add()',
    'my-rgb(0 0 0)',
    'myrgb(0 0 0)',
  ])('finds nothing in %s', (text) => {
    expect(findColorsInText(text)).toEqual([])
  })

  it('finds a color next to other text', () => {
    const values = (text: string) => findColorsInText(text).map(({ value }) => value)
    expect(values('border:1px solid#fff}')).toEqual(['#fff'])
    expect(values('linear-gradient(#fff,rgb(0 0 0/50%))')).toEqual(['#fff', 'rgb(0 0 0/50%)'])
  })

  it('is quick on a long line that is almost a color', () => {
    const start = performance.now()
    for (const part of ['rgb(', '1', ' ', '1 ', '#ad', 'rgb(1 ']) {
      findColorsInText('rgb(1' + part.repeat(20_000))
    }
    expect(performance.now() - start).toBeLessThan(1000)
  })
})
