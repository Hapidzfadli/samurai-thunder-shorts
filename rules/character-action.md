# Karakter 2.5D & Aturan Aksi Fisik — acuan "Tank Doormat"

## 0. STANDAR DEFAULT TOKOH: gaya "Hacker Gagal" — `drawRetro` / `RetroCard` (berlaku 9 Des 2026)
Semua tokoh video baru **dibuat dengan sistem `src/characters/`**: `drawRetro` (gambar) + `RetroCard` (kartu di dunia 3D),
gaya "Hacker Gagal". Ini **default tanpa pengecualian** kecuali pengguna meminta lain. Yang sudah tersedia dan wajib dipakai:

- **4 tampak**: depan (`front`), samping kanan (`sideR`), samping kiri (`sideL`), belakang (`back`) (+ 3/4 bila ada).
- **13 ekspresi**: `senang`, `nyengir`, `licik`, `datar`, `kaget`, `takut`, `meringis`, `marah`, `sedih` + (13 Des 2026) `tertawa`, `bingung`, `bangga`, `lega`; wajah ikut **tag narasi** otomatis (§6a).
- **Sisi cahaya**: bayangan cel satu sisi mengikuti arah matahari golden hour (selaraskan dengan cahaya dunia).
- **Gerak hidup**: `faceAt` (mood, kedip, lirikan), `visemeAt` (bentuk mulut per vokal + kenyaringan suara, §6b; `lipSync` lama = cadangan), `bodyAt` (sikap, gestur, jalan), `retroMotion` (`act()`, `idleAlive()`); detail & kode di §1–§2c.
- **Aksi sinkron narasi**: tindakan yang disebut narasi dikerjakan tokoh dengan alat, kontak tepat di kata kerja (`aksiAt`, aksi kerja `gali cangkul timba tabur sapu aduk`); urutan kerja & API di §5.
- **Ciri khas per tokoh**: lewat data `p` (rambut, `build`, pakaian `lapel/collar/tie/apron/…`, `hat`, `glasses`), bukan kode baru per tokoh.
- Pasang: `<RetroCard p={{ ...TOKOH, ...body, ...face }} position height card={CARD_PBR} res={2} faceCam />`.
- **Warga figuran beragam**: `wargaAcak(seed)` (anak, lansia, hijab, peci; §6c). **Semua tokoh & warga berkepala putih khas "Hacker Gagal"** (permintaan pengguna 13 Des 2026); kulit beragam hanya bila diminta (`kulit: true`).
- **Bentuk tangan**: `handL`/`handR` = `bulat`·`genggam`·`tunjuk`·`jempol`·`telapak` (§6d).
- **Wajib lembar pemeran** (4 tampak × 13 ekspresi) untuk disetujui pengguna sebelum adegan dibangun.
- Tetap **tidak memakai** kapsul 3D, tokoh 3D/2.5D berangka, maupun sprite gambar luar (Gemini).
- Penyesuaian ke Gaya Utama: tokoh latar banyak & ikut bergerak, bayangan kontak, ikut DoF & grading, dunia tanpa outline sementara tokoh tetap berkontur.

> Pengganti: bagian di bawah ini (`tokoh2d.tsx` / `Kapsul`, ditetapkan sebelumnya hari yang sama) kini **arsip teknik**
> (dipakai Dimas Genteng & `uji-acuan`). Jangan dipakai untuk tokoh baru kecuali diminta; fitur baru ditambahkan di `src/characters/`.

### 0b. Arsip: ilustrasi 2D `tokoh2d.tsx` (Dimas Genteng, uji-acuan)
Gaya "bocah hacker" dari lembar pemeran Dimas Genteng (`LembarDimasGenteng` → `exports/qa/dimas-genteng-tokoh.png`).

- **Mesin**: [`src/videos/uji-acuan/tokoh2d.tsx`](../src/videos/uji-acuan/tokoh2d.tsx) — `gambarTokoh()` menggambar ulang tokoh
  tiap frame di kanvas; komponen `Kapsul` (nama historis, isinya kartu 2D) memasangnya di dunia (selalu menghadap kamera,
  bayangan kontak di kaki, mata melirik ke arah hadap). Hewan: [`hewan2d.tsx`](../src/videos/uji-acuan/hewan2d.tsx) `KartuHewan`
  (`kambing`, `ayam`; `walk`, `lumpur`, `kepak`, `kaget`, `mbek`). Diimpor lewat `../uji-acuan/kit`.
- **Ciri gaya**: kepala bulat putih bergradasi halus + garis tinta tebal, mata besar/titik + alis tebal, wajah 2D
  (`wajah()`), badan pakaian kotak membulat bergradasi tepi, lengan & kaki **garis hitam** (siku/lutut menekuk),
  tangan kulit polos (`tangan: "polos"`) atau sarung tangan, sepatu/sandal bersol gelap.
