let handler = async (m, { conn, Core }) => {
  const cleaned = Core.subbot.cleanDeadSessions()
  return conn.reply(m.chat, `🧹 تم تنظيف *${cleaned}* جلسة ميتة/غير مكتملة من مجلد التنصيب.`, m)
}

handler.help = ['تنظيف_التنصيب']
handler.tags = ['subbot', 'owner']
handler.command = ['تنظيف_التنصيب', 'تنظيف_البوتات', 'cleansubbots']
handler.owner = true

export default handler
