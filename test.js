import fs from 'fs'
import path, { dirname } from 'path'
import assert from 'assert'
import syntaxError from 'syntax-error'
import { fileURLToPath, pathToFileURL } from 'url'
import { createRequire } from 'module'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)
const require = createRequire(__dirname)

function collectJsFiles(dir, recursive = false) {
  if (!fs.existsSync(dir)) return []
  const results = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory() && recursive) {
      results.push(...collectJsFiles(full, true))
    } else if (entry.isFile() && entry.name.endsWith('.js')) {
      results.push(path.resolve(full))
    }
  }
  return results
}

// 1) Syntax Verification across root, core/, and plugins/
const pkg = require(path.join(__dirname, './package.json'))
const folders = ['.', ...Object.values(pkg.directories || {})]
const files = []

for (const folder of folders) {
  const fullDir = path.join(__dirname, folder)
  files.push(...collectJsFiles(fullDir, folder !== '.'))
}

for (const file of files) {
  if (file === __filename) continue
  const error = syntaxError(fs.readFileSync(file, 'utf8'), file, {
    sourceType: 'module',
    allowReturnOutsideFunction: true,
    allowAwaitOutsideFunction: true
  })
  assert.ok(!error, `Syntax error in ${file}:\n${error}`)
}
console.log(`✅ [1/4] Syntax check passed for ${files.length - 1} JS files.`)

// 2) Core Systems Integration Tests (Database, Owner, Games, SettingsManager)
await import('./settings.js')
const dbCore = await import('./core/database.js')
const ownerCore = await import('./core/owner.js')
const gamesCore = await import('./core/games.js')
const settingsManager = await import('./core/settingsManager.js')

const db = dbCore.initDatabase()
assert.ok(db?.data?.stats, 'Database stats must be initialized')
assert.strictEqual(typeof db.ensureUser, 'function', 'global.db.ensureUser must be exposed')

const testJid = '963937665617@s.whatsapp.net'
const testUser = dbCore.ensureUser(testJid, 'TestOwner')
assert.strictEqual(testUser.warn, 0, 'New user warn count starts at 0')
assert.strictEqual(ownerCore.isOwner(testJid), true, 'Root owner should be recognized')

let gameTimedOut = false
gamesCore.startGame('test-chat@g.us', {
  type: 'unit-test',
  data: { answer: '42' },
  attempts: 2,
  timeoutMs: 5000,
  onTimeout: () => { gameTimedOut = true }
})
assert.strictEqual(gamesCore.hasGame('test-chat@g.us'), true, 'Game should be active')
assert.strictEqual(gamesCore.endGame('test-chat@g.us'), true, 'endGame should stop active game')
assert.strictEqual(gamesCore.hasGame('test-chat@g.us'), false, 'Game should be cleared after endGame')
assert.strictEqual(gameTimedOut, false, 'Cleared game must not fire timeout')

const antiSub = settingsManager.findFeature('antiSubBot')
assert.ok(antiSub, 'settingsManager must resolve antiSubBot feature')
console.log('✅ [2/4] Core modules integration tests passed.')

// 3) Plugin Loader & Duplicate Exact-String Command Audit
const pluginFiles = collectJsFiles(path.join(__dirname, 'plugins'), false)
global.plugins = global.plugins || {}
const seenStringCmds = new Map()
const duplicates = []

for (const pf of pluginFiles) {
  const mod = await import(`${pathToFileURL(pf).href}?t=${Date.now()}`)
  const fn = mod.default
  assert.strictEqual(typeof fn, 'function', `Plugin ${path.basename(pf)} must default-export a handler function`)
  global.plugins[path.basename(pf)] = fn
  if (Array.isArray(fn.command)) {
    for (const cmd of fn.command) {
      if (typeof cmd === 'string') {
        const key = cmd.toLowerCase()
        if (seenStringCmds.has(key)) {
          duplicates.push(`${key}: ${seenStringCmds.get(key)} <-> ${path.basename(pf)}`)
        } else {
          seenStringCmds.set(key, path.basename(pf))
        }
      }
    }
  }
}
assert.strictEqual(duplicates.length, 0, `Duplicate commands found:\n${duplicates.join('\n')}`)
console.log(`✅ [3/4] Loaded ${pluginFiles.length} standalone plugins with zero command collisions.`)

// 4) Message Dispatch Pipeline Smoke Test
const { handler } = await import('./handler.js')
let repliedText = ''
const mockConn = {
  user: { jid: '963000000000@s.whatsapp.net', id: '963000000000@s.whatsapp.net' },
  decodeJid: (j) => j,
  reply: async (_chat, text) => { repliedText = text },
  sendMessage: async () => ({})
}
await handler(mockConn, {
  key: { id: 'TEST_MSG_1', remoteJid: '963937665617@s.whatsapp.net', fromMe: false },
  message: { conversation: '.نقاطي' },
  pushName: 'Tester'
})
assert.ok(repliedText.includes('ملف اللاعب'), 'Mock .نقاطي command dispatch should reply with player profile')
console.log('✅ [4/4] Message dispatch pipeline test passed.')
