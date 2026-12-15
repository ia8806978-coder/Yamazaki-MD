import fs from 'fs'
import path from 'path'
import { pathToFileURL } from 'url'
import syntaxError from 'syntax-error'
import Terminal from './terminal.js'

const PLUGINS_DIR = path.join(process.cwd(), 'plugins')

if (!global.plugins || typeof global.plugins !== 'object') {
  global.plugins = {}
}

/**
 * Strips global/sticky flags (g, y) from RegExp to prevent stateful .test() bugs.
 */
function sanitizeRegex(rx) {
  if (!(rx instanceof RegExp)) return rx
  const cleanFlags = rx.flags.replace(/[gy]/g, '')
  return cleanFlags === rx.flags ? rx : new RegExp(rx.source, cleanFlags)
}

function normalizePlugin(mod, relPath) {
  const plugin = mod?.default || mod
  if (typeof plugin !== 'function') return null

  if (plugin.command instanceof RegExp) {
    plugin.command = sanitizeRegex(plugin.command)
  } else if (Array.isArray(plugin.command)) {
    plugin.command = plugin.command.map(c => (c instanceof RegExp ? sanitizeRegex(c) : c))
  }

  plugin.__file = relPath
  return plugin
}

function collectJsFiles(dir, base = dir) {
  if (!fs.existsSync(dir)) return []
  const entries = fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))
  const results = []
  for (const entry of entries) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      results.push(...collectJsFiles(full, base))
    } else if (entry.isFile() && entry.name.endsWith('.js')) {
      results.push(path.relative(base, full).split(path.sep).join('/'))
    }
  }
  return results
}

export async function loadPlugin(relPath) {
  const cleanRel = String(relPath).split(path.sep).join('/')
  const fullPath = path.join(PLUGINS_DIR, cleanRel)
  if (!fs.existsSync(fullPath)) {
    delete global.plugins[cleanRel]
    return false
  }

  const code = fs.readFileSync(fullPath, 'utf8')
  const err = syntaxError(code, cleanRel, {
    sourceType: 'module',
    allowReturnOutsideFunction: true,
    allowAwaitOutsideFunction: true
  })

  if (err) {
    Terminal.error('PLUGINS', `Syntax error in '${cleanRel}': ${err.message || err}`)
    return false
  }

  try {
    const fileUrl = `${pathToFileURL(fullPath).href}?update=${Date.now()}`
    const mod = await import(fileUrl)
    const normalized = normalizePlugin(mod, cleanRel)
    if (!normalized) {
      Terminal.warn('PLUGINS', `Skipped '${cleanRel}' (no default handler function exported)`)
      return false
    }
    global.plugins[cleanRel] = normalized
    return true
  } catch (e) {
    Terminal.error('PLUGINS', `Failed to load '${cleanRel}': ${e.message}`, e)
    return false
  }
}

export async function loadAllPlugins() {
  if (!fs.existsSync(PLUGINS_DIR)) {
    fs.mkdirSync(PLUGINS_DIR, { recursive: true })
  }

  const files = collectJsFiles(PLUGINS_DIR)
  let loaded = 0
  let failed = 0

  for (const relPath of files) {
    const ok = await loadPlugin(relPath)
    if (ok) loaded++
    else failed++
  }

  Terminal.success('PLUGINS', `Loaded ${loaded} plugin(s)${failed ? ` (${failed} failed)` : ''}`)
  return { loaded, failed }
}

export function watchPlugins() {
  if (!fs.existsSync(PLUGINS_DIR)) return
  let debounce = null

  try {
    fs.watch(PLUGINS_DIR, { recursive: true }, (_eventType, filename) => {
      if (!filename || !filename.endsWith('.js')) return
      const relPath = String(filename).split(path.sep).join('/')
      clearTimeout(debounce)
      debounce = setTimeout(async () => {
        const fullPath = path.join(PLUGINS_DIR, relPath)
        if (!fs.existsSync(fullPath)) {
          delete global.plugins[relPath]
          Terminal.warn('PLUGINS', `Removed '${relPath}'`)
        } else {
          const ok = await loadPlugin(relPath)
          if (ok) Terminal.info('PLUGINS', `Hot-reloaded '${relPath}'`)
        }
      }, 300)
    })
  } catch {}
}

export default {
  loadPlugin,
  loadAllPlugins,
  watchPlugins
}
