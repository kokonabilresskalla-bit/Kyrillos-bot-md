// KYRILLOS MD — unified, mobile-first WhatsApp message theme.

const BRAND = 'KYRILLOS-MD'
const clean = value => String(value ?? '').trim()
const asText = value => clean(value).replace(/\r\n?/g, '\n')

export const theme = {
  brand: BRAND,
  leaf: '🍁',
  football: '⚽',
  goal: '🥅',
  fire: '🔥',
  star: '⭐',
  trophy: '🏆',
  crown: '👑',
  target: '🎯',
  flash: '⚡',
  field: '🌿',
  medal: '🥇',
  vision: '👁️',
  metavision: '🔷',
  kyrillos: '🍁',
  striker: '⚽',
  egoist: '🔥',

  divider: '🍁━━━━━━━━━━━━━━━━🍁',
  smallDivider: '┈┈┈┈┈ 🍁 ┈┈┈┈┈',
  endDivider: `╰─ 🍁 ${BRAND} ─╯`,

  title: text => `🍁 *${asText(text)}*`,
  subtitle: text => `⚽ *${asText(text)}*`,
  info: text => `◈ ${asText(text)}`,
  warning: text => `⚠️ ${asText(text)}`,
  success: text => `✅ ${asText(text)}`,
  error: text => `❌ ${asText(text)}`,
  trap: text => `⚠️ *[TRAP]* ${asText(text)}`,
  spell: text => `🔥 *[GOAL]* ${asText(text)}`,

  // Existing call sites use title/subtitle/info/line/divider. The additional
  // status types fix previously invisible error/warning/success sections.
  build(sections = [], options = {}) {
    const items = Array.isArray(sections) ? sections : []
    const lines = []
    const add = value => {
      const text = asText(value)
      if (!text) return
      if (text === this.divider && lines.at(-1) === text) return
      lines.push(text)
    }

    if (options.header !== false) add(this.divider)

    for (const section of items) {
      if (!section || typeof section !== 'object') continue
      const value = asText(section.text)
      switch (section.type) {
        case 'title':
        case 'header':
          add(`🍁 *${value}*`)
          break
        case 'subtitle':
          add(`⚽ *${value}*`)
          break
        case 'info': {
          const label = asText(section.label)
          const detail = asText(section.value)
          if (label || detail) add(`│ ${label ? `${label}: ` : ''}*${detail}*`)
          break
        }
        case 'line':
          add(`• ${value}`)
          break
        case 'success':
          add(`✅ ${value}`)
          break
        case 'tip':
          add(`💡 ${value}`)
          break
        case 'warning':
          add(`⚠️ ${value}`)
          break
        case 'error':
          add(`❌ ${value}`)
          break
        case 'divider':
          add(this.smallDivider)
          break
        case 'spacer':
          if (options.allowSpacers !== false && lines.length && lines.at(-1) !== '') lines.push('')
          break
        default:
          // Unknown section types are ignored to keep messages predictable.
          break
      }
    }

    if (options.footer !== false) add(this.endDivider)
    return lines.join('\n')
  },

  profile(data = []) {
    const sections = [
      { type: 'title', text: BRAND },
      { type: 'subtitle', text: 'King of the Field' },
      { type: 'divider' }
    ]
    for (const item of Array.isArray(data) ? data : []) {
      if (!item || typeof item !== 'object') continue
      if (item.type === 'header') sections.push({ type: 'subtitle', text: item.text })
      else if (item.type === 'info' || item.type === 'line') sections.push(item)
    }
    return this.build(sections)
  }
}

export const formatWithTheme = data => theme.build(data)
export default theme
