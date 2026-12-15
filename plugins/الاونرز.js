let handler = async (m, { conn, Core }) => {
  const roots = Core.owner.getRootOwners()
  const all = Core.owner.getAllOwners()
  const lines = [
    `👑 *قائمة مطوري ${global.botname}*`,
    '',
    ...all.map((num, i) => `${i + 1}. \`${num}\` ${roots.includes(num) ? '(أساسي)' : '(إضافي)'}`)
  ]
  return conn.reply(m.chat, lines.join('\n'), m)
}

handler.help = ['الاونرز']
handler.tags = ['owner']
handler.command = ['الاونرز', 'owners']
handler.owner = true

export default handler
