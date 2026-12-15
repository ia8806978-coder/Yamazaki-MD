import axios from 'axios'

const BANNER_URL = 'https://files.catbox.moe/kn077l.jpg'

const STYLES = {
  انمي: { suffix: 'anime style, studio ghibli, detailed anime art', emoji: '🌸' },
  كرتون: { suffix: 'cartoon style, pixar 3d animation, vibrant colors', emoji: '🎨' },
  زيتي: { suffix: 'oil painting, classical art, rich textures', emoji: '🖼️' },
  رصاص: { suffix: 'pencil sketch, black and white, detailed drawing', emoji: '✏️' },
  ثلاثي: { suffix: '3D render, hyperrealistic, octane render, unreal engine', emoji: '🎭' },
  فانتازيا: { suffix: 'fantasy art, magical, epic concept art', emoji: '🔮' },
  سايبر: { suffix: 'cyberpunk, neon lights, futuristic dark atmosphere', emoji: '🌆' },
  واقعي: { suffix: 'photorealistic, 8k uhd, cinematic lighting, DSLR', emoji: '📷' }
}

const artSessions = new Map()

let handler = async (m, { conn, text, usedPrefix, command }) => {
  const input = text?.trim()
  if (!input) {
    return conn.reply(
      m.chat,
      `🎨 *الرسم بالذكاء الاصطناعي*\n\nاكتب وصف الصورة المطلوبة، مثال:\n*${usedPrefix}${command} قطة لطيفة في حديقة*\n\nأو حدد الأستايل مباشرة:\n*${usedPrefix}${command} انمي محارب ساموراي تحت المطر*`,
      m
    )
  }

  const parts = input.split(/\s+/)
  const firstWord = parts[0].toLowerCase()
  const style = STYLES[firstWord]

  if (!style) {
    artSessions.set(m.sender, { prompt: input, time: Date.now() })
    setTimeout(() => artSessions.delete(m.sender), 300000)

    const rows = Object.entries(STYLES).map(([key, val]) => ({
      title: `${val.emoji} ${key}`,
      description: val.suffix.slice(0, 45),
      id: `${usedPrefix}${command} ${key} _confirm`
    }))

    try {
      return await conn.sendMessage(
        m.chat,
        {
          image: { url: BANNER_URL },
          caption: `🎨 *اختر أستايل الرسم*\n\n📝 *الوصف:* ${input.slice(0, 60)}${input.length > 60 ? '...' : ''}\n\nاختر النمط من القائمة بالأسفل:`,
          footer: global.botname,
          interactiveButtons: [
            {
              name: 'single_select',
              buttonParamsJson: JSON.stringify({
                title: '🖌️ أستايلات الرسم',
                sections: [{ title: 'اختر النمط المناسب', rows }]
              })
            }
          ]
        },
        { quoted: m.fakeObj || m }
      )
    } catch {
      // إذا فشل التفاعلي يرسم مباشرة بالنمط الواقعي
    }
  }

  let prompt = input
  let chosenStyle = style || STYLES.واقعي
  let styleName = style ? firstWord : 'واقعي'

  if (style && parts[1] === '_confirm') {
    const session = artSessions.get(m.sender)
    if (!session || Date.now() - session.time > 300000) {
      artSessions.delete(m.sender)
      return conn.reply(m.chat, `⏰ انتهت الجلسة، أعد كتابة:\n*${usedPrefix}${command} <الوصف>*`, m)
    }
    prompt = session.prompt
    artSessions.delete(m.sender)
  } else if (style) {
    prompt = parts.slice(1).join(' ').trim()
    if (!prompt) {
      return conn.reply(m.chat, `⚠️ اكتب الوصف بعد الأستايل، مثال:\n*${usedPrefix}${command} ${firstWord} قلعة مضيئة*`, m)
    }
  }

  await m.react('🎨').catch(() => {})
  try {
    let englishPrompt = prompt
    try {
      const trRes = await axios.get(
        `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=en&dt=t&q=${encodeURIComponent(prompt)}`,
        { timeout: 8000 }
      )
      const translated = trRes.data?.[0]?.map((x) => x?.[0]).filter(Boolean).join('')
      if (translated) englishPrompt = translated
    } catch {}

    const fullPrompt = `${englishPrompt}, ${chosenStyle.suffix}, high quality, highly detailed`
    const imageUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(fullPrompt)}?width=1024&height=1024&nologo=true&enhance=true`

    const imgRes = await axios.get(imageUrl, {
      responseType: 'arraybuffer',
      timeout: 90000,
      headers: { 'User-Agent': 'Mozilla/5.0' }
    })
    const buf = Buffer.from(imgRes.data)
    if (buf.length < 4000) throw new Error('تعذر توليد الصورة، جرب وصفاً آخر')

    await conn.sendMessage(
      m.chat,
      {
        image: buf,
        caption: `${chosenStyle.emoji} *تم الرسم بالذكاء الاصطناعي*\n📝 *الوصف:* ${prompt}\n🖌️ *الأستايل:* ${styleName}\n✦ *${global.botname}*`
      },
      { quoted: m.fakeObj || m }
    )
    await m.react('✅').catch(() => {})
  } catch (err) {
    await m.react('❌').catch(() => {})
    return conn.reply(m.chat, `❌ فشل توليد الصورة: ${err.message}`, m)
  }
}

handler.help = ['ارسم <وصف>']
handler.tags = ['ai']
handler.command = ['ارسم', 'تخيل', 'draw', 'imagine', 'art']
handler.cooldown = 10

export default handler
