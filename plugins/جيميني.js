import { askAiWithFallback } from '../core/apiClient.js'

const API_URL = 'https://api.nezuko-wa.web.id/api/ai/gemini-chat'

let handler = async (m, { conn, text, usedPrefix, command }) => {
  const prompt = text?.trim() || m.quoted?.text?.trim()
  if (!prompt) {
    return conn.reply(m.chat, `📌 اكتب سؤالك لـ Gemini:\n*${usedPrefix}${command} ما هي أفضل خطة لتعلم البرمجة؟*`, m)
  }

  await m.react('⏳').catch(() => {})
  try {
    const reply = await askAiWithFallback({
      endpoint: API_URL,
      method: 'POST',
      body: { prompt, lang: 'ar' },
      prompt,
      systemRole: 'أنت Gemini، مساعد ذكي ومتعاون تجيب بالعربية بأسلوب واضح ومنظم.'
    })
    await m.react('✅').catch(() => {})
    return conn.reply(m.chat, `✨ *Gemini AI:*\n\n${reply}`, m)
  } catch (err) {
    await m.react('❌').catch(() => {})
    return conn.reply(m.chat, `❌ تعذر الحصول على رد: ${err.message}`, m)
  }
}

handler.help = ['جيميني']
handler.tags = ['ai']
handler.command = ['جيميني', 'gemini', 'جميني']
handler.cooldown = 4

export default handler