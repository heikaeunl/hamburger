/*
 * HAMBURGER VIDEO (sAve haeuin) - FREE / GRATIS
 * Jangan diperjualbelikan, jangan hapus credits.
 * Boleh dipakai, dimodifikasi, dan dibagikan gratis dengan credit tetap ada.
 * Support dll : t.me/heikaeunl
 * credit by haeuin// jangan hapus credit
 */
'use strict'
// Render video frame demi frame (canvas → ffmpeg) + fungsi gerak halus
const fs = require('fs')
const os = require('os')
const path = require('path')
const { spawn } = require('child_process')
const { once } = require('events')
const { createCanvas } = require('@napi-rs/canvas')

const clip = (x) => Math.max(0, Math.min(1, x))
const p = (t, a, d) => clip((t - a) / d)
const out = (x) => 1 - (1 - x) ** 3
const io = (x) => x * x * (3 - 2 * x)
const back = (x) => 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2
const mix = (a, b, x) => a + (b - a) * x

async function encode({ draw, duration, audio, size = 1080, width = size, height = size, fps = 30, crf = 21, preset = 'veryfast', audioStart = 0 }) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vid-'))
  let ff
  try {
    let bin = 'ffmpeg'
    try { bin = require('@ffmpeg-installer/ffmpeg').path } catch {}
    const file = path.join(dir, 'out.mp4')
    ff = spawn(bin, ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${width}x${height}`, '-r', String(fps), '-i', '-', '-ss', String(audioStart), '-i', audio,
      '-map', '0:v', '-map', '1:a', '-t', String(duration), '-c:v', 'libx264', '-preset', preset, '-crf', String(crf), '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-movflags', '+faststart', file], { stdio: ['pipe', 'ignore', 'pipe'] })
    let err = ''
    ff.stderr.on('data', (d) => { err = (err + d).slice(-600) })
    ff.stdin.on('error', () => {})
    const done = new Promise((res, rej) => { ff.on('error', rej); ff.on('close', (c) => (c === 0 ? res() : rej(new Error('ffmpeg: ' + err)))) })
    done.catch(() => {})
    const canvas = createCanvas(width, height)
    const ctx = canvas.getContext('2d')
    for (let i = 0; i < Math.round(duration * fps); i++) {
      ctx.save()
      await draw(ctx, i / fps)
      ctx.restore()
      if (!ff.stdin.write(Buffer.from(canvas.data()))) await Promise.race([once(ff.stdin, 'drain'), done])
      else await new Promise(setImmediate) // beri jeda supaya memori canvas dibersihkan
    }
    ff.stdin.end()
    await done
    return fs.readFileSync(file)
  } finally {
    try { ff?.kill() } catch {}
    fs.rmSync(dir, { recursive: true, force: true })
  }
}

module.exports = { encode, clip, p, out, io, back, mix }
