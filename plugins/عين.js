import axios from 'axios'

let handler = async (m, { conn, command, usedPrefix, Core }) => {
  const games = Core.games

  if (command.startsWith('عيني_')) {
    const active = games.getGame(m.chat)
    if (!active || active.type !== 'eye') {
      return conn.reply(m.chat, '⏱️ لا توجد لعبة عين نشطة حالياً في هذه المحادثة.', m)
    }

    const pickedIdx = parseInt(command.split('_')[1], 10)
    if (isNaN(pickedIdx) || pickedIdx < 1 || pickedIdx > active.data.options.length) {
      return conn.reply(m.chat, '❌ اختيار غير صالح.', m)
    }

    const picked = active.data.options[pickedIdx - 1]
    if (picked.toLowerCase() === active.data.answer.toLowerCase()) {
      const reward = games.awardPlayer(m.sender, { exp: 500, money: 100, name: m.pushName })
      games.endGame(m.chat)
      return conn.reply(
        m.chat,
        `🎉 *إجابة صحيحة!* أحسنت يا ${m.pushName}\n🎁 الجائزة: *+${reward?.exp || 500} XP* و *+${reward?.money || 100} ${global.currency || 'يامازاكي كوين'}* 🪙` +
        (reward?.leveledUp ? `\n🆙 *تهانينا! ارتقيت للمستوى ${reward.user.level} (${reward.role}) وحصلت على +${reward.bonusCoins} ${global.currency || 'يامازاكي كوين'}*` : ''),
        m
      )
    }

    active.attempts -= 1
    games.recordLoss(m.sender)
    if (active.attempts > 0) {
      return conn.reply(m.chat, `❌ إجابة خاطئة! المحاولات المتبقية: *${active.attempts}*`, m)
    }

    const correct = active.data.answer
    games.endGame(m.chat)
    return conn.reply(m.chat, `💥 انتهت المحاولات!\n✅ الإجابة الصحيحة كانت: *${correct}*`, m)
  }

  if (games.hasGame(m.chat)) {
    return conn.reply(m.chat, `⚠️ توجد لعبة نشطة بالفعل! اكتب *${usedPrefix}انهاء_لعبة* لإلغائها.`, m)
  }

  try {
    const res = await axios.get('https://raw.githubusercontent.com/DK3MK/worker-bot/main/eye.json', { timeout: 15000 })
    const eyeData = Array.isArray(res.data) ? res.data : []
    if (!eyeData.length) throw new Error('بيانات اللعبة فارغة')

    const item = eyeData[Math.floor(Math.random() * eyeData.length)]
    const options = [item.name]
    while (options.length < 4 && options.length < eyeData.length) {
      const randName = eyeData[Math.floor(Math.random() * eyeData.length)].name
      if (!options.includes(randName)) options.push(randName)
    }
    options.sort(() => Math.random() - 0.5)

    games.startGame(m.chat, {
      type: 'eye',
      data: { answer: item.name, options },
      attempts: 2,
      timeoutMs: 60000,
      onTimeout: async () => {
        await conn.reply(m.chat, `⌛ انتهى وقت لعبة العين!\n✅ الإجابة الصحيحة: *${item.name}*`)
      }
    })

    return conn.sendButtons(m.chat, {
      title: '👁️ تحدي تخمين العين',
      body: `تعرّف على صاحب العين من الصورة خلال *60 ثانية*!\n🎁 الجائزة: *500+ XP* و *100+ ${global.currency || 'يامازاكي كوين'}* 🪙`,
      footer: global.botname,
      image: item.img,
      quoted: m.fakeObj,
      buttons: options.map((opt, idx) => ({
        type: 'reply',
        text: `${idx + 1}. ${opt}`,
        id: `${usedPrefix}عيني_${idx + 1}`
      }))
    })
  } catch {
    games.endGame(m.chat)
    return conn.reply(m.chat, '❌ تعذر تحميل بيانات لعبة العين حالياً، حاول لاحقاً.', m)
  }
}

handler.help = ['عين']
handler.tags = ['games']
handler.command = /^(عين|عيني_\d+)$/i

export default handler