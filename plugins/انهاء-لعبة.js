let handler = async (m, { conn, Core }) => {
  const ended = Core.games.endGame(m.chat)
  return conn.reply(m.chat, ended ? '🛑 تم إنهاء اللعبة الحالية في هذه المحادثة.' : 'لا توجد لعبة نشطة حالياً.', m)
}

handler.help = ['انهاء_لعبة']
handler.tags = ['games']
handler.command = ['انهاء_لعبة', 'stopgame']

export default handler
