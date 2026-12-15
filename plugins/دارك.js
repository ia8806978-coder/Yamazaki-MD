import { askAiWithFallback } from '../core/apiClient.js'

const API_URL = 'https://api.nezuko-wa.web.id/api/ai/dark-gpt'

let handler = async (m, { conn, text, usedPrefix, command }) => {
  const prompt = text?.trim() || m.quoted?.text?.trim()
  if (!prompt) {
    return conn.reply(m.chat, `📌 اكتب سؤالك لـ Dark-GPT:\n*${usedPrefix}${command} اشرح الذكاء الاصطناعي باختصار*`, m)
  }

  await m.react('⏳').catch(() => {})
  try {
    const reply = await askAiWithFallback({
      endpoint: API_URL,
      method: 'GET',
      params: { prompt },
      prompt,
      systemRole: 'أنت Dark-GPT، مساعد تقني صريح ومباشر تجيب بالعربية بدقة.'
    })
    await m.react('✅').catch(() => {})
    return conn.reply(m.chat, `🖤 *Dark-GPT:*\n\n${reply}`, m)
  } catch (err) {
    await m.react('❌').catch(() => {})
    return conn.reply(m.chat, `❌ تعذر الحصول على رد: ${err.message}`, m)
  }
}

handler.help = ['دارك']
handler.tags = ['ai']
handler.command = ['دارك', 'dark', 'darkgpt']
handler.cooldown = 4

export default handler