# Aturan Produksi Video YouTube Shorts 3D — Standar Utama "Kereta Pasir"

> **Pembagian acuan:** `kereta-pasir/` = acuan alur 5 babak + Hybrid PBR (fakta/teknik). `sawah-tikus/` = acuan **teknik produksi** dunia toon + kit CC0 ([`dunia-toon-kit.md`](./dunia-toon-kit.md)), **bukan acuan hook**: hasil unggahan hanya ±1 rb tayangan. **`kotak-komputer/` = acuan hook** (±30 rb tayangan): lihat bagian "Hook Gaya Kotak Komputer" di bawah.

Panduan standar produksi kanal **PZClip** (`1080×1920`, **`60 fps`** untuk semua video baru, Bahasa Indonesia).  
**Acuan Utama (Standar Emas Wajib untuk Semua Video Berikutnya):**
- ⭐ **Kenapa Kereta Bawa Pasir? v1 (60 fps)** ([`src/videos/kereta-pasir/`](../src/videos/kereta-pasir/)) → [`exports/kereta-pasir-60fps-v1.mp4`](../exports/kereta-pasir-60fps-v1.mp4) *(acuan utama alur cerita 5 babak, narator multi-emosi, Hybrid PBR + DoF bokeh dinamis, cutaway lokal, kaya efek FX, & karakter bulat `faceCam: true`)*

*Arsip 30 fps sebelumnya (tidak diubah):*
- Kotak Komputer v6 ([`src/videos/kotak-komputer/`](../src/videos/kotak-komputer/)) · Lubang Nasi 15 CM v5 ([`src/videos/lubang-nasi/`](../src/videos/lubang-nasi/)) · Kursi Balon 4.900 M v1 ([`src/videos/kursi-balon/`](../src/videos/kursi-balon/))

## Daftar Aturan per Topik

| Modul | File | Cakupan |
|---|---|---|
| **Gaya Visual & Blender** | [`visual-style.md`](./visual-style.md) | Hybrid PBR `pbrMat`, DoF bokeh dinamis, cutaway lokal, FX (`fx.tsx`), `RetroSky`, Blender → GLB |
| **Kamera & Komposisi** | [`camera.md`](./camera.md) | Wajib `roll=0`, sudut mengikuti tiap klausa narasi, freestyle curve + Steadicam, variasi makro/low-angle |
| **Karakter & Aksi** | [`character-action.md`](./character-action.md) | `drawRetro`, `BeanCard` **wajib `faceCam: true` anti-gepeng**, aksi fisik nyata, lip-sync, `retroMotion` |
| **Suara & Audio** | [`audio-voice.md`](./audio-voice.md) | VoxCPM2 (`dodi` multi-emosi + `ara`), Whisper ≥ 0,95, 3-lapis spatial stereo SFX, `-14 LUFS` |
| **QA & Render Colab** | [`render-colab.md`](./render-colab.md) | Lembar kontak QA still & MP4, render GPU T4 Colab (`angle-egl`), optimasi VRAM/kecepatan |

---

## Hook Gaya Kotak Komputer (Wajib untuk Semua Video Baru)
Bukti lapangan: Kotak Komputer (±30 rb) jauh mengalahkan Sawah Tikus (±1 rb). Pola yang membedakan:
1. **Satu tokoh manusia besar di tengah frame 0**, langsung melakukan **hal absurd pada dirinya sendiri** (masuk peti, makan pesawat, dst.). Tanpa pemandangan luas dulu, tanpa hewan/benda kecil sebagai subjek.
2. **Kalimat pertama berbentuk "Pria ini [hal absurd pada dirinya sendiri]..."** dan memicu "kok bisa?", bukan pernyataan netral ("Tiap malam, sawah ini dirampok").
3. **Kisah nyata yang bisa diverifikasi** (sumber ditulis di rancangan; klaim yang tidak terkonfirmasi dinarasikan "mengaku"/"konon"). Fiksi murni dihindari kecuali diminta.
4. **Aksi fisik terbaca dalam 1 dtk** (masuk, ditutup, dipalu, dikunyah) dan ada **punchline manusiawi** di akhir.
5. Subjek harus terbaca di layar HP kecil: tokoh ≥ 45–50% tinggi layar pada 3 dtk pertama, kamera tidak menyembunyikannya di balik rumpun/benda.
6. Cek sebelum render: still frame 0–3 dtk harus lolos "uji 1 detik" (orang asing paham apa yang aneh).

