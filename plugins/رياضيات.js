let handler = async (m, { conn, usedPrefix, Core }) => {
  const games = Core.games
  if (games.hasGame(m.chat)) {
    return conn.reply(m.chat, `⚠️ توجد لعبة نشطة بالفعل! اكتب *${usedPrefix}انهاء_لعبة* لإلغائها.`, m)
  }

  const a = Math.floor(Math.random() * 45) + 10
  const b = Math.floor(Math.random() * 45) + 5
  const ops = ['+', '-', '*']
  const op = ops[Math.floor(Math.random() * ops.length)]
  const ans = op === '+' ? a + b : (op === '-' ? a - b : a * b)

  const options = new Set([ans])
  while (options.size < 4) {
    const offset = (Math.floor(Math.random() * 15) + 1) * (Math.random() > 0.5 ? 1 : -1)
    options.add(ans + offset)
  }
  const shuffled = [...options].sort(() => Math.random() - 0.5)

  games.startGame(m.chat, {
    type: 'math',
    data: { answer: ans },
    attempts: 2,
    timeoutMs: 45000,
    onTimeout: async () => {
      await conn.reply(m.chat, `⌛ انتهى وقت تحدي الرياضيات!\n✅ الإجابة الصحيحة: *${ans}*`)
    }
  })

  return conn.sendButtons(m.chat, {
    title: '🧮 تحدي الرياضيات السريع',
    body: `ما ناتج العملية التالية خلال *45 ثانية*؟\n\n*${a} ${op} ${b} = ؟*`,
    footer: 'الجائزة: 350 XP',
    quoted: m.fakeObj,
    buttons: shuffled.map(val => ({
      type: 'reply',
      text: `🔢 ${val}`,
      id: `${usedPrefix}جواب_لعبة_${val}`
    }))
  })
}

handler.help = ['رياضيات']
handler.tags = ['games']
handler.command = ['رياضيات', 'math']

export default handler
