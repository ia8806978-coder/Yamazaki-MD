let handler = async (m, { conn, text, usedPrefix, command, Core }) => {
  const [trigger, ...replyParts] = String(text || '').split('|')
  const replyText = replyParts.join('|').trim()
  if (!trigger?.trim() || !replyText) {
    return conn.reply(m.chat, `📌 الصيغة الصحيحة:\n*${usedPrefix}${command} الكلمة | الرد المطلوب*`, m)
  }

  const res = Core.autoreply.addAutoReply({
    trigger: trigger.trim(),
    reply: replyText,
    matchType: 'contains',
    createdBy: m.sender
  })
  if (!res.ok) return conn.reply(m.chat, `⚠️ ${res.reason}`, m)
  return conn.reply(m.chat, `✅ ${res.updated ? 'تم تحديث' : 'تم إضافة'} الرد التلقائي لكلمة: *${res.rule.trigger}*`, m)
}

handler.help = ['اضف_رد']
handler.tags = ['owner']
handler.command = ['اضف_رد', 'addreply']
handler.owner = true

export default handler
