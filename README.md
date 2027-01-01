# Hamburger Video (sAve haeuin)

> **FREE / GRATIS.** Jangan diperjualbelikan, jangan hapus credits.
> Boleh dipakai, dimodifikasi, dan dibagikan gratis dengan credit tetap ada.
> Support dll : t.me/heikaeunl
> credit by haeuin// jangan hapus credit

Bot membuat video meme beli hamburger (MP4 1080×1080) dari 2 foto: ke-1 jadi kasir, ke-2 jadi pembeli.
Contoh hasil: `hasilnya.mp4` (di folder ini).

## Perintah
Prefix mengikuti sistem botmu (contoh pakai `/`).
- `/hamburger` (alias: `/hamburgervid`, `/buyhamburger`, `/buy hamburger`): versi 1
- `/hamburger2`: versi 2, kasir otomatis pakai topi

Caranya: pilih 2 foto sekaligus, kirim dengan caption perintah.

## Syarat
Node.js 20.19+, lalu:
```
npm install @whiskeysockets/baileys@npm:@itsliaaa/baileys @napi-rs/canvas@^0.1.65 sharp@^0.33.5 @imgly/background-removal-node@^1.4.5 @ffmpeg-installer/ffmpeg pino
```

## Pasang
- **Bot berstruktur Lain:** salin `lib`, `plugins`, `assets`. Jangan timpa `lib/func.js` punyamu kalau sudah ada. Restart.
- **Bot lain (CommonJS):** salin semua folder, lalu di event pesan:
```js
const hamburger = require('./contoh/handler')
sock.ev.on('messages.upsert', ({ messages, type }) => {
  if (type !== 'notify') return
  for (const msg of messages) hamburger(sock, msg, { prefix: PREFIX_BOTMU })
})
```

## Biar ga error
- `Cannot find module`: jalankan perintah `npm install` di atas dan jangan ubah struktur folder.
- "Butuh 2 foto": kirim 2 foto sekaligus (album), caption berisi perintah.
- Proses pertama lama atau mati sendiri: hapus latar butuh RAM besar, sediakan minimal 2 GB.
- Wajah tidak terpotong rapi: pakai foto terang dengan orang terlihat jelas.

---
**FREE. Jangan diperjualbelikan, jangan hapus credits. Support dll : t.me/heikaeunl**
