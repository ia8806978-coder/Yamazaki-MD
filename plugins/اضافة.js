let handler = async (m, { conn, text, args, usedPrefix, command }) => {
  const digits = String(text || args[0] || '').replace(/\D/g, '')
  if (digits.length < 7) {
    return conn.reply(m.chat, `📌 اكتب الرقم مع رمز الدولة:\n*${usedPrefix}${command} 96879361317*`, m)
  }

  const target = `${digits}@s.whatsapp.net`
  await conn.groupParticipantsUpdate(m.chat, [target], 'add')
  return conn.reply(m.chat, `➕ تم إرسال طلب إضافة @${digits} إلى المجموعة.`, m, { mentions: [target] })
}

handler.help = ['اضافة']
handler.tags = ['group']
handler.command = ['اضافة', 'إضافة', 'add']
handler.group = true
handler.admin = true
handler.botAdmin = true

export default handler
