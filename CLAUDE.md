# Panduan Produksi YouTube Shorts — PZClip

Bahasa komunikasi: **Bahasa Indonesia**. Format standar utama semua video baru: **`1080×1920`, `30 fps`, maksimal 50 detik, dunia 3D + karakter 2.5D, animasi toon**, **Gaya Utama "Kereta Pasir" (Hybrid PBR 3D + DoF Bokeh + Karakter 2D Bulat `faceCam` + Kaya Efek FX + Storytelling Visual Sinkron Narasi)**.  
Acuan emas utama: **[`src/videos/kereta-pasir/`](./src/videos/kereta-pasir/)** → [`exports/kereta-pasir-60fps-v1.mp4`](./exports/kereta-pasir-60fps-v1.mp4) *(arsip 30 fps lama: Kotak Komputer, Lubang Nasi & Kursi Balon tidak diubah)*.

> **Satuan waktu = detik.** Semua batas di `rules/` ditulis dalam detik, angka frame dalam kurung dihitung pada `30 fps` (video baru sejak 8 Des 2026; video 60 fps sebelumnya tidak diubah). Di kode pakai `sec()`, `t30()`, `mouthFreq()` dari `src/engine/fps.ts`.

Seluruh aturan produksi disusun modular di folder **`rules/`**:

- [`rules/README.md`](./rules/README.md) — **Standar Inti 12 syarat (berlaku 8 Des 2026)**, alur kerja wajib, **pola storytelling 5 babak & pembawaan narator gaya Kereta Pasir**, serta aturan retensi Shorts.
- [`rules/visual-style.md`](./rules/visual-style.md) — **Standar Utama Hybrid PBR 3D + DoF Bokeh Dinamis + Kaya Efek (`fx.tsx`)**, palet terkalibrasi, & pipeline Blender → `.glb`.
- [`rules/gaya-sinematik.md`](./rules/gaya-sinematik.md) — **Gaya sinematik acuan video tank "doormat" (1,2 jt views)**: kamera terbang terus di satu dunia, fly-through tanpa potongan, miring terkendali ±8–15°, guncangan hanya saat benturan, motion blur, efek air/lumpur/debu, golden hour, tokoh 2.5D, subtitle pop 1–3 kata + aksen kuning, frame 0 in medias res, gag teks diegetik, grading per babak, musik terus + SFX ±1/dtk, narasi cepat.
- [`rules/camera.md`](./rules/camera.md) — Miring kamera terkendali (bawaan `roll = 0`, ±8–15° saat terbang), kamera freestyle + Steadicam (basis 30 fps) yang mengikuti tiap klausa narasi, & variasi POV dramatis.
- [`rules/character-action.md`](./rules/character-action.md) — Mesin karakter `drawRetro`/`RetroCard` (`res={2}`, **wajib `faceCam: true` Y-dunia anti-gepeng**, 4 arah + 9 ekspresi), `retroMotion`, aksi fisik nyata, & lip-sync.
- [`rules/audio-voice.md`](./rules/audio-voice.md) — Narator VoxCPM2 (`dodi` multi-emosi + `ara`), **3-lapis spatial stereo SFX (`sfx_engine.py`, `FPS = 30` untuk video baru)**, jeda bedah `0,45 dtk`, & mastering `-14 LUFS`.
- [`rules/dunia-toon-kit.md`](./rules/dunia-toon-kit.md) — **Gaya dunia toon tanpa garis + kit CC0 (Quaternius)** untuk cerita fiksi/alam: alur kerja bertahap, skala nyata, kamera zoom makhluk kecil, bug yang pernah terjadi. Acuan teknik (bukan hook): **[`src/videos/sawah-tikus/`](./src/videos/sawah-tikus/)** → [`exports/sawah-tikus-60fps-v1.mp4`](./exports/sawah-tikus-60fps-v1.mp4).
- [`rules/narasi-gimana-kalo.md`](./rules/narasi-gimana-kalo.md) — **Gaya narasi "Gimana kalo…"** — acuan video berikutnya: "HowCome" (hanya gaya; eksperimen pikiran berantai, orang kedua, kalimat 6–7 kata, ±150 kata/mnt) + **voiceover halus** (`vo_halus.py`, emosi `halus`), tanpa meniru suara orang tertentu.
- [`rules/asset-blendkit.md`](./rules/asset-blendkit.md) — **Standar aset Blendkit (BlenderKit) trending**: mobil, bangunan, rel, alam, tekstur PBR & langit; pipeline `scripts/kit/blendkit_standar.py` + Blender (`standarkan_aset.py`), skala nyata, anggaran segitiga/tekstur, API key di luar repo.
- [`rules/render-colab.md`](./rules/render-colab.md) — QA lembar kontak still & MP4 (`30 fps`), aktivasi GPU NVIDIA Colab T4 (`scripts/render/colab_setup_gpu.sh`), & optimasi render.

