let handler = async (m, { conn, text, command, usedPrefix }) => {
  if (['تغيير_الاسم', 'تغير_الاسم', 'setname'].includes(command)) {
    if (!text) return conn.reply(m.chat, `📌 اكتب الاسم الجديد:\n*${usedPrefix}${command} اسم المجموعة*`, m)
    await conn.groupUpdateSubject(m.chat, text.slice(0, 100))
    return conn.reply(m.chat, `✏️ تم تغيير اسم المجموعة إلى: *${text.slice(0, 100)}*`, m)
  }

  if (!text) return conn.reply(m.chat, `📌 اكتب الوصف الجديد:\n*${usedPrefix}${command} الوصف الجديد*`, m)
  await conn.groupUpdateDescription(m.chat, text)
  return conn.reply(m.chat, '📝 تم تحديث وصف المجموعة بنجاح.', m)
}

handler.help = ['تغيير_الاسم', 'تغيير_الوصف']
handler.tags = ['group']
handler.command = ['تغيير_الاسم', 'تغير_الاسم', 'setname', 'تغيير_الوصف', 'تغير_الوصف', 'setdesc']
handler.group = true
handler.admin = true
handler.botAdmin = true

export default handler
