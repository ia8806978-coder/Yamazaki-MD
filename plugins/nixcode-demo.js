// plugins/nixcode-demo.js
// ✧ Yamazaki Bot — عرض تفاعلي لجميع أنواع الأزرار (NIXCODE) 🔘

import { Button, ButtonV2, Carousel } from '../core/nixcode.js'

const BANNER_URL = 'https://files.catbox.moe/kn077l.jpg'

let handler = async (m, { conn, usedPrefix }) => {
  const P = usedPrefix || '.'
  const ownerNum = String((Array.isArray(global.owner) ? global.owner[0] : global.owner) || '963937665617').replace(/\D/g, '')
  const footerText = global.textbot || `🖤 ${global.botname || 'Yamazaki Bot'} 🖤`
  const quotedObj = m.fakeObj || m

  // ═══════════════════════════════════════
  // 1️⃣ زر عادي + قائمة منسدلة + URL + Copy
  // ═══════════════════════════════════════
  await new Button(conn)
    .setTitle(`🖤 ${global.botname || 'Yamazaki Bot'}`)
    .setSubtitle('الأزرار التفاعلية')
    .setBody('اختر قسماً أو أمراً من القائمة أدناه')
    .setFooter(footerText)
    .setImage(BANNER_URL)
    .addReply('📂 الأوامر', `${P}اوامر`)
    .addReply('👤 بروفايلي', `${P}بروفايل`)
    .addUrl('👑 المطور', `https://wa.me/${ownerNum}`, true)
    .addCopy('📋 نسخ رقم المطور', ownerNum)
    .addSelection('📚 اختر القسم')
    .makeSection('الأقسام الرئيسية')
    .makeRow('💎', 'البنك والاقتصاد', 'البنك، اليومي، العمل، المتجر', `${P}بنك`)
    .makeRow('🎮', 'الألعاب والتحديات', 'لعبة عين واحزر', `${P}عين`)
    .makeRow('🛠️', 'الأدوات والرفع', 'رفع الصور بروابط دائمة', `${P}رفع`)
    .send(m.chat, { quoted: quotedObj })

  // ═══════════════════════════════════════
  // 2️⃣ أزرار عائمة (Floating)
  // ═══════════════════════════════════════
  await new ButtonV2(conn)
    .setTitle(`🖤 ${global.botname || 'Yamazaki Bot'}`)
    .setSubtitle('أزرار عائمة')
    .setBody('هذه أزرار منفصلة عن النص')
    .setFooter(footerText)
    .setThumbnail(BANNER_URL)
    .addRawButton({
      buttonText: { displayText: '📂 الأقسام' },
      buttonId: 'menu',
      type: 1,
      nativeFlowInfo: {
        name: 'single_select',
        paramsJson: JSON.stringify({
          title: 'اختر القسم',
          sections: [{
            title: 'أقسام يامازاكي',
            rows: [
              { title: '💎 البنك', description: 'إدارة حسابك والعملات', id: `${P}بنك` },
              { title: '🛒 المتجر', description: 'شراء الدرع والسيف', id: `${P}متجر` },
              { title: '🎮 الألعاب', description: 'لعبة عين التفاعلية', id: `${P}عين` }
            ]
          }]
        })
      }
    })
    .addButton('🎁 المكافأة اليومية', `${P}يومي`)
    .addButton('🧬 مستواي', `${P}لفل`)
    .send(m.chat)

  // ═══════════════════════════════════════
  // 3️⃣ كاروسيل (سلايدر)
  // ═══════════════════════════════════════
  await new Carousel(conn)
    .setBody(`🎮 خدمات ${global.botname || 'Yamazaki Bot'}`)
    .setFooter('🖤 اسحب للتصفح 🖤')
    .addCard(
      await new Button(conn)
        .setTitle('🏦 بنك يامازاكي')
        .setBody('إيداع، سحب، تحويل وبرفكس سريع')
        .setImage(BANNER_URL)
        .addReply('🏦 فتح البنك', `${P}بنك`)
        .toCard()
    )
    .addCard(
      await new Button(conn)
        .setTitle('🎮 مركز الألعاب')
        .setBody('اكسب يامازاكي كوين و XP')
        .setImage(BANNER_URL)
        .addReply('👁️ لعبة عين', `${P}عين`)
        .toCard()
    )
    .addCard(
      await new Button(conn)
        .setTitle('🛒 متجر الأدوات')
        .setBody('احمِ محفظتك بالدرع أو اشترِ سيفاً')
        .setImage(BANNER_URL)
        .addReply('🛒 فتح المتجر', `${P}متجر`)
        .toCard()
    )
    .send(m.chat, { quoted: quotedObj })
}

handler.help = ['نيوكس']
handler.tags = ['tools']
handler.command = /^(نيوكس|nixcode|demo)$/i

export default handler
