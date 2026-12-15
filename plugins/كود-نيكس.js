let handler = async (m, { conn, usedPrefix }) => {
  return conn.sendRich(m.chat, (rich) => {
    rich
      .setTitle('⚡ NIXCODE Rich Engine')
      .addText('عرض حي لقدرات **AIRich** في نواة Yamazaki:')
      .addCode('javascript', `await conn.sendButtons(m.chat, {\n  title: 'Yamazaki Bot',\n  body: 'Powered by NIXCODE v4.6',\n  buttons: [{ type: 'reply', text: 'القائمة', id: '.اوامر' }]\n})`)
      .addTip('جميع المكونات تعمل بدون مكتبة أزرار خارجية.')
      .addSuggest([`${usedPrefix}اوامر`, `${usedPrefix}بنج`])
  }, { quoted: m.fakeObj })
}

handler.help = ['كود_نيكس']
handler.tags = ['tools']
handler.command = ['كود_نيكس', 'nixdemo']
handler.cooldown = 3

export default handler
