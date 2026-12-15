import { saveDatabaseSync } from './database.js'

/**
 * Unified Settings & Blockers Registry
 * Controls both Global Bot Settings (Owner) and Per-Group Settings (Admin/Owner).
 */
export const FEATURE_CATALOG = [
  // Global Features (Owner)
  {
    key: 'antiSubBot',
    scope: 'global',
    label: 'مانع البوتات الفرعية',
    aliases: ['مانع بوتات', 'مانع_بوتات', 'مانع البوتات', 'منع البوتات', 'subbotblocker'],
    description: 'منع أو السماح بتنصيب البوتات الفرعية (.تنصيب)',
    get: (settings) => Boolean(settings.antiSubBot || settings.jadibotmd === false),
    set: (settings, val) => {
      settings.antiSubBot = Boolean(val)
      settings.jadibotmd = !Boolean(val)
    }
  },
  {
    key: 'antiCall',
    scope: 'global',
    label: 'مانع المكالمات',
    aliases: ['مانع مكالمات', 'مانع_مكالمات', 'مضاد مكالمات', 'مضاد_مكالمات', 'مكالمات', 'anticall'],
    description: 'رفض المكالمات الواردة للبوت تلقائياً',
    get: (settings) => Boolean(settings.antiCall),
    set: (settings, val) => { settings.antiCall = Boolean(val) }
  },
  {
    key: 'selfMode',
    scope: 'global',
    label: 'الوضع الخاص (للمالك فقط)',
    aliases: ['وضع خاص', 'الوضع الخاص', 'خاص', 'self', 'selfmode'],
    description: 'حصر استجابة البوت على المالك والمطورين فقط',
    get: (settings) => Boolean(settings.selfMode),
    set: (settings, val) => { settings.selfMode = Boolean(val) }
  },
  {
    key: 'globalAutoReply',
    scope: 'global',
    label: 'الردود التلقائية (عام)',
    aliases: ['ردود عامة', 'الردود العامة', 'ردود تلقائية', 'الردود التلقائية', 'autoreply'],
    description: 'تفعيل أو إيقاف الردود التلقائية في كامل البوت',
    get: (settings) => settings.autoReply !== false,
    set: (settings, val) => { settings.autoReply = Boolean(val) }
  },
  {
    key: 'globalAntiSpam',
    scope: 'global',
    label: 'مانع السبام (عام)',
    aliases: ['مانع سبام', 'مانع_سبام', 'مضاد سبام', 'سبام', 'antispam'],
    description: 'تحديد فترة انتظار بين الأوامر لمنع التكرار',
    get: (settings) => settings.antiSpam !== false,
    set: (settings, val) => { settings.antiSpam = Boolean(val) }
  },

  // Group Features (Admin / Owner)
  {
    key: 'antiLink',
    scope: 'group',
    label: 'مانع الروابط (المجموعة)',
    aliases: ['مانع روابط', 'مانع_روابط', 'مانع الروابط', 'مضاد روابط', 'روابط', 'antilink'],
    description: 'حذف روابط مجموعات واتساب وطرد المخالفين',
    get: (_s, chat) => Boolean(chat?.antiLink),
    set: (_s, val, chat) => { if (chat) chat.antiLink = Boolean(val) }
  },
  {
    key: 'antiBot',
    scope: 'group',
    label: 'مانع بوتات المجموعة',
    aliases: ['مانع بوتات المجموعة', 'مانع_بوتات_جروب', 'طرد البوتات', 'antibot'],
    description: 'منع رسائل البوتات الأخرى داخل هذه المجموعة',
    get: (_s, chat) => Boolean(chat?.antiBot),
    set: (_s, val, chat) => { if (chat) chat.antiBot = Boolean(val) }
  },
  {
    key: 'welcome',
    scope: 'group',
    label: 'الترحيب والمغادرة',
    aliases: ['ترحيب', 'الترحيب', 'welcome'],
    description: 'إرسال رسائل الترحيب بالأعضاء الجدد والمغادرين',
    get: (_s, chat) => chat?.welcome !== false,
    set: (_s, val, chat) => { if (chat) chat.welcome = Boolean(val) }
  },
  {
    key: 'chatAutoReply',
    scope: 'group',
    label: 'ردود المجموعة التلقائية',
    aliases: ['ردود', 'الردود', 'ردود المجموعة'],
    description: 'تفعيل أو إيقاف الردود التلقائية في هذه المحادثة',
    get: (_s, chat) => chat?.autoReply !== false,
    set: (_s, val, chat) => { if (chat) chat.autoReply = Boolean(val) }
  },
  {
    key: 'muteGroup',
    scope: 'group',
    label: 'كتم البوت في المجموعة',
    aliases: ['كتم', 'الكتم', 'كتم البوت', 'mute'],
    description: 'إيقاف استجابة البوت للأعضاء في هذه المجموعة (للمشرفين/المالك فقط)',
    get: (_s, chat) => Boolean(chat?.isBanned),
    set: (_s, val, chat) => { if (chat) chat.isBanned = Boolean(val) }
  }
]

const ON_WORDS = new Set(['شغل', 'تشغيل', 'تفعيل', 'فعل', 'افتح', 'فتح', 'نعم', 'on', 'enable', 'true', '1'])
const OFF_WORDS = new Set(['وقف', 'ايقاف', 'إيقاف', 'تعطيل', 'عطل', 'قفل', 'اغلق', 'لا', 'off', 'disable', 'false', '0'])

export function parseAction(token) {
  const clean = String(token || '').trim().toLowerCase()
  if (ON_WORDS.has(clean)) return true
  if (OFF_WORDS.has(clean)) return false
  return null
}

export function findFeature(query) {
  const clean = String(query || '').trim().toLowerCase().replace(/_/g, ' ')
  if (!clean) return null
  return FEATURE_CATALOG.find(f =>
    f.key.toLowerCase() === clean ||
    f.label.toLowerCase() === clean ||
    f.aliases.some(a => a.toLowerCase().replace(/_/g, ' ') === clean)
  ) || null
}

export function applyFeatureChange(feature, value, settings, chat) {
  feature.set(settings, value, chat)
  saveDatabaseSync()
  return feature.get(settings, chat)
}

export default {
  FEATURE_CATALOG,
  parseAction,
  findFeature,
  applyFeatureChange
}
