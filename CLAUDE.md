# Panduan Produksi YouTube Shorts — PZClip

Bahasa komunikasi: **Bahasa Indonesia**. Format standar: **`1080×1920`, `60 fps`** (video baru; Kotak Komputer & Lubang Nasi lama tetap `30 fps`), gaya **Retro 3D satu-shot**.

> **Satuan waktu = detik.** Semua batas di `rules/` ditulis dalam detik, angka frame dalam kurung dihitung pada `60 fps`. Di kode pakai `sec()`, `t30()`, `mouthFreq()` dari `src/engine/fps.ts`.

Seluruh aturan produksi kini disusun modular di folder **`rules/`**:

- [`rules/README.md`](./rules/README.md) — Alur kerja wajib (riset → persetujuan → naskah/audio → dunia 3D → QA → render) & aturan retensi Shorts.
- [`rules/visual-style.md`](./rules/visual-style.md) — Standar gaya Retro (`retroMat`, `RetroSky`, pencahayaan, watermark) & pipeline Blender → `.glb`.
- [`rules/camera.md`](./rules/camera.md) — Aturan keras `roll = 0`, dunia tunggal tanpa cut, kamera freestyle + Steadicam, dan dissolve dinding halus.
- [`rules/character-action.md`](./rules/character-action.md) — Mesin karakter `drawRetro`/`RetroCard`, pustaka gerakan `retroMotion`, hukum aksi fisik masuk akal, & lip-sync.
- [`rules/audio-voice.md`](./rules/audio-voice.md) — Pengisi suara standar VoxCPM2 (`dodi` + `ara`), SFX sinkron (`sfx_engine.py`), & mastering `-14 LUFS`.
- [`rules/render-colab.md`](./rules/render-colab.md) — QA lembar kontak still & MP4, aktivasi GPU NVIDIA Colab T4 (`scripts/render/colab_setup_gpu.sh`), & optimasi render.

## Peta Cepat Kode

| Folder | Tanggung Jawab |
|---|---|
| `src/engine/` | Inti 3D (`toon`, `primitives`, `postprocess`, `glbLoader`, `timing`, `fps`, `ui/Watermark`, `ui/Subtitle`) |
| `src/camera/` | `CameraRig` (`roll = 0`), kamera freestyle + Steadicam (`freestyle.ts`), helper sinematik (`cinemaShots.tsx`) |
| `src/style/` | `retroMat`, `RetroSky`, tekstur kanvas (`textures.ts`), perabot (`furniture.tsx`), properti Retro (`props.tsx`) |
| `src/characters/` | `drawRetro`, `CharacterCard` (`BeanCard`/`RetroCard`/`RetroInHand`), `retroMotion`, lembar acuan (`sheets/`) |
| `src/videos/` | Modul mandiri per video (`kotak-komputer/`, `lubang-nasi/`) beserta data timing & suara |
| `blender/` | Helper bersama (`common/helpers.py`) & skrip pembangunan dunia 3D per video |
| `scripts/` | Pipeline audio (`audio/`), naskah (`naskah/`), & skrip render Colab/lokal (`render/`) |
| `exports/` | Video MP4 final & lembar QA (`exports/qa/`) |

## Ringkasan Aturan Emas
1. **Gaya Retro 3D + Dunia Terhubung**: `drawRetro` (`res={2}`) + `retroMat` + `RetroSky` + arsitektur Blender GLB menyatu.
2. **Kamera `roll = 0` & Freestyle Halus**: tidak pernah miring; gunakan double-smoothed curve + Steadicam breathing + dissolve dinding (nol *pop*).
3. **Aksi Fisik Nyata**: semua benda penting 3D terpisah di tangan (`RetroInHand`), serah-terima halus (tidak dilempar), lip-sync sinkron kata, karakter selalu `life()`.
4. **Suara Standar**: VoxCPM2 kalimat utuh memakai **`dodi`** (narator/pria) + **`ara`** (wanita), SFX sinkron, musik ducking `-14 LUFS`.
5. **Durasi ≤ 60 dtk & Hook 3 Detik**: video maksimal 1 menit; detik 0–3 (frame `0–180` @60 fps) wajib berisi aksi + gerak kamera + judul anomali yang langsung memikat.
6. **Animasi Dasar & Gesit**: setiap tokoh bisa jalan dari segala arah (termasuk diagonal), lari, berbalik, jongkok, lompat, duduk & berdiri lagi — dengan tempo cepat (lihat `rules/character-action.md` §2–3).
7. **Dunia 3D Lengkap & Ramai**: dunia utuh tanpa ruang hampa, penuh figuran, properti, dan gerak lingkungan, sehingga kamera bebas menelusuri (lihat `rules/visual-style.md` §3).
8. **QA Ketat & Render Colab T4 GPU**: cek lembar kontak still lokal & MP4 final; di Colab wajib `bash scripts/render/colab_setup_gpu.sh` + `--gl=angle-egl --concurrency=4`, lalu `colab stop`.
