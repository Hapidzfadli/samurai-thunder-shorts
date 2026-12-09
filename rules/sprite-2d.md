# Tokoh Sprite 2D di Dunia 3D (standar sejak 9 Des 2026)

Tokoh = **gambar sprite 2D buatan pengguna** (dibuat di Gemini dengan lampiran referensi) yang dipasang sebagai
kartu billboard di dunia 3D kampung/kota. Acuan implementasi: **[`src/videos/kambing-kabur/`](../src/videos/kambing-kabur/)**
→ `exports/kambing-kabur-30fps.mp4` (44 dtk). Mesin kartu: [`src/videos/dimas-genteng/sprite.tsx`](../src/videos/dimas-genteng/sprite.tsx).
Aturan ini menggantikan `RetroCard`/kapsul 2.5D untuk video bertokoh sprite (tokoh 3D/2.5D sudah ditolak pengguna).

## 1. Membuat sprite (oleh pengguna di Gemini)
- Lampirkan **gambar referensi tokoh** (`exports/referensi-sprite/ref-*.png`) + `contoh-format-8-frame.png`, supaya
  wajah, pakaian, warna, garis tinta tebal & cel-shading tetap seragam.
- Satu gambar = **satu gerakan = satu baris 8 frame** (boleh 6), seluruh badan, skala sama, kaki di satu garis,
  jarak antar-frame lega, **latar transparan**, **tanpa bayangan tanah, tanpa teks/angka, tanpa bingkai**.
- Prompt ditulis dalam bahasa Inggris dan digabung jadi satu (Gemini bisa membuat banyak gambar sekaligus);
  bila berhenti di tengah: *"Continue with item N to M, same rules."*
- Gerakan samping cukup menghadap **kanan** (dibalik otomatis). Versi kotor/basah tidak perlu digambar
  (varian `lumpur`/`basah` dibuat kode), kecuali pose yang memang berlumur (mis. `*_lumpur`).

### Set wajib per tokoh yang bergerak
| Set | Isi | Dipakai untuk |
|---|---|---|
| `<tokoh>_putar1..8` | 8 tampak berdiri: depan, ¾ depan-kanan, kanan, ¾ belakang-kanan, belakang, ¾ belakang-kiri, kiri, ¾ depan-kiri | transisi belok + tokoh diam menghadap arah tertentu |
| `<tokoh>_jalan` / `_lari` | siklus samping (menghadap kanan) | gerak menyamping |
| `<tokoh>_jalan_depan` / `_lari_depan` | siklus mendekati kamera | gerak ke arah kamera |
| `<tokoh>_jalan_belakang` / `_lari_belakang` | siklus menjauhi kamera | gerak menjauh |
| aksi khusus | mis. `dimas_nyelam`, `rt_terpeleset`, `ijah_ember` | beat cerita |

**Jangan** memakai sprite setengah badan (mis. `dimas_ekspresi`) di dunia: kartunya berdiri di tanah dan wajah
jadi raksasa. Untuk close-up ekspresi gunakan pose seluruh badan + kamera mendekat.

## 2. Memproses sprite (Claude)
1. **Potong**: `python3 -I scripts/sprite/potong_sprite.py LEMBAR.png nama [n]` — per objek alfa (aman untuk
   frame yang bersentuhan), buang garis tiang, bayangan abu, angka; isi piksel transparan dengan warna tinta.
   Selalu buat **lembar cek** semua frame & lihat sebelum lanjut.
2. **Perbesar**: `scripts/sprite/upscale_colab.py` di Colab GPU (Real-ESRGAN x4 anime 6B → turunkan ½ = 2× tajam).
3. **Pasang**: `python3 scripts/sprite/pasang_sprite.py out/sprite/besar public/sprites/<set> <sprite.json> "awalan=frame:tinggi_m" ...`
   → `.webp` + metadata (`kakiX/kakiY` titik injak, `mpp` meter/piksel). Skala dihitung **per lembar** dari satu
   frame acuan; patokan tinggi: Dimas 1,74 m, Pak RT 1,62, Bu Ijah 1,58, kambing 0,98 (samping), ayam 0,52;
   jalan ≈ 0,99×, lari ≈ 0,96×, duduk ≈ 0,6×. Wajib cek **deret skala nyata** (semua tokoh berjejer) sebelum dipakai.
4. Hapus sprite yang tak dipakai bila pengguna minta; sprite yang dipakai video dipreload lewat `DIPAKAI` (regex) +
   `useMuatSprite` — nama set baru harus ditambahkan ke regex itu.

## 3. Gerak & belok mulus (kode)
- **Lintasan melengkung**: posisi tokoh dari titik kunci `[frame, x, z]` lewat Catmull-Rom (`lintas()`); arah hadap =
  turunan kurva → tikungan membulat, tidak patah.
- **Pemilih tampak per sudut** (`tampak()`): sudut gerak relatif kamera `rel = arah − atan2(kamera − tokoh)`:
  `cos(rel) > 0,72` → set `_depan`; `< −0,72` → `_belakang`; selain itu samping (dibalik kiri/kanan otomatis).
- **Transisi belok**: bila tampak berubah dalam 5 frame terakhir (shot yang sama), tampilkan `<tokoh>_putar<i>`
  dengan `i = round(rel/45°) mod 8 + 1` → tokoh terlihat memutar badan, bukan terbalik mendadak.
- Siklus gerak ditandai `cyc: { k, g, fps }` pada data tokoh; pose aksi tanpa `cyc` tidak diubah.
- Kartu selalu menghadap kamera (billboard), bayangan kontak lembut dibuat kode; tetesan air/lumpur, `lompat`,
  `napas`, `bob`, `condong` lewat prop `gerak`.

## 4. Kamera & bingkai (pelajaran video Kambing Kabur)
- Tokoh utama **utuh di bingkai setiap detik**, tinggi ±35–60% layar; jarak kamera ke tokoh berdiri ≥ 2,5 m
  (fov 40–46). Kamera terlalu dekat = adegan tak terlihat.
- Jangan menaruh tokoh tepat di belakang **tiang listrik/lampu/pilar pagar**; periksa garis pandang kamera→tokoh.
- Kartu horizontal (melayang, tiarap) berjangkar di kaki → beri ruang ke arah kepala.
- Waspadai *overshoot* spline kamera saat titik kunci berbelok tajam; pecah jadi dua shot bila sudut berubah besar.
- QA wajib: **lembar 1 frame per detik** dari MP4 (`ffmpeg -vf "fps=1,scale=180:320,tile=15x3"`), bukan hanya
  beberapa titik pilihan. Perbaiki langsung tiap detik yang kosong/terpotong sebelum mengirim.

## 5. Suara hewan
Pakai **rekaman asli berlisensi bebas** (domain publik/CC0), bukan sintesis. Contoh: embik kambing dari Wikimedia
Commons "Herd of goats bleating" (domain publik) → `public/sfx/kambing_embik1-4.wav`. Unduh dengan User-Agent
generik (tanpa data pribadi); catat sumber & lisensi di komentar skrip audio.
