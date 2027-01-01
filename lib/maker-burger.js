/*
 * HAMBURGER VIDEO (sAve haeuin) - FREE / GRATIS
 * Jangan diperjualbelikan, jangan hapus credits.
 * Boleh dipakai, dimodifikasi, dan dibagikan gratis dengan credit tetap ada.
 * Support dll : t.me/heikaeunl
 * credit by haeuin// jangan hapus credit
 */
'use strict'
// Video meme "buy hamburger": foto 1 = di kasir, foto 2 = pembeli di resto
const path = require('path')
const { createCanvas, loadImage, GlobalFonts } = require('@napi-rs/canvas')

const { encode } = require('./vidframes')
const A = (f) => path.join(__dirname, '../assets/hamburger', f)
GlobalFonts.registerFromPath(path.join(__dirname, '../assets/fonts/Poppins-Bold.ttf'), 'BurgerFont')

// [durasi, adegan, teks, balon] total 9.1 detik, mengikuti video contoh
const SCENES = [
  [0.17, 'resto', ''],
  [0.3, 'resto', '', null],
  [0.23, 'resto', 'I'],
  [0.5, 'resto', 'I WANT'],
  [1.5, 'resto', 'A HAMBURGER', 'burger'],
  [0.7, 'resto', 'PLEASE SIR!'],
  [1.17, 'resto', 'A HAMBURGER!', 'burger'],
  [0.72, 'kasir', '.'],
  [0.72, 'kasir', '..'],
  [0.73, 'kasir', '...'],
  [1.1, 'resto', 'HAMBURGER', 'burger'],
  [1.26, 'resto', 'AND SODA :3', 'soda']
]

// Buang sisa background: alpha lemah dihapus (tepi tetap halus), serpihan lepas yang kecil dibuang
function clean(d, w, h) {
  const n = w * h
  for (let i = 0; i < n; i++) {
    const x = Math.max(0, Math.min(1, (d[i * 4 + 3] / 255 - 0.3) / 0.5))
    d[i * 4 + 3] = Math.round(x * x * (3 - 2 * x) * 255)
  }
  const label = new Int32Array(n), stack = new Int32Array(n), size = [0]
  for (let s = 0, id = 0; s < n; s++) {
    if (label[s] || !d[s * 4 + 3]) continue
    let top = 0, count = 0
    label[s] = ++id; stack[top++] = s
    while (top) {
      const i = stack[--top]; count++
      for (const j of [i % w ? i - 1 : -1, i % w < w - 1 ? i + 1 : -1, i - w, i + w]) {
        if (j >= 0 && j < n && !label[j] && d[j * 4 + 3]) { label[j] = id; stack[top++] = j }
      }
    }
    size[id] = count
  }
  const big = size.reduce((a, b) => Math.max(a, b), 0)
  for (let i = 0; i < n; i++) if (label[i] && size[label[i]] < big * 0.08) d[i * 4 + 3] = 0
  feather(d, w, h)
}

// Haluskan tepi: alpha diburamkan tipis lalu dirapatkan sedikit, supaya tidak bergerigi dan garis pinggiran hilang
function feather(d, w, h) {
  const r = Math.max(1, Math.round(Math.max(w, h) / 700))
  let a = new Float32Array(w * h)
  for (let i = 0; i < w * h; i++) a[i] = d[i * 4 + 3]
  const blur = (src, step, len, lines, lineStep) => {
    const res = new Float32Array(w * h)
    for (let l = 0; l < lines; l++) {
      const base = l * lineStep
      const at = (k) => src[base + Math.max(0, Math.min(len - 1, k)) * step]
      let sum = 0
      for (let k = -r; k <= r; k++) sum += at(k)
      for (let k = 0; k < len; k++) {
        res[base + k * step] = sum / (2 * r + 1)
        sum += at(k + r + 1) - at(k - r)
      }
    }
    return res
  }
  for (let pass = 0; pass < 2; pass++) a = blur(blur(a, 1, w, h, w), w, h, w, 1)
  for (let i = 0; i < w * h; i++) {
    const x = Math.max(0, Math.min(1, (a[i] / 255 - 0.2) / 0.7))
    d[i * 4 + 3] = Math.min(d[i * 4 + 3], Math.round(x * x * (3 - 2 * x) * 255))
  }
}

async function cutout(buf) {
  const png = await require('sharp')(buf).rotate().resize(1024, 1024, { fit: 'inside', withoutEnlargement: true }).png().toBuffer()
  const out = await require('./removebg').removeBg(png)
  const { data, info } = await require('sharp')(out).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  clean(data, info.width, info.height)
  const trimmed = await require('sharp')(data, { raw: info }).trim().png().toBuffer()
  return loadImage(trimmed)
}

// Koordinat memakai ukuran 576x576, lalu diperbesar ke 1080x1080. Tanpa efek warna.
function fit(ctx, img, maxW, maxH, x, bottom) {
  const s = Math.min(maxW / img.width, maxH / img.height)
  const box = { x: x - (img.width * s) / 2, y: bottom - img.height * s, w: img.width * s, h: img.height * s }
  ctx.drawImage(img, box.x, box.y, box.w, box.h)
  return box
}

