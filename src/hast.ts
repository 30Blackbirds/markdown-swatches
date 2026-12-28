/** An element in the tree that remark, rehype and MDX share */
export interface HastElement {
  type: 'element'
  tagName: string
  properties: Record<string, string>
  children: (HastElement | HastText)[]
}

export interface HastText {
  type: 'text'
  value: string
}

const ENTITIES: Record<string, string> = { '&lt;': '<', '&gt;': '>', '&quot;': '"', '&amp;': '&' }

function unescapeXml(text: string): string {
  return text.replace(/&(?:lt|gt|quot|amp);/g, (entity) => ENTITIES[entity])
}

/** The tree has attributes under their names in JavaScript, as React does */
function propertyName(attribute: string): string {
  if (attribute === 'class') return 'className'
  if (/^(?:aria|data)-/.test(attribute)) return attribute
  return attribute.replace(/-(\w)/g, (_, letter: string) => letter.toUpperCase())
}

/**
 * Reads the markup of `render.ts`, and only that: every element is closed, and values are in
 * double quotes. MDX does not take HTML as text.
 */
export function toHast(markup: string): HastElement {
  const root: HastElement = { type: 'element', tagName: 'root', properties: {}, children: [] }
  const open = [root]

  for (const [, closing, tagName, attributes, empty, text] of markup.matchAll(
    /<(\/?)([\w:-]+)((?:\s+[\w:-]+(?:="[^"]*")?)*)\s*(\/?)>|([^<]+)/g,
  )) {
    if (text !== undefined) {
      open[open.length - 1].children.push({ type: 'text', value: unescapeXml(text) })
    } else if (closing) {
      open.pop()
    } else {
      const properties: Record<string, string> = {}
      for (const [, name, value = ''] of attributes.matchAll(/([\w:-]+)(?:="([^"]*)")?/g)) {
        properties[propertyName(name)] = unescapeXml(value)
      }
      const element: HastElement = { type: 'element', tagName, properties, children: [] }
      open[open.length - 1].children.push(element)
      if (!empty) open.push(element)
    }
  }

  return root.children[0] as HastElement
}
