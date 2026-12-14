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
- **Pasang CLI di sesi baru (dicatat 9 Des 2026)**: `.venv/bin/pip install google-colab-cli keyrings.alt` (paket PyPI `colab-cli` = alat lain, bukan ini). Container tanpa keyring: **jalankan semua perintah dengan `PYTHON_KEYRING_BACKEND=keyrings.alt.file.PlaintextKeyring`** dan pasang `keyrings.alt` *sebelum* login, kalau tidak token tidak tersimpan dan login diulang. Login: `colab usage` mencetak tautan Google; jalankan di proses latar dengan stdin dari FIFO (`mkfifo`) lalu tulis kode otorisasi ke FIFO (kode sekali pakai, harus ke proses yang membuat tautannya). Token jangan pernah di-commit (repo publik). `colab exec` hanya menerima kode lewat `-f <berkas.py>`.
- **Suara lebih cepat**: di Colab T4 `faster-whisper` jatuh ke CPU bila `libcublas.so.12` tidak ada (log `[ASR] Fallback ke CPU int8`), sehingga seleksi take lambat (±30 dtk per kalimat; 25 kalimat ≈ 19 menit). Pasang `pip install nvidia-cublas-cu12 nvidia-cudnn-cu12` dan atur `LD_LIBRARY_PATH` ke folder `lib` kedua paket sebelum menjalankan `voice_vox.py`. Draf cepat: `VOX_STEPS=10`.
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
- **Render dipecah per bagian (STANDAR 14 Des 2026, Perang Rendang)**: sesi Colab bisa hilang di tengah render
  panjang (dua kali putus di frame ±1.920/2.017, semua hasil ikut hilang). Video > ±1.000 frame **wajib** dirender
  per bagian ±700 frame (`--frames=0-699`, `700-1399`, …) berurutan dalam satu job, tiap bagian menulis penanda
  `seg_<n>.ok`, dan `seg_<n>_mentah.mp4` **langsung diunduh** begitu selesai. Bila sesi putus, sesi baru hanya
  merender bagian yang belum ada. Gabung mentah dengan `ffmpeg -f concat -c copy`, lalu
  `AUDIO=… FORMAT=… bash scripts/render/akhiri_video.sh gabung.mp4 <keluar>.mp4` (encode + audio master + QA).
- **Sesi "hilang" bisa tetap jalan & menagih**: `colab sessions` lalu menampilkan baris `[?] gpu-…` (runtime
  yatim). `colab stop --all` TIDAK menghentikannya; hentikan dengan `colab stop -s <endpoint gpu-…>` lalu pastikan
  `colab usage` = 0.00/jam. Selama render, jaga kernel tetap aktif: `colab exec -f` skrip kecil tiap ±1 menit.

## 2b. Encode akhir + QA otomatis (STANDAR 13 Des 2026)
Render, encode dan QA kini satu perintah. Urutan wajib untuk tiap video baru:

```bash
bash scripts/qa/cek_kamera.sh <slug>                                   # 1. lokal, detik-an: jalur kamera
PRATINJAU=1 bash scripts/render/colab_render.sh <Komposisi> /content/<slug>_pratinjau.mp4   # 2. Colab ±2–3 mnt
SLUG=<slug> AUDIO=public/audio/<slug>_master.mp3 FORMAT=komedi \
  bash scripts/render/colab_render.sh <Komposisi> /content/<slug>-30fps.mp4 --props='{"withAudio":false}'  # 3. penuh
```

- **`SLUG`** → `cek_kamera.sh` dijalankan dulu; render dibatalkan bila kamera menembus benda (`camera.md` §6).
- **`PRATINJAU=1`** → skala ¼, crf 28, bisu, konkurensi tetap `min(vCPU,5)`; lalu QA gambar saja. Menangkap kamera di dalam dinding/benda **sebelum** render penuh 10 menit.
- **Render penuh** → `<keluar>_mentah.mp4` (crf 16) → `scripts/render/akhiri_video.sh`: x264 2-pass 7000k (maks 11000k) + AAC 192k (100 dtk ≈ 90 MB). **`AUDIO`** diisi → audio master digabung dengan `alimiter=limit=0.89:level=false`. **Jangan** `alimiter` tanpa `level=false`: bawaannya menaikkan volume ±1,5 dB (Lompat Bareng v1 jadi −12,9 LUFS, puncak +0,1).
- **QA otomatis** `scripts/qa/qa_video.py` (juga bisa dijalankan manual pada MP4 apa pun):

| Cek | Batas | Hasil bila gagal |
|---|---|---|
| resolusi / fps | 1080×1920 (`FORMAT=panjang`: 1920×1080), 30 fps | GAGAL |
| ukuran | < 100 MB | GAGAL |
| loudness / true peak | −14 ±0,5 LUFS, ≤ −1,0 dBTP | GAGAL |
| layar polos netral (62% atas layar nyaris satu warna abu/krem/putih) | ≥ 12 frame GAGAL, 4–11 frame peringatan | kamera di dalam / terlalu dekat dinding |
| kedip (lonjakan kecerahan yang berbalik ≤ 5 frame) | — | peringatan + gambar |
| durasi vs `FORMAT` | komedi 60–65, panduan 85–95, misteri 95–100 dtk | peringatan |

  Keluaran di `<keluar>_qa/`: `lembar.jpg` (1 frame/dtk, **nomor frame kuning** di tiap gambar), `curiga.jpg` (frame yang ditandai, sebelum/sesudah), `laporan.txt`. Baris terakhir log `RENDER_SELESAI` hanya bila `QA_LOLOS`.
