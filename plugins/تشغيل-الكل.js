let handler = async (m, { conn, Core }) => {
  const sb = Core.subbot
  const saved = sb.getSavedSessions().filter(s => !s.online)
  if (!saved.length) return conn.reply(m.chat, '✅ جميع الجلسات المحفوظة متصلة بالفعل.', m)

  await conn.reply(m.chat, `🔄 جاري تشغيل *${saved.length}* بوت فرعي محفوظ...`, m)
  for (const s of saved) {
    await sb.restartSubBot(s.number).catch(() => {})
  }
  return conn.reply(m.chat, `✅ تم إرسال أوامر التشغيل لـ *${saved.length}* بوت فرعي.`, m)
}

handler.help = ['تشغيل_الكل']
handler.tags = ['subbot', 'owner']
handler.command = ['تشغيل_الكل', 'اعادة_الكل', 'restorebots']
handler.owner = true

export default handler
