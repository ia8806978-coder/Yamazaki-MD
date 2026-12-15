import { askAiWithFallback } from '../core/apiClient.js'

const API_URL = 'https://api.nezuko-wa.web.id/api/ai/cloud-ai'

let handler = async (m, { conn, text, usedPrefix, command }) => {
  const prompt = text?.trim() || m.quoted?.text?.trim()
  if (!prompt) {
    return conn.reply(m.chat, `📌 اكتب سؤالك للبحث الذكي:\n*${usedPrefix}${command} آخر أخبار التقنية اليوم*`, m)
  }

  await m.react('⏳').catch(() => {})
  try {
    const reply = await askAiWithFallback({
      endpoint: API_URL,
      method: 'GET',
      params: { prompt, webSearch: 'true', chatId: m.sender },
      prompt,
      systemRole: 'أنت مساعد ذكي ومفيد تجيب بالعربية بوضوح وإيجاز.'
    })
    await m.react('✅').catch(() => {})
    return conn.reply(m.chat, `☁️ *Cloud AI:*\n\n${reply}`, m)
  } catch (err) {
    await m.react('❌').catch(() => {})
    return conn.reply(m.chat, `❌ تعذر الحصول على رد: ${err.message}`, m)
  }
}

handler.help = ['ذكاء']
handler.tags = ['ai']
handler.command = ['ذكاء', 'ai', 'cloudai', 'اسال']
handler.cooldown = 4

export default handler