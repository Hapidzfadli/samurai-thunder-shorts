# Karakter 2.5D & Aturan Aksi Fisik — acuan "Tank Doormat"

## 0. Target Gaya Tokoh (acuan)
- **Badan kapsul/kacang 3D** yang terkena cahaya dan bayangan dunia, **garis tinta hitam** (outline *inverted hull*: salinan mesh skala ±1,03, `side: BackSide`, hitam), lengan & kaki batang silinder tipis bergaris, topi/helm/baret 3D, pakaian sesuai peran lewat warna badan + aksesori 3D.
- **Kepala bola putih dengan wajah 2D** (mata, alis, mulut dari kanvas `drawRetro`/`faceAt` sebagai tekstur di bola kepala), ekspresi kartun jelas.
- **Hanya tokoh yang bergaris tinta**; dunia tanpa outline, sehingga tokoh selalu menonjol.
- Banyak tokoh latar yang ikut bergerak (berjalan, menunjuk, mengangkat barang), dilihat dari segala arah termasuk top-down.
- **Sementara** (sampai mesin tokoh kapsul selesai dan disetujui): pakai sistem `RetroCard` di bawah, dengan bayangan kontak, tint/rim sesuai cahaya set, dan DoF. Semua aturan gerakan hidup (§2b), animasi toon (§2c), dan aksi fisik (§4) tetap berlaku untuk kedua sistem.

## 1. Sistem Karakter (`src/characters/`)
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
