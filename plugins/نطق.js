import { apiGet, pickBestMedia, downloadBuffer } from '../core/apiClient.js'

const API_URL = 'https://api.nezuko-wa.web.id/api/tools/txt-to-voice'

let handler = async (m, { conn, text, usedPrefix, command }) => {
  const input = text?.trim() || m.quoted?.text?.trim()
  if (!input) {
    return conn.reply(m.chat, `📌 اكتب النص لتحويله إلى صوت:\n*${usedPrefix}${command} أهلاً بكم في بوت يامازاكي*`, m)
  }

  await m.react('⏳').catch(() => {})
  try {
    let buf = null
    try {
      const data = await apiGet(API_URL, { text: input, country: 'ar', gender: 'female' }, 20000)
      const audioUrl = pickBestMedia(data, 'audio')
      if (audioUrl) buf = await downloadBuffer(audioUrl)
    } catch {}

    if (!buf) {
      const isEn = /^[a-zA-Z0-9\s.,!?'"-]+$/.test(input)
      const tl = isEn ? 'en' : 'ar'
      const ttsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(input.slice(0, 200))}&tl=${tl}&client=tw-ob`
      buf = await downloadBuffer(ttsUrl, 20000)
    }

    await m.react('✅').catch(() => {})
    return conn.sendMessage(
      m.chat,
      { audio: buf, mimetype: 'audio/mpeg', ptt: true },
      { quoted: m.fakeObj || m }
    )
  } catch (err) {
    await m.react('❌').catch(() => {})
    return conn.reply(m.chat, `❌ تعذر تحويل النص إلى صوت: ${err.message}`, m)
  }
}

handler.help = ['نطق']
handler.tags = ['tools']
handler.command = ['نطق', 'tts', 'صوت_نص']
handler.cooldown = 5

export default handler