# Karakter Retro & Aturan Aksi Fisik

## 1. Sistem Karakter (`src/characters/`)
- **Mesin Gambar (`drawRetro.ts`)**: kepala bulat putih dengan bayangan cel lavender satu sisi, rambut bergradasi + kilap, mata ekspresif (`senang`, `licik`, `datar`, `kaget`, `marah`, `takut`, `meringis`, `sedih`, `nyengir`), pakaian berdetail (`lapel`, `collar`, `tie`, `pocket`, `pen`, `badge`, `nametag`, `apron`, `belt`, `hat`, `glasses`), garis tinta tebal.
- **Keragaman Bentuk Tubuh (`build`)**: dalam satu video, bedakan siluet antar tokoh memakai `kurus`, `sedang`, `gendut`, `pir`, `kekar`.
- **Kartu 3D (`CharacterCard.tsx`)**:
  - Gunakan `<RetroCard p={...} position={...} height={...} card={CARD} />` (`res={2}`, `faceCam: false, yaw: 0`).
  - `BeanCard` menggunakan ulang **satu** `DataTexture` + `ShaderMaterial` per instance (jauh lebih hemat VRAM & 2× lebih cepat di GPU).
  - Benda di tangan wajib menggunakan `<RetroInHand>` (berbasis `retroHandCanvas` + `beanCanvasToWorld`) sehingga benda 3D terpisah bisa berpindah tangan secara nyata.
- **Pustaka Gerakan (`retroMotion.ts`)**:
  - Semua tokoh aktif wajib memakai `life(f, seed)` (kedip & napas halus — jangan pernah kaku seperti patung).
  - Gerakan berjalan memakai `walkSide(phaseOf(jarak, tinggi))` / `runSide` / `walkFront` agar kaki tidak pernah meluncur di lantai.
  - Pose kunci dinamis memakai `kf(t, keys, base)` dan `mixPose`.

## 2. Animasi Dasar Wajib (Setiap Tokoh)
Setiap tokoh yang tampil — termasuk figuran yang bergerak — **wajib bisa** melakukan gerakan dasar berikut dari **segala arah hadap**, tanpa kaki meluncur dan tanpa loncatan pose:

| Gerakan | Arah hadap wajib | Status di `retroMotion.ts` |
|---|---|---|
| **Jalan** | samping kanan/kiri, depan (mendekat), belakang (menjauh), **diagonal 3/4** (4 arah) | ✅ `walkSide`, `walkFront(back)` · ⚠️ diagonal 3/4 belum ada |
| **Lari** | samping, depan, belakang, diagonal | ✅ `runSide` · ⚠️ lari depan/belakang/diagonal belum ada |
| **Belok/Berbalik** | transisi antar arah hadap (`0,2–0,27 dtk` = 12–16 frame @60), bukan ganti kartu mendadak | ⚠️ belum ada |
| **Jongkok** (turun → tahan → berdiri) | samping & depan | ✅ `crouch` (samping) · ⚠️ depan belum ada |
| **Lompat** (ancang → tolak → melayang → mendarat + *squash*) | samping & depan | ✅ `jump` (samping), `cheer` (depan) |
| **Duduk** (turun ke kursi/lantai → duduk → **berdiri lagi**) | samping & depan | ✅ `sitDown` (samping) · ⚠️ depan & berdiri-dari-duduk belum ada |
| Berlutut, ambil barang, bawa, dorong, tunjuk, lambai, kaget | sesuai adegan | ✅ tersedia |

- Gerakan bertanda ⚠️ **wajib dibuat dulu** di `src/characters/retroMotion.ts` (bersama, bukan di modul video) sebelum dipakai, lalu ditampilkan di `MotionSheetRetro` sebagai bukti QA.
- Arah hadap tokoh harus selalu cocok dengan arah geraknya di dunia 3D (lihat §4 "Arah Hadap Konsisten").