- **Ciri khas per tokoh** lewat data `Soldier` (contoh lengkap: [`src/videos/dimas-genteng/cast.ts`](../src/videos/dimas-genteng/cast.ts)):
  `hat` (`hoodie`, `peci`, `sanggul`, `kupluk`, `helm`, `beret`, …), `outfit.style` (`hoodie`, `batik`, `daster`, …;
  `sarung`/`rok`, `buncit`, `kerah`), aksesori `kacamata`, `headphone`, `kumis`, `peluit`, `rol`, `ember`, `wajan`,
  `mic`, `remot`, `basah`. Tokoh baru = tambah entri `Soldier` baru; fitur gambar baru ditambahkan di `tokoh2d.tsx`
  (bersama, opsional, tidak mengubah tokoh lama).
- **Gerak & ekspresi**: `expr` (`senang`, `sombong`, `kaget`, `marah`, `lesu`, `datar`, …), `mouth` (lip-sync 0..1),
  `blink`, `walk` (fase langkah), `wave`/`armL` (lengan), `siku`, `half` (setengah badan di jendela). Tokoh tidak boleh
  diam kaku: selalu ada kedip, napas/goyang kecil, mulut ikut narasi saat bicara (§2b berlaku).
- **Wajib lembar pemeran** (komposisi `Lembar<Video>` seperti `src/videos/dimas-genteng/lembar.tsx`) untuk disetujui
  pengguna sebelum adegan dibangun.
- **Gerakan = fungsi kode** di [`src/videos/uji-acuan/gerakan2d.tsx`](../src/videos/uji-acuan/gerakan2d.tsx): tiap gerakan
  (`JALAN`, `LARI`, `LAMBAI`, `TUNJUK`, `KAGET`, `LOMPAT`, `MENCUCI`, …) memberi tambahan data tokoh per fase `t` (pose
  lengan/siku/kaki lewat `s.pose`, ekspresi, mulut, aksesori, `angkat` untuk lompatan). Di adegan:
  `<Kapsul s={{ ...TOKOH, ...gerakDi(MENCUCI, f, f0) }} />`. Gerakan baru dibuat **seperlunya** dari Daftar Gerakan
  papan cerita (rules/README.md Alur Produksi langkah 2) dan wajib tampil di **Lembar Gerakan** (`<LembarGerakan>`,
  satu baris per gerakan, 6 frame contoh) untuk disetujui bersama lembar pemeran.
- **Kamera**: tokoh utama utuh di bingkai setiap detik, tinggi ±35–60% layar, jarak ≥ 2,5 m (fov 40–46), tidak tertutup
  tiang/dinding; QA wajib lembar **1 frame per detik** dari MP4 sebelum dikirim.
- **Suara hewan**: rekaman asli berlisensi bebas (domain publik/CC0), mis. `public/sfx/kambing_embik1-4.wav`.

Aturan gerakan dasar (§2), gerakan hidup (§2b), animasi toon (§2c) dan aksi fisik (§4) berlaku untuk semua tokoh.

## 1. Sistem Karakter DEFAULT (`src/characters/`)
- **Mesin Gambar (`drawRetro.ts`)**: kepala bulat putih dengan bayangan cel lavender satu sisi, rambut bergradasi + kilap, mata ekspresif (`senang`, `licik`, `datar`, `kaget`, `marah`, `takut`, `meringis`, `sedih`, `nyengir`), pakaian berdetail (`lapel`, `collar`, `tie`, `pocket`, `pen`, `badge`, `nametag`, `apron`, `belt`, `hat`, `glasses`), garis tinta tebal.
- **Keragaman Bentuk Tubuh (`build`)**: dalam satu video, bedakan siluet antar tokoh memakai `kurus`, `sedang`, `gendut`, `pir`, `kekar`.
- **Kartu 3D (`CharacterCard.tsx`)**:
  - Gunakan `<RetroCard p={...} position={...} height={...} card={CARD_PBR} />` dengan **`res={2}` dan wajib `faceCam: true`** pada semua adegan kamera diagonal/freestyle 3D (`BeanCard` menggunakan billboard Y-dunia sejati dengan kompensasi rotasi parent, sehingga karakter **selalu bulat proporsional dan tidak pernah gepeng** meski dilihat dari sudut 45°–60° atau di atas kendaraan bergerak/menanjak!).
  - `BeanCard` menggunakan ulang **satu** `DataTexture` + `ShaderMaterial` per instance (jauh lebih hemat VRAM & 2× lebih cepat di GPU).
  - Benda di tangan wajib menggunakan `<RetroInHand>` (berbasis `retroHandCanvas` + `beanCanvasToWorld`) sehingga benda 3D terpisah bisa berpindah tangan secara nyata dan tetap sejajar dengan karakter `faceCam: true`.
- **Pustaka Gerakan (`retroMotion.ts`, berbasis 30 fps)**:
  - Semua tokoh aktif wajib memakai `life(f, seed, 30)` dan `breathe(f, seed, 30)` pada video baru 30 fps (video 60 fps lama: `60`) (kedip & napas tetap natural, jangan pernah kaku seperti patung).
  - Gerakan berjalan memakai `walkSide(phaseOf(jarak, tinggi))` / `runSide` / `walkFront` berbasis jarak nyata sehingga otomatis mulus pada 30 maupun 60 fps dan kaki tidak pernah meluncur di lantai.
  - Pose kunci dinamis memakai `kf(t, keys, base)` dan `mixPose` — untuk aksi bawaan berpatokan 30 fps, oper `f * 0.5` (atau pakai progres `0..1` dari `progOf`).

