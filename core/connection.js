import * as Baileys from '@whiskeysockets/baileys'
import { Boom } from '@hapi/boom'
import pino from 'pino'
import qrcode from 'qrcode-terminal'
import readline from 'readline'
import fs from 'fs'
import path from 'path'

import Terminal from './terminal.js'
import { playStartupSound } from './sound.js'
import { attachButtonsCore } from './buttons.js'
import {
  groupMetadataCache,
  msgRetryCounterCache,
  getMessageFromStore,
  bindStoreEvents,
  linkLidAndPn
} from './store.js'
import ownerCore from './owner.js'
import gamesCore from './games.js'
import autoreplyCore from './autoreply.js'
import groupsCore from './groups.js'
import subbotCore from './subbot.js'

const makeWASocket = Baileys.default || Baileys.makeWASocket
const {
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
  makeCacheableSignalKeyStore,
  jidDecode,
  Browsers
} = Baileys

let isReconnecting = false
let reconnectAttempt = 0
let activeSocket = null
let pairingRequested = false

function askQuestion(query) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
  return new Promise(resolve => {
    rl.question(query, answer => {
      rl.close()
      resolve(answer.trim())
    })
  })
}

function getBackoffDelay(attempt) {
  const base = Math.min(2000 * Math.pow(1.8, attempt), 60000)
  const jitter = Math.floor(Math.random() * 1000)
  return Math.floor(base + jitter)
}

async function requestCustomPairingCode(conn, phone) {
  const randCode = Array.from({ length: 8 }, () => '123456789ABCDEFGHJKLMNPQRSTVWXYZ'[Math.floor(Math.random() * 32)]).join('')
  const custom = String(global.pairingCode || randCode).replace(/[^A-Za-z0-9]/g, '').slice(0, 8)
  try {
    const code = await conn.requestPairingCode(phone, custom || undefined)
    return code?.match(/.{1,4}/g)?.join('-') || code
  } catch {
    const fallback = await conn.requestPairingCode(phone)
    return fallback?.match(/.{1,4}/g)?.join('-') || fallback
  }
}

