import * as Baileys from '@whiskeysockets/baileys'
import { Boom } from '@hapi/boom'
import pino from 'pino'
import fs from 'fs'
import path from 'path'
import NodeCache from 'node-cache'
import PhoneNumber from 'awesome-phonenumber'

import Terminal from './terminal.js'
import { attachButtonsCore } from './buttons.js'
import {
  groupMetadataCache,
  getMessageFromStore,
  bindStoreEvents,
  linkLidAndPn
} from './store.js'
import ownerCore from './owner.js'
import gamesCore from './games.js'
import autoreplyCore from './autoreply.js'
import groupsCore from './groups.js'

const makeWASocket = Baileys.default || Baileys.makeWASocket
const {
  useMultiFileAuthState,
  fetchLatestBaileysVersion,
  makeCacheableSignalKeyStore,
  jidDecode,
  Browsers,
  DisconnectReason
} = Baileys

const MAX_RECONNECT_ATTEMPTS = 5

if (!Array.isArray(global.conns)) global.conns = []
if (!(global._lidToPhone instanceof Map)) global._lidToPhone = new Map()
if (!(global._installingLock instanceof Set)) global._installingLock = new Set()
if (!global._pendingInstall || typeof global._pendingInstall !== 'object') global._pendingInstall = {}
if (!(global._pairingCooldown instanceof Map)) global._pairingCooldown = new Map()

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

export function getSessionBase() {
  return global.jadi || 'Sessions/SubBot'
}

export function extractNumber(input) {
  const cleaned = String(input || '').replace(/\s+/g, '').replace(/^\+/, '')
  const match = cleaned.match(/\d+/)
  return match ? match[0] : ''
}

export function isValidPhoneNumber(number) {
  try {
    if (!number || number.length < 7 || number.length > 15) return false
    const pn = PhoneNumber('+' + number)
    return pn.isValid() || pn.isPossible()
  } catch {
    return number.length >= 7 && number.length <= 15
  }
}

export function extractNumberFromVcard(vcard) {
  if (!vcard) return { number: null, hasOnlyLid: false }
  const waidMatch = vcard.match(/waid=(\+?\d+)/)
  if (waidMatch) return { number: waidMatch[1].replace(/\D/g, ''), hasOnlyLid: false }
  const telMatch = vcard.match(/TEL[^:]*:(\+?\d+)/)
  if (telMatch) return { number: telMatch[1].replace(/\D/g, ''), hasOnlyLid: false }
  const lidMatch = vcard.match(/X-WA-LID:(\d+)/)
  if (lidMatch) return { number: null, hasOnlyLid: true, lid: lidMatch[1] }
  return { number: null, hasOnlyLid: false }
}

export async function convertLidToNumber(lid, conn) {
  if (!lid) return null
  if (global._lidToPhone.has(lid)) return global._lidToPhone.get(lid)

  if (lid.endsWith('@s.whatsapp.net')) {
    const num = lid.match(/^(\d{7,15})/)?.[1]
    if (num) {
      global._lidToPhone.set(lid, num)
      return num
    }
  }

  if (lid.endsWith('@lid')) {
    if (global.lidToPn instanceof Map && global.lidToPn.has(lid)) {
      const num = global.lidToPn.get(lid)?.match(/^(\d{7,15})/)?.[1]
      if (num) {
        global._lidToPhone.set(lid, num)
        return num
      }
    }

    for (const sock of [conn, global.conn]) {
      try {
        if (sock?.signalRepository?.lidMapping?.getPNForLID) {
          const pn = await sock.signalRepository.lidMapping.getPNForLID(lid)
          if (pn) {
            const num = pn.match(/^(\d{7,15})/)?.[1]
            if (num) {
              global._lidToPhone.set(lid, num)
              linkLidAndPn(lid, pn)
              return num
            }
          }
        }
      } catch {}
    }
  }

  return null
}

export async function resolveSenderNumber(m, conn) {
  if (m.senderPn?.endsWith('@s.whatsapp.net')) {
    const num = m.senderPn.match(/^(\d{7,15})/)?.[1]
    if (num) return { number: num, source: 'senderPn' }
  }
  if (m.sender?.endsWith('@s.whatsapp.net')) {
    const num = m.sender.match(/^(\d{7,15})/)?.[1]
    if (num) return { number: num, source: 'sender@s.whatsapp.net' }
  }
  if (m.sender?.endsWith('@lid')) {
    const num = await convertLidToNumber(m.sender, conn)
    if (num) return { number: num, source: 'sender@lid' }
  }
  if (m.key?.participant) {
    if (m.key.participant.endsWith('@s.whatsapp.net')) {
      const num = m.key.participant.match(/^(\d{7,15})/)?.[1]
      if (num) return { number: num, source: 'key.participant' }
    }
    if (m.key.participant.endsWith('@lid')) {
      const num = await convertLidToNumber(m.key.participant, conn)
      if (num) return { number: num, source: 'key.participant@lid' }
    }
  }
  return { number: null, source: null }
}

