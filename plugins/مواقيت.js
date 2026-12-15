import axios from 'axios'

const CITY_MAP = {
  'الرياض': 'Riyadh',
  'جدة': 'Jeddah',
  'مكة': 'Mecca',
  'مكه': 'Mecca',
  'المدينة': 'Medina',
  'الدمام': 'Dammam',
  'الدوحة': 'Doha',
  'الكويت': 'Kuwait City',
  'مسقط': 'Muscat',
  'صلالة': 'Salalah',
  'دبي': 'Dubai',
  'ابوظبي': 'Abu Dhabi',
  'أبوظبي': 'Abu Dhabi',
  'المنامة': 'Manama',
  'دمشق': 'Damascus',
  'حلب': 'Aleppo',
  'حمص': 'Homs',
  'اللاذقية': 'Latakia',
  'بيروت': 'Beirut',
  'عمان': 'Amman',
  'القدس': 'Jerusalem',
  'بغداد': 'Baghdad',
  'البصرة': 'Basra',
  'القاهرة': 'Cairo',
  'الاسكندرية': 'Alexandria',
  'الإسكندرية': 'Alexandria',
  'الخرطوم': 'Khartoum',
  'طرابلس': 'Tripoli',
  'تونس': 'Tunis',
  'الجزائر': 'Algiers',
  'الرباط': 'Rabat',
  'الدار البيضاء': 'Casablanca',
  'صنعاء': 'Sanaa',
  'عدن': 'Aden',
  'اسطنبول': 'Istanbul',
  'لندن': 'London',
  'باريس': 'Paris'
}

let handler = async (m, { conn, text, usedPrefix, command }) => {
  const input = (text || '').trim() || 'دمشق'
  const apiCity = CITY_MAP[input] || input

  await m.react('🕌').catch(() => {})
  try {
    const { data } = await axios.get('https://api.aladhan.com/v1/timingsByCity', {
      params: { city: apiCity, country: '', method: 4 },
      timeout: 12000
    })

    const timings = data?.data?.timings
    const dateInfo = data?.data?.date?.hijri
    if (!timings) throw new Error('تعذر جلب المواقيت لهذه المدينة')

    const msg = [
      `🕌 *مواقيت الصلاة — ${input}*`,
      dateInfo ? `📅 ${dateInfo.weekday?.ar || ''} ${dateInfo.day} ${dateInfo.month?.ar || ''} ${dateInfo.year} هـ` : '',
      `────────────────────`,
      `🌅 *الفجر:* ${timings.Fajr}`,
      `☀️ *الشروق:* ${timings.Sunrise}`,
      `🕛 *الظهر:* ${timings.Dhuhr}`,
      `🕒 *العصر:* ${timings.Asr}`,
      `🌇 *المغرب:* ${timings.Maghrib}`,
      `🌙 *العشاء:* ${timings.Isha}`,
      `────────────────────`,
      `💡 لتغيير المدينة: *${usedPrefix}${command} الرياض*`
    ]
      .filter(Boolean)
      .join('\n')

    return conn.reply(m.chat, msg, m)
  } catch (err) {
    await m.react('❌').catch(() => {})
    return conn.reply(m.chat, `❌ لم أتمكن من جلب مواقيت الصلاة لـ "${input}": ${err.message}`, m)
  }
}

handler.help = ['مواقيت <المدينة>']
handler.tags = ['religion']
handler.command = ['مواقيت', 'صلاة', 'اذان', 'أذان', 'prayer']
handler.cooldown = 5

export default handler
