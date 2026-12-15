import fs from 'fs'
import path from 'path'

const PLUGINS_ROOT = path.resolve(process.cwd(), 'plugins')

function collectPlugins(dir = PLUGINS_ROOT, base = PLUGINS_ROOT) {
  if (!fs.existsSync(dir)) return []
  const list = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      list.push(...collectPlugins(full, base))
    } else if (entry.isFile() && entry.name.endsWith('.js')) {
      list.push(path.relative(base, full).split(path.sep).join('/'))
    }
  }
  return list.sort()
}

function findPlugin(query, allFiles) {
  const clean = String(query || '').replace(/\.js$/i, '').trim().toLowerCase().replace(/\s+/g, '-')
  if (!clean) return null
  return (
    allFiles.find(f => f.toLowerCase() === `${clean}.js`) ||
    allFiles.find(f => path.basename(f).toLowerCase() === `${clean}.js`) ||
    allFiles.find(f => f.replace(/-/g, '_').toLowerCase() === `${clean.replace(/-/g, '_')}.js`) ||
    allFiles.find(f => f.toLowerCase().includes(clean)) ||
    null
  )
}

let handler = async (m, { conn, args, usedPrefix }) => {
  const action = (args[0] || '').toLowerCase()
  const allFiles = collectPlugins()

  if (/^(عرض|show|get)$/i.test(action)) {
    const nameArg = args.slice(1).join(' ').trim()
    if (!nameArg) return conn.reply(m.chat, `📄 *عرض بلوقن*\n📌 *الاستخدام:* ${usedPrefix}بلوقن عرض <اسم>`, m)

    const found = findPlugin(nameArg, allFiles)
    if (!found) {
      await m.react('❌').catch(() => {})
      return conn.reply(m.chat, `❌ الملف "${nameArg}" غير موجود.\n💡 جرب *${usedPrefix}بلوقن لست*`, m)
    }

    const code = fs.readFileSync(path.join(PLUGINS_ROOT, found), 'utf8')
    await m.react('📄').catch(() => {})

    try {
      return await conn.sendRich(m.chat, (rich) => {
        rich
          .setTitle(`📄 ${found}`)
          .addText(`الحجم: *${(code.length / 1024).toFixed(2)} KB* | الأسطر: *${code.split('\n').length}*`)
          .addCode('javascript', code.slice(0, 3500))
      }, { quoted: m.fakeObj })
    } catch {
      return conn.sendButtons(m.chat, {
        title: `📄 ${found}`,
        body: `الحجم: ${(code.length / 1024).toFixed(2)} KB | الأسطر: ${code.split('\n').length}`,
        footer: global.botname,
        quoted: m.fakeObj,
        buttons: [{ type: 'copy', text: '📋 نسخ الكود', copy: code }]
      })
    }
  }

  if (/^(لست|list)$/i.test(action)) {
    if (!allFiles.length) return conn.reply(m.chat, '📂 لا توجد بلوقنات حالياً.', m)
    const lines = [
      `📦 *قائمة البلوقنات (${allFiles.length})*`,
      '',
      ...allFiles.map((f, i) => `${i + 1}. \`${f.replace(/\.js$/, '')}\``)
    ]
    await m.react('📦').catch(() => {})
    return conn.reply(m.chat, lines.join('\n'), m)
  }

  if (/^(حذف|delete|del|remove)$/i.test(action)) {
    const nameArg = args.slice(1).join(' ').trim()
    if (!nameArg) return conn.reply(m.chat, `🗑️ *الاستخدام:* ${usedPrefix}بلوقن حذف <اسم>`, m)

    const found = findPlugin(nameArg, allFiles)
    if (!found) return conn.reply(m.chat, `❌ الملف "${nameArg}" غير موجود.`, m)

    const fullPath = path.resolve(PLUGINS_ROOT, found)
    if (!fullPath.startsWith(PLUGINS_ROOT + path.sep)) {
      return conn.reply(m.chat, '❌ مسار غير مصرح به.', m)
    }

    const sizeKB = (fs.statSync(fullPath).size / 1024).toFixed(2)
    fs.unlinkSync(fullPath)
    await m.react('🗑️').catch(() => {})
    return conn.reply(m.chat, `🗑️ تم حذف \`${found}\` (${sizeKB} KB) بنجاح.`, m)
  }

  if (/^(اضف|اضافه|اضافة|add)$/i.test(action)) {
    if (process.env.ENABLE_WA_PLUGIN_WRITE !== 'true') {
      return conn.reply(
        m.chat,
        '🔒 *الحماية الأمنية مفعّلة:* تم تعطيل كتابة أو حقن الإضافات من داخل واتساب.\n💡 لإضافة بلوقن جديد، ارفعه مباشرة إلى مجلد `plugins/` على الخادم أو عبر Git.',
        m
      )
    }

    if (!m.quoted || !m.quoted.text) {
      return conn.reply(m.chat, '❌ رد على كود البلوقن لإضافته.', m)
    }
    if (m.quoted.text.length > 100 * 1024) {
      return conn.reply(m.chat, '❌ حجم الكود يتجاوز الحد المسموح (100 KB).', m)
    }

    const rawName = path.basename((args.slice(1).join(' ').trim() || `plugin_${Date.now()}`).replace(/\.js$/i, '').replace(/[^\w\u0600-\u06FF-]/g, '-'))
    const targetPath = path.resolve(PLUGINS_ROOT, `${rawName}.js`)
    if (!targetPath.startsWith(PLUGINS_ROOT + path.sep)) {
      return conn.reply(m.chat, '❌ اسم الملف غير صالح.', m)
    }

    fs.writeFileSync(targetPath, m.quoted.text, 'utf8')
    await m.react('✅').catch(() => {})
    return conn.reply(m.chat, `✅ تم إضافة \`${rawName}.js\` (${m.quoted.text.split('\n').length} سطر).`, m)
  }

  return conn.reply(
    m.chat,
    [
      `📦 *إدارة البلوقنات - ${global.botname}*`,
      '',
      `• *${usedPrefix}بلوقن لست* — عرض كل البلوقنات`,
      `• *${usedPrefix}بلوقن عرض <اسم>* — عرض كود البلوقن`,
      `• *${usedPrefix}بلوقن حذف <اسم>* — حذف بلوقن`
    ].join('\n'),
    m
  )
}

handler.help = ['بلوقن لست', 'بلوقن عرض', 'بلوقن حذف']
handler.tags = ['owner']
handler.command = /^(بلوقن|plugin|plugins)$/i
handler.rowner = true

export default handler
