# Panduan Produksi YouTube Shorts — PZClip

Bahasa komunikasi: **Bahasa Indonesia**. Format standar video baru: **`1080×1920`, `60 fps`** (arsip Kotak Komputer, Lubang Nasi & Kursi Balon tetap `30 fps`), gaya **Retro 3D satu-shot**.

> **Satuan waktu = detik.** Semua batas di `rules/` ditulis dalam detik, angka frame dalam kurung dihitung pada `60 fps`. Di kode pakai `sec()`, `t30()`, `mouthFreq()` dari `src/engine/fps.ts`.

Seluruh aturan produksi kini disusun modular di folder **`rules/`**:

- [`rules/README.md`](./rules/README.md) — Alur kerja wajib (riset → persetujuan → naskah/audio → dunia 3D → QA → render) & aturan retensi Shorts.
- [`rules/visual-style.md`](./rules/visual-style.md) — Standar gaya Retro (`retroMat`, `RetroSky`, pencahayaan, watermark) & pipeline Blender → `.glb`.
- [`rules/camera.md`](./rules/camera.md) — Aturan keras `roll = 0`, dunia tunggal tanpa cut, kamera freestyle + Steadicam (kalibrasi 60 fps), dan dissolve dinding halus.
- [`rules/character-action.md`](./rules/character-action.md) — Mesin karakter `drawRetro`/`RetroCard` (lengkap 4 arah + 3/4 + 9 ekspresi), pustaka gerakan `retroMotion`, hukum aksi fisik masuk akal, & lip-sync.
- [`rules/audio-voice.md`](./rules/audio-voice.md) — Pengisi suara standar VoxCPM2 (`dodi` + `ara`), SFX sinkron (`sfx_engine.py`, default `FPS = 60`), & mastering `-14 LUFS`.
- [`rules/render-colab.md`](./rules/render-colab.md) — QA lembar kontak still & MP4 (`60 fps`), aktivasi GPU NVIDIA Colab T4 (`scripts/render/colab_setup_gpu.sh`), & optimasi render.

## Peta Cepat Kode

| Folder | Tanggung Jawab |
|---|---|
| `src/engine/` | Inti 3D (`toon`, `primitives`, `postprocess`, `glbLoader`, `timing`, `fps`, `ui/Watermark`, `ui/Subtitle`) |
| `src/camera/` | `CameraRig` (`roll = 0`), kamera freestyle + Steadicam (`freestyle.ts`), helper sinematik (`cinemaShots.tsx`) |
| `src/style/` | `retroMat`, `RetroSky`, tekstur kanvas (`textures.ts`), perabot (`furniture.tsx`), properti Retro (`props.tsx`) |
| `src/characters/` | `drawRetro` (4 arah + 9 ekspresi), `CharacterCard` (`BeanCard`/`RetroCard`/`RetroInHand`), `retroMotion`, lembar acuan (`sheets/`) |
| `src/videos/` | Modul mandiri per video (`kotak-komputer/`, `lubang-nasi/`, `kursi-balon/`) beserta data timing & suara |
| `blender/` | Helper bersama (`common/helpers.py`) & skrip pembangunan dunia 3D per video |
| `scripts/` | Pipeline audio (`audio/`), naskah (`naskah/`), & skrip render Colab/lokal (`render/`) |
| `exports/` | Video MP4 final & lembar QA (`exports/qa/`) |

## Ringkasan Aturan Emas
1. **Gaya Retro 3D + Dunia Terhubung (60 fps)**: `drawRetro` (`res={2}`, 4 arah + 9 ekspresi) + `retroMat` + `RetroSky` + arsitektur Blender GLB menyatu; semua video baru wajib **`60 fps`** memakai `src/engine/fps.ts`.
2. **Kamera `roll = 0` & Freestyle Halus**: tidak pernah miring; gunakan double-smoothed curve (`t30(frame)` atau radius 14f @60) + Steadicam breathing + dissolve dinding (nol *pop*).
3. **Aksi Fisik Nyata**: semua benda penting 3D terpisah di tangan (`RetroInHand`), serah-terima halus (tidak dilempar), lip-sync sinkron kata (`mouthFreq()`), karakter selalu `life(f, seed, 60)`.
4. **Suara Standar**: VoxCPM2 kalimat utuh memakai **`dodi`** (narator/pria) + **`ara`** (wanita), SFX sinkron, musik ducking `-14 LUFS`, `timing.json` berformat `fps: 60`.
5. **Durasi ≤ 60 dtk & Hook 3 Detik**: video maksimal 1 menit; detik 0–3 (frame `0–180` @60 fps) wajib berisi aksi + gerak kamera + judul anomali yang langsung memikat.
6. **Animasi Dasar & Gesit**: setiap tokoh punya 4 arah + 3/4 + 9 ekspresi dan bisa jalan dari segala arah, lari, berbalik, jongkok, lompat, duduk & berdiri lagi — dengan tempo cepat (`rules/character-action.md` §2–3).
7. **Dunia 3D Lengkap & Ramai**: dunia utuh tanpa ruang hampa, penuh figuran, properti, dan gerak lingkungan, sehingga kamera bebas menelusuri (`rules/visual-style.md` §3).
8. **QA Ketat & Render Colab T4 GPU**: cek lembar kontak still lokal & MP4 final (`1080×1920`, `60 fps`, `< 100 MB`); di Colab wajib `bash scripts/render/colab_setup_gpu.sh` + `--gl=angle-egl --concurrency=$(nproc)`, lalu `colab stop`.
