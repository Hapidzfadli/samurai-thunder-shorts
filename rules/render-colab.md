# QA Visual & Render Super Cepat di Google Colab L4 GPU

## 1. Standar QA Wajib (Sebelum & Sesudah Render)
1. **QA Still Lokal (Sebelum Render Penuh)**:
   - Setiap video wajib punya komposisi pratinjau `Pratinjau<X>` (18 frame kunci aksi yang merender komposisi utama lewat `<Sequence from={i - pick}>`, **jangan** pakai `<Freeze>`).
   - Render still lokal cepat dengan `--scale=0.5 --gl=swangle` lalu gabungkan ke lembar kontak (mis. 6×3).
   - Cek dan **perbaiki sendiri** setiap cacat: tokoh terpotong, tiang/jeruji menghalangi, benda melayang/dilempar, dinding *pop*, cahaya terlalu gelap, subtitle bertabrakan.
2. **QA File MP4 Final (Sebelum Kirim ke User)**:
   - Ekstrak 18 frame acuan langsung dari file `.mp4` hasil render Colab menggunakan `ffmpeg` dan gabungkan menjadi lembar kontak `exports/qa/<slug>-qa.jpg`.
   - Verifikasi visual + cek spesifikasi (`ffprobe`: **`1080×1920`, `30 fps`** untuk video baru; video 60 fps sebelum 8 Des 2026 tetap `60 fps`, durasi video & audio cocok, loudness `~-14 LUFS`, ukuran `< 100 MB` untuk GitHub — bila 60 fps mendekati/melewati batas, naikkan `--crf` ke `20–22`).

## 1b. Colab Dulu (ditetapkan 8 Des 2026)
- **Suara (VoxCPM2) dan render MP4 selalu di Colab L4**, termasuk klip uji pendek. Kontainer lokal hanya untuk still QA (`--scale=0.4`, ≤ 2 paralel, `timeout`) dan audio mix. Dunia penuh (air berpantulan + ribuan rumput) memakan beberapa menit per frame di CPU lokal; still bisa macet.
- Urutan satu sesi: `colab new -s <slug> --gpu L4` → tambahkan host runtime baru (`8080-gpu-l4-…prod.r.colab.dev`) lewat `update_environment` → unggah paket `tar` (src, scripts, voices, package*.json, tsconfig, remotion.config.ts, aset `public/` yang dipakai **termasuk semua JSON yang di-`import` kode**, mis. `public/models/kit/blendkit/KATALOG.json` & `CREDITS.json`, kalau tidak bundel gagal) → paralel: `pip install --no-deps voxcpm==2.0.3 inflect addict simplejson sortedcontainers argbind && pip install faster-whisper` lalu `VOX_DEVICE=cuda VOX_FPS=30 python3 scripts/audio/voice_vox.py …` (4 take) **dan** Node + `npm ci` + `colab_setup_gpu.sh` → unduh `voice.json` + klip → mix & linimasa lokal → unggah perubahan → render → unduh → `colab stop` → `colab usage` = `0.00/hr`.
- Proses panjang di Colab dijalankan `Popen(..., start_new_session=True)` dengan log ke `/content/*.log`; pantau dengan skrip poll kecil (`colab exec -f poll.py`) dari Monitor, bukan loop `exec` yang menahan kernel.

## 2. Render GPU Google Colab (Wajib untuk Video MP4)
- **Semua render video penuh (`.mp4`) dijalankan di Google Colab L4 GPU**, bukan CPU container (kecuali user meminta render lokal lewat `scripts/render/render_lokal.sh`).
- **JANGAN pakai TPU (`V5E1`/`V6E1`)** — sangat lambat (±10 frame/menit) dan boros unit.
- Sebelum membuat runtime, cek saldo `colab usage` dan minta persetujuan user.

### Kunci Aktivasi GPU NVIDIA (`scripts/render/colab_setup_gpu.sh`)
Di runtime Colab, pustaka NVIDIA (`/usr/lib64-nvidia/`) belum otomatis terdaftar di `ldconfig` maupun EGL/Vulkan ICD. **Wajib** jalankan:
```bash
bash scripts/render/colab_setup_gpu.sh
```
sebelum menjalankan Remotion. Tanpa ini, Chromium diam-diam jatuh ke CPU Mesa (`nvidia-smi` = `0%`).

### Perintah Render Optimal (L4 GPU, 30 fps)
```bash
npx remotion render src/index.ts <Komposisi> out/silent.mp4 \
  --gl=angle-egl --concurrency=$(nproc) --muted --crf=19 --x264-preset=fast
```
- **Performa & Concurrency (L4)**: gunakan `--concurrency=$(nproc)` (12 pada L4 Standard 12 vCPU; T4 Standard hanya 2 vCPU; Remotion menolak angka lebih besar dari jumlah vCPU). **Uji banding 9 Des 2026** (`UjiAcuan`, 300 frame, `--gl=angle-egl`): L4 61 dtk @2,73 unit/jam ≈ 0,046 unit vs T4 120 dtk @1,32 unit/jam ≈ 0,044 unit → biaya setara, L4 2× lebih cepat. Video `30 fps` ≤ 50 dtk (`≤ 1.500` frame) ±5 menit di L4 (±10 menit di T4). Bila L4 ditolak (kapasitas), pakai `--gpu T4`.
- **Ukuran file `< 100 MB` (GitHub)**: pada `30 fps`, gunakan `--crf=19` (atau `--crf=20..22` bila mendekati 100 MB) agar tetap tajam namun nyaman di bawah batas GitHub.
- Setelah selesai, mux dengan audio master memakai `ffmpeg -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart`.

### Checklist Optimasi Kode agar Render Tetap Cepat
- **Culling aktor ruangan jauh**: jangan merender `RetroCard` ruangan yang sedang jauh dari kamera (`if (!act) return null;`).
- **Reuse `DataTexture`**: `BeanCard` dan `useCanvasTex` wajib mempertahankan buffer/tekstur yang sama antar frame.
- **Shadow Map**: maksimal `2048×2048`.
- **N8AO**: selalu `halfRes = true`.

### Keamanan Sesi Colab
- Jalankan proses render panjang dengan `nohup bash render.sh > render.log 2>&1 </dev/null &` agar langsung melepaskan kernel Jupyter; pantau progres lewat `colab download` (HTTPS) daripada menahan loop di `colab exec`.
- **Jangan** jalankan `pkill -f chrome` atau `pkill -f run.sh` di Colab (dapat mematikan runtime).
- Jika sesi CLI berstatus *pruned* padahal runtime masih aktif, sambung ulang dengan `python3 scripts/render/colab_reattach.py <nama>`.
- Setelah hasil `.mp4` diunduh dan diverifikasi, **wajib** jalankan `colab stop` dan pastikan `colab usage` = `0.00/jam`.
