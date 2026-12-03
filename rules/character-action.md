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
- **Arah Hadap Konsisten**:
  - Berjalan menyamping memakai `view: "side"` (plus `flip: true` jika menghadap kiri),
  - Berjalan menjauh memakai `back: true`,
  - Mendekat/dialog memakai `view: "front"` dengan `turn` halus ke lawan bicara.
- **Lip-Sync Sinkron Kata**:
  - Gunakan `talkAt(lines, scene, idx, frame)` dari `src/engine/timing.ts` untuk `mouthOpen` sehingga mulut bergerak tepat sesuai suku kata audio.
  - Reaksi wajah muncul `0–3 frame` sebelum kata pemicu di narasi.
