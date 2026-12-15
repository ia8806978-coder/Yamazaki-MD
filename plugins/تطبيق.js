import axios from 'axios'

let handler = async (m, { conn, text, usedPrefix, command }) => {
  const input = text?.trim()
  if (!input) {
    return conn.reply(
      m.chat,
      `📱 *بحث وتحميل تطبيقات APK*\n\nمثال:\n*${usedPrefix}${command} whatsapp*`,
      m
    )
  }

  await m.react('⏳').catch(() => {})
  try {
    if (input.startsWith('dl ')) {
      const pkg = input.slice(3).trim()
      const { data } = await axios.get('https://ws75.aptoide.com/api/7/app/getMeta', {
        params: { package_name: pkg },
        timeout: 15000
      })
      const app = data?.nodes?.meta?.data
      if (!app?.file?.path) throw new Error('تعذر العثور على رابط التحميل المباشر')

      const sizeMB = ((app.file?.filesize || 0) / (1024 * 1024)).toFixed(1)
      if (Number(sizeMB) > 120) {
        return conn.reply(
          m.chat,
          `⚠️ حجم التطبيق كبير (${sizeMB} MB) ولا يمكن إرساله مباشرة عبر واتساب.\n🔗 رابط التحميل:\n${app.file.path}`,
          m
        )
      }

      await conn.sendMessage(
        m.chat,
        {
          document: { url: app.file.path },
          mimetype: 'application/vnd.android.package-archive',
          fileName: `${app.name || pkg}.apk`,
          caption: `📱 *${app.name}*\n📦 الإصدار: ${app.file?.vername || '-'}\n💾 الحجم: ${sizeMB} MB\n✦ *${global.botname}*`
        },
        { quoted: m.fakeObj || m }
      )
      await m.react('✅').catch(() => {})
      return
    }

    const { data } = await axios.get('https://ws75.aptoide.com/api/7/apps/search', {
      params: { query: input, limit: 8 },
      timeout: 12000
    })

    const list = data?.datalist?.list || []
    if (!list.length) {
      await m.react('❌').catch(() => {})
      return conn.reply(m.chat, `❗ لم يتم العثور على تطبيقات مطابقة لـ "${input}".`, m)
    }

    const rows = list.map((app) => ({
      title: `📲 ${app.name}`.slice(0, 24),
      description: `${((app.size || 0) / (1024 * 1024)).toFixed(1)} MB • ${app.package}`.slice(0, 72),
      id: `${usedPrefix}${command} dl ${app.package}`
    }))

    try {
      await conn.sendMessage(
        m.chat,
        {
          text: `📱 *نتائج البحث عن:* ${input}\nاختر التطبيق لتحميله بصيغة APK:`,
          footer: global.botname,
          interactiveButtons: [
            {
              name: 'single_select',
              buttonParamsJson: JSON.stringify({
                title: '📥 اختر التطبيق',
                sections: [{ title: 'التطبيقات المتاحة', rows }]
              })
            }
          ]
        },
        { quoted: m.fakeObj || m }
      )
    } catch {
      const txt = list
        .map((a, i) => `${i + 1}. *${a.name}* (${((a.size || 0) / (1024 * 1024)).toFixed(1)} MB)\n   📥 ${usedPrefix}${command} dl ${a.package}`)
        .join('\n')
      await conn.reply(m.chat, `📱 *نتائج البحث:*\n\n${txt}`, m)
    }
    await m.react('✅').catch(() => {})
  } catch (err) {
    await m.react('❌').catch(() => {})
    return conn.reply(m.chat, `❌ تعذر جلب التطبيق: ${err.message}`, m)
  }
}

handler.help = ['تطبيق <اسم التطبيق>']
handler.tags = ['download']
handler.command = ['تطبيق', 'تطبيقات', 'apk', 'aptoide']
handler.cooldown = 6

export default handler
