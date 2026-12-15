import { ensureUser, scheduleSave } from './database.js'
import { addXpAndCoins } from './economy.js'

/**
 * Core Game Session & Economy Engine
 * Tracks active games per chat with automatic timeout cleanup & rewards.
 */
class CoreGames {
  constructor() {
    this.sessions = new Map()
  }

  hasGame(chatId) {
    return this.sessions.has(chatId)
  }

  getGame(chatId) {
    return this.sessions.get(chatId) || null
  }

  startGame(chatId, {
    type = 'generic',
    data = {},
    attempts = 3,
    timeoutMs = 60000,
    onTimeout = null
  } = {}) {
    if (this.sessions.has(chatId)) {
      return { ok: false, reason: 'ACTIVE_GAME_EXISTS', game: this.sessions.get(chatId) }
    }

    const session = {
      id: `${type}_${Date.now()}`,
      chatId,
      type,
      data,
      attempts,
      startedAt: Date.now(),
      expiresAt: Date.now() + timeoutMs,
      timer: null
    }

    if (timeoutMs > 0) {
      session.timer = setTimeout(async () => {
        if (this.sessions.get(chatId)?.id === session.id) {
          this.sessions.delete(chatId)
          if (typeof onTimeout === 'function') {
            try { await onTimeout(session) } catch {}
          }
        }
      }, timeoutMs)
      session.timer.unref?.()
    }

    this.sessions.set(chatId, session)
    return { ok: true, game: session }
  }

  endGame(chatId) {
    const session = this.sessions.get(chatId)
    if (!session) return false
    if (session.timer) clearTimeout(session.timer)
    this.sessions.delete(chatId)
    return true
  }

  awardPlayer(jid, { exp = 500, money = 100, name = '' } = {}) {
    const user = ensureUser(jid, name)
    if (!user) return null
    user.gameWins += 1
    const lvlScale = 1 + Math.floor((user.level || 1) / 5) * 0.1
    const finalExp = Math.round(exp * lvlScale)
    const finalCoins = Math.round(money * lvlScale)
    const res = addXpAndCoins(user, { xp: finalExp, coins: finalCoins })
    return {
      user,
      leveledUp: Boolean(res?.leveledUp),
      bonusCoins: res?.bonusCoins || 0,
      role: res?.role || user.role,
      exp: finalExp,
      money: finalCoins
    }
  }

  recordLoss(jid) {
    const user = ensureUser(jid)
    if (!user) return null
    user.gameLosses += 1
    scheduleSave()
    return user
  }

  getLeaderboard(limit = 10) {
    const users = Object.entries(global.db?.data?.users || {})
    return users
      .map(([jid, u]) => ({
        jid,
        name: u.name || jid.split('@')[0],
        exp: u.exp || 0,
        money: u.money || 0,
        level: u.level || 1,
        wins: u.gameWins || 0
      }))
      .sort((a, b) => b.exp - a.exp)
      .slice(0, limit)
  }
}

export const gamesCore = new CoreGames()
export default gamesCore
