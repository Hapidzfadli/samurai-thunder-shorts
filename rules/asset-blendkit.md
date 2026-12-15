# Standar Aset Blendkit (BlenderKit) — Mobil, Bangunan, Rel, Alam, Tekstur, Langit

> **Catatan gaya (8 Des 2026):** standar visual kini acuan tank (`rules/gaya-sinematik.md` §8). Properti utama dibuat sendiri dengan `blender/common/gaya_acuan.py`; aset Blendkit foto-scan hanya untuk latar, atau pilih yang *stylized/low poly*, lalu jalankan `gaya_acuan.py restyle <in.glb> <out.glb>`.

Berlaku untuk **semua video baru**: aset 3D diambil dari **Blendkit (BlenderKit) yang sedang trending**, diproses di **Blender (`bpy`)** menjadi `.glb`/tekstur standar, lalu dipakai di Remotion + Three.js. Kit CC0 Kenney/Quaternius tetap boleh sebagai pelengkap (benda kecil, perabot), tetapi **kendaraan, bangunan, rel, pohon, tekstur & langit utama** memakai katalog ini.

## 1. Alat & alur (satu perintah per tahap)
```bash
python3 scripts/kit/blendkit_standar.py kandidat [kategori]     # peringkat trending, tanpa unduh
python3 scripts/kit/blendkit_standar.py bangun [kategori ...]   # unduh -> standarkan di Blender -> katalog
python3 scripts/kit/blendkit_standar.py katalog                 # tulis ulang KATALOG.md
```
- Pipeline: `scripts/kit/blendkit_standar.py` (cari/unduh/katalog) + `blender/common/standarkan_aset.py` (satu proses `bpy` per aset).
- Hasil: `public/models/kit/blendkit/<kategori>/<slug>.glb`, `tekstur/<slug>/{albedo,rough,normal}.jpg`, `langit/<slug>.jpg`, plus `KATALOG.json`, `KATALOG.md`, `CREDITS.json`. File mentah ada di `out/bk/raw/` (tidak di-commit).
- Setelah `bangun`, **wajib cek visual** (lembar kalibrasi) sebelum dipakai di video; arah depan kendaraan & warna bisa meleset.
- **Satu aset tertentu** (dipilih manual dari hasil cari): `BLENDKIT_API_KEY=… python3 scripts/kit/blendkit_ambil.py <kategori/slug> <assetBaseId> '<opsi json>'` (opsi `standarkan_aset.py`: `ukuran`, `rentang`, `long_z`, `tris`, `tex`, `mat`).
- **Mobil "hero" (dekat kamera) jangan di-decimate**: Decimate merobek panel bodi mobil high-poly (serpihan, celah). Pakai `tris` sangat besar + `mat` 200 (contoh Volvo S90 di Mobil Jemuran: 818 rb segitiga, 34 MB, aman di L4). Aset ber-Draco gagal dibaca `bpy` → pilih kandidat lain.
- Arah depan kendaraan: hitung pusat material `Headlight`/`Bumper Front` di `bpy` (sumbu -Y Blender = +Z glTF).

## 2. API key (rahasia)
- Dibaca dari env `BLENDKIT_API_KEY` atau berkas `/root/.blendkit_key` (di luar repo). `.gitignore` memblokir `.blendkit_key`, `*.key`, `.env*`.
- **Jangan** menulis key ke kode, naskah, log, commit, atau PR. Key yang pernah ditempel di chat dianggap bocor ringan: ganti di akun Blendkit bila perlu.
- Di Colab, jangan unggah key; unduh aset dilakukan lokal, Colab hanya menerima hasil standar.

