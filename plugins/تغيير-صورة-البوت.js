let handler = async (m, { conn }) => {
  const q = m.quoted || m
  const mime = (q.msg || q).mimetype || q.mtype || ''
  if (!/image/.test(mime)) {
    return conn.reply(m.chat, '📌 قم بالرد على *صورة* لتعيينها صورةً شخصية للبوت.', m)
  }
  const media = await q.download()
  await conn.updateProfilePicture(conn.user.jid, media)
  return conn.reply(m.chat, '✅ تم تحديث صورة البوت الشخصية بنجاح.', m)
}

handler.help = ['تغيير_صورة_البوت']
handler.tags = ['owner']
handler.command = ['تغيير_صورة_البوت', 'setbotpp']
handler.owner = true

export default handler
