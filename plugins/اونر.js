let handler = async (m, { conn, usedPrefix, settings, Core }) => {
  const ownersCount = Core.owner.getAllOwners().length
  const premsCount = Core.owner.getAllPrems().length
  const subCount = Core.subbot?.listActiveSubBots?.().length || 0

  return conn.sendList(m.chat, {
    title: `👑 مركز تحكم المطور - ${global.botname}`,
    text: [
      `أهلاً بك يا مطور *${m.pushName}* ⚡`,
      `• الأونرز: *${ownersCount}* | المميزين: *${premsCount}*`,
      `• البوتات الفرعية: *${subCount}*`,
      `• الوضع الحالي: *${settings.selfMode ? 'خاص 🔒' : 'عام 🌐'}*`
    ].join('\n'),
    footer: global.botname,
    buttonText: '👑 فتح أدوات المطور',
    quoted: m.fakeObj,
    sections: [
      {
        title: '⚙️ التحكم السريع بالنظام',
        rows: [
          { title: '🎛️ لوحة الإعدادات والموانع', description: 'إدارة كل الموانع والترحيب والردود', id: `${usedPrefix}اعدادات` },
          { title: '🤖 إدارة البوتات الفرعية', description: 'التحكم في التنصيبات والجلسات', id: `${usedPrefix}ادارة_التنصيب` },
          { title: '📦 إدارة البلوقنات', description: 'عرض، إضافة، أو حذف الإضافات', id: `${usedPrefix}بلوقن لست` },
          { title: '🖥️ إحصائيات السيرفر', description: 'الذاكرة، المعالج، وعدد الرسائل', id: `${usedPrefix}سيرفر` },
          { title: settings.selfMode ? '🌐 تحويل للوضع العام' : '🔒 تحويل للوضع الخاص', description: 'تغيير وضع استجابة البوت', id: `${usedPrefix}${settings.selfMode ? 'عام' : 'خاص'}` },
          { title: '💾 نسخة احتياطية لقاعدة البيانات', description: 'إرسال ملف database.json هنا', id: `${usedPrefix}نسخة_احتياطية` },
          { title: '🔄 إعادة تشغيل البوت', description: 'حفظ البيانات وإعادة التشغيل', id: `${usedPrefix}ريستارت` }
        ]
      },
      {
        title: '👥 إدارة الصلاحيات والحظر',
        rows: [
          { title: '👑 قائمة الأونرز', description: 'عرض جميع أرقام المطورين', id: `${usedPrefix}الاونرز` },
          { title: '💬 قائمة الردود التلقائية', description: 'عرض وإدارة الردود التلقائية', id: `${usedPrefix}الردود` }
        ]
      }
    ]
  })
}

handler.help = ['اونر']
handler.tags = ['owner']
handler.command = ['اونر', 'المطور', 'ownerpanel']
handler.owner = true

export default handler
