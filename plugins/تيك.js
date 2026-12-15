import axios from 'axios'
import { apiGet, pickBestMedia, downloadBuffer } from '../core/apiClient.js'

const FALLBACK_URL = 'https://api.nezuko-wa.web.id/api/download/tiktok-api'

async function fetchTikwm(url) {
  const { data } = await axios.get('https://www.tikwm.com/api/', {
    params: { url, hd: 1 },
    timeout: 20000,
    headers: { 'User-Agent': 'Mozilla/5.0' }
  })
  const d = data?.data
  if (!d) return null
  return d.hdplay || d.play || d.wmplay || null
}

let handler = async (m, { conn, text, usedPrefix, command }) => {
  const url = text?.trim() || m.quoted?.text?.trim()
  if (!url || !/tiktok\.com/i.test(url)) {
    return conn.reply(m.chat, `📌 أرسل رابط فيديو تيك توك:\n*${usedPrefix}${command} https://vt.tiktok.com/...*`, m)
  }

  await m.react('⏳').catch(() => {})
  try {
    let mediaUrl = await fetchTikwm(url).catch(() => null)
    if (!mediaUrl) {
      const data = await apiGet(FALLBACK_URL, { url, quality: 'HD' }, 20000).catch(() => null)
      mediaUrl = data ? pickBestMedia(data, 'video') : null
    }

    if (!mediaUrl) throw new Error('لم يتم العثور على رابط الفيديو')

    const buf = await downloadBuffer(mediaUrl)
    await m.react('✅').catch(() => {})
    return conn.sendMessage(
      m.chat,
      { video: buf, caption: `🎵 تم التحميل بدون علامة مائية — *${global.botname}*` },
      { quoted: m.fakeObj || m }
    )
  } catch (err) {
    await m.react('❌').catch(() => {})
    return conn.reply(m.chat, `❌ فشل تحميل فيديو تيك توك: ${err.message}`, m)
  }
}

handler.help = ['تيك']
handler.tags = ['download']
handler.command = ['تيك', 'تيكتوك', 'tiktok', 'tt']
handler.cooldown = 5

export default handler