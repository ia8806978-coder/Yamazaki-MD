import subbotCore from '../core/subbot.js'

let handler = async (m, { conn, args, usedPrefix, command, isOwner }) => {
  const numArg = subbotCore.extractNumber(args[0] || '')
  const resolved = numArg ? { number: numArg } : await subbotCore.resolveSenderNumber(m, conn)
  if (!resolved.number) {
    return conn.reply(m.chat, `📌 اكتب رقم البوت الفرعي المراد إيقافه:\n*${usedPrefix}${command} 96879361317*`, m)
  }

  if (numArg && !isOwner) {
    const senderRes = await subbotCore.resolveSenderNumber(m, conn)
    if (senderRes.number !== numArg) {
      return conn.reply(m.chat, '🔒 يمكنك إيقاف بوتك الشخصي فقط.', m)
    }
  }

  subbotCore.stopSubBot(resolved.number, true)
  return conn.reply(m.chat, `🛑 تم إيقاف وحذف جلسة البوت الفرعي للرقم *${resolved.number}*.`, m)
}

handler.help = ['حذف_بوت']
handler.tags = ['subbot']
handler.command = ['حذف_بوت', 'stopbot', 'delbot']

export default handler