## 2. Animasi Dasar Wajib (Setiap Tokoh)
Setiap tokoh yang tampil — termasuk figuran yang bergerak — **wajib bisa** melakukan gerakan dasar berikut dari **segala arah hadap**, tanpa kaki meluncur dan tanpa loncatan pose:

| Gerakan | Arah hadap wajib | Status di `retroMotion.ts` |
|---|---|---|
| **Jalan** | samping kanan/kiri, depan (mendekat), belakang (menjauh), **diagonal 3/4** (4 arah) | ✅ `walkSide`, `walkFront(back)` · ⚠️ diagonal 3/4 belum ada |
| **Lari** | samping, depan, belakang, diagonal | ✅ `runSide` · ⚠️ lari depan/belakang/diagonal belum ada |
| **Belok/Berbalik** | transisi antar arah hadap (`0,2–0,27 dtk` = 6–8 frame @30), bukan ganti kartu mendadak | ⚠️ belum ada |
| **Jongkok** (turun → tahan → berdiri) | samping & depan | ✅ `crouch` (samping) · ⚠️ depan belum ada |
| **Lompat** (ancang → tolak → melayang → mendarat + *squash*) | samping & depan | ✅ `jump` (samping), `cheer` (depan) |
| **Duduk** (turun ke kursi/lantai → duduk → **berdiri lagi**) | samping & depan | ✅ `sitDown` (samping) · ⚠️ depan & berdiri-dari-duduk belum ada |
| Berlutut, ambil barang, bawa, dorong, tunjuk, lambai, kaget | sesuai adegan | ✅ tersedia |

- Gerakan bertanda ⚠️ **wajib dibuat dulu** di `src/characters/retroMotion.ts` (bersama, bukan di modul video) sebelum dipakai, lalu ditampilkan di `MotionSheetRetro` sebagai bukti QA.
- Arah hadap tokoh harus selalu cocok dengan arah geraknya di dunia 3D (lihat §4 "Arah Hadap Konsisten").

## 2b. Standar Gerakan Hidup (WAJIB semua tokoh di layar — ditetapkan 7 Des 2026)
Tokoh tidak boleh statis. Setiap `RetroCard` yang tampil memakai dua lapis deterministik (frame + seed, tanpa state) dan hasilnya disebar ke `drawRetro`:
```ts
const face = faceAt(f, { seed, moods: [[0,"datar"],[150,"sombong"]], talk: lipSync(t, words), hits: [[205,"nod"]] });
const body = bodyAt(f, { seed, stances: [[0,"tegak"],[170,"sombong"]], gestures: [[205,"emph"]], walk: { from, to, pace, view: "sideR" } });
<RetroCard p={{ ...TOKOH, ...body, ...face, headTilt: (body.headTilt??0)+(face.headTilt??0), squash: (body.squash??0)+(face.squash??0) }} faceCam />
```
**Wajah (`src/characters/faceLife.ts`, rig kontinu di `drawRetro`)**: `lidL/lidR` (kelopak 0–1), `browL/browR` ([kemiringan°, angkat]), `lookY`, `mouth {open, smile, smirk, teeth}`. Mood: `datar sombong nyengir tertawa kaget curiga marah senang`; transisi halus ±0,14 dtk. Kedip alami (`blinkAmt`): selang 1,8–4,6 dtk, tutup ±0,05 dtk, tahan ±0,03 dtk, buka ±0,12 dtk (otomatis mengikuti `fps` yang dioper), kadang ganda. Goyang idle + lirikan cepat (`idle`) selalu aktif. Angguk/geleng/miring berpegas (`hits`) dipicu di kata yang ditekan. Lip-sync: `lipSync(t, wordsSec)` dari timestamp Whisper (`wordsSec` di `voice.json`), mulut menutup di antara kata.
**Badan (`src/characters/bodyLife.ts`, `lean` di `drawRetro` = badan miring berporos di telapak)**: sikap `tegak santai sombong tegang senang` (berat badan berpindah pelan, lengan menyusul badan, napas), gestur berpegas `emph shrug cheer wave think` (pasang `emph` di kata penting, bukan sembarang), jalan berbobot menghadap kamera atau menyamping (ancang-ancang, badan condong, lengan tertinggal, hentakan berhenti, putar bersama dip `squash`). Tokoh latar juga hidup (stance + mood + seed berbeda), bukan patung.
**Pelengkap wajib**: bayangan kontak di bawah tiap tokoh (mengecil saat melompat); langkah kaki diselaraskan fase jalan (`kit("gedebuk")` di `u = k/(2·pace)` detik) + swoosh halus di gestur; tangan di pinggang = `armR [54,-96]` (siku keluar).
**QA wajib sebelum render panjang**: render lembar `SheetWajahHidup` (sebelum/sesudah), `StripKedip` (kedip frame demi frame) dan `SheetBadanHidup` (sikap, gestur, siklus jalan); cek still dari momen jalan, bicara, gestur. Bila mengubah `drawRetro.ts`, render lembar pemeran video lama sebelum & sesudah lalu bandingkan **pixel demi pixel** (harus identik: semua parameter rig bersifat opsional).
**Batas yang diketahui**: rig wajah baru hanya tampak depan/3-4 (tampak samping masih gaya lama); alis tertutup poni rendah (diberi tepi putih tipis; naikkan rambut bila perlu); lip-sync masih heuristik (suku kata ≈ panjang kata / 3,3); `bodyAt` untuk jalan ke arah kamera dan menyamping, belum berlari.

