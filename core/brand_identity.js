/**
 * Shared KYRILLOS MD identity for every plugin, command and group event.
 * Branding is applied at the single outbound socket boundary so legacy
 * plugins inherit the same identity without every plugin needing edits.
 */
export const BRAND_NAME = 'KYRILLOS-MD'
export const BRAND_LINE = `✧ ${BRAND_NAME} ✧`

const BRAND_RE = /(?:KYRILLOS|KYRILLOS)[\s\S]{0,80}(?:MD|MD)/iu
const SKIP_JID = jid => typeof jid === 'string' && (
  jid.endsWith('@newsletter') || jid === 'status@broadcast' || jid.endsWith('@broadcast')
)
const MEDIA_KEYS = ['image', 'video', 'document']
const CONTROL_KEYS = new Set([
  'react', 'delete', 'edit', 'pin', 'poll', 'event', 'disappearingMessagesInChat',
  'requestPhoneNumber', 'sharePhoneNumber', 'contacts', 'location', 'sticker', 'audio'
])

function config() {
  const configured = global.botBrandIdentity
  if (configured === false) return { enabled: false }
  return configured && typeof configured === 'object' ? configured : {}
}

function appendIdentity(value, maxLength = 3900, line = BRAND_LINE) {
  if (typeof value !== 'string') return value
  const text = value.trimEnd()
  if (!text || BRAND_RE.test(text) || text.includes(BRAND_NAME)) return value
  const suffix = `\n\n${line}`
  if (text.length + suffix.length > maxLength) return value
  return `${text}${suffix}`
}

function isBrandedText(value) {
  return typeof value === 'string' && (value.includes(BRAND_NAME) || BRAND_RE.test(value))
}

/** Decorate the normal Baileys sendMessage content before media preparation. */
export function decorateOutboundContent(content, jid, options = {}) {
  if (!content || typeof content !== 'object' || Array.isArray(content)) return content
  if (SKIP_JID(jid)) return content
  const cfg = config()
  if (cfg.enabled === false || options.noBrand || options.keepAsIs || content.noBrand || content.keepAsIs) return content

  const brandLine = typeof cfg.line === 'string' && cfg.line.trim() ? cfg.line.trim() : BRAND_LINE
  const next = { ...content }
  for (const flag of ['noBrand', 'keepAsIs']) delete next[flag]

  const hasControl = [...CONTROL_KEYS].some(key => key in next)
  if (hasControl) return next

  if (cfg.text !== false && typeof next.text === 'string') {
    next.text = appendIdentity(next.text, Number(cfg.maxTextLength) || 3900, brandLine)
    return next
  }

  // Preserve a real WhatsApp image/video/document message. Do not turn it into
  // an interactive card just to show the channel button; the caption carries
  // the bot identity while WhatsApp keeps its native media preview/player.
  const mediaKey = MEDIA_KEYS.find(key => key in next)
  if (mediaKey && cfg.media !== false) {
    if (mediaKey === 'video' && (next.ptv === true || next.video?.ptv === true)) return next
    if (typeof next.caption === 'string') {
      next.caption = appendIdentity(next.caption, Number(cfg.maxCaptionLength) || 1000, brandLine)
    } else if (mediaKey !== 'document' || cfg.documentCaption !== false) {
      next.caption = brandLine
    }
    return next
  }

  // Native-flow cards and lists already have a dedicated footer; keep their
  // body concise and place the same mark in that footer.
  if (cfg.interactive !== false) {
    if (next.interactiveMessage && typeof next.interactiveMessage === 'object') {
      const interactive = { ...next.interactiveMessage }
      const footer = interactive.footer && typeof interactive.footer === 'object'
        ? { ...interactive.footer }
        : { text: '' }
      const bodyHasBrand = isBrandedText(interactive.body?.text) || isBrandedText(interactive.header?.title)
      if (!bodyHasBrand) footer.text = appendIdentity(footer.text || '', 950, brandLine) || brandLine
      interactive.footer = footer
      next.interactiveMessage = interactive
    }
    if (typeof next.footerText === 'string') next.footerText = appendIdentity(next.footerText, 950, brandLine)
  }

  return next
}

