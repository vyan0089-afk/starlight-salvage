# Self-review — Starlight Salvage (skala 1–5, jujur)

## Per kriteria juri (RULES.txt, berurutan)
1. **Lengkap di screenshot — 5.** Empat frame 1280x720, semuanya menunjukkan kapal di peta bintang + planet/situs bernama + angka fuel/hull/cargo/credits + log penemuan berisi entri. Cover (relic) terbaca saat diperkecil ke 768x480 (dicek visual).
2. **Fun & depth — 4.** Fuel cost terlihat SEBELUM travel (dengan peringatan LOW amber); 4 resource bermakna (fuel, cargo, credits, hull); 12 sistem + ~24 situs bernama; slingshot memberi hadiah rute memutar; 3 relik mengubah tujuan; win/lose terukur; ekonomi kini jauh lebih ketat (seed default berakhir credits 0, fuel 59, hull 69 — vs 216/72/86 di v1). Alasan bukan 5: bot greedy menang 98% dari 500 seed SETELAH 4 ronde pengetatan ekonomi — plafon desain ini untuk pemain optimal; ketegangan datang dari keputusan rute dan margin yang tipis, bukan dari tingkat kegagalan yang tinggi.
3. **Feel & polish — 5.** Partikel thrust, screen shake saat discovery/landing, pulsa scan beranimasi, banner penemuan + entri log + SFX synth berlapis (scan, travel, mine, discover, relic 4-nada, slingshot, trade, hit, flare, win/lose). Hit-stop 0,14 dtk saat discovery. Revisi: banner kini strip atas (tidak menutupi label), flare terlihat di peta (cincin warning + vignette live), api mesin beranimasi frame Kenney, label mining ber-backing.
4. **Look & originality — 4.** Background nebula foto asli (CC0/Unsplash), kapal sprite Kenney + varian damage, meteor/UFO/musuh sprite, planet berlapis 4 palet (glow, pita, bayangan limb, cincin), siluet kapal orisinal diganti sprite yang terbaca, font Rajdhani/Orbitron embedded, warna semantik konsisten, kontras WCAG AA semua ≥6,15. Alasan bukan 5: planet tetap digambar prosedural (canvas berlapis), bukan ilustrasi tangan — art masih kalah kaya dibanding entry dengan ilustrasi penuh.
5. **Struktur — 5.** Satu tugas per file, nama deskriptif: config, random, galaxy, ship, world, audio, render, input, shots, autopilot, main. Vanilla JS + canvas, tanpa library. Dossier outline menunjukkan deklarasi tiap file. Revisi menambah helper kecil yang bernama jelas (`tradeUseful` di autopilot, `flareInterval` di world, `spriteReady`/`hashId` di render) tanpa mengubah struktur.

## Revisi 4 Des malam (Kenney + balance)
- Sprite Kenney (kapal + damage, UFO, musuh, meteor, laser, bintang relik, api mesin, background kalah) + planet berlapis + banner strip + flare di peta + label mining ber-backing.
- Balance: greedy 99% → 98% (500 seed) setelah 4 ronde tuning; margin ekonomi jauh lebih tipis; bug loop trade bot ditemukan & diperbaiki (0 timeout).
- Playtest 14/14 ulang, determinisme 2x, dossier 772.778 byte, gate lolos.

## Per poin makefun-game-kit
- **Kejelasan (paham dalam 5 detik?) — 5.** Judul + how-to on screen; tutorial 4 langkah Nintendo lewat aksi (scan → travel → mine → trade), bukan dinding teks; objektif selalu terlihat.
- **Daya main ulang — 4.** Seeded RNG (seed tampil di HUD, `?seed=N` mengulang Reach yang sama), run pendek (~16 hari, ~40–60 dtk autopilot), high-score tersimpan. Alasan bukan 5: hanya satu peta per seed dan tidak ada mode kesulitan — variasi antar run hanya dari seed.
- **Polesan (visual, suara, umpan balik) — 5.** Lihat kriteria juri 3 di atas; konsol bersih; semua aksi memberi umpan balik dalam 1 frame.
- **Orisinalitas — 5.** Slingshot sebagai ekonomi fuel + ekspedisi pemetaan pasca-keheningan; tanpa senjata, tanpa musuh; nama/dunia/teks orisinal; lolos uji klise di concept.md.
- **Stabilitas — 5.** Playtest 14/14 cek CDP lolos (menang, kalah, restart, pause, mute, resize, spam tombol, pindah tab, konsol bersih, tanpa network eksternal). Dua bug nyata ditemukan dan diperbaiki selama build: soft-lock fuel (kini kalah yang jujur) dan label situs bertumpuk (kini radial).

Tidak ada skor di bawah 4.
