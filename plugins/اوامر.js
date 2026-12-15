/**
 * ╔═════════════════════════════════════════════════════════╗
 *   MENU · Theme Engine — Yamazaki Bot (ESM)
 * ╚═════════════════════════════════════════════════════════╝
 *
 *   .اوامر            عرض القائمة بالثيم المحفوظ
 *   .اوامر royal      تغيير الثيم (الأسود / الملكي)
 *   .اوامر next       التبديل للثيم التالي
 *   .اوامر قسم <اسم>  عرض أوامر قسم محدد
 *   .اوامر الكل       عرض جميع الأوامر نصياً
 *
 *   Themes: black · royal
 */

import axios from 'axios'
import sharp from 'sharp'
import { prepareWAMessageMedia, generateWAMessageFromContent } from '@whiskeysockets/baileys'

// ─────────────────────────── CONFIG ───────────────────────────
const CONFIG = {
  images: ['https://files.catbox.moe/kn077l.jpg'],
  defaultTheme: 'black',
  timezone: 'Asia/Riyadh',
  hijri: true,
  react: true,
  cooldown: 3000,
  ownerNumber: '963937665617',
  fetchTimeout: 10000,
  imageTTL: 60 * 60 * 1000
}

const CREDITS = [
  '𝙱𝚈┇𝚈𝙰𝙼𝙰𝚉𝙰𝙺𝙸 𝙱𝙾𝚃',
  '━ ╼╃ ⌬〔 ~𝒀𝑨𝑴𝑨𝒁𝑨𝑲𝑰 𝑩𝑶𝑻~ 〕⌬ ╄╾ ━'
]

const TAG_LABELS = {
  main: '🏠 القسم الرئيسي',
  bank: '💎 البنك والاقتصاد',
  religion: '🕌 القسم الإسلامي',
  ai: '🧠 الذكاء الاصطناعي',
  download: '📥 التحميل والوسائط',
  search: '🔍 البحث والاستكشاف',
  group: '👥 إدارة المجموعات',
  games: '🎮 الألعاب والتحديات',
  اوبيتو: '🎮 الألعاب والتحديات',
  stickers: '🎨 الملصقات والحقوق',
  sticker: '🎨 الملصقات والحقوق',
  subbot: '🤖 البوتات الفرعية (التنصيب)',
  tools: '🛠️ الأدوات والرفع',
  owner: '👑 المطور والإعدادات'
}

const TAG_ORDER = [
  '🏠 القسم الرئيسي',
  '💎 البنك والاقتصاد',
  '🕌 القسم الإسلامي',
  '🧠 الذكاء الاصطناعي',
  '📥 التحميل والوسائط',
  '🔍 البحث والاستكشاف',
  '👥 إدارة المجموعات',
  '🎮 الألعاب والتحديات',
  '🎨 الملصقات والحقوق',
  '🤖 البوتات الفرعية (التنصيب)',
  '🛠️ الأدوات والرفع',
  '👑 المطور والإعدادات'
]

// ─────────────────────────── HELPERS ──────────────────────────
const RLM = '\u200F'

const DUAL = 'بتثجحخسشصضطظعغفقكلمنهيئ'
const KASHIDA = new RegExp(`[${DUAL}](?=[\\u0622-\\u064A])`, 'g')
const K = (s) =>
  String(s).replace(KASHIDA, (c, i, str) => (c === 'ل' && 'اأإآ'.includes(str[i + 1]) ? c : c + '\u0640'))

const shift = (s, upper, lower) =>
  s.replace(/[A-Za-z]/g, (c) => String.fromCodePoint((c <= 'Z' ? upper - 65 : lower - 97) + c.charCodeAt(0)))
const boldItalic = (s) => shift(s, 0x1d468, 0x1d482)

