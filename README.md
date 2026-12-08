# GARUDA CUP — Make the best soccer game

![Bounty](https://make.fun/badge/best-soccer-game-20261207-1600.svg)
![Rank](https://make.fun/badge/best-soccer-game-20261207-1600/onichan179/best-soccer-game/rank.svg)
![Reward](https://make.fun/badge/best-soccer-game-20261207-1600/onichan179/best-soccer-game/reward.svg)

Game sepak bola 5 lawan 5 original yang jalan offline di desktop browser dari file
statis: **Garuda Merah** (kamu) melawan **Komodo Biru** (AI). Laga 2 menit waktu nyata,
jam tampil gaya sepak bola 0' sampai 90', gol terbanyak menang.

## Cara main

Buka `game/index.html` di desktop browser (atau `node serve.ts` lalu buka
http://localhost:8080). Tidak butuh internet, tidak ada library luar, suara dibuat
dengan WebAudio.

- **WASD / Panah** — gerak. Pemain Garuda terdekat bola otomatis aktif (cincin emas).
- **Spasi (tahan lalu lepas)** — tendang ke arah gerak; tahan lebih lama = lebih keras.
- **Klik mouse** — tendang ke arah kursor.
- **Shift** — sprint.
- **P / Esc** — jeda. **M** — suara hidup/mati. **R** — main lagi.
- **Enter** — kickoff dari layar judul / main lagi dari layar full-time.

## Aturan

- Kickoff di tengah tiap awal laga dan tiap gol; tim yang kebobolan kickoff lagi.
- Gol → selebrasi singkat (banner GOOOL!), skor update, kickoff ulang.
- Kiper AI menjaga gawang dan menepis tembakan keras yang mengarah ke gawang.
- Jam berhenti saat selebrasi; di 90' laga berakhir (layar FULL-TIME: MENANG / SERI /
  KALAH) dan bisa main lagi dengan R.
- Pemain AI: mengejar bola, menggiring, mengumpan, dan menembak saat dekat gawang.

## Screenshot

`?shot=start|play|goal|end` (tambah `&seed=N` untuk determinisme) menampilkan keempat
momen: layar judul, tengah laga, selebrasi gol, dan full-time.

## Tes

`node --test tests/logic.test.mjs` — 14 tes logika (fisika bola, gol kiri/kanan,
pantulan, jam sampai full-time, kickoff, tendangan, mode judul) — semua lolos.

`node scripts/take-shots.mjs` — 4 screenshot asli dari kode game, 0 console error,
0 failed request, 0 request eksternal, masing-masing < 256 KiB.