## 2c. Prinsip Animasi Toon (Standar Inti 8 Des 2026)
Semua gerak tokoh, properti, dan kamera mengikuti prinsip animasi kartun agar hidup tetapi tetap terbaca:
- **Antisipasi**: gerak kecil berlawanan sebelum aksi besar (jongkok sebelum lompat, tangan ditarik sebelum banting), 6–12 frame.
- **Squash & stretch**: `squash` badan saat mendarat/terkejut, memanjang saat melompat/meraih; jaga volume.
- **Overshoot & settle**: gerak berakhir lewat sedikit lalu kembali dengan pegas (`spring`), tidak berhenti mendadak.
- **Follow-through**: bagian sekunder (tudung, rambut, tali, kabel, daun) tertinggal sebentar lalu menyusul.
- **Tahan pose (hold)** 6–10 frame di momen penting agar penonton sempat membaca ekspresi.
- **Lengkung gerak (arcs)** untuk tangan, kepala, dan benda terlempar; hindari gerak lurus linier.
- **Tempo komedi**: aksi cepat, reaksi tertahan sejenak, lalu *punch*; selaras dengan kata kunci narasi (Standar Inti no. 5).
- Properti bergerak (kaleng menggelinding, kertas jatuh, pintu terbanting) memakai prinsip yang sama: antisipasi, pantulan, dan settle.

## 3. Tempo Aksi Gesit
Karakter harus terasa **cekatan dan lincah**, bukan lambat seperti boneka:
- Semua durasi di bawah dalam **detik** (frame dalam kurung dihitung @30 fps untuk video baru). Pustaka `retroMotion` berbasis 30 fps → panggil dengan `t30(frame)`.
- **Siklus jalan** `≤ 0,8 dtk` (48 frame) per langkah ganda (lari `≤ 0,53 dtk` / 32 frame); jalan biasa default memakai `amp ≥ 1`.
- **Transisi pose** (berdiri → jongkok, ambil barang, menoleh, berbalik) `0,2–0,33 dtk` (12–20 frame); antisipasi singkat `0,1–0,17 dtk` (6–10 frame), lalu aksi langsung — jangan berlama-lama.
- **Lompat penuh `≤ 0,87 dtk` (52 frame)**, **duduk `≤ 0,67 dtk` (40 frame)**, **jongkok `≤ 0,47 dtk` (28 frame)** (durasi lama di pustaka saat ini wajib dipercepat lewat parameter kecepatan, bukan disalin ulang).
- **Overlap aksi**: tokoh boleh mulai aksi berikutnya sebelum aksi sebelumnya selesai penuh (mis. berjalan sambil mulai menoleh/meraih).
- **Tidak ada diam > 1 dtk**: tokoh yang tidak beraksi tetap `life()` + gerak sekunder (menoleh, menggeser berat badan, gestur tangan saat bicara).
- Tetap patuhi hukum fisik di §4: gesit ≠ melompat pose; setiap tahap aksi tetap terlihat, hanya lebih cepat.

## 3b. Penghalusan Pose (wajib di video 60 fps lama)
Pustaka `retroMotion` berbasis 30 fps, jadi di video baru 30 fps pose dipakai langsung tanpa penghalusan tambahan. Di video 60 fps lama, sampel mentah terlihat patah. Fungsi `act()` di modul video wajib **menghaluskan temporal**: ambil pose di `t−Δ`, `t`, `t+Δ` (Δ = 1 frame @60 = `30/fps`) lalu campur kernel 1-2-1 lewat `mixPose(mixPose(pm, pp, 0.5), pc, 0.5)`; waktu aksi dijepit/dibungkus sesuai `loop`. Tambahkan *anticipation* dan *overshoot* ringan pada aksi besar (lempar, jatuh, lompat). `life()` (kedip) tetap ditimpa terakhir.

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
- **Arah Hadap Lengkap (4 Arah + 3/4 + 9 Ekspresi)**:
  - Setiap pemeran utama wajib dicek di lembar putaran 4 arah (`Depan`, `Samping Kanan / sideR`, `Belakang / back`, `Samping Kiri / sideL`, + `3/4 Kiri/Kanan`) beserta 9 ekspresi wajah (`senang`, `nyengir`, `licik`, `datar`, `kaget`, `takut`, `meringis`, `marah`, `sedih`).
  - Berjalan/beraksi menyamping memakai `view: "sideR"` (menghadap kanan) atau `view: "sideL"` (menghadap kiri),
  - Memunggungi kamera/menunjuk latar memakai `view: "back"` (`BASE_BACK`),
  - Mendekat/dialog memakai `view: "front"` dengan `turn` halus ke lawan bicara.