export function isSubBotOnline(cleanNumber) {
  return global.conns.some((c) => {
    if (!c?.user) return false
    const ready = c.ws?.socket?.readyState
    if (ready !== undefined && ready === 3) return false
    const botNum = ownerCore.extractDigits(c.user?.jid || c.user?.id)
    return botNum === cleanNumber
  })
}

export function cleanupDeadSubBot(cleanNumber) {
  for (let i = global.conns.length - 1; i >= 0; i--) {
    const c = global.conns[i]
    const botNum = ownerCore.extractDigits(c?.user?.jid || c?.user?.id)
    const isClosed = c?.ws?.socket?.readyState === 3
    if (botNum === cleanNumber || isClosed) {
      if (botNum === cleanNumber) {
        c.__manualStop = true
        if (c.__healthTimer) clearInterval(c.__healthTimer)
        try { c.ev?.removeAllListeners() } catch {}
        try { c.ws?.close() } catch {}
        global.conns.splice(i, 1)
      }
    }
  }
}

export function stopSubBot(cleanNumber, deleteSession = true) {
  cleanupDeadSubBot(cleanNumber)
  if (deleteSession) {
    const dir = path.join(process.cwd(), getSessionBase(), cleanNumber)
    if (fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true })
    }
  }
  return true
}

export function stopAllSubBots(deleteSessions = false) {
  let count = 0
  for (let i = global.conns.length - 1; i >= 0; i--) {
    const c = global.conns[i]
    c.__manualStop = true
    if (c.__healthTimer) clearInterval(c.__healthTimer)
    try { c.ev?.removeAllListeners() } catch {}
    try { c.ws?.close() } catch {}
    global.conns.splice(i, 1)
    count++
  }
  if (deleteSessions) {
    const baseDir = path.join(process.cwd(), getSessionBase())
    if (fs.existsSync(baseDir)) {
      fs.rmSync(baseDir, { recursive: true, force: true })
      fs.mkdirSync(baseDir, { recursive: true, mode: 0o700 })
    }
  }
  return count
}

export function cleanDeadSessions() {
  const baseDir = path.join(process.cwd(), getSessionBase())
  if (!fs.existsSync(baseDir)) return 0
  let cleaned = 0
  for (const name of fs.readdirSync(baseDir)) {
    const full = path.join(baseDir, name)
    if (!fs.statSync(full).isDirectory()) continue
    const credsFile = path.join(full, 'creds.json')
    let valid = false
    if (fs.existsSync(credsFile)) {
      try {
        const creds = JSON.parse(fs.readFileSync(credsFile, 'utf8'))
        valid = Boolean(creds?.registered)
      } catch {}
    }
    if (!valid && !isSubBotOnline(extractNumber(name))) {
      fs.rmSync(full, { recursive: true, force: true })
      cleaned++
    }
  }
  return cleaned
}

export async function restartSubBot(cleanNumber) {
  const num = extractNumber(cleanNumber)
  if (!num) return { ok: false, reason: 'رقم غير صالح' }
  const sessionPath = path.join(process.cwd(), getSessionBase(), num)
  if (!fs.existsSync(path.join(sessionPath, 'creds.json'))) {
    return { ok: false, reason: 'لا توجد جلسة مسجلة لهذا الرقم' }
  }
  cleanupDeadSubBot(num)
  await sleep(500)
  await startSubBot({ sessionPath, number: num, isRestore: true })
  return { ok: true, number: num }
}

export function listActiveSubBots() {
  return global.conns
    .filter(c => c?.user && c.ws?.socket?.readyState !== 3)
    .map(c => ({
      number: ownerCore.extractDigits(c.user?.jid || c.user?.id),
      name: c.user?.name || 'Sub-Bot',
      jid: c.user?.jid || c.user?.id,
      startedAt: c.startedAt || Date.now(),
      messagesHandled: c.messagesHandled || 0
    }))
}

export function getSavedSessions() {
  const baseDir = path.join(process.cwd(), getSessionBase())
  if (!fs.existsSync(baseDir)) return []
  return fs.readdirSync(baseDir)
    .filter(name => fs.existsSync(path.join(baseDir, name, 'creds.json')))
    .map(name => {
      const num = extractNumber(name)
      return {
        number: num,
        online: isSubBotOnline(num)
      }
    })
}