// Cari kepala dari piksel yang terlihat saja (area transparan tidak dihitung)
function head(img) {
  const c = createCanvas(img.width, img.height), x = c.getContext('2d')
  x.drawImage(img, 0, 0)
  const d = x.getImageData(0, 0, img.width, img.height).data
  const rows = []
  let top = -1, bottom = 0
  for (let y = 0; y < img.height; y++) {
    let l = -1, r = -1
    for (let i = 0; i < img.width; i++) if (d[(y * img.width + i) * 4 + 3] > 60) { if (l < 0) l = i; r = i }
    if (l < 0) continue
    if (top < 0) top = y
    bottom = y
    rows[y] = [l, r]
  }
  const h = bottom - top
  const sample = rows.slice(top + Math.round(h * 0.08), top + Math.round(h * 0.25)).filter(Boolean)
  const mid = (a) => a.sort((m, n) => m - n)[a.length >> 1]
  return { top, cx: mid(sample.map(([l, r]) => (l + r) / 2)), w: mid(sample.map(([l, r]) => r - l)) }
}

// Balon pikiran: kumpulan lingkaran, garis luar digambar dulu lalu ditimpa putih
function cloud(ctx, k = 1) {
  const puffs = [[437, 165, 72], [368, 165, 38], [386, 128, 38], [430, 116, 42], [478, 126, 40], [508, 164, 40], [486, 201, 38], [438, 214, 40], [388, 202, 38], [372, 252, 13], [356, 277, 7]]
  ctx.lineWidth = 7
  ctx.strokeStyle = '#000'
  ctx.fillStyle = '#fff'
  for (const paint of ['stroke', 'fill']) {
    for (const [x, y, r] of puffs) {
      ctx.beginPath()
      // lingkaran ekor tetap, awan membesar dari arah ekor
      const ekor = r < 20, z = ekor ? 1 : k
      if (!ekor && !k) continue
      ctx.arc(356 + (x - 356) * z, 277 + (y - 277) * z, r * z, 0, Math.PI * 2)
      ctx[paint]()
    }
  }
}

// Gerak badan pembeli per frame [skalaX, skalaY, putar°, geserX, geserY], dilacak dari video contoh
const MOTION = require('./burger-motion.json')

// Diinterpolasi antar frame contoh, jadi tetap mulus di fps berapa pun
function gerak(ctx, ver, t) {
  const { fps, anchor: [ax, ay], data } = MOTION[ver]
  const f = Math.min(data.length - 1, t * fps), i = Math.floor(f), j = Math.min(data.length - 1, i + 1)
  const [sx, sy, rot, dx, dy] = data[i].map((v, k) => v + (data[j][k] - v) * (f - i))
  ctx.translate(ax + dx, ay + dy)
  ctx.rotate(rot * Math.PI / 180)
  ctx.scale(sx, sy)
  ctx.translate(-ax, -ay)
}

// Balon v1 muncul "pop": titik kecil dulu, membesar, sedikit lewat lalu pas
const POP = [[0, 0], [0.07, 0], [0.1, 0.65], [0.14, 0.95], [0.18, 1.06], [0.25, 1]]
function pop(dt) {
  const n = POP.findIndex(([x]) => x > dt)
  if (n < 0) return 1
  const [[a, va], [b, vb]] = [POP[Math.max(0, n - 1)], POP[n]]
  return va + (vb - va) * Math.max(0, (dt - a) / (b - a || 1))
}

const SCENES_V2 = [
  [0.24, 'resto', ''], [0.84, 'resto', 'I WANT', 'burger'], [1.4, 'resto', 'A HAMBURGER', 'burger'],
  [0.84, 'resto', 'PLEASE SIR!'], [1.12, 'resto', 'A HAMBURGER!'], [2.2, 'kasir', ''],
  [1.12, 'resto', 'A HAMBURGER', 'burger'], [1.34, 'resto', 'AND SODA :3', 'soda']
]

// audioStart v2: video contoh mulai 0,147 dtk di dalam audio
const INFO = { v1: { fps: 60, duration: 9.1, audioStart: 0 }, v2: { fps: 50, duration: 9.04, audioStart: 0.147 } }

