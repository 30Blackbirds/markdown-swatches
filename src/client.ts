import { BLACK, WHITE, blend, contrastRatio, renderContrast, wcagBadge } from './contrast'
import type { RGB, RGBA } from './contrast'
import { initFocus, onItemKeydown, rememberStop } from './keyboard'

interface HSL {
  h: number
  s: number
  l: number
}

// ── Color parsing (uses the browser's CSS engine) ──────────────────

const NOT_A_COLOR = 'rgb(1, 2, 3)'

/** A color as the browser reads it, or `null` when it is not a color */
function parseColor(color: string): RGBA | null {
  // What is not a color, or an unknown variable, takes the color of the parent
  const parent = document.createElement('div')
  parent.style.color = NOT_A_COLOR
  parent.style.display = 'none'
  const el = parent.appendChild(document.createElement('div'))
  el.style.color = color
  document.body.appendChild(parent)
  const computed = getComputedStyle(el).color
  parent.remove()
  if (computed === NOT_A_COLOR) return null

  const match = computed.match(/^rgba?\(([\d.]+)[, ]+([\d.]+)[, ]+([\d.]+)(?:[, /]+([\d.]+))?\)$/)
  if (!match) return paintColor(computed)
  const [r, g, b] = match.slice(1, 4).map((part) => Math.round(parseFloat(part)))
  return { r, g, b, a: match[4] === undefined ? 1 : parseFloat(match[4]) }
}

/** Formats such as oklch are not computed to rgb, so paint one pixel and read it */
function paintColor(color: string): RGBA | null {
  const context = document.createElement('canvas').getContext('2d')
  if (!context) return null
  context.fillStyle = color
  context.fillRect(0, 0, 1, 1)
  const [r, g, b, a] = context.getImageData(0, 0, 1, 1).data
  return { r, g, b, a: a / 255 }
}

// ── Color conversions ──────────────────────────────────────────────

function rgbToHex({ r, g, b }: RGB): string {
  const hex = (n: number) => n.toString(16).padStart(2, '0')
  return `#${hex(r)}${hex(g)}${hex(b)}`
}

function rgbToHsl({ r, g, b }: RGB): HSL {
  const rn = r / 255
  const gn = g / 255
  const bn = b / 255
  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const l = (max + min) / 2

  if (max === min) return { h: 0, s: 0, l }

  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)

  const h =
    max === rn
      ? ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6
      : max === gn
        ? ((bn - rn) / d + 2) / 6
        : ((rn - gn) / d + 4) / 6

  return { h, s, l }
}

function formatRgb({ r, g, b }: RGB): string {
  return `rgb(${r}, ${g}, ${b})`
}

function formatHsl({ h, s, l }: HSL): string {
  return `hsl(${Math.round(h * 360)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`
}

// ── Tooltip positioning ────────────────────────────────────────────

function positionTooltip(tooltip: HTMLElement, anchor: Element): void {
  const rect = anchor.getBoundingClientRect()
  const tooltipRect = tooltip.getBoundingClientRect()

  let top = rect.top - tooltipRect.height - 8
  let left = rect.left + rect.width / 2 - tooltipRect.width / 2

  // Keep within viewport
  if (top < 4) top = rect.bottom + 8
  if (left < 4) left = 4
  if (left + tooltipRect.width > window.innerWidth - 4) {
    left = window.innerWidth - tooltipRect.width - 4
  }

  tooltip.style.top = `${top + window.scrollY}px`
  tooltip.style.left = `${left + window.scrollX}px`
}

// ── Contrast cells with colors that only a browser knows ───────────

function initContrastCells(): void {
  const cells = document.querySelectorAll<HTMLElement>(
    '.color-contrast-cell:not([data-initialized])',
  )
  for (const cell of cells) {
    const fg = cell.dataset.fg
    const bg = cell.dataset.bg
    // Also when there is no ratio, or the observer would come back to the cell forever
    cell.setAttribute('data-initialized', '')
    if (!fg || !bg) continue

    const text = parseColor(fg)
    const background = parseColor(bg)
    if (!text || !background) continue

    cell.innerHTML = renderContrast(text, background)
  }
}

// ── CSS variable resolution in code blocks ─────────────────────────

function initCssVarSwatches(): void {
  const elements = document.querySelectorAll<HTMLElement>('[data-var]:not([data-var-resolved])')
  for (const el of elements) {
    const varName = el.dataset.var
    if (!varName) continue

    el.setAttribute('data-var-resolved', '')

    const rgb = parseColor(`var(${varName})`)
    if (!rgb) continue

    const hex = rgbToHex(rgb)
    const swatch: HTMLSpanElement = document.createElement('span')
    swatch.className = 'color-swatch code-swatch'
    swatch.style.setProperty('--swatch', hex)
    swatch.dataset.color = hex
    el.insertBefore(swatch, el.firstChild)
  }
}

// ── Copying ────────────────────────────────────────────────────────

/** Copy text, and mark the element when it worked */
async function copy(text: string, element: Element): Promise<void> {
  try {
    await navigator.clipboard.writeText(text)
  } catch {
    // No clipboard on plain http, or no permission
    if (!copyWithSelection(text)) return
  }
  announce(`Copied ${text}`)
  element.classList.add('copied')
  setTimeout(() => element.classList.remove('copied'), 1200)
}

/** Say something in a screen reader */
function announce(message: string): void {
  const status = document.querySelector('.color-preview-status')
  if (!status) return
  status.textContent = ''
  // The same text twice is only read twice when it was gone in between
  setTimeout(() => (status.textContent = message), 50)
}

