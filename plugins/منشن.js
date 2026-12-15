let handler = async (m, { conn, text, participants }) => {
  const mentions = participants.map(p => p.id)
  const msgText = [
    `📢 *منشن جماعي*${text ? `\n💬 ${text}` : ''}`,
    '',
    ...participants.map((p, i) => `${i + 1}. @${p.id.split('@')[0]}`)
  ].join('\n')

  return conn.sendMessage(m.chat, { text: msgText, mentions }, { quoted: m.fakeObj })
}

handler.help = ['منشن']
handler.tags = ['group']
handler.command = ['منشن', 'تاج', 'tagall']
handler.group = true
handler.admin = true

export default handler
