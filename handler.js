// handler.js
// ✧ KYRILLOS-MD - المعالج الرئيسي 🚀

import { generateWAMessageFromContent } from '@whiskeysockets/baileys'
import { smsg } from './core/kyrillos_core.js'
import { format } from 'util'
import { fileURLToPath } from 'url'
import path, { join } from 'path'
import { unwatchFile, watchFile } from 'fs'
import chalk from 'chalk'
import fetch from 'node-fetch'
import { makeContext as __makePrivateContext, runWithContext as __runPrivateContext, isOwnerJid as __isOwnerJid, openWindow as __openPrivateWindow } from './core/private_guard.js'
import { extractButtonReply, toCommandText } from './core/button_parser.js'
import { resolveAuth, applyAuthToMessage, installAdminGuard, runWithActor, invalidateGroup, idsAreOwner } from './core/group_auth.js'
import { runPluginHook } from './core/hook_runner.js'
import { getDeveloperIdentityCandidates, normalizeDeveloperPhoneDigits } from './core/developer_auth.js'

const baileys = await import('@whiskeysockets/baileys')
const { proto } = baileys

const isNumber = (x) => typeof x === 'number' && !isNaN(x)
const delay = (ms) => isNumber(ms) && new Promise((resolve) => setTimeout(resolve, ms))

// Keep passive plugin hooks bounded: on 1 GB hosts, launching every network hook
// at once creates avoidable CPU, socket and memory spikes. Commands remain sequential.
const __HOOK_CONCURRENCY = Math.max(2, Math.min(12, Number.parseInt(process.env.BOT_HOOK_CONCURRENCY || '8', 10) || 8))
async function __mapLimit(items, limit, worker) {
    const list = Array.from(items || [])
    const results = new Array(list.length)
    let cursor = 0
    const count = Math.min(list.length, Math.max(1, limit | 0))
    await Promise.all(Array.from({ length: count }, async () => {
        while (true) {
            const index = cursor++
            if (index >= list.length) return
            results[index] = await worker(list[index], index)
        }
    }))
    return results
}

// Every socket gets its own group-membership cache. A stale result from one
// sub-bot must never decide whether another sub-bot handles the same group.
const __mainGroupCacheBySocket = new WeakMap()
function __mainGroupCache(conn) {
    let cache = __mainGroupCacheBySocket.get(conn)
    if (!cache) {
        cache = new Map()
        __mainGroupCacheBySocket.set(conn, cache)
    }
    return cache
}

global.lastChannelMessages = global.lastChannelMessages || {}

async function isMainBotInGroup(conn, chatId) {
    const now = Date.now()
    const cache = __mainGroupCache(conn)
    const hit = cache.get(chatId)
    if (hit && now - hit.t < 15 * 1000) return hit.value

    try {
        const metadata = await conn.groupMetadata(chatId)
        const participants = metadata?.participants || []
        const mainConn = global.conn
        const mainUser = mainConn?.user || {}
        const mainBotJids = [mainUser.jid, mainUser.id, mainUser.lid].filter(Boolean)
        const mainAliases = new Set(mainBotJids)
        if (typeof mainConn?.getIdentityAliases === 'function') {
            for (const id of await mainConn.getIdentityAliases(...mainBotJids)) mainAliases.add(id)
        }

        let mainBotInGroup = false
        for (const participant of participants) {
            const ids = [participant?.id, participant?.jid, participant?.lid, participant?.phoneNumber, participant?.pn].filter(Boolean)
            const aliases = new Set(ids)
            for (const mapper of [mainConn, conn]) {
                if (typeof mapper?.getIdentityAliases === 'function') {
                    try { for (const id of await mapper.getIdentityAliases(...ids)) aliases.add(id) } catch {}
                }
            }
            if ([...aliases].some(id => mainAliases.has(id))) {
                mainBotInGroup = true
                break
            }
        }

        cache.set(chatId, { value: mainBotInGroup, t: now })
        if (cache.size > 1200) {
            for (const [key, value] of cache) if (now - value.t > 120 * 1000) cache.delete(key)
            while (cache.size > 1000) cache.delete(cache.keys().next().value)
        }
        return mainBotInGroup
    } catch {
        return false
    }
}

function isMainSocketActuallyOpen() {
    if (global.__mainSocketOpen !== true || !global.conn?.user) return false
    const state = global.conn?.ws?.socket?.readyState
    // Baileys can expose the transport before readyState is available. When it
    // is available, only OPEN (1) may suppress the sub-bot fallback.
    return state == null || state === 1
}


// هوية البوت بشكل آمن: أثناء إعادة الاتصال قد يكون conn.user غير معرّف مؤقتاً
function __botKey(conn) {
    const u = conn?.user || global.conn?.user || {}
    return u.jid || u.id || u.lid || ''
}

