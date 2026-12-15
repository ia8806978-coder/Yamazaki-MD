import QRCode from 'qrcode'

let handler = async (m, { conn, text, usedPrefix, command }) => {
  const content = text || m.quoted?.text
  if (!content) {
    return conn.reply(m.chat, `📌 اكتب النص أو الرابط لتحويله إلى باركود QR:\n*${usedPrefix}${command} https://whatsapp.com*`, m)
  }

  await m.react('⏳').catch(() => {})
  try {
    const buffer = await QRCode.toBuffer(content, {
      type: 'png',
      width: 512,
      margin: 2,
      color: { dark: '#000000', light: '#FFFFFF' }
    })

    await conn.sendMessage(
      m.chat,
      { image: buffer, caption: `📱 *تم إنشاء رمز QR بنجاح*\n📝 المحتوى: ${content.slice(0, 120)}` },
      { quoted: m.fakeObj }
    )
    await m.react('✅').catch(() => {})
  } catch (err) {
    return conn.reply(m.chat, `❌ فشل إنشاء QR: ${err.message}`, m)
  }
}

handler.help = ['qr', 'باركود']
handler.tags = ['tools']
handler.command = ['qr', 'qrcode', 'باركود']
handler.cooldown = 3

export default handler
