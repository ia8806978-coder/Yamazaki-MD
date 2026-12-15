import os from 'os'

let handler = async (m, { conn, usedPrefix }) => {
  const mem = process.memoryUsage()
  const rssMB = (mem.rss / 1024 / 1024).toFixed(1)
  const heapMB = (mem.heapUsed / 1024 / 1024).toFixed(1)
  const totalMemGB = (os.totalmem() / 1024 / 1024 / 1024).toFixed(2)
  const freeMemGB = (os.freemem() / 1024 / 1024 / 1024).toFixed(2)
  const uptimeMins = Math.floor(process.uptime() / 60)
  const hrs = Math.floor(uptimeMins / 60)
  const mins = uptimeMins % 60
  const stats = global.db?.data?.stats || {}

  try {
    return await conn.sendRich(m.chat, (rich) => {
      rich
        .setTitle(`🖥️ إحصائيات سيرفر ${global.botname}`)
        .addText('بيانات الأداء والموارد المباشرة:')
        .addTable([
          ['المورد', 'الحالة'],
          ['النظام', `${os.platform()} (${os.arch()})`],
          ['المعالج', `${os.cpus().length} Cores`],
          ['ذاكرة البوت (RSS)', `${rssMB} MB (Heap: ${heapMB} MB)`],
          ['ذاكرة السيرفر', `${freeMemGB} GB متاح / ${totalMemGB} GB`],
          ['مدة التشغيل', `${hrs}س ${mins}د`],
          ['الرسائل المعالجة', `${stats.messagesProcessed || 0}`],
          ['الأوامر المنفذة', `${stats.commandsExecuted || 0}`],
          ['البلوقنات', `${Object.keys(global.plugins || {}).length}`]
        ])
        .addSuggest([`${usedPrefix}بنج`, `${usedPrefix}اونر`])
    }, { quoted: m.fakeObj })
  } catch {
    return conn.reply(
      m.chat,
      [
        `🖥️ *إحصائيات سيرفر ${global.botname}*`,
        `• النظام: *${os.platform()} (${os.arch()})*`,
        `• ذاكرة البوت: *${rssMB} MB*`,
        `• ذاكرة السيرفر: *${freeMemGB} / ${totalMemGB} GB*`,
        `• مدة التشغيل: *${hrs}س ${mins}د*`,
        `• الرسائل: *${stats.messagesProcessed || 0}* | الأوامر: *${stats.commandsExecuted || 0}*`
      ].join('\n'),
      m
    )
  }
}

handler.help = ['سيرفر']
handler.tags = ['owner', 'tools']
handler.command = ['سيرفر', 'server', 'الحالة']
handler.owner = true

export default handler