- **Lip-Sync Sinkron Kata**:
  - Gunakan `talkAt(lines, scene, idx, frame, mouthFreq())` dari `src/engine/timing.ts` & `src/engine/fps.ts` (`mouthFreq(30)` = `0.92` untuk video baru 30 fps; `0.46` di video 60 fps lama) agar mulut bergerak tepat sesuai suku kata audio.
  - Reaksi wajah muncul `0–0,1 dtk` (`0–3 frame @30`) sebelum kata pemicu di narasi.

## 5. Aksi Sinkron Narasi (STANDAR 11 Des 2026, wajib video baru)
**Prinsip: tunjukkan, jangan cuma ucapkan.** Setiap kalimat narasi yang menyebut tindakan tokoh ("dia **gali** kakus",
"Mbah **tabur** dedak", "timba **ditarik**", "lele **digoreng**") wajib terlihat **dikerjakan tokoh di layar**, dengan alat
di tangannya dan kontak alat **tepat di kata kerjanya**. Tokoh tidak boleh hanya berdiri lalu hasilnya "tiba-tiba sudah ada"
(pelajaran video Lele Penjaga Sumur: gali kakus, menimba, menggoreng, menguras hanya diucapkan → tokoh terasa statis).

### 5a. Urutan kerja: gerakan direncanakan BERSAMA naskah, dikunci SETELAH suara jadi
1. **Naskah + kolom aksi** (sebelum suara): tiap baris `[emosi, teks, aksi?]`, aksi = `{"tokoh", "aksi", "kata"}`
   (format lengkap `standar-cerita.md` §9b). Pilih kata kerja yang bisa digambar. Kalimat tanpa tindakan (penjelasan
   sains, angka) tetap diberi **reaksi** (`emph`, `think`, angguk/geleng, kaget) atau kamera beralih ke benda/penampang.
2. **Cek pustaka aksi**: setiap `aksi` di naskah harus ada di `ACTIONS` (`src/characters/retroMotion.ts`). Bila belum ada,
   **buat dulu di pustaka bersama** (bukan di modul video) memakai pola §5c, tampilkan di lembar `SheetAksiKerja`, baru lanjut.
3. **Suara** (ElevenLabs/VoxCPM) → pewaktuan kata Whisper (`data/timing.json`, `wf(baris, kata)`).
4. **Jangkar aksi ke kata kerja** dengan `aksiAt()` (§5b): frame kontak aksi = frame kata kerja; antisipasi otomatis
   sebelum kata; berulang sampai akhir kalimat (`sampai: ls(baris+1)`); kembali ke sikap biasa ±0,2 dtk.
5. **SFX & efek dari kejadian yang sama**: `aksiEvents(daftar)` → `[{frame, jenis}]` (`tusuk`, `buang`, `cangkul`,
   `tarik`, `tabur`, `sapu`, `sreng`) untuk SFX di skrip audio dan `DustBurst`/`Percik` 3D di titik alat (`toolTip` →
   `beanCanvasToWorld`). Gerak, suara, dan debu jatuh di frame yang sama.
6. **Kamera**: aksi kerja dibaca dari **tampak samping** tokoh (kamera 60–90° dari arah hadap), tokoh + alat + titik kerja
   (lubang, sumur, wajan) utuh di bingkai, jarak ≥ 2,5 m (bukan zoom dekat yang memotong alat).

### 5b. API (`src/characters/aksi.ts`)
```ts
const base = { ...RAKA, ...bodyAt(f, { fps: 30, stances }), ...faceAt(f, { fps: 30, moods, talk }) } as RetroParams;
const AKSI_RAKA: AksiKey[] = [
  { at: wf(9, 5), id: "gali", sampai: ls(10) },              // "…kakus dia GALI empat meter…"
  { at: wf(31, 2), id: "timba", sampai: ls(32), view: "sideL" },
];
const a = aksiAt(f, base, AKSI_RAKA, 30);                    // { p, props, w, id }
<RetroCard p={a.p} props={a.props} position={…} height={1.74} card={CARD_PBR} />
aksiEvents(AKSI_RAKA, 30);                                   // → SFX & efek
```
- `at` = frame kata kerja (kontak); `sampai` = akhir aksi (dibulatkan ke batas siklus); `ulang` bila tanpa `sampai`;
  `view` `sideR`/`sideL`/`front`; `speed`; `alat: false` bila alat 3D sendiri (`RetroInHand`).
- Hanya kunci badan yang ditimpa (`pitch bob squash headTilt lean armL armR legL legR view`), jadi **kedip, mood,
  lip-sync tetap hidup** selama bekerja. Alat & partikel digambar di kanvas kartu yang sama (`RetroCard props`), sehingga
  selalu menempel di tangan pada sudut kamera apa pun.
- Alat muncul saat campuran ≥ 0,35: bila tokoh membawa alat sebelum aksi, mulai dengan `carry`/`pick` atau pasang aksi
  sedikit lebih awal agar alat tidak "muncul" di depan kamera.

