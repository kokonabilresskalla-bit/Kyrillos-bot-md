import { randomUUID, randomBytes } from 'node:crypto'

const BRAND_NAME = 'KYRILLOS-MD'

function parseRtx(text) {
    let out = text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(
            /&lt;rgb&gt;/g,
            '<span class="rtx-grad rtx-anim" style="background-image:linear-gradient(90deg,#ff0000,#ff7f00,#ffff00,#00ff00,#00ffff,#0000ff,#8b00ff,#ff0000)">'
        )
        .replace(/&lt;\/rgb&gt;/g, '</span>')
        .replace(
            /&lt;spoiler&gt;/g,
            '<label class="rtx-sp" style="--rtx-sp:rgba(127,127,127,.498);--rtx-sp-on:rgba(127,127,127,.174)"><input type="checkbox" class="rtx-sp-i"><span class="rtx-sp-bg"><span class="rtx-sp-in">'
        )
        .replace(/&lt;\/spoiler&gt;/g, '</span></span></label>')

    return `<style>
*{box-sizing:border-box}
html,body{margin:0;padding:0;width:auto;height:auto;min-height:0;overflow:hidden;background:transparent}
.rtx-root{color:#000}
@media (prefers-color-scheme:dark){.rtx-root{color:#fff}}
.rtx-grad{background-attachment:fixed;background-size:200% 100%;-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;color:transparent;display:inline-block;will-change:background-position}
.rtx-anim{animation:rtxFlow 2s linear infinite}
@keyframes rtxFlow{from{background-position:200% 0}to{background-position:0 0}}
.rtx-sp{cursor:pointer;-webkit-tap-highlight-color:transparent}
.rtx-sp-i{position:absolute;opacity:0;width:0;height:0;margin:0;pointer-events:none}
.rtx-sp-bg{background-color:var(--rtx-sp);border-radius:.25em;padding:0 .25em;-webkit-box-decoration-break:clone;box-decoration-break:clone;transition:background-color .15s}
.rtx-sp-in{opacity:0;transition:opacity .15s}
.rtx-sp-i:checked+.rtx-sp-bg{background-color:var(--rtx-sp-on)}
.rtx-sp-i:checked+.rtx-sp-bg>.rtx-sp-in{opacity:1}
</style><span class="rtx-root" style="font-weight:700">${out}</span><div style="margin-top:10px;text-align:center;font:700 11px Arial,sans-serif;opacity:.85">✧ ${BRAND_NAME} ✧</div>`
}

const handler = async (m, { conn, text }) => {
    // لو كتبت الأمر بدون كلام يعرض اسم البوت بالألوان
    const input = text?.trim() || `<rgb>${BRAND_NAME}</rgb>`
    const htmlPayload = parseRtx(input)

    const responseId = randomUUID()
    const messageSecret = randomBytes(32).toString('base64')
    const stanzaId = randomBytes(16).toString('hex').toUpperCase()
    const messageId = randomUUID()

    const unifiedData = Buffer.from(JSON.stringify({
        response_id: responseId,
        sections: [{
            view_model: {
                primitive: {
                    __typename: 'GenAIaeacdsnwHtmlPrimitive',
                    payload: htmlPayload,
                    trusted_sources: []
                },
                __typename: 'GenAISingleLayoutViewModel'
            }
        }]
    })).toString('base64')

    const msgContent = {
        messageContextInfo: {
            messageSecret,
        },
        botForwardedMessage: {
            message: {
                richResponseMessage: {
                    messageType: 1,
                    submessages: [
                        { messageType: 2, messageText: '' },
                        { messageType: 15 }
                    ],
                    unifiedResponse: {
                        data: unifiedData
                    },
                    contextInfo: {
                        stanzaId,
                        participant: m.sender,
                        quotedMessage: {
                            extendedTextMessage: {
                                text: input,
                                previewType: 0,
                                inviteLinkGroupTypeV2: 0
                            }
                        },
                        forwardingScore: 1,
                        isForwarded: true,
                        expiration: 0,
                        forwardedAiBotMessageInfo: {
                            botName: 'KYRILLOS-MD',
                            botJid: '0@bot',
                            creatorName: BRAND_NAME
                        },
                        forwardOrigin: 4,
                        quotedType: 0,
                        botMessageSharingInfo: {
                            botEntryPointOrigin: 1,
                            forwardScore: 1
                        },
                        afterReadDuration: 0
                    }
                }
            }
        }
    }

    // في ألفا سيب التشفير لـ Baileys، متحطش senderKeyDistributionMessage يدوي
    const newParentId = await conn.relayMessage(
        m.chat,
        msgContent,
        { messageId }
    )

    // تعديل الرسالة عشان تظهر كـ RTX / Meta AI
    await conn.relayMessage(
        m.chat,
        {
            botForwardedMessage: {
                message: {
                    protocolMessage: {
                        key: {
                            remoteJid: m.chat,
                            fromMe: true,
                            id: newParentId || messageId
                        },
                        type: 14, // EDIT
                        editedMessage: msgContent
                    }
                }
            }
        },
        { messageId: randomUUID() }
    )
}

handler.help = ['txtcolor']
handler.tags = ['tools']
handler.command = /^(txtcolor|rtx|الوان)$/i

export default handler
