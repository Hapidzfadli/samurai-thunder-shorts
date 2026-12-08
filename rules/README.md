# Aturan Produksi Video YouTube Shorts 3D — Standar Utama "Kereta Pasir"

> **Pembagian acuan:** `kereta-pasir/` = acuan alur 5 babak + Hybrid PBR (fakta/teknik). `sawah-tikus/` = acuan **teknik produksi** dunia toon + kit CC0 ([`dunia-toon-kit.md`](./dunia-toon-kit.md)), **bukan acuan hook**: hasil unggahan hanya ±1 rb tayangan. **`kotak-komputer/` = acuan hook** (±30 rb tayangan): lihat bagian "Hook Gaya Kotak Komputer" di bawah.

Panduan standar produksi kanal **PZClip** (`1080×1920`, **`30 fps`** untuk semua video baru sejak 8 Des 2026, Bahasa Indonesia; video 60 fps sebelumnya tetap seperti adanya).  
**Acuan Utama (Standar Emas Wajib untuk Semua Video Berikutnya):**
- ⭐ **Kenapa Kereta Bawa Pasir? v1 (60 fps)** ([`src/videos/kereta-pasir/`](../src/videos/kereta-pasir/)) → [`exports/kereta-pasir-60fps-v1.mp4`](../exports/kereta-pasir-60fps-v1.mp4) *(acuan utama alur cerita 5 babak, narator multi-emosi, Hybrid PBR + DoF bokeh dinamis, cutaway lokal, kaya efek FX, & karakter bulat `faceCam: true`)*

*Arsip 30 fps sebelumnya (tidak diubah):*
- Kotak Komputer v6 ([`src/videos/kotak-komputer/`](../src/videos/kotak-komputer/)) · Lubang Nasi 15 CM v5 ([`src/videos/lubang-nasi/`](../src/videos/lubang-nasi/)) · Kursi Balon 4.900 M v1 ([`src/videos/kursi-balon/`](../src/videos/kursi-balon/))

## Standar Inti PZClip (wajib untuk semua video baru, ditetapkan 8 Des 2026)
Dua belas syarat di bawah ini adalah patokan QA: video belum boleh dirender final bila salah satunya belum terpenuhi.

