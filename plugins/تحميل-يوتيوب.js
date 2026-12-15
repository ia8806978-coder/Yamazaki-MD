import ytdl from '@distube/ytdl-core'
import { apiGet, pickBestMedia, downloadBuffer } from '../core/apiClient.js'

const FALLBACK_URL = 'https://api.nezuko-wa.web.id/api/download/youtube-dl'

function streamToBuffer(stream) {
  return new Promise((resolve, reject) => {
    const chunks = []
    stream.on('data', (c) => chunks.push(c))
    stream.on('end', () => resolve(Buffer.concat(chunks)))
    stream.on('error', reject)
  })
}

let handler = async (m, { conn, text, usedPrefix, command }) => {
  const url = text?.trim() || m.quoted?.text?.trim()
  if (!url || !/(youtube\.com|youtu\.be)/i.test(url)) {
    return conn.reply(m.chat, `📌 أرسل رابط فيديو يوتيوب:\n*${usedPrefix}${command} https://youtu.be/...*`, m)
  }

  await m.react('⏳').catch(() => {})
  try {
    let buf = null
    try {
      const stream = ytdl(url, { filter: 'audioandvideo', quality: 'highest' })
      buf = await streamToBuffer(stream)
    } catch {}

    if (!buf) {
      const data = await apiGet(FALLBACK_URL, { url, type: 'mp4' }, 25000)
      const mediaUrl = pickBestMedia(data, 'video')
      if (mediaUrl) buf = await downloadBuffer(mediaUrl)
    }

    if (!buf) throw new Error('لم يتم العثور على رابط الفيديو')

    await m.react('✅').catch(() => {})
    return conn.sendMessage(
      m.chat,
      { video: buf, caption: `🎬 تم التحميل من يوتيوب — *${global.botname}*` },
      { quoted: m.fakeObj || m }
    )
  } catch (err) {
    await m.react('❌').catch(() => {})
    return conn.reply(m.chat, `❌ فشل تحميل فيديو يوتيوب: ${err.message}`, m)
  }
}

handler.help = ['تحميل_يوتيوب']
handler.tags = ['download']
handler.command = ['تحميل_يوتيوب', 'ytmp4', 'فيديو_يوتيوب']
handler.cooldown = 6

export default handler