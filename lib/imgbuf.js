/*
 * HAMBURGER VIDEO (sAve haeuin) - FREE / GRATIS
 * Jangan diperjualbelikan, jangan hapus credits.
 * Boleh dipakai, dimodifikasi, dan dibagikan gratis dengan credit tetap ada.
 * Support dll : t.me/heikaeunl
 * credit by haeuin// jangan hapus credit
 */
'use strict'
// Penampung foto terbaru per pengirim per chat (untuk fitur yang butuh 2 foto sekaligus / album WhatsApp).
// Album dikirim WhatsApp sebagai beberapa pesan foto terpisah; di sini kita kumpulkan lalu urutkan sesuai urutan datang.
const fn = require('./func')

const WINDOW = 25000 // foto yang berdekatan dalam 25 detik dianggap satu paket
const KEEP = 90000
const store = new Map() // "chat|nomor" → [{ seq, t, msg, id }]
let seq = 0

const keyOf = (from, sender, senderAlt) => from + '|' + fn.numOf(senderAlt && String(sender).includes('@lid') ? senderAlt : sender)
const isImage = (msg) => { try { return fn.typeOf(fn.content(msg)) === 'imageMessage' } catch { return false } }

function add(from, sender, senderAlt, msg) {
  if (!isImage(msg)) return
  const k = keyOf(from, sender, senderAlt)
  const list = (store.get(k) || []).filter((e) => Date.now() - e.t < KEEP)
  if (list.some((e) => e.id === msg.key.id)) return
  list.push({ seq: ++seq, t: Date.now(), msg, id: msg.key.id })
  store.set(k, list.slice(-12))
  if (store.size > 1500) store.delete(store.keys().next().value)
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

// Ambil `need` foto (pesan) berurutan sesuai urutan kirim. Pesan perintah sendiri (ctx.msg) jadi patokan.
async function collect(ctx, need) {
  const k = keyOf(ctx.from, ctx.sender, ctx.senderAlt)
  const ownId = ctx.msg.key.id
  const quoted = fn.getQuoted(ctx.msg, ctx.sock)
  const qImg = quoted && isImage({ key: quoted.key, message: quoted.content }) ? { msg: { key: quoted.key, message: quoted.content } } : null
  const pick = () => {
    const list = (store.get(k) || []).filter((e) => Date.now() - e.t < KEEP).sort((a, b) => a.seq - b.seq)
    const i = list.findIndex((e) => e.id === ownId)
    if (i < 0) return { items: list.slice(-need), enough: list.length >= need, own: false }
    const after = list.slice(i + 1).filter((e) => e.t - list[i].t < WINDOW).slice(0, need - 1)
    const before = list.slice(0, i).filter((e) => list[i].t - e.t < WINDOW).slice(-(need - 1 - after.length) || undefined)
    const need2 = need - 1 - after.length
    const prev = need2 > 0 ? list.slice(0, i).filter((e) => list[i].t - e.t < WINDOW).slice(-need2) : []
    const items = [...prev, list[i], ...after]
    return { items, enough: items.length >= need, own: true }
  }
  let r = pick()
  // reply ke foto + foto sendiri / hanya reply
  if (qImg) {
    const items = r.own ? [qImg, r.items.find((e) => e.id === ownId)].filter(Boolean) : [qImg]
    if (items.length >= need || need === 1) return items.slice(-need).map((e) => e.msg)
  }
  const until = Date.now() + 4500
  while (!r.enough && Date.now() < until) { await sleep(500); r = pick() }
  return r.items.slice(0, need).map((e) => e.msg)
}

// Semua foto dalam satu kiriman (album) bersama pesan perintah: jarak antar foto maks GAP.
// Ditunggu sampai tidak ada foto baru selama QUIET, supaya kiriman lebih dari yang diminta ikut terhitung.
const GAP = 8000
const QUIET = 4000
async function batch(ctx) {
  const k = keyOf(ctx.from, ctx.sender, ctx.senderAlt)
  const pick = () => {
    const list = (store.get(k) || []).slice().sort((a, b) => a.seq - b.seq)
    let i = list.findIndex((e) => e.id === ctx.msg.key.id)
    if (i < 0) return []
    let j = i
    while (i > 0 && list[i].t - list[i - 1].t < GAP) i--
    while (j < list.length - 1 && list[j + 1].t - list[j].t < GAP) j++
    return list.slice(i, j + 1)
  }
  const start = Date.now()
  let items = pick()
  while (Date.now() - start < 20000) {
    const last = items.length ? items[items.length - 1].t : start
    if (Date.now() - Math.max(last, start) >= QUIET) break
    await sleep(500)
    items = pick()
  }
  return items.map((e) => e.msg)
}

async function download(sock, msg) {
  const { downloadMediaMessage } = require('@whiskeysockets/baileys')
  const c = fn.content(msg)
  const info = c.imageMessage
  return downloadMediaMessage({ key: msg.key, message: { imageMessage: info } }, 'buffer', {}, { logger: require('pino')({ level: 'silent' }), reuploadRequest: sock.updateMediaMessage })
}

module.exports = { add, collect, batch, download }