## Peta Cepat Kode

| Folder | Tanggung Jawab |
|---|---|
| `src/engine/` | Inti 3D (`fx.tsx` + `ImpactBurst`/`DustBurst`/`DebrisBurst`/`ComicVfx`/`ScreenCallout`/`WorldCallout3D`, `postprocess.tsx` HDRI per mood + N8AO + DoF, `glbLoader` `KitProvider`/`InstancedKit`/`AnimatedGlb` 60 fps Draco/Meshopt, `ui/Subtitle` keyword highlight + spring pop) |
| `src/camera/` | `CameraRig` (`roll = 0`), kamera freestyle + Steadicam (`freestyle.ts`), helper sinematik (`cinemaShots.tsx`) |
| `src/style/` | `pbrMat` (`normalMap`, `roughnessMap`, `aoMap`, UV repeat, `usePbrTextures`) & `retroMat`, `RetroSky`, tekstur kanvas (`textures.ts`), perabot & properti |
| `src/characters/` | `drawRetro` (4 arah + 9 ekspresi), `faceLife` (`faceAt`/`lipSync`), `bodyLife` (`bodyAt`), `CharacterCard` (`BeanCard` / `RetroCard` `contactShadow` lembut + `RetroInHand`), `retroMotion` (`act()`, `idleAlive()`, pegas & gerak sekunder) |
| `src/kits/` & `docs/` | Katalog & QA skala aset CC0 60 fps (`KitCatalog.tsx`), daftar inventaris & pemakaian lengkap: [`docs/KIT_CATALOG.md`](./docs/KIT_CATALOG.md) |
| `src/videos/` | Modul mandiri per video — **acuan utama: `kereta-pasir/`** (60 fps, fakta/teknik) & **`sawah-tikus/`** (60 fps, fiksi toon + kit CC0) + arsip 30 fps (`kotak-komputer/`, `lubang-nasi/`, `kursi-balon/`) |
| `public/` | Aset siap pakai: `models/kit/` (162 model 3D 6 kategori), `hdri/` (6 HDRI Poly Haven CC0), `textures/pbr/` (10 set PBR), `sfx/` (54 SFX prosedural + 18 foley Kenney CC0), `draco/` |
| `blender/` | Helper bersama (`common/helpers.py`) & skrip pembangunan dunia 3D PBR per video |
| `scripts/` | Pipeline audio (`audio/sfx_engine.py` + `vo_polish()`, `audio/sfx_kit.py` -> `public/sfx/`, `voice_vox.py`, `build_<slug>.py`), naskah (`naskah/`), & skrip render (`render/`) |
| `exports/` | Video MP4 final & lembar QA (`exports/qa/`, termasuk `exports/qa/kit-catalog-qa.jpg`) |

