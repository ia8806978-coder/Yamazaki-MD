let handler = async (m, { conn, groupMetadata }) => {
  const code = await conn.groupInviteCode(m.chat)
  const url = `https://chat.whatsapp.com/${code}`

  return conn.sendButtons(m.chat, {
    title: `🔗 رابط ${groupMetadata?.subject || 'المجموعة'}`,
    body: url,
    footer: global.botname,
    quoted: m.fakeObj,
    buttons: [
      { type: 'copy', text: '📋 نسخ الرابط', copy: url },
      { type: 'url', text: '🌐 فتح الرابط', url }
    ]
  })
}

handler.help = ['الرابط']
handler.tags = ['group']
handler.command = ['الرابط', 'لينك', 'link']
handler.group = true
handler.admin = true
handler.botAdmin = true

export default handler
