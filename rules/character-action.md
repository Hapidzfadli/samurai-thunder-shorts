# Karakter Retro & Aturan Aksi Fisik

## 1. Sistem Karakter (`src/characters/`)
- **Mesin Gambar (`drawRetro.ts`)**: kepala bulat putih dengan bayangan cel lavender satu sisi, rambut bergradasi + kilap, mata ekspresif (`senang`, `licik`, `datar`, `kaget`, `marah`, `takut`, `meringis`, `sedih`, `nyengir`), pakaian berdetail (`lapel`, `collar`, `tie`, `pocket`, `pen`, `badge`, `nametag`, `apron`, `belt`, `hat`, `glasses`), garis tinta tebal.
- **Keragaman Bentuk Tubuh (`build`)**: dalam satu video, bedakan siluet antar tokoh memakai `kurus`, `sedang`, `gendut`, `pir`, `kekar`.
- **Kartu 3D (`CharacterCard.tsx`)**:
  - Gunakan `<RetroCard p={...} position={...} height={...} card={CARD} />` (`res={2}`, `faceCam: false, yaw: 0`).
  - `BeanCard` menggunakan ulang **satu** `DataTexture` + `ShaderMaterial` per instance (jauh lebih hemat VRAM & 2× lebih cepat di GPU).
  - Benda di tangan wajib menggunakan `<RetroInHand>` (berbasis `retroHandCanvas` + `beanCanvasToWorld`) sehingga benda 3D terpisah bisa berpindah tangan secara nyata.
- **Pustaka Gerakan (`retroMotion.ts`, kalibrasi 60 fps)**:
  - Semua tokoh aktif wajib memakai `life(f, seed, 60)` dan `breathe(f, seed, 60)` pada video 60 fps (kedip & napas tetap natural, jangan pernah kaku seperti patung).
  - Gerakan berjalan memakai `walkSide(phaseOf(jarak, tinggi))` / `runSide` / `walkFront` berbasis jarak nyata sehingga otomatis mulus pada 60 fps dan kaki tidak pernah meluncur di lantai.
  - Pose kunci dinamis memakai `kf(t, keys, base)` dan `mixPose` — untuk aksi bawaan berpatokan 30 fps, oper `f * 0.5` (atau pakai progres `0..1` dari `progOf`).

## 2. Hukum Utama: Semua Aksi Harus Masuk Akal Secara Fisik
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
- **Arah Hadap Lengkap (4 Arah + 3/4 + 9 Ekspresi)**:
  - Setiap pemeran utama wajib dicek di lembar putaran 4 arah (`Depan`, `Samping Kanan / sideR`, `Belakang / back`, `Samping Kiri / sideL`, + `3/4 Kiri/Kanan`) beserta 9 ekspresi wajah (`senang`, `nyengir`, `licik`, `datar`, `kaget`, `takut`, `meringis`, `marah`, `sedih`).
  - Berjalan/beraksi menyamping memakai `view: "sideR"` (menghadap kanan) atau `view: "sideL"` (menghadap kiri),
  - Memunggungi kamera/menunjuk latar memakai `view: "back"` (`BASE_BACK`),
  - Mendekat/dialog memakai `view: "front"` dengan `turn` halus ke lawan bicara.
- **Lip-Sync Sinkron Kata (60 fps)**:
  - Gunakan `talkAt(lines, scene, idx, frame, 0.46)` pada video 60 fps (`0.92` untuk arsip 30 fps) dari `src/engine/timing.ts` agar gerak mulut tepat sesuai suku kata audio.
  - Reaksi wajah muncul `0–6 frame` (pada 60 fps, ~0–0,1 dtk) sebelum kata pemicu di narasi.
