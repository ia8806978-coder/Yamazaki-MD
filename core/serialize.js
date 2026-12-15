import {
  downloadContentFromMessage,
  extractMessageContent,
  getContentType,
  jidNormalizedUser
} from '@whiskeysockets/baileys'

function unwrapMessage(msg) {
  if (!msg || typeof msg !== 'object') return {}
  let current = msg
  for (let i = 0; i < 6; i++) {
    if (current.ephemeralMessage?.message) current = current.ephemeralMessage.message
    else if (current.viewOnceMessage?.message) current = current.viewOnceMessage.message
    else if (current.viewOnceMessageV2?.message) current = current.viewOnceMessageV2.message
    else if (current.viewOnceMessageV2Extension?.message) current = current.viewOnceMessageV2Extension.message
    else if (current.documentWithCaptionMessage?.message) current = current.documentWithCaptionMessage.message
    else if (current.editedMessage?.message) current = current.editedMessage.message
    else break
  }
  return current
}

function extractTextFromMessage(mtype, msg, rawMessage) {
  if (!msg && !rawMessage) return ''

  // Button / Native Flow / List click IDs (highest priority so buttons trigger commands)
  if (mtype === 'interactiveResponseMessage' || rawMessage?.interactiveResponseMessage) {
    const ir = rawMessage?.interactiveResponseMessage || msg
    try {
      const params = JSON.parse(ir?.nativeFlowResponseMessage?.paramsJson || '{}')
      if (params.id) return String(params.id)
    } catch {}
  }
  if (mtype === 'buttonsResponseMessage' && msg?.selectedButtonId) {
    return String(msg.selectedButtonId)
  }
  if (mtype === 'listResponseMessage' && msg?.singleSelectReply?.selectedRowId) {
    return String(msg.singleSelectReply.selectedRowId)
  }
  if (mtype === 'templateButtonReplyMessage' && msg?.selectedId) {
    return String(msg.selectedId)
  }

  // Standard text / captions
  if (typeof msg === 'string') return msg
  return (
    msg?.text ||
    msg?.caption ||
    msg?.contentText ||
    msg?.selectedDisplayText ||
    msg?.title ||
    msg?.name ||
    rawMessage?.conversation ||
    ''
  )
}

