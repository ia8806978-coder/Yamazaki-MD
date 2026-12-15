let handler = async (m, { conn, args, usedPrefix, command, isOwner, isAdmin, isGroup, settings, chat, Core }) => {
  const sm = Core.settingsManager

  // 1) Interactive toggle via list/button: .اعدادات تبديل <key>
  if (args[0] === 'تبديل' && args[1]) {
    const feature = sm.findFeature(args[1])
    if (!feature) return conn.reply(m.chat, '⚠️ الإعداد غير موجود.', m)

    if (feature.scope === 'global' && !isOwner) {
      return conn.reply(m.chat, '👑 هذا الإعداد عام ومخصص *للمالك (Owner)* فقط.', m)
    }
    if (feature.scope === 'group') {
      if (!isGroup) return conn.reply(m.chat, '👥 هذا الإعداد يعمل داخل المجموعات فقط.', m)
      if (!isAdmin && !isOwner) return conn.reply(m.chat, '⚔️ هذا الإعداد يتطلب صلاحية *مشرف المجموعة*.', m)
    }

    const currentVal = feature.get(settings, chat)
    const nextVal = sm.applyFeatureChange(feature, !currentVal, settings, chat)
    return conn.reply(
      m.chat,
      `${nextVal ? '✅' : '❌'} تم *${nextVal ? 'تشغيل' : 'إيقاف'}* \`${feature.label}\` بنجاح.`,
      m
    )
  }

  // 2) Direct command: .اعدادات مانع بوتات شغل / وقف
  if (args.length >= 2) {
    const lastToken = args[args.length - 1]
    const actionVal = sm.parseAction(lastToken)

    if (actionVal !== null) {
      const featureQuery = args.slice(0, -1).join(' ')
      const feature = sm.findFeature(featureQuery)
      if (!feature) {
        return conn.reply(
          m.chat,
          `⚠️ لم أتعرف على الميزة: \`${featureQuery}\`\nاكتب *${usedPrefix}${command}* لعرض جميع الموانع والإعدادات المتاحة.`,
          m
        )
      }

      if (feature.scope === 'global' && !isOwner) {
        return conn.reply(m.chat, '👑 تعديل الإعدادات العامة مخصص *للمالك (Owner)* فقط.', m)
      }
      if (feature.scope === 'group') {
        if (!isGroup) return conn.reply(m.chat, '👥 هذا الإعداد يعمل داخل *المجموعات* فقط.', m)
        if (!isAdmin && !isOwner) return conn.reply(m.chat, '⚔️ تعديل إعدادات المجموعة يتطلب صلاحية *مشرف*.', m)
      }

      const finalVal = sm.applyFeatureChange(feature, actionVal, settings, chat)
      return conn.reply(
        m.chat,
        `${finalVal ? '✅' : '❌'} تم *${finalVal ? 'تشغيل' : 'إيقاف'}* \`${feature.label}\`.`,
        m
      )
    }
  }

  // 3) Single feature info or toggle help: .اعدادات مانع بوتات
  if (args.length >= 1) {
    const feature = sm.findFeature(args.join(' '))
    if (feature) {
      const state = feature.get(settings, chat)
      return conn.sendButtons(m.chat, {
        title: `⚙️ ${feature.label}`,
        body: `${feature.description}\n\n• الحالة الحالية: *${state ? 'شغال ✅' : 'متوقف ❌'}*\n• الأمر السريع:\n\`${usedPrefix}${command} ${feature.aliases[0]} ${state ? 'وقف' : 'شغل'}\``,
        footer: global.botname,
        quoted: m.fakeObj,
        buttons: [
          {
            type: 'reply',
            text: state ? '❌ إيقاف الآن' : '✅ تشغيل الآن',
            id: `${usedPrefix}${command} تبديل ${feature.key}`
          },
          { type: 'reply', text: '📋 كل الإعدادات', id: `${usedPrefix}${command}` }
        ]
      })
    }
  }

  // 4) Full Interactive Control Panel
  const globalFeatures = sm.FEATURE_CATALOG.filter(f => f.scope === 'global')
  const groupFeatures = sm.FEATURE_CATALOG.filter(f => f.scope === 'group')

  const statusLines = [
    '🌐 *الإعدادات العامة (للمالك):*',
    ...globalFeatures.map(f => `${f.get(settings, chat) ? '✅' : '❌'} *${f.label}*`),
    ''
  ]

  if (isGroup) {
    statusLines.push(
      '👥 *إعدادات هذه المجموعة:*',
      ...groupFeatures.map(f => `${f.get(settings, chat) ? '✅' : '❌'} *${f.label}*`),
      ''
    )
  }

  statusLines.push(`💡 مثال سريع: \`${usedPrefix}${command} مانع بوتات شغل\` أو \`وقف\``)

  const sections = []
  if (isOwner) {
    sections.push({
      title: '🌐 الإعدادات والموانع العامة',
      rows: globalFeatures.map(f => {
        const on = f.get(settings, chat)
        return {
          title: `${on ? '✅' : '❌'} ${f.label}`,
          description: `${on ? 'اضغط للإيقاف' : 'اضغط للتشغيل'} — ${f.description}`,
          id: `${usedPrefix}${command} تبديل ${f.key}`
        }
      })
    })
  }

  if (isGroup && (isAdmin || isOwner)) {
    sections.push({
      title: '👥 إعدادات وموانع المجموعة',
      rows: groupFeatures.map(f => {
        const on = f.get(settings, chat)
        return {
          title: `${on ? '✅' : '❌'} ${f.label}`,
          description: `${on ? 'اضغط للإيقاف' : 'اضغط للتشغيل'} — ${f.description}`,
          id: `${usedPrefix}${command} تبديل ${f.key}`
        }
      })
    })
  }

  if (!sections.length) {
    return conn.reply(m.chat, statusLines.join('\n'), m)
  }

  return conn.sendList(m.chat, {
    title: `⚙️ لوحة تحكم ${global.botname}`,
    text: statusLines.join('\n'),
    footer: 'اختر أي مانع أو ميزة لتشغيلها أو إيقافها فوراً',
    buttonText: '🎛️ فتح لوحة الإعدادات',
    sections,
    quoted: m.fakeObj
  })
}

handler.help = ['اعدادات', 'الموانع']
handler.tags = ['owner', 'group']
handler.command = /^(اعدادات|الإعدادات|الموانع|settings|config)$/i

export default handler