function copyWithSelection(text: string): boolean {
  const focused = document.activeElement as HTMLElement | null
  const field = document.createElement('textarea')
  field.value = text
  field.style.position = 'fixed'
  field.style.opacity = '0'
  document.body.appendChild(field)
  field.select()
  const copied = document.execCommand('copy')
  field.remove()
  focused?.focus()
  return copied
}

// ── Setup ──────────────────────────────────────────────────────────

/**
 * Initialize client-side color preview interactivity.
 * Call this once in your VitePress theme setup.
 *
 * Features:
 * - Hover tooltip with color format conversions and WCAG contrast info
 * - Click to copy color value to clipboard
 * - Click to copy token table cell text
 * - The same with the keyboard: Tab, arrow keys, Enter and Esc
 * - WCAG contrast in :::colors-contrast tables for colors such as var(--brand)
 * - Runtime CSS variable resolution for var(--*) in code blocks
 */
export function setupColorPreview(): void {
  if (typeof window === 'undefined') return
  if (document.querySelector('.color-preview-tooltip')) return

  const tooltip = document.createElement('div')
  tooltip.className = 'color-preview-tooltip'
  tooltip.id = 'color-preview-tooltip'
  tooltip.setAttribute('role', 'tooltip')
  document.body.appendChild(tooltip)

  const status = document.createElement('div')
  status.className = 'color-preview-status'
  status.setAttribute('role', 'status')
  document.body.appendChild(status)

  let activeTarget: Element | null = null
  let pinned = false

  function showTooltip(swatch: Element): void {
    const raw = (swatch as HTMLElement).dataset.color
    if (!raw) return

    const rgb = parseColor(raw)
    if (!rgb) return

    const hex = rgbToHex(rgb)
    const hsl = rgbToHsl(rgb)
    const vsWhite = contrastRatio(blend(rgb, WHITE), WHITE)
    const vsBlack = contrastRatio(blend(rgb, BLACK), BLACK)

    tooltip.innerHTML =
      `<div class="cpt-preview"></div>` +
      `<div class="cpt-formats">` +
      `<code>${hex}</code>` +
      `<code>${formatRgb(rgb)}</code>` +
      `<code>${formatHsl(hsl)}</code>` +
      `</div>` +
      `<div class="cpt-contrast">` +
      `<span>vs white ${vsWhite.toFixed(1)}:1 ${wcagBadge(vsWhite)}</span>` +
      `<span>vs black ${vsBlack.toFixed(1)}:1 ${wcagBadge(vsBlack)}</span>` +
      `</div>`
    tooltip.querySelector<HTMLElement>('.cpt-preview')?.style.setProperty('--swatch', raw)

    document
      .querySelector(`[aria-describedby="${tooltip.id}"]`)
      ?.removeAttribute('aria-describedby')
    swatch.setAttribute('aria-describedby', tooltip.id)
    tooltip.classList.add('visible')
    requestAnimationFrame(() => positionTooltip(tooltip, swatch))
  }

  function hideTooltip(): void {
    activeTarget?.removeAttribute('aria-describedby')
    activeTarget = null
    pinned = false
    tooltip.classList.remove('visible')
  }

  // Hover — show tooltip
  document.addEventListener('mouseover', (e) => {
    if (pinned) return
    const target = e.target as Element
    const swatch = target.closest('[data-color]')
    if (!swatch || swatch === activeTarget) return

    activeTarget = swatch
    showTooltip(swatch)
  })

  document.addEventListener('mouseout', (e) => {
    if (pinned) return
    const target = e.target as Element
    const swatch = target.closest('[data-color]')
    if (!swatch) return

    const related = (e as MouseEvent).relatedTarget as Element | null
    if (related && swatch.contains(related)) return

    hideTooltip()
  })

  // Keyboard — the same as hover and click
  document.addEventListener('focusin', (e) => {
    const target = e.target as HTMLElement
    rememberStop(target)
    if (!target.matches('[data-color]:focus-visible')) return

    pinned = false
    activeTarget = target
    showTooltip(target)
  })

  document.addEventListener('focusout', (e) => {
    // Nothing gets the focus when the whole window loses it
    if (e.target === activeTarget && e.relatedTarget) hideTooltip()
  })

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && activeTarget) hideTooltip()
    else onItemKeydown(e)
  })

  // Click — toggle pinned tooltip + copy to clipboard
  document.addEventListener('click', (e) => {
    const target = e.target as Element

    // Check for data-copy cell click (but not inside a data-color swatch)
    const copyCell = target.closest('[data-copy]')
    if (copyCell && !target.closest('[data-color]')) {
      const value = (copyCell as HTMLElement).dataset.copy
      if (value) {
        void copy(value, copyCell)
      }
      return
    }

    const swatch = target.closest('[data-color]')

    // Click outside swatch — dismiss pinned tooltip
    if (!swatch) {
      if (pinned) hideTooltip()
      return
    }

    const raw = (swatch as HTMLElement).dataset.color
    if (!raw) return

    // If clicking the same swatch that's pinned, unpin it
    if (pinned && swatch === activeTarget) {
      hideTooltip()
    } else {
      // Pin tooltip on this swatch
      activeTarget = swatch
      pinned = true
      showTooltip(swatch)
    }

    // Copy to clipboard
    const code = swatch.closest('code.color-preview')
    const copyValue = code ? (code.textContent?.replace(/^\s+/, '') ?? raw) : raw

    void copy(copyValue, swatch)
  })

  // Initialize runtime features
  initContrastCells()
  initCssVarSwatches()
  initFocus()

  // MutationObserver for SPA navigation — re-init on DOM changes. It watches the body,
  // since VitePress replaces the page element when it changes layout.
  const observer = new MutationObserver(() => {
    initContrastCells()
    initCssVarSwatches()
    initFocus()
  })
  observer.observe(document.body, { childList: true, subtree: true })
}
