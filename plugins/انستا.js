import { apiGet, pickBestMedia, collectUrls, downloadBuffer } from '../core/apiClient.js'

const API_URL = 'https://api.nezuko-wa.web.id/api/download/instagram-dl'

let handler = async (m, { conn, text, usedPrefix, command }) => {
  const url = text?.trim() || m.quoted?.text?.trim()
  if (!url || !/instagram\.com/i.test(url)) {
    return conn.reply(m.chat, `📌 أرسل رابط إنستغرام (ريلز/منشور):\n*${usedPrefix}${command} https://www.instagram.com/reel/...*`, m)
  }

  await m.react('⏳').catch(() => {})
  try {
    const data = await apiGet(API_URL, { url })
    const urls = collectUrls(data)
    const mediaUrl = pickBestMedia(data, 'video') || urls[0]
    if (!mediaUrl) throw new Error('لم يتم العثور على وسائط للتحميل')

    const buf = await downloadBuffer(mediaUrl)
    const isImage = /\.(jpg|jpeg|png|webp)(\?|$)/i.test(mediaUrl)
    await m.react('✅').catch(() => {})
    return conn.sendMessage(
      m.chat,
      isImage
        ? { image: buf, caption: `📸 تم التحميل من إنستغرام — *${global.botname}*` }
        : { video: buf, caption: `🎬 تم التحميل من إنستغرام — *${global.botname}*` },
      { quoted: m.fakeObj }
    )
  } catch (err) {
    await m.react('❌').catch(() => {})
    return conn.reply(m.chat, `❌ فشل التحميل من إنستغرام: ${err.message}`, m)
  }
}

handler.help = ['انستا']
handler.tags = ['download']
handler.command = ['انستا', 'انستغرام', 'ig', 'instagram']
handler.cooldown = 5

export default handler