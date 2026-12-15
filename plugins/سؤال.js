const TRIVIA_BANK = [
  { q: 'ما هي أسرع لغة برمجة في التنفيذ المباشر؟', options: ['C++', 'Python', 'HTML', 'CSS'], a: 'C++' },
  { q: 'ما هو الكوكب الأقرب إلى الشمس؟', options: ['عطارد', 'الزهرة', 'المريخ', 'الأرض'], a: 'عطارد' },
  { q: 'كم عدد بتات البايت الواحد (1 Byte)؟', options: ['8 بت', '16 بت', '4 بت', '32 بت'], a: '8 بت' },
  { q: 'ما هي عاصمة اليابان؟', options: ['طوكيو', 'أوساكا', 'كيوتو', 'ناغويا'], a: 'طوكيو' },
  { q: 'أي بروتوكول يُستخدم لتشفير مواقع الويب؟', options: ['HTTPS', 'FTP', 'SMTP', 'HTTP'], a: 'HTTPS' }
]

let handler = async (m, { conn, usedPrefix, Core }) => {
  const games = Core.games
  if (games.hasGame(m.chat)) {
    return conn.reply(m.chat, `⚠️ توجد لعبة نشطة بالفعل! اكتب *${usedPrefix}انهاء_لعبة* لإلغائها.`, m)
  }

  const item = TRIVIA_BANK[Math.floor(Math.random() * TRIVIA_BANK.length)]
  const shuffled = [...item.options].sort(() => Math.random() - 0.5)

  games.startGame(m.chat, {
    type: 'trivia',
    data: { answer: item.a },
    attempts: 2,
    timeoutMs: 45000,
    onTimeout: async () => {
      await conn.reply(m.chat, `⌛ انتهى وقت السؤال!\n✅ الإجابة الصحيحة: *${item.a}*`)
    }
  })

  return conn.sendButtons(m.chat, {
    title: '🧠 سؤال وجواب',
    body: item.q,
    footer: 'الوقت: 45 ثانية | الجائزة: 350 XP',
    quoted: m.fakeObj,
    buttons: shuffled.map(opt => ({
      type: 'reply',
      text: opt,
      id: `${usedPrefix}جواب_لعبة_${opt}`
    }))
  })
}

handler.help = ['سؤال']
handler.tags = ['games']
handler.command = ['سؤال', 'trivia']

export default handler