async function render(photos, ver = 'v1') {
  const [kasir, pembeli] = await Promise.all(photos.map(module.exports.cutout))
  const load = (f) => loadImage(A(`${ver}/${f}`))
  const img = {}
  if (ver === 'v2') {
    for (const k of ['resto', 'kasir']) { img[k] = await load(`${k}.jpg`); img[`${k}-depan`] = await load(`${k}-depan.png`) }
    for (const k of ['burger', 'soda']) img[k] = await load(`bubble-${k}.png`)
    img.topi = await load('topi.png')
  } else {
    for (const k of ['resto', 'kasir', 'burger', 'soda']) img[k] = await load(`${k}.jpg`)
  }
  const kepala = ver === 'v2' && head(kasir)

  let at = 0
  const timeline = (ver === 'v2' ? SCENES_V2 : SCENES).map(([d, scene, teks, icon]) => ({ start: (at += d) - d, scene, teks, icon }))

  const draw = (ctx, t) => {
    let i = timeline.length - 1
    while (i > 0 && timeline[i].start > t) i--
    const s = timeline[i]
    ctx.imageSmoothingQuality = 'high'
    ctx.scale(1.875, 1.875)
    ctx.drawImage(img[s.scene], 0, 0, 576, 576)
    if (ver === 'v2') {
      if (s.scene === 'kasir') {
        const b = fit(ctx, kasir, 290, 370, 310, 500)
        ctx.drawImage(img['kasir-depan'], 0, 0, 576, 576)
        const k = b.w / kasir.width
        const w = kepala.w * k * 0.62, h = w * img.topi.height / img.topi.width
        ctx.drawImage(img.topi, b.x + kepala.cx * k - w / 2, b.y + kepala.top * k - h * 0.82, w, h)
      } else {
        const k = Math.min(320 / pembeli.width, 470 / pembeli.height)
        const w = pembeli.width * k, h = pembeli.height * k
        ctx.save()
        gerak(ctx, 'v2', t)
        ctx.drawImage(pembeli, 285 - w / 2, 540 - h, w, h)
        ctx.restore()
        ctx.drawImage(img['resto-depan'], 0, 0, 576, 576)
        // balon muncul pudar, sama seperti contoh
        const muncul = t < 4.44 ? (t - 0.52) / 0.48 : (t - 6.64) / 0.48
        const pudar = t > 2 && t < 2.48 ? (2.48 - t) / 0.48 : 1
        if (s.icon) {
          ctx.globalAlpha = Math.max(0, Math.min(1, muncul, pudar))
          // pemesanan kedua: burger sudah di kiri, "+ soda" menyusul pudar (tertutup putih dulu)
          const kedua = t >= 6.64
          // disusun dulu di kanvas terpisah supaya penutup putihnya tidak kelihatan kotak saat balon masih pudar
          let balon = img[kedua ? 'soda' : s.icon]
          const tutup = kedua ? 1 - Math.max(0, Math.min(1, (t - 7.3) / 0.46)) : 0
          if (tutup) {
            balon = createCanvas(576, 576)
            const x = balon.getContext('2d')
            x.drawImage(img.soda, 0, 0, 576, 576)
            x.globalAlpha = tutup
            x.fillStyle = '#fff'
            x.fillRect(461, 61, 72, 70)
          }
          ctx.drawImage(balon, 0, 0, 576, 576)
          ctx.globalAlpha = 1
        }
      }
    } else {
      if (s.scene === 'kasir') {
        fit(ctx, kasir, 320, 380, 288, 510)
        const k = img.kasir.width / 576
        for (const [x, y, w, h] of [[0, 456, 576, 120], [58, 382, 146, 96], [358, 382, 156, 96]]) ctx.drawImage(img.kasir, x * k, y * k, w * k, h * k, x, y, w, h)
      } else if (t >= 0.1) {
        ctx.save()
        gerak(ctx, 'v1', t)
        fit(ctx, pembeli, 370, 440, 228, 580)
        ctx.restore()
      }
      if (s.icon) {
        // pop hanya saat balon baru muncul atau isinya ganti
        const baru = !timeline[i - 1] || timeline[i - 1].icon !== s.icon
        const k = (baru ? pop(t - s.start) : 1) * (t > 8.85 ? Math.max(0, 1 - (t - 8.85) / 0.2) : 1)
        cloud(ctx, k)
        if (k) {
          ctx.save()
          ctx.translate(356, 277)
          ctx.scale(k, k)
          ctx.translate(-356, -277)
          ctx.globalCompositeOperation = 'multiply'
          fit(ctx, img[s.icon], 160, s.icon === 'soda' ? 135 : 140, 437, s.icon === 'soda' ? 232 : 237)
          ctx.restore()
        }
      }
      // penutup: layar meredup seperti contoh
      if (t > 8.85) {
        ctx.fillStyle = `rgba(0,0,0,${Math.min(0.45, (t - 8.85) * 3)})`
        ctx.fillRect(0, 0, 576, 576)
        return
      }
    }
    if (!s.teks || (ver === 'v2' && s.scene === 'kasir')) return
    const [x, y] = s.scene === 'resto' ? [288, ver === 'v2' ? 516 : 509] : [412, 237]
    ctx.textAlign = 'center'
    ctx.lineJoin = 'round'
    ctx.strokeStyle = '#000'
    ctx.fillStyle = '#fff'
    ctx.font = s.scene === 'kasir' ? '46px BurgerFont' : '37px BurgerFont'
    ctx.lineWidth = 6
    ctx.strokeText(s.teks, x, y)
    ctx.fillText(s.teks, x, y)
  }

  const { fps, duration, audioStart } = INFO[ver]
  return encode({ draw, duration, fps, audioStart, crf: 19, preset: 'fast', audio: A('audio/audio.mp3') })
}

module.exports = { cutout, render, INFO }
