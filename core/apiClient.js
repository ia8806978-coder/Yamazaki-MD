import dns from 'dns/promises'
import net from 'net'
import axios from 'axios'
import FormData from 'form-data'

const DEFAULT_BASE = 'https://api.nezuko-wa.web.id'
export const MAX_MEDIA_BYTES = 50 * 1024 * 1024 // 50 MB hard cap
const MAX_CONCURRENT_DOWNLOADS = 5
let activeDownloads = 0

function isPrivateIp(ip = '') {
  const clean = String(ip).replace(/^::ffff:/i, '')
  if (net.isIPv4(clean)) {
    const parts = clean.split('.').map(Number)
    const [a, b] = parts
    if (a === 0 || a === 10 || a === 127) return true
    if (a === 169 && b === 254) return true
    if (a === 172 && b >= 16 && b <= 31) return true
    if (a === 192 && b === 168) return true
    if (a >= 224) return true
    return false
  }
  if (net.isIPv6(clean)) {
    const lower = clean.toLowerCase()
    if (lower === '::1' || lower === '::') return true
    if (lower.startsWith('fc') || lower.startsWith('fd') || lower.startsWith('fe80')) return true
    return false
  }
  return true
}

export async function assertSafeUrl(rawUrl) {
  let parsed
  try {
    parsed = new URL(String(rawUrl || ''))
  } catch {
    throw new Error('الرابط غير صالح')
  }
  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new Error('مخطط الرابط غير مسموح به')
  }
  const host = parsed.hostname.toLowerCase()
  if (!host || host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) {
    throw new Error('المضيف غير مسموح به')
  }
  if (net.isIP(host)) {
    if (isPrivateIp(host)) throw new Error('عناوين الشبكة الخاصة محظورة')
    return parsed.toString()
  }
  const records = await dns.lookup(host, { all: true }).catch(() => [])
  if (!records.length) throw new Error('تعذر تحليل اسم النطاق')
  for (const r of records) {
    if (isPrivateIp(r.address)) {
      throw new Error('الوصول إلى عناوين الشبكة الداخلية محظور')
    }
  }
  return parsed.toString()
}

export function getApiBase() {
  return (global.apiBase || DEFAULT_BASE).replace(/\/+$/, '')
}

export async function apiGet(endpoint, params = {}, timeout = 35000) {
  const url = /^https?:\/\//i.test(endpoint) ? endpoint : `${getApiBase()}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`
  await assertSafeUrl(url)
  const res = await axios.get(url, {
    params,
    timeout,
    maxContentLength: MAX_MEDIA_BYTES,
    maxBodyLength: MAX_MEDIA_BYTES,
    headers: {
      'User-Agent': 'YamazakiBot/2.0',
      Accept: 'application/json, text/plain, */*'
    }
  })
  return res.data
}

export async function apiPost(endpoint, body = {}, timeout = 45000) {
  const url = /^https?:\/\//i.test(endpoint) ? endpoint : `${getApiBase()}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`
  await assertSafeUrl(url)
  const res = await axios.post(url, body, {
    timeout,
    maxContentLength: MAX_MEDIA_BYTES,
    maxBodyLength: MAX_MEDIA_BYTES,
    headers: {
      'User-Agent': 'YamazakiBot/2.0',
      'Content-Type': 'application/json',
      Accept: 'application/json, text/plain, */*'
    }
  })
  return res.data
}

export async function apiPostFile(endpoint, buffer, filename = 'image.png', extraFields = {}, timeout = 60000) {
  if (!Buffer.isBuffer(buffer) || buffer.length > MAX_MEDIA_BYTES) {
    throw new Error('حجم الملف يتجاوز الحد المسموح به (50 MB)')
  }
  const url = /^https?:\/\//i.test(endpoint) ? endpoint : `${getApiBase()}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`
  await assertSafeUrl(url)
  const form = new FormData()
  form.append('file', buffer, { filename })
  for (const [k, v] of Object.entries(extraFields)) {
    if (v !== undefined && v !== null) form.append(k, String(v))
  }
  const res = await axios.post(url, form, {
    timeout,
    maxContentLength: MAX_MEDIA_BYTES,
    maxBodyLength: MAX_MEDIA_BYTES,
    headers: {
      ...form.getHeaders(),
      'User-Agent': 'YamazakiBot/2.0'
    }
  })
  return res.data
}

