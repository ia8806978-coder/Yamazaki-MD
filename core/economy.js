import { ensureUser, scheduleSave } from './database.js'

export const CURRENCY = 'يامازاكي كوين'

export const RANKS = [
  { min: 65, title: 'إمبراطور يامازاكي 👑' },
  { min: 45, title: 'أسطورة 🐉' },
  { min: 30, title: 'نخبة 💎' },
  { min: 20, title: 'محترف 🛡️' },
  { min: 10, title: 'مقاتل ⚔️' },
  { min: 5, title: 'مغامر ⚡' },
  { min: 1, title: 'مبتدئ 🌱' }
]

export function getRank(level = 1) {
  const lvl = Math.max(1, Number(level) || 1)
  return (RANKS.find((r) => lvl >= r.min) || RANKS[RANKS.length - 1]).title
}

export function totalXpForLevel(level = 1) {
  const l = Math.max(1, Number(level) || 1)
  return 250 * (l - 1) * l
}

export function xpNeededForNext(level = 1) {
  const l = Math.max(1, Number(level) || 1)
  return l * 500
}

export function calcLevelFromXp(exp = 0) {
  const x = Math.max(0, Number(exp) || 0)
  return Math.max(1, Math.floor((1 + Math.sqrt(1 + (4 * x) / 250)) / 2))
}

export function getLevelProgress(user) {
  const exp = Math.max(0, Number(user?.exp) || 0)
  const level = calcLevelFromXp(exp)
  const floorXp = totalXpForLevel(level)
  const stepXp = xpNeededForNext(level)
  const inLevelXp = Math.max(0, exp - floorXp)
  const percent = Math.min(100, Math.floor((inLevelXp / stepXp) * 100))
  const filled = Math.max(0, Math.min(10, Math.round(percent / 10)))
  const bar = '█'.repeat(filled) + '░'.repeat(10 - filled)
  return {
    level,
    exp,
    inLevelXp,
    stepXp,
    remaining: Math.max(0, stepXp - inLevelXp),
    percent,
    bar,
    role: getRank(level)
  }
}

export function generateAccountNumber(jid = '') {
  const digits = String(jid).split('@')[0].split(':')[0].replace(/\D/g, '')
  const tail = digits.slice(-6).padStart(6, '0')
  let hash = 0
  for (let i = 0; i < digits.length; i++) {
    hash = (hash * 31 + digits.charCodeAt(i)) % 9000
  }
  const code = String(1000 + hash).slice(0, 4)
  return `YMZ-${code}-${tail}`
}

export function ensureAccountNumber(user, jid = '') {
  if (!user) return ''
  if (!user.accountNumber) {
    user.accountNumber = generateAccountNumber(jid)
  }
  return user.accountNumber
}

export function addXpAndCoins(user, { xp = 0, coins = 0, bankCoins = 0 } = {}) {
  if (!user) return null
  const oldLevel = Math.max(1, Number(user.level) || calcLevelFromXp(user.exp || 0))
  user.exp = Math.max(0, (Number(user.exp) || 0) + Math.max(0, Number(xp) || 0))
  user.money = Math.max(0, (Number(user.money) || 0) + (Number(coins) || 0))
  user.bank = Math.max(0, (Number(user.bank) || 0) + (Number(bankCoins) || 0))

  const newLevel = calcLevelFromXp(user.exp)
  const leveledUp = newLevel > oldLevel
  let bonusCoins = 0

  if (leveledUp) {
    for (let l = oldLevel + 1; l <= newLevel; l++) {
      bonusCoins += l * 150
    }
    user.money += bonusCoins
  }

  user.level = newLevel
  user.role = getRank(newLevel)
  scheduleSave()

  return {
    leveledUp,
    oldLevel,
    newLevel,
    bonusCoins,
    role: user.role,
    xp,
    coins
  }
}

export function findUserByAccountOrMention(query, m) {
  const users = global.db?.data?.users || {}
  const mentioned = m?.mentionedJid?.[0] || m?.quoted?.sender
  if (mentioned) {
    return { jid: mentioned, user: ensureUser(mentioned) }
  }
  const raw = String(query || '').trim()
  if (!raw) return null

  const cleanAcc = raw.toUpperCase()
  for (const [jid, u] of Object.entries(users)) {
    if (u?.accountNumber && u.accountNumber.toUpperCase() === cleanAcc) {
      return { jid, user: u }
    }
  }

  const digits = raw.replace(/\D/g, '')
  if (digits.length >= 6) {
    const jid = `${digits}@s.whatsapp.net`
    if (users[jid]) return { jid, user: users[jid] }
    for (const [k, u] of Object.entries(users)) {
      if (k.startsWith(digits)) return { jid: k, user: u }
    }
  }
  return null
}

export function formatTimeRemaining(ms) {
  const totalSec = Math.max(1, Math.ceil(ms / 1000))
  const h = Math.floor(totalSec / 3600)
  const m = Math.floor((totalSec % 3600) / 60)
  const s = totalSec % 60
  const parts = []
  if (h) parts.push(`${h} ساعة`)
  if (m) parts.push(`${m} دقيقة`)
  if (s && !h) parts.push(`${s} ثانية`)
  return parts.join(' و ')
}

export async function requireRegistered(m, conn, usedPrefix, user) {
  if (user?.registered) return true
  const P = usedPrefix || '.'
  await conn.sendButtons(m.chat, {
    title: '📝 التسجيل مطلوب لبدء النظام',
    body: `مرحباً *${m.pushName}*!\nلم تفتح حسابك في نظام *${global.botname}* بعد.\n\nسجّل الآن مجاناً للحصول على:\n• 🪪 رقم حساب بنكي خاص بك\n• 🪙 *500 ${CURRENCY}* هدية ترحيب\n• ⚡ *100 XP* للبدء في الترقية`,
    footer: global.botname,
    quoted: m.fakeObj,
    buttons: [
      { type: 'reply', text: '✅ تسجيل الآن', id: `${P}تسجيل` }
    ]
  })
  return false
}

export default {
  CURRENCY,
  getRank,
  totalXpForLevel,
  xpNeededForNext,
  calcLevelFromXp,
  getLevelProgress,
  generateAccountNumber,
  ensureAccountNumber,
  addXpAndCoins,
  findUserByAccountOrMention,
  formatTimeRemaining,
  requireRegistered
}
