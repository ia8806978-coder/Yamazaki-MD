let handler = async (m, { conn, args }) => {
  const target = m.mentionedJid?.[0] || m.quoted?.sender || (args[0] ? `${args[0].replace(/\D/g, '')}@s.whatsapp.net` : null)
  if (!target || target.startsWith('@')) {
    return conn.reply(m.chat, '📌 منشن المشرف أو رد على رسالته لخفض رتبته.', m)
  }

  await conn.groupParticipantsUpdate(m.chat, [target], 'demote')
  return conn.reply(m.chat, `⬇️ تم خفض رتبة @${target.split('@')[0]} إلى *عضو*.`, m, { mentions: [target] })
}

handler.help = ['خفض_مشرف']
handler.tags = ['group']
handler.command = ['خفض_مشرف', 'تنزيل', 'demote']
handler.group = true
handler.admin = true
handler.botAdmin = true

export default handler
