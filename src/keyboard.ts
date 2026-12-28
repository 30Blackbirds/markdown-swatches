/**
 * Swatches and cells for those who use the keyboard. A block of code or a table can have
 * dozens of them, so each block is one stop for Tab, and the arrow keys move inside it.
 */

const ITEMS = '[data-color], [data-copy]:not([data-copy=""])'
const GROUPS = 'pre, .color-palette, .color-strip, .color-token-table'

function itemsIn(element: Element): HTMLElement[] {
  return [...element.querySelectorAll<HTMLElement>(ITEMS)]
}

/** Give new swatches and cells a place in the tab order */
export function initFocus(): void {
  for (const item of document.querySelectorAll<HTMLElement>(ITEMS)) {
    // A link is already a stop, and cannot have a button in it
    if (item.hasAttribute('tabindex') || item.closest('a, button')) continue

    const group = item.closest(GROUPS)
    const hasStop = group && itemsIn(group).some((other) => other.tabIndex === 0)
    item.tabIndex = hasStop ? -1 : 0

    // A cell stays a cell, or the table would fall apart in a screen reader
    if (!item.dataset.color) continue
    item.setAttribute('role', 'button')
    item.setAttribute('aria-label', item.dataset.color)
  }
}

/** Tab comes back to the item that was used last */
export function rememberStop(item: HTMLElement): void {
  const group = item.closest(GROUPS)
  if (!group || !item.hasAttribute('tabindex')) return
  for (const other of itemsIn(group)) other.tabIndex = other === item ? 0 : -1
}

/** The item that an arrow key leads to, if any */
function neighbour(item: HTMLElement, key: string): HTMLElement | undefined {
  const group = item.closest(GROUPS)
  if (!group) return undefined
  const row = item.closest('tr')

  if (row && (key === 'ArrowUp' || key === 'ArrowDown')) {
    const other = key === 'ArrowUp' ? row.previousElementSibling : row.nextElementSibling
    const items = other ? itemsIn(other) : []
    return items[Math.min(itemsIn(row).indexOf(item), items.length - 1)]
  }

  const items = itemsIn(group)
  const step = key === 'ArrowLeft' || key === 'ArrowUp' ? -1 : 1
  return items[items.indexOf(item) + step]
}

/** Enter and space do what a click does, and the arrow keys move */
export function onItemKeydown(event: KeyboardEvent): void {
  const item = event.target as HTMLElement
  if (!item.matches?.(ITEMS) || event.ctrlKey || event.metaKey || event.altKey) return

  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    if (!event.repeat) item.click()
  } else if (event.key.startsWith('Arrow')) {
    const next = neighbour(item, event.key)
    if (!next) return
    event.preventDefault()
    next.focus()
  }
}
