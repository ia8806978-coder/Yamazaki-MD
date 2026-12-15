import {
  CURRENCY,
  addXpAndCoins,
  formatTimeRemaining,
  requireRegistered
} from '../core/economy.js'

const DAY_MS = 24 * 60 * 60 * 1000

let handler = async (m, { conn, usedPrefix, user, Core }) => {
  const P = usedPrefix || '.'
  if (!(await requireRegistered(m, conn, P, user))) return

  const now = Date.now()
  const elapsed = now - (user.lastDaily || 0)
  if (elapsed < DAY_MS) {
    return conn.reply(
      m.chat,
      `⏳ لقد استلمت مكافأتك اليومية بالفعل!\nعُد بعد: *${formatTimeRemaining(DAY_MS - elapsed)}*.`,
      m
    )
  }

  // استمرار السلسلة إذا لم يتجاوز 48 ساعة
  user.dailyStreak = elapsed < DAY_MS * 2 ? (user.dailyStreak || 0) + 1 : 1
  user.lastDaily = now

  const streakBonus = Math.min(user.dailyStreak, 15) * 100
  const levelBonus = (user.level || 1) * 50
  const coins = 500 + streakBonus + levelBonus
  const xp = 150 + Math.min(user.dailyStreak, 10) * 25

  const res = addXpAndCoins(user, { xp, coins })
  Core?.db?.scheduleSave?.()

  return conn.sendButtons(m.chat, {
    title: '🎁 المكافأة اليومية',
    body: [
      `أحسنت يا *${m.pushName}*!`,
      `• 🔥 سلسلة الحضور: *${user.dailyStreak} يوم*`,
      `• 🪙 المكافأة: *+${coins} ${CURRENCY}*`,
      `• ⚡ الخبرة: *+${xp} XP*`,
      `• 💵 محفظتك الآن: *${user.money} ${CURRENCY}*`,
      ...(res?.leveledUp ? [`\n🆙 *ترقية! أصبحت الآن في المستوى ${res.newLevel} (${res.role}) +${res.bonusCoins} ${CURRENCY}*`] : [])
    ].join('\n'),
    footer: global.botname,
    quoted: m.fakeObj,
    buttons: [
      { type: 'reply', text: '📥 إيداع في البنك', id: `${P}ايداع الكل` },
      { type: 'reply', text: '💼 عمل', id: `${P}عمل` }
    ]
  })
}

handler.help = ['يومي']
handler.tags = ['bank']
handler.command = ['يومي', 'مكافأة', 'مكافاة', 'daily']
handler.cooldown = 3

export default handler
