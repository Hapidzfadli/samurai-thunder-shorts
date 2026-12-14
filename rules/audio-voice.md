# Suara, Naskah, SFX & Mixing Audio — acuan "Tank Doormat"

**Profil narasi standar (9 Des 2026, menggantikan profil tank)**: ikuti [`standar-cerita.md`](./standar-cerita.md) — **130–150 kata/menit** keseluruhan (160–190 saat bicara), jeda antar kalimat 0,2–0,55 dtk, intonasi hidup (setup menggantung, punchline turun, klimaks pelan). **Profil audio lain** (detail di [`gaya-sinematik.md`](./gaya-sinematik.md) §6): musik tonal terus berjalan hampir setara level suara (ducking ringan −3 sampai −6 dB); SFX padat ±1 per detik tepat di frame aksi (hantaman, mesin, lontaran, langkah); whoosh di tiap gerak kamera cepat; `-14 LUFS`.

## 0. STANDAR NARASI: ELEVENLABS LENGKAP (berlaku 13 Des 2026, untuk semua video baru)
Narasi semua video baru dibuat dengan ElevenLabs lewat alur di bawah ini, dari awal sampai akhir. VoxCPM2 / klon suara pribadi (§1–§2) menjadi **cadangan** (dipakai hanya bila kredit ElevenLabs habis atau pengguna meminta).

| Butir | Standar |
|---|---|
| Suara | **Hary – Young, Expressive & Natural**, `voice_id` `IrYd4UHXbHwNdmPDOwLF` (pilihan pengguna; "Bambu di Tepi Sungai" masih memakai "Revan") |
| Model | **`eleven_v4`**. **Jangan `eleven_multilingual_v2`**: tidak membaca tag, hasilnya datar (kesalahan versi pertama Lompat Bareng) |
| Ekspresi | **tag ekspresi per kalimat** sesuai fungsi kalimat (§0a), berganti di tiap belokan cerita |
| Take | **satu** generation (`generations_count: 1`) untuk seluruh naskah; jangan memanggil ulang untuk "mencoba lagi" (kredit terpotong dua kali) |
| Tempo | **tanpa pemadatan** (keputusan pengguna): tanpa `atempo`, jeda alami tidak dirapatkan. Durasi diatur dari panjang naskah: Hary `eleven_v4` ±**2,2 kata/dtk** (`standar-cerita.md` §1) |
| Ejaan ucap | singkatan dieja di prompt (`TNT` → "te en te", `BMKG` → "be em ka ge"); subtitle tetap memakai ejaan asli |
| Loudness | master `−14 LUFS` ±0,5, puncak ≤ −1,4 dBFS. Pada mux akhir, `alimiter` **wajib `level=false`** (bawaannya `level=1` menaikkan volume ±1,5 dB) |
| Privasi | mp3/wav ElevenLabs **tidak di-commit** (`*_elevenlabs.mp3`, `*_voice.wav`, `*_master.mp3` di-ignore) |

**Alur kerja:**
1. Tulis naskah `scripts/naskah/<slug>.json`. Tiap baris: `[emosi, teks, {"tag": "...", "ucap": "...", "tokoh"/"aksi"/"kata": ...}]`. `tag` opsional; bila tidak ada, dipetakan dari kolom emosi.
2. `python3 scripts/audio/eleven_prompt.py scripts/naskah/<slug>.json --format komedi|panduan|misteri` → prompt bertag, jumlah kata, perkiraan durasi, dan status `OK` / `PANGKAS` / `TAMBAH`. Rapikan naskah sampai `OK` **sebelum** generate.
3. Cek kredit (`account_get_usage`), lalu `creative_generate_speech` (model `eleven_v4`, voice Hary, `generations_count: 1`). Poll `creative_get_flow_run_status`, lalu unduh `content_url` ke `public/audio/<slug>_elevenlabs.mp3`.
4. `python3 scripts/audio/eleven_ke_voice.py scripts/naskah/<slug>.json public/audio/<slug>_elevenlabs.mp3 src/videos/<slug>/data public/audio/<slug>_voice.wav` (tanpa `--tempo`/`--jeda`). Whisper harus mencocokkan ≥ 85% kata naskah, dan jumlah kata Whisper ≈ jumlah kata naskah (bila jauh lebih banyak, cek apakah ada tag yang ikut terbaca).
5. `python3 scripts/audio/build_<slug>.py` (musik, SFX, `loudnorm` dua lintasan ke −14 LUFS), lalu `bash scripts/naskah/aksi_events.sh src/videos/<slug>/data`.
   Lalu amplop lip-sync: `python3 scripts/audio/amplop_rms.py public/audio/<slug>_voice.wav src/videos/<slug>/data/amplop.json` (viseme, `rules/character-action.md` §6b).
