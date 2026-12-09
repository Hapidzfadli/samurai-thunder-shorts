# Panduan Produksi YouTube Shorts — PZClip

Bahasa komunikasi: **Bahasa Indonesia**. Format standar semua video baru: **`1080×1920`, `30 fps`, maksimal 50 detik (target 30–45)**, **Gaya Utama "Tank Doormat"**: satu dunia 3D yang dijelajahi kamera terbang, cahaya golden hour bergaya GI, aset stylized ber-bevel bertekstur lukis, tokoh ilustrasi 2D dari kode (gaya "bocah hacker", `tokoh2d.tsx`), narasi cepat, musik terus + SFX padat.
Acuan emas: video tank Churchill ARK "the doormat" (1,2 jt tayangan), diukur frame demi frame di **[`rules/gaya-sinematik.md`](./rules/gaya-sinematik.md)**. Acuan implementasi kode: klip uji **[`src/videos/uji-acuan/`](./src/videos/uji-acuan/)** → `exports/uji-gaya-acuan-30fps.mp4` (alam lengkap, narasi `dodi`, linimasa sinkron kata; `rules/gaya-sinematik.md` §9). Suara & render selalu di Colab T4 (`rules/render-colab.md` §1b). Video lama (Kereta Pasir, Kotak Komputer, Sawah Tikus, Hacker Gagal, dll.) = arsip teknik, tidak diubah.

> **Satuan waktu = detik.** Semua batas di `rules/` ditulis dalam detik, angka frame dalam kurung dihitung pada `30 fps` (video baru sejak 8 Des 2026; video 60 fps sebelumnya tidak diubah). Di kode pakai `sec()`, `t30()`, `mouthFreq()` dari `src/engine/fps.ts`.

Seluruh aturan produksi disusun modular di folder **`rules/`**:

- [`rules/README.md`](./rules/README.md) — **Standar Inti 12 syarat acuan tank (berlaku 8 Des 2026)**, hook in medias res, alur cerita 4 bagian, alur produksi, aturan retensi Shorts.
- [`rules/visual-style.md`](./rules/visual-style.md) — **Cahaya golden hour + GI bake Blender**, aset ber-bevel, tekstur lukis, pasca-proses (`CinePost` DoF, N8AO, fog, motion blur), pipeline Blender → `.glb`.
- [`rules/gaya-sinematik.md`](./rules/gaya-sinematik.md) — **STANDAR UTAMA: acuan video tank "doormat" (1,2 jt views)**, angka ukur + resep visual: kamera terbang terus di satu dunia, fly-through tanpa potongan, miring terkendali ±8–15°, guncangan hanya saat benturan, motion blur, efek air/lumpur/debu, golden hour, tokoh 2.5D, subtitle pop 1–3 kata + aksen kuning, frame 0 in medias res, gag teks diegetik, grading per babak, musik terus + SFX ±1/dtk, narasi cepat.
- [`rules/camera.md`](./rules/camera.md) — Kamera terbang fly-through per klausa narasi, banking ±8–15° (0° saat diam/close-up), guncangan hanya saat benturan, motion blur, posisi & ukuran tokoh.
- [`rules/character-action.md`](./rules/character-action.md) — **Tokoh ilustrasi 2D dari kode** (`src/videos/uji-acuan/tokoh2d.tsx` `Kapsul` + `hewan2d.tsx`, contoh pemeran `src/videos/dimas-genteng/cast.ts`, lembar `LembarDimasGenteng`); bukan kapsul 3D, bukan sprite; gerakan hidup, animasi toon, aksi fisik nyata.
- [`rules/audio-voice.md`](./rules/audio-voice.md) — Narator VoxCPM2 (`dodi` + `ara`) ±170–180 kata/menit hampir tanpa jeda, musik terus dengan ducking ringan, SFX padat ±1/dtk, `FPS = 30`, `-14 LUFS`.
- [`rules/dunia-toon-kit.md`](./rules/dunia-toon-kit.md) — **Gaya dunia toon tanpa garis + kit CC0 (Quaternius)** untuk cerita fiksi/alam: alur kerja bertahap, skala nyata, kamera zoom makhluk kecil, bug yang pernah terjadi. Acuan teknik (bukan hook): **[`src/videos/sawah-tikus/`](./src/videos/sawah-tikus/)** → [`exports/sawah-tikus-60fps-v1.mp4`](./exports/sawah-tikus-60fps-v1.mp4).
- [`rules/narasi-gimana-kalo.md`](./rules/narasi-gimana-kalo.md) — **Gaya narasi "Gimana kalo…"** — acuan video berikutnya: "HowCome" (hanya gaya; eksperimen pikiran berantai, orang kedua, kalimat 6–7 kata, ±150 kata/mnt) + **voiceover halus** (`vo_halus.py`, emosi `halus`), tanpa meniru suara orang tertentu.
- [`rules/asset-blendkit.md`](./rules/asset-blendkit.md) — **Standar aset Blendkit (BlenderKit) trending**: mobil, bangunan, rel, alam, tekstur PBR & langit; pipeline `scripts/kit/blendkit_standar.py` + Blender (`standarkan_aset.py`), skala nyata, anggaran segitiga/tekstur, API key di luar repo.
- [`rules/render-colab.md`](./rules/render-colab.md) — **Standar render wajib `scripts/render/colab_render.sh`** (aktifkan driver NVIDIA bawaan Colab untuk Chromium + verifikasi GPU, batal bila jatuh ke CPU, konkurensi `min(vCPU,5)`, L4/T4), QA lembar kontak & optimasi render.

