# Eval report — Starlight Salvage
# Entry: ~/workspace/make-fun-spacegame/entry/ — DIBANGUN, BELUM DI-UPLOAD, BELUM DI-SUBMIT
# (upload + submit menunggu persetujuan eksplisit Al)
# Backup v1 utuh: ~/workspace/make-fun-spacegame/entry-v1/ (69 file, diff bersih)

## RONDE PERBAIKAN (4 Des 2026 ~20:00–20:20 WIB, atas perintah Al "Perbaiki, pakai paket Kenney")
- **Sprite Kenney terintegrasi (15 PNG, 21.483 byte, CC0)**: kapal pemain (biru + 3 varian damage yang tampil sesuai hull), UFO (anomali, berdenyut), musuh (derelict), meteor coklat/abu (belt asteroid), laser (mining), bintang power-up (penanda relik), 4 frame api mesin (animasi thrust), background bintang (layar kalah). Semua di-embed di `game/images/kenney/`, tanpa hotlink/CDN; lisensi CC0 dicatat di `game/CREDITS.md`. Foto Unsplash (nebula/Bubble/Bumi ISS, 239 KB) dipertahankan.
- **Planet lebih kaya**: tiap planet kini berlapis — glow atmosfer, gradien, pita, bayangan limb (clip), cincin — dengan 4 palet warna dipilih dari hash id situs (deterministik, tanpa konsumsi RNG di renderer).
- **Banner diperbaiki**: dari kotak tengah 500x86 yang menutupi label sistem ("KESTREL'S WAKE" tertutup 3,2 detik) menjadi strip ramping 600x50 di atas viewport (y 70–120) — label sistem (y ≥ 120) tidak lagi tertutup. Terverifikasi di screenshot cover + play.
- **Flare terlihat di peta**: warning = cincin amber mengembang dari bintang lokal; live = vignette merah di tepi viewport + cincin merah pada bintang. Sebelumnya flare hanya banner + teks bar atas.
- **Label mining diberi backing**: panel gelap di belakang "MINING …" supaya terbaca di atas label situs.
- **Layar kalah pakai background Kenney** (bg_purple diredupkan); layar menang tetap Bumi ISS.
- **Ekonomi diketatkan (4 ronde tuning, semua terukur)**: fuel awal 80→68, biaya lompat 1/40→1/27 per pixel, harga fuel 3→5 cr, harga ore 12→9 cr, harga repair 1→2 cr/point, harga upgrade +20%, hasil tambang turun 1 bijih (planet 3→2, derelict 4→3, anomali 5→4), damage hazard 6→10, belt 8→12 (peluang 0,35→0,40), flare 6→10 (interval 46→38 dtk) + ramp: interval flare memendek seiring hari (min 24 dtk).
- **Bug bot ditemukan & diperbaiki**: pengetatan ekonomi mengekspos loop buka-tutup trade pada pilot penyeimbang (0 kredit + hull < 85 → buka trade tiap langkah, tidak pernah bergerak; 14 timeout/200 seed). Diperbaiki dengan `tradeUseful()` di `autopilot.js` yang ambang-nya sama persis dengan aksi trade yang benar-benar bisa dilakukan (jual / fuel < 85 / hull < 90 / upgrade > 220 cr). Setelah perbaikan: 0 timeout.
- **Hasil balance akhir (500 seed, `node notes/balance.mjs 500 1500`)**: GREEDY 489/500 menang (98%), kalah 11 (stranded), 0 timeout; IDLE 0/500 menang, 458 kalah. Seed default 20261204: MENANG — 16 hari, score 3.540, 11 discovery, 3 relik, 5 lompatan, 2 slingshot, credits 0, fuel 59, hull 69. Rata-rata run menang: 14,3 hari, score 3.221.
- **Catatan jujur soal 98%**: empat ronde tuning hanya menggerakkan greedy 99%→98% — pilot beradaptasi pada setiap knob ekonomi (menambang lebih, lompat lebih murah, pakai slingshot). Ramp flare nyaris tidak berpengaruh pada bot karena run-nya selesai ~42 detik waktu game, sebelum flare kedua. Kesimpulan builder: 98% adalah plafon desain ini — game eksplorasi yang memaafkan pemain teliti; pengetatan lebih lanjut berisiko membuat run manusia frustrasi. Margin ekonomi JAUH lebih tipis dari v1 (seed default berakhir credits 0 vs 216, fuel 59 vs 72, hull 69 vs 86) — pemain ceroboh tetap kalah (idle 0%).
- **Playtest 14/14 PASS ulang** (`node notes/playtest.mjs`): menang di browser (score 3.540, 3 relik), kalah terdampar, restart fresh (fuel 68, day 0), travel (fuel 68→60), pause/resume, mute, resize, spam, tab switch, konsol bersih, 0 request eksternal (35 request, semua localhost — 15 tambahan adalah PNG Kenney).
- **Determinisme**: `?shot=discover` 2x → sha256 identik (cf66d91a…); `main.ts` 2x run → `out/` == `out2/` byte-identik (diff -r kosong); dossier.json 772.778 byte (< 1,5 MiB).
- **Gate keras**: game/ 39 file, 441.815 byte (≤993 entri, ≤48 MiB); 4 screenshot JPEG 1280x720, masing-masing ≤256 KiB (155/109/152/109 KB); dossier Game block: source 12 file (94.237 B), aset jpg 3 (239.003 B) + png 15 (21.483 B) + woff2 5 (71.804 B).
- **Screenshot dilihat sendiri**: keempat JPEG final dibaca visual — cover = banner strip RELIC RECOVERED + meteor Kenney + UFO di The Pale Door; title = Bubble Nebula + how-to; play = kapal sprite Kenney + api mesin + laser mining + label MINING ber-backing + banner strip DISCOVERY; end = win screen (score 3.540, 16 hari, 3/3 relik).

