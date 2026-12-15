let handler = async (m, { conn, Core, settings }) => {
  const rules = Core.autoreply.listAutoReplies()
  if (!rules.length) return conn.reply(m.chat, 'لا توجد ردود تلقائية مسجلة.', m)

  const lines = [
    `💬 *الردود التلقائية (${rules.length})*`,
    `الحالة العامة: *${settings.autoReply !== false ? 'مفعلة ✅' : 'معطلة ❌'}*`,
    '',
    ...rules.map((r, i) => `${i + 1}. *${r.trigger}* (${r.matchType})${r.builtin ? ' [افتراضي]' : ''}\n   ↳ ${r.reply.slice(0, 60)}`)
  ]
  return conn.reply(m.chat, lines.join('\n'), m)
}

handler.help = ['الردود']
handler.tags = ['owner']
handler.command = ['الردود', 'autoreplies']
handler.owner = true

export default handler