6. Cek keyframe kamera/aksi yang memakai offset frame tetap (`ls(i) + N`) masih urut setelah pewaktuan baru. Lalu render (`render-colab.md`) dan ukur loudness pada MP4 final.

### 0a. Tag ekspresi per fungsi kalimat
| Fungsi kalimat (`standar-cerita.md` §4) | Tag |
|---|---|
| Hook / setup santai, eskalasi lucu | `[playful]` |
| Pertanyaan "gimana kalo…", tanya sains, ajakan penutup | `[curious]` |
| Pernyataan tegas, solusi, "jadi kamu…" | `[confident]` |
| Angka besar, hitung mundur, payoff | `[excited]` |
| Kejadian tak terduga, pembalikan | `[surprised]` |
| Keluhan "masalahnya…" | `[sighs]` |
| Punchline kering | `[deadpan]` |
| Tawa di gag | `[laughs]` |
| Fakta sains / angka nyata | `[serious]` |
| Pembuka misteri / sebelum twist | `[mysterious]` |
| Tegang sebelum pembalikan | `[nervous]` |
| Kesimpulan hangat | `[warm]`, `[cheerful]` |
| Pengungkapan pelan | `[softly]`, `[whispers]` |

**Pembuka tidak boleh berbisik (permintaan pengguna 14 Des 2026)**: 3 kalimat pertama (hook) wajib bersuara penuh dan bertenaga — `[serious]`, `[curious]`, `[excited]`, `[playful]`, atau `[mysterious]` bersuara penuh. `[whispers]`/`[softly]` dan emosi `bisik` dilarang di pembuka; hanya boleh untuk pengungkapan di tengah/akhir. `scripts/audio/eleven_prompt.py` gagal bila aturan ini dilanggar.

Aturan: maksimal satu tag per kalimat; tag yang sama tidak diulang berturut-turut (skrip membuangnya otomatis); tiap titik belok cerita (hook, masalah, twist sains, payoff) harus berganti nada. Acuan: `scripts/naskah/lompat_bareng.json` (27 kalimat, 15 jenis tag).

## 1. Pengisi Suara Cadangan (`voices/pengisi_suara.json`)
**Cadangan 1 — suara pribadi pengguna (ditetapkan 9 Des 2026, kini cadangan setelah §0)** — menggantikan `dodi`. Pengguna menyatakan suara pada tiga audio acuan adalah suaranya sendiri, sehingga boleh diklon, **dengan tata cara repo**: rekam **baru** 30–60 dtk (ruang sepi, mic ±15 cm, nada narator natural, tanpa musik) yang diawali kalimat persetujuan, lalu `python3 scripts/audio/tambah_suara.py <rekaman> <nama>`. Berkas hasil (`voices/id_prompts/pribadi_*`) disimpan lokal dan **tidak di-commit**. Setelah terdaftar, ganti `"default"` di `voices/pengisi_suara.json` ke nama itu. **Sampai terdaftar, `dodi` tetap default.** Rekaman kreator lain tetap tidak boleh diklon.

