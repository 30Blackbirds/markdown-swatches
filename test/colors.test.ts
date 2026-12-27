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
  ])('finds %s', (color) => {
    expect(extractColor(color)).toBe(color)
  })

  it.each(['not a color', '#ff660', 'color: #ff6600', '#ff6600;'])(
    'finds nothing in %s',
    (text) => {
      expect(extractColor(text)).toBeNull()
    },
  )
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
})
