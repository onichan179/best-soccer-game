# TRANSCRIPT — GARUDA CUP (best-soccer-game-20261207-1600)

Ringkasan jujur sesi build entry bounty make.fun "Make the best soccer game"
($100, tutup 8 Des 2026 23:00 WIB). Dibangun 8 Des 2026 siang, sebelum deadline.

## Langkah

1. **Verifikasi bounty** — baca halaman bounty: $100, 50 tempat (juara 1 $20),
   escrow USDC $100 terkunci, tutup 8 Des 16:00 UTC (23:00 WIB). Tidak ada entry
   fee di brief maupun kit — gratis, lanjut.
2. **Kit** — salin dari kit yang sudah diunduh & terverifikasi: `main.ts`,
   `serve.ts`, `LICENSE`, `vendor/makefun-game.ts` tanpa ubah. Hash vendor
   terverifikasi: `dc671875…4376129` (56.282 byte). `starter/game` (template
   Block Dodger) dan `starter/screenshots` (placeholder) TIDAK disalin.
3. **Game** — tulis original dari nol, arsitektur sama seperti entry arcade
   sebelumnya (world murni logika + render + input + audio + shots):
   - `game/src/config.js` — lapangan 1280x720, formasi 5v5, konstanta fisika.
   - `game/src/world.js` — aturan: giring, tendangan charge, AI kejar/umpan/
     tembak, kiper menepis, gol kiri/kanan, selebrasi + kickoff ulang, jam
     120 detik nyata = 90 menit, full-time.
   - `game/src/render.js` — lapangan bergaris, gawang berjaring, tribun
     penonton, HUD skor + jam, banner GOOOL!, layar judul/jeda/full-time.
   - `game/src/input.js` — WASD/panah, Spasi charge, Shift sprint, klik mouse.
   - `game/src/audio.js` — WebAudio: peluit, tendangan, sorakan, tepisan.
   - `game/src/shots.js` — staging start/play/goal/end dengan autopilot.
   - `game/src/main.js`, `game/index.html`.
4. **Tes** — `tests/logic.test.mjs`, 14 tes node:test. Lima tes pertama gagal
   karena asumsi tes yang salah (bukan bug game): selebrasi memakan waktu jam,
   taker kickoff langsung menggiring bola, dan pemain kickoff tidak di spot
   formasi. Tes diperbaiki; hasil akhir 14/14 lolos.
5. **Screenshot** — `scripts/take-shots.mjs` (adaptasi arcade, Playwright,
   port 8902). Jalan pertama: 1 console error (favicon 404) dan staging gol
   digagalkan penyelamatan kiper → tambah favicon `data:,`, staging gol diubah
   (tembakan ke sudut atas, kiper out of position). Jalan kedua OK. Lalu tiga
   perbaikan dari inspeksi visual: font nama tim away di HUD (34px → 17px),
   penyelamatan kiper dipersempit (71 → 32 per laga autopilot penuh), dan frame
   play dipilih yang bersih (bola tengah, tanpa kerumunan). Frame end diganti
   seed 4 supaya hasil akhirnya MENANG 5-4.
6. **Dossier** — `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`
   dijalankan 2x; kedua run sukses dan byte-identik (`diff -r` kosong).
   `dossier.json` tertulis (508.756 byte, sebagian besar base64 screenshot).
7. **Cek eksternal** — grep `http/https` di `game/`: tidak ada, kecuali
   favicon `data:,` dan `src` relatif lokal. 0 request eksternal saat screenshot.

## Hasil akhir

- Tes: **14/14 lolos** (`node --test tests/logic.test.mjs`).
- Screenshot: 4 file, semua < 256 KiB, 0 console error, 0 failed request,
  0 request eksternal: 1-start.jpg 87.859 byte, 2-play.jpg 83.908 byte
  (1-1, 21'), 3-goal.jpg 94.920 byte (GOOOL!, 1-0), 4-end.jpg 73.473 byte
  (MENANG 5-4, FT).
- main.ts 2x: sukses, byte-identik (deterministik).
- README (3 badge), DOSSIER.md, TRANSCRIPT.md ditulis.
- Belum submit ke make.fun — itu urusan parent (butuh repo GitHub
  best-soccer-game + persetujuan boss setelah lihat screenshot).
