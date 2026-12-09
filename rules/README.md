# Aturan Produksi Video YouTube Shorts 3D — Standar Utama "Tank Doormat"

> **Berlaku untuk semua video baru sejak 8 Des 2026.** Acuan emas tunggal: video tank Churchill ARK "the doormat" (1,2 jt tayangan), bagian cerita 0–27,5 dtk, diukur frame demi frame. Rincian teknik dan angka ukurannya ada di [`gaya-sinematik.md`](./gaya-sinematik.md). Yang ditiru adalah **teknik** (kamera, cahaya, aset, tokoh, audio, tempo). Cerita, tokoh, nama, dan merek tetap milik PZClip.
>
> Acuan lama (Kereta Pasir, Kotak Komputer, Sawah Tikus, Hacker Gagal) kini **arsip teknik**. Kodenya boleh dipakai ulang, tetapi gayanya tidak lagi menjadi patokan. Bila aturan lama bertentangan dengan dokumen ini atau `gaya-sinematik.md`, yang berlaku adalah aturan acuan tank.

**Acuan implementasi (kode):** klip uji "Keset" [`src/videos/uji-acuan/`](../src/videos/uji-acuan/) → `exports/uji-gaya-acuan-30fps.mp4` (detail alam, linimasa ikut narasi, subtitle dari kata; lihat `gaya-sinematik.md` §9).

Format: `1080×1920`, **`30 fps`**, Bahasa Indonesia, maksimal **50 dtk** (target 30–45 dtk; bagian cerita acuan ±28 dtk).

## Standar Inti PZClip (12 syarat, patokan QA sebelum render final)

1. **Durasi**: maksimal 50 dtk (`≤ 1.500 frame` @30 fps), target 30–45 dtk. Naskah ±85–130 kata pada tempo ±170–180 kata/menit. Bila lebih, **pangkas naskah**; jangan mempercepat audio lebih dari 1,1×.
2. **Satu dunia 3D yang dijelajahi kamera**: semua lokasi ada di satu dunia bersambung; kamera terbang terus (fly-through), potongan keras ±1 per 6–9 dtk dan disamarkan whip pan. Kamera hanya diam ≤ 0,5–1 dtk di punchline.
3. **Cahaya golden hour bergaya GI**: satu matahari rendah (elevasi 15–30°) jingga-kuning, bayangan panjang tegas berpenumbra lembut, sisi bayangan berwarna (biru langit + pantulan tanah) tidak hitam, AO tebal di sudut dan titik kontak, kabut atmosfer memudarkan latar jauh. Mood/grading berubah mengikuti cerita (netral → keemasan → ungu-magenta saat tegang → hangat di payoff).
4. **Aset stylized low–mid poly ber-bevel**: bentuk proporsional nyata, semua tepi dibulatkan (sorot cahaya di sudut), detail besar dimodelkan (panel, baut, papan), batu bulat halus, vegetasi kartu alfa berlapis. Benda utama dari Blender (Blendkit distandarkan atau rakitan sendiri, `rules/asset-blendkit.md`); efek dan detail kecil prosedural di Three.js.
5. **Tekstur bergaya lukis**: albedo blok warna + gradasi lembut + *edge wear* tipis + kotoran di bawah, tanpa detail mikro ramai. Basah = mengilap (roughness 0,1–0,25), kering = buram (0,8–0,95). Permukaan besar ≥ 1024 px, diulang sesuai ukuran nyata.
6. **Tokoh ilustrasi 2D dari kode** (gaya "bocah hacker", `src/videos/uji-acuan/tokoh2d.tsx` + `hewan2d.tsx`): kepala bulat putih bergaris tinta tebal, wajah 2D, lengan/kaki garis hitam, ciri khas per tokoh lewat data `Soldier`, selalu hidup (kedip, napas, lip-sync), bayangan kontak. Bukan kapsul 3D, bukan sprite. Lihat `character-action.md` §0.
7. **Narasi dan adegan cocok per kata** (±0,2 dtk dari timestamp kata). Tiap kata kunci muncul sebagai aksi atau benda di layar; angka dan nama benda wajib tampak.
8. **Frame 0 langsung di tengah aksi** (in medias res): kamera sudah bergerak, benda sudah beraksi. Tanpa fade-in, judul layar penuh, salam, atau establishing shot diam.
9. **Dunia padat berlapis**: depan (rumput/pagar/kawat kabur oleh DoF), tengah (properti tematik ±40–80 benda), belakang (barisan pohon/bangunan sampai cakrawala). Minimal satu detail bergerak di tiap shot (debu, asap, daun, air, tokoh latar).
10. **Skala nyata dan posisi tokoh**: semua benda berskala nyata terhadap manusia 1,75 m. Subjek cerita (tokoh atau benda besar) selalu terbaca; tokoh utama ≥ 40% tinggi layar di close-up ekspresi dan 3 dtk pertama bila subjeknya manusia; shot lebar yang memamerkan skala boleh tokoh 10–20% asal wajahnya terbaca, maksimal 3 dtk. Wajah tidak di zona subtitle (y 1300–1400 px).
11. **Gag teks diegetik**: minimal satu lelucon visual berupa tulisan/benda di dunia 3D yang menjawab kata narasi (acuan: "WELCOME" dicat di atap tank saat kata "doormat"), dibuat sebagai decal yang ikut cahaya.
12. **Audio acuan**: narasi cepat hampir tanpa jeda, musik tonal terus berjalan dengan ducking ringan (−3 sampai −6 dB), SFX padat ±1 per detik tepat di frame aksinya, whoosh di tiap gerak kamera cepat, `-14 LUFS`.