## 3. Cara memilih "trending"
Urutkan hasil pencarian `asset_type:<tipe> is_free:true <kata kunci>` menurut **`score`** (makin tinggi makin populer), lalu saring:
1. Ada glTF/`.glb` (model) atau paket `resolution_1K` (tekstur/langit).
2. Lisensi `cc_zero` atau `royalty_free` (dahulukan `cc_zero` bila skor sama).
3. Ukuran unduhan model ≤ batas kategori (lihat tabel); buang kata kunci salah-kategori (`blok`), wajibkan kata kunci tertentu (`wajib`, mis. kategori `rel`).
4. Satu aset per kata pertama judul (variasi, bukan lima mobil sejenis).
5. Aset yang lolos filter tetap **wajib dicek visual** di lembar kalibrasi (`KalibrasiBlendkitModel` per kategori, `KalibrasiBlendkitTekstur`); kata salah-kategori yang ketahuan ditambahkan ke `blok` di `KATEGORI`.

## 4. Kategori & anggaran
| Kategori | Isi | Ukuran nyata (skala di Blender) | Segitiga maks | Unduhan maks |
|---|---|---|---|---|
| `mobil` | mobil, van, pikap | panjang **4,5 m** | 25.000 | 14 MB |
| `bangunan` | rumah, ruko, kantor | lebar **9 m** | 20.000 | 14 MB |
| `rel-kereta` | lokomotif, gerbong | panjang **18 m** | 40.000 | 12 MB |
| `rel` | potongan rel/jalur (+ rel prosedural gauge 1,435 m: `blender/common/rel_prosedural.py` → `jalur-lurus-10m`, `jalur-lengkung-r40`) | ukuran asli | 15.000 | 14 MB |
| `jalan` | lampu jalan, rambu, bangku, pagar | ukuran asli | 8.000 | 8 MB |
| `alam` | pohon, semak, batu | ukuran asli | 15.000 | 12 MB |
| `properti` | tong, peti, tempat sampah | ukuran asli | 8.000 | 8 MB |
| `tekstur` | aspal, beton, kayu, karat, rumput, bata, tanah, kerikil, pasir, ubin | PBR 1024 px | – | – |
| `langit` | HDRI -> panorama 2048×1024 JPG | – | – | – |

## 4b. Standar berkas model (otomatis oleh `standarkan_aset.py`)
- Satuan **meter**, sumbu-Y ke atas, **titik dasar di tengah-bawah** (alas menyentuh y = 0).
- Kendaraan & rel: sumbu terpanjang sejajar **Z** (arah depan belum dijamin, cek visual).
- Segitiga ≤ batas kategori (Decimate), tekstur ≤ **1024 px**, diekspor **JPEG q85**, **tanpa Draco**.
- **Ekstensi material rusak dibuang** (`KHR_materials_clearcoat/ior/specular/sheen`): aset Blendkit sering membawa IOR 0 / specular tint 2 sehingga bodi tampil putih cermin di Three.js.
- Kamera & lampu bawaan aset dihapus; pencahayaan selalu dari adegan (`rules/visual-style.md`).
- **Metalness dibatasi ≤ 0,45**: gaya ilustrasi tanpa IBL kuat membuat `metalness 1` tampil hitam di Three.js.
- **Kaca `KHR_materials_transmission` diganti alpha blend (α 0,35)**: transmission tanpa pass khusus membuat bodi mobil tampil hitam. Ekstensi `volume` ikut dibuang.
- **Maks 60 material per model** (jumlah draw call). Mobil "baked" dengan 120+ material ditolak otomatis.
- **Decimate multi-pass** (maks 5 putaran); bila segitiga masih > 1,6× batas, aset ditolak otomatis dan kandidat berikutnya diambil.
- **Skala asli dipertahankan** bila ukuran terpanjang masuk rentang wajar kategori (mobil 3,2–6,5 m; bangunan 5–40 m; lokomotif 7–26 m). Di luar rentang dinormalkan ke ukuran nominal, tetapi bila butuh skala di luar 0,12–8× aset **ditolak** (biasanya salah kategori atau skala rusak, mis. kardus 0,5 m sebagai "bangunan").