## Ringkasan Aturan Emas (Gaya Utama "Kereta Pasir")
0. **Hook Gaya Kotak Komputer (acuan performa ±30 rb)**: tokoh manusia besar di frame 0 melakukan hal absurd pada dirinya sendiri, kalimat pertama "Pria ini [hal absurd]...", kisah nyata terverifikasi; lihat `rules/README.md`. Sawah Tikus hanya acuan teknik, bukan hook.
1. **Storytelling 5 Babak + Pembawaan Narator Keren**: Hook anomali detik 0 → Konflik/rival + *running gag* → Eskalasi 3 tahap (HUD progres + 4 mood cahaya) → *Pattern interrupt* analogi 3 dtk berlatar kontras terang → Klimaks payoff + *callback* punchline. Narasi pendek-mengalir (`dodi` multi-emosi `tegang`/`narasi`/`tegas`/`santai`) dengan 2 jeda bedah `0,45 dtk`.
2. **Visual Hybrid PBR + Bokeh Depth-of-Field + Kaya Efek (30 fps)**: Lingkungan & kendaraan memakai `pbrMat()` terkalibrasi + `<CinePost>` dengan **DoF bokeh dinamis (`focus: cam.look`)** + Bloom + N8AO + efek lengkap `src/engine/fx.tsx` (lampu 3 lapis `HeadlightRig`, cutaway Fresnel lokal `XRayCylinder`/`XRayBox`/`XRayPipe`, `SteamWipe` 3D, kipas percikan `SparkStream`, `RainStreaks`, asap/debu sprite radial lembut).
3. **Karakter 2D Bulat Anti-Gepeng & Aksi Fisik Nyata**: `RetroCard` (`res={2}`) wajib memakai **`faceCam: true`** (billboard Y-dunia sejati di `BeanCard`) pada adegan kamera diagonal/freestyle agar tidak pernah gepeng; lengkap 4 arah + 9 ekspresi, properti 3D nyata di tangan (`RetroInHand`), `life(f, seed, 30)`, dan lip-sync `talkAt(..., mouthFreq())`.
   **Gerakan hidup wajib (§2b `character-action.md`)**: tiap tokoh di layar memakai `faceAt` (mood, kelopak/alis kontinu, kedip alami, kepala berpegas) + `bodyAt` (berat badan, gestur, jalan berbobot) + `lipSync` dari timestamp kata; tokoh latar ikut hidup.
4. **Kamera Terbang Mengikuti Tiap Klausa Narasi (`rules/gaya-sinematik.md`)**: hampir tidak pernah diam, fly-through antar lokasi, miring terkendali ±8–15° saat terbang (0° saat diam/close-up), guncangan hanya saat benturan, motion blur; sudut dinamis kaya variasi (diagonal tinggi, makro 1 objek besar, rendah setinggi rel/lantai, aerial, close-up ekspresi) + Steadicam breathing + tremor fisik saat objek melesat/bergetar.
5. **Audio 3-Lapis Spatial Stereo (`-14 LUFS`)**: VoxCPM2 GPU (`VOX_FPS=30`, skor Whisper ≥ 0,95) + sub-bass hook detik 0 + sapuan stereo (`put_sweep`) & ruang stereo lebar (`bed_stereo`) + musik ducking.
6. **Durasi ≤ 50 dtk & Hook 3 Detik**: target 42–50 detik (`≤ 1.500 frame` @30 fps), pangkas naskah bila lebih (audio maks 1,1×); frame 0 langsung aksi utama + judul anomali + sub-bass punch tanpa intro/salam.
7. **Animasi Halus & Cahaya 4 Lapis**: pose & gerak toon berbasis 30 fps (video 60 fps lama: pose dihaluskan temporal), kamera dihaluskan per-shot (`evaluateCamShots`), transisi parameter pakai smoothstep; tiap adegan wajib cahaya key hangat rendah + rim dingin + fill dikurangi + bounce (lihat `rules/visual-style.md` §2b–2c, `camera.md` §3, `character-action.md` §3b). Jangan mengaku "diperhalus di Blender" bila Blender tidak tersedia.
8. **QA Ketat & Render Colab T4 GPU**: wajib cek lembar kontak still lokal & MP4 final (`1080×1920`, `30 fps`, `< 100 MB`); di Colab wajib `bash scripts/render/colab_setup_gpu.sh` + `--gl=angle-egl --concurrency=$(nproc)`, lalu `colab stop` (`0.00/hr`).
9. **Standar Inti 12 Syarat (`rules/README.md`)**: narasi ↔ adegan cocok per kata (±0,2 dtk), cahaya jelas & realistis, tekstur PBR ≥ 1024 px, latar ramai dengan properti halus (`RBox`/bevel), skala benda nyata terhadap tokoh, posisi tokoh terhadap kamera (≥ 40% tinggi layar, zona aman subtitle/HUD), animasi toon (antisipasi, squash & stretch, overshoot), aset Blender + Three.js, cerita relevan zaman sekarang, detail kecil yang hidup di tiap shot.