Setelan suara (`standar-cerita.md` §2–§4): nada median ±145–155 Hz, rentang hidup (simpangan baku ≥ 4,5 st), desis "s" lembut, bass tidak berat, dinamika rapat, `−14 LUFS`. Cara: emosi `halus`/`santai` (komedi), `narasi` (panduan), `tegang`+`bisik` (misteri) + pasca-proses `scripts/audio/vo_halus.py` (sesuaikan nada bila F0 asli berbeda). `dodi` menjadi cadangan.

Suara lain yang diutamakan:
- **`dodi`** (`voices/id_prompts/dodi_riko_clean.wav`) — cadangan narator & tokoh pria.
- **`ara`** (`voices/id_prompts/irene_ara_clean.wav`) — tokoh wanita/cewek muda.

Cadangan bila butuh suara tambahan yang kontras:
- **`nadia`** — narator wanita serius/sejarah,
- **`nadia_ceria`** — narator wanita komedi,
- **`butini`** — ibu-ibu / tokoh wanita dewasa.

## 2. Mesin TTS cadangan: VoxCPM2 (`scripts/audio/voice_vox.py`) — hanya bila §0 tidak bisa dipakai
- Jalankan dengan `.venv/bin/python`:
  ```bash
  python3 scripts/audio/voice_vox.py scripts/naskah/<slug>.json <slug>
  ```
- **Satuan = Kalimat Utuh**: jangan memecah satu kalimat menjadi potongan pendek lalu disambung (terdengar patah-patah). Beri jeda pecahan hanya untuk efek komedi yang disengaja.
- **Mode Referensi + Tag Gaya**: gunakan emosi `narasi`, `santai`, `tegang`, `tegas`, `bisik` (di kolom 1 baris naskah). Jangan menggunakan mode `prompt_text` karena tag gaya ikut terbaca.
- **Kualitas final**: `steps` bawaan **20** (uji buta 6 Des 2026: pilihan user = VoxCPM2 gaya `tegang`, `steps=20`; Chatterbox-Indonesian & `narasi` kalah). Gunakan `steps=10` hanya untuk draf cepat.
- **Verifikasi Whisper**: tiap kalimat di-generate beberapa take (standar 4 take di GPU T4); `faster-whisper` memilih take dengan skor kecocokan tertinggi dan menyimpan timestamp per kata ke `src/videos/<slug>/data/voice.json` dengan default **`FPS = 30`** (`VOX_FPS=30`; video 60 fps lama memakai `VOX_FPS=60`).
- **Cache Klip**: potongan per kalimat disimpan di `out/voice/<slug>/<scene>_<idx>.wav`. Jika menambah kalimat di tengah, perhatikan indeks cache agar tidak tertimpa.

## 2b. Narasi ↔ Adegan ↔ Subtitle (pola klip uji, 8 Des 2026)
- Narasi dibuat per kalimat (`voice_vox.py`, Colab GPU), lalu `build_<slug>.py` menempatkan tiap kalimat tidak lebih awal dari frame desainnya dan tanpa tumpang tindih (jeda ≥ 4 frame), menulis `data/timing.json` berisi jangkar desain → video, kata per frame (ejaan naskah, timing Whisper), dan total frame. Contoh: `scripts/audio/build_uji_acuan.py`.
- Mix: VO di tengah (puncak 0,85), musik terus dengan ducking ringan ±4 dB mengikuti amplop VO, SFX di waktu desain yang dipetakan lewat jangkar, `loudnorm -14` + limiter (puncak ≤ −1,4 dBFS).

