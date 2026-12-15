let handler = async (m, { conn, text, usedPrefix, command }) => {
  if (!text) {
    return conn.reply(m.chat, `📌 اكتب الاسم الجديد للبوت:\n*${usedPrefix}${command} Yamazaki Bot*`, m)
  }
  await conn.updateProfileName(text.trim())
  return conn.reply(m.chat, `✅ تم تغيير اسم البوت إلى: *${text.trim()}*`, m)
}

handler.help = ['تغيير_اسم_البوت']
handler.tags = ['owner']
handler.command = ['تغيير_اسم_البوت', 'setbotname']
handler.owner = true

export default handler
