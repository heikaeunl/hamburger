/*
 * HAMBURGER VIDEO (sAve haeuin) - FREE / GRATIS
 * Jangan diperjualbelikan, jangan hapus credits.
 * Boleh dipakai, dimodifikasi, dan dibagikan gratis dengan credit tetap ada.
 * Support dll : t.me/heikaeunl
 * credit by haeuin// jangan hapus credit
 */
'use strict'
// Hapus background dijalankan di proses terpisah: library-nya membawa versi sharp sendiri yang
// bentrok dengan sharp bot (bot mati: "munmap_chunk(): invalid pointer"). RAM-nya juga langsung dilepas.
const fs = require('fs')
const os = require('os')
const path = require('path')
const { execFile } = require('child_process')
const { promisify } = require('util')

async function main(input, output) {
  const { removeBackground } = require('@imgly/background-removal-node')
  const out = await removeBackground(new Blob([fs.readFileSync(input)], { type: 'image/png' }))
  fs.writeFileSync(output, Buffer.from(await out.arrayBuffer()))
}

// png (Buffer) → png tanpa background (Buffer)
async function removeBg(png) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bg-'))
  try {
    const input = path.join(dir, 'in.png'), output = path.join(dir, 'out.png')
    fs.writeFileSync(input, png)
    await promisify(execFile)(process.execPath, [__filename, input, output], { timeout: 180000, maxBuffer: 8 * 1024 * 1024 })
    return fs.readFileSync(output)
  } catch (e) {
    console.error('[removebg]', String(e.stderr || e.message).slice(-400))
    throw new Error('Gagal menghapus background foto. Coba foto lain.')
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}

if (require.main === module) main(process.argv[2], process.argv[3]).catch((e) => { console.error(e.message); process.exit(1) })
module.exports = { removeBg }
