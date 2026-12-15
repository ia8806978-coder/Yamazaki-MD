let handler = async (m, { conn, command }) => {
  const isClose = ['قفل_الجروب', 'قفل', 'close'].includes(command)
  await conn.groupSettingUpdate(m.chat, isClose ? 'announcement' : 'not_announcement')
  return conn.reply(
    m.chat,
    isClose
      ? '🔒 تم *إغلاق المجموعة* — المشرفون فقط يمكنهم الإرسال الآن.'
      : '🔓 تم *فتح المجموعة* — يمكن لجميع الأعضاء الإرسال الآن.',
    m
  )
}

handler.help = ['قفل_الجروب', 'فتح_الجروب']
handler.tags = ['group']
handler.command = ['قفل_الجروب', 'قفل', 'close', 'فتح_الجروب', 'فتح', 'open']
handler.group = true
handler.admin = true
handler.botAdmin = true

export default handler