const clean = (s, max = 28) =>
  Array.from(
    String(s ?? '')
      .replace(/[\u0000-\u001F\u007F\u200B\u200E\u200F\u202A-\u202E\u2066-\u2069*~`]/g, '')
      .trim()
  )
    .slice(0, max)
    .join('')

const flat = (x) => (Array.isArray(x) ? x : [x]).filter((s) => s !== undefined && s !== null)

// ─────────────────────────── THEMES ───────────────────────────
const STARS = '⋆⭒˚.⋆ ✮˖ ࣪ ⊹⋆.˚ ✮˖ ࣪ ⊹⋆.˚ ⋆⭒˚.⋆'
const HINT = K('اختر قسماً من الأقسام بالأسفل')

const THEMES = [
  {
    id: 'black', emoji: '🦇', label: 'الأسود',
    aliases: ['1', 'اسود', 'الاسود', 'الأسود', 'black', 'yamazaki'],
    quote: false,
    headerTitle: '🖤 𝒀𝑨𝑴𝑨𝒁𝑨𝑲𝑰 • 𝑩𝑳𝑨𝑪𝑲 𝑺𝒀𝑺𝑻𝑬𝑴 🖤',
    banner: ['╗══════ ≪ °❈° ≫ ══════╔', `  ⚜️ ${K('معلومات المستخدم')} ⚜️`, '╝══════ ≪ °❈° ≫ ══════╚'],
    head: () => STARS,
    row: (i, k, v) => `┋ ${i} ⌯ ${K(k)} : ${v}`,
    close: () => STARS,
    hint: () => `  🦇 ${HINT}`,
    footer: `🖤 ${boldItalic('YAMAZAKI BLACK')} 🖤`,
    section: `📂 ${K('الفهرس الرئيسي')}`
  },
  {
    id: 'royal', emoji: '👑', label: 'الملكي',
    aliases: ['2', '6', 'ملكي', 'الملكي', 'royal', 'gold'],
    quote: true,
    headerTitle: '👑 𝒀𝑨𝑴𝑨𝒁𝑨𝑲𝑰 • 𝑹𝑶𝒀𝑨𝑳 𝑬𝑫𝑰𝑻𝑰𝑶𝑵 👑',
    banner: ['⚜️━━━━━━━━━━━━━━⚜️', `👑  ${boldItalic('ROYAL WELCOME')}  👑`, '⚜️━━━━━━━━━━━━━━⚜️'],
    head: (t) => `⚜️━ ⌬〔 ${t} 〕⌬ ━⚜️`,
    row: (i, k, v, n) => `${['✦', '✧'][n % 2]} ${K(k)}: ${v}`,
    close: () => '⚜️━ ⌬〔 👑 〕⌬ ━⚜️',
    hint: () => [],
    footer: `👑 ${boldItalic('ROYAL EDITION')} 👑`,
    section: `⌬〔 ${K('الأقسام')} 〕⌬`
  }
]

const findTheme = (key) => {
  const k = String(key ?? '').replace(/\u0640/g, '').trim().toLowerCase()
  return k ? THEMES.find((t) => t.id === k || t.aliases.includes(k)) : undefined
}

function resolveTheme(user, asked) {
  const current = findTheme(user?.menuTheme) || findTheme(CONFIG.defaultTheme) || THEMES[0]
  const key = String(asked ?? '').replace(/\u0640/g, '').trim().toLowerCase()
  if (!key) return { theme: current, changed: false }
  if (['next', 'التالي', 'تغيير'].includes(key)) {
    return { theme: THEMES[(THEMES.indexOf(current) + 1) % THEMES.length], changed: true }
  }
  const hit = findTheme(key)
  return hit ? { theme: hit, changed: true } : { theme: current, changed: false }
}

// ─────────────────────────── CLOCK ────────────────────────────
const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']
const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر']

async function getClock() {
  const tz = CONFIG.timezone
  let c
  try {
    const p = Object.fromEntries(
      new Intl.DateTimeFormat('en-US', {
        timeZone: tz || undefined,
        hourCycle: 'h23',
        year: 'numeric',
        month: 'numeric',
        day: 'numeric',
        hour: 'numeric',
        minute: 'numeric'
      })
        .formatToParts(new Date())
        .map((x) => [x.type, x.value])
    )
    const y = +p.year
    const mo = +p.month
    const d = +p.day
    c = {
      h: +p.hour % 24,
      min: +p.minute,
      dow: new Date(Date.UTC(y, mo - 1, d)).getUTCDay(),
      day: d,
      mon: mo - 1,
      year: y
    }
  } catch {
    const n = new Date()
    c = {
      h: n.getHours(),
      min: n.getMinutes(),
      dow: n.getDay(),
      day: n.getDate(),
      mon: n.getMonth(),
      year: n.getFullYear()
    }
  }
  c.hijri = CONFIG.hijri ? hijriDate(tz) : ''
  return c
}

function hijriDate(tz) {
  try {
    const s = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: tz || undefined
    }).format(new Date())
    return /[\u0600-\u06FF]/.test(s) ? s.replace(/\s*هـ\s*$/, '') + ' هـ' : ''
  } catch {
    return ''
  }
}

const fmtTime = (h, min) => `${h % 12 || 12}:${String(min).padStart(2, '0')} ${h < 12 ? 'ص' : 'م'}`

const greeting = (h) =>
  h >= 5 && h < 12
    ? { icon: '☀️', text: 'صباح الخير' }
    : h >= 12 && h < 17
      ? { icon: '🌤️', text: 'نهارك سعيد' }
      : h >= 17 && h < 22
        ? { icon: '🌆', text: 'مساء الخير' }
        : { icon: '🌙', text: 'ليلة سعيدة' }

function clockString(seconds) {
  seconds = Number(seconds)
  const d = Math.floor(seconds / 86400)
  const h = Math.floor((seconds % 86400) / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = Math.floor(seconds % 60)
  return `${d}d ${h}h ${m}m ${s}s`
}

// ─────────────────────────── BANNER ───────────────────────────
const imageCache = new Map()

function isJpegOrPng(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 8) return false
  const isJpg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff
  const isPng = buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47
  return isJpg || isPng
}

async function toWhatsAppImage(rawBuf) {
  if (isJpegOrPng(rawBuf)) return rawBuf
  return await sharp(rawBuf).jpeg({ quality: 90 }).toBuffer()
}

async function fetchImage(url) {
  const hit = imageCache.get(url)
  if (hit && Date.now() - hit.at < CONFIG.imageTTL) return hit.buf
  try {
    const res = await axios.get(url, {
      responseType: 'arraybuffer',
      timeout: CONFIG.fetchTimeout,
      maxRedirects: 5,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        Accept: 'image/*,*/*;q=0.8'
      }
    })
    const ctype = String(res.headers?.['content-type'] || '').toLowerCase()
    if (ctype.includes('text/html')) throw new Error('الرابط أعاد صفحة HTML وليس صورة')
    const rawBuf = Buffer.from(res.data)
    if (!rawBuf.length || rawBuf.length > 10 * 1024 * 1024) throw new Error('حجم الصورة غير صالح')

    const finalBuf = await toWhatsAppImage(rawBuf)
    imageCache.set(url, { buf: finalBuf, at: Date.now() })
    return finalBuf
  } catch (err) {
    console.error('[menu] فشل تحميل الصورة:', url, err?.message || err)
    return hit?.buf || null
  }
}

async function getBanner() {
  const urls = [
    ...flat(CONFIG.images),
    global.banner,
    global.icono
  ].filter((u) => typeof u === 'string' && /^https?:\/\//i.test(u.trim()))

  for (const url of urls) {
    const buf = await fetchImage(url.trim())
    if (buf) return { url, buf }
  }
  return { url: urls[0] || null, buf: null }
}

// ─────────────────────────── CATEGORIES ───────────────────────
function collectCategories() {
  const plugins = Object.values(global.plugins || {}).filter((p) => typeof p === 'function' && !p.disabled)
  const categories = {}

  for (const p of plugins) {
    const rawTags = Array.isArray(p.tags) ? p.tags : p.tags ? [p.tags] : ['tools']
    const helps = Array.isArray(p.help) ? p.help : p.help ? [p.help] : []
    if (!helps.length) continue

    const seenForPlugin = new Set()
    for (const rawTag of rawTags) {
      const label = TAG_LABELS[String(rawTag).toLowerCase()] || TAG_LABELS[rawTag] || `📂 ${rawTag}`
      if (seenForPlugin.has(label)) continue
      seenForPlugin.add(label)

      if (!categories[label]) categories[label] = []
      for (const h of helps) {
        if (!categories[label].includes(h)) categories[label].push(h)
      }
    }
  }

  const ordered = {}
  for (const label of TAG_ORDER) {
    if (categories[label]) ordered[label] = categories[label]
  }
  for (const [label, cmds] of Object.entries(categories)) {
    if (!ordered[label]) ordered[label] = cmds
  }

  return { ordered, totalPlugins: plugins.length }
}

// ─────────────────────────── BUILDERS ─────────────────────────
function buildBody({ theme, name, rows, greet }) {
  const l = (s) => `${RLM}${s}`
  const q = (s) => `> ${RLM}${s}`

  const out = [
    ...theme.banner.map(theme.quote ? q : l),
    '',
    l(`${greet.icon} ${K(greet.text)} يا *${name}*`),
    '',
    ...flat(theme.head(K('بطاقة العضو'))).map(l)
  ]
  rows.forEach((r, n) => out.push(l(theme.row(r.i, r.k, r.v, n))))
  out.push(...flat(theme.close()).map(l), ...flat(theme.hint()).map(l))
  out.push('', ...CREDITS.map((c) => `> ${c}`))
  return out.join('\n')
}

function buildNativeFlowButtons({ theme, P, ordered }) {
  const categoryRows = Object.entries(ordered).map(([label, cmds]) => {
    const parts = label.split(' ')
    const emoji = parts[0] || '📂'
    const titleText = parts.slice(1).join(' ') || label
    return {
      header: `『 ${cmds.length} أمر 』`,
      title: `${emoji} ${K(titleText)}`,
      description: K(`عرض أوامر ${titleText}`),
      id: `${P}اوامر قسم ${titleText}`
    }
  })

  const buttons = [
    {
      name: 'single_select',
      buttonParamsJson: JSON.stringify({
        title: `🦇 ${K('أقسام النظام')}`,
        sections: [
          {
            title: theme.section,
            highlight_label: boldItalic('YAMAZAKI'),
            rows: categoryRows
          },
          {
            title: `⌬〔 ${K('المظهر والعرض')} 〕⌬`,
            highlight_label: '',
            rows: [
              {
                header: '',
                title: `🎨 ${K('تغيير الثيم')}`,
                description: `${K('الثيم الحالي')}: ${K(theme.label)} ${theme.emoji}`,
                id: `${P}اوامر next`
              },
              {
                header: '',
                title: `📜 ${K('عرض كل الأوامر نصياً')}`,
                description: K('قائمة شاملة بجميع الأوامر المتاحة'),
                id: `${P}اوامر الكل`
              }
            ]
          }
        ]
      })
    }
  ]

  const firstRootOwner = Array.isArray(global.owner) ? global.owner[0] : global.owner
  const rawOwner = CONFIG.ownerNumber || (Array.isArray(firstRootOwner) ? firstRootOwner[0] : firstRootOwner) || ''
  const owner = String(rawOwner).replace(/\D/g, '')
  if (owner) {
    buttons.push({
      name: 'cta_url',
      buttonParamsJson: JSON.stringify({
        display_text: `👑 ${K('المطور')}`,
        url: `https://wa.me/${owner}`,
        merchant_url: `https://wa.me/${owner}`
      })
    })
  }

  return buttons
}

