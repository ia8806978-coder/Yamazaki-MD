let handler = async (m, { conn, participants, groupMetadata, chat }) => {
  const admins = participants.filter(p => p.admin === 'admin' || p.admin === 'superadmin')
  const info = [
    `👥 *معلومات المجموعة*`,
    `• الاسم: *${groupMetadata?.subject || 'غير معروف'}*`,
    `• الأعضاء: *${participants.length}* | المشرفون: *${admins.length}*`,
    `• مضاد الروابط: *${chat.antiLink ? '✅' : '❌'}* | مضاد البوتات: *${chat.antiBot ? '✅' : '❌'}*`,
    `• الترحيب: *${chat.welcome !== false ? '✅' : '❌'}* | الردود: *${chat.autoReply !== false ? '✅' : '❌'}*`,
    ``,
    `📝 *الوصف:*\n${groupMetadata?.desc || 'لا يوجد وصف'}`
  ].join('\n')

  return conn.reply(m.chat, info, m)
}

handler.help = ['معلومات_الجروب']
handler.tags = ['group']
handler.command = ['معلومات_الجروب', 'الجروب', 'groupinfo']
handler.group = true

export default handler
