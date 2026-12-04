# QA Visual & Render Super Cepat di Google Colab T4 GPU

## 1. Standar QA Wajib (Sebelum & Sesudah Render)
1. **QA Still Lokal (Sebelum Render Penuh)**:
   - Setiap video wajib punya komposisi pratinjau `Pratinjau<X>` (18 frame kunci aksi yang merender komposisi utama lewat `<Sequence from={i - pick}>`, **jangan** pakai `<Freeze>`).
   - Render still lokal cepat dengan `--scale=0.5 --gl=swangle` lalu gabungkan ke lembar kontak (mis. 6×3).
   - Cek dan **perbaiki sendiri** setiap cacat: tokoh terpotong, tiang/jeruji menghalangi, benda melayang/dilempar, dinding *pop*, cahaya terlalu gelap, subtitle bertabrakan.
2. **QA File MP4 Final (Sebelum Kirim ke User)**:
   - Ekstrak 18 frame acuan langsung dari file `.mp4` hasil render Colab menggunakan `ffmpeg` dan gabungkan menjadi lembar kontak `exports/qa/<slug>-qa.jpg`.
   - Verifikasi visual + cek spesifikasi (`ffprobe`: `1080×1920`, `60 fps` (video lama `30 fps`), durasi video & audio cocok, ukuran `< 100 MB` untuk GitHub — bila 60 fps melewati batas, naikkan `--crf` ke `20–22`).

## 2. Render GPU Google Colab (Wajib untuk Video MP4)
- **Semua render video penuh (`.mp4`) dijalankan di Google Colab T4 GPU**, bukan CPU container (kecuali user meminta render lokal lewat `scripts/render/render_lokal.sh`).
- **JANGAN pakai TPU (`V5E1`/`V6E1`)** — sangat lambat (±10 frame/menit) dan boros unit.
- Sebelum membuat runtime, cek saldo `colab usage` dan minta persetujuan user.

### Kunci Aktivasi GPU NVIDIA (`scripts/render/colab_setup_gpu.sh`)
Di runtime Colab, pustaka NVIDIA (`/usr/lib64-nvidia/`) belum otomatis terdaftar di `ldconfig` maupun EGL/Vulkan ICD. **Wajib** jalankan:
```bash
bash scripts/render/colab_setup_gpu.sh
```
sebelum menjalankan Remotion. Tanpa ini, Chromium diam-diam jatuh ke CPU Mesa (`nvidia-smi` = `0%`).

### Perintah Render Optimal (T4 GPU)
```bash
npx remotion render src/index.ts <Komposisi> out/silent.mp4 \
  --gl=angle-egl --concurrency=4 --muted --crf=18 --x264-preset=fast
```
- **Performa teruji (T4)**: GPU aktif `54–85%` (~820 MiB VRAM), kecepatan `350–470 frame/menit` (`~3–6 menit` untuk video penuh `1.560–2.510` frame @30 fps). Video 60 fps berdurasi 60 dtk = `3.600` frame → perkirakan `~8–11 menit` render dan ±2× pemakaian unit Colab.
- **Sweet spot**: `--concurrency=4` dan `--gl=angle-egl` (lebih cepat 1,7× dibanding `vulkan`; concurrency 6–8 melambat karena antrean GPU).
- Setelah selesai, mux dengan audio master memakai `ffmpeg -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart`.

### Checklist Optimasi Kode agar Render Tetap Cepat
- **Culling aktor ruangan jauh**: jangan merender `RetroCard` ruangan yang sedang jauh dari kamera (`if (!act) return null;`).
- **Reuse `DataTexture`**: `BeanCard` dan `useCanvasTex` wajib mempertahankan buffer/tekstur yang sama antar frame.
- **Shadow Map**: maksimal `2048×2048`.
- **N8AO**: selalu `halfRes = true`.

### Keamanan Sesi Colab
- Jalankan proses render panjang dengan `nohup ... > render.log 2>&1 &` agar tidak terputus.
- **Jangan** jalankan `pkill -f chrome` atau `pkill -f run.sh` di Colab (dapat mematikan runtime).
- Jika sesi CLI berstatus *pruned* padahal runtime masih aktif, sambung ulang dengan `python3 scripts/render/colab_reattach.py <nama>`.
- Setelah hasil `.mp4` diunduh dan diverifikasi, **wajib** jalankan `colab stop` dan pastikan `colab usage` = `0.00/jam`.
