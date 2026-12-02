# 🌻 Kebun Ceria — Game Berkebun

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/ardanfthllh/best-gardening-game/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/ardanfthllh/best-gardening-game/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

Game berkebun 2D orisinal yang jalan offline di browser desktop, dibuat untuk
bounty **Make the best gardening game** ($100) di [make.fun](https://make.fun/c/best-gardening-game-20261201-2200).

## Cara main

Berkebun selama **28 hari, empat musim** (Semi, Panas, Gugur, Dingin) dan raih
**800 koin** sebelum musim berakhir.

1. **Cangkul** bedengan dengan ⛏️
2. **Pilih benih** (Wortel, Tomat, Stroberi, Labu, Jagung) lalu klik bedengan
3. **Siram** dengan gembor 🚿 setiap hari — tanaman hanya tumbuh di tanah basah
4. **Panen** 🧺 saat tanaman berbuah, lalu **jual** 💰
5. **Semprot hama** 🧴 secepatnya — hama menghentikan pertumbuhan

Setiap tanaman punya musim favorit: Stroberi di Semi, Tomat & Jagung di Panas,
Labu di Gugur — tanaman musim favorit tumbuh 1,5× lebih cepat dan dijual 25%
lebih mahal. Hujan menyiram gratis, bunga liar yang tumbuh sendiri bisa
dipanen dan dijual.

## Kontrol

- **Mouse**: klik perkakas / benih / bedengan / tombol
- **1–5**: pilih benih · **C** gembor · **S** cangkul · **H** panen · **X** semprot
- **Spasi**: akhiri hari (atau mulai) · **J**: jual panen · **P**: jeda · **M**: suara

## Main lokal

```sh
node serve.ts
# buka http://localhost:8080
```

## Hand-in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Lisensi

MIT — lihat [LICENSE](LICENSE).