function isRichTree(root) {
  const markers = new Set([
    'botForwardedMessage', 'richResponseMessage', 'botInvokeMessage', 'botFeedbackMessage',
    'aiRichResponseMessage', 'unifiedResponse', 'botMetadata', 'forwardedAiBotMessageInfo'
  ])
  const seen = new WeakSet()
  const visit = (node, depth = 0) => {
    if (!node || typeof node !== 'object' || depth > 12 || seen.has(node)) return false
    if (Buffer.isBuffer(node) || node instanceof Uint8Array || node instanceof ArrayBuffer) return false
    seen.add(node)
    if (Array.isArray(node)) return node.some(item => visit(item, depth + 1))
    for (const [key, value] of Object.entries(node)) {
      if (markers.has(key)) return true
      if (key !== 'contextInfo' && key !== 'quotedMessage' && visit(value, depth + 1)) return true
    }
    return false
  }
  return visit(root)
}

/**
 * Apply the same identity to pre-built WAMessage payloads passed directly to
 * relayMessage by legacy plugins. Mutates only outgoing message fields and
 * never descends into quoted/context messages or binary media.
 */
export function decorateOutboundMessage(message, jid, options = {}) {
  if (!message || typeof message !== 'object' || SKIP_JID(jid)) return message
  const cfg = config()
  if (cfg.enabled === false || options.noBrand || options.keepAsIs || isRichTree(message)) return message
  const brandLine = typeof cfg.line === 'string' && cfg.line.trim() ? cfg.line.trim() : BRAND_LINE
  const seen = new WeakSet()

  const walk = (node, depth = 0) => {
    if (!node || typeof node !== 'object' || depth > 14 || seen.has(node)) return
    if (Buffer.isBuffer(node) || node instanceof Uint8Array || node instanceof ArrayBuffer) return
    seen.add(node)
    if (Array.isArray(node)) {
      for (const item of node) walk(item, depth + 1)
      return
    }

    if (typeof node.conversation === 'string' && cfg.text !== false) {
      node.conversation = appendIdentity(node.conversation, Number(cfg.maxTextLength) || 3900, brandLine)
    }
    if (node.extendedTextMessage && typeof node.extendedTextMessage.text === 'string' && cfg.text !== false) {
      const text = node.extendedTextMessage
      if (!text.matchedText && !text.canonicalUrl && !text.jpegThumbnail && !text.contextInfo?.externalAdReply) {
        text.text = appendIdentity(text.text, Number(cfg.maxTextLength) || 3900, brandLine)
      }
    }

    for (const key of ['imageMessage', 'videoMessage', 'documentMessage']) {
      const media = node[key]
      if (!media || typeof media !== 'object' || cfg.media === false) continue
      if (key === 'videoMessage' && media.ptv === true) continue
      if (typeof media.caption === 'string') {
        media.caption = appendIdentity(media.caption, Number(cfg.maxCaptionLength) || 1000, brandLine)
      } else if (key !== 'documentMessage' || cfg.documentCaption !== false) {
        media.caption = brandLine
      }
    }

    if (node.interactiveMessage && typeof node.interactiveMessage === 'object' && cfg.interactive !== false) {
      const interactive = node.interactiveMessage
      interactive.footer = interactive.footer && typeof interactive.footer === 'object' ? interactive.footer : {}
      const bodyHasBrand = isBrandedText(interactive.body?.text) || isBrandedText(interactive.header?.title)
      if (!bodyHasBrand) interactive.footer.text = appendIdentity(interactive.footer.text || '', 950, brandLine) || brandLine
    }
    if (node.buttonsMessage && typeof node.buttonsMessage === 'object' && cfg.interactive !== false) {
      node.buttonsMessage.footerText = appendIdentity(node.buttonsMessage.footerText || '', 950, brandLine) || brandLine
    }
    if (node.listMessage && typeof node.listMessage === 'object' && cfg.interactive !== false) {
      node.listMessage.footerText = appendIdentity(node.listMessage.footerText || '', 950, brandLine) || brandLine
    }
    if (node.templateMessage?.hydratedTemplate && cfg.interactive !== false) {
      const template = node.templateMessage.hydratedTemplate
      template.hydratedFooterText = appendIdentity(template.hydratedFooterText || '', 950, brandLine) || brandLine
    }

    // Recurse only through message wrappers, not quoted/context metadata.
    for (const [key, value] of Object.entries(node)) {
      if (key === 'contextInfo' || key === 'quotedMessage' || key === 'messageContextInfo') continue
      if (key === 'message' || key === 'ephemeralMessage' || key === 'viewOnceMessage' ||
          key === 'viewOnceMessageV2' || key === 'documentWithCaptionMessage' ||
          key === 'deviceSentMessage' || key === 'editedMessage' || key === 'editedMessageV2' ||
          key === 'associatedChildMessage') {
        walk(value?.message || value, depth + 1)
      }
    }
  }

  walk(message)
  return message
}

export function hasBrandIdentity(value) {
  return isBrandedText(value)
}