### 5c. Pustaka aksi kerja (tersedia) & pola membuat aksi baru
| id | Aksi | Siklus | Kontak (`hit`) | Kejadian | Alat/partikel |
|---|---|---|---|---|---|
| `gali` | menggali (sekop) | 1,0 dtk | f7 tusuk | `tusuk`@7, `buang`@21 | sekop, tanah terlempar |
| `cangkul` | mencangkul | 1,0 dtk | f14 hantam | `cangkul`@14 | cangkul, tanah |
| `timba` | menarik tali timba bergantian | 0,8 dtk | f6 | `tarik`@6, @18 | tali dari katrol |
| `tabur` | menabur dedak/benih dari tampah | 0,8 dtk | f14 kibas | `tabur`@14 | tampah, biji |
| `sapu` | menyapu | 0,67 dtk | f5 | `sapu`@5 | sapu ijuk |
| `aduk` | menggoreng: goyang wajan + aduk sutil | 0,67 dtk | f0 | `sreng`@0, @10 | wajan berisi, sutil |

Aksi lama di `ACTIONS` (palu, dorong, ambil, lempar, bawa, minum, panjat, …) juga bisa dijangkar dengan `aksiAt`.
**Membuat aksi baru** (mis. mendayung, memanjat kelapa, menjahit, memancing):
1. Tulis pose kunci `ToolKey` di `retroMotion.ts`: badan (`pitch`, `legL/legR`, `bob`, `squash`) + **titik genggam tangan
   di kanvas** (`R`, `L`, menghadap kanan; tanah y = 960, pinggul x ≈ 235). Lengan dihitung otomatis dengan IK samping
   (`toolPose` → `ikSide`), jadi tangan benar-benar memegang alat. Pose terakhir = pose pertama (siklus mulus).
2. Prinsip toon §2c: antisipasi sebelum kontak, `squash` saat kontak, overshoot ringan, lengkung gerak.
3. Isi `hit` (frame kontak) dan `events` (frame SFX/efek); alat di `props` lewat `drawProp` → `alat2d.ts`
   (alat dua tangan digambar **melewati kedua tangan**: `at` = genggaman atas, `b` = genggaman bawah). Alat & partikel
   harus tetap di dalam kanvas 600×1000 (tidak terpotong tepi kartu).
4. Tempo §3: siklus kerja 0,6–1,0 dtk; transisi masuk/keluar 0,2 dtk.
5. Bukti QA: tambah ke `AKSI_KERJA` di `src/characters/sheets/AksiSheet.tsx`, render `SheetAksiKerja` (8 frame per siklus)
   dan `SheetAksiSinkron` (berdiri → aksi tepat di kata → kembali). Lulus bila tangan selalu di alat, alat tak terpotong,
   kontak terbaca, sideL tercermin benar.

### 5d. QA wajib per video
- **Lembar "kata kerja"**: still di frame `at` setiap aksi naskah → tokoh sedang melakukan aksinya, alat terlihat, utuh di bingkai.
- Tidak ada kalimat tindakan yang hanya diucapkan; tidak ada tokoh di layar yang diam > 1 dtk (§3).
- SFX `aksiEvents` terdengar di frame kontak (±1 frame); efek debu/cipratan muncul di titik alat.


## 6. Upgrade Tokoh (STANDAR 13 Des 2026)
Lembar QA semua fitur: komposisi `SheetUpgradeTokoh` (`src/characters/sheets/UpgradeTokohSheet.tsx`) →
`npx remotion still SheetUpgradeTokoh out.png`.

### 6a. Ekspresi baru + peta tag narasi (`ekspresiTag.ts`)
- Ekspresi diskret baru: `tertawa` (mata > <, mulut D lebar, air mata tawa), `bingung` (alis tak simetris, satu mata menyipit, mulut berkelok),
  `bangga` (kelopak setengah, senyum tertutup miring + lesung), `lega` (mata terpejam ∪, senyum lembut + hembusan napas).
- Mood rig `faceAt` baru: `bingung`, `bangga`, `lega`, `sedih`, `takut`. Mood `tertawa` membuat kepala & badan **berguncang** ±7 Hz.
- **Wajah ikut nada narator**: tag ElevenLabs di naskah (`rules/audio-voice.md` §0a) dipetakan otomatis:
  `[laughs]`→tertawa, `[surprised]`→kaget, `[deadpan]`/`[serious]`→datar, `[sighs]`→lega, `[curious]`→bingung,
  `[confident]`→bangga, `[playful]`/`[excited]`/`[warm]`→senang, `[mysterious]`→curiga, `[nervous]`→takut (tabel lengkap `TAG_KE_MOOD`).
  ```ts
  const moods = moodsDariTag(TIMING.lineStarts, NASKAH.map((b) => b[2]?.tag), { 7: "marah" }); // timpa baris bila adegan butuh reaksi lain
  <RetroCard p={{ ...TOKOH, ...faceAt(f, { moods, fps: 30, vis }) }} … />
  ```
  Tokoh tanpa rig wajah / figuran: `expr: ekspresiDariTag(tag)`.

