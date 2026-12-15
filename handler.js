import { smsg } from './core/serialize.js'
import { ensureUser, ensureChat, scheduleSave } from './core/database.js'
import { groupMetadataCache, linkLidAndPn } from './core/store.js'
import ownerCore from './core/owner.js'
import gamesCore from './core/games.js'
import economyCore from './core/economy.js'
import autoreplyCore from './core/autoreply.js'
import ratelimitCore from './core/ratelimit.js'
import groupsCore from './core/groups.js'
import nixCore from './core/nixcode.js'
import subbotCore from './core/subbot.js'
import settingsManager from './core/settingsManager.js'
import Terminal from './core/terminal.js'

const processedIds = new Set()
const MAX_PROCESSED_IDS = 4000
const autoXpCooldown = new Map()

function trackMessageId(botId, id) {
  if (!id) return false
  const key = `${botId || 'main'}:${id}`
  if (processedIds.has(key)) return true
  processedIds.add(key)
  if (processedIds.size > MAX_PROCESSED_IDS) {
    const first = processedIds.values().next().value
    processedIds.delete(first)
  }
  return false
}

function matchCommand(command, matcher) {
  if (!command || !matcher) return false
  if (matcher instanceof RegExp) return matcher.test(command)
  if (typeof matcher === 'string') return matcher.toLowerCase() === command.toLowerCase()
  if (Array.isArray(matcher)) return matcher.some(item => matchCommand(command, item))
  return false
}

