# GARUDA CUP — Dossier

**Game:** GARUDA CUP, sepak bola 5v5 original (canvas 2D, file statis offline).
**Tim:** Garuda Merah (pemain, merah) vs Komodo Biru (AI, biru). Kiper tiap tim
berpita emas.
**Bounty:** Make the best soccer game — $100, 50 tempat, juara 1 $20.
Tutup Selasa 8 Des 2026 23:00 WIB.

## Yang terlihat di game

Lapangan hijau bergaris (garis tengah, lingkaran tengah, kotak penalti, titik
penalti, busur, sudut), dua gawang berjaring, dua tim 5v5 termasuk kiper, bola,
papan skor dengan nama tim, dan jam pertandingan gaya sepak bola 0' → 90'.
Penonton di tribun sekeliling lapangan.

## Kontrol

WASD/panah gerak (pemain terdekat bola otomatis aktif), Spasi tahan = tendang
(lebih lama = lebih keras), klik mouse = tendang ke arah kursor, Shift = sprint,
P = jeda, M = suara, R = main lagi, Enter = kickoff.

## Fitur

- Laga 2 menit nyata = 90 menit jam sepak bola; jam berhenti saat selebrasi gol.
- Kickoff ulang tiap gol (tim yang kebobolan), selebrasi GOOOL!, layar full-time
  MENANG/SERI/KALAH + main lagi.
- Fisika bola: gesekan, pantul tepi (kecuali garis gawang = gol), giring, tendangan.
- AI lawan: kejar bola, giring, umpan, tembak dekat gawang; kiper jaga garis gawang
  dan menepis tembakan keras. Rekan setim AI menempati posisi formasi.
- Suara sintetis WebAudio: peluit kickoff/gol/full-time, bunyi tendangan, sorakan
  penonton, tepisan kiper. Tanpa file audio, tanpa request jaringan.
- Mode screenshot `?shot=start|play|goal|end&seed=N`, deterministik.

## File

- `main.ts` — program kit (menyalin `game/` + `screenshots/` dan menulis
  `dossier.json`), tidak diubah dari kit.
- `vendor/makefun-game.ts` — library kit, tidak diubah (sha256
  `dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129`).
- `game/` — `index.html` + `src/` (config, world, render, input, audio, shots,
  random, main). Tanpa library luar.
- `screenshots/` — 4 render asli: judul, tengah laga (1-1, 21'), selebrasi gol
  (1-0), full-time (MENANG 5-4).
- `tests/logic.test.mjs` — 14 tes, semua lolos.