## 3. SFX 3 Lapis, Stereo Spasial & Mastering (`scripts/audio/sfx_engine.py`)
- Semua fungsi DSP (`lp`, `hp`, `bp`, `norm`, `put`, `put_sweep`, `bed_stereo`, `align_script`), SFX 3 lapis (`sfx_sub_drop`, `sfx_train_pass`, `sfx_sparks_screech`, `sfx_sand_pour`, `sfx_steam_wipe`), dan generator musik latar (`music_bed`) terpusat di `scripts/audio/sfx_engine.py`.
- Setiap skrip mix video baru (`scripts/audio/build_<slug>.py`, wajib **`FPS = 30`** untuk video baru):
  1. Memuat klip suara dari `data/voice.json`,
  2. Menyusun jeda sesuai `standar-cerita.md` §3 (**jeda antar kalimat 0,2–0,55 dtk**, jeda dramatis 0,5–0,65 dtk hanya sebelum pembalikan, tidak ada ruang kosong > 0,7 dtk; jeda napas dalam kalimat dipertahankan) sehingga animasi & audio terikat di `data/timing.json` (`fps: 30`),
  3. Menerapkan **desain SFX 3 lapis**: **sub-bass (`20–80 Hz`)** untuk bobot benturan & klimaks (sub-bass di detik 0 opsional, tidak boleh menutupi kata pertama), **body mekanik/Doppler (`200–2500 Hz`)**, serta **air/sparkle (`8–16 kHz`)** untuk uap, pasir, hujan, dan percikan api,
  4. Menerapkan **stereo spasial lebar** (`put_sweep` kiri→kanan untuk kendaraan/objek melintas + `bed_stereo` untuk suasana hujan/angin/uap; target lebar stereo `0,28–0,50`), sambil menjaga vokal tetap mantap di tengah,
  5. **Musik terus berjalan** sepanjang video (berhenti total hanya sebagai efek ≤ 1 dtk), *sidechain ducking* **ringan** −3 sampai −6 dB di bawah VO; **SFX padat ±1 per detik** dari daftar event (`<slug>_events.ts`) tepat di frame aksi + whoosh tiap gerak kamera cepat; lalu normalkan ke **`-14 LUFS`** (`LRA ~1.5–2.2 LU`, `public/audio/<slug>_master.mp3`, `44.1 kHz`, `192 kbps`).
- **Tempo**: bila ritme video terasa lambat atau melewati batas durasi target `≤ 100 dtk` (60–100 dtk, `standar-cerita.md` §1), **pangkas naskah** lalu generate ulang. Narasi **tidak dipercepat** (`atempo`) dan jedanya **tidak dirapatkan** (standar pemadatan dihapus 13 Des 2026 atas permintaan pengguna).

- **Polish VO** (`vo_polish(y, sr, amount=1.0)` di `sfx_engine.py`): highpass 80 Hz → EQ biquad (−3,5 dB @250 Hz, +3 dB @3,2 kHz, shelf +2,5 dB @10 kHz) → de-esser berfase nol 5–9 kHz → kompresor 3:1 → reverb kamar ±5 %. Panggil pada klip VO sebelum `put()`; ukur dulu (rentang dinamika & pita) bila mengubah parameter. Belum dipasang otomatis di `build_*.py`.

### 3b. Kit Efek Suara Siap Pakai (`scripts/audio/sfx_kit.py` → `public/sfx/`)
- 54 efek CC0 buatan prosedural (tanpa sampel pihak ketiga), 7 kategori: `cuaca`, `listrik_api`, `benda`, `gerak`, `ui`, `kendaraan`, `makhluk`, `suasana`. Katalog lengkap: [`public/sfx/KATALOG.md`](../public/sfx/KATALOG.md), manifest mesin: `public/sfx/manifest.json`.
- **Python (mixer `build_<slug>.py`)**: `from sfx_kit import kit` lalu `put(out, kit("petir_retak"), t, 0.9)`; parameter bisa ditimpa, mis. `kit("hujan", dur=8)`. Loop (`hujan`, `angin`, `mesin`, `ruang`, ...) sudah cross-fade, pakai `bed()`.
- **Remotion**: `<Audio src={staticFile("sfx/cuaca/petir_retak.wav")} />`.
- Tambah efek baru: tulis fungsi `sfx_*` di `sfx_engine.py`, daftarkan satu baris `_r(...)` di `sfx_kit.py`, jalankan `python3 scripts/audio/sfx_kit.py render`. Cek dengan `... list`. Selalu 44,1 kHz mono, puncak 0,9; mastering akhir tetap `-14 LUFS` lewat mixer.
