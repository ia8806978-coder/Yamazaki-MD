import { askAiWithFallback } from '../core/apiClient.js'

const API_URL = 'https://api.nezuko-wa.web.id/api/ai/Qwen-7B'

let handler = async (m, { conn, text, usedPrefix, command }) => {
  const prompt = text?.trim() || m.quoted?.text?.trim()
  if (!prompt) {
    return conn.reply(m.chat, `📌 اكتب سؤالك لـ Qwen-7B:\n*${usedPrefix}${command} لخص فوائد القراءة*`, m)
  }

  await m.react('⏳').catch(() => {})
  try {
    const reply = await askAiWithFallback({
      endpoint: API_URL,
      method: 'POST',
      body: { prompt, lang: 'ar' },
      prompt,
      systemRole: 'أنت Qwen، مساعد ذكي سريع وواضح تجيب بالعربية.'
    })
    await m.react('✅').catch(() => {})
    return conn.reply(m.chat, `🤖 *Qwen-7B:*\n\n${reply}`, m)
  } catch (err) {
    await m.react('❌').catch(() => {})
    return conn.reply(m.chat, `❌ تعذر الحصول على رد: ${err.message}`, m)
  }
}

handler.help = ['كوين']
handler.tags = ['ai']
handler.command = ['كوين', 'qwen']
handler.cooldown = 4

export default handler