async function joinConfiguredChannels(sock, label) {
  const channels = Object.entries(global.ch || {})
    .filter(([, v]) => typeof v === 'string' && v.endsWith('@newsletter'))
  for (const [, channelId] of channels) {
    try {
      await sock.newsletterFollow(channelId)
      Terminal.subbot(label, `Followed newsletter ${channelId}`, 'ok')
    } catch {}
  }
}

async function requestSubBotPairingCode(sock, cleanNumber) {
  const randCode = Array.from({ length: 8 }, () => '123456789ABCDEFGHJKLMNPQRSTVWXYZ'[Math.floor(Math.random() * 32)]).join('')
  const custom = String(global.pairingCode || randCode).replace(/[^A-Za-z0-9]/g, '').slice(0, 8)
  try {
    const code = await sock.requestPairingCode(cleanNumber, custom || undefined)
    return code?.match(/.{1,4}/g)?.join('-') || code
  } catch (err) {
    const msg = String(err?.message || err || '').toLowerCase()
    if (msg.includes('rate') || msg.includes('overlimit') || msg.includes('429')) {
      throw err
    }
    const fallback = await sock.requestPairingCode(cleanNumber)
    return fallback?.match(/.{1,4}/g)?.join('-') || fallback
  }
}

export async function startSubBot({
  sessionPath,
  number,
  m = null,
  parentConn = null,
  isRestore = false
} = {}) {
  const cleanNumber = extractNumber(number || path.basename(sessionPath))
  if (!isRestore) {
    const blockedUntil = global._pairingCooldown.get(cleanNumber) || 0
    if (Date.now() < blockedUntil) {
      const waitSec = Math.ceil((blockedUntil - Date.now()) / 1000)
      if (m?.chat && parentConn) {
        await parentConn.reply(m.chat, `⏳ هذا الرقم تحت قيود واتساب المؤقتة (rate-overlimit). انتظر *${waitSec} ثانية* ثم أعد المحاولة.`, m).catch(() => {})
      }
      return null
    }
  }
  if (!fs.existsSync(sessionPath)) fs.mkdirSync(sessionPath, { recursive: true, mode: 0o700 })

  let version = [2, 3000, 1015901307]
  try {
    const fetched = await fetchLatestBaileysVersion()
    if (Array.isArray(fetched?.version)) version = fetched.version
  } catch {}

  const { state, saveCreds } = await useMultiFileAuthState(sessionPath)
  const msgRetryCounterCache = new NodeCache({ stdTTL: 600, checkperiod: 60 })
  const logger = pino({ level: 'silent' })

  const connectionOptions = {
    version,
    logger,
    printQRInTerminal: false,
    mobile: false,
    browser: Browsers.ubuntu('Chrome'),
    auth: {
      creds: state.creds,
      keys: makeCacheableSignalKeyStore(state.keys, logger)
    },
    markOnlineOnConnect: true,
    generateHighQualityLinkPreview: true,
    syncFullHistory: false,
    defaultQueryTimeoutMs: 60000,
    connectTimeoutMs: 60000,
    keepAliveIntervalMs: 25000,
    retryRequestDelayMs: 2000,
    maxMsgRetryCount: 5,
    msgRetryCounterCache,
    cachedGroupMetadata: async (jid) => groupMetadataCache.get(jid),
    getMessage: getMessageFromStore,
    emitOwnEvents: true
  }

  let sock = null
  let reconnectAttempts = 0
  let pairingRequested = false
  let notifiedOpen = false
  let stopped = false

  const mainHandlerMod = await import('../handler.js')

  const createSocket = () => {
    const s = makeWASocket(connectionOptions)
    s.isInit = true
    s.isSubBot = true
    s.startedAt = Date.now()
    s.messagesHandled = 0

    attachButtonsCore(s, connectionOptions)
    bindStoreEvents(s)

    s.games = gamesCore
    s.autoreply = autoreplyCore
    s.ownerSystem = ownerCore
    s.groupsSystem = groupsCore

    s.decodeJid = (jid) => {
      if (!jid) return ''
      if (/:\d+@/gi.test(jid)) {
        const decode = jidDecode(jid) || {}
        return decode.user && decode.server ? `${decode.user}@${decode.server}` : jid
      }
      return jid
    }

    s.getName = async (jid) => {
      const id = s.decodeJid(jid)
      if (!id) return 'Unknown'
      if (id.endsWith('@g.us')) {
        let meta = groupMetadataCache.get(id)
        if (!meta) {
          try {
            meta = await s.groupMetadata(id)
            if (meta) groupMetadataCache.set(id, meta)
          } catch {}
        }
        return meta?.subject || 'Group'
      }
      return global.db?.data?.users?.[id]?.name || id.split('@')[0]
    }

    return s
  }

  const bindEvents = (s) => {
    s.ev.on('creds.update', saveCreds)

    s.ev.on('messages.upsert', async (chatUpdate) => {
      if (chatUpdate.type !== 'notify' && chatUpdate.type !== 'append') return
      if (!Array.isArray(chatUpdate.messages)) return
      for (const rawMsg of chatUpdate.messages) {
        if (!rawMsg?.message || rawMsg.key?.remoteJid === 'status@broadcast') continue
        s.messagesHandled = (s.messagesHandled || 0) + 1
        Promise.resolve(mainHandlerMod.handler(s, rawMsg, chatUpdate)).catch(() => {})
      }
    })

    s.ev.on('group-participants.update', async (update) => {
      Promise.resolve(mainHandlerMod.participantsUpdate(s, update)).catch(() => {})
    })

    s.ev.on('call', async (calls) => {
      Promise.resolve(mainHandlerMod.callUpdate(s, calls)).catch(() => {})
    })

    s.ev.on('connection.update', async (update) => {
      if (stopped || s.__manualStop) return
      const { connection, lastDisconnect, qr } = update

      if (!s.authState?.creds?.registered && !pairingRequested && !isRestore && (connection === 'connecting' || !!qr)) {
        pairingRequested = true
        try {
          await sleep(3000)
          if (s.authState?.creds?.registered || stopped) return
          const codeBot = await requestSubBotPairingCode(s, cleanNumber)
          Terminal.subbot(cleanNumber, `Pairing Code: ${codeBot}`, 'ok')

          if (codeBot && m?.chat && parentConn) {
            const caption = [
              `⚡ *تنصيب بوت فرعي - ${global.botname}*`,
              ``,
              `🔑 *الكود:* \`${codeBot}\``,
              ``,
              `📱 *الخطوات (واتساب عادي أو أعمال):*`,
              `1️⃣ افتح واتساب على الرقم *${cleanNumber}*`,
              `2️⃣ الأجهزة المرتبطة ← ربط جهاز`,
              `3️⃣ ربط برقم الهاتف ← أدخل الكود أعلاه`,
              ``,
              `⏳ صلاحية الكود محدودة — يرجى إدخاله سريعاً.`
            ].join('\n')

            try {
              const buttons = [{ type: 'copy', text: '📋 نسخ الكود', copy: codeBot }]
              if (global.channel) buttons.push({ type: 'url', text: '📢 قناة البوت', url: global.channel })
              await parentConn.sendButtons(m.chat, {
                title: `🤖 ${global.botname} Sub-Bot`,
                body: caption,
                footer: global.textbot || global.botname,
                image: global.banner || undefined,
                quoted: m.fakeObj,
                buttons
              })
            } catch {
              await parentConn.sendMessage(m.chat, { text: caption }, { quoted: m.fakeObj }).catch(() => {})
            }
          }
        } catch (err) {
          stopped = true
          s.__manualStop = true
          const errMsg = String(err?.message || err || '')
          const isRateLimit = /rate|overlimit|429/i.test(errMsg)
          if (isRateLimit) {
            global._pairingCooldown.set(cleanNumber, Date.now() + 120000)
          }
          Terminal.subbot(cleanNumber, `Pairing request failed: ${errMsg}`, 'err')
          if (s.__healthTimer) clearInterval(s.__healthTimer)
          try { s.ev?.removeAllListeners() } catch {}
          try { s.ws?.close() } catch {}
          cleanupDeadSubBot(cleanNumber)
          if (!s.authState?.creds?.registered) {
            try { fs.rmSync(sessionPath, { recursive: true, force: true }) } catch {}
          }
          if (m?.chat && parentConn) {
            const userMsg = isRateLimit
              ? `❌ *تم حظر طلبات الاقتران مؤقتاً من واتساب (rate-overlimit)*\nانتظر *دقيقتين* قبل المحاولة مرة أخرى للرقم *${cleanNumber}*.`
              : `❌ فشل طلب كود الاقتران:\n${errMsg}`
            await parentConn.reply(m.chat, userMsg, m).catch(() => {})
          }
        }
      }

      if (connection === 'open') {
        reconnectAttempts = 0
        s.isInit = true
        const botId = s.decodeJid(s.user?.id || '')
        s.user.jid = botId
        if (s.user?.lid && botId) linkLidAndPn(s.user.lid, botId)

        cleanupDeadSubBot(cleanNumber)
        s.__manualStop = false
        global.conns.push(s)
        Terminal.subbot(cleanNumber, `Connected (${botId})`, 'ok')

        setTimeout(() => joinConfiguredChannels(s, cleanNumber), 4000)

        if (m?.chat && parentConn && !notifiedOpen && !isRestore) {
          notifiedOpen = true
          await parentConn.reply(
            m.chat,
            `✅ *تم ربط البوت الفرعي بنجاح!*\n\n📱 *الرقم:* ${cleanNumber}\n🤖 *النظام:* ${global.botname}\n⚡ جاهز الآن للعمل بجميع الأنظمة والأزرار.`,
            m
          ).catch(() => {})
        }
      }

      if (connection === 'close') {
        if (s.__manualStop) return
        const statusCode = new Boom(lastDisconnect?.error)?.output?.statusCode
        const reason = lastDisconnect?.error?.message || `Code ${statusCode || 'unknown'}`

        if (
          !s.authState?.creds?.registered ||
          /rate|overlimit|429/i.test(reason) ||
          statusCode === DisconnectReason.loggedOut ||
          statusCode === DisconnectReason.connectionReplaced ||
          statusCode === 401 ||
          statusCode === 403 ||
          statusCode === 405 ||
          statusCode === 440
        ) {
          stopped = true
          Terminal.subbot(cleanNumber, `Terminated (${reason})`, 'warn')
          cleanupDeadSubBot(cleanNumber)
          if (statusCode === 401 || statusCode === 403 || statusCode === 405) {
            try { fs.rmSync(sessionPath, { recursive: true, force: true }) } catch {}
          }
          return
        }

        if (reconnectAttempts < MAX_RECONNECT_ATTEMPTS) {
          reconnectAttempts++
          const delay = Math.min(2000 * Math.pow(1.8, reconnectAttempts), 30000)
          Terminal.subbot(cleanNumber, `Disconnected (${reason}). Retry ${reconnectAttempts}/${MAX_RECONNECT_ATTEMPTS} in ${(delay / 1000).toFixed(1)}s`, 'warn')

          if (s.__healthTimer) clearInterval(s.__healthTimer)
          try { s.ev?.removeAllListeners() } catch {}
          try { s.ws?.close() } catch {}

          await sleep(delay)
          if (stopped) return
          sock = createSocket()
          bindEvents(sock)
        } else {
          stopped = true
          Terminal.subbot(cleanNumber, 'Max reconnect attempts reached. Cleaning up.', 'err')
          cleanupDeadSubBot(cleanNumber)
        }
      }
    })

    s.__healthTimer = setInterval(() => {
      if (stopped || s.__manualStop || !s.ws?.socket) return
      if (s.ws.socket.readyState === 3 && !s.user) {
        clearInterval(s.__healthTimer)
        cleanupDeadSubBot(cleanNumber)
      }
    }, 60000)
    s.__healthTimer.unref?.()
  }

  sock = createSocket()
  bindEvents(sock)
  return sock
}

