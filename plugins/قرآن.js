import axios from 'axios'

function normalizeArabic(str = '') {
  return String(str)
    .replace(/^سورة\s+/i, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[\u064B-\u065F]/g, '')
    .trim()
}

let handler = async (m, { conn, text, usedPrefix, command }) => {
  const query = normalizeArabic(text)
  if (!query) {
    return conn.reply(
      m.chat,
      `📖 *الاستماع للقرآن الكريم*\n\nاكتب اسم السورة بعد الأمر، مثال:\n*${usedPrefix}${command} الملك*\n*${usedPrefix}${command} البقرة*`,
      m
    )
  }

  await m.react('⏳').catch(() => {})
  try {
    const { data } = await axios.get('https://www.mp3quran.net/api/v3/suwar?language=ar', { timeout: 12000 })
    const suwar = Array.isArray(data?.suwar) ? data.suwar : []
    const match =
      suwar.find((s) => normalizeArabic(s.name) === query) ||
      suwar.find((s) => normalizeArabic(s.name).includes(query))

    if (!match) {
      await m.react('❌').catch(() => {})
      return conn.reply(m.chat, `❗ لم يتم العثور على سورة باسم "${text.trim()}".`, m)
    }

    const paddedId = String(match.id).padStart(3, '0')
    const audioUrl = `https://server12.mp3quran.net/maher/${paddedId}.mp3`

    await conn.sendMessage(
      m.chat,
      {
        audio: { url: audioUrl },
        mimetype: 'audio/mpeg',
        fileName: `سورة_${match.name}.mp3`,
        ptt: false
      },
      { quoted: m.fakeObj || m }
    )
    await m.react('✅').catch(() => {})
  } catch (err) {
    await m.react('❌').catch(() => {})
    return conn.reply(m.chat, `❌ تعذر جلب التلاوة حالياً: ${err.message}`, m)
  }
}

handler.help = ['قرآن <اسم السورة>']
handler.tags = ['religion']
handler.command = ['قرآن', 'قران', 'استماع', 'quran']
handler.cooldown = 5

export default handler
