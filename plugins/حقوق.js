import { Sticker, StickerTypes } from 'wa-sticker-formatter'

let handler = async (m, { conn, text, usedPrefix, command }) => {
  if (!m.quoted || m.quoted.mtype !== 'stickerMessage') {
    return conn.reply(
      m.chat,
      `📌 رد على *ملصق* واكتب:\n*${usedPrefix}${command} اسم الحزمة | اسم المؤلف*\nأو اكتب *${usedPrefix}${command}* فقط لوضع حقوقك تلقائياً.`,
      m
    )
  }

  await m.react('⏳').catch(() => {})
  try {
    const buffer = await m.quoted.download()
    if (!buffer || !buffer.length) throw new Error('فشل تحميل الملصق')

    const parts = String(text || '').split('|').map(s => s.trim())
    const pack = parts[0] || m.pushName || global.botname || 'Yamazaki bot'
    const author = parts[1] || global.botname || 'Yamazaki'

    const sticker = new Sticker(buffer, {
      pack,
      author,
      type: StickerTypes.DEFAULT,
      quality: 80
    })

    const outBuffer = await sticker.toBuffer()
    await conn.sendMessage(m.chat, { sticker: outBuffer }, { quoted: m.fakeObj })
    await m.react('✅').catch(() => {})
  } catch (err) {
    await m.react('❌').catch(() => {})
    return conn.reply(m.chat, `❌ تعذر تعديل حقوق الملصق: ${err.message}`, m)
  }
}

handler.help = ['حقوق', 'سرقة']
handler.tags = ['stickers']
handler.command = ['حقوق', 'سرقة', 'wm', 'take']

export default handler
