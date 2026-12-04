# Aturan Produksi Video YouTube Shorts 3D Retro

Panduan standar produksi kanal **PZClip** (`1080×1920`, **`60 fps`** untuk semua video baru, Bahasa Indonesia).  
Acuan kualitas visual & pipeline:
- **Kotak Komputer v6** ([`src/videos/kotak-komputer/`](../src/videos/kotak-komputer/)) → [`exports/kotak-komputer-satu-shot-v6.mp4`](../exports/kotak-komputer-satu-shot-v6.mp4) *(arsip 30 fps)*
- **Lubang Nasi 15 CM v5** ([`src/videos/lubang-nasi/`](../src/videos/lubang-nasi/)) → [`exports/lubang-nasi-15cm-34dtk-v5.mp4`](../exports/lubang-nasi-15cm-34dtk-v5.mp4) *(arsip 30 fps)*
- **Kursi Balon 4.900 M v1** ([`src/videos/kursi-balon/`](../src/videos/kursi-balon/)) → [`exports/kursi-balon-4900m-v1.mp4`](../exports/kursi-balon-4900m-v1.mp4) *(arsip 30 fps, acuan karakter 4 arah + 9 ekspresi)*

## Daftar Aturan per Topik

| Modul | File | Cakupan |
|---|---|---|
| **Gaya Visual & Blender** | [`visual-style.md`](./visual-style.md) | `retroMat`, `RetroSky`, pencahayaan berarah, Blender → GLB, post-process, watermark |
| **Kamera & Komposisi** | [`camera.md`](./camera.md) | Wajib `roll=0`, dunia tunggal satu-shot, freestyle curve + Steadicam, dissolve dinding |
| **Karakter & Aksi** | [`character-action.md`](./character-action.md) | `drawRetro`, `BeanCard`, aksi fisik masuk akal, serah-terima, lip-sync, `retroMotion` |
| **Suara & Audio** | [`audio-voice.md`](./audio-voice.md) | VoxCPM2 (`dodi` + `ara`), Whisper alignment, SFX sinkron, musik ducking `-14 LUFS` |
| **QA & Render Colab** | [`render-colab.md`](./render-colab.md) | Lembar kontak QA still & MP4, render GPU T4 Colab (`angle-egl`), optimasi VRAM/kecepatan |

---

## Alur Produksi Wajib (Jangan Dilompati)

1. **Riset & Konsep** — verifikasi fakta, ciri visual tokoh, arsitektur lokasi, dan daftar properti per ruangan (tidak boleh ada ruangan kosong). Rancang dunia 3D **lengkap & ramai** yang bisa ditelusuri kamera (lihat `visual-style.md` §3).
2. **Persetujuan Awal (Satu Paket)** — ajukan sekaligus sebelum menulis adegan:
   - Lembar pemeran & ekspresi (`SheetPemeran<X>`) **plus lembar gerakan dasar** tiap tokoh utama (jalan 8 arah, lari, jongkok, lompat, duduk — lihat `character-action.md` §1),
   - Daftar properti & arsitektur latar,
   - Rancangan adegan lengkap dengan **daftar gerakan fisik (*action beats*)** dan storyboard/pergerakan kamera.
3. **Naskah & Audio Master** — tulis `scripts/naskah/<slug>.json`, hasilkan suara via `scripts/audio/voice_vox.py`, lalu mix SFX + musik + timing JSON lewat `scripts/audio/build_<slug>.py`.
4. **Bangun Dunia 3D** — bangun arsitektur Blender terhubung di `blender/<slug>/` → ekspor ke `public/models/<slug>_world.glb` (atau bangun ruang 3D Retro terhubung), lalu susun aktor & kamera di `src/videos/<slug>/`.
5. **QA Still Lokal (Perbaiki Sendiri)** — render lembar kontak `Pratinjau<X>` (18–24 frame kunci, `--scale=0.5`, `--gl=swangle`), cek semua kekurangan (tokoh terpotong, tiang menghalangi, gerakan terasa melayang/dilempar, dinding *pop*), perbaiki langsung, lalu verifikasi ulang.
6. **Render Final di Google Colab T4 GPU** — wajib aktifkan NVIDIA EGL/Vulkan ICD (`scripts/render/colab_setup_gpu.sh`), render `--gl=angle-egl`, mux audio, lalu cek lembar kontak dari **file MP4 final** sebelum dikirim ke user.
7. **Hentikan Runtime & Push** — pastikan `colab usage` = `0.00/jam`, lalu commit dan push rapi ke `main`.

## Aturan Retensi YouTube Shorts

- **Frame Rate `60 fps` (video baru)**: komposisi Remotion `fps={60}`, skrip audio `FPS = 60` (`timing.json` → `"fps": 60`). Pustaka gerakan & kamera tetap berbasis 30 fps — panggil dengan `t30(frame)` dari `src/engine/fps.ts` dan gunakan `talkAt(..., mouthFreq())` agar kecepatan gerak/mulut benar. Video lama 30 fps tidak diubah.
- **Durasi MAKSIMAL `60 detik` (`≤ 3.600 frame` @60 fps)**: cerita wajib padat dan tuntas dalam 1 menit. Pangkas narasi, bukan aksi kunci; jeda antarkalimat `≤ 0,25 dtk`. Bila draf naskah > 60 dtk, ringkas naskahnya — jangan mengandalkan percepatan audio di atas batas `atempo` di `audio-voice.md`.
- **3 Detik Pertama Wajib Memikat (frame `0–180` @60 fps)**: frame 0 langsung aksi paling unik/menarik + kalimat konflik (tanpa fade-in, salam, atau layar judul kosong). Dalam 3 detik pertama harus ada **gerakan karakter yang jelas + gerakan kamera + judul anomali/angka kontras** sekaligus. Lembar QA wajib memuat detik `0`, `1,5`, dan `3` (frame `0`, `90`, `180`) untuk dicek khusus.
- **Tempo Aksi Gesit**: tidak boleh ada momen tanpa gerak (karakter diam + kamera diam) lebih dari `1 dtk`. Detail tempo aksi ada di `character-action.md`.
- **Judul layar = Judul unggahan**: singkat, berbasis anomali atau angka kontras (mis. *KABUR LEWAT LUBANG 15 CM*).
- **Akhir**: punchline/twist di kalimat terakhir, tanpa "kesimpulannya" dan tanpa ajakan subscribe.
- **Topik sensitif/nyata**: tokoh terduga tetap dijaga fiktif bila perlu, gunakan bahasa faktual ("diduga", "menurut laporan").
