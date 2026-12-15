import { CURRENCY, requireRegistered } from '../core/economy.js'

const ITEMS = {
  درع: {
    key: 'shield',
    name: '🛡️ درع الحماية',
    price: 800,
    charges: 3,
    max: 15,
    desc: 'يحميك من 3 محاولات سرقة (ويعاقب السارق بغرامة).'
  },
  سيف: {
    key: 'sword',
    name: '⚔️ سيف السطو',
    price: 1000,
    charges: 3,
    max: 15,
    desc: 'يرفع نسبة نجاح السرقة ويخترق درع الضحية ويزيد الغنيمة.'
  }
}

let handler = async (m, { conn, command, args, usedPrefix, user, Core }) => {
  const P = usedPrefix || '.'
  if (!(await requireRegistered(m, conn, P, user))) return

  const cmd = command.toLowerCase()
  const rawItem = (args[0] || '').trim().toLowerCase()

  const buyAlias = {
    'درع': 'درع',
    'الدرع': 'درع',
    'shield': 'درع',
    'سيف': 'سيف',
    'السيف': 'سيف',
    'sword': 'سيف'
  }

  const chosenKey = buyAlias[rawItem]
  if (['شراء', 'اشتري', 'buy'].includes(cmd) || chosenKey) {
    const item = ITEMS[chosenKey]
    if (!item) {
      return conn.reply(
        m.chat,
        `📌 حدد الغرض للشراء:\n• *${P}شراء درع* (${ITEMS['درع'].price} ${CURRENCY})\n• *${P}شراء سيف* (${ITEMS['سيف'].price} ${CURRENCY})`,
        m
      )
    }

    if ((user[item.key] || 0) >= item.max) {
      return conn.reply(m.chat, `⚠️ وصلت للحد الأقصى من *${item.name}* (${item.max} شحنة).`, m)
    }

    const total = (user.money || 0) + (user.bank || 0)
    if (total < item.price) {
      return conn.reply(
        m.chat,
        `❌ رصيدك الإجمالي (*${total} ${CURRENCY}*) لا يكفي لشراء *${item.name}* (${item.price} ${CURRENCY}).`,
        m
      )
    }

    // الخصم من المحفظة أولاً ثم البنك
    if (user.money >= item.price) {
      user.money -= item.price
    } else {
      const rem = item.price - user.money
      user.money = 0
      user.bank -= rem
    }

    user[item.key] = Math.min(item.max, (user[item.key] || 0) + item.charges)
    Core?.db?.scheduleSave?.()

    return conn.reply(
      m.chat,
      `✅ تم شراء *${item.name}* (+${item.charges} شحنات)!\n• شحناتك الحالية: *${user[item.key]}*\n• السعر المخصوم: *${item.price} ${CURRENCY}*`,
      m
    )
  }

  return conn.sendButtons(m.chat, {
    title: '🛒 متجر يامازاكي للأدوات',
    body: [
      `رصيدك الحالي: *${user.money} ${CURRENCY}* (محفظة) | *${user.bank} ${CURRENCY}* (بنك)`,
      '',
      `1️⃣ *${ITEMS['درع'].name}* — *${ITEMS['درع'].price} ${CURRENCY}*`,
      `   ↳ ${ITEMS['درع'].desc}`,
      `   ↳ لديك حالياً: *${user.shield || 0} شحنة*`,
      '',
      `2️⃣ *${ITEMS['سيف'].name}* — *${ITEMS['سيف'].price} ${CURRENCY}*`,
      `   ↳ ${ITEMS['سيف'].desc}`,
      `   ↳ لديك حالياً: *${user.sword || 0} شحنة*`
    ].join('\n'),
    footer: global.botname,
    quoted: m.fakeObj,
    buttons: [
      { type: 'reply', text: '🛡️ شراء درع (800)', id: `${P}شراء درع` },
      { type: 'reply', text: '⚔️ شراء سيف (1000)', id: `${P}شراء سيف` },
      { type: 'reply', text: '👤 البروفايل', id: `${P}بروفايل` }
    ]
  })
}

handler.help = ['متجر', 'شراء']
handler.tags = ['bank']
handler.command = ['متجر', 'المتجر', 'شراء', 'اشتري', 'shop', 'buy']
handler.cooldown = 3

export default handler