async function __handlerImpl(chatUpdate) {
    if (!__botKey(this)) return // الاتصال غير جاهز بعد (لا يوجد user)
    try { installAdminGuard(this) } catch (e) { console.error('[admin-guard]', e?.message) }
    this.msgqueque = this.msgqueque || []
    this.uptime = this.uptime || Date.now()

    if (!chatUpdate) return
    if (!chatUpdate?.messages) return

    // pushMessage is used only to update the local quote/message cache. Its
    // implementation is kept free of network fetches so it cannot stall dispatch.
    try {
        if (typeof this.pushMessage === 'function') {
            await this.pushMessage(chatUpdate.messages)
        }
    } catch (e) {
        console.error('[🍁-pushMessage] Failed:', e?.message || e)
    }

    let m = chatUpdate.messages[chatUpdate.messages.length - 1]
    if (!m) return

    // ✅ حفظ رسائل القنوات تلقائيًا
    if (m.key?.remoteJid?.endsWith('@newsletter')) {
        global.lastChannelMessages[m.key.remoteJid] = {
            id: m.key.id,
            message: m.message,
            timestamp: Date.now()
        }
    }

    //   عشان رقمك قراءة تلقائية لكل الرسائل
    // Read receipts are best-effort: do not hold command execution on them.
    try {
        const readTask = this.readMessages([m.key])
        if (readTask && typeof readTask.catch === 'function') readTask.catch(() => {})
    } catch (e) {}


    if (!global.db?.data) await global.db?.loadDatabase?.()

    let __stopAllCommands = false
    try {
        m = await smsg(this, m) || m
        if (!m) return

        // 🙏🐦 إظهار الكتابة بس لو الرسالة أمر
        if (m.text && /^[*/i!#$%+£¢€¥^°=¶∆×÷π√✓©®&.\-@]/.test(m.text)) {
            // Typing presence is cosmetic; never block command handling on its network send.
            try {
                const presenceTask = this.sendPresenceUpdate('composing', m.chat)
                if (presenceTask && typeof presenceTask.catch === 'function') presenceTask.catch(() => {})
                setTimeout(() => {
                    try {
                        const pausedTask = this.sendPresenceUpdate('paused', m.chat)
                        if (pausedTask && typeof pausedTask.catch === 'function') pausedTask.catch(() => {})
                    } catch {}
                }, 3000)
            } catch (e) {}
        }

        if (m.isGroup && isMainSocketActuallyOpen()) {
            const currentBotJid = this.user?.jid || this.user?.id
            const mainBotJid = global.conn.user?.jid || global.conn.user?.id
            
            if (currentBotJid !== mainBotJid) {
                const mainBotInGroup = await isMainBotInGroup(this, m.chat)
                if (mainBotInGroup) {
                    return
                }
            }
        }

        try {
            // عند انتقال الرسالة من LID إلى PN، احتفظ بسجل المستخدم القديم ولا تبدأ سجلاً صفرياً جديداً.
            let user = global.db.data.users[m.sender] || (m.senderLid && global.db.data.users[m.senderLid])
            if (!user || typeof user !== 'object' || Array.isArray(user)) {
                user = { name: m.name, premium: false, premiumTime: 0, banned: false, BannedReason: '' }
            }
            global.db.data.users[m.sender] = user
            if (!('name' in user)) user.name = m.name
            if (!('premium' in user)) user.premium = false
            if (!isNumber(user.premiumTime)) user.premiumTime = 0
            if (!('banned' in user)) user.banned = false
            if (!('BannedReason' in user)) user.BannedReason = ''

            let chat = global.db.data.chats[m.chat]
            if (typeof chat !== 'object') global.db.data.chats[m.chat] = {}

            if (chat) {
                if (!('isBanned' in chat)) chat.isBanned = false
                if (!('welcome' in chat)) chat.welcome = true
                if (!('detect' in chat)) chat.detect = false
                if (!('sWelcome' in chat)) chat.sWelcome = ''
                if (!('sBye' in chat)) chat.sBye = ''
                if (!('sPromote' in chat)) chat.sPromote = ''
                if (!('sDemote' in chat)) chat.sDemote = ''
                if (!('delete' in chat)) chat.delete = false
                if (!('stickers' in chat)) chat.stickers = false
                if (!('autosticker' in chat)) chat.autosticker = false
                if (!('audios' in chat)) chat.audios = true
                if (!('reaction' in chat)) chat.reaction = true
                if (!('viewonce' in chat)) chat.viewonce = false
                if (!('modoadmin' in chat)) chat.modoadmin = false
                if (!('autorespond' in chat)) chat.autorespond = true
                if (!('game' in chat)) chat.game = true
                if (!('game2' in chat)) chat.game2 = true
                if (!('simi' in chat)) chat.simi = false
                if (!('primaryBot' in chat)) chat.primaryBot = null
                if (!('antilink' in chat)) chat.antilink = false
                if (!isNumber(chat.expired)) chat.expired = 0
            } else {
                global.db.data.chats[m.chat] = {
                    isBanned: false,
                    welcome: true,
                    detect: true,
                    sWelcome: '',
                    sBye: '',
                    sPromote: '',
                    sDemote: '',
                    delete: false,
                    stickers: false,
                    autosticker: false,
                    audios: false,
                    reaction: true,
                    viewonce: false,
                    modoadmin: false,
                    autorespond: true,
                    game: true,
                    game2: true,
                    simi: false,
                    primaryBot: null,
                    antilink: false,
                    expired: 0
                }
            }

            let settings = global.db.data.settings[__botKey(this)]
            if (typeof settings !== 'object') global.db.data.settings[__botKey(this)] = {}
            if (settings) {
                if (!('self' in settings)) settings.self = false
                if (!('autoread' in settings)) settings.autoread = false
                if (!('restrict' in settings)) settings.restrict = false
                if (!('jadibotmd' in settings)) settings.jadibotmd = true
                if (!('prefix' in settings)) settings.prefix = opts['prefix'] || '*/i!#$%+£¢€¥^°=¶∆×÷π√✓©®&.\\-.@'
            } else {
                global.db.data.settings[__botKey(this)] = {
                    self: false,
                    autoread: false,
                    restrict: false,
                    jadibotmd: true,
                    prefix: opts['prefix'] || '*/i!#$%+£¢€¥^°=¶∆×÷π√✓©®&.\\-.@'
                }
            }
        } catch (e) {
            console.error(e)
        }

        var settings = global.db.data.settings[__botKey(this)] || (global.db.data.settings[__botKey(this)] = {})
        let prefix
        const defaultPrefix = '*/i!#$%+£¢€¥^°=¶∆×÷π√✓©®&.\\-.@'
        if (settings.prefix) {
            if (settings.prefix.includes(',')) {
                const prefixes = settings.prefix.split(',').map(p => p.trim())
                prefix = new RegExp('^(' + prefixes.map(p => p.replace(/[|\\{}()[\]^$+*.\-\^]/g, '\\$&')).join('|') + ')')
            } else if (settings.prefix === defaultPrefix) {
                prefix = new RegExp('^[' + settings.prefix.replace(/[|\\{}()[\]^$+*.\-\^]/g, '\\$&') + ']')
            } else {
                prefix = new RegExp('^' + settings.prefix.replace(/[|\\{}()[\]^$+*.\-\^]/g, '\\$&'))
            }
        } else {
            prefix = new RegExp('')
        }

        try {
            // ✅ استخراج موحّد لكل ردود الأزرار/القوائم (يقرأ paramsJson أولاً، ولا يستعمل اسم النوع كمعرّف)
            // يجب أن يسبق فحص وضع self أدناه حتى يُعفى زر «التنصيب» منه كما هو مقصود.
            const __reply = extractButtonReply(m.message)
            if (__reply?.id) {
                const __cmd = toCommandText(__reply.id, prefix)
                if (__cmd) {
                    m.text = __cmd
                    m.isCommand = true
                    m.isButtonReply = true
                    m.buttonKind = __reply.kind
                }
            }
        } catch (err) {
            console.error('[🍁-BUTTON HANDLER ERROR]', err)
        }

        // عند fromMe استخدم هوية هذا الـ socket فقط؛ senderPn/remoteJidAlt قد يكونان رقم المستلم.
        // في الرسائل الواردة فقط نقرأ حقول مرسل الرسالة و PN/LID البديلة.
        let __senderIds = m.fromMe === true
            ? [m.sender, this.user?.id, this.user?.jid, this.user?.lid]
            : [m.sender, m.senderPn, m.senderLid,
                m.key?.participant, m.key?.participantAlt, m.key?.participantPn, m.participantPn]
        try {
            const __ps = this.chats?.[m.chat]?.metadata?.participants || []
            const __matchesSender = p => [p.id, p.lid, p.jid, p.phoneNumber].some(x =>
                x && __senderIds.some(y => y && String(x) === String(y)))
            const __me = __ps.find(__matchesSender)
            if (__me) __senderIds.push(__me.id, __me.lid, __me.jid, __me.phoneNumber)

            // LID ليس رقم هاتف. نحوله عبر جدول Baileys ثم نقارن PN مع قائمة المطورين المثبّتة من settings.js.
            const __mapping = this.signalRepository?.lidMapping
            if (__mapping && typeof __mapping.getPNForLID === 'function') {
                const __lids = [...new Set(__senderIds.filter(x => /@(lid|hosted\.lid)$/.test(String(x || ''))).map(String))]
                for (const __lid of __lids) {
                    try {
                        const __pn = await __mapping.getPNForLID(__lid)
                        if (__pn) __senderIds.push(__pn)
                    } catch {}
                }
            }
        } catch {}
        // fromMe يصف اتجاه الرسالة فقط، وليس هوية مطوّر. لا تُمنح الصلاحية إلا لهوية settings.js.
        const __isROwnerBase = __senderIds.some(x => __isOwnerJid(String(x || '')))
        // المطور يُعرَّف أيضاً عبر خريطة LID↔PN (احتياط إذا وصل المرسل بمعرّف LID لم تحوّله الخريطة أعلاه)
        let __ownerByMap = false
        const __hasSenderLid = __senderIds.some(x => /@(lid|hosted\.lid)$/.test(String(x || '')))
        if (!__isROwnerBase && __hasSenderLid) {
            try { __ownerByMap = await idsAreOwner(this, __senderIds) } catch {}
        }
        const isROwnerFinal = __isROwnerBase || __ownerByMap
        const isROwner = isROwnerFinal
        const isOwner = isROwnerFinal
        // استخدم مُطبّع أرقام موحّداً يرفض LID ويقبل PN فقط.
        // تجنب مرجع تطبيع محلي غير معرّف كان يوقف معالجة كل رسالة.
        const __phoneDigits = normalizeDeveloperPhoneDigits
        const __modsDigits = (Array.isArray(global.mods) ? global.mods : [global.mods]).map(normalizeDeveloperPhoneDigits).filter(Boolean)
        const isMods = isROwnerFinal || __senderIds.some(x => { const n = __phoneDigits(x); return n && __modsDigits.includes(n) })
        const __userRecord = global.db.data.users[m.sender] || (m.senderPn && global.db.data.users[m.senderPn]) || {}
        const isPrems = isROwnerFinal || isMods || (__userRecord.premiumTime > 0)

        if (m.id?.startsWith('EVO') || m.id?.startsWith('Lyru-') || m.id?.startsWith('EvoGlobalBot-') ||
            (m.id?.startsWith('BAE5') && m.id?.length === 16) || m.id?.startsWith('B24E') ||
            (m.id?.startsWith('8SCO') && m.id?.length === 20) || m.id?.startsWith('FizzxyTheGreat-')) {
            return
        }

        if (opts['nyimak']) return
        // التنصيب يبقى عاماً حتى عندما يكون البوت في وضع self؛ هذا الاستثناء لا يمنح أي صلاحية مطوّر.
        let __publicInstallerCommand = false
        try {
            const input = String(m.text || '')
            const escapePrefix = value => String(value).replace(/[|\\{}()[\]^$+*?.]/g, '\\$&')
            const patterns = prefix instanceof RegExp
                ? [prefix]
                : Array.isArray(prefix)
                    ? prefix.map(p => p instanceof RegExp ? p : new RegExp(escapePrefix(p)))
                    : [new RegExp(escapePrefix(prefix || ''))]
            for (const pattern of patterns) {
                const hit = pattern.exec(input)
                if (!hit) continue
                const candidate = input.slice(hit[0].length).trim().split(/\s+/)[0]?.toLowerCase()
                if (['تنصيب', 'jadibot', 'serbot', 'rentbot'].includes(candidate)) {
                    __publicInstallerCommand = true
                    break
                }
            }
        } catch {}
        if (!isROwnerFinal && opts['self'] && !__publicInstallerCommand) return
        if (opts['pconly'] && m.chat?.endsWith('g.us')) return
        if (opts['gconly'] && !m.chat?.endsWith('g.us')) return
        if (opts['swonly'] && m.chat !== 'status@broadcast') return
        if (typeof m.text !== 'string') m.text = ''

        // ✅ فحص دقيق للمشرفين (يُجلب من الشبكة مع كاش قصير، يدعم LID/PN) — يُحسب مرة واحدة لكل رسالة
        const __auth = await resolveAuth(this, m, __senderIds)
        applyAuthToMessage(m, __auth, isROwnerFinal)
        // Store the metadata already fetched by the central auth cache for plugins
        // that read conn.chats[chat].metadata; do not trigger a second network fetch.
        if (m.isGroup && __auth.groupMetadata && this.chats) {
            const groupJid = typeof this.decodeJid === 'function' ? this.decodeJid(m.chat) : m.chat
            const groupEntry = this.chats[groupJid] || (this.chats[groupJid] = { id: groupJid, isChats: true })
            groupEntry.metadata = __auth.groupMetadata
            groupEntry.subject = __auth.groupMetadata.subject || groupEntry.subject || ''
        }

        if (m.isGroup && !isROwnerFinal) {
            let chat = global.db.data.chats[m.chat]
            if (chat?.antilink && !__auth.isAdmin) {
                const urlRegex = /(https?:\/\/[^\s]+)|(www\.[^\s]+)/g
                if (urlRegex.test(m.text || '')) {
                    try {
                        if (__auth.isBotAdmin) await this.sendMessage(m.chat, { delete: m.key })
                        let warn = await this.sendMessage(m.chat, { 
                            text: `⚠️ *${m.pushName || 'العضو'}* ممنوع إرسال الروابط!`,
                            mentions: [m.sender]
                        })
                        setTimeout(() => {
                            this.sendMessage(m.chat, { delete: warn.key }).catch(() => {})
                        }, 5000)
                    } catch (e) {}
                    return
                }
            }
        }

        if (!global.lastMessages) global.lastMessages = []
        global.lastMessages.push({
            sender: m.sender,
            senderName: m.pushName || m.name || 'مجهول',
            text: m.text || m.body || m.message?.conversation || '',
            body: m.body || '',
            isGroup: m.isGroup,
            chat: m.chat,
            time: Date.now()
        })
        if (global.lastMessages.length > 30) global.lastMessages.shift()

        let usedPrefix

        const ___dirname = path.join(path.dirname(fileURLToPath(import.meta.url)), './plugins')

        // Run passive hooks in bounded parallel batches. Sequentially awaiting every
        // plugin hook made each incoming message wait behind unrelated network calls.
        const __pluginEntries = []
        const __beforeResults = new Map()
        const __stopHookNames = new Set(['group-protect.js', 'قفل-الاوامر.js', 'غلق_اوامر.js', 'ارفع.js'])
        const __str2Regex = (str) => str.replace(/[|\\{}()[\]^$+*?.]/g, '\\$&')

        for (const name of Object.keys(global.plugins || {})) {
            const plugin = global.plugins[name]
            if (!plugin || plugin.disabled) continue
            if (!opts['restrict'] && plugin.tags?.includes('admin')) continue

            const __filename = join(___dirname, name)
            let _prefix = plugin.customPrefix ? plugin.customPrefix : this.prefix ? this.prefix : prefix
            const matchCandidates = _prefix instanceof RegExp ? [[_prefix.exec(m.text || ''), _prefix]] :
                Array.isArray(_prefix) ? _prefix.map(p => {
                    const re = p instanceof RegExp ? p : new RegExp(__str2Regex(p))
                    return [re.exec(m.text || ''), re]
                }) :
                typeof _prefix === 'string' ? [[new RegExp(__str2Regex(_prefix)).exec(m.text || ''), new RegExp(__str2Regex(_prefix))]] :
                [[null, null]]

            let match = null
            for (const candidate of matchCandidates) {
                if (candidate[0]) { match = candidate; break }
            }
            __pluginEntries.push({ name, plugin, __filename, match })
        }

        await __mapLimit(
            __pluginEntries.filter(entry => typeof entry.plugin.all === 'function'),
            __HOOK_CONCURRENCY,
            ({ name, plugin, __filename }) => runPluginHook({
                conn: this, pluginName: name, hookName: 'all', hook: plugin.all, message: m,
                args: [m, { chatUpdate, __dirname: ___dirname, __filename, conn: this,
                    isROwner, isOwner, isMods, isPrems, isAdmin: __auth.isAdmin || isROwner, isRAdmin: __auth.isRAdmin,
                    isBotAdmin: __auth.isBotAdmin, participants: __auth.participants, groupMetadata: __auth.groupMetadata }],
                timeoutMs: 350, cooldownMs: 1200
            })
        )

        const __beforeEntries = __pluginEntries.filter(entry => typeof entry.plugin.before === 'function')
        // Security/command-lock hooks are evaluated first. Their STOP result prevents
        // command execution; all remaining hooks run together with a short deadline.
        const __criticalBefore = __beforeEntries.filter(entry => __stopHookNames.has(entry.name))
        const __normalBefore = __beforeEntries.filter(entry => !__stopHookNames.has(entry.name))
        const __runBeforeBatch = async (entries, timeoutMs) => __mapLimit(entries, __HOOK_CONCURRENCY, async ({ name, plugin, __filename, match }) => {
            const configuredTimeout = Number(plugin.hookTimeoutMs)
            const effectiveTimeout = Number.isFinite(configuredTimeout)
                ? Math.max(450, Math.min(15000, configuredTimeout))
                : timeoutMs
            const configuredCooldown = Number(plugin.hookCooldownMs)
            const effectiveCooldown = Number.isFinite(configuredCooldown)
                ? Math.max(0, Math.min(10000, configuredCooldown))
                : (effectiveTimeout >= 900 ? 5000 : 1200)
            const outcome = await runPluginHook({
                conn: this, pluginName: name, hookName: 'before', hook: plugin.before, message: m,
                args: [m, {
                    match, conn: this, participants: __auth.participants, groupMetadata: __auth.groupMetadata,
                    user: global.db.data.users[m.sender] || {}, bot: {}, isROwner, isOwner, isMods,
                    isRAdmin: __auth.isRAdmin, isAdmin: __auth.isAdmin || isROwner, isBotAdmin: __auth.isBotAdmin, isPrems,
                    chatUpdate, __dirname: ___dirname, __filename
                }],
                timeoutMs: effectiveTimeout, cooldownMs: effectiveCooldown
            })
            const value = outcome.status === 'ok' ? outcome.value : undefined
            __beforeResults.set(name, value)
            return value
        })

        const __criticalResults = await __runBeforeBatch(__criticalBefore, 900)
        if (__criticalResults.some(value => value === 'STOP')) __stopAllCommands = true
        if (!__stopAllCommands) {
            const __normalResults = await __runBeforeBatch(__normalBefore, 450)
            if (__normalResults.some(value => value === 'STOP')) __stopAllCommands = true
        }
        if (__stopAllCommands) return

        for (const { name, plugin, __filename, match } of __pluginEntries) {
            const beforeResult = __beforeResults.get(name)
            if (beforeResult) continue

            if (typeof plugin !== 'function') continue
            if (!match) continue

            usedPrefix = (match[0] || [])[0] || ''
            let noPrefix = m.text.slice(usedPrefix.length)
            let parts = noPrefix.trim().split(/\s+/).filter(v => v)
            let command = parts[0] ? parts[0].toLowerCase() : ''
            let args = parts.slice(1)
            let _args = noPrefix.trim().split(/\s+/).slice(1)
            let text = _args.join(' ')

            let isAccept = false
            if (plugin.command instanceof RegExp) {
                isAccept = plugin.command.test(command)
            } else if (Array.isArray(plugin.command)) {
                for (let i = 0; i < plugin.command.length; i++) {
                    const cmd = plugin.command[i]
                    if (cmd instanceof RegExp) {
                        if (cmd.test(command)) { isAccept = true; break }
                    } else if (cmd.toLowerCase() === command) {
                        isAccept = true; break
                    }
                }
            } else if (typeof plugin.command === 'string') {
                isAccept = plugin.command.toLowerCase() === command
            }

            if (!isAccept) continue
            m.plugin = name

            const isAdmin = !!(__auth.isAdmin || isROwner)
            const isBotAdmin = !!__auth.isBotAdmin
            const isRAdmin = !!__auth.isRAdmin

            if (m.chat in global.db.data.chats || m.sender in global.db.data.users) {
                let chat = global.db.data.chats[m.chat]
                let user = global.db.data.users[m.sender]
                if (!['owner-unbanchat.js'].includes(name) && chat?.isBanned && !isROwner) return
                if (name !== 'owner-unbanchat.js' && name !== 'owner-exec.js' && name !== 'owner-exec2.js' && name !== 'tool-delete.js' && chat?.isBanned && !isROwner) return
                if (m.text && user?.banned && !isROwner) return
            }

            let adminMode = global.db.data.chats[m.chat]?.modoadmin
            if (adminMode && !isOwner && !isROwner && m.isGroup && !isAdmin) continue

            if (plugin.rowner && !isROwner) {
                global.dfail('rowner', m, this); continue
            }
            if (plugin.owner && !isOwner) {
                global.dfail('owner', m, this); continue
            }
            if (plugin.mods && !isMods) {
                global.dfail('mods', m, this); continue
            }
            if (plugin.premium && !isPrems) {
                global.dfail('premium', m, this); continue
            }
            if (plugin.group && !m.isGroup) {
                global.dfail('group', m, this); continue
            } else if (plugin.botAdmin && !isBotAdmin) {
                global.dfail('botAdmin', m, this); continue
            } else if (plugin.admin && !isAdmin) {
                global.dfail('admin', m, this); continue
            }
            if (plugin.private && m.isGroup) {
                global.dfail('private', m, this); continue
            }

            m.isCommand = true

            let extra = {
                match, usedPrefix, noPrefix, _args, args, command, text,
                conn: this, participants: __auth.participants, groupMetadata: __auth.groupMetadata,
                user: global.db.data.users[m.sender] || {}, bot: {},
                isROwner, isOwner, isMods, isRAdmin, isAdmin: isAdmin,
                isBotAdmin: isBotAdmin, isPrems,
                chatUpdate, __dirname: ___dirname, __filename
            }

            try {
                await runWithActor({ isOwner: isROwner, jid: m.sender, chat: m.chat, plugin: name }, () => plugin.call(this, m, extra))
            } catch (e) {
                m.error = e
                console.error(e)
                if (e) m.reply(format(e) || 'Error desconocido')
            } finally {
                if (typeof plugin.after === 'function') {
                    try { await plugin.after.call(this, m, extra) } catch(e) {}
                }
            }
            break
        }
    } catch (e) {
        console.error(e)
    }

    if (__stopAllCommands) return

    try {
        if (!opts['noprint']) await (await import('./core/print.js')).default(m, this)
    } catch(e) {}
    
    let settingsREAD = global.db.data.settings[__botKey(this)] || {}
    if (opts['autoread']) await this.readMessages([m.key])
}


// يربط كل معالجة واردة بسياقها حتى يستطيع حاجز الصادر منع الخاص العشوائي.
// لا يسمح للمستخدم العادي بإرسال خاص إلى رقم آخر؛ المطور فقط يستطيع ذلك بأمر صريح.
async function __handlerEntry(chatUpdate) {
    const raw = chatUpdate?.messages?.[chatUpdate.messages.length - 1]
    if (!raw) return __handlerImpl.call(this, chatUpdate)

    const key = raw.key || {}
    const chat = key.remoteJid || key.remoteJidAlt || ''
    // في الرسائل الصادرة (fromMe) قد يكون remoteJid هو المستلم؛ لا تستخدمه كهوية مرسل.
    // خذ هوية حساب هذا الاتصال فقط، ثم اختبرها مقابل القائمة الثابتة في settings.js.
    const sender = key.fromMe === true
        ? (this.user?.id || this.user?.jid || this.user?.lid || '')
        : (key.participant || key.participantAlt || key.remoteJid || '')
    const rawMsg = raw.message || {}
    const rawText = rawMsg.conversation || rawMsg.extendedTextMessage?.text ||
        rawMsg.imageMessage?.caption || rawMsg.videoMessage?.caption || ''
    const hasButtonReply = !!(rawMsg.buttonsResponseMessage || rawMsg.templateButtonReplyMessage ||
        rawMsg.listResponseMessage || rawMsg.interactiveResponseMessage)
    const directChat = /@(s\.whatsapp\.net|c\.us|lid|hosted\.lid|hosted)$/.test(chat)
    const explicitCommand = directChat || hasButtonReply || /^[*/i!#$%+£¢€¥^°=¶∆×÷π√✓©®&.@-]/.test(String(rawText))

    // ✅ أي أمر صريح أو ضغط زر في الخاص يفتح «نافذة تفاعل» لهذه المحادثة.
    // بدون هذا لم تكن أي نافذة تُفتح إطلاقاً، فكان حارس الخاص يحجب بصمت كل
    // إرسال غير متزامن خارج سياق الأمر — ومنه كود اقتران التنصيب الذي يُرسل
    // من حدث الاتصال بعد انتهاء الأمر. النافذة (15 دقيقة افتراضياً) تسمح
    // للردود المطلوبة بالوصول وتبقى الحماية ضد الإرسال العشوائي فعّالة.
    if (hasButtonReply || /^[*/i!#$%+£¢€¥^°=¶∆×÷π√✓©®&.@-]/.test(String(rawText))) {
        try { __openPrivateWindow({ chat, key, sender }) } catch {}
    }

    // تحقق PN/LID موحّد: مهم أيضاً لسياق private_guard حتى لا يُعامل المطور
    // الذي يصل بمعرّف LID كمستخدم عادي عند إرسال ردود الأمر أو hooks.
    // لا تعتبر رسائل fromMe دليلاً على أن مرسلها مطوّر؛ هوية settings.js هي المرجع الوحيد.
    const ownerCandidates = getDeveloperIdentityCandidates(key, raw, this.user || {})
    let isOwner = ownerCandidates.some(x => __isOwnerJid(String(x || '')))
    if (!isOwner && ownerCandidates.some(x => /@(lid|hosted\.lid)$/.test(String(x)))) {
        try { isOwner = await idsAreOwner(this, ownerCandidates) } catch {}
    }

    const ctx = __makePrivateContext({ chat, sender, key }, {
        kind: explicitCommand ? 'command' : 'hook',
        isOwner
    })
    // أضف PN/LID aliases من خريطة Baileys حتى لا يحجب حارس الخاص ردّاً على نفس المستخدم
    // عندما يصل الأمر بمعرّف LID ويُرسل الرد بمعرّف PN أو العكس.
    try {
        const aliases = typeof this.getIdentityAliases === 'function'
            ? await this.getIdentityAliases(...ownerCandidates)
            : []
        for (const id of aliases) {
            const part = String(id || '').split('@')[0].split(':')[0]
            if (part) ctx.aliases.add(part)
        }
    } catch {}
    return __runPrivateContext(ctx, () => __handlerImpl.call(this, chatUpdate))
}

export async function handler(chatUpdate) {
    const stats = global.__handlerRuntimeStats ||= { active: 0, total: 0, slow: 0, maxActive: 0, lastSlowLog: 0 }
    const started = Date.now()
    stats.active++
    stats.total++
    if (stats.active > stats.maxActive) stats.maxActive = stats.active
    try {
        return await __handlerEntry.call(this, chatUpdate)
    } finally {
        stats.active = Math.max(0, stats.active - 1)
        const duration = Date.now() - started
        if (duration > 5000) {
            stats.slow++
            if (Date.now() - stats.lastSlowLog > 30_000) {
                stats.lastSlowLog = Date.now()
                console.warn(`[HANDLER SLOW] ${duration}ms | active=${stats.active} | total=${stats.total} | slow=${stats.slow}`)
            }
        }
    }
}

export async function participantsUpdate({ id, participants, action }) {
    try { invalidateGroup(id, this) } catch {}
    try { __mainGroupCache(this).delete(id) } catch {}
    if (opts['self']) return
    if (this.isInit) return
    if (!global.db?.data) await global.db?.loadDatabase?.()

    let chat = global.db.data.chats[id] || {}
    let text = ''

    try {
        let participantJid = ''
        if (Array.isArray(participants) && participants.length > 0) {
            const first = participants[0]
            if (typeof first === 'string') participantJid = first
            else if (first && typeof first === 'object') participantJid = first.id || first.jid || ''
        } else if (participants && typeof participants === 'string') {
            participantJid = participants
        } else if (participants && typeof participants === 'object') {
            participantJid = participants.id || participants.jid || ''
        }

        switch (action) {
            case 'promote':
                text = chat.sPromote || this.spromote || '@user is now Admin'
                break
            case 'demote':
                text = chat.sDemote || this.sdemote || '@user is no longer Admin'
                break
            default: return
        }

        if (text && participantJid) {
            await this.sendMessage(id, { text: text.replace('@user', '@' + participantJid.split('@')[0]), mentions: [participantJid] })
        }
    } catch (err) {
        console.error('[participantsUpdate]', err.message)
    }
}

export async function groupsUpdate(groupsUpdate) {
    if (opts['self']) return
    for (const groupUpdate of groupsUpdate) {
        const id = groupUpdate.id
        if (!id) continue
        let text = ''
        if (!text) continue
        await this.sendMessage(id, { text, mentions: this.parseMention(text) })
    }
}

export async function callUpdate(callUpdate) {
    for (let nk of callUpdate) {
        if (!nk.isGroup && nk.status === 'offer') {
            await this.updateBlockStatus(nk.from, 'block')
        }
    }
}

export async function deleteUpdate(message) {
    try {
        const { fromMe, id, participant, remoteJid } = message
        if (fromMe) return
        let msg = await this.serializeM(this.loadMessage(id))
        let chat = global.db.data.chats[msg?.chat] || {}
        if (!chat?.delete) return
        if (!msg) return
        let isGroup = remoteJid.endsWith('@g.us')
        let isPrivate = !isGroup && /@(s\.whatsapp\.net|c\.us|lid|hosted\.lid|hosted)$/.test(remoteJid)
        if (!isGroup && !isPrivate) return
        const antideleteMessage = `*╭━━⬣ ANTI-DELETE ⬣━━ 🐱*\n*┃📑 Mensaje eliminado por:* @${participant.split('@')[0]}\n*┃💬 Mensaje:* ${msg.text}\n*╰━━━⬣ ANTI-DELETE ⬣━━╯*`
        await this.sendMessage(msg.chat, { text: antideleteMessage, mentions: [participant] }, { quoted: msg })
        this.copyNForward(msg.chat, msg).catch(e => console.log(e, msg))
    } catch (e) {
        console.error(e)
    }
}

global.dfail = async (type, m, conn) => {
    const msg = global.dfailMessages[type]
    if (!msg) return

    const randomImage = global.dfailPool[Math.floor(Math.random() * global.dfailPool.length)]

    try {
        const imgRes = await fetch(randomImage)
        const imgBuffer = Buffer.from(await imgRes.arrayBuffer())
        const base64 = imgBuffer.toString('base64')

        const waMsg = generateWAMessageFromContent(m.chat, {
            extendedTextMessage: {
                text: `${global.dfailUrl}\n\n${msg}`,
                matchedText: global.dfailUrl,
                title: global.dfailTitle,
                description: global.dfailDesc,
                previewType: 0,
                jpegThumbnail: base64,
                inviteLinkGroupTypeV2: 0,
                contextInfo: {}
            }
        }, { userJid: __botKey(conn), quoted: m })

        await conn.relayMessage(m.chat, waMsg.message, { messageId: waMsg.key.id })

    } catch (err) {
        console.error(err)
        return conn.sendMessage(m.chat, { text: msg }, { quoted: m })
    }
}