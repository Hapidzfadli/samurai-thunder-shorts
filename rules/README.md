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

1. **Riset & Konsep** — verifikasi fakta, ciri visual tokoh, arsitektur lokasi, dan daftar properti per ruangan (tidak boleh ada ruangan kosong).
2. **Persetujuan Awal (Satu Paket)** — ajukan sekaligus sebelum menulis adegan:
   - Lembar pemeran & ekspresi (`SheetPemeran<X>`),
   - Daftar properti & arsitektur latar,
   - Rancangan adegan lengkap dengan **daftar gerakan fisik (*action beats*)** dan storyboard/pergerakan kamera.
3. **Naskah & Audio Master** — tulis `scripts/naskah/<slug>.json`, hasilkan suara via `scripts/audio/voice_vox.py`, lalu mix SFX + musik + timing JSON lewat `scripts/audio/build_<slug>.py`.
4. **Bangun Dunia 3D** — bangun arsitektur Blender terhubung di `blender/<slug>/` → ekspor ke `public/models/<slug>_world.glb` (atau bangun ruang 3D Retro terhubung), lalu susun aktor & kamera di `src/videos/<slug>/`.
5. **QA Still Lokal (Perbaiki Sendiri)** — render lembar kontak `Pratinjau<X>` (18–24 frame kunci, `--scale=0.5`, `--gl=swangle`), cek semua kekurangan (tokoh terpotong, tiang menghalangi, gerakan terasa melayang/dilempar, dinding *pop*), perbaiki langsung, lalu verifikasi ulang.
6. **Render Final di Google Colab T4 GPU** — wajib aktifkan NVIDIA EGL/Vulkan ICD (`scripts/render/colab_setup_gpu.sh`), render `--gl=angle-egl`, mux audio, lalu cek lembar kontak dari **file MP4 final** sebelum dikirim ke user.
7. **Hentikan Runtime & Push** — pastikan `colab usage` = `0.00/jam`, lalu commit dan push rapi ke `main`.

## Aturan Retensi YouTube Shorts

- **Durasi fleksibel `< 2 menit` (maks 120 dtk)**: prioritaskan alur cerita yang enak diikuti dan aksi karakter yang tuntas — jangan memangkas aksi penting hanya demi angka 60 detik, tetapi jaga tempo tetap cepat dan padat (jeda antarkalimat `≤ 0,25 dtk`).
- **Detik 0 = Hook**: langsung tampilkan aksi paling unik/menarik + kalimat konflik di frame 0 (tanpa fade-in, salam, atau layar judul kosong).
- **Judul layar = Judul unggahan**: singkat, berbasis anomali atau angka kontras (mis. *KABUR LEWAT LUBANG 15 CM*).
- **Akhir**: punchline/twist di kalimat terakhir, tanpa "kesimpulannya" dan tanpa ajakan subscribe.
- **Topik sensitif/nyata**: tokoh terduga tetap dijaga fiktif bila perlu, gunakan bahasa faktual ("diduga", "menurut laporan").