1. **Durasi maksimal 50 detik** (`≤ 1.500 frame` @30 fps), target 42–50 dtk. Naskah ±110–125 kata (pada ±150 kata/menit). Bila suara melebihi 50 dtk, **pangkas naskah**; jangan mempercepat audio lebih dari 1,1×.
2. **Dunia 3D, karakter 2.5D.** Tokoh tetap kartu 2D bulat (`RetroCard`, `faceCam: true`) tanpa diubah desainnya, tetapi **menyatu dengan dunia 3D**: bayangan kontak di lantai, warna kartu mengikuti cahaya adegan (tint, sisi gelap, rim), dan ikut kedalaman bidang (DoF).
3. **Gaya animasi toon.** Gerak dilebih-lebihkan tetapi tetap terbaca: antisipasi sebelum aksi, *squash & stretch*, lewat sedikit lalu kembali (*overshoot*), *follow-through*, dan pose penting ditahan 6–10 frame. Kamera dan properti bergerak dengan prinsip yang sama (pegas, *ease*), tidak linear kaku.
4. **Aset menarik: kombinasi Blender + Three.js.** Benda utama (kendaraan, bangunan, pohon, perabot) dari Blender: aset Blendkit trending yang distandarkan (`rules/asset-blendkit.md`) atau rakitan sendiri, diekspor `.glb`. Detail kecil, layar, dan efek dibuat prosedural di Three.js. Hindari bentuk primitif polos yang terlihat "kotak-kotak".
5. **Narasi dan adegan harus cocok.** Setiap klausa narasi punya aksi atau benda yang terlihat di layar **tepat saat kata itu diucapkan** (toleransi ±0,2 dtk, berdasarkan timestamp kata). Angka, nama benda, dan aksi yang disebut wajib tampak (di layar, pada properti, atau lewat gestur). Montase pun begitu: tiap item memperlihatkan aksinya sampai tuntas, bukan sekadar pergantian shot.
6. **Pencahayaan jelas dan realistis.** Empat lapis cahaya (key hangat, fill lembut, rim dingin, bounce) ditambah cahaya praktis (lampu, layar, jendela) yang benar-benar menerangi sekitarnya. Wajah tokoh selalu terbaca, tanpa area hitam pekat atau putih terbakar yang luas. Bayangan lembut dengan bayangan kontak. Adegan gelap tetap punya sumber cahaya yang terlihat.
7. **Tekstur jelas.** Permukaan besar (lantai, dinding, jalan, tanah) memakai tekstur PBR (albedo, normal, roughness) minimal 1024 px, diulang sesuai ukuran nyata (±1–2 m per pola), tanpa buram atau melar. Tulisan di layar, papan, dan tanda dibuat besar dan tajam (kanvas ≥ 768 px).
8. **Latar ramai, properti halus.** Tiap set berisi ±40–80 benda dalam tiga lapis (depan, tengah, belakang). Tepi properti dibulatkan (`RBox`/bevel), silinder ≥ 24 segmen, tanpa sudut patah kasar, celah, atau *z-fighting*. Ramai tetapi tertata: warna selaras palet adegan dan tidak menutupi tokoh.
9. **Ukuran benda sesuai skala nyata** terhadap tokoh (tinggi manusia 1,75 m × `SKALA_DUNIA`). Rujukan: meja 0,75 m, dudukan kursi 0,45 m, pintu 2,0 m, kaleng 0,12 m, cangkir 0,10 m, laptop 0,35 m lebar, motor 1,9 m panjang, mobil 4,5 m, dinding rumah 3 m. Wajib dicek di lembar kalibrasi sebelum menyusun adegan.
10. **Posisi tokoh terhadap kamera diperhatikan.** Tokoh utama ≥ 40% tinggi layar pada shot medium/close (≥ 45% di 3 dtk pertama), mata di sekitar garis sepertiga atas, tidak terhalang benda depan, tidak terpotong tepi, dan tidak tertutup subtitle (zona y 1380–1500 px) atau HUD (y < 260 px). Kartu 2D selalu menghadap kamera atau 3/4, tidak pernah dari samping atau belakang.
11. **Cerita relevan dengan zaman sekarang**: dekat dengan keseharian penonton Indonesia saat ini (HP, wifi dan kuota, ojol, dompet digital, kerja remote, AI, belanja online, kos, macet, harga naik). Bahasa lisan kekinian tanpa kata kasar; tanpa merek atau logo asli.
12. **Lebih detail.** Setiap shot punya minimal satu detail kecil yang hidup (uap kopi, LED berkedip, kabel atau daun bergoyang, debu dalam sinar, kucing bergerak), dan semua tokoh latar ikut bergerak.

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
1. **Babak 1 — Hook Anomali Instan (0–3 dtk):** langsung aksi aneh/penasaran + judul anomali singkat + *sub-bass punch* + kamera menukik ke detail kunci (tanpa intro/salam).
2. **Babak 2 — Konteks X-Ray + Rival + *Running Gag* (3–12 dtk):** jelaskan mekanisme atau taruhan lewat **cutaway X-Ray 3D lokal** + badge pil diegetik; perkenalkan tokoh rival/pembanding yang meremehkan + sisipkan 1 *running gag* visual mungil (mis. hewan/benda tak terduga) untuk *callback* di akhir.
3. **Babak 3 — Eskalasi 3 Tahap + HUD Progres + Pergantian Mood (12–28 dtk):** uji konflik dalam 3 tingkat kesulitan dengan **HUD progres di atas layar**, pergantian cuaca/pencahayaan dramatis (*golden hour* → cerah → mendung/hujan/malam), serta efek fisik nyata (percikan api, uap, hujan, getaran kamera).
4. **Babak 4 — *Pattern Interrupt* Analogi 3 Detik + Macro Fisika (28–35 dtk):** beri **jeda bedah `0,45 dtk`**, lompat ke set analogi sehari-hari yang kontras cerah (~3–3,5 dtk) agar penonton langsung paham prinsip sains/logikanya, lalu kembali tajam ke *macro close-up* masalah utama.
5. **Babak 5 — Klimaks Payoff + *Callback* Punchline (35–50 dtk):** elemen yang tadinya diremehkan bekerja penuh dengan visual X-Ray/efek memukau, membalikkan keadaan telak, lalu **jeda bedah `0,35–0,45 dtk`** → kalimat penutup pendek berupa *callback* lucu (tanpa "kesimpulannya" dan tanpa ajakan subscribe).
- **Pembawaan Narator (`dodi` VoxCPM2):** kombinasikan gaya dinamis **`tegang`**, **`narasi`**, **`tegas`**, dan **`santai`** per baris naskah agar intonasi hidup seperti pencerita dokumenter ringan; kalimat padat 7–15 kata, jeda rapat `0,06–0,14 dtk` (kecuali 2 jeda bedah `0,45 dtk`), dan **setiap klausa narasi harus langsung terlihat aksi/efek/perubahan kameranya di layar**.

