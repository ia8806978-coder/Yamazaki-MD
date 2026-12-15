let handler = async (m, { conn, args, command, usedPrefix, Core }) => {
  const target = m.quoted?.sender || m.mentionedJid?.[0] || args[0]
  if (!target) return conn.reply(m.chat, `📌 منشن المستخدم أو اكتب رقمه:\n*${usedPrefix}${command} 96879361317*`, m)

  if (['حذف_مميز', 'delprem'].includes(command)) {
    const res = Core.owner.removePrem(target)
    if (!res.ok) return conn.reply(m.chat, `⚠️ ${res.reason}`, m)
    return conn.reply(m.chat, `🗑️ تم إزالة *${res.number}* من المميزين.`, m)
  }

  const res = Core.owner.addPrem(target)
  if (!res.ok) return conn.reply(m.chat, `⚠️ ${res.reason}`, m)
  return conn.reply(m.chat, `💎 تم ترقية *${res.number}* إلى عضو مميز (Premium).`, m)
}

handler.help = ['اضف_مميز', 'حذف_مميز']
handler.tags = ['owner']
handler.command = ['اضف_مميز', 'addprem', 'حذف_مميز', 'delprem']
handler.owner = true

export default handler
