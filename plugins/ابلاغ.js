import {
  CURRENCY,
  addXpAndCoins,
  requireRegistered
} from '../core/economy.js'

const REPORT_WINDOW_MS = 2 * 60 * 60 * 1000 // ساعتان للإبلاغ
const JAIL_MS = 15 * 60 * 1000 // 15 دقيقة سجن للسارق

let handler = async (m, { conn, usedPrefix, user, Core }) => {
  const P = usedPrefix || '.'
  if (!(await requireRegistered(m, conn, P, user))) return

  const info = user.robbedBy
  const now = Date.now()

  if (!info || info.reported) {
    return conn.reply(m.chat, '✅ سجلّك آمن! لا توجد أي سرقة حديثة غير مبلّغ عنها ضدك.', m)
  }

  if (now - info.at > REPORT_WINDOW_MS) {
    info.reported = true
    Core?.db?.scheduleSave?.()
    return conn.reply(m.chat, '⌛ مر وقت طويل على السرقة (أكثر من ساعتين) ولم تعد الشرطة قادرة على تعقب السارق.', m)
  }

  info.reported = true
  const thief = global.db?.data?.users?.[info.thiefJid]
  const recoverRate = 0.65 + Math.random() * 0.2 // استرداد 65%-85%
  const targetRecovery = Math.max(30, Math.floor(info.amount * recoverRate))

  let recovered = 0
  let extraFine = 0

  if (thief) {
    const thiefWealth = (thief.money || 0) + (thief.bank || 0)
    recovered = Math.min(thiefWealth, targetRecovery)
    extraFine = Math.min(Math.max(0, thiefWealth - recovered), 150)
    let toDeduct = recovered + extraFine

    if (thief.money >= toDeduct) {
      thief.money -= toDeduct
    } else {
      toDeduct -= thief.money
      thief.money = 0
      thief.bank = Math.max(0, thief.bank - toDeduct)
    }

    thief.jailUntil = now + JAIL_MS
  } else {
    recovered = targetRecovery
  }

  const res = addXpAndCoins(user, { xp: 50, coins: recovered })
  Core?.db?.scheduleSave?.()

  return conn.reply(
    m.chat,
    `🚨 *تم تقديم البلاغ وملاحقة السارق بنجاح!*\n` +
    `• السارق: *${info.thiefName}*\n` +
    `• المبلغ المسترد لحسابك: *+${recovered} ${CURRENCY}* 🪙\n` +
    `• العقوبة: سجن السارق لمدة *15 دقيقة* وغرامة إضافية *${extraFine} ${CURRENCY}*\n` +
    `• مكافأة التعاون الأمني: *+50 XP*` +
    (res?.leveledUp ? `\n🆙 *ترقية للمستوى ${res.newLevel}!*` : ''),
    m
  )
}

handler.help = ['ابلاغ']
handler.tags = ['bank']
handler.command = ['ابلاغ', 'بلاغ', 'إبلاغ', 'report']
handler.cooldown = 5

export default handler
