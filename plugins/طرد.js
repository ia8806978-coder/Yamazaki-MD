let handler = async (m, { conn, args, Core }) => {
  const target = m.mentionedJid?.[0] || m.quoted?.sender || (args[0] ? `${args[0].replace(/\D/g, '')}@s.whatsapp.net` : null)
  if (!target || target.startsWith('@')) {
    return conn.reply(m.chat, '📌 منشن العضو أو رد على رسالته لطرده من المجموعة.', m)
  }

  if (Core.owner.isOwner(target, conn)) {
    return conn.reply(m.chat, '🛡️ لا يمكن طرد مطور البوت.', m)
  }

  await conn.groupParticipantsUpdate(m.chat, [target], 'remove')
  return conn.reply(m.chat, `🚪 تم طرد @${target.split('@')[0]} من المجموعة.`, m, { mentions: [target] })
}

handler.help = ['طرد']
handler.tags = ['group']
handler.command = ['طرد', 'kick']
handler.group = true
handler.admin = true
handler.botAdmin = true

export default handler