// ─────────────────────────── COOLDOWN ─────────────────────────
const lastUse = new Map()
function onCooldown(id) {
  const ms = Number(CONFIG.cooldown) || 0
  if (!ms) return false
  const now = Date.now()
  if (now - (lastUse.get(id) || 0) < ms) return true
  lastUse.set(id, now)
  if (lastUse.size > 500) {
    for (const [k, t] of lastUse) if (now - t > 60000) lastUse.delete(k)
  }
  return false
}

// ─────────────────────────── HANDLER ──────────────────────────
let handler = async (m, { conn, usedPrefix, text, args, user, Core }) => {
  if (global.menuConfig && typeof global.menuConfig === 'object') Object.assign(CONFIG, global.menuConfig)

  const P = usedPrefix ?? '.'
  const { ordered, totalPlugins } = collectCategories()
  const subArg = String(args?.[0] || '').toLowerCase()

  // 1) عرض قسم محدد: .اوامر قسم <اسم>
  if (subArg === 'قسم' && args.length > 1) {
    const query = args.slice(1).join(' ').trim()
    const entry = Object.entries(ordered).find(([label]) => label.includes(query))
    if (!entry) {
      return conn.reply(m.chat, `⚠️ لم أجد قسماً باسم "${query}".`, m)
    }

    const [label, cmds] = entry
    const listText = [
      `*${label}* (${cmds.length} أمر)`,
      '',
      ...cmds.map((c, i) => `${i + 1}. \`${P}${c}\``)
    ].join('\n')

    return conn.sendButtons(m.chat, {
      title: label,
      body: listText,
      footer: global.textbot || global.botname,
      quoted: m.fakeObj,
      buttons: [
        {
          type: 'list',
          title: '⚡ تشغيل أمر من القسم',
          sections: [
            {
              title: label,
              rows: cmds.slice(0, 20).map((c) => ({
                title: `${P}${c}`,
                description: `تشغيل ${c}`,
                id: `${P}${c.split(' ')[0]}`
              }))
            }
          ]
        },
        { type: 'reply', text: '🏠 العودة للقائمة الرئيسية', id: `${P}اوامر` }
      ]
    })
  }

  // 2) عرض كل الأوامر نصياً: .اوامر الكل
  if (subArg === 'الكل' || subArg === 'all') {
    const subCount = Core?.subbot?.listActiveSubBots?.().length || 0
    const blocks = Object.entries(ordered).map(([label, cmds]) => {
      return `╭─「 *${label}* 」\n${cmds.map((c) => `│ ◈ ${P}${c}`).join('\n')}\n╰───────────`
    })
    const fullText = [
      `⚡ *قائمة أوامر ${global.botname} الكاملة*`,
      `👤 *المستخدم:* ${m.pushName} | *المستوى:* ${user?.level ?? 0} (${user?.exp ?? 0} XP)`,
      `⏱️ *التشغيل:* ${clockString(process.uptime())} | 🤖 *الفرعية:* ${subCount} | 📦 *الملفات:* ${totalPlugins}`,
      '',
      ...blocks
    ].join('\n')
    return conn.reply(m.chat, fullText, m)
  }

  // 3) القائمة الرئيسية بنظام الثيمات + رفع الصورة عبر prepareWAMessageMedia
  const react = (emoji) =>
    Promise.resolve().then(() => conn.sendMessage(m.chat, { react: { text: emoji, key: m.key } }))

  if (onCooldown(m.sender)) {
    if (m?.key) react('⏳').catch(() => {})
    return
  }

  const dbUser = global.db?.data?.users?.[m.sender] || user
  const asked = String(text ?? args?.[0] ?? '').trim().split(/\s+/)[0]
  const { theme, changed } = resolveTheme(dbUser, asked)
  if (changed && dbUser) {
    dbUser.menuTheme = theme.id
    Core?.db?.write?.()
  }

  const bannerP = getBanner()

  let ping = null
  if (CONFIG.react && m?.key) {
    const t0 = Date.now()
    try {
      await react(theme.emoji)
      ping = Date.now() - t0
    } catch {}
  }
  Promise.resolve().then(() => conn.sendPresenceUpdate?.('composing', m.chat)).catch(() => {})

  const getName = async () => {
    try {
      return await conn.getName(m.sender)
    } catch {
      return m.pushName
    }
  }
  const [rawName, clock, { buf: banner }] = await Promise.all([getName(), getClock(), bannerP])

  const number = String(m.sender || '').split('@')[0].split(':')[0]
  const name = clean(rawName) || number
  const date = `${DAYS[clock.dow]} ${clock.day} ${MONTHS[clock.mon]} ${clock.year}`

  const rows = [
    { i: '👤', k: 'الاسم', v: name },
    { i: '🪪', k: 'الرقم', v: number },
    { i: '🧬', k: 'اللفل', v: String(dbUser?.level ?? 0) },
    ...(typeof dbUser?.registered === 'boolean'
      ? [{ i: '📝', k: 'التسجيل', v: dbUser.registered ? '✅ مسجل' : '❌ غير مسجل' }]
      : []),
    ...(ping !== null ? [{ i: '📶', k: 'البينق', v: `${ping} ms` }] : []),
    { i: '⚙️', k: 'التشغيل', v: clockString(process.uptime()) },
    { i: '🔰', k: 'البرفكس', v: P || '—' },
    { i: '📦', k: 'الأوامر', v: `${totalPlugins} ملف` },
    { i: '🗓️', k: 'التاريخ', v: date },
    ...(clock.hijri ? [{ i: '🌙', k: 'الهجري', v: clock.hijri }] : []),
    { i: '🕒', k: 'الوقت', v: fmtTime(clock.h, clock.min) }
  ]

  const body = buildBody({ theme, name, rows, greet: greeting(clock.h) })
  const nfButtons = buildNativeFlowButtons({ theme, P, ordered })

  // الإرسال بنفس طريقة prepareWAMessageMedia + generateWAMessageFromContent + relayMessage
  try {
    let header = { title: theme.headerTitle, hasMediaAttachment: false }
    if (banner) {
      const media = await prepareWAMessageMedia(
        { image: banner },
        { upload: conn.waUploadToServer }
      )
      header = {
        title: theme.headerTitle,
        hasMediaAttachment: true,
        imageMessage: media.imageMessage
      }
    }

    const msg = generateWAMessageFromContent(
      m.chat,
      {
        viewOnceMessage: {
          message: {
            interactiveMessage: {
              header,
              body: { text: body },
              footer: { text: theme.footer },
              nativeFlowMessage: { buttons: nfButtons }
            }
          }
        }
      },
      { userJid: conn.user?.jid || conn.user?.id, quoted: m.fakeObj || m }
    )

    return await conn.relayMessage(m.chat, msg.message, { messageId: msg.key.id })
  } catch {
    const plain = `${body}\n\n${Object.entries(ordered)
      .map(([label, cmds]) => `${RLM}${label} (${cmds.length})`)
      .join('\n')}`
    return conn.sendMessage(
      m.chat,
      banner ? { image: banner, caption: plain } : { text: plain },
      { quoted: m.fakeObj }
    )
  }
}

handler.help = ['اوامر', 'اوامر الكل', 'اوامر next']
handler.tags = ['main']
handler.command = /^(اوامر|menu|منيو|الأوامر)$/i

export default handler
