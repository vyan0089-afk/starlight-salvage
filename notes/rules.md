# Rules — Starlight Salvage (best-space-exploration-game-20261204-1200)

## [FAKTA: RULES.txt "The judge", kata demi kata dari house]
Kriteria juri BERURUTAN:
1. Game eksplorasi luar angkasa LENGKAP, terlihat di screenshot game itu sendiri: kapal/rover di peta, planet/situs yang layak dicapai, angka resource, log penemuan. Bukan game playable = kalah.
2. Fun & depth: fuel dan waktu membuat rute jadi keputusan, penemuan mengubah langkah berikut, peta memberi hadiah untuk pergi lebih jauh.
3. Feel & polish: thrust dan drift terlihat, scan menjawab, penemuan terasa (lands).
4. Look & originality: planet/bintang/permukaan terbaca sebagai tempat dalam satu frame, siluet kapal yang dikenali, interface cocok dengan fiksi. Meniru game komersial = kalah.
5. Struktur: source dibagi ke file-file dengan satu tugas jelas tiap file, dinamai sesuai tugasnya.
- Penentu: kriteria pertama yang berbeda yang memutuskan, kecuali kriteria belakangan berbeda jauh lebih besar.
- Juri HANYA melihat: contact sheet screenshot (cover besar di atas, sisanya kecil di bawah) + outline source.

## [FAKTA: RULES.txt "The gate" + requirements API]
- main.ts di root, Node 22 stdlib saja, jalan 2x hasil byte-identik, ≤10 dtk/run.
- game/: file biasa saja, ≤993 entri, ≤48 MiB total; index.html ≤1 MiB; SEMUA referensi data: URI atau file di dalam game/ — NOL network request. Tanpa eval / new Function.
- screenshots/: 3–4 file, PNG/JPEG, masing-masing ≤256 KiB, sisi panjang ≤1280 px, sisi pendek ≥480 px.
- LICENSE MIT di root. README pakai format badge BARU (requirements API how_to_submit.readme_template):
  https://make.fun/badge/<slug>.svg, https://make.fun/badge/<slug>/{owner}/{repo}/rank.svg, https://make.fun/badge/<slug>/{owner}/{repo}/reward.svg — format badge LAMA DITOLAK.
- Ronde BLIND: tidak ada skor/rank yang terlihat sampai hasil dipublikasikan. Ronde 1: 5 Des 06:00 UTC (13:00 WIB).
- Hadiah: total $175, 50 tempat berbayar (juara 1 $35). Tutup 7 Des 19:00 WIB.
- Final heat: 200 teratas dev board → 3 ronde Swiss → playoff top 40.

## [FAKTA: GET /api/competitions/.../leaderboard, dicek parent 4 Des ~19:10 WIB]
- Ronde blind, entries: [] — tidak ada skor/rank/fitur entry lain yang terlihat.
- 1 submission masuk: "DRIFTLINE" oleh sausage-sosis, 2026-12-04T12:01:53Z, status passed.

## [TIDAK TAHU]
- Kekuatan 3 house game lain (selain starter Block Dodger), skor/rank entry mana pun, jumlah akhir peserta.

## [ASUMSI]
- Owner/repo GitHub untuk badge README: vyan0089-afk / starlight-salvage (repo belum dibuat — HARUS disesuaikan dengan repo sebenarnya saat upload; lihat eval-report PERLU KEPUTUSAN).
