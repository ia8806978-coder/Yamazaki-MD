let handler = async (m, { conn, text, usedPrefix, command }) => {
  const match = String(text || '').match(/chat\.whatsapp\.com\/([0-9A-Za-z]{20,24})/i)
  if (!match) return conn.reply(m.chat, `📌 أرسل رابط المجموعة:\n*${usedPrefix}${command} https://chat.whatsapp.com/...*`, m)
  const res = await conn.groupAcceptInvite(match[1])
  return conn.reply(m.chat, `✅ تم الانضمام للمجموعة بنجاح (${res || 'OK'}).`, m)
}

handler.help = ['انضمام']
handler.tags = ['owner']
handler.command = ['انضمام', 'ادخل', 'join']
handler.owner = true

export default handler
