import { watchFile, unwatchFile } from "fs"
import chalk from "chalk"
import { fileURLToPath } from "url"
import fs from "fs"
import path from "path"

//*─ׄ─ׅ─ׄ─⭒─ׄ─ׅ─ׄ─⭒─ׄ─ׅ─ׄ─⭒─ׄ─ׅ─ׄ─⭒─ׄ─ׅ─ׄ─⭒─ׄ─ׅ─ׄ─*

// Optional: Set bot number here for pairing code without console prompt
// Example: "96879361317"
global.botNumber = ""
global.pairingCode = process.env.PAIRING_CODE || "" // Dynamic random pairing code unless PAIRING_CODE env is set

//*─ׄ─ׅ─ׄ─⭒─ׄ─ׅ─ׄ─⭒─ׄ─ׅ─ׄ─⭒─ׄ─ׅ─ׄ─⭒─ׄ─ׅ─ׄ─⭒─ׄ─ׅ─ׄ─*

global.owner = ["963937665617", "96879361317", "96895347883"]
global.suittag = ["96895347883"]
global.prems = []

//*─ׄ─ׅ─ׄ─⭒─ׄ─ׅ─ׄ─⭒─ׄ─ׅ─ׄ─⭒─ׄ─ׅ─ׄ─⭒─ׄ─ׅ─ׄ─⭒─ׄ─ׅ─ׄ─*

global.libreria = "Baileys Multi Device"
global.vs = "^7.0.0-rc13|Latest"
global.nameqr = "Yamazaki-MD"
global.sessions = "Sessions/Principal"
global.jadi = "Sessions/SubBot"
global.yukiJadibts = true

//*─ׄ─ׅ─ׄ─⭒─ׄ─ׅ─ׄ─⭒─ׄ─ׅ─ׄ─⭒─ׄ─ׅ─ׄ─⭒─ׄ─ׅ─ׄ─⭒─ׄ─ׅ─ׄ─*

global.botname = "Yamazaki bot"
global.textbot = "BY 『 𝒀𝑨𝑴𝑨𝒁𝑨𝑲𝑰 』"
global.dev = "© Powered by Yamazaki"
global.author = "© Made with by Yamazaki"
global.etiqueta = "Yamazaki"
global.currency = "يامازاكي كوين"
global.prefix = /^[.!/#]/

// Media URLs (upload your own images using .رفع command and paste URLs here)
global.banner = ""
global.icono = ""

const catalogoPath = path.join(process.cwd(), "lib", "catalogo.jpg")
global.catalogo = fs.existsSync(catalogoPath) ? fs.readFileSync(catalogoPath) : Buffer.alloc(0)

//*─ׄ─ׅ─ׄ─⭒─ׄ─ׅ─ׄ─⭒─ׄ─ׅ─ׄ─⭒─ׄ─ׅ─ׄ─⭒─ׄ─ׅ─ׄ─⭒─ׄ─ׅ─ׄ─*

// Optional links (empty by default — add your own if needed)
global.group = ""
global.community = ""
global.channel = ""
global.github = ""
global.gmail = ""
global.ch = {}

//*─ׄ─ׅ─ׄ─⭒─ׄ─ׅ─ׄ─⭒─ׄ─ׅ─ׄ─⭒─ׄ─ׅ─ׄ─⭒─ׄ─ׅ─ׄ─⭒─ׄ─ׅ─ׄ─*

global.APIs = {
  xyro: { url: "https://api.xyro.site", key: null },
  yupra: { url: "https://api.yupra.my.id", key: null },
  vreden: { url: "https://api.vreden.web.id", key: null },
  delirius: { url: "https://api.delirius.store", key: null },
  zenzxz: { url: "https://api.zenzxz.my.id", key: null },
  siputzx: { url: "https://api.siputzx.my.id", key: null }
}

//*─ׄ─ׅ─ׄ─⭒─ׄ─ׅ─ׄ─⭒─ׄ─ׅ─ׄ─⭒─ׄ─ׅ─ׄ─⭒─ׄ─ׅ─ׄ─⭒─ׄ─ׅ─ׄ─*

// Live hot-reload without restarting the bot
let file = fileURLToPath(import.meta.url)
unwatchFile(file)
watchFile(file, { interval: 500 }, () => {
  unwatchFile(file)
  console.log(chalk.cyanBright("[CONFIG] 'settings.js' modified — hot-reloading live without restart..."))
  import(`${file}?update=${Date.now()}`).catch((err) => {
    console.error(chalk.redBright("[CONFIG] Hot-reload failed:"), err.message)
  })
})
