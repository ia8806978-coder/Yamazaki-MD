let handler = async (m, { conn, args, usedPrefix, command, Core }) => {
  const target = m.quoted?.sender || m.mentionedJid?.[0] || args[0]
  if (!target) return conn.reply(m.chat, `📌 اكتب الرقم أو رد على الشخص:\n*${usedPrefix}${command} 96879361317*`, m)
  const res = Core.owner.addOwner(target)
  if (!res.ok) return conn.reply(m.chat, `⚠️ ${res.reason}`, m)
  return conn.reply(m.chat, `✅ تم إضافة *${res.number}* إلى قائمة الأونرز بنجاح.`, m)
}

handler.help = ['اضف_اونر']
handler.tags = ['owner']
handler.command = ['اضف_اونر', 'addowner']
handler.owner = true

export default handler