---

## Alur Produksi Wajib (Jangan Dilompati)

1. **Riset & Konsep** — verifikasi fakta, ciri visual tokoh, arsitektur lokasi 3–4 zona terhubung, daftar efek visual per babak, dan properti per ruangan.
2. **Persetujuan Awal (Satu Paket)** — ajukan konsep cerita 5 babak, pemeran, lokasi & daftar efek sebelum membangun adegan.
3. **Bangun Dunia 3D & Pratinjau Visual** — bangun dunia Blender PBR (`blender/<slug>/`) → `public/models/<slug>_world.glb`, susun adegan 30 fps (`src/videos/<slug>/`) lengkap dengan DoF bokeh + FX + karakter `faceCam: true`, lalu cek lembar kontak `Pratinjau<X>` (18 frame) & perbaiki sampai presisi.
4. **Naskah & Audio Master (Colab T4 GPU)** — jalankan `VOX_DEVICE=cuda VOX_FPS=30 python3 scripts/audio/voice_vox.py`, verifikasi skor Whisper (≥ 0,95), lalu mix 3-lapis spatial stereo + `-14 LUFS` lewat `scripts/audio/build_<slug>.py`.
5. **Render Final di Google Colab T4 GPU** — aktifkan NVIDIA EGL/Vulkan ICD (`scripts/render/colab_setup_gpu.sh`), render `--gl=angle-egl --concurrency=$(nproc) --crf=19`, mux audio, lalu cek lembar kontak 18 frame **langsung dari file MP4 final** + `ffprobe` & `ebur128`.
6. **Hentikan Runtime & Push** — pastikan `colab usage` = `0.00/jam`, lalu commit, push ke `main`, dan kirim link download + rekomendasi judul.

## Aturan Retensi YouTube Shorts

- **Frame Rate `30 fps` (semua video baru sejak 8 Des 2026)**: komposisi Remotion `fps={30}`, skrip audio `FPS = 30` (`timing.json` → `"fps": 30`), `VOX_FPS=30`. Selalu oper fps secara eksplisit: `life(f, seed, 30)`, `faceAt(f, { fps: 30, … })`, `bodyAt(f, { fps: 30, … })`, `mouthFreq(30)` (bawaan `faceLife`/`bodyLife` masih 60 demi video lama). Video 60 fps sebelumnya (Kereta Pasir, Hacker Gagal, dll.) tidak diubah.
- **Durasi MAKSIMAL `50 detik` (`≤ 1.500 frame` @30 fps, target 42–50 dtk)**: cerita wajib padat dan tuntas; pangkas naskah, jangan mempercepat audio lebih dari 1,1×.
- **3 Detik Pertama Wajib Memikat (frame `0–90` @30 fps)**: frame 0 langsung aksi paling unik + gerak kamera + judul anomali + sub-bass punch.
- **Tempo Aksi & Visual Selalu Hidup**: tidak boleh ada momen diam > `1 dtk`; gunakan transisi `SteamWipe` 3D antar babak besar.
- **Topik sensitif/nyata**: tokoh terduga tetap dijaga fiktif bila perlu, gunakan bahasa faktual ("diduga", "menurut laporan").
