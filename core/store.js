import NodeCache from 'node-cache'

// Bounded caches to prevent memory leaks and rate-limit / decryption loops
export const messageCache = new NodeCache({ stdTTL: 60 * 30, checkperiod: 120, maxKeys: 5000 })
export const groupMetadataCache = new NodeCache({ stdTTL: 60 * 5, checkperiod: 60, maxKeys: 500 })
export const msgRetryCounterCache = new NodeCache({ stdTTL: 60 * 10, checkperiod: 60 })

// Bidirectional LID <-> PN map (Baileys v7 compatibility)
if (!(global.lidToPn instanceof Map)) global.lidToPn = new Map()
if (!(global.pnToLid instanceof Map)) global.pnToLid = new Map()

export function linkLidAndPn(lid, pn) {
  if (!lid || !pn) return
  const cleanLid = String(lid).includes('@lid') ? String(lid) : `${String(lid).replace(/\D/g, '')}@lid`
  const cleanPn = String(pn).includes('@s.whatsapp.net') ? String(pn) : `${String(pn).replace(/\D/g, '')}@s.whatsapp.net`
  if (!cleanLid.startsWith('@') && !cleanPn.startsWith('@')) {
    global.lidToPn.set(cleanLid, cleanPn)
    global.pnToLid.set(cleanPn, cleanLid)
  }
}

export function saveMessageToStore(msg) {
  if (!msg?.key?.id || !msg?.message) return
  const remoteJid = msg.key.remoteJid || ''
  const key = `${remoteJid}:${msg.key.id}`
  messageCache.set(key, msg.message)
  messageCache.set(msg.key.id, msg.message)
}

export async function getMessageFromStore(key) {
  if (!key?.id) return undefined
  const byComposite = messageCache.get(`${key.remoteJid || ''}:${key.id}`)
  if (byComposite) return byComposite
  return messageCache.get(key.id) || undefined
}

export function bindStoreEvents(conn) {
  conn.ev.on('messages.upsert', ({ messages }) => {
    if (!Array.isArray(messages)) return
    for (const msg of messages) {
      saveMessageToStore(msg)
      if (msg.key?.participant && msg.key?.participantAlt) {
        linkLidAndPn(msg.key.participant, msg.key.participantAlt)
      }
      if (msg.key?.remoteJid?.endsWith('@lid') && msg.key?.remoteJidAlt) {
        linkLidAndPn(msg.key.remoteJid, msg.key.remoteJidAlt)
      }
    }
  })

  conn.ev.on('contacts.upsert', (contacts) => {
    if (!Array.isArray(contacts)) return
    for (const c of contacts) {
      if (c.id?.endsWith('@lid') && c.phoneNumber) {
        linkLidAndPn(c.id, c.phoneNumber)
      } else if (c.lid && c.id?.endsWith('@s.whatsapp.net')) {
        linkLidAndPn(c.lid, c.id)
      }
    }
  })

  conn.ev.on('groups.update', (updates) => {
    if (!Array.isArray(updates)) return
    for (const u of updates) {
      if (u.id) groupMetadataCache.del(u.id)
    }
  })

  conn.ev.on('group-participants.update', ({ id }) => {
    if (id) groupMetadataCache.del(id)
  })
}

export default {
  messageCache,
  groupMetadataCache,
  msgRetryCounterCache,
  linkLidAndPn,
  saveMessageToStore,
  getMessageFromStore,
  bindStoreEvents
}
