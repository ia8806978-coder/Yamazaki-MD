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
    return conn.reply(m.chat, `📌 أرسل رابط يوتيوب لتحميل الصوت (MP3):\n*${usedPrefix}${command} https://youtu.be/...*`, m)
  }

  await m.react('⏳').catch(() => {})
  try {
    let buf = null
    try {
      const stream = ytdl(url, { filter: 'audioonly', quality: 'highestaudio' })
      buf = await streamToBuffer(stream)
    } catch {}

    if (!buf) {
      const data = await apiGet(FALLBACK_URL, { url, type: 'mp3' }, 25000)
      const audioUrl = pickBestMedia(data, 'audio')
      if (audioUrl) buf = await downloadBuffer(audioUrl)
    }

    if (!buf) throw new Error('لم يتم العثور على رابط الصوت')

    await m.react('✅').catch(() => {})
    return conn.sendMessage(
      m.chat,
      { audio: buf, mimetype: 'audio/mpeg', ptt: false },
      { quoted: m.fakeObj || m }
    )
  } catch (err) {
    await m.react('❌').catch(() => {})
    return conn.reply(m.chat, `❌ فشل تحميل صوت يوتيوب: ${err.message}`, m)
  }
}

handler.help = ['صوت']
handler.tags = ['download']
handler.command = ['صوت', 'ytmp3', 'اغنية']
handler.cooldown = 6

export default handler