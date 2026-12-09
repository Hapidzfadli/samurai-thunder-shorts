# QA Visual & Render Super Cepat di Google Colab T4 GPU

## 1. Standar QA Wajib (Sebelum & Sesudah Render)
1. **QA Still Lokal (Sebelum Render Penuh)**:
   - Setiap video wajib punya komposisi pratinjau `Pratinjau<X>` (18 frame kunci aksi yang merender komposisi utama lewat `<Sequence from={i - pick}>`, **jangan** pakai `<Freeze>`).
   - Render still lokal cepat dengan `--scale=0.5 --gl=swangle` lalu gabungkan ke lembar kontak (mis. 6×3).
   - Cek dan **perbaiki sendiri** setiap cacat: tokoh terpotong, tiang/jeruji menghalangi, benda melayang/dilempar, dinding *pop*, cahaya terlalu gelap, subtitle bertabrakan.
2. **QA File MP4 Final (Sebelum Kirim ke User)**:
   - Ekstrak 18 frame acuan langsung dari file `.mp4` hasil render Colab menggunakan `ffmpeg` dan gabungkan menjadi lembar kontak `exports/qa/<slug>-qa.jpg`.
   - Verifikasi visual + cek spesifikasi (`ffprobe`: **`1080×1920`, `30 fps`** untuk video baru; video 60 fps sebelum 8 Des 2026 tetap `60 fps`, durasi video & audio cocok, loudness `~-14 LUFS`, ukuran `< 100 MB` untuk GitHub — bila 60 fps mendekati/melewati batas, naikkan `--crf` ke `20–22`).

## 1b. Colab Dulu (ditetapkan 8 Des 2026)
- **Suara (VoxCPM2) dan render MP4 selalu di Colab T4**, termasuk klip uji pendek. Kontainer lokal hanya untuk still QA (`--scale=0.4`, ≤ 2 paralel, `timeout`) dan audio mix. Dunia penuh (air berpantulan + ribuan rumput) memakan beberapa menit per frame di CPU lokal; still bisa macet.
- Urutan satu sesi: `colab new -s <slug> --gpu T4` → tambahkan host runtime baru (`8080-gpu-t4-…prod.r.colab.dev`) lewat `update_environment` → unggah paket `tar` (src, scripts, voices, package*.json, tsconfig, remotion.config.ts, aset `public/` yang dipakai **termasuk semua JSON yang di-`import` kode**, mis. `public/models/kit/blendkit/KATALOG.json` & `CREDITS.json`, kalau tidak bundel gagal) → paralel: `pip install --no-deps voxcpm==2.0.3 inflect addict simplejson sortedcontainers argbind && pip install faster-whisper` lalu `VOX_DEVICE=cuda VOX_FPS=30 python3 scripts/audio/voice_vox.py …` (4 take) **dan** Node + `npm ci` + `colab_setup_gpu.sh` → unduh `voice.json` + klip → mix & linimasa lokal → unggah perubahan → render → unduh → `colab stop` → `colab usage` = `0.00/hr`.
- Proses panjang di Colab dijalankan `Popen(..., start_new_session=True)` dengan log ke `/content/*.log`; pantau dengan skrip poll kecil (`colab exec -f poll.py`) dari Monitor, bukan loop `exec` yang menahan kernel.

## 2. STANDAR RENDER: `scripts/render/colab_render.sh` (wajib, berlaku 9 Des 2026)
Semua render MP4 (penuh maupun klip pratinjau) **wajib** lewat satu skrip ini, supaya GPU NVIDIA selalu aktif & terverifikasi:
```bash
bash scripts/render/colab_render.sh <Komposisi> /content/<keluar>.mp4 [--frames=0-539 ...]
```
- **Driver tidak diinstal** — driver NVIDIA sudah ada di runtime GPU Colab (`/usr/lib64-nvidia`), hanya belum
  didaftarkan untuk Chromium. Skrip memanggil `colab_setup_gpu.sh` (ldconfig + EGL & Vulkan ICD) lalu
  **memverifikasi** lewat `npx remotion gpu --gl=angle-egl` bahwa renderer = NVIDIA. Bila Chromium jatuh ke CPU
  (SwiftShader/Mesa/llvmpipe, 10–20× lebih lambat — log menunjukkan perkiraan "2h 38m"), render **dibatalkan**.
- Konkurensi otomatis `min(vCPU, 5)`: T4 (2 vCPU) → 2, L4 → 5. Lebih dari 5 tab di L4 menghabiskan memori GPU →
  "WebGL context lost" di tengah render (pernah terjadi pada 12 tab).
- `npm ci` dilewati bila `node_modules` sudah ada (render ulang di runtime yang sama langsung mulai).
- Log `/content/render_<Komposisi>.log`, berakhir `RENDER_SELESAI` / `RENDER_GAGAL`; pantau dengan `colab download`.
- Jalankan terlepas dari kernel: `subprocess.Popen(["bash","-c","cd /content/r && tar xzf /content/pkg.tgz && bash scripts/render/colab_render.sh X /content/x.mp4"], start_new_session=True)` lewat `colab exec -f` — **jangan** ekstrak tar di luar Popen (exec time-out 120 dtk).
- GPU: **L4 bila tersedia** (lebih cepat), **T4** sebagai cadangan; Real-ESRGAN & VoxCPM2 juga di GPU yang sama.
- Hasil acuan: 1.326 frame (44 dtk, dunia kampung penuh + DoF + AO + motion blur) ≈ 8–10 menit di T4/L4.

## 2a. Render GPU Google Colab (Wajib untuk Video MP4)
- **Semua render video penuh (`.mp4`) dijalankan di Google Colab T4 GPU**, bukan CPU container (kecuali user meminta render lokal lewat `scripts/render/render_lokal.sh`).
- **JANGAN pakai TPU (`V5E1`/`V6E1`)** — sangat lambat (±10 frame/menit) dan boros unit.
- Sebelum membuat runtime, cek saldo `colab usage` dan minta persetujuan user.

### Kunci Aktivasi GPU NVIDIA (`scripts/render/colab_setup_gpu.sh`)
Di runtime Colab, pustaka NVIDIA (`/usr/lib64-nvidia/`) belum otomatis terdaftar di `ldconfig` maupun EGL/Vulkan ICD. **Wajib** jalankan:
```bash
bash scripts/render/colab_setup_gpu.sh
```
sebelum menjalankan Remotion. Tanpa ini, Chromium diam-diam jatuh ke CPU Mesa (`nvidia-smi` = `0%`).

### Perintah Render Optimal (T4 GPU, 30 fps)
```bash
npx remotion render src/index.ts <Komposisi> out/silent.mp4 \
  --gl=angle-egl --concurrency=$(nproc) --muted --crf=19 --x264-preset=fast
```
- **Performa & Concurrency (T4)**: gunakan `--concurrency=$(nproc)` (2 pada T4 Standard 2 vCPU, 4 pada mesin 4+ vCPU; Remotion menolak angka lebih besar dari jumlah vCPU). Video `30 fps` berdurasi ≤ 50 dtk berisi `≤ 1.500` frame (±4–7 menit di T4, kira-kira separuh waktu render 60 fps).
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
