/*
 * HAMBURGER VIDEO (sAve haeuin) - FREE / GRATIS
 * Jangan diperjualbelikan, jangan hapus credits.
 * Boleh dipakai, dimodifikasi, dan dibagikan gratis dengan credit tetap ada.
 * Support dll : t.me/heikaeunl
 * credit by haeuin// jangan hapus credit
 */
const imgbuf = require('../../lib/imgbuf')

module.exports = {
  name: 'imgbuf',
  hook: true,
  passive: async ({ from, sender, senderAlt, msg }) => {
    try { imgbuf.add(from, sender, senderAlt, msg) } catch {}
    return false
  }
}
