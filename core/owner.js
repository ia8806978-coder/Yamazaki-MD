import { jidNormalizedUser } from '@whiskeysockets/baileys'
import { ensureUser, scheduleSave } from './database.js'

export function extractDigits(value) {
  if (!value) return ''
  return String(value).split('@')[0].split(':')[0].replace(/\D/g, '')
}

export function resolveAllIdentifiers(jid, conn = null, m = null) {
  const ids = new Set()
  const candidates = [
    jid,
    m?.sender,
    m?.senderPn,
    m?.participant,
    m?.key?.participant,
    m?.key?.participantAlt
  ].filter(Boolean)

  for (const c of candidates) {
    const s = String(c)
    ids.add(s)
    const digits = extractDigits(s)
    if (digits) ids.add(digits)

    if (conn?.decodeJid) {
      try {
        const decoded = conn.decodeJid(s)
        if (decoded) {
          ids.add(decoded)
          const dDigits = extractDigits(decoded)
          if (dDigits) ids.add(dDigits)
        }
      } catch {}
    }

    if (s.endsWith('@lid') && global.lidToPn instanceof Map) {
      const pn = global.lidToPn.get(s)
      if (pn) {
        ids.add(pn)
        const pDigits = extractDigits(pn)
        if (pDigits) ids.add(pDigits)
      }
    }
  }

  return [...ids]
}

export function getRootOwners() {
  const list = []
  if (Array.isArray(global.owner)) {
    for (const entry of global.owner) {
      const raw = Array.isArray(entry) ? entry[0] : entry
      const digits = extractDigits(raw)
      if (digits) list.push(digits)
    }
  }
  return [...new Set(list)]
}

export function getAllOwners() {
  const root = getRootOwners()
  const dynamic = Array.isArray(global.db?.data?.settings?.owners)
    ? global.db.data.settings.owners.map(extractDigits).filter(Boolean)
    : []
  const suittags = Array.isArray(global.suittag)
    ? global.suittag.map(extractDigits).filter(Boolean)
    : []
  return [...new Set([...root, ...dynamic, ...suittags])]
}

export function getAllMods() {
  const dynamic = Array.isArray(global.db?.data?.settings?.mods)
    ? global.db.data.settings.mods.map(extractDigits).filter(Boolean)
    : []
  return [...new Set(dynamic)]
}

export function getAllPrems() {
  const base = Array.isArray(global.prems)
    ? global.prems.map(extractDigits).filter(Boolean)
    : []
  const dynamic = Array.isArray(global.db?.data?.settings?.prems)
    ? global.db.data.settings.prems.map(extractDigits).filter(Boolean)
    : []
  return [...new Set([...base, ...dynamic])]
}

export function isROwner(jid, conn = null, m = null) {
  const ids = resolveAllIdentifiers(jid, conn, m)
  const botDigits = extractDigits(conn?.user?.jid || conn?.user?.id)
  if (m?.fromMe && botDigits && ids.includes(botDigits)) return true

  const roots = getRootOwners()
  return roots.some(r => ids.includes(r))
}

export function isOwner(jid, conn = null, m = null) {
  if (isROwner(jid, conn, m)) return true
  const ids = resolveAllIdentifiers(jid, conn, m)
  const owners = getAllOwners()
  return owners.some(o => ids.includes(o))
}

export function isMods(jid, conn = null, m = null) {
  if (isOwner(jid, conn, m)) return true
  const ids = resolveAllIdentifiers(jid, conn, m)
  const mods = getAllMods()
  return mods.some(mod => ids.includes(mod))
}

export function isPrems(jid, conn = null, m = null) {
  if (isMods(jid, conn, m)) return true
  const ids = resolveAllIdentifiers(jid, conn, m)
  const prems = getAllPrems()
  return prems.some(p => ids.includes(p))
}

export function addOwner(target) {
  const digits = extractDigits(target)
  if (!digits || digits.length < 7) return { ok: false, reason: 'رقم غير صالح' }
  if (!global.db?.data?.settings) return { ok: false, reason: 'قاعدة البيانات غير مهيأة' }
  global.db.data.settings.owners = global.db.data.settings.owners || []
  if (getAllOwners().includes(digits)) return { ok: false, reason: 'الرقم مضاف كأونر بالفعل' }
  global.db.data.settings.owners.push(digits)
  scheduleSave()
  return { ok: true, number: digits }
}

export function removeOwner(target) {
  const digits = extractDigits(target)
  if (!digits) return { ok: false, reason: 'رقم غير صالح' }
  if (getRootOwners().includes(digits)) {
    return { ok: false, reason: 'لا يمكن حذف المالك الأساسي من settings.js' }
  }
  const list = global.db?.data?.settings?.owners || []
  const idx = list.findIndex(x => extractDigits(x) === digits)
  if (idx === -1) return { ok: false, reason: 'الرقم غير موجود في قائمة الأونرز الإضافيين' }
  list.splice(idx, 1)
  scheduleSave()
  return { ok: true, number: digits }
}

export function addPrem(target) {
  const digits = extractDigits(target)
  if (!digits || digits.length < 7) return { ok: false, reason: 'رقم غير صالح' }
  global.db.data.settings.prems = global.db.data.settings.prems || []
  if (getAllPrems().includes(digits)) return { ok: false, reason: 'المستخدم مميز بالفعل' }
  global.db.data.settings.prems.push(digits)
  scheduleSave()
  return { ok: true, number: digits }
}

export function removePrem(target) {
  const digits = extractDigits(target)
  const list = global.db?.data?.settings?.prems || []
  const idx = list.findIndex(x => extractDigits(x) === digits)
  if (idx === -1) return { ok: false, reason: 'المستخدم غير موجود في قائمة المميزين' }
  list.splice(idx, 1)
  scheduleSave()
  return { ok: true, number: digits }
}

export function banUser(jid, state = true) {
  const target = normalizeJid(jid) || jid
  if (!target) return { ok: false, reason: 'معرف غير صالح' }
  const u = ensureUser(target)
  if (!u) return { ok: false, reason: 'تعذر الوصول للمستخدم' }
  u.banned = Boolean(state)
  scheduleSave()
  return { ok: true, jid: target, banned: u.banned }
}

export function normalizeJid(target) {
  const digits = extractDigits(target)
  return digits ? jidNormalizedUser(`${digits}@s.whatsapp.net`) : ''
}

export default {
  extractDigits,
  resolveAllIdentifiers,
  getRootOwners,
  getAllOwners,
  getAllMods,
  getAllPrems,
  isROwner,
  isOwner,
  isMods,
  isPrems,
  addOwner,
  removeOwner,
  addPrem,
  removePrem,
  banUser,
  normalizeJid
}
