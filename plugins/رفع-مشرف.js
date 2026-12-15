let handler = async (m, { conn, args }) => {
  const target = m.mentionedJid?.[0] || m.quoted?.sender || (args[0] ? `${args[0].replace(/\D/g, '')}@s.whatsapp.net` : null)
  if (!target || target.startsWith('@')) {
    return conn.reply(m.chat, '📌 منشن العضو أو رد على رسالته لترقيته إلى مشرف.', m)
  }

  await conn.groupParticipantsUpdate(m.chat, [target], 'promote')
  return conn.reply(m.chat, `✅ تم ترقية @${target.split('@')[0]} إلى *مشرف*.`, m, { mentions: [target] })
}

handler.help = ['رفع_مشرف']
handler.tags = ['group']
handler.command = ['رفع_مشرف', 'ترقية', 'promote']
handler.group = true
handler.admin = true
handler.botAdmin = true

export default handler
