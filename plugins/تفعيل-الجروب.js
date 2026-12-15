let handler = async (m, { conn, args, command, usedPrefix, chat, Core }) => {
  const enable = command === 'تفعيل' || command === 'enable'
  const feature = (args[0] || '').toLowerCase()

  if (!feature) {
    return conn.sendButtons(m.chat, {
      title: '🛡️ إعدادات المجموعة',
      body: `• مضاد الروابط: *${chat.antiLink ? 'مفعل ✅' : 'معطل ❌'}*\n• مضاد البوتات: *${chat.antiBot ? 'مفعل ✅' : 'معطل ❌'}*\n• الترحيب: *${chat.welcome !== false ? 'مفعل ✅' : 'معطل ❌'}*\n• الردود التلقائية: *${chat.autoReply !== false ? 'مفعلة ✅' : 'معطلة ❌'}*`,
      footer: 'اختر من الأزرار لتبديل الإعداد:',
      quoted: m.fakeObj,
      buttons: [
        {
          type: 'reply',
          text: chat.antiLink ? '❌ تعطيل الروابط' : '✅ تفعيل الروابط',
          id: `${usedPrefix}${chat.antiLink ? 'تعطيل' : 'تفعيل'} روابط`
        },
        {
          type: 'reply',
          text: chat.welcome !== false ? '❌ تعطيل الترحيب' : '✅ تفعيل الترحيب',
          id: `${usedPrefix}${chat.welcome !== false ? 'تعطيل' : 'تفعيل'} ترحيب`
        },
        {
          type: 'reply',
          text: chat.antiBot ? '❌ تعطيل مانع البوتات' : '✅ تفعيل مانع البوتات',
          id: `${usedPrefix}${chat.antiBot ? 'تعطيل' : 'تفعيل'} بوتات`
        }
      ]
    })
  }

  if (['روابط', 'مضاد_روابط', 'antilink'].includes(feature)) {
    chat.antiLink = enable
    Core.db.write?.()
    return conn.reply(m.chat, `🛡️ تم *${enable ? 'تفعيل' : 'تعطيل'}* مضاد الروابط في هذه المجموعة.`, m)
  }
  if (['ترحيب', 'welcome'].includes(feature)) {
    chat.welcome = enable
    Core.db.write?.()
    return conn.reply(m.chat, `👋 تم *${enable ? 'تفعيل' : 'تعطيل'}* رسائل الترحيب والمغادرة.`, m)
  }
  if (['ردود', 'autoreply'].includes(feature)) {
    chat.autoReply = enable
    Core.db.write?.()
    return conn.reply(m.chat, `💬 تم *${enable ? 'تفعيل' : 'تعطيل'}* الردود التلقائية في هذه المجموعة.`, m)
  }
  if (['بوتات', 'مضاد_بوتات', 'antibot'].includes(feature)) {
    chat.antiBot = enable
    Core.db.write?.()
    return conn.reply(m.chat, `🤖 تم *${enable ? 'تفعيل' : 'تعطيل'}* مانع البوتات في هذه المجموعة.`, m)
  }

  return conn.reply(m.chat, `⚠️ الميزة غير معروفة. المتاح: \`روابط\`، \`ترحيب\`، \`ردود\`، \`بوتات\``, m)
}

handler.help = ['تفعيل', 'تعطيل']
handler.tags = ['group']
handler.command = ['تفعيل', 'تعطيل', 'enable', 'disable']
handler.group = true
handler.admin = true

export default handler
