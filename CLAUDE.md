# Panduan Produksi YouTube Shorts — PZClip

Bahasa komunikasi: **Bahasa Indonesia**. Format standar semua video baru: **`1080×1920`, `30 fps`, durasi 60–100 detik (target 60–95; komedi 60–65, panduan 85–95, misteri 95–100)**, cerita/durasi/tempo/intonasi/narator = **[`rules/standar-cerita.md`](./rules/standar-cerita.md)**, visual **Gaya Utama "Tank Doormat"**: satu dunia 3D yang dijelajahi kamera terbang, cahaya golden hour bergaya GI, aset stylized ber-bevel bertekstur lukis, tokoh default gaya "Hacker Gagal" (`drawRetro`/`RetroCard`), narasi cepat, musik terus + SFX padat.
Acuan emas: video tank Churchill ARK "the doormat" (1,2 jt tayangan), diukur frame demi frame di **[`rules/gaya-sinematik.md`](./rules/gaya-sinematik.md)**. Acuan implementasi kode: klip uji **[`src/videos/uji-acuan/`](./src/videos/uji-acuan/)** → [`uji-gaya-acuan-30fps.mp4`](https://github.com/Hapidzfadli/pzclip-video/blob/main/uji-gaya-acuan-30fps.mp4) (alam lengkap, narasi `dodi`, linimasa sinkron kata; `rules/gaya-sinematik.md` §9). Suara & render selalu di Colab T4 (`rules/render-colab.md` §1b). Video lama (Kereta Pasir, Kotak Komputer, Sawah Tikus, Hacker Gagal, dll.) = arsip teknik, tidak diubah.

> **Satuan waktu = detik.** Semua batas di `rules/` ditulis dalam detik, angka frame dalam kurung dihitung pada `30 fps` (video baru sejak 8 Des 2026; video 60 fps sebelumnya tidak diubah). Di kode pakai `sec()`, `t30()`, `mouthFreq()` dari `src/engine/fps.ts`.

Seluruh aturan produksi disusun modular di folder **`rules/`**:

- [`rules/standar-cerita.md`](./rules/standar-cerita.md) — **STANDAR CERITA (9 Des 2026, menggantikan angka narasi/durasi tank)**: acuan 3 audio pengguna; 3 format (komedi eskalasi 60–65 dtk, panduan masalah→solusi 85–95 dtk, misteri→sains 95–100 dtk), tempo 130–150 kata/menit, jeda 0,2–0,55 dtk, intonasi per fungsi kalimat, hook, kerangka naskah, checklist QA.

- [`rules/README.md`](./rules/README.md) — **Standar Inti 12 syarat acuan tank (berlaku 8 Des 2026)**, alur produksi, aturan retensi Shorts (hook & alur cerita → `standar-cerita.md`).
- [`rules/visual-style.md`](./rules/visual-style.md) — **Cahaya golden hour + GI bake Blender**, aset ber-bevel, tekstur lukis, pasca-proses (`CinePost` DoF, N8AO, fog, motion blur), pipeline Blender → `.glb`.
- [`rules/gaya-sinematik.md`](./rules/gaya-sinematik.md) — **STANDAR UTAMA: acuan video tank "doormat" (1,2 jt views)**, angka ukur + resep visual: kamera terbang terus di satu dunia, fly-through tanpa potongan, miring terkendali ±8–15°, guncangan hanya saat benturan, motion blur, efek air/lumpur/debu, golden hour, tokoh 2.5D, subtitle pop 1–3 kata + aksen kuning, frame 0 in medias res, gag teks diegetik, grading per babak, musik terus + SFX ±1/dtk, narasi cepat.
- [`rules/camera.md`](./rules/camera.md) — Kamera terbang fly-through per klausa narasi, banking ±8–15° (0° saat diam/close-up), guncangan hanya saat benturan, motion blur, posisi & ukuran tokoh.
- [`rules/character-action.md`](./rules/character-action.md) — **Tokoh DEFAULT gaya "Hacker Gagal"** (`src/characters/` `drawRetro`/`RetroCard`: 4 tampak, 9 ekspresi, sisi cahaya, `faceAt`/`bodyAt`/`lipSync`; hewan `hewan2d.tsx`); `tokoh2d.tsx` (Dimas Genteng) = arsip; bukan kapsul 3D, bukan sprite; gerakan hidup, animasi toon, aksi fisik nyata.
- [`rules/audio-voice.md`](./rules/audio-voice.md) — Narator utama = suara pribadi pengguna (klon via `tambah_suara.py`; `dodi` default sampai terdaftar, lalu cadangan) + `ara`, 130–150 kata/menit, musik terus dengan ducking ringan, SFX padat ±1/dtk, `FPS = 30`, `-14 LUFS`.
- [`rules/dunia-toon-kit.md`](./rules/dunia-toon-kit.md) — **Gaya dunia toon tanpa garis + kit CC0 (Quaternius)** untuk cerita fiksi/alam: alur kerja bertahap, skala nyata, kamera zoom makhluk kecil, bug yang pernah terjadi. Acuan teknik (bukan hook): **[`src/videos/sawah-tikus/`](./src/videos/sawah-tikus/)** → [`exports/sawah-tikus-60fps-v1.mp4`](https://github.com/Hapidzfadli/pzclip-video/blob/main/sawah-tikus-60fps-v1.mp4).
- [`rules/narasi-gimana-kalo.md`](./rules/narasi-gimana-kalo.md) — **Format A "Gimana kalo…"** (rincian komedi eskalasi; angka utama di `standar-cerita.md`): "HowCome" (hanya gaya; eksperimen pikiran berantai, orang kedua, kalimat 6–7 kata) + **voiceover halus** (`vo_halus.py`, emosi `halus`), tanpa meniru suara orang tertentu.
- [`rules/dunia-rame-modern.md`](./rules/dunia-rame-modern.md) — **DUNIA RAMAI & MODERN (12 Des 2026)**: 3 lapis tiap frame, ≥ 8–10 benda di sekitar tokoh, latar hidup (warga lewat, motor matic, ayam, jemuran, spanduk), properti Indonesia masa kini ber-bevel (rumah minimalis, mobil Kenney, tiang + kabel, warung, galon, kursi plastik, AC), cakrawala terisi; **pemandangan alam wajib** (tanah bergelombang bertekstur rumput, rumput & bunga bergoyang, pohon kelapa/pisang/palem BlenderKit, bukit berhutan, pegunungan berkabut biru — `<Pemandangan>`); kit kode [`src/kits/kampung-modern/`](./src/kits/kampung-modern/) + lembar QA `QaKampungModern`.
- [`rules/asset-blendkit.md`](./rules/asset-blendkit.md) — **Standar aset Blendkit (BlenderKit) trending**: mobil, bangunan, rel, alam, tekstur PBR & langit; pipeline `scripts/kit/blendkit_standar.py` + Blender (`standarkan_aset.py`), skala nyata, anggaran segitiga/tekstur, API key di luar repo.
- [`rules/render-colab.md`](./rules/render-colab.md) — QA lembar kontak still & MP4 (`30 fps`), aktivasi GPU NVIDIA Colab T4 (`scripts/render/colab_setup_gpu.sh`), & optimasi render.

## Peta Cepat Kode

| Folder | Tanggung Jawab |
|---|---|
| `src/engine/` | Inti 3D (`fx.tsx` + `ImpactBurst`/`DustBurst`/`DebrisBurst`/`ComicVfx`/`ScreenCallout`/`WorldCallout3D`, `postprocess.tsx` HDRI per mood + N8AO + DoF, `glbLoader` `KitProvider`/`InstancedKit`/`AnimatedGlb` 60 fps Draco/Meshopt, `ui/Subtitle` keyword highlight + spring pop) |
| `src/camera/` | `CameraRig` (`roll` ±20°), kamera freestyle (`freestyle.ts`), helper sinematik (`cinemaShots.tsx`) |
| `src/style/` | `pbrMat` (`normalMap`, `roughnessMap`, `aoMap`, UV repeat, `usePbrTextures`) & `retroMat`, `RetroSky`, tekstur kanvas (`textures.ts`), perabot & properti |
| `src/characters/` | `drawRetro` (4 arah + 9 ekspresi), `faceLife` (`faceAt`/`lipSync`), `bodyLife` (`bodyAt`), `CharacterCard` (`BeanCard` / `RetroCard` `contactShadow` lembut + `RetroInHand`), `retroMotion` (`act()`, `idleAlive()`, pegas & gerak sekunder) |
| `src/kits/` & `docs/` | **Kit kampung modern** (`kampung-modern/`: properti ber-bevel, rumah minimalis, mobil Kenney, latar hidup, `KampungModern`, QA `QaKampungModern`), katalog & QA skala aset CC0 60 fps (`KitCatalog.tsx`), daftar inventaris & pemakaian lengkap: [`docs/KIT_CATALOG.md`](./docs/KIT_CATALOG.md) |
| `src/videos/` | Modul mandiri per video (semua video lama = arsip teknik; gaya acuan ada di `rules/gaya-sinematik.md`) |
| `public/` | Aset siap pakai: `models/kit/` (162 model 3D 6 kategori), `hdri/` (6 HDRI Poly Haven CC0), `textures/pbr/` (10 set PBR), `sfx/` (54 SFX prosedural + 18 foley Kenney CC0), `draco/` |
| `blender/` | Helper bersama (`common/helpers.py`) & skrip pembangunan dunia 3D PBR per video |
| `scripts/` | Pipeline audio (`audio/sfx_engine.py` + `vo_polish()`, `audio/sfx_kit.py` -> `public/sfx/`, `voice_vox.py`, `build_<slug>.py`), naskah (`naskah/`), & skrip render (`render/`) |
| `exports/` | Video MP4 final & lembar QA (`exports/qa/`, termasuk `exports/qa/kit-catalog-qa.jpg`) |

## Ringkasan Aturan Emas (Gaya Utama "Tank Doormat")
0. **Hook**: frame 0 aksi sudah terjadi + kamera bergerak; kalimat pertama = fakta bertabrakan / aturan aneh / proyek langsung jalan (`standar-cerita.md` §7), bukan lagi "Pria ini…"; fakta nyata terverifikasi.
1. **Alur cerita per format** (`standar-cerita.md` §5): komedi eskalasi, panduan masalah→solusi ("Tapi… Jadi…"), misteri→sains; tiap kalimat membuka pertanyaan berikutnya. Narator standar 130–150 kata/menit, jeda 0,2–0,55 dtk, intonasi per fungsi kalimat.
2. **Kamera terbang di satu dunia**: shot 3–10 dtk, gerak berganti tiap klausa, fly-through antar lokasi, banking ±8–15°, guncangan hanya saat benturan, motion blur, DoF.
3. **Cahaya golden hour bergaya GI**: satu matahari rendah, bayangan panjang, sisi bayangan berwarna, AO tebal, kabut atmosfer, grading per babak; GI set statis di-bake di Blender.
4. **Aset, tekstur & dunia ramai-modern**: stylized ber-bevel, tekstur lukis, basah mengilap, vegetasi kartu alfa, skala nyata; dunia padat 3 lapis (≥ 8–10 benda di sekitar tokoh, cakrawala terisi), latar hidup (warga, motor, ayam, jemuran) dan properti Indonesia modern dari kit `src/kits/kampung-modern/` — tanpa balok polos dekat kamera (`rules/dunia-rame-modern.md`).
5. **Tokoh default gaya "Hacker Gagal"** (`drawRetro`/`RetroCard`, 4 tampak + 9 ekspresi + sisi cahaya): ciri khas per tokoh lewat data `p`, selalu hidup (kedip, napas, lip-sync), bayangan kontak, utuh di bingkai tiap detik. Bukan kapsul 3D, bukan sprite. **Aksi sinkron narasi**: tindakan yang diucapkan dikerjakan tokoh dengan alat, kontak tepat di kata kerja (kolom `aksi` di naskah → `aksiAt()`; `rules/character-action.md` §5).
6. **Efek fisik**: air/lumpur/debu/puing dengan antisipasi → lontar → pantul → diam, tepat di frame benturan bersama guncangan & SFX.
7. **Subtitle & teks**: pop 1–3 kata di ±70% tinggi layar, aksen kuning memudar; minimal satu gag teks diegetik; watermark kecil kiri atas.
8. **Audio**: musik terus + ducking ringan, SFX ±1/dtk, whoosh kamera, VoxCPM2 Whisper ≥ 0,95, `-14 LUFS`.
9. **Durasi & QA**: 60–100 dtk (≤ 3.000 frame; target 60–95), checklist narasi `standar-cerita.md` §10, lembar kontak + optical flow, render Colab T4 (`colab_setup_gpu.sh`, `--gl=angle-egl`), MP4 `1080×1920` `30 fps` `< 100 MB`, `colab stop`.