async function downloadMediaBuffer(msgObj, mtype) {
  const mediaType = String(mtype || '')
    .replace(/Message$/i, '')
    .toLowerCase()
  const stream = await downloadContentFromMessage(msgObj, mediaType || 'document')
  const chunks = []
  for await (const chunk of stream) {
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}

export function smsg(conn, rawMsg) {
  if (!rawMsg || typeof rawMsg !== 'object') return null

  const m = {
    key: rawMsg.key || {},
    id: rawMsg.key?.id || '',
    isBaileys: Boolean(rawMsg.key?.id && (rawMsg.key.id.startsWith('BAE5') || rawMsg.key.id.startsWith('3EB0'))),
    chat: '',
    fromMe: Boolean(rawMsg.key?.fromMe),
    isGroup: false,
    sender: '',
    senderPn: '',
    participant: '',
    pushName: rawMsg.pushName || 'User',
    mtype: '',
    msg: {},
    message: rawMsg.message || {},
    text: '',
    body: '',
    mentionedJid: [],
    isMedia: false,
    mimetype: '',
    quoted: null,
    fakeObj: rawMsg
  }

  const rawChat = rawMsg.key?.remoteJid || ''
  m.chat = conn?.decodeJid ? conn.decodeJid(rawChat) : rawChat
  m.isGroup = m.chat.endsWith('@g.us')

  const rawSender = m.fromMe
    ? (conn?.user?.jid || conn?.user?.id || '')
    : (m.isGroup ? (rawMsg.key?.participant || rawMsg.participant || '') : m.chat)

  m.participant = rawMsg.key?.participant || rawMsg.participant || ''
  m.sender = conn?.decodeJid ? conn.decodeJid(rawSender) : rawSender

  if (rawMsg.key?.participantAlt && rawMsg.key.participantAlt.endsWith('@s.whatsapp.net')) {
    m.senderPn = jidNormalizedUser(rawMsg.key.participantAlt)
  } else if (m.sender.endsWith('@lid') && global.lidToPn instanceof Map && global.lidToPn.has(m.sender)) {
    m.senderPn = global.lidToPn.get(m.sender)
  } else if (m.sender.endsWith('@s.whatsapp.net')) {
    m.senderPn = m.sender
  }

  const unwrapped = unwrapMessage(rawMsg.message)
  m.message = unwrapped
  const extracted = extractMessageContent(unwrapped) || unwrapped
  m.mtype = getContentType(extracted) || getContentType(unwrapped) || Object.keys(unwrapped)[0] || ''
  m.msg = extracted?.[m.mtype] ?? unwrapped?.[m.mtype] ?? {}

  if (typeof m.msg === 'string') {
    m.text = m.msg
  } else {
    m.text = extractTextFromMessage(m.mtype, m.msg, unwrapped)
  }
  m.body = m.text

  const contextInfo = (typeof m.msg === 'object' && m.msg !== null) ? (m.msg.contextInfo || {}) : {}
  m.mentionedJid = Array.isArray(contextInfo.mentionedJid) ? contextInfo.mentionedJid : []

  m.mimetype = (typeof m.msg === 'object' && m.msg !== null) ? (m.msg.mimetype || '') : ''
  m.isMedia = Boolean(m.mimetype || ['imageMessage', 'videoMessage', 'audioMessage', 'stickerMessage', 'documentMessage'].includes(m.mtype))

  // Quoted message serialization
  if (contextInfo.quotedMessage) {
    const qUnwrapped = unwrapMessage(contextInfo.quotedMessage)
    const qType = getContentType(qUnwrapped) || Object.keys(qUnwrapped)[0] || ''
    const qMsg = qUnwrapped?.[qType] ?? {}
    const qSenderRaw = contextInfo.participant || ''
    const qSender = conn?.decodeJid ? conn.decodeJid(qSenderRaw) : qSenderRaw
    const botJid = conn?.user?.jid || conn?.user?.id || ''
    const qFromMe = Boolean(qSender && botJid && qSender.split('@')[0].split(':')[0] === botJid.split('@')[0].split(':')[0])

    const qKey = {
      remoteJid: m.chat,
      fromMe: qFromMe,
      id: contextInfo.stanzaId || '',
      participant: qSenderRaw || undefined
    }

    m.quoted = {
      key: qKey,
      id: contextInfo.stanzaId || '',
      chat: m.chat,
      fromMe: qFromMe,
      sender: qSender,
      participant: qSenderRaw,
      mtype: qType,
      msg: qMsg,
      message: qUnwrapped,
      text: extractTextFromMessage(qType, qMsg, qUnwrapped),
      body: extractTextFromMessage(qType, qMsg, qUnwrapped),
      mimetype: (typeof qMsg === 'object' && qMsg !== null) ? (qMsg.mimetype || '') : '',
      isMedia: Boolean(qMsg?.mimetype || ['imageMessage', 'videoMessage', 'audioMessage', 'stickerMessage', 'documentMessage'].includes(qType)),
      mentionedJid: Array.isArray(qMsg?.contextInfo?.mentionedJid) ? qMsg.contextInfo.mentionedJid : [],
      fakeObj: { key: qKey, message: qUnwrapped },
      download: async () => downloadMediaBuffer(qMsg, qType),
      delete: async () => conn.sendMessage(m.chat, { delete: qKey }),
      react: async (emoji) => conn.sendMessage(m.chat, { react: { text: emoji, key: qKey } }),
      reply: async (text, options = {}) => conn.reply(m.chat, text, { key: qKey, message: qUnwrapped }, options)
    }
  }

  // Helper methods on m
  m.download = async () => downloadMediaBuffer(m.msg, m.mtype)
  m.reply = async (text, chatId = m.chat, options = {}) => conn.reply(chatId, text, rawMsg, options)
  m.react = async (emoji) => conn.sendMessage(m.chat, { react: { text: emoji, key: rawMsg.key } })
  m.delete = async () => conn.sendMessage(m.chat, { delete: rawMsg.key })
  m.copyNForward = async (jid = m.chat, forceForward = false, options = {}) =>
    conn.sendMessage(jid, { forward: rawMsg, force: forceForward, ...options }, { quoted: rawMsg })

  return m
}

export default { smsg }
