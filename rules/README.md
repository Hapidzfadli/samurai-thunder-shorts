# Aturan Produksi Video YouTube Shorts 3D — Standar Utama "Tank Doormat"

> **Berlaku untuk semua video baru sejak 8 Des 2026.** Acuan emas tunggal: video tank Churchill ARK "the doormat" (1,2 jt tayangan), bagian cerita 0–27,5 dtk, diukur frame demi frame. Rincian teknik dan angka ukurannya ada di [`gaya-sinematik.md`](./gaya-sinematik.md). Yang ditiru adalah **teknik** (kamera, cahaya, aset, tokoh, audio, tempo). Cerita, tokoh, nama, dan merek tetap milik PZClip.
>
> Acuan lama (Kereta Pasir, Kotak Komputer, Sawah Tikus, Hacker Gagal) kini **arsip teknik**. Kodenya boleh dipakai ulang, tetapi gayanya tidak lagi menjadi patokan. Bila aturan lama bertentangan dengan dokumen ini atau `gaya-sinematik.md`, yang berlaku adalah aturan acuan tank.

**Acuan implementasi (kode):** klip uji "Keset" [`src/videos/uji-acuan/`](../src/videos/uji-acuan/) → [`uji-gaya-acuan-30fps.mp4`](https://github.com/Hapidzfadli/pzclip-video/blob/main/uji-gaya-acuan-30fps.mp4) (detail alam, linimasa ikut narasi, subtitle dari kata; lihat `gaya-sinematik.md` §9).

> **Pembaruan 9 Des 2026 — cerita & narasi:** durasi, tempo, jeda, intonasi, struktur cerita, hook kalimat, dan narator kini mengikuti [`standar-cerita.md`](./standar-cerita.md) (3 audio acuan pengguna), **menggantikan** angka tank (≤ 50 dtk, 170–180 kata/menit, "Pria ini …", alur 4 bagian). Aturan visual tank tetap.

Format: `1080×1920`, **`30 fps`**, Bahasa Indonesia, durasi **60–100 dtk** (target 60–95; komedi 60–65, panduan 85–95, misteri 95–100).

## Standar Inti PZClip (12 syarat, patokan QA sebelum render final)

1. **Durasi**: 60–100 dtk (`≤ 3.000 frame` @30 fps), target 60–95. Naskah ±150–235 kata pada tempo 130–150 kata/menit (`standar-cerita.md` §1–§2). Bila lebih, **pangkas naskah**; jangan mempercepat audio lebih dari 1,1×.
2. **Satu dunia 3D yang dijelajahi kamera** (default; **beberapa dunia boleh bila cerita butuh**: tempat jauh, skala beda, flashback/mimpi, maks 3 per Short dengan transisi dirancang, `camera.md` §2b): semua lokasi ada di satu dunia bersambung; kamera terbang terus (fly-through), potongan keras ±1 per 6–9 dtk dan disamarkan whip pan. Kamera hanya diam ≤ 0,5–1 dtk di punchline.
3. **Cahaya golden hour bergaya GI**: satu matahari rendah (elevasi 15–30°) jingga-kuning, bayangan panjang tegas berpenumbra lembut, sisi bayangan berwarna (biru langit + pantulan tanah) tidak hitam, AO tebal di sudut dan titik kontak, kabut atmosfer memudarkan latar jauh. Mood/grading berubah mengikuti cerita (netral → keemasan → ungu-magenta saat tegang → hangat di payoff).
4. **Aset stylized low–mid poly ber-bevel**: bentuk proporsional nyata, semua tepi dibulatkan (sorot cahaya di sudut), detail besar dimodelkan (panel, baut, papan), batu bulat halus, vegetasi kartu alfa berlapis. Benda utama dari Blender (Blendkit distandarkan atau rakitan sendiri, `rules/asset-blendkit.md`); efek dan detail kecil prosedural di Three.js.
5. **Tekstur bergaya lukis**: albedo blok warna + gradasi lembut + *edge wear* tipis + kotoran di bawah, tanpa detail mikro ramai. Basah = mengilap (roughness 0,1–0,25), kering = buram (0,8–0,95). Permukaan besar ≥ 1024 px, diulang sesuai ukuran nyata.
6. **Tokoh default gaya "Hacker Gagal"** (`src/characters/` `drawRetro` + `RetroCard`): 4 tampak (depan, samping kiri/kanan, belakang), 9 ekspresi, sisi cahaya, gerak hidup (`faceAt`/`bodyAt`/`lipSync`: kedip, napas, lip-sync), kepala bulat putih bergaris tinta tebal, bayangan kontak, ciri khas per tokoh lewat data. Bukan kapsul 3D, bukan sprite. `tokoh2d.tsx` = arsip. Lihat `character-action.md` §0.
7. **Narasi dan adegan cocok per kata** (±0,2 dtk dari timestamp kata). Tiap kata kunci muncul sebagai aksi atau benda di layar; angka dan nama benda wajib tampak. **Tindakan tokoh yang diucapkan narasi dikerjakan tokoh di layar** dengan alat, kontak tepat di kata kerja (`aksiAt`, `character-action.md` §5).
8. **Frame 0 langsung di tengah aksi** (in medias res): kamera sudah bergerak, benda sudah beraksi. Tanpa fade-in, judul layar penuh, salam, atau establishing shot diam.
9. **Dunia padat berlapis & modern** ([`dunia-rame-modern.md`](./dunia-rame-modern.md)): depan (pot/ember/pagar kabur oleh DoF), tengah (≥ 8–10 benda di sekitar tokoh, properti tematik ±40–80 benda), belakang (deretan rumah/pohon/tiang + kabel sampai cakrawala, `LatarJauh`). Minimal satu gerakan latar di tiap shot (warga lewat, motor, ayam, jemuran, daun). Properti modern ber-bevel dari kit `src/kits/kampung-modern/` (rumah minimalis, motor matic, mobil, AC, galon, warung); tanpa balok polos < 6 m dari kamera.
10. **Skala nyata dan posisi tokoh**: semua benda berskala nyata terhadap manusia 1,75 m. Subjek cerita (tokoh atau benda besar) selalu terbaca; tokoh utama ≥ 40% tinggi layar di close-up ekspresi dan 3 dtk pertama bila subjeknya manusia; shot lebar yang memamerkan skala boleh tokoh 10–20% asal wajahnya terbaca, maksimal 3 dtk. Wajah tidak di zona subtitle (y 1300–1400 px).
11. **Gag teks diegetik**: minimal satu lelucon visual berupa tulisan/benda di dunia 3D yang menjawab kata narasi (acuan: "WELCOME" dicat di atap tank saat kata "doormat"), dibuat sebagai decal yang ikut cahaya.
12. **Audio acuan**: narasi 130–150 kata/menit dengan jeda & intonasi sesuai `standar-cerita.md` §3–§4, narator = ElevenLabs "Hary" `eleven_v4` + tag ekspresi tanpa pemadatan (`audio-voice.md` §0), musik tonal terus berjalan dengan ducking ringan (−3 sampai −6 dB), SFX padat ±1 per detik tepat di frame aksinya, whoosh di tiap gerak kamera cepat, `-14 LUFS`.

## Daftar Aturan per Topik

| Modul | File | Cakupan |
|---|---|---|
| **Acuan sinematik (utama)** | [`gaya-sinematik.md`](./gaya-sinematik.md) | Angka ukur kamera, efek fisik, cahaya, resep visual, tokoh, subtitle, audio, QA |
| **Gaya visual & Blender** | [`visual-style.md`](./visual-style.md) | Cahaya golden hour + GI bake, bevel, tekstur lukis, pasca-proses, pipeline Blender → GLB |
| **Kamera & komposisi** | [`camera.md`](./camera.md) | Fly-through, banking ±8–15°, guncangan hanya saat benturan, motion blur, posisi tokoh |
| **Karakter & aksi** | [`character-action.md`](./character-action.md) | Tokoh default `drawRetro`/`RetroCard` (Hacker Gagal), gerakan hidup, animasi toon, aksi fisik nyata |
| **Suara & audio** | [`audio-voice.md`](./audio-voice.md) | **ElevenLabs Hary `eleven_v4` + tag ekspresi** (VoxCPM2 cadangan), musik terus + SFX padat, `-14 LUFS` |
| **Cerita, durasi & intonasi (utama)** | [`standar-cerita.md`](./standar-cerita.md) | 3 format (komedi, panduan, misteri), durasi 60–100 dtk, tempo, jeda, intonasi, hook, checklist |
| **Narasi format A** | [`narasi-gimana-kalo.md`](./narasi-gimana-kalo.md) | Rincian komedi eskalasi "Gimana kalo…" |
| **Dunia ramai & modern** | [`dunia-rame-modern.md`](./dunia-rame-modern.md) | 3 lapis, latar hidup, properti modern Indonesia ber-bevel, kit `kampung-modern`, checklist QA |
| **Aset** | [`asset-blendkit.md`](./asset-blendkit.md), [`dunia-toon-kit.md`](./dunia-toon-kit.md) | Blendkit trending, kit CC0, skala nyata |
| **QA & render** | [`render-colab.md`](./render-colab.md) | Lembar kontak, Colab T4, spesifikasi akhir |

---

## Hook (0–3 dtk)
> Kalimat hook & alur cerita mengikuti `standar-cerita.md` §5 & §7. Butir 1 dan "Alur Cerita 4 bagian" di bawah = **arsip tank**, tidak lagi wajib.

1. **Kalimat pertama** memicu "kok bisa?" (fakta bertabrakan / aturan aneh / proyek langsung jalan), bukan pernyataan netral. (Arsip: "Pria ini [hal absurd]…".)
2. **Aksi absurd sudah terjadi di frame 0**, kamera bergerak, benturan/percikan pertama dalam ±0,5–1,3 dtk (acuan: air dan lumpur muncrat di 0,6–1,3 dtk), guncangan kamera tepat di benturan.
3. **Kisah nyata yang bisa diverifikasi** (sumber dicatat di rancangan; klaim yang belum pasti dinarasikan "konon"/"mengaku"). Fiksi hanya bila diminta.
4. Uji 1 detik: still 0–3 dtk harus membuat orang asing paham apa yang aneh.

## Alur Cerita (pola acuan, 4 bagian)
1. **Hook in medias res (0–3 dtk)**: aksi absurd + kalimat "Pria ini…".
2. **Kenapa & bagaimana (3–15 dtk)**: kamera terbang memperlihatkan alasannya langsung di dunia (cara kerja, mekanisme, taruhan), tiap klausa = gerak kamera atau aksi baru. Tanpa insert 2D/diagram bila bisa diperlihatkan di dunia.
3. **Gag & eskalasi (15–30 dtk)**: lelucon (julukan, ironi) diperlihatkan sebagai gag diegetik; skala naik (satu → banyak, kecil → besar) dengan crane/aerial; mood cahaya bergeser ke tegang.
4. **Payoff + callback (akhir)**: hasil nyata yang mengejutkan, ditutup kalimat pendek lucu yang memanggil kembali gag/hook. Tanpa "kesimpulannya" dan tanpa ajakan subscribe.
- **Pembawaan narator**: narator ElevenLabs "Hary" `eleven_v4` dengan tag ekspresi per kalimat (`audio-voice.md` §0), 130–150 kata/menit, kalimat 4–10 kata, jeda antar kalimat 0,2–0,55 dtk, intonasi per fungsi kalimat (`standar-cerita.md` §4). Tag per baris naskah (kunci `tag`, atau dipetakan dari emosi `santai`/`tegas`/`tegang`/`bisik`) dipakai agar intonasi hidup.

## Alur Produksi Wajib
1. **Riset & konsep**: baca [`exports/PERFORMA.md`](../exports/PERFORMA.md) dulu (pola judul/hook/format yang terbukti di channel + hipotesis aktif), verifikasi fakta, peta dunia satu kesatuan (lokasi bersambung), daftar shot fly-through per klausa, daftar gag diegetik, daftar benturan/efek fisik.
1b. **Naskah + kolom aksi** (`standar-cerita.md` §9b): tiap kalimat tindakan diberi `{"tokoh","aksi","kata"}`; aksi yang belum ada di pustaka `ACTIONS` dibuat dulu dan dibuktikan di `SheetAksiKerja` (`character-action.md` §5) **sebelum** suara.
2. **Papan cerita (wajib setelah naskah)** — [`docs/template-papan-cerita.md`](../docs/template-papan-cerita.md) → `docs/papan-cerita/<slug>.md`:
   - **Tabel Narasi ↔ Adegan**: satu baris per klausa — detik, kata narasi persis, yang tampil di layar, kamera, tokoh & gerakan, efek/properti/teks diegetik, SFX.
   - **Daftar Gerakan Tokoh**: ringkasan semua gerakan dari tabel per tokoh. Gerakan tokoh default (`drawRetro`/`RetroCard`) dibuat sebagai aksi di `ACTIONS` (`retroMotion.ts`) dan dibuktikan di `SheetAksiKerja`; untuk tokoh arsip `tokoh2d` pakai `src/videos/uji-acuan/gerakan2d.tsx` + `<LembarGerakan>`.
   - Daftar properti & efek yang perlu dibuat, plus **rencana dunia ramai & pemandangan** (`dunia-rame-modern.md`: properti kit `kampung-modern`, latar hidup, `<Pemandangan>`, minimal beberapa shot menghadap cakrawala).
3. **Persetujuan awal satu paket**: papan cerita, lembar pemeran + lembar aksi/gerakan, dunia, shot, efek.
4. **Bangun dunia & pratinjau** (kamera di `kamera.ts` + `bash scripts/qa/cek_kamera.sh <slug>` lolos, waktu relatif `di()`; `camera.md` §6, lalu `PRATINJAU=1` di Colab; `render-colab.md` §2b): aset Blender ber-bevel + bake cahaya untuk set statis → `.glb`; kit `kampung-modern` + `<Pemandangan>`; susun adegan 30 fps; lembar kontak `Pratinjau<X>` 18 frame + pengukuran gerak kamera; perbaiki sampai lolos 12 syarat.
5. **Suara & audio**: ElevenLabs Hary `eleven_v4` + tag (`audio-voice.md` §0: `eleven_prompt.py` → generate 1 take → `eleven_ke_voice.py`), mix musik terus + SFX padat, `-14 LUFS`. VoxCPM2 hanya cadangan.
5b. **Jangkar aksi ke kata**: setelah pewaktuan kata jadi, pasang `aksiAt()` per tokoh (kontak alat = frame kata kerja, berulang sampai akhir kalimat) dan ambil SFX/efek dari `aksiEvents()` (`character-action.md` §5a–§5b).
6. **Render final Colab L4/T4**: `SLUG=<slug> AUDIO=<master.mp3> FORMAT=<format> bash scripts/render/colab_render.sh <Komposisi> <keluar.mp4>` (encode + QA otomatis `qa_video.py`, wajib `QA_LOLOS`; `render-colab.md` §2b) (GPU NVIDIA terverifikasi; dunia berat konkurensi ≤ 5–6), QA dari MP4 final (`ffprobe`, `ebur128`, lembar **1 frame/detik**, optical flow, kurva kecerahan per frame — `render-colab.md`).
7. **Hentikan runtime & push**: `colab usage` = `0.00/jam`, commit, kirim link + rekomendasi judul (ikuti pola judul yang menang di `PERFORMA.md`), tambah baris video di `PERFORMA.md` §1b untuk diisi data YouTube setelah tayang.

## Aturan Retensi YouTube Shorts
- **30 fps** untuk semua video baru: Remotion `fps={30}`, `FPS = 30` di skrip audio, `VOX_FPS=30`; oper fps eksplisit (`life(f, seed, 30)`, `faceAt(f, { fps: 30 })`, `bodyAt(f, { fps: 30 })`, `mouthFreq(30)`), karena bawaan pustaka masih 60 demi video lama.
- **Tidak ada momen diam > 1 dtk**, baik gambar, kamera, maupun suara.
- **Subtitle pop 1–3 kata** di ±68–72% tinggi layar, kata kunci kuning (detail di `gaya-sinematik.md` §5).
- Watermark kecil di pojok kiri atas.
- **Topik sensitif/nyata**: bahasa faktual ("diduga", "menurut laporan").
