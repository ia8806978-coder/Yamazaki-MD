let handler = async (m, { conn, Core }) => {
  Core.db.write?.()
  await conn.reply(m.chat, `🔄 جاري حفظ البيانات وإعادة تشغيل *${global.botname}*...`, m)
  setTimeout(() => process.exit(0), 1000)
}

handler.help = ['ريستارت']
handler.tags = ['owner']
handler.command = ['ريستارت', 'restart', 'اعادة_تشغيل']
handler.owner = true

export default handler
