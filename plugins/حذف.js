let handler = async (m, { conn }) => {
  if (!m.quoted) {
    return conn.reply(m.chat, '📌 قم بالرد على الرسالة التي تريد حذفها.', m)
  }

  await m.quoted.delete()
}

handler.help = ['حذف']
handler.tags = ['group']
handler.command = ['حذف', 'امسح', 'del', 'delete']
handler.group = true
handler.admin = true
handler.botAdmin = true

export default handler
