import { apiPostFile, pickBestMedia, downloadBuffer } from '../core/apiClient.js'

const API_URL = 'https://api.nezuko-wa.web.id/api/tools/remove-bg'

let handler = async (m, { conn }) => {
  const q = m.quoted || m
  const mime = (q.msg || q).mimetype || q.mtype || ''
  if (!/image/.test(mime)) {
    return conn.reply(m.chat, '📌 قم بالرد على *صورة* أو أرسلها مع الأمر لإزالة خلفيتها.', m)
  }

  await m.react('⏳').catch(() => {})
  try {
    const imgBuf = await q.download()
    const data = await apiPostFile(API_URL, imgBuf, 'image.png')
    const outUrl = pickBestMedia(data, 'image')
    if (!outUrl) throw new Error('لم يتم إرجاع الصورة بدون خلفية')

    const outBuf = await downloadBuffer(outUrl)
    await m.react('✅').catch(() => {})
    return conn.sendMessage(
      m.chat,
      { image: outBuf, caption: `🪄 تمت إزالة الخلفية بنجاح بواسطة *${global.botname}*` },
      { quoted: m.fakeObj }
    )
  } catch (err) {
    await m.react('❌').catch(() => {})
    return conn.reply(m.chat, `❌ فشلت إزالة الخلفية: ${err.message}`, m)
  }
}

handler.help = ['ازالة_خلفية']
handler.tags = ['tools']
handler.command = ['ازالة_خلفية', 'تتفريغ', 'removebg', 'nobg']
handler.cooldown = 6

export default handler