## Alur Cerita & Pembawaan Narator Utama (Pola Wajib 5 Babak)
Setiap video baru wajib mengikuti pola storytelling + visual + narasi gaya **Kereta Pasir**:
1. **Babak 1 — Hook Anomali Instan (0–4 dtk):** langsung aksi aneh/penasaran + judul anomali singkat + *sub-bass punch* + kamera menukik ke detail kunci (tanpa intro/salam).
2. **Babak 2 — Konteks X-Ray + Rival + *Running Gag* (4–15 dtk):** jelaskan mekanisme atau taruhan lewat **cutaway X-Ray 3D lokal** + badge pil diegetik; perkenalkan tokoh rival/pembanding yang meremehkan + sisipkan 1 *running gag* visual mungil (mis. hewan/benda tak terduga) untuk *callback* di akhir.
3. **Babak 3 — Eskalasi 3 Tahap + HUD Progres + Pergantian Mood (15–35 dtk):** uji konflik dalam 3 tingkat kesulitan dengan **HUD progres di atas layar**, pergantian cuaca/pencahayaan dramatis (*golden hour* → cerah → mendung/hujan/malam), serta efek fisik nyata (percikan api, uap, hujan, getaran kamera).
4. **Babak 4 — *Pattern Interrupt* Analogi 3 Detik + Macro Fisika (35–43 dtk):** beri **jeda bedah `0,45 dtk`**, lompat ke set analogi sehari-hari yang kontras cerah (~3–3,5 dtk) agar penonton langsung paham prinsip sains/logikanya, lalu kembali tajam ke *macro close-up* masalah utama.
5. **Babak 5 — Klimaks Payoff + *Callback* Punchline (43–58 dtk):** elemen yang tadinya diremehkan bekerja penuh dengan visual X-Ray/efek memukau, membalikkan keadaan telak, lalu **jeda bedah `0,35–0,45 dtk`** → kalimat penutup pendek berupa *callback* lucu (tanpa "kesimpulannya" dan tanpa ajakan subscribe).
- **Pembawaan Narator (`dodi` VoxCPM2):** kombinasikan gaya dinamis **`tegang`**, **`narasi`**, **`tegas`**, dan **`santai`** per baris naskah agar intonasi hidup seperti pencerita dokumenter ringan; kalimat padat 7–15 kata, jeda rapat `0,06–0,14 dtk` (kecuali 2 jeda bedah `0,45 dtk`), dan **setiap klausa narasi harus langsung terlihat aksi/efek/perubahan kameranya di layar**.

---

## Alur Produksi Wajib (Jangan Dilompati)

1. **Riset & Konsep** — verifikasi fakta, ciri visual tokoh, arsitektur lokasi 3–4 zona terhubung, daftar efek visual per babak, dan properti per ruangan.
2. **Persetujuan Awal (Satu Paket)** — ajukan konsep cerita 5 babak, pemeran, lokasi & daftar efek sebelum membangun adegan.
3. **Bangun Dunia 3D & Pratinjau Visual** — bangun dunia Blender PBR (`blender/<slug>/`) → `public/models/<slug>_world.glb`, susun adegan 60 fps (`src/videos/<slug>/`) lengkap dengan DoF bokeh + FX + karakter `faceCam: true`, lalu cek lembar kontak `Pratinjau<X>` (18 frame) & perbaiki sampai presisi.
4. **Naskah & Audio Master (Colab T4 GPU)** — jalankan `VOX_DEVICE=cuda VOX_FPS=60 python3 scripts/audio/voice_vox.py`, verifikasi skor Whisper (≥ 0,95), lalu mix 3-lapis spatial stereo + `-14 LUFS` lewat `scripts/audio/build_<slug>.py`.
5. **Render Final di Google Colab T4 GPU** — aktifkan NVIDIA EGL/Vulkan ICD (`scripts/render/colab_setup_gpu.sh`), render `--gl=angle-egl --concurrency=$(nproc) --crf=19`, mux audio, lalu cek lembar kontak 18 frame **langsung dari file MP4 final** + `ffprobe` & `ebur128`.
6. **Hentikan Runtime & Push** — pastikan `colab usage` = `0.00/jam`, lalu commit, push ke `main`, dan kirim link download + rekomendasi judul.

## Aturan Retensi YouTube Shorts

- **Frame Rate `60 fps` (video baru)**: komposisi Remotion `fps={60}`, skrip audio `FPS = 60` (`timing.json` → `"fps": 60`), `t30(frame)` & `mouthFreq()` dari `src/engine/fps.ts`.
- **Durasi MAKSIMAL `60 detik` (`≤ 3.600 frame` @60 fps, target 50–58 dtk)**: cerita wajib padat dan tuntas dalam 1 menit.
- **3 Detik Pertama Wajib Memikat (frame `0–180` @60 fps)**: frame 0 langsung aksi paling unik + gerak kamera + judul anomali + sub-bass punch.
- **Tempo Aksi & Visual Selalu Hidup**: tidak boleh ada momen diam > `1 dtk`; gunakan transisi `SteamWipe` 3D antar babak besar.
- **Topik sensitif/nyata**: tokoh terduga tetap dijaga fiktif bila perlu, gunakan bahasa faktual ("diduga", "menurut laporan").
