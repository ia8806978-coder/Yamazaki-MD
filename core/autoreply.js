import { scheduleSave } from './database.js'

const cooldownMap = new Map()
const COOLDOWN_MS = 4000

const DEFAULT_RULES = [
  {
    id: 'builtin_salam',
    trigger: 'السلام عليكم',
    matchType: 'contains',
    reply: 'وعليكم السلام ورحمة الله وبركاته 🌿\nأهلاً بك في *Yamazaki bot*! اكتب *.اوامر* لعرض القائمة.',
    builtin: true
  },
  {
    id: 'builtin_bot',
    trigger: 'بوت',
    matchType: 'exact',
    reply: 'نعم، معك *Yamazaki bot* ⚡\nاكتب *.اوامر* أو اضغط على الأزرار للتفاعل.',
    builtin: true
  },
  {
    id: 'builtin_yamazaki',
    trigger: 'يامازاكي',
    matchType: 'exact',
    reply: 'تحت أمرك ⚡ اكتب *.اوامر* لبدء الاستخدام.',
    builtin: true
  }
]

function getCustomRules() {
  if (!global.db?.data) return []
  if (!Array.isArray(global.db.data.autoreplies)) global.db.data.autoreplies = []
  return global.db.data.autoreplies
}

export function listAutoReplies() {
  return [...DEFAULT_RULES, ...getCustomRules()]
}

export function addAutoReply({ trigger, reply, matchType = 'contains', createdBy = '' }) {
  if (!trigger || !reply) return { ok: false, reason: 'يجب تحديد الكلمة والرد' }
  const rules = getCustomRules()
  const cleanTrigger = String(trigger).trim()
  const exists = rules.find(r => r.trigger.toLowerCase() === cleanTrigger.toLowerCase())
  if (exists) {
    exists.reply = reply
    exists.matchType = matchType
    scheduleSave()
    return { ok: true, updated: true, rule: exists }
  }
  const rule = {
    id: `ar_${Date.now()}`,
    trigger: cleanTrigger,
    reply: String(reply),
    matchType,
    createdBy,
    createdAt: Date.now()
  }
  rules.push(rule)
  scheduleSave()
  return { ok: true, updated: false, rule }
}

export function removeAutoReply(triggerOrId) {
  const rules = getCustomRules()
  const needle = String(triggerOrId || '').trim().toLowerCase()
  const idx = rules.findIndex(
    r => r.id.toLowerCase() === needle || r.trigger.toLowerCase() === needle
  )
  if (idx === -1) return { ok: false, reason: 'الرد التلقائي غير موجود' }
  const [removed] = rules.splice(idx, 1)
  scheduleSave()
  return { ok: true, removed }
}

function matchesRule(text, rule) {
  const input = String(text || '').trim().toLowerCase()
  const trig = String(rule.trigger || '').trim().toLowerCase()
  if (!input || !trig) return false

  switch (rule.matchType) {
    case 'exact':
      return input === trig
    case 'startsWith':
      return input.startsWith(trig)
    case 'regex':
      try {
        return new RegExp(rule.trigger, 'i').test(text)
      } catch {
        return false
      }
    case 'contains':
    default:
      return input.includes(trig)
  }
}

export async function handleAutoReply(m, conn) {
  if (!m || m.fromMe || !m.text) return false
  if (global.db?.data?.settings?.autoReply === false) return false
  if (global.db?.data?.chats?.[m.chat]?.autoReply === false) return false

  // Ignore commands so auto-reply never steals command invocations
  const prefixRegex = global.prefix instanceof RegExp ? global.prefix : /^[.!/#]/
  if (prefixRegex.test(m.text.trim())) return false

  const rules = listAutoReplies()
  const matched = rules.find(r => matchesRule(m.text, r))
  if (!matched) return false

  const cdKey = `${m.chat}:${matched.id}`
  const last = cooldownMap.get(cdKey) || 0
  if (Date.now() - last < COOLDOWN_MS) return false
  cooldownMap.set(cdKey, Date.now())

  try {
    await conn.reply(m.chat, matched.reply, m)
    return true
  } catch {
    return false
  }
}

export default {
  listAutoReplies,
  addAutoReply,
  removeAutoReply,
  handleAutoReply
}
