import axios from 'axios'

const WMO_DESC = {
  0: 'سماء صافية ☀️',
  1: 'صافي غالباً 🌤️',
  2: 'غائم جزئياً ⛅',
  3: 'غائم كلياً ☁️',
  45: 'ضباب 🌫️',
  48: 'ضباب متجمد 🌫️',
  51: 'رذاذ خفيف 🌦️',
  61: 'أمطار خفيفة 🌧️',
  63: 'أمطار متوسطة 🌧️',
  65: 'أمطار غزيرة ⛈️',
  71: 'ثلوج خفيفة ❄️',
  80: 'زخات مطر 🌦️',
  95: 'عاصفة رعدية ⛈️'
}

let handler = async (m, { conn, text, usedPrefix, command }) => {
  const city = text?.trim()
  if (!city) {
    return conn.reply(m.chat, `⛅ *معرفة حالة الطقس*\n\nمثال:\n*${usedPrefix}${command} دمشق*`, m)
  }

  await m.react('⛅').catch(() => {})
  try {
    const owKey = process.env.OPENWEATHER_API_KEY
    if (owKey) {
      const { data } = await axios.get('https://api.openweathermap.org/data/2.5/weather', {
        params: { q: city, units: 'metric', lang: 'ar', appid: owKey },
        timeout: 10000
      })
      return conn.reply(
        m.chat,
        [
          `🌍 *حالة الطقس — ${data.name} (${data.sys?.country || ''})*`,
          `────────────────────`,
          `🌡️ *الحرارة:* ${Math.round(data.main.temp)}°C (المحسوسة ${Math.round(data.main.feels_like)}°C)`,
          `☁️ *الحالة:* ${data.weather?.[0]?.description || 'غير محدد'}`,
          `💧 *الرطوبة:* ${data.main.humidity}%`,
          `💨 *الرياح:* ${data.wind?.speed || 0} م/ث`,
          `✦ *${global.botname}*`
        ].join('\n'),
        m
      )
    }

    const geoRes = await axios.get('https://geocoding-api.open-meteo.com/v1/search', {
      params: { name: city, count: 1, language: 'ar', format: 'json' },
      timeout: 10000
    })
    const place = geoRes.data?.results?.[0]
    if (!place) throw new Error('لم يتم العثور على المدينة')

    const wRes = await axios.get('https://api.open-meteo.com/v1/forecast', {
      params: {
        latitude: place.latitude,
        longitude: place.longitude,
        current: 'temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m',
        timezone: 'auto'
      },
      timeout: 10000
    })
    const cur = wRes.data?.current
    if (!cur) throw new Error('تعذر جلب بيانات الطقس')

    const msg = [
      `🌍 *حالة الطقس — ${place.name}${place.country ? ` (${place.country})` : ''}*`,
      `────────────────────`,
      `🌡️ *الحرارة:* ${Math.round(cur.temperature_2m)}°C (المحسوسة ${Math.round(cur.apparent_temperature)}°C)`,
      `☁️ *الحالة:* ${WMO_DESC[cur.weather_code] || 'متقلب 🌤️'}`,
      `💧 *الرطوبة:* ${cur.relative_humidity_2m}%`,
      `💨 *الرياح:* ${cur.wind_speed_10m} كم/س`,
      `✦ *${global.botname}*`
    ].join('\n')

    return conn.reply(m.chat, msg, m)
  } catch {
    await m.react('❌').catch(() => {})
    return conn.reply(m.chat, `❌ تعذر العثور على طقس المدينة "${city}". تأكد من الاسم وحاول مجدداً.`, m)
  }
}

handler.help = ['طقس <المدينة>']
handler.tags = ['tools']
handler.command = ['طقس', 'الطقس', 'weather']
handler.cooldown = 4

export default handler
