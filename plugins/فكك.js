const WORDS = [
  'يامازاكي',
  'مغامرة',
  'مستقبل',
  'تكنولوجيا',
  'برمجة',
  'استراتيجية',
  'امبراطور',
  'شجاعة',
  'عبقرية',
  'انتصار',
  'مجرة',
  'أسطورة',
  'كمبيوتر',
  'خوارزمية',
  'اقتصاد',
  'تحدي',
  'ذكاء',
  'فروسية',
  'مملكة',
  'انمي'
]

let handler = async (m, { conn, text, usedPrefix, command, Core }) => {
  const { games } = Core

  if (text?.trim()) {
    const active = games.getGame(m.chat)
    if (active && active.type === 'fakak') {
      const userAns = text.trim().replace(/\s+/g, ' ')
      if (userAns === active.data.spaced) {
        const reward = games.awardPlayer(m.sender, { exp: 350, money: 90, name: m.pushName })
        games.endGame(m.chat)
        return conn.reply(
          m.chat,
          `🎉 *تفكيك صحيح!* أحسنت يا ${m.pushName}\n🎁 الجائزة: *+${reward?.exp || 350} XP* و *+${reward?.money || 90} ${global.currency || 'يامازاكي كوين'}* 🪙` +
            (reward?.leveledUp ? `\n🆙 *ارتقيت للمستوى ${reward.user.level} (${reward.role})!*` : ''),
          m
        )
      }
      return conn.reply(m.chat, `❌ تفكيك غير صحيح! افصل كل حرف بمسافة مثل: *م ث ا ل*`, m)
    }
  }

  if (games.hasGame(m.chat)) {
    return conn.reply(m.chat, `⚠️ توجد لعبة نشطة بالفعل! اكتب *${usedPrefix}انهاء_لعبة* لإلغائها.`, m)
  }

  const word = WORDS[Math.floor(Math.random() * WORDS.length)]
  const spaced = [...word].join(' ')

  games.startGame(m.chat, {
    type: 'fakak',
    data: { word, spaced },
    attempts: 3,
    timeoutMs: 60000
  })

  return conn.reply(
    m.chat,
    `🧩 *لعبة تفكيك الكلمات*\n\nفكّك الكلمة التالية بوضع مسافة بين كل حرف:\n\n✨ الكلمة: *${word}*\n\n⏱️ المدة: 60 ثانية\n💡 أرسل الحل هكذا: *${usedPrefix}${command} م ث ا ل*`,
    m
  )
}

handler.help = ['فكك']
handler.tags = ['games']
handler.command = ['فكك', 'تفكيك']
handler.cooldown = 3

export default handler
