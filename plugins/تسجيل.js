import {
  CURRENCY,
  ensureAccountNumber,
  addXpAndCoins,
  getRank
} from '../core/economy.js'

let handler = async (m, { conn, usedPrefix, user, Core }) => {
  const P = usedPrefix || '.'
  const acc = ensureAccountNumber(user, m.sender)

  if (user.registered) {
    return conn.sendButtons(m.chat, {
      title: '✅ أنت مسجل بالفعل',
      body: [
        `• الاسم: *${m.pushName}*`,
        `• رقم الحساب البنكي: *${acc}*`,
        `• المستوى: *${user.level}* (${getRank(user.level)})`,
        `• المحفظة: *${user.money} ${CURRENCY}* 🪙`,
        `• البنك: *${user.bank} ${CURRENCY}* 🏦`
      ].join('\n'),
      footer: global.botname,
      quoted: m.fakeObj,
      buttons: [
        { type: 'reply', text: '👤 البروفايل', id: `${P}بروفايل` },
        { type: 'reply', text: '🏦 البنك', id: `${P}بنك` },
        { type: 'reply', text: '🎁 اليومي', id: `${P}يومي` }
      ]
    })
  }

  user.registered = true
  user.regTime = Date.now()
  user.name = m.pushName || user.name
  const res = addXpAndCoins(user, { xp: 100, coins: 500 })
  Core?.db?.scheduleSave?.()

  return conn.sendButtons(m.chat, {
    title: '🎉 تم التسجيل وفتح حسابك بنجاح!',
    body: [
      `أهلاً بك يا *${m.pushName}* في نظام *${global.botname}*!`,
      '',
      `• 🪪 رقم الحساب البنكي: *${acc}*`,
      `• 🪙 هدية الترحيب: *+500 ${CURRENCY}*`,
      `• ⚡ الخبرة المبدئية: *+100 XP*`,
      `• 🎖️ الرتبة الحالية: *${res?.role || user.role}*`,
      '',
      '💡 تفاعلك اليومي والألعاب مثل `.عين` و`.احزر` و`.عمل` يرفع لفلك وثروتك تلقائياً!'
    ].join('\n'),
    footer: global.botname,
    quoted: m.fakeObj,
    buttons: [
      { type: 'reply', text: '🎁 استلم المكافأة اليومية', id: `${P}يومي` },
      { type: 'reply', text: '👤 عرض البروفايل', id: `${P}بروفايل` },
      { type: 'reply', text: '🏦 فتح البنك', id: `${P}بنك` }
    ]
  })
}

handler.help = ['تسجيل']
handler.tags = ['main', 'bank']
handler.command = ['تسجيل', 'سجل', 'register', 'reg']
handler.cooldown = 3

export default handler
