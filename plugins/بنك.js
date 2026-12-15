import {
  CURRENCY,
  ensureAccountNumber,
  findUserByAccountOrMention,
  requireRegistered
} from '../core/economy.js'

let handler = async (m, { conn, command, args, usedPrefix, user, Core }) => {
  const P = usedPrefix || '.'
  const cmd = command.toLowerCase()

  if (['توب', 'المتصدرين', 'top', 'leaderboard'].includes(cmd)) {
    const users = Object.entries(global.db?.data?.users || {})
      .filter(([, u]) => u?.registered)
      .map(([jid, u]) => ({
        jid,
        name: u.name || jid.split('@')[0],
        level: u.level || 1,
        exp: u.exp || 0,
        wealth: (u.money || 0) + (u.bank || 0)
      }))
      .sort((a, b) => b.wealth - a.wealth || b.exp - a.exp)
      .slice(0, 10)

    if (!users.length) {
      return conn.reply(m.chat, `📭 لا يوجد مسجلون بعد. اكتب *${P}تسجيل* لتكون الأول!`, m)
    }

    const lines = users.map(
      (u, i) => `${i + 1}. *${u.name}* — لفل *${u.level}* | 💰 *${u.wealth} ${CURRENCY}*`
    )
    return conn.reply(m.chat, `🏆 *قائمة أثرياء وأبطال ${global.botname}*\n\n${lines.join('\n')}`, m)
  }

  if (!(await requireRegistered(m, conn, P, user))) return
  const acc = ensureAccountNumber(user, m.sender)

  // إيداع
  if (['ايداع', 'إيداع', 'deposit', 'dep'].includes(cmd)) {
    const raw = (args[0] || '').toLowerCase()
    const amount = raw === 'الكل' || raw === 'all' ? user.money : parseInt(raw, 10)
    if (!amount || isNaN(amount) || amount <= 0) {
      return conn.reply(m.chat, `📌 الاستخدام: *${P}ايداع 500* أو *${P}ايداع الكل*`, m)
    }
    if (amount > user.money) {
      return conn.reply(m.chat, `❌ رصيدك في المحفظة (*${user.money} ${CURRENCY}*) غير كافٍ.`, m)
    }
    user.money -= amount
    user.bank += amount
    Core?.db?.scheduleSave?.()
    return conn.reply(
      m.chat,
      `✅ تم إيداع *${amount} ${CURRENCY}* في حسابك البنكي (*${acc}*).\n🏦 رصيد البنك الآن: *${user.bank} ${CURRENCY}*\n💵 المحفظة: *${user.money} ${CURRENCY}*`,
      m
    )
  }

  // سحب
  if (['سحب', 'withdraw', 'wd'].includes(cmd)) {
    const raw = (args[0] || '').toLowerCase()
    const amount = raw === 'الكل' || raw === 'all' ? user.bank : parseInt(raw, 10)
    if (!amount || isNaN(amount) || amount <= 0) {
      return conn.reply(m.chat, `📌 الاستخدام: *${P}سحب 500* أو *${P}سحب الكل*`, m)
    }
    if (amount > user.bank) {
      return conn.reply(m.chat, `❌ رصيدك في البنك (*${user.bank} ${CURRENCY}*) غير كافٍ.`, m)
    }
    user.bank -= amount
    user.money += amount
    Core?.db?.scheduleSave?.()
    return conn.reply(
      m.chat,
      `✅ تم سحب *${amount} ${CURRENCY}* إلى محفظتك.\n💵 المحفظة الآن: *${user.money} ${CURRENCY}*\n🏦 البنك: *${user.bank} ${CURRENCY}*`,
      m
    )
  }

  // تحويل
  if (['تحويل', 'حول', 'transfer', 'pay'].includes(cmd)) {
    const amountArg = args.find((a) => /^\d+$/.test(a))
    const amount = parseInt(amountArg, 10)
    const targetQuery = args.find((a) => a !== amountArg)
    const found = findUserByAccountOrMention(targetQuery, m)

    if (!found || !amount || isNaN(amount) || amount <= 0) {
      return conn.reply(
        m.chat,
        `📌 الاستخدام:\n• *${P}تحويل @منشن 200*\n• أو *${P}تحويل YMZ-XXXX-XXXXXX 200*`,
        m
      )
    }
    if (found.jid === m.sender) {
      return conn.reply(m.chat, '❌ لا يمكنك التحويل لنفسك.', m)
    }
    if (!found.user?.registered) {
      return conn.reply(m.chat, '❌ المستلم غير مسجل في النظام بعد.', m)
    }
    const totalAvailable = user.bank + user.money
    if (amount > totalAvailable) {
      return conn.reply(m.chat, `❌ رصيدك الإجمالي (*${totalAvailable} ${CURRENCY}*) لا يكفي.`, m)
    }

    // الخصم من البنك أولاً ثم المحفظة
    if (user.bank >= amount) {
      user.bank -= amount
    } else {
      const rem = amount - user.bank
      user.bank = 0
      user.money -= rem
    }
    found.user.bank += amount
    const targetAcc = ensureAccountNumber(found.user, found.jid)
    Core?.db?.scheduleSave?.()

    return conn.reply(
      m.chat,
      `💸 *تم التحويل البنكي بنجاح!*\n• المبلغ: *${amount} ${CURRENCY}* 🪙\n• إلى الحساب: *${targetAcc}* (${found.user.name})\n• رصيدك المتبقي في البنك: *${user.bank} ${CURRENCY}*`,
      m
    )
  }

  // الواجهة الرئيسية للبنك
  const total = (user.money || 0) + (user.bank || 0)
  return conn.sendButtons(m.chat, {
    title: '🏦 بنك يامازاكي المركزي',
    body: [
      `• 👤 صاحب الحساب: *${m.pushName}*`,
      `• 🪪 رقم الحساب: *${acc}*`,
      `• 💵 المحفظة (معرضة للسرقة): *${user.money} ${CURRENCY}*`,
      `• 🏦 البنك (محمي 100%): *${user.bank} ${CURRENCY}*`,
      `• 💰 إجمالي الثروة: *${total} ${CURRENCY}*`,
      '',
      '📌 أوامر البنك:',
      `• \`${P}ايداع <المبلغ | الكل>\``,
      `• \`${P}سحب <المبلغ | الكل>\``,
      `• \`${P}تحويل @منشن <المبلغ>\``
    ].join('\n'),
    footer: global.botname,
    quoted: m.fakeObj,
    buttons: [
      { type: 'reply', text: '📥 إيداع الكل', id: `${P}ايداع الكل` },
      { type: 'reply', text: '🎁 المكافأة اليومية', id: `${P}يومي` },
      { type: 'reply', text: '💼 عمل', id: `${P}عمل` }
    ]
  })
}

handler.help = ['بنك', 'ايداع', 'سحب', 'تحويل', 'توب']
handler.tags = ['bank']
handler.command = [
  'بنك', 'البنك', 'bank',
  'ايداع', 'إيداع', 'deposit', 'dep',
  'سحب', 'withdraw', 'wd',
  'تحويل', 'حول', 'transfer', 'pay',
  'توب', 'المتصدرين', 'top', 'leaderboard'
]
handler.cooldown = 3

export default handler
