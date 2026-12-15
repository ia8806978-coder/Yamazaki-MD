import axios from 'axios'
import { assertSafeUrl, downloadBuffer } from '../core/apiClient.js'

const SCREENSHOT_APIS = [
  (url) => `https://api.microlink.io/?url=${encodeURIComponent(url)}&screenshot=true&embed=screenshot.url`,
  (url) => `https://image.thum.io/get/width/1280/crop/800/maxAge/1/${url.replace(/^https?:\/\//i, '')}`,
  (url) => `https://free.pagepeeker.com/v2/thumbs.php?size=x&url=${encodeURIComponent(url)}`,
  (url) => `https://api.pikwy.com/v1/screenshot?t=1&w=1280&h=800&u=${encodeURIComponent(url)}`
]

function sanitizeTargetUrl(rawUrl) {
  const parsed = new URL(rawUrl)
  const sensitiveParams = ['token', 'key', 'api_key', 'apikey', 'auth', 'password', 'secret', 'code', 'session']
  for (const p of sensitiveParams) parsed.searchParams.delete(p)
  return parsed.toString()
}

let handler = async (m, { conn, text, usedPrefix, command }) => {
  const raw = text?.trim() || m.quoted?.text?.trim()
  if (!raw) {
    return conn.reply(
      m.chat,
      `📸 *التقاط لقطة شاشة للمواقع*\n\nمثال:\n*${usedPrefix}${command} https://github.com*`,
      m
    )
  }

  const candidate = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`
  let safeUrl
  try {
    await assertSafeUrl(candidate)
    safeUrl = sanitizeTargetUrl(candidate)
  } catch (err) {
    return conn.reply(m.chat, `🛡️ تم رفض الرابط لأسباب أمنية: ${err.message}`, m)
  }

  await m.react('⏳').catch(() => {})

  for (let i = 0; i < SCREENSHOT_APIS.length; i++) {
    try {
      const apiEndpoint = SCREENSHOT_APIS[i](safeUrl)
      const buf = await downloadBuffer(apiEndpoint, 20000, 15 * 1024 * 1024)
      if (buf.length > 2000) {
        await conn.sendMessage(
          m.chat,
          {
            image: buf,
            caption: `📸 *تم التقاط الشاشة بنجاح*\n🌐 ${safeUrl}\n✦ *${global.botname}*`
          },
          { quoted: m.fakeObj || m }
        )
        await m.react('✅').catch(() => {})
        return
      }
    } catch {
      continue
    }
  }

  await m.react('❌').catch(() => {})
  return conn.reply(m.chat, '❌ تعذر التقاط لقطة شاشة لهذا الموقع حالياً.', m)
}

handler.help = ['سكرين <رابط>']
handler.tags = ['tools']
handler.command = ['سكرين', 'لقطة', 'screenshot', 'screen']
handler.cooldown = 6

export default handler
