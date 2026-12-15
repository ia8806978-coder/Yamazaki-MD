let handler = async (m, { conn, command, settings, Core }) => {
  const isPrivate = command === 'خاص' || command === 'self'
  settings.selfMode = isPrivate
  Core.db.write?.()
  return conn.reply(
    m.chat,
    isPrivate
      ? '🔒 تم تحويل البوت إلى *الوضع الخاص (Self)* — يستجيب للمطور فقط.'
      : '🌐 تم تحويل البوت إلى *الوضع العام (Public)* — يستجيب للجميع.',
    m
  )
}

handler.help = ['عام', 'خاص']
handler.tags = ['owner']
handler.command = ['عام', 'خاص', 'public', 'self']
handler.owner = true

export default handler
