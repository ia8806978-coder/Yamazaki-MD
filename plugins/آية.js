import axios from 'axios'

let handler = async (m, { conn, text, usedPrefix, command }) => {
  await m.react('📖').catch(() => {})
  try {
    let ref = text?.trim()
    if (!ref || !/^\d+:\d+$/.test(ref)) {
      const randomAyah = Math.floor(Math.random() * 6236) + 1
      ref = String(randomAyah)
    }

    const [ayahRes, tafsirRes] = await Promise.all([
      axios.get(`https://api.alquran.cloud/v1/ayah/${ref}/quran-uthmani`, { timeout: 10000 }),
      axios.get(`https://api.alquran.cloud/v1/ayah/${ref}/ar.muyassar`, { timeout: 10000 }).catch(() => null)
    ])

    const ayah = ayahRes.data?.data
    if (!ayah?.text) throw new Error('لم يتم العثور على الآية المطلوبة')

    const tafsir = tafsirRes?.data?.data?.text || ''
    const surahName = ayah.surah?.name || ''
    const numInSurah = ayah.numberInSurah || ''

    const out = [
      `📖 *${surahName} — آية ${numInSurah}*`,
      `────────────────────`,
      `﴿ ${ayah.text} ﴾`,
      tafsir ? `\n📝 *التفسير الميسر:*\n${tafsir}` : '',
      `\n💡 لطلب آية محددة: *${usedPrefix}${command} 2:255*`
    ]
      .filter(Boolean)
      .join('\n')

    return conn.reply(m.chat, out, m)
  } catch (err) {
    await m.react('❌').catch(() => {})
    return conn.reply(m.chat, `❌ تعذر جلب الآية: ${err.message}`, m)
  }
}

handler.help = ['آية [سورة:آية]']
handler.tags = ['religion']
handler.command = ['آية', 'اية', 'تفسير', 'ayah']
handler.cooldown = 4

export default handler
