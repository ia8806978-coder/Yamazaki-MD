import {
  CURRENCY,
  addXpAndCoins,
  formatTimeRemaining,
  requireRegistered
} from '../core/economy.js'

const WORK_COOLDOWN = 5 * 60 * 1000 // 5 دقائق

const JOBS = [
  '💻 برمجة بوت واتساب متطور',
  '🛡️ حراسة خزينة بنك يامازاكي',
  '🎨 تصميم شعارات احترافية',
  '⚔️ تنفيذ مهمة صيد جوائز',
  '📈 مضاربة ذكية في سوق العملات',
  '🚀 صيانة خوادم الذكاء الاصطناعي',
  '🕵️‍♂️ جمع معلومات استخباراتية',
  '⚒️ تطوير أسلحة ودروع في الحداد'
]

let handler = async (m, { conn, usedPrefix, user, Core }) => {
  const P = usedPrefix || '.'
  if (!(await requireRegistered(m, conn, P, user))) return

  const now = Date.now()
  if ((user.jailUntil || 0) > now) {
    return conn.reply(
      m.chat,
      `⛓️ أنت في الزنزانة حالياً ولا يمكنك العمل!\nالمتبقي للإفراج: *${formatTimeRemaining(user.jailUntil - now)}*.`,
      m
    )
  }

  const elapsed = now - (user.lastWork || 0)
  if (elapsed < WORK_COOLDOWN) {
    return conn.reply(
      m.chat,
      `⏳ أنت متعب من العمل السابق! ارتح لمدة *${formatTimeRemaining(WORK_COOLDOWN - elapsed)}*.`,
      m
    )
  }

  user.lastWork = now
  const job = JOBS[Math.floor(Math.random() * JOBS.length)]
  const levelBonus = (user.level || 1) * 35
  const coins = Math.floor(Math.random() * 251) + 200 + levelBonus // 200-450 + levelBonus
  const xp = Math.floor(Math.random() * 41) + 40 // 40-80 XP

  const res = addXpAndCoins(user, { xp, coins })
  Core?.db?.scheduleSave?.()

  return conn.sendButtons(m.chat, {
    title: '💼 إنجاز عمل جديد',
    body: [
      `• المهمة: *${job}*`,
      `• 🪙 الأجر: *+${coins} ${CURRENCY}*`,
      `• ⚡ الخبرة: *+${xp} XP*`,
      `• 💵 محفظتك الآن: *${user.money} ${CURRENCY}*`,
      ...(res?.leveledUp ? [`\n🆙 *ترقية! أصبحت الآن في المستوى ${res.newLevel} (${res.role}) +${res.bonusCoins} ${CURRENCY}*`] : [])
    ].join('\n'),
    footer: global.botname,
    quoted: m.fakeObj,
    buttons: [
      { type: 'reply', text: '📥 إيداع في البنك', id: `${P}ايداع الكل` },
      { type: 'reply', text: '🛒 المتجر', id: `${P}متجر` }
    ]
  })
}

handler.help = ['عمل']
handler.tags = ['bank']
handler.command = ['عمل', 'وظيفة', 'شغل', 'work']
handler.cooldown = 3

export default handler
