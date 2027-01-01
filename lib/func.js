/*
 * HAMBURGER VIDEO (sAve haeuin) - FREE / GRATIS
 * Jangan diperjualbelikan, jangan hapus credits.
 * Boleh dipakai, dimodifikasi, dan dibagikan gratis dengan credit tetap ada.
 * Support dll : t.me/heikaeunl
 * credit by haeuin// jangan hapus credit
 */
'use strict'
// Helper umum: pesan, media, grup, jaringan, ffmpeg. Dipakai core & semua plugin.
const fs = require('fs')
const os = require('os')
const path = require('path')
const crypto = require('crypto')
const { spawn } = require('child_process')

const lazy = (name) => { try { return require(name) } catch { return null } }
const baileys = () => lazy('@whiskeysockets/baileys') || {}

const UA = 'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const pickRandom = (a) => a[Math.floor(Math.random() * a.length)]
const isUrl = (s) => /^https?:\/\/\S+$/i.test(String(s || '').trim())
const extractUrls = (s) => String(s || '').match(/https?:\/\/[^\s<>"']+/gi) || []

// ── JID ────────────────────────────────────────────────────────
const userOf = (jid) => String(jid || '').split('@')[0].split(':')[0]
const numOf = (jid) => userOf(jid).replace(/[^0-9]/g, '')
const jidOf = (n) => `${String(n).replace(/[^0-9]/g, '')}@s.whatsapp.net`
const isBot = (sock, jid) => {
  const u = userOf(jid)
  return u === userOf(sock?.user?.id) || (!!sock?.user?.lid && u === userOf(sock.user.lid))
}

// ── Waktu ──────────────────────────────────────────────────────
function formatUptime(sec) {
  sec = Math.floor(Number(sec) || 0)
  const d = Math.floor(sec / 86400)
  const h = Math.floor((sec % 86400) / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = sec % 60
  return [d && `${d}h`, (d || h) && `${h}j`, `${m}m`, `${s}d`].filter(Boolean).join(' ')
}
function greeting(date = new Date()) {
  const h = Number(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hour12: false, timeZone: 'Asia/Jakarta' }).format(date)) % 24
  if (h >= 4 && h < 11) return 'Selamat pagi'
  if (h >= 11 && h < 15) return 'Selamat siang'
  if (h >= 15 && h < 18) return 'Selamat sore'
  return 'Selamat malam'
}
const bytes = (n) => (n > 1048576 ? `${(n / 1048576).toFixed(2)} MB` : `${(n / 1024).toFixed(1)} KB`)

// ── Pesan ──────────────────────────────────────────────────────
function content(msg) {
  const { normalizeMessageContent } = baileys()
  return (normalizeMessageContent ? normalizeMessageContent(msg?.message) : msg?.message) || null
}
function typeOf(m) {
  if (!m) return ''
  return Object.keys(m).find((k) => k !== 'messageContextInfo' && k !== 'senderKeyDistributionMessage') || ''
}
// Balasan tombol quick_reply / list native flow → id yang tersimpan di tombol (mis. "/menu maker")
function nativeReplyId(m) {
  const raw = m?.interactiveResponseMessage?.nativeFlowResponseMessage?.paramsJson
  if (!raw) return ''
  try {
    let p = JSON.parse(raw)
    if (typeof p === 'string') p = JSON.parse(p)
    const id = p && (p.id ?? p.selectedId ?? p.selected_id ?? p.row_id ?? p.rowId)
    return id == null ? '' : String(id)
  } catch { return '' }
}
function getBody(msg) {
  const m = content(msg)
  if (!m) return ''
  return (
    m.conversation ||
    m.extendedTextMessage?.text ||
    m.imageMessage?.caption ||
    m.videoMessage?.caption ||
    m.documentMessage?.caption ||
    m.buttonsResponseMessage?.selectedButtonId ||
    m.listResponseMessage?.singleSelectReply?.selectedRowId ||
    m.templateButtonReplyMessage?.selectedId ||
    nativeReplyId(m) ||
    ''
  )
}
function contextInfo(msg) {
  const m = content(msg)
  const t = typeOf(m)
  return (m && m[t] && m[t].contextInfo) || null
}
// Pesan yang dibalas → { key, message, type, sender, text } | null
function getQuoted(msg, sock) {
  const ci = contextInfo(msg)
  if (!ci?.quotedMessage) return null
  const { normalizeMessageContent } = baileys()
  const message = normalizeMessageContent ? normalizeMessageContent(ci.quotedMessage) || ci.quotedMessage : ci.quotedMessage
  const type = typeOf(message)
  const sender = ci.participant || msg.key.remoteJid
  const text = message.conversation || message.extendedTextMessage?.text || message[type]?.caption || ''
  return {
    key: { remoteJid: msg.key.remoteJid, id: ci.stanzaId, participant: ci.participant, fromMe: !!sock && isBot(sock, sender) },
    message: ci.quotedMessage,
    content: message,
    type,
    sender,
    text
  }
}
function getMentions(msg) {
  return contextInfo(msg)?.mentionedJid || []
}
// Target dari @mention, reply, atau nomor di argumen
function getTargets(msg, args = []) {
  const out = new Set(getMentions(msg))
  const q = getQuoted(msg)
  if (q?.sender && !out.size) out.add(q.sender)
  for (const a of args) {
    const n = String(a).replace(/[^0-9]/g, '')
    if (n.length >= 8 && n.length <= 16) out.add(jidOf(n))
  }
  return [...out]
}

const MEDIA = ['imageMessage', 'videoMessage', 'audioMessage', 'stickerMessage', 'documentMessage', 'ptvMessage']
// Cari media di dalam pesan, termasuk yang terbungkus (associatedChildMessage/HD, interactive header, template, dll).
// contextInfo dilewati supaya media dari pesan yang dibalas-oleh-balasan tidak ikut terambil.
function findMedia(node, types = MEDIA, depth = 0) {
  if (!node || typeof node !== 'object' || depth > 6 || ArrayBuffer.isView(node)) return null
  for (const t of types) {
    const v = node[t]
    if (v && (v.mediaKey || v.directPath || v.url)) return { type: t, info: v }
  }
  for (const [k, v] of Object.entries(node)) {
    if (k === 'contextInfo' || k === 'messageContextInfo' || k === 'quotedMessage') continue
    const hit = findMedia(v, types, depth + 1)
    if (hit) return hit
  }
  return null
}
// Simpan pesan media yang lewat, dipakai kalau data kutipan (reply) tidak lengkap
const seen = new Map()
function remember(m) {
  if (!m?.key?.id || !findMedia(m.message)) return
  seen.set(m.key.id, m.message)
  if (seen.size > 300) seen.delete(seen.keys().next().value)
}

// Ambil media dari pesan sendiri atau pesan yang dibalas → { buffer, type, info, quoted } | null
async function getMedia(sock, msg, types = MEDIA) {
  const { downloadMediaMessage } = baileys()
  const pino = lazy('pino')
  const candidates = []
  const own = findMedia(content(msg), types)
  if (own) candidates.push({ ...own, key: msg.key, quoted: false })
  const q = getQuoted(msg, sock)
  if (q) {
    const hit = findMedia(q.message, types) || findMedia(seen.get(q.key.id), types)
    if (hit) candidates.push({ ...hit, key: q.key, quoted: true })
  }
  const c = candidates[0]
  if (!c) return null
  const { type, info } = c
  const buffer = await downloadMediaMessage(
    { key: c.key, message: { [type]: info } },
    'buffer',
    {},
    { logger: pino ? pino({ level: 'silent' }) : undefined, reuploadRequest: sock.updateMediaMessage }
  )
  return { buffer, type, info, quoted: c.quoted, mime: info?.mimetype || '' }
}

// ── Grup ───────────────────────────────────────────────────────
const gcache = new Map()
async function groupMeta(sock, jid, fresh = false) {
  const hit = gcache.get(jid)
  if (!fresh && hit && Date.now() - hit.at < 30000) return hit.meta
  const meta = await sock.groupMetadata(jid)
  gcache.set(jid, { meta, at: Date.now() })
  return meta
}
const pIds = (p) => [p.id, p.lid, p.phoneNumber, p.jid].filter(Boolean).map(userOf)
async function getGroupInfo(sock, from, ...senders) {
  const metadata = await groupMeta(sock, from)
  const want = senders.flat().filter(Boolean).map(userOf)
  const botIds = [sock.user?.id, sock.user?.lid].filter(Boolean).map(userOf)
  const isAdminP = (p) => p.admin === 'admin' || p.admin === 'superadmin'
  const me = metadata.participants.find((p) => pIds(p).some((i) => botIds.includes(i)))
  const him = metadata.participants.find((p) => pIds(p).some((i) => want.includes(i)))
  return { metadata, isAdmin: !!him && isAdminP(him), isBotAdmin: !!me && isAdminP(me), isSuperAdmin: him?.admin === 'superadmin' }
}
function dropGroupCache(jid) { gcache.delete(jid) }

// ── Jaringan ───────────────────────────────────────────────────
async function fetchBuffer(url, opts = {}) {
  const res = await fetch(url, { redirect: 'follow', ...opts, headers: { 'user-agent': UA, ...(opts.headers || {}) }, signal: opts.signal || AbortSignal.timeout(opts.timeout || 60000) })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return Buffer.from(await res.arrayBuffer())
}
async function fetchJson(url, opts = {}) {
  const res = await fetch(url, { redirect: 'follow', ...opts, headers: { 'user-agent': UA, accept: 'application/json,*/*', ...(opts.headers || {}) }, signal: opts.signal || AbortSignal.timeout(opts.timeout || 45000) })
  const text = await res.text()
  let json
  try { json = JSON.parse(text) } catch { throw new Error(res.ok ? 'respon bukan JSON' : `HTTP ${res.status}`) }
  if (!res.ok && !json) throw new Error(`HTTP ${res.status}`)
  return json
}
async function fetchText(url, opts = {}) {
  const res = await fetch(url, { redirect: 'follow', ...opts, headers: { 'user-agent': UA, ...(opts.headers || {}) }, signal: opts.signal || AbortSignal.timeout(opts.timeout || 45000) })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.text()
}

// ── File & ffmpeg ──────────────────────────────────────────────
const TMP = path.join(os.tmpdir(), 'lain')
fs.mkdirSync(TMP, { recursive: true })
const tmpFile = (ext = 'bin') => path.join(TMP, `${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`)

function ffmpegBin() {
  const inst = lazy('@ffmpeg-installer/ffmpeg')
  if (inst?.path && fs.existsSync(inst.path)) return inst.path
  const st = lazy('ffmpeg-static')
  if (st && fs.existsSync(st)) return st
  return 'ffmpeg'
}
// Jalankan ffmpeg: ffmpeg(buffer, 'mp4', ['-vf', '...'], 'webp') → Buffer
function ffmpeg(input, inExt, args, outExt, timeout = 120000) {
  return new Promise((resolve, reject) => {
    const inp = tmpFile(inExt)
    const out = tmpFile(outExt)
    const done = (err, buf) => { fs.rm(inp, () => {}); fs.rm(out, () => {}); err ? reject(err) : resolve(buf) }
    try { fs.writeFileSync(inp, input) } catch (e) { return done(e) }
    const p = spawn(ffmpegBin(), ['-y', '-hide_banner', '-loglevel', 'error', '-i', inp, ...args, out])
    let err = ''
    const timer = setTimeout(() => { p.kill('SIGKILL'); done(new Error('ffmpeg timeout')) }, timeout)
    p.stderr.on('data', (d) => { err += d })
    p.on('error', (e) => { clearTimeout(timer); done(new Error('ffmpeg tidak tersedia: ' + e.message)) })
    p.on('close', (code) => {
      clearTimeout(timer)
      if (code !== 0) return done(new Error('ffmpeg gagal: ' + err.slice(-200)))
      try { done(null, fs.readFileSync(out)) } catch (e) { done(e) }
    })
  })
}
// Durasi media (detik) lewat ffmpeg -i
function duration(buffer, ext = 'mp4') {
  return new Promise((resolve) => {
    const inp = tmpFile(ext)
    fs.writeFileSync(inp, buffer)
    const p = spawn(ffmpegBin(), ['-i', inp])
    let err = ''
    p.stderr.on('data', (d) => { err += d })
    const fin = () => { fs.rm(inp, () => {}); const m = err.match(/Duration:\s*(\d+):(\d+):(\d+\.?\d*)/); resolve(m ? +m[1] * 3600 + +m[2] * 60 + parseFloat(m[3]) : 0) }
    p.on('error', fin)
    p.on('close', fin)
  })
}

// Tebak tipe file dari signature byte → { ext, mime }
function sniff(buf) {
  const b = Buffer.isBuffer(buf) ? buf : Buffer.from(buf || '')
  const h = b.subarray(0, 16)
  const hex = h.toString('hex')
  const asc = h.toString('latin1')
  if (hex.startsWith('ffd8ff')) return { ext: 'jpg', mime: 'image/jpeg' }
  if (hex.startsWith('89504e47')) return { ext: 'png', mime: 'image/png' }
  if (asc.startsWith('GIF8')) return { ext: 'gif', mime: 'image/gif' }
  if (asc.startsWith('RIFF') && b.subarray(8, 12).toString() === 'WEBP') return { ext: 'webp', mime: 'image/webp' }
  if (asc.startsWith('RIFF') && b.subarray(8, 12).toString() === 'WAVE') return { ext: 'wav', mime: 'audio/wav' }
  if (b.subarray(4, 8).toString() === 'ftyp') return { ext: 'mp4', mime: 'video/mp4' }
  if (hex.startsWith('1a45dfa3')) return { ext: 'webm', mime: 'video/webm' }
  if (asc.startsWith('OggS')) return { ext: 'ogg', mime: 'audio/ogg' }
  if (asc.startsWith('ID3') || hex.startsWith('fffb') || hex.startsWith('fff3')) return { ext: 'mp3', mime: 'audio/mpeg' }
  if (asc.startsWith('%PDF')) return { ext: 'pdf', mime: 'application/pdf' }
  if (asc.startsWith('PK')) return { ext: 'zip', mime: 'application/zip' }
  return { ext: 'bin', mime: 'application/octet-stream' }
}

module.exports = {
  UA, sleep, pickRandom, isUrl, extractUrls,
  userOf, numOf, jidOf, isBot,
  formatUptime, greeting, bytes,
  content, typeOf, getBody, contextInfo, getQuoted, getMentions, getTargets, getMedia, findMedia, remember, MEDIA,
  groupMeta, getGroupInfo, dropGroupCache,
  fetchBuffer, fetchJson, fetchText,
  TMP, tmpFile, ffmpegBin, ffmpeg, duration, sniff
}

