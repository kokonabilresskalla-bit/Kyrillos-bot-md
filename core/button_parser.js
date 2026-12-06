// core/button_parser.js
// 🍁 KYRILLOS MD — مستخرج موحّد لمعرّفات الأزرار (كل أنواع ردود الأزرار والقوائم)
//
// السبب الذي كان يعطل الأزرار في v4.4:
//   في ردود nativeFlow (single_select / quick_reply ...) كان المعالج يقرأ nativeFlowResponseMessage.name
//   (= "single_select" أو "quick_reply") ويعتبره معرّف الزر، فيتحول الضغط إلى أمر ".single_select"
//   لا يملك أي معالج → لا استجابة. المعرّف الحقيقي موجود داخل paramsJson.
//   هنا نقرأ paramsJson أولاً، ولا نستعمل اسم النوع العام أبداً كمعرّف.

const GENERIC_NAMES = new Set([
  'single_select', 'quick_reply', 'cta_url', 'cta_copy', 'cta_call', 'cta_catalog', 'cta_reminder',
  'cta_cancel_reminder', 'address_message', 'send_location', 'open_webview', 'mpm', 'wa_payment_transaction_details',
  'automated_greeting_message_view_catalog', 'galaxy_message', 'review_and_pay', 'review_order', 'payment_info',
  'payment_status', 'payment_method', 'form_message', 'menu_options', 'view_catalog', 'catalog_message',
  'send_message', 'call_permission_request', 'message_with_link_status'
])

export function unwrapMessage(value) {
  let node = value
  for (let i = 0; i < 10 && node; i++) {
    const next = node.ephemeralMessage?.message ||
      node.viewOnceMessage?.message ||
      node.viewOnceMessageV2?.message ||
      node.viewOnceMessageV2Extension?.message ||
      node.documentWithCaptionMessage?.message ||
      node.editedMessage?.message ||
      node.protocolMessage?.editedMessage ||
      node.botInvokeMessage?.message
    if (!next) break
    node = next
  }
  return node || {}
}

const ID_KEYS = ['id', 'selected_id', 'selectedId', 'selectedRowId', 'row_id', 'rowId', 'button_id', 'buttonId',
  'option_id', 'optionId', 'command', 'cmd', 'copy_code']

function pickFromParams(raw) {
  if (!raw) return null
  let p = raw
  if (typeof raw === 'string') {
    try { p = JSON.parse(raw) } catch { return null }
  }
  if (!p || typeof p !== 'object') return null
  for (const k of ID_KEYS) {
    const v = p[k]
    if (typeof v === 'string' && v.trim()) return v.trim()
    if (typeof v === 'number') return String(v)
  }
  // بعض الإصدارات تلف الاختيار داخل selection / selected_row / reply
  for (const k of ['selection', 'selected_row', 'selectedRow', 'reply', 'row', 'selected', 'response']) {
    const nested = p[k]
    if (nested && typeof nested === 'object') {
      const r = pickFromParams(nested)
      if (r) return r
    }
  }
  return null
}

const clean = (v) => (typeof v === 'string' ? v.trim() : '')

// يزيل الإيموجي والرموز من بداية النص (للاحتياط عند غياب المعرّف: نص الزر الظاهر)
function labelToCommand(label) {
  const t = clean(label).replace(/^[^\p{L}\p{N}.!#\/]+/u, '').replace(/[^\p{L}\p{N}_\-\s.]+$/u, '').trim()
  return t || ''
}

/**
 * يرجع { id, kind } أو null.
 *  id: النص الخام للمعرّف كما أرسله البلوجين (قد يبدأ بنقطة أو لا).
 */
export function extractButtonReply(rawMessage) {
  const msg = unwrapMessage(rawMessage || {})

  // 1) أزرار قديمة (buttonsMessage)
  let id = clean(msg.buttonsResponseMessage?.selectedButtonId)
  if (id) return { id, kind: 'buttons' }

  // 2) templateButton
  id = clean(msg.templateButtonReplyMessage?.selectedId)
  if (id) return { id, kind: 'template' }

  // 3) القوائم القديمة (listMessage)
  id = clean(msg.listResponseMessage?.singleSelectReply?.selectedRowId)
  if (id) return { id, kind: 'list' }

  // 4) nativeFlow / interactive (الأزرار الحديثة: quick_reply / single_select / carousel ...)
  const irm = msg.interactiveResponseMessage
  if (irm) {
    const nf = irm.nativeFlowResponseMessage
    if (nf) {
      id = pickFromParams(nf.paramsJson) || clean(nf.id)
      if (id) return { id, kind: 'native:' + (nf.name || '') }
      const nm = clean(nf.name)
      // اسم النوع العام ليس معرّفاً أبداً
      if (nm && !GENERIC_NAMES.has(nm.toLowerCase())) return { id: nm, kind: 'native-name' }
    }
    id = clean(irm.listResponseMessage?.singleSelectReply?.selectedRowId)
    if (id) return { id, kind: 'interactive-list' }
    // احتياط أخير: النص الظاهر على الزر
    let params = null
    try { params = nf?.paramsJson ? JSON.parse(nf.paramsJson) : null } catch {}
    const label = labelToCommand(params?.display_text || params?.title || params?.text || irm.body?.text)
    if (label) return { id: label, kind: 'interactive-label' }
  }

  // 5) احتياطات للنصوص الظاهرة (لا تُستعمل إلا عند غياب أي معرّف)
  const tl = labelToCommand(msg.templateButtonReplyMessage?.selectedDisplayText)
  if (tl) return { id: tl, kind: 'template-label' }
  const ll = labelToCommand(msg.listResponseMessage?.title)
  if (ll) return { id: ll, kind: 'list-label' }
  id = clean(msg.messageContextInfo?.button?.text)
  if (id) return { id, kind: 'context-button' }

  return null
}

/** يحوّل المعرّف الخام إلى نص أمر صالح للمعالج (يحترم البادئات الموجودة ولا يضاعف النقطة) */
export function toCommandText(id, prefixRegex) {
  let t = String(id || '').trim()
  if (!t) return ''
  // معرّف يحتوي رابطاً أو ليس أمراً
  if (/^https?:\/\//i.test(t)) return ''
  const hasPrefix = prefixRegex instanceof RegExp ? prefixRegex.test(t) : /^[.!#\/]/.test(t)
  if (!hasPrefix) t = '.' + t
  return t.replace(/^\.\.+/, '.')
}