### 6b. Lip-sync viseme + amplop suara (`faceLife.ts`)
- `visemeAt(t, words, AMPLOP)` → `{ open, round }`: a = terbuka lebar, e = setengah melebar, i = sempit melebar,
  o = bulat, u/w = monyong, **m/b/p = tertutup rapat**; konsonan lain mengikuti vokal tetangga (koartikulasi).
  Gambar: `mouth.round` (+ bulat O/U, − melebar I/E).
- **Amplop RMS** suara asli: `python3 scripts/audio/amplop_rms.py public/audio/<slug>_voice.wav src/videos/<slug>/data/amplop.json`
  (±1 dtk, tanpa numpy). Bukaan mulut ikut kerasnya suara (teriak = lebar, bisik = kecil), bukan cuma jumlah huruf.
- Pakai: `faceAt(f, { moods, fps: 30, vis: visemeAt(t, words, AMPLOP, f / 30) })` (`t` = detik relatif awal kalimat, sama seperti `lipSync`;
  argumen ke-4 = detik di `voice.wav`, yang sejajar frame 0 video).
  `vis` menggantikan `talk`. `lipSync()` lama tetap ada untuk video arsip.

### 6c. Warga figuran beragam (`warga.ts` + param `drawRetro`)
- `wargaAcak(seed, opsi?)` / `kerumunanWarga(n, seed0)` → `RetroParams` deterministik + `tinggi` (tinggi kartu) + `tinggiBadan`:
  - **kulit** `skin`: palet `KULIT` sawo gelap → langsat terang, **hanya bila `kulit: true`** (bawaan = kepala putih);
  - **umur** `umur: "anak" | "dewasa" | "lansia"`: anak = kepala besar, badan & kaki pendek **di dalam kanvas** (jangan kecilkan `height` kartu lagi);
    lansia = rambut uban, kepala turun/bungkuk (samping `pitch` 14°), sering `tongkat` & kacamata;
  - **penutup kepala** `hat: "hijab" | "peci"` (+ caping/topi); hijab menutup rambut, membingkai wajah, juntai ke bahu (anak lebih pendek).
- **Bawaan: tanpa `skin`** untuk tokoh utama dan warga (kepala putih khas "Hacker Gagal", permintaan pengguna 13 Des 2026). Keragaman warga lewat umur, hijab/peci, kostum, aksesori (`rules/dunia-rame-modern.md`).
- `RetroCard height={w.tinggi}` (1,6–1,7 m untuk semua umur) dan `halanganTokoh(nama, pos, w.tinggiBadan)` di `kamera.ts`.

### 6d. Bentuk tangan (`drawHand`)
- `handL` / `handR`: `bulat` (bawaan), `genggam` (kepalan + buku jari), `tunjuk` (telunjuk searah lengan bawah), `jempol` (ibu jari tegak ke atas dunia),
  `telapak` (terbuka, jari mengembang). Gaya tinta tebal, berlaku tampak depan & samping (sideL menukar kiri/kanan otomatis).
- Pakai sesuai narasi: menunjuk papan = `tunjuk`, "mantap" = `jempol`, marah/siap = `genggam`, menjelaskan/menyapa/berhenti = `telapak`.

### 6e. Tokoh sebagai penghalang kamera
- Tiap tokoh di dekat jalur kamera didaftarkan di `halangan(f)`: `halanganTokoh(nama, kaki, tinggi, { closeUp })` (`src/camera/jalur.ts`).
- `cek_kamera.sh` → **GALAT** bila kamera menembus tokoh atau < 1,2 m dari tokoh **yang tampak di bingkai** tanpa `closeUp: true`
  (close-up disengaja: batas 0,3 m). Tokoh di belakang/luar bingkai diabaikan; lintasan cepat (> 0,5 m/frame) = peringatan (wipe sekilas).
- Bug yang memicu: Lompat Bareng v2 — kepala warga raksasa menutupi layar di frame 425, 860, 1818–1822 dan sepanjang 1828–1884
  (kamera diletakkan di sela barisan warga). Perbaikan: kamera di depan barisan, bukan di selanya.

## 7. Pakaian & Aksesori Menyesuaikan Cerita (STANDAR 13 Des 2026)

Lembar QA: `SheetAksesori` → [`exports/qa/aksesori-qa.jpg`](../exports/qa/aksesori-qa.jpg). Kode: `src/characters/pakaian.ts` (gambar) + `kostum.ts` (preset & cerita).
Semua digambar di 3 tampak (depan, samping, belakang) dan ikut sisi cahaya; tidak perlu sprite baru.

### 7a. Aksesori bersepasang slot (`aksesori: [...]`)
- 29 jenis, `SLOT_AKS`: **kepala** `helmProyek helmMotor` · **wajah** `masker kacamataHitam kacamataBaca plester` · **leher** `handuk idKantor kamera stetoskop syal kalung` ·
  **badan** `rompiProyek rompiSatpam jaketOjol jaket jasLab sarungSelempang` · **pinggang** `tasPinggang sarung kunciGantung` · **tangan** `jamTangan gelang` ·
  **kaki** `sandal sepatuBot sepatuSekolah` · **punggung** `ransel tasSelempang kotakOjol`.
