import { spawn } from 'child_process'
import fs from 'fs'
import path from 'path'
import Terminal from './terminal.js'

let playedOnce = false

/**
 * Plays the 3-second startup audio non-blockingly without crashing headless environments.
 */
export function playStartupSound(force = false) {
  if (playedOnce && !force) return
  playedOnce = true

  const mp3Path = path.join(process.cwd(), 'sounds', 'startup.mp3')
  const wavPath = path.join(process.cwd(), 'sounds', 'startup.wav')
  const audioFile = fs.existsSync(mp3Path) ? mp3Path : (fs.existsSync(wavPath) ? wavPath : null)

  if (!audioFile) {
    Terminal.warn('SOUND', 'No startup audio found in sounds/startup.mp3')
    return
  }

  const platform = process.platform
  const candidates = []

  if (platform === 'linux') {
    candidates.push(
      ['ffplay', ['-nodisp', '-autoexit', '-loglevel', 'quiet', audioFile]],
      ['mpv', ['--no-video', '--really-quiet', audioFile]],
      ['mpg123', ['-q', audioFile]],
      ['paplay', [audioFile]],
      ['aplay', [audioFile]],
      ['termux-media-player', ['play', audioFile]]
    )
  } else if (platform === 'darwin') {
    candidates.push(['afplay', [audioFile]])
  } else if (platform === 'win32') {
    candidates.push([
      'powershell',
      ['-NoProfile', '-c', `Add-Type -AssemblyName presentationCore; $p = New-Object System.Windows.Media.MediaPlayer; $p.Open('${audioFile}'); $p.Play(); Start-Sleep -Seconds 3`]
    ])
  }

  const tryPlay = (idx = 0) => {
    if (idx >= candidates.length) {
      Terminal.info('SOUND', `Startup chime ready (${path.basename(audioFile)}, headless audio skipped)`)
      return
    }

    const [cmd, args] = candidates[idx]
    try {
      const child = spawn(cmd, args, { stdio: 'ignore', detached: true })
      child.on('error', () => tryPlay(idx + 1))
      child.unref()
      Terminal.success('SOUND', `Playing 3s startup audio via ${cmd}`)
    } catch {
      tryPlay(idx + 1)
    }
  }

  tryPlay(0)
}

export default { playStartupSound }
