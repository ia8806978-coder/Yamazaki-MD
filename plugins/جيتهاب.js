import axios from 'axios'

const GH_REGEX = /(?:https|git)(?::\/\/|@)github\.com[\/:]([^\/:]+)\/([^\s\/?#]+)/i

let handler = async (m, { conn, text, usedPrefix, command }) => {
  const input = text?.trim()

  if (command === 'gitdl' || command === 'تحميل-جيت' || (input && GH_REGEX.test(input))) {
    if (!input || !GH_REGEX.test(input)) {
      return conn.reply(
        m.chat,
        `📥 *تحميل مستودع جيتهاب*\n\nأرسل رابط المستودع:\n*${usedPrefix}gitdl https://github.com/user/repo*`,
        m
      )
    }

    const [, user, rawRepo] = input.match(GH_REGEX) || []
    const repo = rawRepo.replace(/\.git$/i, '').replace(/\/+$/, '')
    const zipUrl = `https://api.github.com/repos/${user}/${repo}/zipball`

    await m.react('📥').catch(() => {})
    try {
      const infoRes = await axios
        .get(`https://api.github.com/repos/${user}/${repo}`, {
          headers: { Accept: 'application/vnd.github.v3+json' },
          timeout: 10000
        })
        .catch(() => null)
      const info = infoRes?.data

      await conn.sendMessage(
        m.chat,
        {
          document: { url: zipUrl },
          mimetype: 'application/zip',
          fileName: `${repo}.zip`,
          caption: [
            `✅ *تم تجهيز مستودع جيتهاب*`,
            `────────────────────`,
            `📂 *المستودع:* ${user}/${repo}`,
            info ? `⭐ *النجوم:* ${info.stargazers_count} | 🍴 *التفريعات:* ${info.forks_count}` : '',
            info?.language ? `💻 *اللغة:* ${info.language}` : '',
            `✦ *${global.botname}*`
          ]
            .filter(Boolean)
            .join('\n')
        },
        { quoted: m.fakeObj || m }
      )
      await m.react('✅').catch(() => {})
    } catch (err) {
      await m.react('❌').catch(() => {})
      return conn.reply(m.chat, `❌ فشل تحميل المستودع: ${err.message}`, m)
    }
    return
  }

  if (!input) {
    return conn.reply(
      m.chat,
      `💻 *بحث وتحميل من جيتهاب*\n\n• للبحث:\n*${usedPrefix}${command} whatsapp bot*\n• للتحميل المباشر:\n*${usedPrefix}gitdl https://github.com/user/repo*`,
      m
    )
  }

  await m.react('🔍').catch(() => {})
  try {
    const { data } = await axios.get('https://api.github.com/search/repositories', {
      params: { q: input, per_page: 15 },
      headers: { Accept: 'application/vnd.github.v3+json' },
      timeout: 12000
    })

    const items = Array.isArray(data?.items) ? data.items : []
    if (!items.length) {
      await m.react('❌').catch(() => {})
      return conn.reply(m.chat, `❗ لم يتم العثور على مستودعات تطابق "${input}".`, m)
    }

    const sections = [
      {
        title: '📂 نتائج البحث في GitHub',
        rows: items.map((repo) => ({
          title: `📦 ${repo.full_name}`.slice(0, 24),
          description: `⭐ ${repo.stargazers_count} | 🍴 ${repo.forks_count} | ${repo.language || 'Code'}`.slice(0, 72),
          id: `${usedPrefix}gitdl ${repo.html_url}`
        }))
      }
    ]

    try {
      await conn.sendMessage(
        m.chat,
        {
          text: `💻 *نتائج البحث عن:* ${input}\n📊 *العدد:* ${items.length} مستودع\n\nاختر مستودعاً لتحميله كملف ZIP:`,
          footer: global.botname,
          interactiveButtons: [
            {
              name: 'single_select',
              buttonParamsJson: JSON.stringify({
                title: '📋 قائمة المستودعات',
                sections
              })
            }
          ]
        },
        { quoted: m.fakeObj || m }
      )
    } catch {
      const list = items
        .slice(0, 8)
        .map((r, i) => `${i + 1}. *${r.full_name}* (⭐ ${r.stargazers_count})\n   🔗 ${r.html_url}`)
        .join('\n')
      await conn.reply(m.chat, `💻 *نتائج البحث عن: ${input}*\n\n${list}`, m)
    }
    await m.react('✅').catch(() => {})
  } catch (err) {
    await m.react('❌').catch(() => {})
    return conn.reply(m.chat, `❌ حدث خطأ أثناء البحث في GitHub: ${err.message}`, m)
  }
}

handler.help = ['جيتهاب <بحث>', 'gitdl <رابط>']
handler.tags = ['search', 'download']
handler.command = ['جيتهاب', 'github', 'gitdl', 'تحميل-جيت']
handler.cooldown = 5

export default handler