## Daftar Aturan per Topik

| Modul | File | Cakupan |
|---|---|---|
| **Acuan sinematik (utama)** | [`gaya-sinematik.md`](./gaya-sinematik.md) | Angka ukur kamera, efek fisik, cahaya, resep visual, tokoh, subtitle, audio, QA |
| **Gaya visual & Blender** | [`visual-style.md`](./visual-style.md) | Cahaya golden hour + GI bake, bevel, tekstur lukis, pasca-proses, pipeline Blender → GLB |
| **Kamera & komposisi** | [`camera.md`](./camera.md) | Fly-through, banking ±8–15°, guncangan hanya saat benturan, motion blur, posisi tokoh |
| **Karakter & aksi** | [`character-action.md`](./character-action.md) | Tokoh ilustrasi 2D dari kode (`tokoh2d.tsx`), gerakan hidup, animasi toon, aksi fisik nyata |
| **Suara & audio** | [`audio-voice.md`](./audio-voice.md) | VoxCPM2, tempo cepat, musik terus + SFX padat, `-14 LUFS` |
| **Narasi** | [`narasi-gimana-kalo.md`](./narasi-gimana-kalo.md) | Gaya kalimat alternatif "Gimana kalo…" |
| **Aset** | [`asset-blendkit.md`](./asset-blendkit.md), [`dunia-toon-kit.md`](./dunia-toon-kit.md) | Blendkit trending, kit CC0, skala nyata |
| **QA & render** | [`render-colab.md`](./render-colab.md) | Lembar kontak, Colab T4, spesifikasi akhir |

---

## Hook (0–3 dtk)
1. **Kalimat pertama "Pria ini [hal absurd]…"** (acuan: tokoh sengaja menceburkan tanknya ke parit). Memicu "kok bisa?", bukan pernyataan netral.
2. **Aksi absurd sudah terjadi di frame 0**, kamera bergerak, benturan/percikan pertama dalam ±0,5–1,3 dtk (acuan: air dan lumpur muncrat di 0,6–1,3 dtk), guncangan kamera tepat di benturan.
3. **Kisah nyata yang bisa diverifikasi** (sumber dicatat di rancangan; klaim yang belum pasti dinarasikan "konon"/"mengaku"). Fiksi hanya bila diminta.
4. Uji 1 detik: still 0–3 dtk harus membuat orang asing paham apa yang aneh.

