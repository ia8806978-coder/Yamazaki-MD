const ALPHA = 'abcdefghijklmnopqrstuvwxyz'

const mapStyle = (...chars) => Object.fromEntries(ALPHA.split('').map((c, i) => [c, chars[i] || c]))

const EN_STYLES = [
  { name: 'Script', map: mapStyle('𝒶','𝒷','𝒸','𝒹','𝑒','𝒻','𝑔','𝒽','𝒾','𝒿','𝓀','𝓁','𝓂','𝓃','𝑜','𝓅','𝓆','𝓇','𝓈','𝓉','𝓊','𝓋','𝓌','𝓍','𝓎','𝓏') },
  { name: 'Bold', map: mapStyle('𝐚','𝐛','𝐜','𝐝','𝐞','𝐟','𝐠','𝐡','𝐢','𝐣','𝐤','𝐥','𝐦','𝐧','𝐨','𝐩','𝐪','𝐫','𝐬','𝐭','𝐮','𝐯','𝐰','𝐱','𝐲','𝐳') },
  { name: 'Double', map: mapStyle('𝕒','𝕓','𝕔','𝕕','𝕖','𝕗','𝕘','𝕙','𝕚','𝕛','𝕜','𝕝','𝕞','𝕟','𝕠','𝕡','𝕢','𝕣','𝕤','𝕥','𝕦','𝕧','𝕨','𝕩','𝕪','𝕫') },
  { name: 'Gothic', map: mapStyle('𝖆','𝖇','𝖈','𝖉','𝖊','𝖋','𝖌','𝖍','𝖎','𝖏','𝖐','𝖑','𝖒','𝖓','𝖔','𝖕','𝖖','𝖗','𝖘','𝖙','𝖚','𝖛','𝖜','𝖝','𝖞','𝖟') },
  { name: 'Mono', map: mapStyle('𝚊','𝚋','𝚌','𝚍','𝚎','𝚏','𝚐','𝚑','𝚒','𝚓','𝚔','𝚕','𝚖','𝚗','𝚘','𝚙','𝚚','𝚛','𝚜','𝚝','𝚞','𝚟','𝚠','𝚡','𝚢','𝚣') },
  { name: 'SmallCaps', map: mapStyle('ᴀ','ʙ','ᴄ','ᴅ','ᴇ','ғ','ɢ','ʜ','ɪ','ᴊ','ᴋ','ʟ','ᴍ','ɴ','ᴏ','ᴘ','ǫ','ʀ','s','ᴛ','ᴜ','ᴠ','ᴡ','x','ʏ','ᴢ') }
]

const AR_FRAMES = [
  (t) => `꧁༒☬ ${t} ☬༒꧂`,
  (t) => `『★』${t}『★』`,
  (t) => `༺༽ ${t} ༼༻`,
  (t) => `✦•┈๑⋅⋯ ${t} ⋯⋅๑┈•✦`,
  (t) => `❖─═ ${t} ═─❖`
]

function decorateEnglish(text, map) {
  return [...text.toLowerCase()].map((ch) => map[ch] || ch).join('')
}

let handler = async (m, { conn, text, usedPrefix, command }) => {
  const input = text?.trim() || m.quoted?.text?.trim()
  if (!input) {
    return conn.reply(
      m.chat,
      `✨ *زخرفة النصوص*\n\nاكتب النص المراد زخرفته، مثال:\n*${usedPrefix}${command} Yamazaki*\n*${usedPrefix}${command} يامازاكي*`,
      m
    )
  }

  const hasLatin = /[a-zA-Z]/.test(input)
  const lines = [`✨ *نتائج الزخرفة لـ:* ${input}\n`]

  if (hasLatin) {
    for (const s of EN_STYLES) {
      lines.push(`• *${s.name}:* ${decorateEnglish(input, s.map)}`)
    }
    lines.push('')
  }

  for (const fn of AR_FRAMES) {
    lines.push(fn(input))
  }

  return conn.reply(m.chat, lines.join('\n'), m)
}

handler.help = ['زخرفة <نص>']
handler.tags = ['tools']
handler.command = ['زخرفة', 'زخرف', 'fancy']
handler.cooldown = 3

export default handler
