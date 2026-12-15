const sessions = new Map()

let handler = async (m, { conn, text, usedPrefix, command, Core }) => {
  const { economy, database } = Core
  const check = economy.requireRegistered(m.sender, usedPrefix)
  if (!check.ok) return conn.reply(m.chat, check.message, m)

  const pick = Number(text?.trim())
  const active = sessions.get(m.sender)

  if (pick >= 1 && pick <= 3 && active) {
    if (Date.now() - active.time > 120000) {
      sessions.delete(m.sender)
      return conn.reply(m.chat, `⏰ انتهى وقت البحث عن الكنز! ابدأ من جديد: *${usedPrefix}${command}*`, m)
    }

    sessions.delete(m.sender)
    if (pick === active.winningBox) {
      const reward = Math.floor(Math.random() * 251) + 150
      const xp = Math.floor(Math.random() * 80) + 60
      const res = economy.addXpAndCoins(check.user, { xp, coins: reward })
      database.scheduleSave()
      return conn.reply(
        m.chat,
        `🏴‍☠️ *مبروك! فتحت الصندوق رقم (${pick}) ووجدت الكنز!*\n\n🪙 *+${reward}* ${economy.CURRENCY}\n✨ *+${xp} XP*` +
          (res?.leveledUp ? `\n🆙 *ارتقيت للمستوى ${res.user.level} (${res.role})!*` : ''),
        m
      )
    }

    const trapLoss = Math.min(check.user.money || 0, 50)
    check.user.money = Math.max(0, (check.user.money || 0) - trapLoss)
    database.scheduleSave()
    return conn.reply(
      m.chat,
      `💣 *أوه! الصندوق رقم (${pick}) كان فخاً!*\n✅ الكنز كان في الصندوق رقم *(${active.winningBox})*.\n${trapLoss ? `💸 خسرت *${trapLoss}* ${economy.CURRENCY} لإصلاح الضرر.` : ''}`,
      m
    )
  }

  const winningBox = Math.floor(Math.random() * 3) + 1
  sessions.set(m.sender, { winningBox, time: Date.now() })

  const buttons = [1, 2, 3].map((n) => ({
    name: 'quick_reply',
    buttonParamsJson: JSON.stringify({
      display_text: `🧰 صندوق ${n}`,
      id: `${usedPrefix}${command} ${n}`
    })
  }))

  try {
    return await conn.sendMessage(
      m.chat,
      {
        text: `🏴‍☠️ *مغامرة البحث عن الكنز*\n\nأمامك 3 صناديق مغلقة، أحدها يحتوي على ذهب *${economy.CURRENCY}* والآخران فخاخ!\nاختر صندوقاً:`,
        footer: global.botname,
        interactiveButtons: buttons
      },
      { quoted: m.fakeObj || m }
    )
  } catch {
    return conn.reply(
      m.chat,
      `🏴‍☠️ *مغامرة البحث عن الكنز*\nاختر رقم صندوق من 1 إلى 3:\n*${usedPrefix}${command} 1* | *2* | *3*`,
      m
    )
  }
}

handler.help = ['كنز']
handler.tags = ['games', 'bank']
handler.command = ['كنز', 'treasure']
handler.cooldown = 15

export default handler
