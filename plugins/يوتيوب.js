import yts from 'yt-search'

let handler = async (m, { conn, text, usedPrefix, command }) => {
  if (!text) {
    return conn.reply(m.chat, `📌 اكتب اسم الفيديو للبحث في يوتيوب:\n*${usedPrefix}${command} انمي يامازاكي*`, m)
  }

  await m.react('🔎').catch(() => {})
  try {
    const search = await yts(text)
    const videos = (search?.videos || []).slice(0, 8)
    if (!videos.length) {
      return conn.reply(m.chat, '❌ لم يتم العثور على نتائج مطابقة.', m)
    }

    const top = videos[0]
    const body = [
      `🎬 *نتائج البحث عن:* ${text}`,
      ``,
      `📌 *أفضل نتيجة:*`,
      `• العنوان: *${top.title}*`,
      `• القناة: *${top.author?.name || 'غير معروف'}*`,
      `• المدة: *${top.timestamp || 'غير محدد'}* | المشاهدات: *${top.views?.toLocaleString() || 0}*`,
      `• الرابط: ${top.url}`
    ].join('\n')

    return conn.sendButtons(m.chat, {
      title: '▶️ بحث يوتيوب',
      body,
      footer: global.botname,
      image: top.thumbnail || undefined,
      quoted: m.fakeObj,
      buttons: [
        { type: 'reply', text: '🎬 تحميل فيديو MP4', id: `${usedPrefix}تحميل_يوتيوب ${top.url}` },
        { type: 'reply', text: '🎵 تحميل صوت MP3', id: `${usedPrefix}صوت ${top.url}` },
        { type: 'url', text: '▶️ مشاهدة الفيديو', url: top.url },
        {
          type: 'list',
          title: '📋 تحميل نتيجة أخرى',
          sections: [{
            title: 'نتائج البحث',
            rows: videos.map((v, i) => ({
              title: `${i + 1}. ${v.title.slice(0, 45)}`,
              description: `${v.timestamp || ''} • ${v.author?.name || ''}`,
              id: `${usedPrefix}تحميل_يوتيوب ${v.url}`
            }))
          }]
        }
      ]
    })
  } catch {
    return conn.reply(m.chat, '❌ تعذر البحث في يوتيوب حالياً، حاول لاحقاً.', m)
  }
}

handler.help = ['يوتيوب']
handler.tags = ['search', 'tools']
handler.command = ['يوتيوب', 'yt']
handler.cooldown = 4

export default handler