export async function downloadBuffer(url, timeout = 60000, maxBytes = MAX_MEDIA_BYTES) {
  if (activeDownloads >= MAX_CONCURRENT_DOWNLOADS) {
    throw new Error('يوجد ضغط على التنزيلات حالياً، حاول بعد لحظات')
  }
  activeDownloads++
  try {
    await assertSafeUrl(url)
    const res = await axios.get(url, {
      responseType: 'stream',
      timeout,
      maxRedirects: 3,
      maxContentLength: maxBytes,
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
    })

    const finalUrl = res.request?.res?.responseUrl
    if (finalUrl && finalUrl !== url) {
      await assertSafeUrl(finalUrl)
    }

    const ctype = String(res.headers?.['content-type'] || '').toLowerCase()
    if (ctype.includes('text/html') || ctype.includes('application/json')) {
      res.data.destroy?.()
      throw new Error('الرابط أعاد صفحة خطأ بدلاً من ملف الوسائط')
    }

    const contentLen = Number(res.headers?.['content-length'] || 0)
    if (contentLen > maxBytes) {
      res.data.destroy?.()
      throw new Error(`حجم الملف يتجاوز الحد المسموح (${Math.round(maxBytes / 1024 / 1024)} MB)`)
    }

    const chunks = []
    let total = 0
    for await (const chunk of res.data) {
      total += chunk.length
      if (total > maxBytes) {
        res.data.destroy?.()
        throw new Error(`تم إيقاف التنزيل لتجاوز الحد المسموح (${Math.round(maxBytes / 1024 / 1024)} MB)`)
      }
      chunks.push(chunk)
    }
    const buf = Buffer.concat(chunks)
    if (!buf.length) throw new Error('الملف المحمل فارغ')
    return buf
  } finally {
    activeDownloads = Math.max(0, activeDownloads - 1)
  }
}

export async function askAiWithFallback({ endpoint, method = 'GET', params = {}, body = {}, prompt, systemRole = 'أنت مساعد ذكي ومفيد تتحدث العربية بطلاقة ودقة.' } = {}) {
  try {
    const data = method === 'POST'
      ? await apiPost(endpoint, body, 25000)
      : await apiGet(endpoint, params, 25000)
    const primary = extractAiText(data)
    if (primary) return primary
  } catch {}

  try {
    const res = await axios.post(
      'https://text.pollinations.ai/',
      {
        messages: [
          { role: 'system', content: systemRole },
          { role: 'user', content: prompt }
        ],
        model: 'openai',
        private: true
      },
      { timeout: 45000, maxContentLength: 2 * 1024 * 1024, headers: { 'Content-Type': 'application/json' } }
    )
    const txt = extractAiText(res.data)
    if (txt) return txt
  } catch {}

  const res2 = await axios.get(`https://text.pollinations.ai/${encodeURIComponent(prompt)}`, {
    timeout: 45000,
    maxContentLength: 2 * 1024 * 1024
  })
  const txt2 = extractAiText(res2.data)
  if (txt2) return txt2
  throw new Error('لم يصل رد من خوادم الذكاء الاصطناعي')
}

export function extractAiText(data) {
  if (!data) return ''
  if (typeof data === 'string') return data.trim()
  const candidates = [
    data.result,
    data.response,
    data.answer,
    data.reply,
    data.text,
    data.message,
    data.content,
    data.output,
    data.data?.result,
    data.data?.response,
    data.data?.answer,
    data.data?.text,
    data.data?.content,
    typeof data.data === 'string' ? data.data : null
  ]
  for (const c of candidates) {
    if (typeof c === 'string' && c.trim()) return c.trim()
    if (c && typeof c === 'object') {
      const nested = extractAiText(c)
      if (nested) return nested
    }
  }
  return ''
}

export function collectUrls(obj, out = []) {
  if (!obj) return out
  if (typeof obj === 'string') {
    if (/^https?:\/\/\S+/i.test(obj.trim())) out.push(obj.trim())
    return out
  }
  if (Array.isArray(obj)) {
    for (const item of obj) collectUrls(item, out)
    return out
  }
  if (typeof obj === 'object') {
    for (const val of Object.values(obj)) collectUrls(val, out)
  }
  return [...new Set(out)]
}

export function pickBestMedia(data, prefer = 'video') {
  const urls = collectUrls(data)
  if (!urls.length) return null

  const videoKeys = ['nowm', 'hd', 'sd', 'video', 'mp4', 'play', 'downloadUrl', 'download_url', 'url']
  const audioKeys = ['audio', 'mp3', 'music', 'voice', 'audioUrl', 'audio_url']
  const imageKeys = ['image', 'img', 'photo', 'thumbnail', 'cover', 'url']

  const scanObj = (obj, keys) => {
    if (!obj || typeof obj !== 'object') return null
    for (const k of keys) {
      const v = obj[k]
      if (typeof v === 'string' && /^https?:\/\//i.test(v)) return v
    }
    for (const v of Object.values(obj)) {
      if (v && typeof v === 'object') {
        const found = scanObj(v, keys)
        if (found) return found
      }
    }
    return null
  }

  if (prefer === 'audio') {
    return (
      scanObj(data, audioKeys) ||
      urls.find(u => /\.(mp3|m4a|ogg|wav|opus)(\?|$)/i.test(u)) ||
      urls[0]
    )
  }
  if (prefer === 'image') {
    return (
      scanObj(data, imageKeys) ||
      urls.find(u => /\.(jpg|jpeg|png|webp|gif)(\?|$)/i.test(u)) ||
      urls[0]
    )
  }
  return (
    scanObj(data, videoKeys) ||
    urls.find(u => /\.(mp4|mov|webm|mkv)(\?|$)/i.test(u) || /tiktok|fbcdn|pinimg|cdninstagram|googlevideo/i.test(u)) ||
    urls[0]
  )
}

export default {
  assertSafeUrl,
  getApiBase,
  apiGet,
  apiPost,
  apiPostFile,
  downloadBuffer,
  extractAiText,
  collectUrls,
  pickBestMedia,
  askAiWithFallback
}
