let handler = async (m, { conn, args, usedPrefix, command, Core }) => {
  const target = m.quoted?.sender || m.mentionedJid?.[0] || args[0]
  if (!target) return conn.reply(m.chat, `📌 اكتب الرقم المراد حذفه:\n*${usedPrefix}${command} 96879361317*`, m)
  const res = Core.owner.removeOwner(target)
  if (!res.ok) return conn.reply(m.chat, `⚠️ ${res.reason}`, m)
  return conn.reply(m.chat, `🗑️ تم حذف *${res.number}* من قائمة الأونرز.`, m)
}

handler.help = ['حذف_اونر']
handler.tags = ['owner']
handler.command = ['حذف_اونر', 'delowner']
handler.owner = true

export default handler
