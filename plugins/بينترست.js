import { apiGet, collectUrls } from '../core/apiClient.js'

const API_URL = 'https://api.nezuko-wa.web.id/api/search/pinterest-search'

let handler = async (m, { conn, text, usedPrefix, command }) => {
  if (!text?.trim()) {
    return conn.reply(m.chat, `📌 اكتب كلمة البحث لصور بينترست:\n*${usedPrefix}${command} أنمي خلفيات*`, m)
  }

  await m.react('⏳').catch(() => {})
  try {
    const data = await apiGet(API_URL, { q: text.trim() })
    const urls = collectUrls(data).filter(u => /\.(jpg|jpeg|png|webp)(\?|$)/i.test(u) || /pinimg\.com/i.test(u))
    const unique = [...new Set(urls)].slice(0, 5)

    if (!unique.length) {
      await m.react('❌').catch(() => {})
      return conn.reply(m.chat, '⚠️ لم أجد صوراً مطابقة في بينترست.', m)
    }

    await m.react('✅').catch(() => {})
    for (let i = 0; i < unique.length; i++) {
      await conn.sendMessage(
        m.chat,
        {
          image: { url: unique[i] },
          caption: i === 0 ? `📌 *نتائج بينترست:* ${text.trim()}` : undefined
        },
        { quoted: m.fakeObj }
      )
    }
  } catch (err) {
    await m.react('❌').catch(() => {})
    return conn.reply(m.chat, `❌ تعذر البحث في بينترست: ${err.message}`, m)
  }
}

handler.help = ['بينترست']
handler.tags = ['search']
handler.command = ['بينترست', 'بنترست', 'pin', 'pinterest']
handler.cooldown = 5

export default handler