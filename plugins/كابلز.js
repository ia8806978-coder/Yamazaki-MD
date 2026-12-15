import axios from 'axios'

let handler = async (m, { conn }) => {
  await m.react('💑').catch(() => {})
  try {
    const { data } = await axios.get(
      'https://raw.githubusercontent.com/KazukoGans/database/main/anime/ppcouple.json',
      { timeout: 12000 }
    )
    if (!Array.isArray(data) || !data.length) throw new Error('لا توجد صور متاحة حالياً')

    const pick = data[Math.floor(Math.random() * data.length)]
    await conn.sendMessage(
      m.chat,
      { image: { url: pick.cowo }, caption: `👦 *صورة الولد (تطقيم)* — *${global.botname}*` },
      { quoted: m.fakeObj || m }
    )
    await conn.sendMessage(
      m.chat,
      { image: { url: pick.cewe }, caption: `👧 *صورة البنت (تطقيم)* — *${global.botname}*` },
      { quoted: m.fakeObj || m }
    )
    await m.react('✅').catch(() => {})
  } catch (err) {
    await m.react('❌').catch(() => {})
    return conn.reply(m.chat, `❌ تعذر جلب صور الكابلز: ${err.message}`, m)
  }
}

handler.help = ['كابلز']
handler.tags = ['search']
handler.command = ['كابلز', 'تطقيم', 'couple']
handler.cooldown = 5

export default handler
