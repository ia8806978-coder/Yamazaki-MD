import { apiGet, pickBestMedia, collectUrls, downloadBuffer } from '../core/apiClient.js'

const API_URL = 'https://api.nezuko-wa.web.id/api/download/pinterest-downloader'

let handler = async (m, { conn, text, usedPrefix, command }) => {
  const url = text?.trim() || m.quoted?.text?.trim()
  if (!url || !/(pinterest\.com|pin\.it)/i.test(url)) {
    return conn.reply(m.chat, `📌 أرسل رابط بينترست للتحميل:\n*${usedPrefix}${command} https://pin.it/...*`, m)
  }

  await m.react('⏳').catch(() => {})
  try {
    const data = await apiGet(API_URL, { url })
    const urls = collectUrls(data)
    const videoUrl = urls.find(u => /\.mp4(\?|$)/i.test(u))
    const mediaUrl = videoUrl || pickBestMedia(data, 'image')
    if (!mediaUrl) throw new Error('لم يتم العثور على الوسائط')

    const buf = await downloadBuffer(mediaUrl)
    await m.react('✅').catch(() => {})
    if (videoUrl) {
      return conn.sendMessage(m.chat, { video: buf, caption: `📌 تم التحميل من بينترست — *${global.botname}*` }, { quoted: m.fakeObj })
    }
    return conn.sendMessage(m.chat, { image: buf, caption: `📌 تم التحميل من بينترست — *${global.botname}*` }, { quoted: m.fakeObj })
  } catch (err) {
    await m.react('❌').catch(() => {})
    return conn.reply(m.chat, `❌ فشل التحميل من بينترست: ${err.message}`, m)
  }
}

handler.help = ['تحميل_بينترست']
handler.tags = ['download']
handler.command = ['تحميل_بينترست', 'pindl']
handler.cooldown = 5

export default handler