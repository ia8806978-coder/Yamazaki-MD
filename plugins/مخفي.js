let handler = async (m, { conn, text, participants }) => {
  const mentions = participants.map(p => p.id)
  const content = text || (m.quoted?.text ? m.quoted.text : '📢 تنبيه للجميع!')
  return conn.sendMessage(m.chat, { text: content, mentions }, { quoted: m.fakeObj })
}

handler.help = ['مخفي']
handler.tags = ['group']
handler.command = ['مخفي', 'hidetag']
handler.group = true
handler.admin = true

export default handler
