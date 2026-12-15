import {
  CURRENCY,
  ensureAccountNumber,
  getLevelProgress,
  formatTimeRemaining
} from '../core/economy.js'

let handler = async (m, { conn, usedPrefix, user, isOwner }) => {
  const P = usedPrefix || '.'
  const acc = ensureAccountNumber(user, m.sender)
  const prog = getLevelProgress(user)
  const total = (user.money || 0) + (user.bank || 0)
  const jailLeft = (user.jailUntil || 0) - Date.now()

  const statusLine = jailLeft > 0
    ? `⛓️ مسجون (${formatTimeRemaining(jailLeft)})`
    : (user.registered ? '✅ حساب مفعل' : '⚠️ غير مسجل (.تسجيل)')

  return conn.sendButtons(m.chat, {
    title: `👤 بروفايل ${m.pushName}`,
    body: [
      `• 🪪 رقم الحساب: *${acc}*`,
      `• 📌 الحالة: *${statusLine}*`,
      `• 👑 الصلاحية: *${isOwner ? 'مطور النظام' : 'عضو'}*`,
      '',
      `• 🧬 المستوى: *${prog.level}* (${prog.role})`,
      `• ⚡ الخبرة: *${prog.exp} XP*`,
      `• 📊 التقدم: [${prog.bar}] *${prog.percent}%*`,
      '',
      `• 💵 المحفظة (كاش): *${user.money} ${CURRENCY}*`,
      `• 🏦 البنك (آمن): *${user.bank} ${CURRENCY}*`,
      `• 💰 الإجمالي: *${total} ${CURRENCY}*`,
      '',
      `• 🛡️ الدرع: *${user.shield || 0} شحنة* | ⚔️ السيف: *${user.sword || 0} شحنة*`,
      `• 🔥 سلسلة اليومي: *${user.dailyStreak || 0} يوم*`,
      `• 🎮 الألعاب: *${user.gameWins || 0} فوز* / *${user.gameLosses || 0} خسارة*`
    ].join('\n'),
    footer: global.botname,
    quoted: m.fakeObj,
    buttons: [
      { type: 'reply', text: '🏦 البنك', id: `${P}بنك` },
      { type: 'reply', text: '🛒 المتجر', id: `${P}متجر` },
      { type: 'reply', text: '🧬 اللفل', id: `${P}لفل` }
    ]
  })
}

handler.help = ['بروفايل', 'حسابي']
handler.tags = ['main', 'bank']
handler.command = ['بروفايل', 'حسابي', 'معلوماتي', 'profile', 'me']
handler.cooldown = 3

export default handler