let restoredOnce = false
export async function restoreSubBots() {
  if (restoredOnce) return
  restoredOnce = true

  const baseDir = path.join(process.cwd(), getSessionBase())
  if (!fs.existsSync(baseDir)) return

  const folders = fs.readdirSync(baseDir).filter((name) => {
    const full = path.join(baseDir, name)
    const credsFile = path.join(full, 'creds.json')
    if (!fs.statSync(full).isDirectory() || !fs.existsSync(credsFile)) return false
    try {
      const creds = JSON.parse(fs.readFileSync(credsFile, 'utf8'))
      return Boolean(creds?.registered)
    } catch {
      return false
    }
  })

  if (!folders.length) return
  Terminal.info('SUBBOT', `Restoring ${folders.length} saved sub-bot session(s)...`)

  for (const folder of folders) {
    const clean = extractNumber(folder)
    if (!clean || isSubBotOnline(clean)) continue
    const sessionPath = path.join(baseDir, folder)
    startSubBot({ sessionPath, number: clean, isRestore: true }).catch((err) => {
      Terminal.subbot(clean, `Restore failed: ${err.message}`, 'err')
    })
    await sleep(1500)
  }
}

export default {
  getSessionBase,
  extractNumber,
  isValidPhoneNumber,
  extractNumberFromVcard,
  convertLidToNumber,
  resolveSenderNumber,
  isSubBotOnline,
  cleanupDeadSubBot,
  stopSubBot,
  stopAllSubBots,
  cleanDeadSessions,
  restartSubBot,
  listActiveSubBots,
  getSavedSessions,
  startSubBot,
  restoreSubBots
}
