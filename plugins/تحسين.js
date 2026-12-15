import axios from 'axios'
import sharp from 'sharp'

const imageCache = new Map()

async function upscaleIloveimg(buffer, filename = 'image.jpg', multiplier = 2) {
  const pageRes = await fetch('https://www.iloveimg.com/id/tingkatkan-gambar', {
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
  })
  const html = await pageRes.text()
  const token = html.match(/"token":"([^"]+)"/)?.[1]
  const taskId = html.match(/ilovepdfConfig\.taskId\s*=\s*'([^']+)'/)?.[1]
  if (!token || !taskId) throw new Error('تعذر تهيئة خادم التحسين')

  const uploadForm = new FormData()
  uploadForm.append('name', filename)
  uploadForm.append('chunk', '0')
  uploadForm.append('chunks', '1')
  uploadForm.append('task', taskId)
  uploadForm.append('preview', '1')
  uploadForm.append('pdfinfo', '0')
  uploadForm.append('pdfforms', '0')
  uploadForm.append('pdfresetforms', '0')
  uploadForm.append('v', 'web.0')
  uploadForm.append('file', new Blob([buffer], { type: 'image/jpeg' }), filename)

  const upRes = await fetch('https://api1g.iloveimg.com/v1/upload', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'User-Agent': 'Mozilla/5.0' },
    body: uploadForm
  })
  const upData = await upRes.json()
  if (!upData?.server_filename) throw new Error('فشل رفع الصورة للتحسين')

  const procForm = new FormData()
  procForm.append('packaged_filename', 'yamazaki-upscaled')
  procForm.append('multiplier', String(multiplier))
  procForm.append('task', taskId)
  procForm.append('tool', 'upscaleimage')
  procForm.append('files[0][server_filename]', upData.server_filename)
  procForm.append('files[0][filename]', filename)

  const procRes = await fetch('https://api1g.iloveimg.com/v1/process', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      Origin: 'https://www.iloveimg.com',
      'User-Agent': 'Mozilla/5.0'
    },
    body: procForm
  })
  const procData = await procRes.json()
  if (procData?.status !== 'TaskSuccess') throw new Error('فشل معالجة التحسين')

  const dlRes = await axios.get(`https://api1g.iloveimg.com/v1/download/${taskId}`, {
    responseType: 'arraybuffer',
    timeout: 45000,
    headers: { Authorization: `Bearer ${token}`, 'User-Agent': 'Mozilla/5.0' }
  })
  return Buffer.from(dlRes.data)
}

async function localSharpEnhance(buffer, multiplier = 2) {
  const meta = await sharp(buffer).metadata()
  const width = Math.min(4096, Math.round((meta.width || 800) * multiplier))
  return sharp(buffer)
    .resize({ width, kernel: sharp.kernel.lanczos3 })
    .sharpen({ sigma: 1.1, m1: 0.8, m2: 1.5 })
    .modulate({ saturation: 1.05 })
    .jpeg({ quality: 95 })
    .toBuffer()
}

let handler = async (m, { conn, text, usedPrefix, command }) => {
  if (text?.trim() === '4x') {
    const cached = imageCache.get(m.sender)
    if (!cached) {
      return conn.reply(m.chat, '⏰ انتهت مهلة الصورة المحفوظة، أرسل أو رد على صورة جديدة.', m)
    }

    await m.react('⏳').catch(() => {})
    try {
      let result
      let mode = '4x AI'
      try {
        result = await upscaleIloveimg(cached, `hd_${Date.now()}.jpg`, 4)
      } catch {
        result = await localSharpEnhance(cached, 3)
        mode = 'HD Local'
      }
      imageCache.delete(m.sender)

      await conn.sendMessage(
        m.chat,
        { image: result, caption: `🌟 *تم تحسين جودة الصورة (${mode})* — *${global.botname}*` },
        { quoted: m.fakeObj || m }
      )
      await m.react('✅').catch(() => {})
    } catch (err) {
      await m.react('❌').catch(() => {})
      return conn.reply(m.chat, `❌ فشل التحسين: ${err.message}`, m)
    }
    return
  }

  const target = m.quoted || m
  const mime = target.mimetype || target.msg?.mimetype || ''
  if (!/image/i.test(mime)) {
    return conn.reply(
      m.chat,
      `🖼️ *تحسين ورفع دقة الصور*\n\nرد على أي صورة بالأمر:\n*${usedPrefix}${command}*`,
      m
    )
  }

  await m.react('⏳').catch(() => {})
  try {
    const media = await target.download()
    let result
    let mode = '2x AI'
    try {
      result = await upscaleIloveimg(media, `hd_${Date.now()}.jpg`, 2)
    } catch {
      result = await localSharpEnhance(media, 2)
      mode = '2x Sharp'
    }

    imageCache.set(m.sender, media)
    setTimeout(() => imageCache.delete(m.sender), 300000)

    try {
      await conn.sendMessage(
        m.chat,
        {
          image: result,
          caption: `✨ *تم تحسين الصورة (${mode})*\nهل تريد رفعها إلى 4x HDR؟`,
          footer: global.botname,
          interactiveButtons: [
            {
              name: 'quick_reply',
              buttonParamsJson: JSON.stringify({
                display_text: '🌟 تحسين 4x HDR',
                id: `${usedPrefix}${command} 4x`
              })
            }
          ]
        },
        { quoted: m.fakeObj || m }
      )
    } catch {
      await conn.sendMessage(
        m.chat,
        { image: result, caption: `✨ *تم تحسين الصورة (${mode})* — *${global.botname}*` },
        { quoted: m.fakeObj || m }
      )
    }
    await m.react('✅').catch(() => {})
  } catch (err) {
    await m.react('❌').catch(() => {})
    return conn.reply(m.chat, `❌ فشل تحسين الصورة: ${err.message}`, m)
  }
}

handler.help = ['تحسين']
handler.tags = ['tools']
handler.command = ['تحسين', 'جودة', 'hd', 'upscale', 'دقة']
handler.cooldown = 8

export default handler
