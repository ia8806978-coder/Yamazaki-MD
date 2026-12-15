import subbotCore from '../core/subbot.js'

let handler = async (m, { conn, usedPrefix }) => {
  const active = subbotCore.listActiveSubBots()
  if (!active.length) {
    return conn.reply(m.chat, `🤖 لا توجد بوتات فرعية متصلة حالياً.\nاستخدم *${usedPrefix}تنصيب* لربط بوتك.`, m)
  }

  try {
    const rows = [
      ['#', 'الرقم', 'الاسم', 'مدة الاتصال'],
      ...active.map((b, i) => {
        const mins = Math.max(1, Math.floor((Date.now() - b.startedAt) / 60000))
        return [String(i + 1), b.number, b.name, `${mins} د`]
      })
    ]
    return await conn.sendRich(m.chat, (rich) => {
      rich
        .setTitle(`🤖 البوتات الفرعية النشطة (${active.length})`)
        .addText(`قائمة البوتات الفرعية المتصلة حالياً بنظام *${global.botname}*`)
        .addTable(rows)
        .addSuggest([`${usedPrefix}تنصيب`, `${usedPrefix}اوامر`])
    }, { quoted: m.fakeObj })
  } catch {
    const textList = active.map((b, i) => `${i + 1}. \`+${b.number}\` — ${b.name}`).join('\n')
    return conn.reply(m.chat, `🤖 *البوتات الفرعية النشطة (${active.length}):*\n\n${textList}`, m)
  }
}

handler.help = ['البوتات']
handler.tags = ['subbot']
handler.command = ['البوتات', 'bots', 'listbots']

export default handler
