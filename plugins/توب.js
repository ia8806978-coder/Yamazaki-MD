let handler = async (m, { conn, usedPrefix, Core }) => {
  const top = Core.games.getLeaderboard(10)
  if (!top.length) return conn.reply(m.chat, 'لا توجد بيانات لاعبين بعد.', m)

  try {
    const tableRows = [
      ['#', 'اللاعب', 'المستوى', 'XP', 'الانتصارات'],
      ...top.map((u, i) => [String(i + 1), u.name, `Lv.${u.level}`, String(u.exp), String(u.wins)])
    ]
    return await conn.sendRich(m.chat, (rich) => {
      rich
        .setTitle('🏆 لوحة المتصدرين')
        .addText(`أفضل *${top.length}* لاعبين في *${global.botname}*`)
        .addTable(tableRows)
        .addSuggest([`${usedPrefix}رياضيات`, `${usedPrefix}ترتيب`, `${usedPrefix}سؤال`])
    }, { quoted: m.fakeObj })
  } catch {
    const lines = [
      '🏆 *قائمة أفضل 10 لاعبين*',
      '',
      ...top.map((u, i) => `${i + 1}. *${u.name}* — ${u.exp} XP (Lv.${u.level})`)
    ]
    return conn.reply(m.chat, lines.join('\n'), m)
  }
}

handler.help = ['توب']
handler.tags = ['games']
handler.command = ['توب', 'leaderboard']

export default handler
