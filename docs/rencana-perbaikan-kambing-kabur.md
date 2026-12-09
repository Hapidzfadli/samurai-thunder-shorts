# Rencana Perbaikan — "Kambing Pak RT Kabur"

Versi saat ini: [`kambing-kabur-30fps.mp4`](https://github.com/Hapidzfadli/samurai-thunder-shorts/releases/download/video-kambing-kabur-30fps/kambing-kabur-30fps.mp4) (44 dtk), lembar cek per detik `exports/qa/kambing-kabur-qa.jpg`.

## A. Bingkai kamera yang masih kurang (dari cek per detik)

| Detik | Frame | Masalah | Perbaikan |
|---|---|---|---|
| 10–11 | 300–330 | "nasi kotak": Dimas cuma tangannya yang terlihat di pinggir kiri | kamera mundur & geser kiri supaya Dimas utuh + meja nasi kotak di kanan |
| 31 | ~930 | "Lalu Bu": gambar kosong sebelum Bu Ijah masuk | shot H dimulai lebih awal & langsung membingkai Bu Ijah datang dari gang |
| 32–33 | 960–1000 | Bu Ijah + ember kecil di belakang, Pak RT terlalu besar di depan | kamera pindah ke sisi Bu Ijah; Pak RT di tepi bawah, Bu Ijah ≥ 45% tinggi layar |

Aturan cek (berlaku untuk semua video sprite):
- Tokoh utama setiap detik harus utuh di bingkai, tinggi 35–60% layar; tidak boleh tertutup tiang/dinding.
- Jarak kamera ke tokoh berdiri ≥ 2,5 m (fov 40–46); close-up wajah hanya bila memang disengaja.
- Selalu cek lembar **1 frame per detik** (bukan beberapa titik saja) sebelum mengirim.

## B. Gerak belok kiri/kanan/depan/belakang yang mulus

Penyebab patah-patah sekarang:
1. Sprite hanya punya tampak **samping** (+ beberapa tampak depan diam). Saat tokoh berjalan menjauh/mendekat kamera, yang tampil tetap tampak samping.
2. Saat arah berubah kiri↔kanan, kartu sprite **langsung dibalik** (cermin) dalam 1 frame.
3. Lintasan jalan berupa garis patah, sehingga arah hadap meloncat di setiap tikungan.

Perbaikan kode (tanpa sprite baru):
- **Balik halus**: kartu "diputar" lewat skala X 1 → 0 → −1 selama ±5 frame (gaya kertas berputar), bukan cermin instan.
- **Lintasan melengkung**: titik lintasan dihaluskan (kurva Catmull-Rom) dan sudut hadap diredam, jadi tikungan berbelok perlahan.
- **Pilih tampak menurut sudut**: dari arah gerak relatif ke kamera → depan / ¾ depan / samping / ¾ belakang / belakang; pergantian tampak memakai frame transisi ¾ + sedikit silang-pudar (2–3 frame).

Sprite baru yang dibutuhkan (dibuat pengguna di Gemini, PNG transparan, 8 frame per baris):

| Tokoh | Lembar |
|---|---|
| Dimas | `dimas_putar` (8 arah berdiri), `dimas_jalan_depan`, `dimas_jalan_belakang`, `dimas_lari_depan`, `dimas_lari_belakang` |
| Pak RT | `rt_putar`, `rt_lari_depan`, `rt_lari_belakang` |
| Bu Ijah | `ijah_putar`, `ijah_jalan_depan`, `ijah_jalan_belakang` |
| Kambing | `kambing_putar`, `kambing_lari_depan`, `kambing_lari_belakang` (opsional: `kambing_jalan_depan`, `kambing_jalan_belakang`) |

`*_putar` = 8 tampak berdiri: depan, ¾ depan-kanan, kanan, ¾ belakang-kanan, belakang, ¾ belakang-kiri, kiri, ¾ depan-kiri.

## C. Urutan kerja
1. Kode balik halus + lintasan melengkung (langsung terasa, tanpa sprite baru).
2. Perbaiki 3 bingkai kamera di bagian A.
3. Setelah sprite baru datang: potong, bersihkan, perbesar (Real-ESRGAN), samakan skala, lalu pasang pemilih tampak per sudut.
4. Render ulang, cek lembar per detik, kirim.
