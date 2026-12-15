import axios from 'axios'

const SEARCH_KEYWORDS = [
  'anime edit', 'naruto edit', 'jjk edit', 'demon slayer edit',
  'chainsaw man edit', 'solo leveling edit', 'bleach edit', 'guts berserk edit',
  'one piece edit', 'attack on titan edit', 'tokyo ghoul edit', 'hunter x hunter edit',
  'death note edit', 'dragon ball edit', 'one punch man edit', 'black clover edit',
  'my hero academia edit', 'fire force edit', 'haikyuu edit', 'tokyo revengers edit'
]

if (!global.sentAnimeVideos) global.sentAnimeVideos = new Set()

let handler = async (m, { conn }) => {
  await m.react('🎬').catch(() => {})

  const searchQuery = SEARCH_KEYWORDS[Math.floor(Math.random() * SEARCH_KEYWORDS.length)]

  try {
    const { data } = await axios.get('https://www.tikwm.com/api/feed/search', {
      params: { keywords: searchQuery, count: 15, cursor: 0 },
      timeout: 25000,
      headers: { 'User-Agent': 'Mozilla/5.0' }
    })

    const videos = Array.isArray(data?.data?.videos) ? data.data.videos : []
    const valid = videos.filter((v) => v?.play || v?.hdplay)
    if (!valid.length) throw new Error('لا توجد فيديوهات متاحة حالياً')

    let fresh = valid.filter((v) => !global.sentAnimeVideos.has(v.video_id || v.play))
    if (!fresh.length) {
      global.sentAnimeVideos.clear()
      fresh = valid
    }

    const pick = fresh[Math.floor(Math.random() * fresh.length)]
    const key = pick.video_id || pick.play
    global.sentAnimeVideos.add(key)
    if (global.sentAnimeVideos.size > 120) {
      global.sentAnimeVideos.delete(global.sentAnimeVideos.values().next().value)
    }

    const mediaUrl = pick.hdplay || pick.play
    const fileRes = await axios.get(mediaUrl, {
      responseType: 'arraybuffer',
      timeout: 60000,
      headers: { 'User-Agent': 'Mozilla/5.0' }
    })

    const videoBuffer = Buffer.from(fileRes.data)
    if (videoBuffer.length < 5000) throw new Error('ملف الفيديو غير صالح')

    await conn.sendMessage(
      m.chat,
      {
        video: videoBuffer,
        ptv: true,
        caption: `🎬 *فيديو أنمي إيديت*\n━━━━━━━━━━━━\n• البوت: *${global.botname || 'Yamazaki Bot'}*\n• التصنيف: *${searchQuery}*`
      },
      { quoted: m.fakeObj || m }
    )

    await m.react('✅').catch(() => {})
  } catch (err) {
    await m.react('❌').catch(() => {})
    await conn.reply(
      m.chat,
      `❌ *فشل التحميل*\nحدث خطأ أثناء جلب فيديو الأنمي: ${err.message}`,
      m
    )
  }
}

handler.help = ['انمي']
handler.tags = ['download']
handler.command = /^(انمي|انم|ايديت-انمي|anime)$/i
handler.cooldown = 5

export default handler
