import axios from 'axios'
import { translate } from '@vitalets/google-translate-api'

let handler = async (m, { conn, args, text, usedPrefix, command }) => {
  let lang = 'ar'
  let content = text

  if (args.length && /^[a-z]{2}(-[A-Z]{2})?$/i.test(args[0])) {
    lang = args[0].toLowerCase()
    content = args.slice(1).join(' ')
  }

  if (!content && m.quoted?.text) {
    content = m.quoted.text
  }

  if (!content) {
    return conn.reply(
      m.chat,
      `📌 *الاستخدام:*\n• *${usedPrefix}${command} <النص>* (للترجمة للعربية)\n• *${usedPrefix}${command} en <النص>* (للترجمة للإنجليزية)\n• أو قم بالرد على رسالة بأمر *${usedPrefix}${command}*`,
      m
    )
  }

  await m.react('🌐').catch(() => {})
  try {
    let translatedText = ''
    try {
      const res = await translate(content, { to: lang })
      translatedText = res?.text || ''
    } catch {
      const gRes = await axios.get('https://translate.googleapis.com/translate_a/single', {
        params: { client: 'gtx', sl: 'auto', tl: lang, dt: 't', q: content },
        timeout: 10000
      })
      translatedText = gRes.data?.[0]?.map((x) => x?.[0]).filter(Boolean).join('') || ''
    }

    if (!translatedText) throw new Error('لم يتم إرجاع نص مترجم')

    return conn.sendButtons(m.chat, {
      title: `🌐 الترجمة (${lang.toUpperCase()})`,
      body: translatedText,
      footer: global.botname,
      quoted: m.fakeObj || m,
      buttons: [{ type: 'copy', text: '📋 نسخ الترجمة', copy: translatedText }]
    })
  } catch (err) {
    return conn.reply(m.chat, `❌ تعذرت الترجمة: ${err.message}`, m)
  }
}

handler.help = ['ترجمة']
handler.tags = ['tools']
handler.command = ['ترجمة', 'ترجم', 'tr', 'translate']
handler.cooldown = 3

export default handler
