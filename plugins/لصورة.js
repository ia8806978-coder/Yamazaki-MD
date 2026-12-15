import sharp from 'sharp'

let handler = async (m, { conn, usedPrefix, command }) => {
  if (!m.quoted || m.quoted.mtype !== 'stickerMessage') {
    return conn.reply(m.chat, `📌 رد على *ملصق* بأمر *${usedPrefix}${command}* لتحويله إلى صورة.`, m)
  }

  await m.react('⏳').catch(() => {})
  try {
    const buffer = await m.quoted.download()
    if (!buffer || !buffer.length) throw new Error('فشل تحميل الملصق')

    const pngBuffer = await sharp(buffer).png().toBuffer()
    await conn.sendMessage(
      m.chat,
      { image: pngBuffer, caption: '🖼️ تم تحويل الملصق إلى صورة.' },
      { quoted: m.fakeObj }
    )
    await m.react('✅').catch(() => {})
  } catch (err) {
    await m.react('❌').catch(() => {})
    return conn.reply(m.chat, `❌ تعذر التحويل: ${err.message}`, m)
  }
}

handler.help = ['لصورة']
handler.tags = ['stickers']
handler.command = ['لصورة', 'لصوره', 'toimg']

export default handler
