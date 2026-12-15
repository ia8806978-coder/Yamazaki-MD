import './settings.js'
import Terminal from './core/terminal.js'
import { initDatabase, saveDatabaseSync } from './core/database.js'
import { loadAllPlugins, watchPlugins } from './core/plugins.js'
import { startConnection } from './core/connection.js'
import { handler, participantsUpdate, callUpdate } from './handler.js'

process.on('uncaughtException', (err) => {
  Terminal.error('PROCESS', `Uncaught Exception: ${err?.message || err}`, err)
})

process.on('unhandledRejection', (reason) => {
  const msg = reason?.message || String(reason)
  if (/Timed Out|Connection Closed|ECONNRESET|ENOTFOUND|ETIMEDOUT/i.test(msg)) {
    Terminal.warn('NETWORK', `Transient network rejection: ${msg}`)
    return
  }
  Terminal.error('PROCESS', `Unhandled Rejection: ${msg}`, reason instanceof Error ? reason : null)
})

function gracefulShutdown(signal) {
  Terminal.warn('SHUTDOWN', `Received ${signal}. Saving database and closing sockets gracefully...`)
  try { saveDatabaseSync() } catch {}
  try {
    if (Array.isArray(global.conns)) {
      for (const s of global.conns) {
        try { s?.ws?.close() } catch {}
      }
    }
    global.conn?.end?.()
  } catch {}
  process.exit(0)
}

process.on('SIGINT', () => gracefulShutdown('SIGINT'))
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'))

async function main() {
  Terminal.banner()
  initDatabase()
  await loadAllPlugins()
  watchPlugins()
  await startConnection({ handler, participantsUpdate, callUpdate })
}

main().catch((err) => {
  Terminal.error('BOOT', `Fatal boot failure: ${err?.message || err}`, err)
  process.exit(1)
})
