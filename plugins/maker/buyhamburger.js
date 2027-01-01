/*
 * HAMBURGER VIDEO (sAve haeuin) - FREE / GRATIS
 * Jangan diperjualbelikan, jangan hapus credits.
 * Boleh dipakai, dimodifikasi, dan dibagikan gratis dengan credit tetap ada.
 * Support dll : t.me/heikaeunl
 * credit by haeuin// jangan hapus credit
 */
const burger = require('../../lib/maker-burger')
const imgbuf = require('../../lib/imgbuf')

module.exports = {
  name: 'buyhamburger',
  command: ['hamburgervid', 'buyhamburger', 'hamburger', 'buy'],
  category: 'videoedit',
  desc: 'Video meme beli hamburger: foto ke-1 di kasir, foto ke-2 jadi pembeli',
  usage: '(kirim 2 foto: ke-1 kasir, ke-2 pembeli)',
  heavy: true,
  run: async (ctx) => {
    // /buy hamburger, /buyhamburger, atau /hamburger
    const arg = String(ctx.text || '').trim().toLowerCase()
    if (arg && arg !== 'hamburger' && arg !== 'vid') return ctx.fail('Formatnya: /buy hamburger sambil kirim 2 foto.')
    const msgs = await imgbuf.collect(ctx, 2)
    if (msgs.length < 2) return ctx.fail('Butuh 2 foto. Pilih 2 foto sekaligus lalu kirim dengan caption perintah ini.')
    const photos = await Promise.all(msgs.map((m) => imgbuf.download(ctx.sock, m)))
    const video = await burger.render(photos)
    await ctx.sock.sendMessage(ctx.from, { video, mimetype: 'video/mp4', caption: ctx.ui.panel({ title: 'Buy Hamburger HD', text: 'Videonya sudah jadi.', rows: [['Mode', 'MP4 HD (2 Foto)'], ['Resolusi', '1080×1080'], ['Frame', `${burger.INFO.v1.fps} FPS`], ['Durasi', `${burger.INFO.v1.duration}s`], ['Ukuran', `${(video.length / 1048576).toFixed(2)} MB`]] }) }, { quoted: ctx.msg })
  }
}
