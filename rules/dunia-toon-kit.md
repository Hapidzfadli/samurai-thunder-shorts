# Gaya Dunia Toon + Kit CC0 — acuan "Sawah Tikus"

Acuan: [`src/videos/sawah-tikus/`](../src/videos/sawah-tikus/) → [`exports/sawah-tikus-60fps-v1.mp4`](https://github.com/Hapidzfadli/samurai-thunder-shorts/releases/download/video-sawah-tikus-60fps-v1/sawah-tikus-60fps-v1.mp4) (57,5 dtk, 60 fps, -14,3 LUFS, QA: `exports/qa/sawah-tikus-qa.jpg`).
Acuan **teknik produksi** dunia toon + kit CC0 (bukan acuan hook: tayangan hanya ±1 rb dibanding Kotak Komputer ±30 rb; hook wajib mengikuti `README.md` bagian "Hook"). Alur cerita, kamera, karakter, audio & render mengikuti standar acuan tank di `README.md`, `camera.md`, `character-action.md`, `audio-voice.md`, `render-colab.md`.

## 1. Alur kerja yang terbukti (urut, tiap tahap commit + push + kirim gambar)
1. Pemeran + properti → `Sheet…` (still) → persetujuan.
2. Latar lebih dulu (`latar.tsx`), pratinjau 6 shot → persetujuan.
3. Naskah JSON → `build_<slug>.py` (timing sementara 0,34 dtk/kata) → adegan lengkap + pratinjau 18 still (`Pratinjau<Slug>`, `prev*.sh`) → perbaiki sendiri berulang sampai sesuai.
4. Suara VoxCPM2 di Colab T4 → `build_<slug>.py` lagi (mix penuh + `timing.json` asli, 60–100 dtk) → pratinjau ulang.
5. Render Colab T4 → mux → QA 18 frame dari MP4 → `colab stop`.

## 2. Dunia toon (tanpa garis tepi)
- Dunia 3D **tanpa line art**: bungkus isi dengan `<OutlineCtx.Provider value={false}>` (`src/engine/primitives.tsx`); `CinePost` `ink.strength: 0`. Karakter `drawRetro` boleh tetap berkontur.
- Palet alami berkabut (bukan jenuh): langit `RetroSky` mood `kabut`/`malamKabut`, kabut warna hangat, matahari kontra-cahaya rendah, bayangan lembut, kontras ≈1,05 & saturasi ≈1,12. Mood per adegan (senja/malam/siang) lewat `MOODS`; adegan analogi **wajib kontras terang** (mood `siang`).
- **Pakai kit CC0, jangan memodelkan ulang**: Katalog terpadu 6 kategori (`city/`, `interior/`, `vehicles/`, `food/`, `animals/`, `nature/`) tersedia di `public/models/kit/` (`manifest.json`, `LICENSE_CC0.txt`; rincian & panduan lengkap di [`docs/KIT_CATALOG.md`](../docs/KIT_CATALOG.md) dan QA visual `KitCatalog` → `exports/qa/kit-catalog-qa.jpg`). Muat **sekali** lewat `KitProvider` + `KitAsset` / `InstancedKit` / `AnimatedGlb` (`DRACOLoader` + `MeshoptDecoder` deterministik 60 fps, satu `delayRender`). Catatan hewan beranimasi (`animals/*.glb`): gunakan `recommendedScale` dari `manifest.json`; aset `nature/*.gltf` lama dipertahankan demi kompatibilitas `SawahTikus`. **Jangan** `useGlbScene` per instance. Sebar aset massal lewat `InstancedKit` / `far()`.
- Tanaman massal (padi) = `InstancedMesh` tuft multi-bilah tipis + gradient 4 langkah; sisakan **jalur pematang depan** dipangkas (skala-Y 0,09–0,28) agar tokoh & hewan terlihat.

## 3. Skala & kamera (pelajaran keras)
- **Skala nyata dulu**: tokoh 1,85 satuan = 1,7 m → tikus ≈ 0,22–0,3 satuan, burung hantu ≈ 0,8 satuan. Jangan membesarkan makhluk kecil agar "terlihat"; **gunakan kamera** (rendah setinggi tanah, dolly dekat, fov sempit) untuk menonjolkannya. Shot lebar: ratusan titik kecil, bukan tikus raksasa.
- Pastikan setiap shot punya subjek yang terbaca di frame pratinjau (cek lembar 18 still); posisikan kamera dan target di sisi yang sama dengan aksinya.
- Hewan/properti kecil tetap harus berada di atas tanah yang terlihat (cek ketinggian lantai adegan), bukan di dalam rumpun yang tidak dipangkas.

## 4. Bug yang sudah pernah terjadi
- `rng` LCG dengan seed kecil memberi nilai pertama ≈ 0 → semua objek menumpuk di satu tepi. **Selalu buang 3 nilai pertama** (`r(); r(); r();`) dan kalikan seed (`seed*7919+17`).
- Lembar kontak `Read` men-cache gambar per path: salin ke nama baru sebelum membuka ulang.
- Loop tunggu pakai `until [ -f ... ]` / Monitor, bukan rangkaian `sleep`.

## 5. Suara & Colab (ringkas, lihat `audio-voice.md` / `render-colab.md`)
- Naskah `scripts/naskah/<slug>.json`; slug file pakai `_`, folder video pakai `-` (output `voice.json` jatuh ke `src/videos/<slug-dengan-->/data/` hanya bila foldernya ada: buat dulu `data/` di runtime).
- Runtime Colab baru **selalu** butuh host baru di allowlist (`update_environment`, nama host terbaca dari galat 403 saat `upload`); runtime yang menghilang dari server harus dibuat ulang. Jalankan proses panjang dengan `subprocess.Popen(..., start_new_session=True)` agar `exec` tidak menggantung.
- Bundel render Colab: `src public package*.json remotion.config.ts tsconfig.json scripts/render/colab_setup_gpu.sh` (tanpa `*.wav`), `npm ci`, `colab_setup_gpu.sh`, `--gl=angle-egl --concurrency=$(nproc)`.
