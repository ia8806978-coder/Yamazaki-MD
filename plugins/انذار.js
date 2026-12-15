import { ensureUser } from '../core/database.js'

let handler = async (m, { conn, command, args, isBotAdmin, Core }) => {
  const target = m.mentionedJid?.[0] || m.quoted?.sender || (args[0] ? `${args[0].replace(/\D/g, '')}@s.whatsapp.net` : null)
  if (!target || target.startsWith('@')) {
    return conn.reply(m.chat, '📌 منشن العضو أو رد على رسالته.', m)
  }

  const targetUser = Core.db?.ensureUser?.(target) || ensureUser(target)

  if (['حذف_انذار', 'الغاء_انذار', 'unwarn'].includes(command)) {
    targetUser.warn = Math.max(0, (targetUser.warn || 0) - 1)
    Core.db.write?.()
    return conn.reply(m.chat, `✅ تم تقليل إنذارات @${target.split('@')[0]}.\nالإنذارات الحالية: *${targetUser.warn}/3*`, m, { mentions: [target] })
  }

  if (Core.owner.isOwner(target, conn)) {
    return conn.reply(m.chat, '🛡️ لا يمكن إنذار مطور البوت.', m)
  }

  targetUser.warn = (targetUser.warn || 0) + 1
  Core.db.write?.()

  if (targetUser.warn >= 3) {
    targetUser.warn = 0
    Core.db.write?.()
    await conn.reply(m.chat, `⚠️ وصل @${target.split('@')[0]} إلى *3/3 إنذارات* وسيتم طرده!`, m, { mentions: [target] })
    if (isBotAdmin) {
      await conn.groupParticipantsUpdate(m.chat, [target], 'remove').catch(() => {})
    }
    return
  }

  return conn.reply(m.chat, `⚠️ تم توجيه إنذار إلى @${target.split('@')[0]}.\nالإنذارات: *${targetUser.warn}/3*`, m, { mentions: [target] })
}

handler.help = ['انذار', 'حذف_انذار']
handler.tags = ['group']
handler.command = ['انذار', 'تحذير', 'warn', 'حذف_انذار', 'الغاء_انذار', 'unwarn']
handler.group = true
handler.admin = true

export default handler