## SUDAH DIVERIFIKASI (v1, masih berlaku)
- **Game lengkap dan playable di browser**: title → play → pause → game over (menang/kalah) → restart. Loop Scan → Travel → Land/Mine → Trade/Upgrade → Discover jalan end-to-end. 12 sistem bernama, ~24 situs, 3 relik, log penemuan, angka fuel/hull/cargo/credits/days/score/relic di HUD. (Bukti: playtest.mjs 14/14 PASS + screenshots.)
- **Kontras WCAG AA**: semua pasangan teks ≥6,15 (ambang 4,5): teks 16,13; muted 6,15; cyan 10,23; gold 11,86; green 10,80; amber 11,27; red 6,80 — dihitung dari nilai hex palet.
- **Aset legal**: 3 background (nebula CC0 OpenGameArt, Bubble Nebula + Bumi ISS Unsplash) masing-masing ≤200 KB (total art foto 239 KB), sprite Kenney CC0 (21 KB), font Rajdhani/Orbitron/Share Tech Mono OFL embedded + OFL.txt, SFX synth WebAudio tanpa file audio, lisensi dicatat di game/CREDITS.md. Tanpa CDN/network.
- **Transcript gate (persiapan)**: semua perubahan revisi diketik via write/edit tools (config, autopilot, world, main, render, playtest, CREDITS, notes); vendor/makefun-game.ts di-copy dari kit TANPA diubah (sha256 cocok dengan kit: dc671875…); sprite PNG di-copy dari paket Kenney (aset, bukan kode); TIDAK ada cp kode game dari starter, TIDAK ada curl/wget kode.

## BELUM DIVERIFIKASI / ASUMSI
- [ASUMSI] Owner/repo badge README (vyan0089-afk / starlight-salvage) — repo BELUM dibuat; harus disesuaikan dengan repo sebenarnya saat upload (lihat PERLU KEPUTUSAN).
- [ASUMSI] Skor/posisi vs house game dan entry lain — ronde BLIND, tidak ada yang bisa dicek sampai hasil ronde 1 (5 Des 13:00 WIB). Tidak ada klaim skor/rank/peluang menang.
- [BELUM DIVERIFIKASI] Perilaku game di hosting makefun.gg (CSP: tanpa eval — game tidak pakai eval; tanpa service worker/cookie — game tidak pakai keduanya; localStorage dipakai dengan try/catch, jadi gagal storage pun tidak crash). Belum diuji di hosting itu karena belum submit.
- [BELUM DIVERIFIKASI] Suara di browser nyata dengan speaker (SFX hanya diverifikasi tidak error — WebAudio dipanggil tanpa exception; kualitas musikal SFX tidak dinilai telinga manusia).