## Peta Cepat Kode

| Folder | Tanggung Jawab |
|---|---|
| `src/engine/` | Inti 3D (`fx.tsx` + `ImpactBurst`/`DustBurst`/`DebrisBurst`/`ComicVfx`/`ScreenCallout`/`WorldCallout3D`, `postprocess.tsx` HDRI per mood + N8AO + DoF, `glbLoader` `KitProvider`/`InstancedKit`/`AnimatedGlb` 60 fps Draco/Meshopt, `ui/Subtitle` keyword highlight + spring pop) |
| `src/camera/` | `CameraRig` (`roll` ±20°), kamera freestyle (`freestyle.ts`), helper sinematik (`cinemaShots.tsx`) |
| `src/style/` | `pbrMat` (`normalMap`, `roughnessMap`, `aoMap`, UV repeat, `usePbrTextures`) & `retroMat`, `RetroSky`, tekstur kanvas (`textures.ts`), perabot & properti |
| `src/characters/` | `drawRetro` (4 arah + 9 ekspresi), `faceLife` (`faceAt`/`lipSync`), `bodyLife` (`bodyAt`), `CharacterCard` (`BeanCard` / `RetroCard` `contactShadow` lembut + `RetroInHand`), `retroMotion` (`act()`, `idleAlive()`, pegas & gerak sekunder) |
| `src/kits/` & `docs/` | Katalog & QA skala aset CC0 60 fps (`KitCatalog.tsx`), daftar inventaris & pemakaian lengkap: [`docs/KIT_CATALOG.md`](./docs/KIT_CATALOG.md) |
| `src/videos/` | Modul mandiri per video (semua video lama = arsip teknik; gaya acuan ada di `rules/gaya-sinematik.md`) |
| `public/` | Aset siap pakai: `models/kit/` (162 model 3D 6 kategori), `hdri/` (6 HDRI Poly Haven CC0), `textures/pbr/` (10 set PBR), `sfx/` (54 SFX prosedural + 18 foley Kenney CC0), `draco/` |
| `blender/` | Helper bersama (`common/helpers.py`) & skrip pembangunan dunia 3D PBR per video |
| `scripts/` | Pipeline audio (`audio/sfx_engine.py` + `vo_polish()`, `audio/sfx_kit.py` -> `public/sfx/`, `voice_vox.py`, `build_<slug>.py`), naskah (`naskah/`), & skrip render (`render/`) |
| `exports/` | Video MP4 final & lembar QA (`exports/qa/`, termasuk `exports/qa/kit-catalog-qa.jpg`) |

## Ringkasan Aturan Emas (Gaya Utama "Tank Doormat")
0. **Hook in medias res**: frame 0 aksi absurd sudah terjadi + kamera bergerak, kalimat pertama "Pria ini [hal absurd]…", benturan pertama ≤ 1,3 dtk, kisah nyata terverifikasi.
1. **Alur 4 bagian**: hook → kenapa & bagaimana diperlihatkan di dunia → gag diegetik & eskalasi skala → payoff + callback. Narasi `dodi` cepat ±170–180 kata/menit, nyaris tanpa jeda.
2. **Kamera terbang di satu dunia**: shot 3–10 dtk, gerak berganti tiap klausa, fly-through antar lokasi, banking ±8–15°, guncangan hanya saat benturan, motion blur, DoF.
3. **Cahaya golden hour bergaya GI**: satu matahari rendah, bayangan panjang, sisi bayangan berwarna, AO tebal, kabut atmosfer, grading per babak; GI set statis di-bake di Blender.
4. **Aset & tekstur**: stylized ber-bevel, tekstur lukis, basah mengilap, vegetasi kartu alfa, dunia padat 3 lapis, skala nyata.
5. **Tokoh ilustrasi 2D dari kode** (gaya "bocah hacker", `tokoh2d.tsx`): ciri khas per tokoh lewat data `Soldier`, selalu hidup (kedip, napas, lip-sync), bayangan kontak, utuh di bingkai tiap detik. Bukan kapsul 3D, bukan sprite.
6. **Efek fisik**: air/lumpur/debu/puing dengan antisipasi → lontar → pantul → diam, tepat di frame benturan bersama guncangan & SFX.
7. **Subtitle & teks**: pop 1–3 kata di ±70% tinggi layar, aksen kuning memudar; minimal satu gag teks diegetik; watermark kecil kiri atas.
8. **Audio**: musik terus + ducking ringan, SFX ±1/dtk, whoosh kamera, VoxCPM2 Whisper ≥ 0,95, `-14 LUFS`.
9. **Durasi & QA**: ≤ 50 dtk (target 30–45), lembar kontak + optical flow, render Colab L4/T4 lewat `scripts/render/colab_render.sh` (GPU NVIDIA terverifikasi, `--gl=angle-egl`), MP4 `1080×1920` `30 fps` `< 100 MB`, `colab stop`.
