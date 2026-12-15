import axios from 'axios'

let handler = async (m, { conn, text, usedPrefix, command }) => {
  const url = (text || m.quoted?.text || '').trim()
  if (!/^https?:\/\/\S+/i.test(url)) {
    return conn.reply(m.chat, `📌 أرسل رابطاً صحيحاً لاختصاره:\n*${usedPrefix}${command} https://example.com/very/long/url*`, m)
  }

  await m.react('🔗').catch(() => {})
  try {
    const { data } = await axios.get(`https://tinyurl.com/api-create.php?url=${encodeURIComponent(url)}`, {
      timeout: 15000
    })
    const shortUrl = String(data || '').trim()
    if (!shortUrl.startsWith('http')) throw new Error('استجابة غير صالحة')

    return conn.sendButtons(m.chat, {
      title: '🔗 تم اختصار الرابط',
      body: `• الرابط المختصر:\n${shortUrl}`,
      footer: global.botname,
      quoted: m.fakeObj,
      buttons: [
        { type: 'copy', text: '📋 نسخ الرابط', copy: shortUrl },
        { type: 'url', text: '🌐 فتح الرابط', url: shortUrl }
      ]
    })
  } catch (err) {
    return conn.reply(m.chat, `❌ فشل اختصار الرابط: ${err.message}`, m)
  }
}

handler.help = ['اختصار']
handler.tags = ['tools']
handler.command = ['اختصار', 'short', 'tinyurl']
handler.cooldown = 3

export default handler
