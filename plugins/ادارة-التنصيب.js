let handler = async (m, { conn, usedPrefix, settings, Core }) => {
  const sb = Core.subbot
  const sm = Core.settingsManager

  const active = sb.listActiveSubBots()
  const saved = sb.getSavedSessions()
  const blockerFeature = sm.findFeature('antiSubBot')
  const isBlocked = blockerFeature ? blockerFeature.get(settings) : false

  const lines = [
    `🤖 *إدارة نظام التنصيب - ${global.botname}*`,
    ``,
    `• حالة التنصيب: *${isBlocked ? 'ممنوع/مقفل 🔒' : 'مفتوح للجميع ✅'}*`,
    `• البوتات المتصلة الآن: *${active.length}*`,
    `• الجلسات المحفوظة: *${saved.length}*`,
    ``
  ]

  if (active.length) {
    lines.push('📡 *المتصلون حالياً:*')
    active.slice(0, 10).forEach((b, i) => {
      const mins = Math.max(1, Math.floor((Date.now() - b.startedAt) / 60000))
      lines.push(`${i + 1}. \`+${b.number}\` — ${b.name} (${mins}د | ${b.messagesHandled} رسالة)`)
    })
  } else {
    lines.push('📡 لا توجد بوتات فرعية متصلة حالياً.')
  }

  const sections = [
    {
      title: '🎛️ إجراءات إدارة التنصيب',
      rows: [
        {
          title: isBlocked ? '✅ فتح التنصيب (إلغاء المانع)' : '🔒 قفل التنصيب (تشغيل المانع)',
          description: 'تبديل حالة مانع البوتات الفرعية فوراً',
          id: `${usedPrefix}اعدادات تبديل antiSubBot`
        },
        {
          title: '🔄 تشغيل كل الجلسات المحفوظة',
          description: 'إعادة توصيل البوتات الفرعية غير المتصلة',
          id: `${usedPrefix}تشغيل_الكل`
        },
        {
          title: '🧹 تنظيف الجلسات الميتة',
          description: 'حذف الجلسات التالفة أو غير المكتملة',
          id: `${usedPrefix}تنظيف_التنصيب`
        },
        {
          title: '🛑 إيقاف جميع البوتات الفرعية',
          description: 'فصل جميع البوتات الفرعية مؤقتاً',
          id: `${usedPrefix}ايقاف_الكل`
        }
      ]
    }
  ]

  if (active.length) {
    sections.push({
      title: '🤖 إدارة البوتات المتصلة',
      rows: active.slice(0, 10).map(b => ({
        title: `🔄 إعادة تشغيل +${b.number}`,
        description: `${b.name} — اضغط لإعادة التشغيل`,
        id: `${usedPrefix}اعادة_بوت ${b.number}`
      }))
    })
  }

  return conn.sendList(m.chat, {
    title: `🎛️ إدارة التنصيبات (${active.length}/${saved.length})`,
    text: lines.join('\n'),
    footer: global.botname,
    buttonText: '⚙️ خيارات الإدارة',
    sections,
    quoted: m.fakeObj
  })
}

handler.help = ['ادارة_التنصيب']
handler.tags = ['subbot', 'owner']
handler.command = ['ادارة_التنصيب', 'إدارة_التنصيب', 'التنصيبات', 'subbots']
handler.owner = true

export default handler
