let handler = async (m, { conn, text, usedPrefix, command, Core }) => {
  const { economy, database } = Core
  const check = economy.requireRegistered(m.sender, usedPrefix)
  if (!check.ok) return conn.reply(m.chat, check.message, m)

  const user = check.user
  const args = (text || '').trim().split(/\s+/)
  const choice = args[0]?.toLowerCase()
  const betRaw = args[1]

  const VALID = {
    احمر: 'أحمر 🔴',
    red: 'أحمر 🔴',
    اسود: 'أسود ⚫',
    black: 'أسود ⚫',
    اخضر: 'أخضر 🟢',
    green: 'أخضر 🟢'
  }

  if (!choice || !VALID[choice]) {
    return conn.reply(
      m.chat,
      `🎰 *روليت يامازاكي*\n\nراهن بعملة *${economy.CURRENCY}*:\n• *أحمر / أسود:* يضاعف رهانك (×2)\n• *أخضر:* يضاعف رهانك (×6)\n\n📌 مثال:\n*${usedPrefix}${command} احمر 200*\n*${usedPrefix}${command} اخضر 100*`,
      m
    )
  }

  const bet = Math.floor(Number(betRaw) || 100)
  if (bet < 50 || bet > 10000) {
    return conn.reply(m.chat, `⚠️ يجب أن يكون الرهان بين *50* و *10,000* ${economy.CURRENCY}.`, m)
  }

  if ((user.money || 0) < bet) {
    return conn.reply(
      m.chat,
      `💸 رصيدك النقدي غير كافٍ! معك *${user.money || 0}* ${economy.CURRENCY} فقط.`,
      m
    )
  }

  const roll = Math.random() * 100
  let landedKey = 'اسود'
  if (roll < 8) landedKey = 'اخضر'
  else if (roll < 54) landedKey = 'احمر'

  const pickedNorm = choice === 'red' ? 'احمر' : choice === 'black' ? 'اسود' : choice === 'green' ? 'اخضر' : choice
  const won = pickedNorm === landedKey

  user.money -= bet
  if (won) {
    const mult = landedKey === 'اخضر' ? 6 : 2
    const payout = bet * mult
    const res = economy.addXpAndCoins(user, { xp: 80, coins: payout })
    database.scheduleSave()
    return conn.reply(
      m.chat,
      `🎰 *عجلة الروليت توقفت على:* ${VALID[landedKey]}\n\n🎉 *فزت!* ربحت *+${payout}* ${economy.CURRENCY} و *+80 XP*\n💰 رصيدك الحالي: *${user.money}* ${economy.CURRENCY}` +
        (res?.leveledUp ? `\n🆙 *ارتقيت للمستوى ${res.user.level} (${res.role})!*` : ''),
      m
    )
  }

  database.scheduleSave()
  return conn.reply(
    m.chat,
    `🎰 *عجلة الروليت توقفت على:* ${VALID[landedKey]}\n\n💥 *حظ أوفر!* خسرت *${bet}* ${economy.CURRENCY}\n💰 رصيدك الحالي: *${user.money}* ${economy.CURRENCY}`,
    m
  )
}

handler.help = ['روليت <احمر|اسود|اخضر> <مبلغ>']
handler.tags = ['games', 'bank']
handler.command = ['روليت', 'roulette']
handler.cooldown = 5

export default handler
