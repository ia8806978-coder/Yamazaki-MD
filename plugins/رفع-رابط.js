import { fileTypeFromBuffer } from 'file-type'

async function uploadCatbox(buffer, filename, mime) {
  const form = new FormData()
  form.append('reqtype', 'fileupload')
  form.append('userhash', '')
  form.append('fileToUpload', new Blob([buffer], { type: mime }), filename)

  const res = await fetch('https://catbox.moe/user/api.php', {
    method: 'POST',
    body: form,
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      Origin: 'https://catbox.moe',
      Referer: 'https://catbox.moe/'
    },
    signal: AbortSignal.timeout(30000)
  })

  const text = (await res.text()).trim()
  if (res.ok && /^https:\/\/files\.catbox\.moe\//i.test(text)) {
    return { url: text, host: 'Catbox (دائم)' }
  }
  throw new Error(`Catbox ${res.status}: ${text || 'فشل الرفع'}`)
}

async function uploadPomf(buffer, filename, mime) {
  const form = new FormData()
  form.append('files[]', new Blob([buffer], { type: mime }), filename)

  const res = await fetch('https://pomf2.lain.la/upload.php', {
    method: 'POST',
    body: form,
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
    },
    signal: AbortSignal.timeout(30000)
  })

  const data = await res.json().catch(() => null)
  const url = data?.files?.[0]?.url
  if (res.ok && data?.success && typeof url === 'string' && url.startsWith('https://')) {
    return { url: url.trim(), host: 'Pomf2 (دائم)' }
  }
  throw new Error(`Pomf2 ${res.status}: فشل الرفع`)
}

let handler = async (m, { conn }) => {
  const target = m.quoted && m.quoted.isMedia ? m.quoted : (m.isMedia ? m : null)
  if (!target) {
    return conn.reply(m.chat, '📌 قم بالرد على *صورة* أو *فيديو* أو *ملف* بأمر `.رفع` لتحويله إلى رابط دائم.', m)
  }

  await m.react('⏳')
  try {
    const buffer = await target.download()
    if (!buffer || !buffer.length) throw new Error('تعذر تحميل الوسائط')

    const ft = await fileTypeFromBuffer(buffer).catch(() => null)
    const fallbackMime = target.mimetype || (target.mtype === 'imageMessage' ? 'image/jpeg' : 'application/octet-stream')
    const mime = ft?.mime || fallbackMime
    const ext = ft?.ext || (mime.startsWith('image/') ? mime.split('/')[1].replace('jpeg', 'jpg') : 'bin')
    const filename = `yamazaki_${Date.now()}.${ext}`

    let result = null
    const errors = []

    for (const uploader of [uploadCatbox, uploadPomf]) {
      try {
        result = await uploader(buffer, filename, mime)
        break
      } catch (e) {
        errors.push(e.message)
      }
    }

    if (!result) throw new Error(errors.join(' | '))

    await m.react('✅')
    return conn.sendButtons(m.chat, {
      title: '🔗 تم رفع الملف برابط دائم',
      body: `• الاستضافة: *${result.host}*\n• الحجم: *${(buffer.length / 1024).toFixed(1)} KB*\n• الرابط:\n${result.url}`,
      footer: global.botname,
      quoted: m.fakeObj,
      buttons: [
        { type: 'copy', text: '📋 نسخ الرابط', copy: result.url },
        { type: 'url', text: '🌐 فتح الرابط', url: result.url }
      ]
    })
  } catch (err) {
    await m.react('❌')
    return conn.reply(m.chat, `❌ تعذر الرفع: ${err.message}`, m)
  }
}

handler.help = ['رفع', 'رابط']
handler.tags = ['tools']
handler.command = ['رفع', 'رابط', 'upload', 'tourl', 'كاتبوكس']

export default handler
