import { CURRENCY, getLevelProgress } from '../core/economy.js'

let handler = async (m, { conn, usedPrefix, user }) => {
  const P = usedPrefix || '.'
  const prog = getLevelProgress(user)

  return conn.sendButtons(m.chat, {
    title: `🧬 مستوى ${m.pushName}`,
    body: [
      `• 🎖️ الرتبة: *${prog.role}*`,
      `• 🔢 المستوى الحالي: *${prog.level}*`,
      `• ⚡ إجمالي الخبرة: *${prog.exp} XP*`,
      `• 📈 تقدم المستوى: [${prog.bar}] *${prog.percent}%*`,
      `• 🎯 المتبقي للفل *${prog.level + 1}*: *${prog.remaining} XP*`,
      '',
      `💡 تتطور خبرتك تلقائياً مع كل تفاعل، وعبر ألعاب *.عين* و*.احزر* و*.عمل* و*.يومي*!`,
      `🎁 مكافأة كل ترقية: *المستوى × 150 ${CURRENCY}* 🪙`
    ].join('\n'),
    footer: global.botname,
    quoted: m.fakeObj,
    buttons: [
      { type: 'reply', text: '🏆 المتصدرين', id: `${P}توب` },
      { type: 'reply', text: '👁️ لعبة عين', id: `${P}عين` },
      { type: 'reply', text: '🎌 لعبة احزر', id: `${P}احزر` }
    ]
  })
}

handler.help = ['لفل']
handler.tags = ['main', 'bank']
handler.command = ['لفل', 'مستواي', 'level', 'lvl', 'xp']
handler.cooldown = 3

export default handler