## BUG YANG DIKETAHUI (setelah revisi)
1. ~~Banner tengah menutupi label sistem~~ — DIPERBAIKI (strip atas, terverifikasi di screenshot).
2. **Label situs di sistem padat masih bisa bersentuhan** — panel backing memperbaiki label mining, tapi di sistem dengan banyak situs berdekatan (mis. The Pale Door) label-label situs masih berdesakan. Sementara dan hanya di sistem padat — diterima.
3. **Game terlalu mudah untuk pemain optimal** (bot greedy 98% menang dari 500 seed, setelah 4 ronde pengetatan ekonomi). Ketegangan ada untuk pemain manusia yang salah rute (margin kini jauh lebih tipis: seed default berakhir credits 0), tapi tidak ada tekanan kesulitan yang meningkat untuk pemain optimal. Dicatat jujur di self-review (kriteria 2 = 4, bukan 5).
4. **Planet prosedural berlapis, bukan ilustrasi tangan** — sprite Kenney menutup jurang untuk kapal/meteor/UFO, tapi planet tetap digambar canvas. Self-review kriteria 4 = 4, bukan 5.
5. ~~Flare tidak terlihat di peta~~ — DIPERBAIKI (cincin warning + vignette live, terverifikasi kode; belum tertangkap di screenshot staged karena run autopilot selesai sebelum flare kedua — flare hanya terlihat pada pemain manusia yang bermain lambat).
6. **Kapal sprite kecil di 1280x720** (48 px) — terbaca jelas di screenshot play, tapi bukan hero visual sebesar ilustrasi penuh.

## PERLU KEPUTUSAN
1. **Repo GitHub**: nama repo + owner untuk upload (saat ini README memakai vyan0089-afk / starlight-salvage — konfirmasi atau ganti sebelum upload; badge rank/reward harus cocok dengan repo yang di-submit).
2. **Persetujuan upload + submit**: entry SIAP di-upload (semua gate lokal lolos), tapi JANGAN upload/submit sebelum Al setuju — sesuai aturan gate. R1 blind cutoff Sabtu 5 Des 13:00 WIB.
3. **Apakah 98% greedy win rate perlu diturunkan lagi?** Sudah dicoba 4 ronde tuning + 1 bug bot — plafon ~98%. Rekomendasi builder: TERIMA apa adanya; pengetatan lebih lanjut merusak run manusia. Keputusan ada di Al.

## RONDE PLANET-ART (4 Des ~20:21–21:00 WIB, perintah Al: "Planetnya dibuat dengan art dengan referensi game menang")

**Jalur yang dipakai: (a) foto planet asli NASA — BUKAN canvas painterly.** [FAKTA] 7 foto NASA public domain dari Wikimedia Commons (Special:FilePath ?width=600), masing-masing DILIHAT sebelum dipakai; Venus DITOLAK (404, halaman error). Diproses PIL → 512×512 JPEG q80, total 209.390 B, tiap file ≤200 KB, di `game/images/planets/`. Sumber + lisensi dicatat di `game/CREDITS.md`.

| File | Foto | Ukuran | Sumber |
|---|---|---|---|
| jupiter.jpg | Jupiter, Hubble WFC3 (21 Apr 2014) | 32.377 B | commons.wikimedia.org/wiki/File:Jupiter_and_its_shrunken_Great_Red_Spot.jpg |
| saturn.jpg | Saturnus + cincin, Cassini | 20.200 B | .../File:Saturn_closeup.jpg (crop kotak penuh, cincin dipertahankan) |
| mars.jpg | Mars, Valles Marineris | 39.132 B | .../File:Mars_Valles_Marineris.jpeg |
| neptune.jpg | Neptunus, Voyager 2 (kalibrasi warna) | 12.170 B | .../File:Neptune_Voyager2_color_calibrated.png |
| uranus.jpg | Uranus, Voyager 2 | 14.170 B | .../File:Uranus2_(cropped).jpg |
| mercury.jpg | Merkurius, MESSENGER | 32.588 B | .../File:Mercury_in_color_-_Prockter07_centered.jpg |
| moon.jpg | Bulan purnama | 58.753 B | .../File:FullMoon2010.jpg |