export async function startConnection(handlerExports) {
  if (isReconnecting) return activeSocket
  isReconnecting = true

  const onMessageHandler = typeof handlerExports === 'function' ? handlerExports : handlerExports?.handler
  const onParticipantsUpdate = handlerExports?.participantsUpdate
  const onCallUpdate = handlerExports?.callUpdate

  try {
    const sessionDir = path.join(process.cwd(), global.sessions || 'Sessions/Principal')
    if (!fs.existsSync(sessionDir)) fs.mkdirSync(sessionDir, { recursive: true, mode: 0o700 })

    const { state, saveCreds } = await useMultiFileAuthState(sessionDir)

    let version = [2, 3000, 1015901307]
    try {
      const fetched = await fetchLatestBaileysVersion()
      if (Array.isArray(fetched?.version)) version = fetched.version
    } catch {
      Terminal.warn('CONN', 'Could not fetch latest WA version, using fallback')
    }

    const logger = pino({ level: 'silent' })
    const useQrArg = process.argv.includes('qr') || process.argv.includes('--qr')
    const usePairArg = process.argv.includes('pair') || process.argv.includes('--pair')

    let pairingPhone = (global.botNumber || '').replace(/\D/g, '')
    if (!state.creds.registered && !useQrArg && (usePairArg || pairingPhone)) {
      if (!pairingPhone) {
        pairingPhone = (await askQuestion('Enter WhatsApp phone number (Standard or Business, with country code e.g. 96879361317): ')).replace(/\D/g, '')
      }
    }

    const connectionOptions = {
      version,
      logger,
      printQRInTerminal: false,
      auth: {
        creds: state.creds,
        keys: makeCacheableSignalKeyStore(state.keys, logger)
      },
      browser: Browsers.ubuntu('Chrome'),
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

    const conn = makeWASocket(connectionOptions)
    activeSocket = conn
    global.conn = conn

    attachButtonsCore(conn, connectionOptions)
    bindStoreEvents(conn)

    conn.games = gamesCore
    conn.autoreply = autoreplyCore
    conn.ownerSystem = ownerCore
    conn.groupsSystem = groupsCore
    conn.subbot = subbotCore

    conn.decodeJid = (jid) => {
      if (!jid) return ''
      if (/:\d+@/gi.test(jid)) {
        const decode = jidDecode(jid) || {}
        return decode.user && decode.server ? `${decode.user}@${decode.server}` : jid
      }
      return jid
    }

    conn.getName = async (jid) => {
      const id = conn.decodeJid(jid)
      if (!id) return 'Unknown'
      if (id.endsWith('@g.us')) {
        let meta = groupMetadataCache.get(id)
        if (!meta) {
          try {
            meta = await conn.groupMetadata(id)
            if (meta) groupMetadataCache.set(id, meta)
          } catch {}
        }
        return meta?.subject || 'Group'
      }
      const user = global.db?.data?.users?.[id]
      return user?.name || id.split('@')[0]
    }

    conn.ev.on('creds.update', saveCreds)

    if (!state.creds.registered && pairingPhone && !pairingRequested) {
      pairingRequested = true
      setTimeout(async () => {
        try {
          if (conn.authState?.creds?.registered) return
          const formatted = await requestCustomPairingCode(conn, pairingPhone)
          Terminal.pairing(formatted)
        } catch (err) {
          Terminal.error('PAIRING', `Failed to request pairing code: ${err.message}`)
          pairingRequested = false
        }
      }, 3000)
    }

    conn.ev.on('connection.update', async (update) => {
      const { connection, lastDisconnect, qr } = update

      if (qr && !pairingPhone) {
        Terminal.info('AUTH', 'Scan this QR code with WhatsApp (Standard or Business) -> Linked Devices')
        qrcode.generate(qr, { small: true })
      }

      if (connection === 'connecting') {
        Terminal.info('CONN', 'Connecting to WhatsApp servers...')
      }

      if (connection === 'open') {
        reconnectAttempt = 0
        pairingRequested = false
        isReconnecting = false

        const botId = conn.decodeJid(conn.user?.id || '')
        conn.user.jid = botId
        if (conn.user?.lid && botId) {
          linkLidAndPn(conn.user.lid, botId)
        }

        Terminal.success('CONN', `Connected as ${conn.user?.name || global.botname} (${botId}) | NIXCODE v${conn.nix?.VERSION || '4.6'}`)
        playStartupSound()

        setTimeout(() => {
          subbotCore.restoreSubBots().catch(() => {})
        }, 3000)
      }

      if (connection === 'close') {
        const statusCode = new Boom(lastDisconnect?.error)?.output?.statusCode
        const reason = lastDisconnect?.error?.message || `Code ${statusCode || 'unknown'}`

        if (statusCode === DisconnectReason.loggedOut || statusCode === 401) {
          Terminal.error('CONN', `Session logged out (${reason}). Delete '${global.sessions}' and re-link.`)
          isReconnecting = false
          return
        }

        if (statusCode === DisconnectReason.connectionReplaced || statusCode === 440) {
          Terminal.warn('CONN', 'Connection replaced by another session. Stopping to prevent reconnect loop.')
          isReconnecting = false
          return
        }

        const delay = statusCode === DisconnectReason.restartRequired ? 1000 : getBackoffDelay(reconnectAttempt++)
        Terminal.warn('CONN', `Disconnected (${reason}). Reconnecting safely in ${(delay / 1000).toFixed(1)}s...`)

        isReconnecting = false
        setTimeout(() => {
          startConnection(handlerExports).catch(err => Terminal.error('CONN', 'Reconnect failed', err))
        }, delay)
      }
    })

    conn.ev.on('group-participants.update', async (update) => {
      if (typeof onParticipantsUpdate === 'function') {
        Promise.resolve(onParticipantsUpdate(conn, update)).catch(() => {})
      } else {
        Promise.resolve(groupsCore.handleGroupParticipantsUpdate(conn, update)).catch(() => {})
      }
    })

    conn.ev.on('call', async (calls) => {
      if (typeof onCallUpdate === 'function') {
        Promise.resolve(onCallUpdate(conn, calls)).catch(() => {})
      }
    })

    conn.ev.on('messages.upsert', async (chatUpdate) => {
      if (chatUpdate.type !== 'notify' && chatUpdate.type !== 'append') return
      if (!Array.isArray(chatUpdate.messages)) return

      for (const rawMsg of chatUpdate.messages) {
        if (!rawMsg?.message) continue
        if (rawMsg.key?.remoteJid === 'status@broadcast') continue
        if (typeof onMessageHandler === 'function') {
          Promise.resolve(onMessageHandler(conn, rawMsg, chatUpdate)).catch(err => {
            Terminal.error('HANDLER', `Unhandled message error: ${err.message}`, err)
          })
        }
      }
    })

    isReconnecting = false
    return conn
  } catch (err) {
    isReconnecting = false
    const delay = getBackoffDelay(reconnectAttempt++)
    Terminal.error('CONN', `Startup connection error: ${err.message}. Retrying in ${(delay / 1000).toFixed(1)}s...`, err)
    setTimeout(() => startConnection(handlerExports), delay)
    return null
  }
}

export default { startConnection }
