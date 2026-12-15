let handler = async (m, { conn, command, Core }) => {
  const games = Core.games
  const active = games.getGame(m.chat)
  if (!active) return conn.reply(m.chat, '⏱️ لا توجد لعبة نشطة حالياً في هذه المحادثة.', m)

  const picked = command.replace('جواب_لعبة_', '').trim()
  if (picked === String(active.data.answer)) {
    const reward = games.awardPlayer(m.sender, { exp: 350, money: 75, name: m.pushName })
    games.endGame(m.chat)
    return conn.reply(
      m.chat,
      `🎉 *إجابة صحيحة!* أحسنت يا ${m.pushName}\n🎁 الجائزة: *+350 XP* و *+75 ${global.currency || '¥enes'}*` +
      (reward?.leveledUp ? `\n🆙 *تهانينا! ارتقيت للمستوى ${reward.user.level}*` : ''),
      m
    )
  } else {
    active.attempts -= 1
    games.recordLoss(m.sender)
    if (active.attempts > 0) {
      return conn.reply(m.chat, `❌ إجابة خاطئة! المحاولات المتبقية: *${active.attempts}*`, m)
    }
    const correct = active.data.answer
    games.endGame(m.chat)
    return conn.reply(m.chat, `💥 انتهت المحاولات!\n✅ الإجابة الصحيحة كانت: *${correct}*`, m)
  }
}

handler.command = /^جواب_لعبة_.+$/i

export default handler
