let handler = async (m, { conn, usedPrefix, user }) => {
  try {
    return await conn.sendCarousel(m.chat, {
      text: `🎮 *مركز ألعاب ${global.botname}*\nاسحب البطاقات لاختيار لعبتك المفضلة!`,
      footer: `رصيدك: ${user.exp} XP | المستوى: ${user.level}`,
      quoted: m.fakeObj,
      cards: [
        {
          title: '🧮 تحدي الرياضيات',
          subtitle: 'سرعة بديهة خلال 45 ثانية',
          body: 'احسب ناتج العملية الحسابية واختر الإجابة الصحيحة لتربح 350 XP.',
          image: global.banner,
          buttons: [{ type: 'reply', text: '▶️ ابدأ الرياضيات', id: `${usedPrefix}رياضيات` }]
        },
        {
          title: '🔤 ترتيب الحروف',
          subtitle: 'ذكاء لغوي خلال 45 ثانية',
          body: 'رتب الحروف المبعثرة لتكتشف الكلمة الصحيحة وتربح 350 XP.',
          image: global.icono || global.banner,
          buttons: [{ type: 'reply', text: '▶️ ابدأ الترتيب', id: `${usedPrefix}ترتيب` }]
        },
        {
          title: '🧠 سؤال وجواب',
          subtitle: 'معلومات عامة وتقنية',
          body: 'أجب على السؤال الثقافي أو البرمجي من بين 4 خيارات.',
          image: global.banner,
          buttons: [{ type: 'reply', text: '▶️ ابدأ سؤال', id: `${usedPrefix}سؤال` }]
        },
        {
          title: '👁️ خمن العين',
          subtitle: 'تحدي شخصيات الأنمي',
          body: 'تعرّف على صاحب العين من الصورة خلال 60 ثانية.',
          image: global.icono || global.banner,
          buttons: [{ type: 'reply', text: '▶️ ابدأ عين', id: `${usedPrefix}عين` }]
        }
      ]
    })
  } catch {
    return conn.sendButtons(m.chat, {
      title: `🎮 مركز ألعاب ${global.botname}`,
      body: 'اختر اللعبة التي تريد بدءها الآن:',
      footer: `رصيدك: ${user.exp} XP | المستوى: ${user.level}`,
      quoted: m.fakeObj,
      buttons: [
        { type: 'reply', text: '🧮 رياضيات', id: `${usedPrefix}رياضيات` },
        { type: 'reply', text: '🔤 ترتيب', id: `${usedPrefix}ترتيب` },
        { type: 'reply', text: '🧠 سؤال', id: `${usedPrefix}سؤال` },
        { type: 'reply', text: '🏆 المتصدرين', id: `${usedPrefix}توب` }
      ]
    })
  }
}

handler.help = ['العاب']
handler.tags = ['games']
handler.command = ['العاب', 'games']

export default handler
