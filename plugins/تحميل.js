import { apiGet, pickBestMedia, downloadBuffer } from '../core/apiClient.js'

const API_URL = 'https://api.nezuko-wa.web.id/api/download/all-download-media'

let handler = async (m, { conn, text, usedPrefix, command }) => {
  const url = text?.trim() || m.quoted?.text?.trim()
  if (!url || !/^https?:\/\//i.test(url)) {
    return conn.reply(m.chat, `📌 أرسل أي رابط وسائط للتحميل الشامل:\n*${usedPrefix}${command} https://...*`, m)
  }

  await m.react('⏳').catch(() => {})
  try {
    const data = await apiGet(API_URL, { url })
    const mediaUrl = pickBestMedia(data, 'video')
    if (!mediaUrl) throw new Error('لم يتم العثور على ملف قابل للتحميل')

    const buf = await downloadBuffer(mediaUrl)
    const isImage = /\.(jpg|jpeg|png|webp)(\?|$)/i.test(mediaUrl)
    const isAudio = /\.(mp3|m4a|ogg|wav)(\?|$)/i.test(mediaUrl)
    await m.react('✅').catch(() => {})

    if (isAudio) {
      return conn.sendMessage(m.chat, { audio: buf, mimetype: 'audio/mpeg' }, { quoted: m.fakeObj })
    }
    if (isImage) {
      return conn.sendMessage(m.chat, { image: buf, caption: `📥 تم التحميل — *${global.botname}*` }, { quoted: m.fakeObj })
    }
    return conn.sendMessage(m.chat, { video: buf, caption: `📥 تم التحميل — *${global.botname}*` }, { quoted: m.fakeObj })
  } catch (err) {
    await m.react('❌').catch(() => {})
    return conn.reply(m.chat, `❌ فشل التحميل: ${err.message}`, m)
  }
}

handler.help = ['تحميل']
handler.tags = ['download']
handler.command = ['تحميل', 'dl', 'download']
handler.cooldown = 5

export default handler