## 3. Tempo Aksi Gesit
Karakter harus terasa **cekatan dan lincah**, bukan lambat seperti boneka:
- Semua durasi di bawah dalam **detik** (frame @60 fps dalam kurung). Pustaka `retroMotion` berbasis 30 fps → panggil dengan `t30(frame)`.
- **Siklus jalan** `≤ 0,8 dtk` (48 frame) per langkah ganda (lari `≤ 0,53 dtk` / 32 frame); jalan biasa default memakai `amp ≥ 1`.
- **Transisi pose** (berdiri → jongkok, ambil barang, menoleh, berbalik) `0,2–0,33 dtk` (12–20 frame); antisipasi singkat `0,1–0,17 dtk` (6–10 frame), lalu aksi langsung — jangan berlama-lama.
- **Lompat penuh `≤ 0,87 dtk` (52 frame)**, **duduk `≤ 0,67 dtk` (40 frame)**, **jongkok `≤ 0,47 dtk` (28 frame)** (durasi lama di pustaka saat ini wajib dipercepat lewat parameter kecepatan, bukan disalin ulang).
- **Overlap aksi**: tokoh boleh mulai aksi berikutnya sebelum aksi sebelumnya selesai penuh (mis. berjalan sambil mulai menoleh/meraih).
- **Tidak ada diam > 1 dtk**: tokoh yang tidak beraksi tetap `life()` + gerak sekunder (menoleh, menggeser berat badan, gestur tangan saat bicara).
- Tetap patuhi hukum fisik di §4: gesit ≠ melompat pose; setiap tahap aksi tetap terlihat, hanya lebih cepat.

## 4. Hukum Utama: Semua Aksi Harus Masuk Akal Secara Fisik
Setiap kejadian yang disebut narasi wajib **terlihat dilakukan langkah demi langkah**, tidak boleh "tiba-tiba sudah terjadi":

- **Benda 3D Terpisah**: nampan nasi, salep, bantal, palu, paku, gelas kopi, senter, dll. adalah objek 3D nyata yang mengikuti posisi tangan karakter.
- **Serah-Terima Halus (Bukan Dilempar!)**:
  1. Pemberi berjalan membawa benda dengan kedua tangan / pose membawa yang jelas,
  2. Membungkuk atau berjongkok di depan sasaran,
  3. Menyorongkan benda pelan-pelan masuk/ke arah penerima (posisi Y stabil, tanpa lompatan parabola!),
  4. Tangan penerima terjulur menyambut tepat saat benda masuk jangkauan,
  5. Penerima menarik benda ke badannya lalu bereaksi.
- **Aksi Multi-Tahap yang Jelas**:
  - Contoh menyusun umpan bantal: pegang Bantal 1 berjalan ke kasur → letakkan → ambil Bantal 2 → tarik selimut → oles salep → berjalan ke celah → berlutut memasukkan kepala.
  - Contoh pemeriksaan sel dramatis: buka pintu geser 3D → jalan masuk ke kasur → singkap selimut → angkat bantal → **lompat kaget mundur** (ekspresi kaget + keringat + garis kejut komik `? !` + zoom-punch & tremor singkat).
- **Arah Hadap Konsisten**:
  - Berjalan menyamping memakai `view: "side"` (plus `flip: true` jika menghadap kiri),
  - Berjalan menjauh memakai `back: true`,
  - Mendekat/dialog memakai `view: "front"` dengan `turn` halus ke lawan bicara.
- **Lip-Sync Sinkron Kata**:
  - Gunakan `talkAt(lines, scene, idx, frame)` dari `src/engine/timing.ts` (di video 60 fps tambahkan `mouthFreq()` sebagai argumen `freq`) untuk `mouthOpen` sehingga mulut bergerak tepat sesuai suku kata audio.
  - Reaksi wajah muncul `0–0,1 dtk` (0–6 frame @60) sebelum kata pemicu di narasi.
