/**
 * Core Rate Limiter & Anti-Spam System
 * Respects global & per-chat antiSpam toggles.
 */

const userCooldowns = new Map()
const warnCooldowns = new Map()

const DEFAULT_COOLDOWN_MS = 2500
const WARN_THROTTLE_MS = 6000

export function checkCooldown(senderJid, command, { cooldownMs = DEFAULT_COOLDOWN_MS, isOwner = false, chatId = '' } = {}) {
  if (isOwner || !senderJid || !command) return { allowed: true, remainingSec: 0, shouldWarn: false }

  if (global.db?.data?.settings?.antiSpam === false) {
    return { allowed: true, remainingSec: 0, shouldWarn: false }
  }
  if (chatId && global.db?.data?.chats?.[chatId]?.antiSpam === false) {
    return { allowed: true, remainingSec: 0, shouldWarn: false }
  }

  const key = `${senderJid}:${command}`
  const now = Date.now()
  const expiresAt = userCooldowns.get(key) || 0

  if (now < expiresAt) {
    const remainingSec = Math.ceil((expiresAt - now) / 1000)
    const lastWarn = warnCooldowns.get(senderJid) || 0
    const shouldWarn = now - lastWarn >= WARN_THROTTLE_MS
    if (shouldWarn) warnCooldowns.set(senderJid, now)
    return { allowed: false, remainingSec, shouldWarn }
  }

  userCooldowns.set(key, now + cooldownMs)

  if (userCooldowns.size > 5000) {
    for (const [k, exp] of userCooldowns.entries()) {
      if (now >= exp) userCooldowns.delete(k)
    }
  }

  return { allowed: true, remainingSec: 0, shouldWarn: false }
}

export default { checkCooldown }
