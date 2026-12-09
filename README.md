# PZClip — Studio Produksi YouTube Shorts 3D Retro

Repositori produksi video YouTube Shorts vertikal (`1080×1920`, `60 fps` untuk video baru) bergaya **Retro 3D satu-shot** menggunakan **Remotion**, **Three.js / React Three Fiber**, **Blender 4.x (`.glb`)**, dan **VoxCPM2**.

## Video Final Tersimpan

| Video | Komposisi | Durasi | File Final | Lembar QA |
|---|---|---:|---|---|
| **KOTAK KOMPUTER ITU BERSIN** *(kirim paket diri sendiri)* | `KotakKomputer` | 52,0 dtk (`1.560f`) | [`exports/kotak-komputer-satu-shot-v6.mp4`](https://github.com/Hapidzfadli/samurai-thunder-shorts/releases/download/video-kotak-komputer-satu-shot-v6/kotak-komputer-satu-shot-v6.mp4) | [`exports/qa/kotak-komputer-v6-qa.jpg`](./exports/qa/kotak-komputer-v6-qa.jpg) |
| **KABUR LEWAT LUBANG 15 CM** *(kabur dari penjara 34 detik)* | `LubangNasi` | 83,7 dtk (`2.510f`) | [`exports/lubang-nasi-15cm-34dtk-v5.mp4`](https://github.com/Hapidzfadli/samurai-thunder-shorts/releases/download/video-lubang-nasi-15cm-34dtk-v5/lubang-nasi-15cm-34dtk-v5.mp4) | [`exports/qa/lubang-nasi-v5-qa.jpg`](./exports/qa/lubang-nasi-v5-qa.jpg) |

---

## Struktur Repositori

```text
.
├── CLAUDE.md                        # Indeks cepat aturan produksi → rules/
├── rules/                           # Dokumentasi aturan produksi modular
│   ├── README.md                    #   Alur kerja wajib & retensi Shorts
│   ├── visual-style.md              #   Gaya Retro 3D & pipeline Blender GLB
│   ├── camera.md                    #   Aturan roll=0, satu-shot, freestyle + Steadicam
│   ├── character-action.md          #   Sistem karakter drawRetro, aksi fisik & lip-sync
│   ├── audio-voice.md               #   VoxCPM2 (dodi+ara), SFX & mastering -14 LUFS
│   └── render-colab.md              #   QA still/MP4 & render cepat Colab T4 GPU
│
├── src/
│   ├── index.ts                     # Entrypoint Remotion
│   ├── Root.tsx                     # Registrasi komposisi video & sheet acuan
│   ├── engine/                      # Core 3D engine (toon, primitives, postprocess, glbLoader, timing, UI)
│   ├── camera/                      # CameraRig (roll=0), freestyle + Steadicam, cinemaShots
│   ├── style/                       # retroMat, RetroSky, tekstur lukis, perabot & properti Retro
│   ├── characters/                  # drawRetro, CharacterCard (BeanCard/RetroCard/RetroInHand), retroMotion, sheets/
│   └── videos/                      # Modul mandiri per video
│       ├── kotak-komputer/          #   cast, inserts, world, sheets, previewLocations, data/
│       └── lubang-nasi/             #   cast, props, world, sheets, previewScenes, previewBlender, data/
│
├── blender/                         # Skrip arsitektur dunia 3D Blender → GLB
│   ├── common/helpers.py            #   Helper koordinat Three.js↔Blender, box3/cyl3/sph3/bool_cut, material
│   └── lubang-nasi/                 #   Generator tekstur & pembangun dunia 8 zona terhubung
│
├── scripts/
│   ├── audio/                       #   sfx_engine.py, voice_vox.py, build_kotak_komputer.py, build_lubang_nasi.py
│   ├── naskah/                      #   Naskah JSON per video
│   └── render/                      #   colab_setup_gpu.sh, colab_reattach.py, render_lokal.sh
│
├── colab/render_remotion.ipynb      # Notebook render otomatis Google Colab T4 GPU
├── voices/                          # pengisi_suara.json + 5 suara referensi bersih (dodi, ara, nadia, butini)
├── public/                          # Aset statis aktif (audio master MP3 & model GLB)
└── exports/                         # Hasil video final MP4 + lembar kontak QA
```

---

## Panduan Cepat

### 1. Verifikasi Tipe & Pratinjau Lokal
```bash
npm install
npm run typecheck      # cek TypeScript (0 error)
npm run studio         # buka Remotion Studio
npm run still:lubang   # uji still cepat Lubang Nasi
npm run still:kotak    # uji still cepat Kotak Komputer
```

### 2. Bangun Dunia Blender → GLB (Contoh: Lubang Nasi)
```bash
python3 blender/lubang-nasi/textures.py
blender -b -noaudio --python blender/lubang-nasi/build_world.py -- public/models/lubang_nasi_world.glb
```

### 3. Produksi Suara & Audio Master
```bash
# 1. Buat suara dialog & narasi (VoxCPM2 + Whisper alignment)
.venv/bin/python scripts/audio/voice_vox.py scripts/naskah/lubang_nasi.json lubang_nasi

# 2. Mix SFX sinkron + musik ducking (-14 LUFS) + timing JSON
python3 scripts/audio/build_lubang_nasi.py
```

### 4. Render Final Cepat di Google Colab T4 GPU
Gunakan [`colab/render_remotion.ipynb`](./colab/render_remotion.ipynb) atau lewat CLI:
```bash
# Wajib aktifkan NVIDIA EGL/Vulkan ICD dulu di Colab T4!
bash scripts/render/colab_setup_gpu.sh

# Render GPU super cepat (350–470 frame/menit di T4)
npx remotion render src/index.ts LubangNasi out/silent.mp4 \
  --gl=angle-egl --concurrency=4 --muted --crf=18 --x264-preset=fast
```
Detail lengkap aturan produksi tersedia di [`rules/README.md`](./rules/README.md).
