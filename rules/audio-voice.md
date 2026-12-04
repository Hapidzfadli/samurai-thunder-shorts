# Suara, Naskah, SFX & Mixing Audio

## 1. Pengisi Suara Standar (`voices/pengisi_suara.json`)
Utamakan dua suara favorit user di setiap video baru:
- **`dodi`** (`voices/id_prompts/dodi_riko_clean.wav`) — narator utama (default) & tokoh pria.
- **`ara`** (`voices/id_prompts/irene_ara_clean.wav`) — tokoh wanita/cewek muda.

Cadangan bila butuh suara tambahan yang kontras:
- **`nadia`** — narator wanita serius/sejarah,
- **`nadia_ceria`** — narator wanita komedi,
- **`butini`** — ibu-ibu / tokoh wanita dewasa.

## 2. Mesin TTS: VoxCPM2 (`scripts/audio/voice_vox.py`)
- Jalankan dengan `.venv/bin/python`:
  ```bash
  python3 scripts/audio/voice_vox.py scripts/naskah/<slug>.json <slug>
  ```
- **Satuan = Kalimat Utuh**: jangan memecah satu kalimat menjadi potongan pendek lalu disambung (terdengar patah-patah). Beri jeda pecahan hanya untuk efek komedi yang disengaja.
- **Mode Referensi + Tag Gaya**: gunakan emosi `narasi`, `santai`, `tegang`, `tegas`, `bisik` (di kolom 1 baris naskah). Jangan menggunakan mode `prompt_text` karena tag gaya ikut terbaca.
- **Verifikasi Whisper**: tiap kalimat di-generate beberapa take (standar 4 take di GPU T4); `faster-whisper` memilih take dengan skor kecocokan tertinggi dan menyimpan timestamp per kata ke `src/videos/<slug>/data/voice.json` dengan default **`FPS = 60`** (`VOX_FPS=60`).
- **Cache Klip**: potongan per kalimat disimpan di `out/voice/<slug>/<scene>_<idx>.wav`. Jika menambah kalimat di tengah, perhatikan indeks cache agar tidak tertimpa.

## 3. SFX Sinkron & Mastering (`scripts/audio/sfx_engine.py`)
- Semua fungsi DSP (`lp`, `hp`, `bp`, `norm`, `put`, `align_script`), SFX dasar, dan generator musik latar (`music_bed`) terpusat di `scripts/audio/sfx_engine.py`.
- Setiap skrip mix video baru (`scripts/audio/build_<slug>.py`, wajib **`FPS = 60`**):
  1. Memuat klip suara dari `data/voice.json`,
  2. Menyusun jeda aksi per adegan (`SCENE_PAD` / `STARTS`) sehingga animasi & audio terikat di satu sumber kebenaran (`data/timing.json`, `fps: 60`),
  3. Menempatkan SFX fisik sinkron tepat di fraksi progres visual tiap beat aksi (potong tali, tembakan, langkah kaki, palu, nampan, pintu baja, alarm, sirine),
  4. Menerapkan *automatic sidechain ducking* pada musik & SFX di bawah suara VO,
  5. Menormalkan hasil akhir ke **`-14 LUFS`** (`public/audio/<slug>_master.mp3`, `44.1 kHz`, `192 kbps`).
- **Tempo**: bila ritme video terasa lambat atau melewati batas durasi target, percepat audio master dengan `ffmpeg atempo` (maks `~1.25–1.28×` agar suara tetap natural) dan skalakan ulang timestamp `timing.json` dengan faktor yang sama!
