import fs from 'fs'
import path from 'path'
import subbotCore from '../core/subbot.js'

if (!global._pendingInstall || typeof global._pendingInstall !== 'object') global._pendingInstall = {}
if (!(global._installingLock instanceof Set)) global._installingLock = new Set()

function isSubBotEnabled(conn) {
  if (global.yukiJadibts === false) return false
  const mainSetting = global.db?.data?.settings?.jadibotmd
  if (typeof mainSetting === 'boolean') return mainSetting
  const perBot = global.db?.data?.settings?.[conn?.user?.jid]?.jadibotmd
  if (typeof perBot === 'boolean') return perBot
  return true
}

async function beginInstall(m, conn, cleanNumber, usedPrefix) {
  if (global._installingLock.has(cleanNumber)) {
    return conn.reply(m.chat, '⏳ توجد عملية تنصيب جارية لهذا الرقم بالفعل، انتظر قليلاً.', m)
  }
  global._installingLock.add(cleanNumber)
  setTimeout(() => global._installingLock.delete(cleanNumber), 30000)

  try {
    if (!conn?.user?.jid) {
      return conn.reply(m.chat, '❌ البوت الأساسي غير متصل حالياً.', m)
    }
    if (conn.user.jid === m.sender) {
      return conn.reply(m.chat, '❌ لا يمكنك تنصيب رقم البوت نفسه كبوت فرعي.', m)
    }
    if (!isSubBotEnabled(conn)) {
      return conn.reply(m.chat, '❌ نظام البوتات الفرعية معطل حالياً من قبل المطور.', m)
    }

    if (conn.isSubBot && global.conn?.user?.jid && m.isGroup) {
      try {
        const meta = await conn.groupMetadata(m.chat)
        if (meta?.participants?.some(p => p.id === global.conn.user.jid)) return
      } catch {}
    }

    if (!subbotCore.isValidPhoneNumber(cleanNumber)) {
      return conn.reply(
        m.chat,
        `❌ *رقم غير صالح*\n\n📱 الرقم المدخل: \`${cleanNumber}\`\n💡 تأكد من كتابة الرقم مع رمز الدولة (مثال: \`96879361317\`).`,
        m
      )
    }

    if (subbotCore.isSubBotOnline(cleanNumber)) {
      return conn.reply(
        m.chat,
        `✅ *أنت متصل بالفعل كبوت فرعي!*\n\n📱 *الرقم:* ${cleanNumber}\n🤖 بوتك يعمل حالياً ولا يحتاج لإعادة تنصيب.`,
        m
      )
    }

    subbotCore.cleanupDeadSubBot(cleanNumber)
    const sessionPath = path.join(process.cwd(), subbotCore.getSessionBase(), cleanNumber)
    if (fs.existsSync(sessionPath)) {
      fs.rmSync(sessionPath, { recursive: true, force: true })
    }
    fs.mkdirSync(sessionPath, { recursive: true })

    await m.react('⏳').catch(() => {})
    await conn.reply(
      m.chat,
      `⚡ *تأكيد التنصيب - ${global.botname}*\n\n📱 *الرقم:* ${cleanNumber}\n⏳ *الحالة:* جاري تجهيز الجلسة وطلب كود الاقتران...\n💡 انتظر بضع ثوانٍ ليصلك الكود.`,
      m
    )

    await subbotCore.startSubBot({
      sessionPath,
      number: cleanNumber,
      m,
      parentConn: conn,
      isRestore: false
    })
  } catch (err) {
    await conn.reply(m.chat, `❌ فشل بدء التنصيب: ${err.message}`, m)
  } finally {
    global._installingLock.delete(cleanNumber)
  }
}

let handler = async (m, { conn, args, usedPrefix, command }) => {
  if (!isSubBotEnabled(conn)) {
    return conn.reply(m.chat, '❌ *نظام البوتات الفرعية معطل حالياً.*', m)
  }
  if (conn.user?.jid === m.sender) return

  const numberFromText = subbotCore.extractNumber(args.join(' '))
  if (numberFromText && numberFromText.length >= 7) {
    return beginInstall(m, conn, numberFromText, usedPrefix)
  }

  const resolved = await subbotCore.resolveSenderNumber(m, conn)
  if (resolved.number && resolved.number.length >= 7) {
    return beginInstall(m, conn, resolved.number, usedPrefix)
  }

  const pendingKey = `${conn.user?.jid || ''}:${m.sender}`
  global._pendingInstall[pendingKey] = Date.now()

  await conn.reply(
    m.chat,
    `📱 *تنصيب بوت فرعي - ${global.botname}*\n\n⚠️ لم أتمكن من تحديد رقم هاتفك تلقائياً.\n\n1️⃣ اكتب الأمر مع رقمك:\n*${usedPrefix}${command} 96879361317*\n2️⃣ أو اضغط زر مشاركة الرقم بالأسفل:`,
    m
  )

  await conn.relayMessage(
    m.chat,
    {
      interactiveMessage: {
        body: { text: '📱 اضغط الزر بالأسفل لمشاركة رقم هاتفك والبدء بالتنصيب:' },
        nativeFlowMessage: {
          buttons: [{ name: 'request_contact_info', buttonParamsJson: '{}' }],
          messageParamsJson: '{}'
        }
      }
    },
    {
      additionalNodes: [{
        tag: 'biz',
        attrs: {},
        content: [{
          tag: 'interactive',
          attrs: { type: 'native_flow', v: '1' },
          content: [{ tag: 'native_flow', attrs: { name: 'request_contact_info' } }]
        }]
      }]
    }
  )
}

handler.all = async (m, { conn, usedPrefix }) => {
  try {
    if (!conn?.user?.jid) return
    const pendingKey = `${conn.user.jid}:${m.sender}`
    const pendingTime = global._pendingInstall[pendingKey]
    if (!pendingTime) return

    if (Date.now() - pendingTime > 5 * 60 * 1000) {
      delete global._pendingInstall[pendingKey]
      return
    }

    const findContact = (obj) => {
      if (!obj || typeof obj !== 'object') return null
      if (obj.contactMessage) return { type: 'single', contact: obj.contactMessage }
      if (obj.contactsArrayMessage?.contacts?.length) return { type: 'array', contacts: obj.contactsArrayMessage.contacts }
      return null
    }

    const contactFound = findContact(m.message || {})
    if (!contactFound) return

    const vcard = contactFound.type === 'single'
      ? contactFound.contact?.vcard
      : contactFound.contacts?.[0]?.vcard

    if (!vcard) return
    const result = subbotCore.extractNumberFromVcard(vcard)

    if (result.hasOnlyLid && !result.number) {
      delete global._pendingInstall[pendingKey]
      return conn.reply(
        m.chat,
        `⚠️ شاركت جهة اتصال تحتوي على معرف LID فقط بدون رقم هاتف.\nاكتب *${usedPrefix}تنصيب* متبوعاً برقم هاتفك مع رمز الدولة.`,
        m
      )
    }

    if (!result.number) return
    delete global._pendingInstall[pendingKey]
    const cleanNum = subbotCore.extractNumber(result.number)
    await beginInstall(m, conn, cleanNum, usedPrefix)
  } catch {}
}

handler.help = ['تنصيب']
handler.tags = ['subbot']
handler.command = /^(تنصيب|jadibot|serbot|rentbot)$/i

export default handler