- Setelah QA otomatis lolos, **tetap lihat** `lembar.jpg` dan `curiga.jpg` (komposisi, tokoh terpotong, teks), lalu `colab stop`.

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
- **Performa & Concurrency (T4)**: gunakan `--concurrency=$(nproc)` (2 pada T4 Standard 2 vCPU, 4 pada mesin 4+ vCPU; Remotion menolak angka lebih besar dari jumlah vCPU). Video `30 fps` berdurasi 60–100 dtk berisi `≤ 3.000` frame (±8–14 menit di T4, kira-kira separuh waktu render 60 fps).
- **Batas concurrency untuk dunia berat (12 Des 2026)**: dunia dengan `Pemandangan` (tanah 600 m, ribuan rumput, gunung, pohon BlenderKit) + `CinePost` dirender dengan konkurensi **≤ 5–6** di L4 (default `colab_render.sh` = `min(vCPU,5)` sudah aman; jangan `$(nproc)`). Dengan concurrency = jumlah CPU, GPU kehabisan memori di tengah render: ±24 frame kosong (warna latar), lalu semua frame sesudahnya gelap dengan pita hitam, sementara `remotion still` per frame tampak normal. **QA wajib setelah render:** cek kurva kecerahan rata-rata per frame (ffmpeg → numpy). Lonjakan ke ±200 (frame kosong) atau turun permanen di akhir = render GPU rusak, ulangi dengan concurrency lebih kecil.
- **Ukuran file `< 100 MB` (GitHub)**: pada `30 fps`, gunakan `--crf=19` (atau `--crf=20..22` bila mendekati 100 MB) agar tetap tajam namun nyaman di bawah batas GitHub.
- Setelah selesai, mux dengan audio master memakai `ffmpeg -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart`.

### Checklist Optimasi Kode agar Render Tetap Cepat
- **Culling aktor ruangan jauh**: jangan merender `RetroCard` ruangan yang sedang jauh dari kamera (`if (!act) return null;`).
- **Reuse `DataTexture`**: `BeanCard` dan `useCanvasTex` wajib mempertahankan buffer/tekstur yang sama antar frame.
- **Shadow Map**: maksimal `2048×2048`.
- **N8AO**: selalu `halfRes = true`.

### Paket & Kecepatan Render (dicatat 9 Des 2026, video Pawang Hujan)
- **Paket**: `bash scripts/render/paket_colab.sh public/audio/<slug>_master.mp3` → `out/paket/part_*` (≤ 30 MB per potong; `colab upload` menolak ±100 MB dengan `400 Bad Request`). Di Colab: `cat /content/part_* > /content/pkg.tgz && tar xizf …` (`-i` wajib, paket = dua arsip disambung).
- **Hambatan di T4 = 2 vCPU, bukan GPU** (GPU ±20–30%). Encoder x264 bawaan Remotion memakan ±70% CPU dengan `--x264-preset=fast`. Pakai `--x264-preset=ultrafast --image-format=jpeg --jpeg-quality=85 --crf=21`, lalu encode ulang lokal `ffmpeg -c:v libx264 -preset medium -crf 23 -c:a copy -movflags +faststart` agar < 100 MB (Pawang Hujan 71 dtk: 107 MB → 47 MB).
- **Jangan `| tail`** keluaran render di skrip latar: progres tertahan sampai selesai. Tulis langsung ke log.
- Saat render jalan, `colab exec` bisa macet (kernel kehabisan CPU); pantau dengan `colab download /content/job.log`.
- **Video final tidak di-commit di repo ini**: push ke repo privat `Hapidzfadli/pzclip-video` (satu video per push, < 100 MB; GitHub Release dan konektor Drive tidak bisa dipakai dari sesi cloud) dan tambahkan barisnya di `exports/VIDEOS.md`.

### Keamanan Sesi Colab
- Jalankan proses render panjang dengan `nohup bash render.sh > render.log 2>&1 </dev/null &` agar langsung melepaskan kernel Jupyter; pantau progres lewat `colab download` (HTTPS) daripada menahan loop di `colab exec`.
- **Jangan** jalankan `pkill -f chrome` atau `pkill -f run.sh` di Colab (dapat mematikan runtime).
- Jika sesi CLI berstatus *pruned* padahal runtime masih aktif, sambung ulang dengan `python3 scripts/render/colab_reattach.py <nama>`.
- Setelah hasil `.mp4` diunduh dan diverifikasi, **wajib** jalankan `colab stop` dan pastikan `colab usage` = `0.00/jam`.