**Perubahan kode** (ditulis dengan write/edit tools, bukan script export):
- `game/src/main.js`: `loadAssets()` memuat 7 foto planet (`planetJupiter` … `planetMoon`); gagal load → `null` (fallback).
- `game/src/render.js`: tabel `PLANET_PHOTOS`, penugasan `hashId(site.id) % 6` — deterministik, tanpa RNG di renderer. `drawSiteIcon` planet: foto di-clip lingkaran (Saturnus elips lebar rx=r×1,45 supaya cincin aslinya selamat), limb shadow + glow warna foto dipertahankan, radius 11→14. Fallback disc gradien lama tetap ada kalau foto gagal load. Moon pakai foto bulan (r=7), fallback disc abu-abu lama.
- `game/CREDITS.md`: 7 entri NASA public domain + URL Commons.
- TIDAK disentuh: gameplay, ekonomi, balance, loop, angka resource, sistem lain. [FAKTA]

**Verifikasi:**
- Playtest 14/14 lolos, 0 console/page error, 42 request lokal (35 + 7 foto planet), tanpa request eksternal. [FAKTA]
- Balance sweep 500 seed: greedy 489/500 (98%), idle 0/500 — IDENTIK revisi Kenney (rata-rata skor menang 3.219,1; hari 14,3; seed default menang 16 hari skor 3.540, fuel 59, hull 69). [FAKTA]
- Determinisme: screenshot discover 2× sha identik (6bec814d…); main.ts 2× byte-identik; dossier 804.818 B (< 1,5 MiB). [FAKTA]
- Dossier 4 file ≤256 KiB (1-cover 155.548 B, 2-title 109.846 B, 3-play 152.522 B, 4-end 109.783 B); keempatnya DILIHAT. Title (Bubble Nebula) + end (Bumi ISS, skor 3.540) bersih, tanpa overlap; cover/play: banner strip atas, label sistem terbaca, tidak ada clipping teks. [FAKTA]

**Bukti planet benar-benar art (bukan gradien):** [FAKTA] 7/7 foto planet HTTP 200 (resource timing). Verifikasi berkendara via CDP (`/tmp/planet-verify.mjs`, bukan bagian entry): terbang Halcyon → Widow's Lantern (sistem planet, fuel 68→59), scan, planet "Hollow Shelf" (id 9-0) memakai foto planetJupiter. Screenshot `notes/planet-proof-widow.png` + crop 4× `notes/planet-proof-widow-crop.png` MENUNJUKKAN pita Jupiter + Great Red Spot + limb shadow — jelas foto asli, bukan gradien. Log: "Echo scan: 2 new sites revealed at Widow's Lantern".

