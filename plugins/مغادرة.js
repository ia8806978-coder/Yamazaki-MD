let handler = async (m, { conn }) => {
  await conn.reply(m.chat, `👋 وداعاً! سيغادر *${global.botname}* هذه المجموعة الآن.`, m)
  await conn.groupLeave(m.chat)
}

handler.help = ['مغادرة']
handler.tags = ['owner']
handler.command = ['مغادرة', 'اطلع', 'leave', 'out']
handler.owner = true
handler.group = true

export default handler
