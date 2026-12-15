import { runApiHealthCheck } from '../check-apis.js'

let handler = async (m, { conn }) => {
  await m.react('🔍').catch(() => {})
  await conn.reply(m.chat, '⏳ جاري اختبار جميع خوادم الـ API في البوت...', m)

  const results = await runApiHealthCheck()
  const alive = results.filter((r) => r.ok).length
  const lines = [
    `📡 *تقرير فحص الـ API (${alive}/${results.length} شغال)*`,
    `────────────────────`,
    ...results.map((r) => `${r.ok ? '✅' : '❌'} *${r.name}* — \`${r.status}\` (${r.ms}ms)`)
  ]

  await m.react(alive > 0 ? '✅' : '❌').catch(() => {})
  return conn.reply(m.chat, lines.join('\n'), m)
}

handler.help = ['فحص_api']
handler.tags = ['owner']
handler.command = ['فحص_api', 'testapi', 'checkapi']
handler.owner = true
handler.cooldown = 10

export default handler
