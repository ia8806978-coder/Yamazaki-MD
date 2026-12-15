import os from 'os'
import chalk from 'chalk'
import cfonts from 'cfonts'

const timestamp = () => new Date().toTimeString().split(' ')[0]

const getWidth = () => {
  const cols = Number(process.stdout?.columns) || 64
  return Math.max(46, Math.min(72, cols - 2))
}

const stripAnsi = (str = '') => String(str).replace(/\x1B\[[0-9;]*m/g, '')

const padRow = (content, width) => {
  const cleanLen = stripAnsi(content).length
  const pad = Math.max(0, width - 4 - cleanLen)
  return chalk.hex('#38BDF8')('║ ') + content + ' '.repeat(pad) + chalk.hex('#38BDF8')(' ║')
}

const mtypeIcon = (mtype = '') => {
  const t = String(mtype).toLowerCase()
  if (t.includes('image')) return '🖼️'
  if (t.includes('video')) return '🎬'
  if (t.includes('audio') || t.includes('ptt')) return '🎙️'
  if (t.includes('sticker')) return '🧩'
  if (t.includes('document')) return '📄'
  if (t.includes('reaction')) return '✨'
  if (t.includes('interactive') || t.includes('buttons')) return '⚡'
  return '💬'
}

export const Terminal = {
  banner() {
    console.clear()
    const w = getWidth()
    const isNarrow = w < 58

    cfonts.say('YAMAZAKI', {
      font: isNarrow ? 'tiny' : 'slick',
      align: 'center',
      gradient: ['#00F5D4', '#8B5CF6'],
      independentGradient: true,
      transitionGradient: true
    })

    const memUsed = (process.memoryUsage().rss / 1024 / 1024).toFixed(1)
    const totalMem = (os.totalmem() / 1024 / 1024 / 1024).toFixed(1)
    const botName = global.botname || 'Yamazaki Bot'
    const rawOwner = Array.isArray(global.owner) && global.owner[0]
      ? String(Array.isArray(global.owner[0]) ? global.owner[0][0] : global.owner[0])
      : ''
    const owner = rawOwner.length > 6 ? `${rawOwner.slice(0, 3)}***${rawOwner.slice(-3)}` : 'Protected'
    const prefix = Array.isArray(global.prefix) ? global.prefix.join(' ') : (global.prefix || '.')

    const top = chalk.hex('#38BDF8')(`╔${'═'.repeat(w - 2)}╗`)
    const mid = chalk.hex('#38BDF8')(`╠${'═'.repeat(w - 2)}╣`)
    const bot = chalk.hex('#38BDF8')(`╚${'═'.repeat(w - 2)}╝`)

    const title = chalk.bold.hex('#A78BFA')('⚡ YAMAZAKI-MD • CYBER TERMINAL v2.0')

    console.log([
      top,
      padRow(title, w),
      mid,
      padRow(`${chalk.hex('#22D3EE')('🤖 Bot     :')} ${chalk.white.bold(botName)}`, w),
      padRow(`${chalk.hex('#22D3EE')('⚙️ Engine  :')} ${chalk.white(`Baileys ${global.vs || 'v7'} • NIXCODE v4.6`)}`, w),
      padRow(`${chalk.hex('#22D3EE')('👑 Owner   :')} ${chalk.yellowBright(`+${owner}`)}  ${chalk.gray('|')}  ${chalk.hex('#22D3EE')('Prefix:')} ${chalk.greenBright(prefix)}`, w),
      padRow(`${chalk.hex('#22D3EE')('💾 Memory  :')} ${chalk.magentaBright(`${memUsed} MB`)} ${chalk.gray(`/ ${totalMem} GB`)}  ${chalk.gray('|')}  ${chalk.white(`Node ${process.version}`)}`, w),
      padRow(`${chalk.hex('#22D3EE')('🖥️ Host    :')} ${chalk.gray(`${process.platform} (${os.arch()})`)}`, w),
      bot,
      ''
    ].join('\n'))
  },

  info(module, message) {
    console.log(
      `${chalk.hex('#64748B')(timestamp())} ${chalk.bgHex('#0284C7').white.bold(' INFO ')} ${chalk.hex('#38BDF8')(`[${module}]`)} ${chalk.white(message)}`
    )
  },

  success(module, message) {
    console.log(
      `${chalk.hex('#64748B')(timestamp())} ${chalk.bgHex('#059669').white.bold('  OK  ')} ${chalk.hex('#34D399')(`[${module}]`)} ${chalk.greenBright(message)}`
    )
  },

  warn(module, message) {
    console.log(
      `${chalk.hex('#64748B')(timestamp())} ${chalk.bgHex('#D97706').black.bold(' WARN ')} ${chalk.hex('#FBBF24')(`[${module}]`)} ${chalk.yellowBright(message)}`
    )
  },

  error(module, message, err = null) {
    console.error(
      `${chalk.hex('#64748B')(timestamp())} ${chalk.bgHex('#DC2626').white.bold(' ERR! ')} ${chalk.hex('#F87171')(`[${module}]`)} ${chalk.redBright(message)}`
    )
    if (err && err.stack) {
      console.error(chalk.dim('   ↳ ' + err.stack.split('\n').slice(0, 3).join('\n   ↳ ')))
    }
  },

  subbot(number, message, level = 'info') {
    const badge = chalk.bgHex('#7C3AED').white.bold(` 🤖 SUB:${number} `)
    const color =
      level === 'ok'
        ? chalk.greenBright
        : level === 'warn'
          ? chalk.yellowBright
          : level === 'err'
            ? chalk.redBright
            : chalk.cyanBright
    console.log(`${chalk.hex('#64748B')(timestamp())} ${badge} ${color(message)}`)
  },

  pairing(code, label = 'PAIRING CODE') {
    const w = 44
    const top = chalk.hex('#F472B6')(`╔${'═'.repeat(w - 2)}╗`)
    const bot = chalk.hex('#F472B6')(`╚${'═'.repeat(w - 2)}╝`)
    const line1 = chalk.hex('#F472B6')('║ ') + chalk.bold.white(`🔐 ${label}: `) + chalk.bold.yellowBright(String(code).padEnd(w - 10 - label.length)) + chalk.hex('#F472B6')(' ║')
    const line2 = chalk.hex('#F472B6')('║ ') + chalk.gray('WhatsApp -> Linked Devices -> Link Code'.padEnd(w - 4)) + chalk.hex('#F472B6')(' ║')
    console.log('\n' + [top, line1, line2, bot].join('\n') + '\n')
  },

  commandLog({ botTag = 'MAIN', senderName, senderId, chatType, chatName, command, usedPrefix, durationMs, status = 'OK' }) {
    const botBadge =
      botTag === 'MAIN'
        ? chalk.bgHex('#6D28D9').white.bold(' ⚡ MAIN ')
        : chalk.bgHex('#0891B2').white.bold(` 🤖 ${botTag} `)
    const typeBadge =
      chatType === 'GROUP'
        ? chalk.bgHex('#1D4ED8').white.bold(' 👥 GRP ')
        : chalk.bgHex('#047857').white.bold(' 👤 PVT ')

    let statusBadge
    if (status === 'OK') {
      const speedColor = durationMs < 150 ? chalk.greenBright : durationMs < 600 ? chalk.cyanBright : chalk.yellowBright
      statusBadge = speedColor(`✓ ${durationMs}ms`)
    } else {
      statusBadge = chalk.redBright(`✗ ${status}`)
    }

    const cmdText = chalk.bold.yellowBright(`${usedPrefix || ''}${command}`)
    const safeId = senderId ? `${String(senderId).slice(0, 4)}***` : 'Unknown'
    const who = chalk.hex('#38BDF8').bold(senderName || safeId)
    const where = chatType === 'GROUP' ? chalk.gray(`• ${chatName || 'Group'}`) : ''

    console.log(
      `${chalk.hex('#64748B')(timestamp())} ${botBadge}${typeBadge} ${cmdText} ${chalk.gray('←')} ${who} ${where} ${statusBadge}`
    )
  },

  messageLog({ senderName, chatType, mtype, preview }) {
    const typeBadge =
      chatType === 'GROUP'
        ? chalk.hex('#60A5FA')('[👥]')
        : chalk.hex('#34D399')('[👤]')
    const icon = mtypeIcon(mtype)
    const cleanPreview = String(preview || '').replace(/\s+/g, ' ').slice(0, 46)
    console.log(
      `${chalk.hex('#64748B')(timestamp())} ${typeBadge} ${icon} ${chalk.hex('#C084FC')(senderName || 'User')}${chalk.gray(':')} ${chalk.white(cleanPreview)}`
    )
  }
}

export default Terminal
