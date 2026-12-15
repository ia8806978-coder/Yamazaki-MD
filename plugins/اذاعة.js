const sleep = (ms) => new Promise(r => setTimeout(r, ms))

let handler = async (m, { conn, text, usedPrefix, command }) => {
  const msgText = text || m.quoted?.text
  if (!msgText) return conn.reply(m.chat, `📌 اكتب نص الإذاعة أو رد على رسالة:\n*${usedPrefix}${command} مرحباً بالجميع*`, m)
  const allGroups = Object.keys(await conn.groupFetchAllParticipating().catch(() => ({})))
  if (!allGroups.length) return conn.reply(m.chat, '⚠️ البوت غير منضم لأي مجموعة حالياً.', m)

  await conn.reply(m.chat, `📢 جاري إرسال الإذاعة إلى *${allGroups.length}* مجموعة...`, m)
  let sent = 0
  for (const gid of allGroups) {
    try {
      await conn.sendMessage(gid, { text: `📢 *إذاعة من مطور ${global.botname}:*\n\n${msgText}` })
      sent++
    } catch {}
    await sleep(1200)
  }
  return conn.reply(m.chat, `✅ تم إرسال الإذاعة بنجاح إلى *${sent}/${allGroups.length}* مجموعة.`, m)
}

handler.help = ['اذاعة']
handler.tags = ['owner']
handler.command = ['اذاعة', 'إذاعة', 'broadcast', 'bc']
handler.owner = true

export default handler