- Item boleh berwarna sendiri: `{ jenis: "ransel", warna: "#3a7ac0" }` (bawaan `WARNA_AKS`). Jenis sama ditulis dua kali → yang terakhir menang.
- Urutan gambar sudah benar per lapis (punggung di belakang badan, jaket/rompi di atas kaos, lengan jaket mengikuti siku, helm di atas rambut/hijab).

### 7b. Motif kain & tulisan kaos
- `motif`: `polos garis kotak batik kawung bunga loreng` (+ `motifWarna`); motif ikut bayangan badan.
- `teksKaos: "SAYA BUKAN BMKG"` (maks 2 baris, `\n`; `teksKaosWarna`) = **gag teks diegetik** murah (aturan emas 7). Hanya tampak depan.

### 7c. Kondisi berubah sesuai alur
- `kondisi: { basah, lumpur, debu, sobek, gosong }` (0..1). `basah ≥ 0,4` memunculkan tetes air; `gosong` juga menghitamkan wajah.
- Ikat ke linimasa: `kondisi: kondisiAt(f, [[0, {}], [L.ls(4), { lumpur: 0.4 }], [L.ls(7), { lumpur: 1, sobek: 0.5 }]])`
  (interpolasi linear; pasang di frame benturan yang sama dengan efek lumpur/air, §4).

### 7d. Kostum profesi & figuran per lokasi
- `KOSTUM` (20): `petani ojol guru dokter satpam tukang pedagang santri ibuRumah anakSD anakSMP anakSMA pns nelayan petugasBMKG polisi mahasiswa kantoran wartawan pemancing`.
- `pakaiKostum(warga, "ojol", [tambahan])`: gabung aman (hijab dipertahankan, helm melepas topi bawaan, aksesori digabung).
- `kostumDariCerita("tukang ojek mengantar…")` → nama kostum dari kata kunci naskah (cadangan `undefined`).
- `wargaAcak(seed, { lokasi: "pasar" })`: ±55% figuran memakai kostum `KOSTUM_LOKASI[lokasi]` (anak hanya kostum anak), sisanya warga biasa dengan hiasan acak
  (motif, jam, tas, kacamata, masker, sandal, gelang). Lokasi: `kampung pasar sawah sekolah proyek masjid kantor pantai rumahSakit jalan kampus`; `pKostum` mengatur peluang.
- **Wajib**: tokoh utama berkostum sesuai perannya di naskah, figuran pakai `lokasi` adegan; kondisi baju berubah bila cerita menyebut basah/lumpur/ledakan.

## 8. Tokoh 2.5D & Wajah v2 (STANDAR v2, 18 Des 2026 — `gaya-sinematik.md` §12)
**Wajah v2 (bawaan semua tokoh `drawRetro`)**: mata putih + pupil hitam + kilap, kelopak atas tebal yang miring ikut emosi (`KELOPAK` per ekspresi: santai, sinis setengah tertutup, marah ujung dalam turun, sedih ujung dalam naik), kelopak bawah naik saat senyum, alis meruncing tebal **selalu di atas rambut/poni**, telinga C (depan & samping), hidung kait kecil, garis pipi saat senyum. `p.wajah = "v1"` = wajah lama (arsip saja). QA: komposisi `LembarKepalaV2`.

**Rig 2.5D** (`src/characters/rig25.tsx`):
- `RetroCard25` = dua kartu: **badan** (`lapis:"badan"`, di belakang) + **lengan depan** (`lapis:"lengan"`, maju `celah` ≈ 0,14 × tinggi ke kamera, diskala balik sehingga tetap pas di layar). Benda 3D yang dipegang (toples, setang, kapak, HP) jadi `children` dan duduk **di antara** keduanya → badan di belakang benda, jari menggenggam di depannya. Wajib untuk setiap adegan memegang/membawa/mendorong.
- `raih(p, "L"|"R", [x,y] kanvas, siku)` / `raihDunia(p, sisi, titikDunia, posisi, tinggi, kamera)` — IK numerik semua tampak: tangan menempel tepat di pegangan benda 3D (setang motor, gagang pintu, tali). `kanvasDariDunia()` memetakan titik dunia ke kanvas kartu. Ingat proporsi: tokoh setinggi kartu 1,7 m punya bahu ±0,7 m & jangkauan ±0,3 m — taruh pegangan di jangkauan itu.
- `smear(poseAt, f)` → pose hantu 1–3 sub-frame saat tangan bergerak > 18 px/frame; berikan ke `RetroCard25 hantu={…}` (ayunan kapak, lempar, tampar, tunjuk kaget).
- `jalanSampingV2(fase, amp)` / `jalanDepanV2(fase, back, amp)`: jalan memantul (bob ±1,8× lama, squash saat telapak menapak, kepala telat, lengan overlap). `walkSide`/`walkFront` lama hanya untuk arsip.
- `campurLengan(a, b, k)` untuk menjulurkan tangan ke benda lalu melepasnya secara halus; `lajuTangan` mengukur kecepatan tangan.
- **Aksi besar sinkron kata kerja**: antisipasi (8–14 frame) → aksi cepat (3–6 frame, smear) → kontak + partikel besar + squash → pantul/tahan. Uji di `UjiTokoh25`.