## 5. Skala dunia di adegan
File berukuran **meter nyata**. Di adegan kalikan dengan `SKALA_DUNIA = tinggi_kartu_tokoh / 1,75` (Dimas 2,2 → ×1,26). Contoh: mobil 4,5 m → `s={5.7}`; rumah 9 m → `s={11.3}`. Jangan campur dua skala di satu adegan.

## 6. Pemakaian di Remotion
Aset berada di `public/models/kit/blendkit/` (nama pakai `blendkit/<kategori>/<slug>`, relatif terhadap `public/models/kit/`).
- Muat model dengan loader GLB proyek (`loadGlbCached("models/kit/blendkit/<kategori>/<slug>.glb")` di `src/engine/glbLoader.tsx`) atau, bila tersedia di branch kerja, `Kit3DProvider urls={["blendkit/<kategori>/<slug>"]}` + `<KitProp name="blendkit/<kategori>/<slug>" s={SKALA_DUNIA} />`. Nama yang dipakai **wajib** dipratmuat.
- Tekstur: muat `albedo.jpg` (sRGB), `rough.jpg`, `normal.jpg` (non-color) dengan `THREE.TextureLoader` di dalam `delayRender`/`continueRender`, ulang tiap ±2 m, material lewat `pbrMat` agar kena pencahayaan 4 lapis.
- Langit: panorama pada kubah langit (`BackSide`), bukan latar datar; atur exposure per adegan.
- Lembar kalibrasi visual (`KalibrasiBlendkitModel`/`KalibrasiBlendkitTekstur`) ada di branch kerja `claude/beautiful-gauss-e4r51c`; di mesin lain cukup render model dalam grid dengan manusia 1,75 m sebagai pembanding skala sebelum dipakai.

## 7. Render Colab
- Paket aset ke Colab **harus menyertakan** berkas `.glb` yang dipakai **dan** semua berkas non-`.glb` kit Kenney (`Textures/colormap.png`). Tanpa itu hasil render pucat putih (pernah terjadi pada "Hacker Gagal").
- Verifikasi MP4 dari file hasil render (lembar QA), jangan hanya dari pratinjau lokal.

## 8. Atribusi & lisensi
- `CREDITS.json` menyimpan judul, pembuat, lisensi, `assetBaseId`. `cc_zero` bebas; `royalty_free` bebas dipakai komersial tanpa membagikan ulang aset mentahnya.
- **Repo ini PUBLIK**: hanya aset `cc_zero` dan buatan sendiri (rel prosedural) yang di-commit. Aset `royalty_free` **tidak di-commit**: `blendkit_standar.py` menulis `public/models/kit/blendkit/.gitignore` otomatis. Di sesi/mesin baru, buat ulang dengan `python3 scripts/kit/blendkit_standar.py bangun` (butuh API key), atau kirim paket aset lokal ke Colab (render memakai file lokal, bukan repo).
- Video hasil render boleh memuat aset `royalty_free` (itu penggunaan, bukan redistribusi aset).

## 9. Hubungan dengan alat lama (`scripts/blendkit_fetch.py`, `public/models/blendkit/bk_*.glb`)
- `blendkit_fetch.py` + `blender/common/normalize_glb.py` = **ambil satu aset spesifik berdasarkan nama** (mis. jip militer untuk satu video). Aset lamanya (`public/models/blendkit/`) tetap valid dan tidak diubah.
- `blendkit_standar.py` = **perpustakaan standar per kategori** (trending, gerbang kualitas, skala nyata, katalog, lisensi). Untuk video baru, cek katalog `public/models/kit/blendkit/KATALOG.md` dahulu; pakai alat lama hanya bila aset yang dibutuhkan belum ada.
- Catatan lisensi: repo ini publik. Aset `royalty_free` yang sudah ter-commit lebih dulu di `public/models/blendkit/` sebaiknya ditinjau ulang (tidak dihapus otomatis); aset baru `royalty_free` tidak di-commit.
