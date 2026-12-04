# Evidence — Starlight Salvage (perintah + hasil nyata, 4 Des 2026)

## 1. Kit + requirements (dicek sebelum build)
- `curl https://make.fun/api/competitions/best-space-exploration-game-20261204-1200/requirements` → readme_template format badge BARU (dipakai di README.md); checks[24] repo_readme.
- Kit sudah diverifikasi parent 24/24 hash; vendor copy dicek ulang builder:
  `sha256sum entry/vendor/makefun-game.ts` = dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129 (sama dengan kit).

## 2. Aset
- Gambar dikompres dengan PIL (1280x720, q72): nebula.jpg 48.972 B, bubble.jpg 67.623 B, earth.jpg 122.408 B → total 239.003 B (≤600 KB).
- Font di-copy dari references/fonts (5 WOFF2 + 3 OFL.txt).

## 3. Balance (Node, headless)
- `node notes/balance.mjs 100 1500` (sebelum perbaikan soft-lock): GREEDY 86/100 menang, 0 kalah, 14 timeout; IDLE 0 menang.
- Bug soft-lock ditemukan dari diagnosis: pilot macet di The Pale Door (fuel 14, tak ada lompatan terjangkau, tak ada stasiun). Diperbaiki: checkStranded() kini menangkap fuel-di-bawah-semua-biaya + pilot lookahead + escape jump.
- `node notes/balance.mjs 200 1500` (v1 final, setelah semua tuning): GREEDY 197/200 (99%), kalah 3 (stranded), 0 timeout; IDLE 0/200 menang, 191 kalah. Rata-rata run menang: 14,5 hari, score 3.291,7.
- Seed default v1: `{"won":true,"days":16,"score":3756,"discoveries":11,"relics":3,"credits":216,"fuel":72,"hull":86,"jumps":5,"slingshots":2,"scans":4,"mines":11,"steps":2497}`.
- (SUPERSEDED oleh ronde perbaikan 4 Des malam — lihat bagian 10: GREEDY final 489/500 = 98%.)

## 4. Browser — screenshot deterministik
- Server: `node serve.ts --port 8901` (200 OK).
- Chromium headless shell: `--headless --no-sandbox --disable-gpu --hide-scrollbars --window-size=1280,720 --virtual-time-budget=20000 --screenshot=... "?shot=<name>&seed=20261204"`.
- `?shot=discover` 2x → sha256 identik: 222720340788de23f6a4ee553f11841126c08ae13d914a6e31543ed589f09ae0.
- Konversi JPEG q88 (PIL): 1-cover.jpg 146.945 B, 2-title.jpg 108.135 B, 3-play.jpg 142.899 B, 4-end.jpg 107.721 B — semua ≤256 KiB, 1280x720. Keempat file dibaca visual oleh builder.

## 5. Browser — playtest interaktif (CDP)
- `node notes/playtest.mjs` → 14/14 PASS, "ALL PLAYTEST CHECKS PASSED": title, start, travel (fuel 80→74, tiba di sistem 1), mine (cargo/discovery), pause/resume, mute, resize, spam 24 klik, tab switch (auto-pause), restart (fuel 80, day 0), win di browser (score 3756, 3 relik), lose terdampar (phase=lost), konsol bersih, 0 request eksternal (20 request, semua localhost:8901).
- Satu kegagalan awal dicatat jujur: tes lose pertama FAIL karena artefak tes (reset langsung saat layar OVER); diperbaiki dengan menguji lewat jalur nyata (restart R → fuel 1/credits 0/cargo 0) → PASS.

## 6. main.ts + dossier
- `mkdir -p out out2 && MAKEFUN_OUTPUT_DIR=out node main.ts && MAKEFUN_OUTPUT_DIR=out2 node main.ts` → "dossier.json written (765079 bytes)" 2x; `diff -r out out2` kosong → byte-identik.
- dossier.json 765.079 byte (< 1,5 MiB); keys: cover, images, schema, text.
- game/: 24 file, 412.313 byte (≤993 entri, ≤48 MiB).

## 7. Grep / larangan
- `grep -rn "https\?://" game/ --include="*.js" --include="*.html" --include="*.css" --include="*.json"` → NIHIL. URL http(s) hanya ada di game/CREDITS.md (3 baris atribusi lisensi, tidak di-load halaman).
- `grep -rn "eval\|new Function" game/src/` → NIHIL (dicek saat penulisan; tidak ada pemakaian).
- Tidak ada upload GitHub, tidak ada submit, tidak ada repo dibuat, tidak ada pembelian, tidak ada CDN.

## 8. Kontras WCAG AA (dihitung Node dari hex palet)
- teks #E8EEF7: 16,13 (panel) / 17,17 (backdrop); muted #8A94A6: 6,15 / 6,55; cyan: 10,23 / 10,89; gold: 11,86 / 12,62; green: 10,80 / 11,49; amber: 11,27 / 12,00; red: 6,80 / 7,24. Semua ≥4,5 (AA normal).

