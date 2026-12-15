import Terminal from './terminal.js'
import { groupMetadataCache } from './store.js'

const WA_LINK_REGEX = /(?:https?:\/\/)?(?:www\.)?chat\.whatsapp\.com\/[0-9A-Za-z]{20,24}/i

export async function handleAntiLink(m, { conn, chat, isAdmin, isBotAdmin, isOwner }) {
  if (!m.isGroup || !chat?.antiLink || isAdmin || isOwner || m.fromMe) return false
  if (!m.text || !WA_LINK_REGEX.test(m.text)) return false

  try {
    const botInvite = isBotAdmin ? await conn.groupInviteCode(m.chat).catch(() => null) : null
    if (botInvite && m.text.includes(botInvite)) return false

    await conn.reply(
      m.chat,
      `🚫 *مضاد الروابط مفعل!*\n@${m.sender.split('@')[0]} ممنوع إرسال روابط مجموعات هنا.`,
      m,
      { mentions: [m.sender] }
    )

    if (isBotAdmin) {
      await m.delete().catch(() => {})
      await conn.groupParticipantsUpdate(m.chat, [m.sender], 'remove').catch(() => {})
    }
    return true
  } catch (err) {
    Terminal.warn('ANTILINK', `Failed in ${m.chat}: ${err.message}`)
    return false
  }
}

export async function handleAntiBot(m, { conn, chat, isAdmin, isBotAdmin, isOwner }) {
  if (!m.isGroup || !chat?.antiBot || !m.isBaileys || m.fromMe || isOwner || isAdmin) return false

  try {
    await conn.reply(
      m.chat,
      `🤖 *مانع البوتات مفعل!*\nتم رصد رسالة من بوت آخر (@${m.sender.split('@')[0]}).`,
      m,
      { mentions: [m.sender] }
    )
    if (isBotAdmin) {
      await m.delete().catch(() => {})
      await conn.groupParticipantsUpdate(m.chat, [m.sender], 'remove').catch(() => {})
    }
    return true
  } catch (err) {
    Terminal.warn('ANTIBOT', `Failed in ${m.chat}: ${err.message}`)
    return false
  }
}

export async function handleGroupParticipantsUpdate(conn, update) {
  const { id, participants, action } = update || {}
  if (!id || !Array.isArray(participants) || !participants.length) return

  const chat = global.db?.data?.chats?.[id]
  if (chat && chat.welcome === false) return

  let meta = groupMetadataCache.get(id)
  if (!meta) {
    try {
      meta = await conn.groupMetadata(id)
      if (meta) groupMetadataCache.set(id, meta)
    } catch {
      meta = { subject: 'المجموعة', desc: '' }
    }
  }

  for (const participant of participants) {
    const jid = typeof participant === 'string' ? participant : (participant?.id || '')
    if (!jid) continue
    const tag = `@${jid.split('@')[0]}`

    try {
      if (action === 'add') {
        await conn.sendMessage(id, {
          text: `👋 أهلاً بك ${tag} في *${meta.subject || 'المجموعة'}*!\nنتمنى لك وقتاً ممتعاً معنا. اكتب *.اوامر* لعرض قائمة البوت.`,
          mentions: [jid]
        })
      } else if (action === 'remove') {
        await conn.sendMessage(id, {
          text: `👋 وداعاً ${tag}، نتمنى لك التوفيق.`,
          mentions: [jid]
        })
      }
    } catch {}
  }
}

export default {
  handleAntiLink,
  handleAntiBot,
  handleGroupParticipantsUpdate
}
