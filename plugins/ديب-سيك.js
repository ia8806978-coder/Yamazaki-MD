import { askAiWithFallback } from '../core/apiClient.js'

const API_URL = 'https://api.nezuko-wa.web.id/api/ai/deep-seek'

let handler = async (m, { conn, text, usedPrefix, command }) => {
  const prompt = text?.trim() || m.quoted?.text?.trim()
  if (!prompt) {
    return conn.reply(m.chat, `📌 اكتب سؤالك لـ DeepSeek:\n*${usedPrefix}${command} اكتب كود بايثون لترتيب قائمة*`, m)
  }

  await m.react('⏳').catch(() => {})
  try {
    const reply = await askAiWithFallback({
      endpoint: API_URL,
      method: 'GET',
      params: { prompt },
      prompt,
      systemRole: 'أنت DeepSeek، خبير برمجة وتحليل منطقي تجيب بالعربية بأكواد نظيفة ومباشرة.'
    })
    await m.react('✅').catch(() => {})
    return conn.reply(m.chat, `🐋 *DeepSeek AI:*\n\n${reply}`, m)
  } catch (err) {
    await m.react('❌').catch(() => {})
    return conn.reply(m.chat, `❌ تعذر الحصول على رد: ${err.message}`, m)
  }
}

handler.help = ['ديب_سيك']
handler.tags = ['ai']
handler.command = ['ديب_سيك', 'deepseek', 'ديب']
handler.cooldown = 4

export default handler