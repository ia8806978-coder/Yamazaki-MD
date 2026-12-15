let handler = async (m, { conn, text, usedPrefix, command, Core }) => {
  if (!text?.trim()) {
    return conn.reply(m.chat, `📌 اكتب الكلمة المفتاحية للرد المراد حذفه:\n*${usedPrefix}${command} الكلمة*`, m)
  }

  const res = Core.autoreply.removeAutoReply(text.trim())
  if (!res.ok) return conn.reply(m.chat, `⚠️ ${res.reason}`, m)
  return conn.reply(m.chat, `🗑️ تم حذف الرد التلقائي: *${res.removed.trigger}*`, m)
}

handler.help = ['حذف_رد']
handler.tags = ['owner']
handler.command = ['حذف_رد', 'delreply']
handler.owner = true

export default handler
