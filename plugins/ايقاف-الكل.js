let handler = async (m, { conn, Core }) => {
  const stopped = Core.subbot.stopAllSubBots(false)
  return conn.reply(m.chat, `🛑 تم إيقاف *${stopped}* بوت فرعي (الجلسات محفوظة لإعادة التشغيل).`, m)
}

handler.help = ['ايقاف_الكل']
handler.tags = ['subbot', 'owner']
handler.command = ['ايقاف_الكل', 'stopallbots']
handler.owner = true

export default handler
