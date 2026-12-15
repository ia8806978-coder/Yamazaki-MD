let handler = async (m, { conn, groupMetadata }) => {
  const newCode = await conn.groupRevokeInvite(m.chat)
  const newUrl = `https://chat.whatsapp.com/${newCode}`

  return conn.sendButtons(m.chat, {
    title: '🔄 تم تغيير رابط المجموعة',
    body: `الرابط الجديد:\n${newUrl}`,
    footer: groupMetadata?.subject || global.botname,
    quoted: m.fakeObj,
    buttons: [
      { type: 'copy', text: '📋 نسخ الرابط الجديد', copy: newUrl },
      { type: 'url', text: '🔗 فتح الرابط', url: newUrl }
    ]
  })
}

handler.help = ['تغيير_الرابط']
handler.tags = ['group']
handler.command = ['تغيير_الرابط', 'تغير_الرابط', 'تغير_لينك', 'تغيير_لينك', 'revoke']
handler.group = true
handler.admin = true
handler.botAdmin = true

export default handler
