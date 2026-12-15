import {
  CURRENCY,
  addXpAndCoins,
  findUserByAccountOrMention,
  formatTimeRemaining,
  requireRegistered
} from '../core/economy.js'

const ROB_COOLDOWN = 10 * 60 * 1000 // 10 دقائق

let handler = async (m, { conn, args, usedPrefix, user, Core }) => {
  const P = usedPrefix || '.'
  if (!(await requireRegistered(m, conn, P, user))) return

  const now = Date.now()
  if ((user.jailUntil || 0) > now) {
    return conn.reply(
      m.chat,
      `⛓️ أنت مسجون حالياً بسبب بلاغ سرقة! المتبقي: *${formatTimeRemaining(user.jailUntil - now)}*.`,
      m
    )
  }

  const elapsed = now - (user.lastRob || 0)
  if (elapsed < ROB_COOLDOWN) {
    return conn.reply(
      m.chat,
      `⏳ انتظر *${formatTimeRemaining(ROB_COOLDOWN - elapsed)}* قبل محاولة سرقة جديدة.`,
      m
    )
  }

  const found = findUserByAccountOrMention(args[0], m)
  if (!found) {
    return conn.reply(m.chat, `📌 قم بالرد على رسالة الضحية أو منشنها:\n*${P}سرقة @المستخدم*`, m)
  }

  const { jid: targetJid, user: target } = found
  if (targetJid === m.sender) return conn.reply(m.chat, '❌ لا يمكنك سرقة نفسك.', m)
  if (!target?.registered) return conn.reply(m.chat, '❌ هذا المستخدم غير مسجل في النظام بعد.', m)
  if ((target.money || 0) < 100) {
    return conn.reply(m.chat, `💸 محفظة *${target.name}* فارغة تقريباً (أقل من 100 ${CURRENCY}).`, m)
  }

  user.lastRob = now
  const hasSword = (user.sword || 0) > 0
  const hasShield = (target.shield || 0) > 0

  // 1) الضحية لديها درع والمهاجم بدون سيف -> صد كامل + غرامة
  if (hasShield && !hasSword) {
    target.shield -= 1
    const fine = Math.min(user.money, 150)
    user.money -= fine
    target.money += fine
    user.robCaught = (user.robCaught || 0) + 1
    Core?.db?.scheduleSave?.()

    return conn.reply(
      m.chat,
      `🛡️ *فشلت السرقة!* كان لدى *${target.name}* درع حماية!\n` +
      `• تم صد الهجوم ودفع غرامة *${fine} ${CURRENCY}* للضحية.\n` +
      `💡 اشترِ *سيفاً* من \`${P}متجر\` لاختراق الدروع!`,
      m
    )
  }

  // 2) حساب نسبة النجاح
  let chance = 0.45
  let shieldBroken = false
  if (hasSword && hasShield) {
    user.sword -= 1
    target.shield -= 1
    shieldBroken = true
    chance = 0.60
  } else if (hasSword) {
    user.sword -= 1
    chance = 0.78
  }

  if (Math.random() <= chance) {
    const pct = hasSword ? (0.25 + Math.random() * 0.15) : (0.15 + Math.random() * 0.15)
    const stolen = Math.max(50, Math.floor(target.money * pct))

    target.money -= stolen
    target.robbedBy = {
      thiefJid: m.sender,
      thiefName: m.pushName || user.name,
      amount: stolen,
      at: now,
      reported: false
    }

    user.robSuccess = (user.robSuccess || 0) + 1
    const res = addXpAndCoins(user, { xp: 60, coins: stolen })
    Core?.db?.scheduleSave?.()

    return conn.reply(
      m.chat,
      `🥷 *تمت السرقة بنجاح!*\n` +
      (shieldBroken ? '⚔️ *تم اختراق وكسر درع الضحية بالسيف!*\n' : '') +
      `• سرقت من *${target.name}*: *${stolen} ${CURRENCY}* 🪙\n` +
      `• خبرة مكتسبة: *+60 XP*` +
      (res?.leveledUp ? `\n🆙 *ترقية للمستوى ${res.newLevel}!*` : '') +
      `\n\n🚨 تحذير: يمكن للضحية استخدام \`${P}ابلاغ\` لملاحقتك!`,
      m
    )
  }

  // فشل السرقة
  const fine = Math.min(user.money, 200)
  user.money -= fine
  user.robCaught = (user.robCaught || 0) + 1
  Core?.db?.scheduleSave?.()

  return conn.reply(
    m.chat,
    `🚓 *تم القبض عليك أثناء السرقة!*\n` +
    (shieldBroken ? '⚔️ تم كسر درع الضحية وسيفك في المواجهة.\n' : '') +
    `• الغرامة المدفوعة: *${fine} ${CURRENCY}* 🪙`,
    m
  )
}

handler.help = ['سرقة']
handler.tags = ['bank']
handler.command = ['سرقة', 'اسرق', 'سرقه', 'rob', 'steal']
handler.cooldown = 3

export default handler
