import { Sticker, StickerTypes } from 'wa-sticker-formatter'

let handler = async (m, { conn, text, usedPrefix, command }) => {
  const target = m.quoted && m.quoted.isMedia ? m.quoted : (m.isMedia ? m : null)
  if (!target) {
    return conn.reply(
      m.chat,
      `📌 قم بالرد على *صورة* أو *فيديو قصير* أو *GIF* بأمر *${usedPrefix}${command}* لتحويله إلى ملصق.`,
      m
    )
  }

  const mime = target.mimetype || ''
  if (!/image|video|webp/i.test(mime)) {
    return conn.reply(m.chat, '❌ يجب الرد على صورة أو فيديو قصير (حتى 10 ثواني).', m)
  }

  await m.react('⏳').catch(() => {})
  try {
    const buffer = await target.download()
    if (!buffer || !buffer.length) throw new Error('فشل تحميل الوسائط')

    const [packArg, authorArg] = String(text || '').split('|').map(s => s.trim())
    const pack = packArg || global.botname || 'Yamazaki bot'
    const author = authorArg || m.pushName || global.author || 'Yamazaki'

    const sticker = new Sticker(buffer, {
      pack,
      author,
      type: StickerTypes.FULL,
      categories: ['⚡', '✨'],
      quality: 70
    })

    const webpBuffer = await sticker.toBuffer()
    await conn.sendMessage(m.chat, { sticker: webpBuffer }, { quoted: m.fakeObj })
    await m.react('✅').catch(() => {})
  } catch (err) {
    await m.react('❌').catch(() => {})
    return conn.reply(m.chat, `❌ تعذر إنشاء الملصق: ${err.message}`, m)
  }
}

handler.help = ['ملصق', 'ستيكر']
handler.tags = ['stickers']
handler.command = ['ملصق', 'ستيكر', 'استيكر', 's', 'sticker']

export default handler
