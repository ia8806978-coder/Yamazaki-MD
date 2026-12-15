import axios from 'axios'

const ENDPOINTS = [
  { name: 'Nezuko Base', url: 'https://api.nezuko-wa.web.id/' },
  { name: 'Nezuko Cloud AI', url: 'https://api.nezuko-wa.web.id/api/ai/cloud-ai?prompt=hi' },
  { name: 'Pollinations Text AI (بديل الذكاء)', url: 'https://text.pollinations.ai/hello' },
  { name: 'Pollinations Image AI (الرسم)', url: 'https://image.pollinations.ai/prompt/cat?width=256&height=256&nologo=true', method: 'HEAD' },
  { name: 'TikWM (تيك توك + إيديت أنمي)', url: 'https://www.tikwm.com/api/feed/search?keywords=anime+edit&count=1' },
  { name: 'AlQuran Cloud (الآيات)', url: 'https://api.alquran.cloud/v1/ayah/1/quran-uthmani' },
  { name: 'MP3Quran (القرآن)', url: 'https://www.mp3quran.net/api/v3/suwar?language=ar' },
  { name: 'Aladhan (مواقيت الصلاة)', url: 'https://api.aladhan.com/v1/timingsByCity?city=Damascus&country=&method=4' },
  { name: 'Aptoide API (التطبيقات)', url: 'https://ws75.aptoide.com/api/7/apps/search?query=whatsapp&limit=1' },
  { name: 'GitHub API (جيتهاب)', url: 'https://api.github.com/search/repositories?q=baileys&per_page=1' },
  { name: 'OpenWeather (الطقس)', url: 'https://api.openweathermap.org/data/2.5/weather?q=Damascus&appid=060a6bcfa19809c2cd4d97a212b19273' },
  { name: 'TinyURL (اختصار الروابط)', url: 'https://tinyurl.com/api-create.php?url=https://google.com' },
  { name: 'Catbox (رفع الروابط)', url: 'https://catbox.moe/' },
  { name: 'Microlink (سكرين شوت)', url: 'https://api.microlink.io/?url=https://github.com' }
]

export async function runApiHealthCheck() {
  const results = []
  for (const ep of ENDPOINTS) {
    const start = Date.now()
    try {
      const res = await axios({
        method: ep.method || 'GET',
        url: ep.url,
        timeout: 10000,
        validateStatus: () => true,
        headers: { 'User-Agent': 'YamazakiBot-HealthCheck/1.0' }
      })
      const ms = Date.now() - start
      const ok = res.status >= 200 && res.status < 400
      results.push({ name: ep.name, ok, status: res.status, ms })
    } catch (err) {
      const ms = Date.now() - start
      results.push({ name: ep.name, ok: false, status: err.code || err.message, ms })
    }
  }
  return results
}

const isMain = process.argv[1]?.endsWith('check-apis.js')
if (isMain) {
  console.log('🔍 جاري فحص جميع خوادم الـ API...\n')
  const list = await runApiHealthCheck()
  for (const r of list) {
    const icon = r.ok ? '✅ شغال' : '❌ ميت'
    console.log(`${icon} | ${r.name} | [${r.status}] (${r.ms}ms)`)
  }
}