export async function handler(conn, rawMsg, chatUpdate = {}) {
  if (!rawMsg || !rawMsg.message) return
  const botJid = conn?.user?.jid || conn?.decodeJid?.(conn?.user?.id || '') || 'main'
  if (rawMsg.key?.id && trackMessageId(botJid, rawMsg.key.id)) return
  if (rawMsg.key?.fromMe && chatUpdate?.type === 'append') return

  const m = smsg(conn, rawMsg)
  if (!m || !m.chat || !m.sender) return
  if (!m.mtype || m.mtype === 'protocolMessage' || m.mtype === 'senderKeyDistributionMessage') return

  const user = ensureUser(m.sender, m.pushName)
  const chat = ensureChat(m.chat)
  const settings = global.db?.data?.settings || { selfMode: false, autoReply: true, jadibotmd: true }
  if (global.db?.data?.stats) {
    global.db.data.stats.messagesProcessed = (global.db.data.stats.messagesProcessed || 0) + 1
  }

  // Auto-Leveling on every interaction (15s cooldown per user)
  if (!m.fromMe && user) {
    const now = Date.now()
    const lastXpAt = autoXpCooldown.get(m.sender) || 0
    if (now - lastXpAt >= 15000) {
      autoXpCooldown.set(m.sender, now)
      if (autoXpCooldown.size > 3000) autoXpCooldown.clear()
      const xpGain = Math.floor(Math.random() * 16) + 15 // 15-30 XP
      const coinGain = user.registered ? 10 : 0
      const lvlRes = economyCore.addXpAndCoins(user, { xp: xpGain, coins: coinGain })
      if (lvlRes?.leveledUp) {
        conn.reply(
          m.chat,
          `🆙 *ترقية تلقائية!* مبروك يا *${m.pushName}* 🎉\n` +
          `• المستوى الجديد: *${lvlRes.newLevel}* (${lvlRes.role})\n` +
          `• مكافأة الترقية: *+${lvlRes.bonusCoins} ${economyCore.CURRENCY}* 🪙`,
          m
        ).catch(() => {})
      }
    }
  }

  const isROwner = ownerCore.isROwner(m.sender, conn, m)
  const isOwner = ownerCore.isOwner(m.sender, conn, m)
  const isMods = ownerCore.isMods(m.sender, conn, m)
  const isPrems = ownerCore.isPrems(m.sender, conn, m)

  if (settings.selfMode && !isOwner) return
  if (user?.banned && !isOwner) return

  let groupMetadata = {}
  let participants = []
  let groupName = ''
  let isAdmin = false
  let isBotAdmin = false

  if (m.isGroup) {
    groupMetadata = groupMetadataCache.get(m.chat) || {}
    if (!groupMetadata?.id) {
      try {
        groupMetadata = await conn.groupMetadata(m.chat)
        if (groupMetadata?.id) groupMetadataCache.set(m.chat, groupMetadata)
      } catch {
        groupMetadata = {}
      }
    }
    participants = Array.isArray(groupMetadata?.participants) ? groupMetadata.participants : []
    groupName = groupMetadata?.subject || 'Group'

    for (const p of participants) {
      if (p.lid && p.id?.endsWith('@s.whatsapp.net')) linkLidAndPn(p.lid, p.id)
      if (p.id?.endsWith('@lid') && p.phoneNumber) linkLidAndPn(p.id, p.phoneNumber)
    }

    const senderDigits = ownerCore.extractDigits(m.senderPn || m.sender)
    const botDigits = ownerCore.extractDigits(conn.user?.jid || conn.user?.id)

    const userPart = participants.find(p => {
      const pDigits = ownerCore.extractDigits(p.phoneNumber || p.id)
      const pLidDigits = ownerCore.extractDigits(p.lid)
      return pDigits === senderDigits || pLidDigits === senderDigits || p.id === m.sender
    })
    const botPart = participants.find(p => {
      const pDigits = ownerCore.extractDigits(p.phoneNumber || p.id)
      const pLidDigits = ownerCore.extractDigits(p.lid)
      return pDigits === botDigits || pLidDigits === botDigits
    })

    isAdmin = Boolean(userPart && (userPart.admin === 'admin' || userPart.admin === 'superadmin'))
    isBotAdmin = Boolean(botPart && (botPart.admin === 'admin' || botPart.admin === 'superadmin'))
  }

  // Group Mute guard (allow admins and owners to still unmute)
  if (chat?.isBanned && !isOwner && !isAdmin) return

  // Group Anti-Bot & Anti-Link protections
  if (await groupsCore.handleAntiBot(m, { conn, chat, isAdmin, isBotAdmin, isOwner })) return
  if (await groupsCore.handleAntiLink(m, { conn, chat, isAdmin, isBotAdmin, isOwner })) return

  const bodyText = String(m.text || '').trim()
  const prefixRegex = global.prefix instanceof RegExp ? global.prefix : /^[.!/#]/
  const prefixMatch = bodyText.match(prefixRegex)
  const usedPrefix = prefixMatch ? prefixMatch[0] : ''
  const noPrefix = usedPrefix ? bodyText.slice(usedPrefix.length).trim() : bodyText
  const parts = noPrefix.split(/\s+/).filter(Boolean)
  const command = usedPrefix && parts.length ? parts[0].toLowerCase() : ''
  const _args = usedPrefix ? parts.slice(1) : bodyText.split(/\s+/).filter(Boolean)
  const args = _args
  const text = _args.join(' ')

  const extra = {
    conn,
    usedPrefix,
    noPrefix,
    args,
    _args,
    text,
    command,
    match: prefixMatch,
    isROwner,
    isOwner,
    isMods,
    isPrems,
    isGroup: m.isGroup,
    isAdmin,
    isBotAdmin,
    participants,
    groupMetadata,
    groupName,
    user,
    chat,
    settings,
    Core: {
      owner: ownerCore,
      games: gamesCore,
      economy: economyCore,
      autoreply: autoreplyCore,
      ratelimit: ratelimitCore,
      groups: groupsCore,
      nix: nixCore,
      subbot: subbotCore,
      settingsManager,
      db: global.db
    }
  }

  const plugins = Object.values(global.plugins || {})

  for (const plugin of plugins) {
    if (typeof plugin?.all === 'function') {
      try {
        await plugin.all(m, extra)
      } catch (err) {
        Terminal.error('PLUGIN:ALL', `Error in ${plugin.__file || 'unknown'}: ${err.message}`, err)
      }
    }
  }

  for (const plugin of plugins) {
    if (typeof plugin?.before === 'function') {
      try {
        const stop = await plugin.before(m, extra)
        if (stop === true) {
          scheduleSave()
          return
        }
      } catch (err) {
        Terminal.error('PLUGIN:BEFORE', `Error in ${plugin.__file || 'unknown'}: ${err.message}`, err)
      }
    }
  }

  let commandExecuted = false
  const botTag = conn.isSubBot ? `SUB:${ownerCore.extractDigits(botJid).slice(-4)}` : 'MAIN'

  if (command) {
    for (const plugin of plugins) {
      if (typeof plugin !== 'function' || plugin.disabled) continue
      if (!matchCommand(command, plugin.command)) continue

      const cooldownMs = typeof plugin.cooldown === 'number' ? plugin.cooldown * 1000 : undefined
      const cd = ratelimitCore.checkCooldown(m.sender, command, { cooldownMs, isOwner, chatId: m.chat })
      if (!cd.allowed) {
        if (cd.shouldWarn) {
          await conn.reply(m.chat, `⏳ انتظر *${cd.remainingSec} ثانية* قبل إعادة استخدام الأمر.`, m).catch(() => {})
        }
        return
      }

      if (plugin.rowner && !isROwner) {
        await conn.reply(m.chat, '🔒 هذا الأمر مخصص *للمالك الأساسي* فقط.', m)
        return
      }
      if (plugin.owner && !isOwner) {
        await conn.reply(m.chat, '👑 هذا الأمر مخصص *للمطورين (Owners)* فقط.', m)
        return
      }
      if (plugin.mods && !isMods) {
        await conn.reply(m.chat, '🛡️ هذا الأمر مخصص *للمشرفين المعتمدين* فقط.', m)
        return
      }
      if (plugin.premium && !isPrems) {
        await conn.reply(m.chat, '💎 هذا الأمر مخصص *للمستخدمين المميزين (Premium)* فقط.', m)
        return
      }
      if (plugin.group && !m.isGroup) {
        await conn.reply(m.chat, '👥 هذا الأمر يعمل داخل *المجموعات* فقط.', m)
        return
      }
      if (plugin.private && m.isGroup) {
        await conn.reply(m.chat, '💬 هذا الأمر يعمل في *الخاص* فقط.', m)
        return
      }
      if (plugin.admin && !isAdmin && !isOwner) {
        await conn.reply(m.chat, '⚔️ هذا الأمر يتطلب أن تكون *مشرفاً في المجموعة*.', m)
        return
      }
      if (plugin.botAdmin && !isBotAdmin) {
        await conn.reply(m.chat, '🤖 يجب ترقية البوت إلى *مشرف* لتنفيذ هذا الأمر.', m)
        return
      }
      if (plugin.limit && user.limit < 1 && !isPrems && !isOwner) {
        await conn.reply(m.chat, '⏳ انتهى رصيدك اليومي من الاستخدام (Limit).', m)
        return
      }

      const start = Date.now()
      try {
        await plugin(m, extra)
        commandExecuted = true
        if (plugin.limit && !isPrems && !isOwner) user.limit = Math.max(0, user.limit - 1)
        if (global.db?.data?.stats) {
          global.db.data.stats.commandsExecuted = (global.db.data.stats.commandsExecuted || 0) + 1
        }
        Terminal.commandLog({
          botTag,
          senderName: m.pushName,
          senderId: m.sender,
          chatType: m.isGroup ? 'GROUP' : 'PRIVATE',
          chatName: groupName,
          command,
          usedPrefix,
          durationMs: Date.now() - start,
          status: 'OK'
        })
      } catch (err) {
        Terminal.commandLog({
          botTag,
          senderName: m.pushName,
          senderId: m.sender,
          chatType: m.isGroup ? 'GROUP' : 'PRIVATE',
          chatName: groupName,
          command,
          usedPrefix,
          durationMs: Date.now() - start,
          status: 'ERR'
        })
        Terminal.error('CMD', `Error executing '${usedPrefix}${command}' in ${plugin.__file}: ${err.message}`, err)
        await conn.reply(m.chat, isOwner ? `❌ حدث خطأ أثناء تنفيذ الأمر (${command}). راجع الطرفية للتفاصيل.` : '❌ حدث خطأ مؤقت أثناء تنفيذ الأمر، حاول لاحقاً.', m).catch(() => {})
      }
      break
    }
  }

  if (!commandExecuted && bodyText) {
    const replied = await autoreplyCore.handleAutoReply(m, conn)
    if (!replied) {
      Terminal.messageLog({
        senderName: m.pushName,
        chatType: m.isGroup ? 'GROUP' : 'PRIVATE',
        mtype: m.mtype,
        preview: bodyText
      })
    }
  }

  scheduleSave()
}

export async function participantsUpdate(conn, update) {
  return groupsCore.handleGroupParticipantsUpdate(conn, update)
}

export async function groupsUpdate(conn, updates) {
  if (!Array.isArray(updates)) return
  for (const u of updates) {
    if (u?.id) groupMetadataCache.del(u.id)
  }
}

export async function deleteUpdate() {}

export async function callUpdate(conn, calls) {
  if (!global.db?.data?.settings?.antiCall || !Array.isArray(calls)) return
  for (const c of calls) {
    if (c.status === 'offer' && c.from) {
      try {
        await conn.rejectCall(c.id, c.from)
        await conn.reply(c.from, '📵 تم رفض المكالمة تلقائياً لأن نظام *مضاد المكالمات* مفعل.')
        Terminal.warn('ANTICALL', `Rejected call from ${c.from}`)
      } catch {}
    }
  }
}

export default handler