## 10. Ronde perbaikan 4 Des malam (perintah Al: "Perbaiki, pakai paket Kenney")
- Backup: `entry/` → `entry-v1/` (69 file, diff bersih); revisi dikerjakan di `entry/`.
- Kenney: 15 PNG di-copy dari `~/workspace/space-assets/extracted/` ke `game/images/kenney/` (aset, bukan kode): ship_blue, ship_dmg1/2/3, ufo, enemy, meteor_brown, meteor_grey, laser, star, fire0–3, bg_purple — total 21.483 byte. CC0 dicatat di `game/CREDITS.md`.
- Balance (semua `node notes/balance.mjs N 1500`):
  - Setelah tuning ronde 1 (fuel 72, 1/34, harga 4, ore 10, hazard 8, belt 0,40/10, flare 42/8): GREEDY 181/200 (91%), 5 stranded, 14 timeout — timeout ternyata bug pilot, bukan ekonomi.
  - Bug pilot: loop buka-tutup trade (0 kredit + hull < 85). Diperbaiki `tradeUseful()` di `autopilot.js` (ambang = aksi trade yang nyata). Setelah perbaikan: GREEDY 195/200 (98%), 0 timeout; seed default MENANG (score 3.738).
  - Ronde 2 (fuel 68, 1/30, harga 5, ore 9, hazard 10, belt 12, flare 10, upgrade +20%): GREEDY 192/200 (96%), 8 stranded; seed default MENANG (score 3.613).
  - Ronde 3 (ore planet 3→2, derelict 4→3, anomali 5→4; 1/27; flare 38): GREEDY 195/200 (98%) / 489/500 (98%), 11 stranded; seed default MENANG (score 3.540, credits 0, fuel 59, hull 80).
  - Ramp flare (`flareInterval()` di `world.js`, interval 38→24 dtk seiring hari): tidak mengubah hasil bot (run selesai ~42 dtk waktu game, sebelum flare kedua).
  - Harga repair 1→2 cr/point (+ teks UI "2 cr / point"): GREEDY tetap 489/500 (98%); seed default MENANG (score 3.540, hull 69).
  - FINAL: GREEDY 489/500 (98%), 11 stranded, 0 timeout; IDLE 0/500 (458 kalah); seed default `{"won":true,"days":16,"score":3540,"discoveries":11,"relics":3,"credits":0,"fuel":59,"hull":69,"jumps":5,"slingshots":2,"scans":4,"mines":11,"steps":2497}`. Rata-rata run menang: 14,3 hari, score 3.221,2.
- Playtest ulang: `node notes/playtest.mjs` → 14/14 PASS ("ALL PLAYTEST CHECKS PASSED"): travel fuel 68→60, restart fuel 68, win score 3.540, 0 request eksternal (35 request, semua localhost).
- Screenshot ulang (metode sama, `?shot=<name>&seed=20261204`): `?shot=discover` 2x → sha256 identik cf66d91a17fc8f803beea8da14a130c43af8707354a702b949402ebdb9dc5f9a. JPEG q88: 1-cover.jpg 155.591 B, 2-title.jpg 109.846 B, 3-play.jpg 152.556 B, 4-end.jpg 109.783 B — semua ≤256 KiB, 1280x720. Keempat file dibaca visual oleh builder.
- main.ts 2x → "dossier.json written (772778 bytes)" 2x; `diff -r out out2` kosong. Dossier Game block: Source 12 file (94.237 B); Assets jpg 3 (239.003 B), png 15 (21.483 B), woff2 5 (71.804 B), md 1, txt 3; Totals 43 file/direktori (441.815 B).
- `node --check` lolos untuk 11 file `game/src/*.js`.
- Revisi file kode (thinking_revised): config (4 ronde tuning), autopilot (tradeUseful + impor FUEL/HULL/upgradePrice), world (flareInterval), main (loadAssets Kenney), render (palet planet, sprite kapal/meteor/UFO/musuh/relik, banner strip, flare di peta, laser mining, panel label, bg kalah, harga repair), playtest.mjs (fuel 68), CREDITS.md (bagian Kenney CC0). Semua diketik via write/edit tools di pesan assistant berbeda.

## 9. Revisi file kode (thinking_revised)
Setiap file kode ditulis via write lalu direvisi ≥1x di pesan assistant berbeda: config (tuning fuel), random (helper chance), galaxy (stasiun kedua), ship (travelWarning), world (chance + checkStranded + shipPosition), audio (sfx.deny), render (label radial + travelWarning + harga dinamis), input (ditulis ulang), shots (PLAY_SECONDS + paksa pulsa), autopilot (lookahead + escape), main (guard phase + sfx.arrive + deny + hook __starlight), index.html (meta description), main.ts (log dossier), serve.ts (EADDRINUSE), README (bagian Screenshots). LICENSE (teks MIT standar) dan CREDITS.md (dokumen) tidak diubah — bukan kode.