## Alur Cerita (pola acuan, 4 bagian)
1. **Hook in medias res (0–3 dtk)**: aksi absurd + kalimat "Pria ini…".
2. **Kenapa & bagaimana (3–15 dtk)**: kamera terbang memperlihatkan alasannya langsung di dunia (cara kerja, mekanisme, taruhan), tiap klausa = gerak kamera atau aksi baru. Tanpa insert 2D/diagram bila bisa diperlihatkan di dunia.
3. **Gag & eskalasi (15–30 dtk)**: lelucon (julukan, ironi) diperlihatkan sebagai gag diegetik; skala naik (satu → banyak, kecil → besar) dengan crane/aerial; mood cahaya bergeser ke tegang.
4. **Payoff + callback (akhir)**: hasil nyata yang mengejutkan, ditutup kalimat pendek lucu yang memanggil kembali gag/hook. Tanpa "kesimpulannya" dan tanpa ajakan subscribe.
- **Pembawaan narator**: `dodi` cepat dan mengalir (±170–180 kata/menit), kalimat pendek, nyaris tanpa jeda; satu jeda ≤ 0,3 dtk boleh tepat sebelum punchline. Emosi per baris naskah (`narasi`/`tegang`/`santai`/`tegas`) tetap dipakai agar intonasi hidup.

## Alur Produksi Wajib
1. **Riset & konsep**: verifikasi fakta, peta dunia satu kesatuan (lokasi bersambung), daftar shot fly-through per klausa, daftar gag diegetik, daftar benturan/efek fisik.
2. **Papan cerita (wajib setelah naskah)** — [`docs/template-papan-cerita.md`](../docs/template-papan-cerita.md) → `docs/papan-cerita/<slug>.md`:
   - **Tabel Narasi ↔ Adegan**: satu baris per klausa — detik, kata narasi persis, yang tampil di layar, kamera, tokoh & gerakan, efek/properti/teks diegetik, SFX.
   - **Daftar Gerakan Tokoh**: ringkasan semua gerakan dari tabel per tokoh (mis. Bu Ijah `mencuci`, Dimas `lompat`). Gerakan yang belum ada dibuat **seperlunya** sebagai fungsi di `src/videos/uji-acuan/gerakan2d.tsx` (dipakai sama persis di adegan lewat `gerakDi()`), lalu ditampilkan di **Lembar Gerakan** (`<LembarGerakan>`, contoh `LembarGerakanDasar` / `LembarGerakanContoh` → `exports/qa/lembar-gerakan-*.png`).
   - Daftar properti & efek yang perlu dibuat.
3. **Persetujuan awal satu paket**: papan cerita, lembar pemeran + **lembar gerakan**, dunia, shot, efek.
4. **Bangun dunia & pratinjau**: aset Blender ber-bevel + bake cahaya untuk set statis → `.glb`; susun adegan 30 fps; lembar kontak `Pratinjau<X>` 18 frame + pengukuran gerak kamera; perbaiki sampai lolos 12 syarat.
5. **Suara & audio** (Colab GPU): `VOX_DEVICE=cuda VOX_FPS=30 python3 scripts/audio/voice_vox.py`, Whisper ≥ 0,95, mix musik terus + SFX padat, `-14 LUFS`.
6. **Render final Colab L4/T4**: `bash scripts/render/colab_render.sh <Komposisi> <keluar.mp4>` (GPU NVIDIA terverifikasi), QA dari MP4 final (`ffprobe`, `ebur128`, lembar **1 frame/detik**, optical flow).
7. **Hentikan runtime & push**: `colab usage` = `0.00/jam`, commit, kirim link + rekomendasi judul.

## Aturan Retensi YouTube Shorts
- **30 fps** untuk semua video baru: Remotion `fps={30}`, `FPS = 30` di skrip audio, `VOX_FPS=30`; oper fps eksplisit (`life(f, seed, 30)`, `faceAt(f, { fps: 30 })`, `bodyAt(f, { fps: 30 })`, `mouthFreq(30)`), karena bawaan pustaka masih 60 demi video lama.
- **Tidak ada momen diam > 1 dtk**, baik gambar, kamera, maupun suara.
- **Subtitle pop 1–3 kata** di ±68–72% tinggi layar, kata kunci kuning (detail di `gaya-sinematik.md` §5).
- Watermark kecil di pojok kiri atas.
- **Topik sensitif/nyata**: bahasa faktual ("diduga", "menurut laporan").
