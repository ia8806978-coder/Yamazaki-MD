let handler = async (m, { conn, text, usedPrefix, command }) => {
  if (!text) {
    return conn.reply(m.chat, `📌 اكتب البايو (الحالة) الجديد:\n*${usedPrefix}${command} Yamazaki MD ⚡*`, m)
  }
  await conn.updateProfileStatus(text.trim())
  return conn.reply(m.chat, `✅ تم تحديث البايو إلى:\n*${text.trim()}*`, m)
}

handler.help = ['تغيير_بايو']
handler.tags = ['owner']
handler.command = ['تغيير_بايو', 'setbio']
handler.owner = true

export default handler
