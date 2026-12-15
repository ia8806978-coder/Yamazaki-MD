import { apiGet, pickBestMedia, downloadBuffer } from '../core/apiClient.js'

const API_URL = 'https://api.nezuko-wa.web.id/api/download/facebook-api'

let handler = async (m, { conn, text, usedPrefix, command }) => {
  const url = text?.trim() || m.quoted?.text?.trim()
  if (!url || !/(facebook\.com|fb\.watch)/i.test(url)) {
    return conn.reply(m.chat, `📌 أرسل رابط فيديو فيسبوك:\n*${usedPrefix}${command} https://fb.watch/...*`, m)
  }

  await m.react('⏳').catch(() => {})
  try {
    const data = await apiGet(API_URL, { url })
    const mediaUrl = pickBestMedia(data, 'video')
    if (!mediaUrl) throw new Error('لم يتم العثور على رابط الفيديو')

    const buf = await downloadBuffer(mediaUrl)
    await m.react('✅').catch(() => {})
    return conn.sendMessage(
      m.chat,
      { video: buf, caption: `📘 تم التحميل من فيسبوك — *${global.botname}*` },
      { quoted: m.fakeObj }
    )
  } catch (err) {
    await m.react('❌').catch(() => {})
    return conn.reply(m.chat, `❌ فشل التحميل من فيسبوك: ${err.message}`, m)
  }
}

handler.help = ['فيسبوك']
handler.tags = ['download']
handler.command = ['فيسبوك', 'فيس', 'fb', 'facebook']
handler.cooldown = 5

export default handler