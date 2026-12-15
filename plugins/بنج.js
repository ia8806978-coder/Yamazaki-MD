let handler = async (m, { conn, Core, usedPrefix }) => {
  const start = Date.now()
  await m.react('⚡').catch(() => {})
  const latency = Math.max(1, Date.now() - start)
  const memMB = (process.memoryUsage().rss / 1024 / 1024).toFixed(1)
  const uptimeSec = Math.floor(process.uptime())

  try {
    return await conn.sendRich(m.chat, (rich) => {
      rich
        .setTitle(`⚡ ${global.botname} Diagnostics`)
        .addText('حالة النظام والاتصال المباشر بنواة **NIXCODE**')
        .addTable([
          ['المؤشر', 'القيمة'],
          ['سرعة الاستجابة', `${latency} ms`],
          ['الذاكرة (RSS)', `${memMB} MB`],
          ['مدة التشغيل', `${uptimeSec}s`],
          ['إصدار NIXCODE', `v${Core.nix.VERSION}`],
          ['الإضافات المحملة', `${Object.keys(global.plugins || {}).length}`]
        ])
        .addSuggest([`${usedPrefix}اوامر`, `${usedPrefix}العاب`])
    }, { quoted: m.fakeObj })
  } catch {
    return conn.reply(
      m.chat,
      `⚡ *Pong!* (${latency}ms)\n• الذاكرة: *${memMB} MB*\n• NIXCODE: *v${Core.nix.VERSION}*`,
      m
    )
  }
}

handler.help = ['بنج']
handler.tags = ['main', 'tools']
handler.command = ['بنج', 'ping']
handler.cooldown = 3

export default handler
