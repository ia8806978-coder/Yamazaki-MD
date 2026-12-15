import axios from 'axios'
import { apiGet, collectUrls, extractAiText } from '../core/apiClient.js'

const API_URL = 'https://api.nezuko-wa.web.id/api/tools/bypass'

async function resolveRedirectLocally(url) {
  const res = await axios.get(url, {
    maxRedirects: 10,
    timeout: 15000,
    validateStatus: (s) => s >= 200 && s < 400,
    headers: { 'User-Agent': 'Mozilla/5.0' }
  })
  return res.request?.res?.responseUrl || res.headers?.location || ''
}

let handler = async (m, { conn, text, usedPrefix, command }) => {
  const url = text?.trim() || m.quoted?.text?.trim()
  if (!url || !/^https?:\/\//i.test(url)) {
    return conn.reply(m.chat, `📌 أرسل الرابط المختصر لتخطيه:\n*${usedPrefix}${command} https://...*`, m)
  }

  await m.react('⏳').catch(() => {})
  try {
    let target = ''
    try {
      const data = await apiGet(API_URL, { url })
      const urls = collectUrls(data)
      target = urls.find((u) => u !== url) || extractAiText(data)
    } catch {
      target = await resolveRedirectLocally(url)
    }

    if (!target || target === url) throw new Error('تعذر تخطي الرابط')
    await m.react('✅').catch(() => {})
    return conn.reply(m.chat, `🔓 *تم تخطي الرابط بنجاح:*\n\n🔗 ${target}`, m)
  } catch {
    await m.react('❌').catch(() => {})
    return conn.reply(m.chat, '❌ تعذر تخطي هذا الرابط حالياً.', m)
  }
}

handler.help = ['تخطي']
handler.tags = ['tools']
handler.command = ['تخطي', 'bypass']
handler.cooldown = 4

export default handler