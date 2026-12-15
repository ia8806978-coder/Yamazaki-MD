import fs from 'fs'
import path from 'path'

let handler = async (m, { conn, Core }) => {
  Core.db.write?.()
  const dbPath = path.join(process.cwd(), 'database', 'database.json')
  if (!fs.existsSync(dbPath)) {
    return conn.reply(m.chat, '⚠️ ملف قاعدة البيانات غير موجود حالياً.', m)
  }

  const backupDir = path.join(process.cwd(), 'database', 'backups')
  fs.mkdirSync(backupDir, { recursive: true, mode: 0o700 })

  const stamp = new Date().toISOString().replace(/[:.]/g, '-')
  const backupFile = `yamazaki-backup-${stamp}.json`
  const backupPath = path.join(backupDir, backupFile)

  fs.copyFileSync(dbPath, backupPath)
  try { fs.chmodSync(backupPath, 0o600) } catch {}

  const stats = fs.statSync(backupPath)
  const sizeKB = (stats.size / 1024).toFixed(1)
  const usersCount = Object.keys(Core.db.data?.users || {}).length
  const chatsCount = Object.keys(Core.db.data?.chats || {}).length

  await m.react('🔒').catch(() => {})
  return conn.reply(
    m.chat,
    [
      `🔒 *تم إنشاء نسخة احتياطية محلية آمنة*`,
      `────────────────────`,
      `📄 *الملف:* \`database/backups/${backupFile}\``,
      `💾 *الحجم:* ${sizeKB} KB`,
      `👥 *المستخدمون:* ${usersCount} | *المجموعات:* ${chatsCount}`,
      `🛡️ *الأمان:* حُفظت محلياً بصلاحية \`0600\` دون إرسالها عبر الشبكة.`
    ].join('\n'),
    m
  )
}

handler.help = ['نسخة_احتياطية']
handler.tags = ['owner']
handler.command = ['نسخة_احتياطية', 'backup']
handler.rowner = true

export default handler
