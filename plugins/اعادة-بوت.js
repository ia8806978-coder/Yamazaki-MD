let handler = async (m, { conn, args, command, usedPrefix, isOwner, Core }) => {
  const sb = Core.subbot
  const numArg = sb.extractNumber(args[0] || '')
  const resolved = numArg ? { number: numArg } : await sb.resolveSenderNumber(m, conn)
  if (!resolved.number) {
    return conn.reply(m.chat, `📌 اكتب رقم البوت الفرعي:\n*${usedPrefix}${command} 96879361317*`, m)
  }

  if (numArg && !isOwner) {
    const senderRes = await sb.resolveSenderNumber(m, conn)
    if (senderRes.number !== numArg) {
      return conn.reply(m.chat, '🔒 يمكنك إعادة تشغيل بوتك الشخصي فقط.', m)
    }
  }

  await m.react('🔄').catch(() => {})
  const res = await sb.restartSubBot(resolved.number)
  if (!res.ok) return conn.reply(m.chat, `⚠️ ${res.reason}`, m)
  return conn.reply(m.chat, `🔄 تم إعادة تشغيل البوت الفرعي *${res.number}* بنجاح.`, m)
}

handler.help = ['اعادة_بوت']
handler.tags = ['subbot', 'owner']
handler.command = ['اعادة_بوت', 'ريستارت_بوت', 'restartbot']

export default handler
