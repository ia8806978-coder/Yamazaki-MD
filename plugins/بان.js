let handler = async (m, { conn, args, command, Core }) => {
  const target = m.quoted?.sender || m.mentionedJid?.[0] || args[0]
  if (!target) return conn.reply(m.chat, '📌 منشن المستخدم أو رد على رسالته.', m)

  if (['فك_بان', 'فك_حظر', 'unban'].includes(command)) {
    const res = Core.owner.banUser(target, false)
    if (!res.ok) return conn.reply(m.chat, `⚠️ ${res.reason}`, m)
    return conn.reply(m.chat, `✅ تم فك الحظر عن @${res.jid.split('@')[0]}.`, m, { mentions: [res.jid] })
  }

  if (Core.owner.isOwner(target, conn)) return conn.reply(m.chat, '🛡️ لا يمكن حظر مطور.', m)
  const res = Core.owner.banUser(target, true)
  if (!res.ok) return conn.reply(m.chat, `⚠️ ${res.reason}`, m)
  return conn.reply(m.chat, `🚫 تم حظر @${res.jid.split('@')[0]} من استخدام البوت.`, m, { mentions: [res.jid] })
}

handler.help = ['بان', 'فك_بان']
handler.tags = ['owner']
handler.command = ['بان', 'حظر_مستخدم', 'ban', 'فك_بان', 'فك_حظر', 'unban']
handler.owner = true

export default handler
