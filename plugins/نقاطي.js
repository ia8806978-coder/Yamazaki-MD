let handler = async (m, { conn, user }) => {
  return conn.reply(m.chat, [
    `👤 *ملف اللاعب: ${m.pushName}*`,
    `• المستوى: *${user.level}*`,
    `• الخبرة: *${user.exp} XP*`,
    `• الرصيد: *${user.money} ${global.currency || '¥enes'}*`,
    `• الانتصارات: *${user.gameWins}* | الخسائر: *${user.gameLosses}*`
  ].join('\n'), m)
}

handler.help = ['نقاطي']
handler.tags = ['games']
handler.command = ['نقاطي', 'profile']

export default handler