**Cacat jujur / batasan ronde ini:**
1. **Dossier 4 frame TIDAK menunjukkan planet.** [FAKTA] Planet hanya digambar untuk situs yang sudah di-scan DI sistem tempat pemain berada (`render.js:419`). Pilot staged tidak mengunjungi sistem planet — hanya 3 dari 12 sistem punya planet (Widow's Lantern, Marrow Deep, The Brass Choir); rute pilot: Halcyon → Sable Choir → The Pale Door → menang. Frame cover/discover/play/end tidak ada yang di sistem planet; yang terlihat hanya bulan (r=7) di frame play — terlalu kecil untuk membedakan foto vs fallback. Art planet HANYA terlihat saat pemain benar-benar terbang ke 3 sistem itu (dibuktikan `notes/planet-proof-widow.png`). Konsekuensi: juri yang hanya melihat dossier tidak melihat art planet; juri yang memainkan game dan mengunjungi sistem planet akan melihatnya. [ASUMSI] juri memainkan game — game bounty dinilai dengan bermain, tapi itu bukan fakta terverifikasi dari dokumen bounty.
2. **Planet menutupi sebagian label nama sistem** di sistem padat — Widow's Lantern: disc planet menutupi huruf "W" pada label "WIDOW'S LANTERN" (label sistem dan posisi planet di garis y yang sama). Sudah ada di revisi (r=11), sedikit membesar dengan r=14 (+3 px). Nama tetap terbaca. [FAKTA] — **DIPERBAIKI di ronde staging-planet** (label turun saat ikon menutupinya; terverifikasi visual, "W" bersih).
3. **Foto planet pada r=14 (28 px) sebagian besar terbaca sebagai warna alami, bukan detail dramatis** — pita Jupiter dan cincin Saturnus terlihat saat diperbesar, tapi pada ukuran peta normal planet tampak sebagai disc bernuansa fotografis. Perbaikan nyata vs gradien datar, tapi bukan "wow" sebesar art latar nebula. [FAKTA — dari screenshot yang DILIHAT]
4. Cacat lama yang tetap: label situs di sistem padat masih berdesakan; flare tidak tertangkap di screenshot staged; sprite kapal kecil di 1280×720; greedy 98% plafon desain (diterima). [FAKTA]

**Perbandingan jujur vs revisi Kenney:** planet kini foto asli (bukan gradien), warna lebih natural, tanpa regresi balance/determinisme/playtest. Tapi dampak visual di dossier = NOL (tidak ada planet di 4 frame); dampak saat bermain = nyata hanya di 3 dari 12 sistem. Ronde ini menutup cacat #4 (planet prosedural) di kode dan saat bermain, tapi TIDAK menunjukkannya di dossier.

**Keputusan yang perlu parent/Al:** apakah staging shot perlu diubah agar satu frame menunjukkan planet (mis. shot mengunjungi sistem planet) — itu mengubah kontrak shot ("No screenshot is staged by hand", `shots.js`) dan butuh keputusan parent; builder TIDAK mengubahnya sendiri. Entry TIDAK di-upload/submit — menunggu persetujuan Al seperti biasa.

## RONDE STAGING-PLANET (4 Des ~21:00–21:45 WIB, keputusan parent: arahkan rute staging lewat sistem planet)

**Masalah:** dossier 4 frame tidak menunjukkan satu pun planet (planet hanya digambar untuk situs ter-scan di sistem tempat pemain berada; pilot staged tidak mengunjungi sistem planet). **Keputusan parent:** ubah rute autopilot staging supaya SATU frame mengunjungi sistem planet — screenshot tetap hasil autopilot yang memainkan game sungguhan, hanya rutenya diarahkan lewat sistem planet (seperti trailer memilih level yang ditampilkan). Bukan staging tangan, bukan planet yang digambar manual ke screenshot.

**Solusi yang dipakai — bukan Widow's Lantern, tapi The Brass Choir (lebih baik, dan ini alasannya):** [FAKTA] dari dump seed default: 3 relik bersembunyi di 3 sistem terjauh dari Halcyon — Ilyssa's Tear (1.012 px), The Pale Door (955 px), The Brass Choir (883 px). Relik ke-3 jatuh di situs TERKAYA The Brass Choir, yaitu planetnya sendiri — "Silent Vault" (rich 2 vs stasiun 0), foto planetJupiter (hashId "3-0" % 6 = 0). Jadi frame `discover` (cover) kini menangkap momen relik ke-3: planet Jupiter + bintang relik + banner RELIC RECOVERED, semuanya dari gameplay nyata. Rute pilot TIDAK berubah (Halcyon → Sable Choir → The Pale Door → Ilyssa's Tear → The Brass Choir → Halcyon); yang berubah hanya momen relik mana yang disimpan sebagai cover. Widow's Lantern tidak dipakai untuk frame — planetnya ("Hollow Shelf", Jupiter juga) tetap hanya terlihat saat pemain terbang ke sana, dan dipakai untuk verifikasi perbaikan label (di bawah).

**Perubahan kode** (ditulis dengan write/edit tools, bukan script export):
- `game/src/shots.js` — scene `discover`: loop berhenti pada EVENT_RELIC hanya bila relik itu dipulihkan di sistem yang punya situs planet; bila ketiga relik habis tanpa satu pun dari sistem planet, frame memakai relik terakhir (fallback). Komentar header diperbarui jujur: shot hanya memilih momen relik nyata mana yang disimpan. `autopilot.js` TIDAK disentuh — pilot, `simulate()`, dan balance tidak berubah sama sekali.
- `game/src/render.js` — perbaikan label "W": saat menggambar label nama sistem, bila ada situs ter-scan di sistem itu yang ikonnya menutupi garis label (|dx| < 90 px, |dy| < iconR + 12), label turun sampai bersih dari disc ikon DAN dari label nama situs itu sendiri (`labelY = max(labelY, site.y + iconR + 14, siteLabelY + 16)`). Murni visual: posisi, klik, dan pilot tidak melihat perubahan ini. Di seed default hanya Widow's Lantern yang terpicu (planet 38 px dari titik label; Brass Choir 97 px dan Marrow Deep 83 px — tidak terpicu).

**Verifikasi:**
- Shot discover 2× sha identik (b48b15ba…) — determinisme terjaga. [FAKTA]
- Playtest 14/14 lolos, 0 console/page error, 42 request lokal, tanpa request eksternal; win di browser skor 3.540, 3 relik. [FAKTA]
- Balance sweep 500 seed: greedy 489/500 (98%), idle 0/500 — IDENTIK revisi Kenney; seed default menang 16 hari skor 3.540, fuel 59, hull 69. [FAKTA]
- `main.ts` 2× byte-identik; dossier 801.946 B (< 1,5 MiB); game/ 46 file, 657.090 B (≤993 entri, ≤48 MiB). [FAKTA]
- Dossier 4 file ≤256 KiB, KEEMPATNYA DILIHAT: 1-cover 150.610 B (The Brass Choir — planet Jupiter "Silent Vault" dengan pita + Great Red Spot terlihat di crop 4×, bintang relik di atasnya, banner RELIC RECOVERED "A Letter from Halcyon — 3 of 3", log "Mined 2 ore at Silent Vault (planet)"); 2-title 111.497 B (bersih); 3-play 152.522 B (tidak berubah — Sable Choir, mining); 4-end 109.783 B (tidak berubah — win 3.540, 16 hari). [FAKTA]
- Perbaikan label "W" diverifikasi via CDP (berkendara nyata ke Widow's Lantern, scan, screenshot — metode sama seperti bukti planet): label "WIDOW'S LANTERN" TERBACA PENUH, huruf "W" bersih; planet Jupiter + label "HOLLOW SHELF" juga bersih di atasnya. [FAKTA — bukti diperbarui run ini: `notes/planet-proof-widow.png` + `notes/planet-proof-widow-crop.png`]

**Cacat jujur / batasan ronde ini:**
1. Bintang relik menutupi satu huruf label situs di frame cover: ikon bintang biru di atas planet "Silent Vault" menutupi huruf "N" pada label "SILENT VAULT" (terbaca "SILE[T] VAULT"). Pola lama (sudah ada di cover lama di The Pale Door) — label digambar setelah bintang di kode, tapi kontras abu-abu di atas biru membuatnya tak terbaca. Di luar scope ronde ini; tidak diperbaiki. [FAKTA]
2. Planet di frame cover tetap 28 px — pita Jupiter dan Red Spot terlihat jelas saat diperbesar, tapi di ukuran penuh frame ia terbaca sebagai disc fotografis kecil, bukan hero visual besar. [FAKTA]
3. Ukuran JPEG 2-title bergeser sedikit antar capture (109.846 → 111.497 B) — starfield judul beranimasi menurut waktu, jadi frame itu bukan byte-stabil; gate determinisme hanya pada `?shot=discover` (2× identik) dan `main.ts` 2× — keduanya lolos. [FAKTA]
4. Cacat lama yang tetap: flare tidak tertangkap di screenshot staged; label situs di sistem padat masih berdesakan; sprite kapal kecil di 1280×720; greedy 98% plafon desain (diterima). [FAKTA]

**Dampak vs ronde planet-art:** dossier kini MENUNJUKKAN planet (cover = momen relik di planet Jupiter), bukan nol frame. Tanpa regresi apa pun: balance, determinisme, playtest semua identik. Entry tetap BELUM di-upload/submit — menunggu persetujuan Al; R1 cutoff Sabtu 5 Des 13:00 WIB.

## RONDE PERBAIKAN-COVER (4 Des ~21:00–21:15 WIB, perintah Al: "Perbaiki dulu")

**Tugas:** perbaiki 2 cacat jujur terakhir dari ronde staging-planet, sebelum upload+submit. `autopilot.js` TIDAK disentuh; balance/ekonomi tidak berubah; semua perubahan visual saja, ditulis dengan write/edit tools.

**Perubahan kode (`game/src/render.js`, `drawSiteIcon` + penghindar label sistem):**
1. **Planet 28 px → 44 px (r 14 → 22).** Disc foto, glow (26 → 34), limb shadow (offset 7 → 11), clip Saturnus — semua mengikuti `r`, jadi tidak ada angka lain yang ketinggalan. Klik TIDAK berubah: `world.siteAt()` memakai hit circle tetap 26 px, independen dari radius gambar — seluruh disc yang terlihat tetap bisa diklik, pilot tidak melihat perubahan ini. Jarak antar-situs di seed default: Brass Choir 121,1 px, Widow's Lantern 59,0 px — aman; Marrow Deep 31,6 px (planet vs anomali) — disc planet menyentuh tepi ikon anomali ~4 px, keduanya tetap terlihat penuh (diverifikasi visual di bawah).
2. **Bintang relik + label situs kini bertumpuk sepanjang ray radial** — bintang di `iconR + 12` dari situs, label di `iconR + 40` (planet: bintang 34 px, label 62 px; stasiun: 19/47). Sebelumnya bintang selalu di atas situs (y−33) sementara label radial 26 px — keduanya bertabrakan di tengah teks. Sekarang bintang dan label segaris radial, tidak mungkin saling menutupi dari arah mana pun. Label planet non-relik: 26 → 34 px (r + 12) supaya tidak duduk di atas disc yang membesar.
3. **Penghindar label sistem diselaraskan:** radius penghindar planet 20 → 28 px (r + 6, pola lama), dan `siteLabelY` memakai offset label yang sama dengan `drawSiteIcon` (relik: icon + 40; planet: 34; lain: 26) — sebelumnya memakai 26 mentah, jadi label sistem bisa mendarat di atas label situs.

**Verifikasi:**
- Cover baru DILIHAT (1-cover.jpg 129.941 B): planet Jupiter di The Brass Choir kini disc fotografis 44 px — pita + Great Red Spot terbaca di ukuran penuh frame, kapal mendarat di atasnya; label "SILENT VAULT" TERBACA PENUH, bintang relik biru bersih di kanan-atas planet tanpa menutupi satu huruf pun; "WIDOW'S LANTERN", "THE BRASS CHOIR", dan semua label sistem lain bersih. [FAKTA]
- Dua sistem planet lain dicek via CDP (berkendara nyata + scan): Widow's Lantern — planet "Hollow Shelf" Jupiter jelas, "WIDOW'S LANTERN" (huruf "W") bersih, "HOLLOW SHELF" terbaca penuh (`notes/planet-proof-widow.png` diperbarui run ini); Marrow Deep — planet "Broken Spire" Mars jelas, "MARROW DEEP" + "BROKEN SPIRE" bersih, anomali "Far Vault" tetap terlihat penuh di samping disc planet (`notes/planet-proof-marrow.png`). [FAKTA]
- Playtest 14/14 lolos, 0 console/page error, 42 request lokal, tanpa request eksternal; win di browser skor 3.540. [FAKTA]
- Balance sweep 500 seed: greedy 489/500 (98%), idle 0/500 — IDENTIK revisi; seed default menang 16 hari skor 3.540, fuel 59, hull 69. [FAKTA]
- Determinisme: `?shot=discover` 2× sha identik (488088db…); `main.ts` 2× byte-identik (dossier.json 713.334 B); dossier 713.334 B (< 1,5 MiB); game/ 46 file, 658.662 B. [FAKTA]
- Dossier 4 file ≤256 KiB, KEEMPATNYA DILIHAT: 1-cover 129.941 B (baru — planet + label bersih), 2-title 100.348 B (bersih), 3-play 131.500 B (Sable Choir, mining — tidak berubah isinya), 4-end 94.968 B (win 3.540, 16 hari). [FAKTA]

**Cacat jujur / batasan ronde ini:**
1. Label anomali di sistem padat masih terpotong sebagian oleh ikonnya sendiri — "FAR VAULT" terbaca "R VAULT" dan "VESPER GATE" terbaca "VESPER G…" (label offset 26 px vs ikon ~28 px). SUDAH ADA sebelum ronde ini (bukan akibat perubahan planet/bintang — geometri label anomali tidak disentuh), tidak terlihat di dossier (Marrow Deep dan Widow's Lantern bukan frame dossier), di luar scope 2 cacat yang diperintahkan — dicatat, tidak diperbaiki. [FAKTA]
2. Planet di cover tetap 44 px — jelas sebagai foto, tapi bukan hero visual besar seukuran bulan di title screen; kapal (48 px) masih sebanding besarnya dengan planet. [FAKTA]
3. Cacat lama yang tetap: flare tidak tertangkap di screenshot staged; label situs di sistem padat masih berdesakan (lihat #1); sprite kapal kecil di 1280×720; greedy 98% plafon desain (diterima). [FAKTA]

**Dampak vs ronde staging-planet:** kedua cacat yang ditunjuk Al SUDAH diperbaiki dan diverifikasi visual — cover kini menunjukkan planet yang terbaca jelas DAN label yang terbaca penuh. Tanpa regresi apa pun: balance, determinisme, playtest semua identik. Entry tetap BELUM di-upload/submit — menunggu persetujuan Al; R1 cutoff Sabtu 5 Des 13:00 WIB.
