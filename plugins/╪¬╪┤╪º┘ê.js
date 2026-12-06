// plugins/طرد_الكل.js
// 🍁 KYRILLOS-MD — طرد جماعي سريع وآمن
// يعمل للمطورين المدرجين في settings.js فقط؛ هوية البوت الفرعي لا تمنح صلاحية مطوّر.

/* ─── إعدادات ─────────────────────────────────────── */
const KICK_ADMINS = true;   // true = يطرد المشرفين أيضاً، false = يستثنيهم
const BATCH_SIZE = 8;       // عدد الأعضاء في كل طلب طرد واحد (طلب واحد = أسرع وأأمن من فردي)
const BATCH_DELAY = 600;    // مهلة بالملي ثانية بين كل دفعة وأخرى

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const norm = (jid = '') => String(jid).split('@')[0].split(':')[0].replace(/\D/g, '');
const idsOf = (p) => [p?.id, p?.phoneNumber, p?.lid, p?.pn].filter(Boolean).map(norm);
const sameP = (p, jid) => {
    const n = norm(jid);
    return n ? idsOf(p).includes(n) : false;
};

const handler = async (m, { conn, participants, isBotAdmin, isROwner }) => {
    if (!m.isGroup) {
        return m.reply('※⋅ ━━ ╼╃-╄╾ ━━ ⋅※\n˖࣪⃟❄️ ͜ ❌ هذا الأمر للجروبات فقط\n※⋅ ━━ ╼╃-╄╾ ━━ ⋅※');
    }

    // لا تمنح هوية اتصال البوت الفرعي أي امتياز مطور.
    if (isROwner !== true) {
        return m.reply(`※⋅ ━━ ╼╃-╄╾ ━━ ⋅※
˖࣪⃟❄️ ͜ 🚫 هذا الأمر للمطورين الموجودين في settings.js فقط
※⋅ ━━ ╼╃-╄╾ ━━ ⋅※`);
    }

    if (!isBotAdmin) {
        return m.reply('※⋅ ━━ ╼╃-╄╾ ━━ ⋅※\n˖࣪⃟❄️ ͜ ❌ يجب أن أكون مشرفاً لتنفيذ الطرد\n※⋅ ━━ ╼╃-╄╾ ━━ ⋅※');
    }

    try {
        // 2️⃣ بيانات المجموعة والمشاركين الفعليين
        let metadata;
        try { metadata = await conn.groupMetadata(m.chat); } catch { metadata = { participants: participants || [] }; }
        const members = metadata.participants || participants || [];

        // 3️⃣ المحميون: البوت الحالي + كل البوتات الفرعية المتصلة + مُرسل الأمر + مالك المجموعة
        const protectedNums = new Set();
        [conn.user?.jid, conn.user?.lid].forEach((j) => j && protectedNums.add(norm(j)));
        if (Array.isArray(global.conns)) {
            global.conns.forEach((c) => {
                [c?.user?.jid, c?.user?.lid].forEach((j) => j && protectedNums.add(norm(j)));
            });
        }
        protectedNums.add(norm(m.sender));
        if (metadata.owner) protectedNums.add(norm(metadata.owner));

        const isProtected = (p) => idsOf(p).some((n) => protectedNums.has(n));

        // 4️⃣ تحديد المستهدفين
        const targets = members.filter((p) => {
            if (isProtected(p)) return false;
            if (!KICK_ADMINS && p.admin) return false;
            return true;
        });

        if (targets.length === 0) {
            return m.reply('※⋅ ━━ ╼╃-╄╾ ━━ ⋅※\n˖࣪⃟❄️ ͜ 🚩 لا يوجد أعضاء يمكن طردهم\n※⋅ ━━ ╼╃-╄╾ ━━ ⋅※');
        }

        await m.react('⏳');
        await conn.sendMessage(m.chat, {
            text: `※⋅ ━━ ╼╃-╄╾ ━━ ⋅※\n˖࣪⃟❄️ ͜ ⚠️ بدء الطرد الجماعي — العدد: ${targets.length}\n※⋅ ━━ ╼╃-╄╾ ━━ ⋅※`
        });

        // 5️⃣ الطرد على دفعات: طلب واحد لكل دفعة (أسرع من الفردي وأأمن من المتوازي الكامل)
        let ok = 0, failed = 0;
        for (let i = 0; i < targets.length; i += BATCH_SIZE) {
            const chunk = targets.slice(i, i + BATCH_SIZE);
            try {
                await conn.groupParticipantsUpdate(m.chat, chunk.map((t) => t.id), 'remove');
                ok += chunk.length;
            } catch (e) {
                // عند فشل الدفعة كاملة: نعيد المحاولة فرداً فرداً دون توقف العملية
                for (const t of chunk) {
                    try {
                        await conn.groupParticipantsUpdate(m.chat, [t.id], 'remove');
                        ok++;
                    } catch (err) { failed++; }
                    await sleep(300);
                }
            }
            if (i + BATCH_SIZE < targets.length) await sleep(BATCH_DELAY);
        }

        await m.react('✅');
        let report = `※⋅ ━━ ╼╃-╄╾ ━━ ⋅※\n˖࣪⃟❄️ ͜ ✅ اكتملت العملية — تم طرد: ${ok}`;
        if (failed) report += `\n˖࣪⃟❄️ ͜ ⚠️ تعذّر طرد: ${failed}`;
        report += `\n※⋅ ━━ ╼╃-╄╾ ━━ ⋅※`;
        await conn.sendMessage(m.chat, { text: report });
    } catch (e) {
        await m.react('❌');
        console.error('خطأ في الطرد الجماعي:', e);
        m.reply(`※⋅ ━━ ╼╃-╄╾ ━━ ⋅※\n˖࣪⃟❄️ ͜ ❌ فشل: ${e.message}\n※⋅ ━━ ╼╃-╄╾ ━━ ⋅※`);
    }
};

handler.help = ['طردالكل'];
handler.tags = ['group'];
handler.command = ['تشاو', 'كاو', 'مذكرة2'];
handler.group = true;
handler.botAdmin = true;
handler.rowner = true;

export default handler;