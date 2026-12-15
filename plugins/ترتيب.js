const SCRAMBLE_WORDS = [
  'يامازاكي', 'برمجة', 'ذكاء', 'شمس', 'قمر', 'نجمة', 'بحر', 'صحراء', 'كمبيوتر', 'خوارزمية', 'تحدي', 'سرعة'
]

function scrambleWord(word) {
  const chars = [...word]
  for (let i = chars.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[chars[i], chars[j]] = [chars[j], chars[i]]
  }
  const mixed = chars.join(' ')
  return mixed.replace(/\s+/g, '') === word ? chars.reverse().join(' ') : mixed
}

let handler = async (m, { conn, usedPrefix, Core }) => {
  const games = Core.games
  if (games.hasGame(m.chat)) {
    return conn.reply(m.chat, `⚠️ توجد لعبة نشطة بالفعل! اكتب *${usedPrefix}انهاء_لعبة* لإلغائها.`, m)
  }

  const word = SCRAMBLE_WORDS[Math.floor(Math.random() * SCRAMBLE_WORDS.length)]
  const scrambled = scrambleWord(word)

  const choices = new Set([word])
  while (choices.size < 4) {
    choices.add(SCRAMBLE_WORDS[Math.floor(Math.random() * SCRAMBLE_WORDS.length)])
  }
  const shuffled = [...choices].sort(() => Math.random() - 0.5)

  games.startGame(m.chat, {
    type: 'scramble',
    data: { answer: word },
    attempts: 2,
    timeoutMs: 45000,
    onTimeout: async () => {
      await conn.reply(m.chat, `⌛ انتهى وقت لعبة الترتيب!\n✅ الكلمة الصحيحة: *${word}*`)
    }
  })

  return conn.sendButtons(m.chat, {
    title: '🔤 لعبة ترتيب الحروف',
    body: `رتب الحروف التالية لتكوين الكلمة الصحيحة:\n\n*[ ${scrambled} ]*`,
    footer: 'الوقت: 45 ثانية | الجائزة: 350 XP',
    quoted: m.fakeObj,
    buttons: shuffled.map(w => ({
      type: 'reply',
      text: `✨ ${w}`,
      id: `${usedPrefix}جواب_لعبة_${w}`
    }))
  })
}

handler.help = ['ترتيب']
handler.tags = ['games']
handler.command = ['ترتيب', 'scramble']

export default handler
