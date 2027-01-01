/*
 * HAMBURGER VIDEO (sAve haeuin) - FREE / GRATIS
 * Jangan diperjualbelikan, jangan hapus credits.
 * Boleh dipakai, dimodifikasi, dan dibagikan gratis dengan credit tetap ada.
 * Support dll : t.me/heikaeunl
 * credit by haeuin// jangan hapus credit
 */
// Untuk bot yang belum punya sistem plugin
const imgbuf = require('../lib/imgbuf')
const fn = require('../lib/func')
const plugins = [require('../plugins/maker/buyhamburger'), require('../plugins/maker/hamburger2')]

module.exports = async function handle(sock, msg, { prefix = '.' } = {}) {
  const from = msg.key.remoteJid
  const sender = msg.key.participant || from
  const senderAlt = msg.key.participantAlt || msg.key.remoteJidAlt
  imgbuf.add(from, sender, senderAlt, msg) // semua foto dicatat dulu
  const body = fn.getBody(msg) || ''
  const used = [].concat(prefix).find((p) => body.startsWith(p))
  if (used === undefined) return
  const args = body.slice(used.length).trim().split(/\s+/)
  const command = args.shift().toLowerCase()
  const plugin = plugins.find((p) => p.command.includes(command))
  if (!plugin) return
  const reply = (text) => sock.sendMessage(from, { text }, { quoted: msg })
  const panel = ({ title, text, rows = [] }) => [`*${title}*`, text, ...rows.map(([k, v]) => `${k} : ${v}`)].join('\n')
  try {
    await plugin.run({ sock, msg, from, sender, senderAlt, command, args, text: args.join(' '), prefix: used, reply, fail: reply, ui: { panel } })
  } catch (e) {
    console.log('[HAMBURGER]', e)
    await reply('Gagal: ' + e.message)
  }
}
