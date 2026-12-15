import yts from 'yt-search'
import { apiGet } from '../core/apiClient.js'

const API_URL = 'https://api.nezuko-wa.web.id/api/search/yt-search'

let handler = async (m, { conn, text, usedPrefix, command }) => {
  const query = text?.trim()
  if (!query) {
    return conn.reply(m.chat, `📌 اكتب عنوان البحث في يوتيوب:\n*${usedPrefix}${command} أنشودة هادئة*`, m)
  }

  await m.react('⏳').catch(() => {})
  try {
    let items = []
    try {
      const res = await yts(query)
      items = Array.isArray(res?.videos) ? res.videos : []
    } catch {}

    if (!items.length) {
      const data = await apiGet(API_URL, { q: query }, 20000)
      items = Array.isArray(data?.result)
        ? data.result
        : Array.isArray(data?.data)
          ? data.data
          : Array.isArray(data?.videos)
            ? data.videos
            : []
    }

    if (!items.length) {
      await m.react('❌').catch(() => {})
      return conn.reply(m.chat, '⚠️ لم أجد نتائج مطابقة في يوتيوب.', m)
    }

    const top = items.slice(0, 6)
    const lines = [
      `🔎 *نتائج يوتيوب لـ:* ${query}`,
      '',
      ...top.map((v, i) => {
        const title = v.title || v.name || 'فيديو'
        const url = v.url || v.link || ''
        const dur = v.timestamp || v.duration?.timestamp || v.duration || ''
        return `${i + 1}. *${title}*${dur ? ` (${dur})` : ''}\n   🔗 ${url}`
      })
    ]
    await m.react('✅').catch(() => {})
    return conn.reply(m.chat, lines.join('\n'), m)
  } catch (err) {
    await m.react('❌').catch(() => {})
    return conn.reply(m.chat, `❌ فشل البحث في يوتيوب: ${err.message}`, m)
  }
}

handler.help = ['بحث_يوتيوب']
handler.tags = ['search']
handler.command = ['بحث_يوتيوب', 'ytsearch', 'yts']
handler.cooldown = 4

export default handler