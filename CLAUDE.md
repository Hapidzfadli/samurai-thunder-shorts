# Aturan produksi video shorts (wajib diikuti setiap membuat/merevisi video)

Bahasa komunikasi dengan user: Bahasa Indonesia. Format video: vertikal 1080x1920, 30 fps.

## 0. RINGKASAN ATURAN TERBARU (02-12-2026, wajib untuk video berikutnya; detail di bagian yang disebut)
1. **Gaya Retro** untuk tokoh, bangunan, barang, langit (bagian 2d0): `drawRetro` + `retroMat` + `RetroSky`, kartu tokoh `res={2}`.
2. **Kamera lurus** (bagian 2a): tidak pernah miring (roll 0); hanya depan lurus, samping lurus, atas lurus; gerak sejajar sumbu (dolly, truck, crane, push-in).
3. **Dunia tunggal + perpindahan latar lewat kamera, bukan cut** (bagian 2a): semua lokasi satu cerita ada di satu dunia 3D dan tersambung (pintu, ramp, pesawat, crane ke langit); cut hanya bila terpaksa. Contoh jadi: `src/KompleksKotak.tsx` (`UjiKompleks`, 6 latar satu shot).
4. **Kamera berhenti (hold) di tiap aksi penting**; tokoh utama aksi ≥45-50% tinggi layar; tidak ada tokoh terpotong (bagian 2a). Tokoh selalu hidup (`life`, pose animasi).
5. **Pustaka gerakan** `src/three/retroMotion.ts` (`ACTIONS`: jalan, lari, lompat, duduk, jongkok, berlutut, ambil, lempar, dorong, bawa, bersin, memalu, mencongkel, dll.); gerakan baru ditambah ke sana dan dicek lewat lembar `SheetGerakRetro`/`SheetAksiKotak`.
6. **Alur persetujuan** tetap: riset + lembar pemeran/properti/latar/aksi (pratinjau gambar) → persetujuan user → storyboard kamera → naskah + suara → adegan → still-check → render. Render video: tanya lokasi (Colab sesuai aturan, atau lokal bila user menyuruh).
7. Setelah cek frame, **perbaiki sendiri** kekurangan (jangan hanya dilaporkan), lalu kirim hasil + tautan GitHub `exports/riset/`.

## 1. Alur kerja (jangan dilompati)
1. **Riset dulu**: fakta cerita + sumber, ciri visual tokoh, latar (luar & dalam ruangan) dan properti era/tempatnya.
2. **Ajukan ke user dan tunggu persetujuan** sebelum membangun apa pun:
   - lembar karakter (nama & gender sesuai, pakaian, ekspresi wajah yang akan dipakai),
   - lembar properti per latar (setiap ruangan/lokasi punya properti lengkap, bukan latar kosong),
   - daftar adegan **plus daftar gerakan (action beats) per adegan** (lihat bagian 3).
3. Baru setelah disetujui: naskah + audio, lalu adegan, lalu still-check, lalu render.
4. **Cek frame dari file video final** (bukan hanya still) sebelum dikirim. Kirim via SendUserFile + link GitHub `exports/` (user tidak bisa unduh dari kartu lampiran).
5. **Perbaiki langsung (permintaan user)**: setiap kekurangan yang kamu temukan sendiri saat cek still/frame (tokoh terpotong, terhalang, cahaya salah, benda tak terlihat, dll.) langsung diperbaiki dan dicek ulang sebelum dikirim; jangan hanya dilaporkan sebagai "yang masih kurang". Laporkan ke user apa yang sudah diperbaiki, dan sisakan hanya hal yang memang butuh keputusan user.
6. Commit & push setiap selesai satu tahap; file kerja sementara (out/...) dimasukkan ke `.git/info/exclude`.

## 2. Tampilan
- Setiap latar padat properti (dinding bertekstur, perabot, dekorasi, lampu, tanaman, dll). Tidak ada ruangan kosong.
- Karakter: pakaian berdetail (lipatan/bayangan, kelim, aksesoris, alas kaki), ekspresi wajah tidak tertutup janggut/kumis/topi.
- Kamera tenang: glide lembut, push-in pelan, selalu menjauh lagi setelah close-up. Karakter tidak boleh saling menutupi wajah atau terpotong di tepi frame pada shot dialog.
- Background terang dan jelas kecuali cerita butuh malam.
- **Watermark kanal "PZClip" wajib di setiap video** (komponen `src/Watermark.tsx`, pojok kanan atas, semi-transparan; pasang di komposisi utama di atas grading, di bawah subtitle).

## 2a. ATURAN KAMERA (permintaan user 02-12-2026, MENGALAHKAN aturan miring/dutch di bawah)
- **Kamera tidak boleh miring.** `roll` SELALU 0 (horizon rata), tidak ada dutch angle, tidak ada sudut diagonal "asal miring". Di `cinemaKit` `Rig` mengabaikan roll; `buildShots` sudah roll 0.
- Hanya tiga jenis sudut, semuanya **lurus**:
  1. **Depan lurus**: kamera menghadap tegak lurus ke dinding belakang/tokoh (`look.x = pos.x`, `look.y = pos.y`, hanya z yang berbeda).
  2. **Samping lurus**: kamera sejajar sumbu panjang adegan (mis. pesawat/forklift/truk/peti dibaris di sumbu X, kamera menghadap sejajar tegak lurus ke baris itu), objek diputar `r = 0` atau `π/2` (bukan diagonal).
  3. **Atas lurus**: kamera di atas menghadap tepat ke bawah (`look.x = pos.x`, `look.z = pos.z`, `Rig` otomatis memakai "atas layar" = -Z). Tokoh kartu 2D tampak pipih dari atas: pakai shot atas hanya untuk menunjukkan tata letak/peta (tanpa tokoh) atau sebagai insert.
- Gerak kamera tetap hidup tapi **sejajar sumbu**: geser kiri-kanan (truck), dolly maju-mundur, crane naik-turun, push-in; bukan orbit diagonal/miring. Ganti sudut = potong (cut) antar tiga jenis di atas.
- Tinggi kamera boleh diubah (setinggi mata, rendah, tinggi) selama arah pandang tetap horizontal (kecuali shot atas). Contoh: `src/PratinjauKotak.tsx` (latar A-E + `LatarKotakCAtas`).

- **DUNIA TUNGGAL (permintaan user 02-12-2026)**: semua lokasi satu cerita berada di SATU kanvas 3D seperti peta game (offset X per lokasi: 0, 200, 400, ...), kamera bergerak di dalam dunia yang sama (stabil, tanpa memuat ulang adegan). Pola: komponen lokasi menerima `embed` + `cam` (`Scene embed` = hanya isi 3D + lampu), `DuniaKotak` memasang semuanya di `<group position={[ox,0,0]} visible={aktif}>` dan satu `Rig` + `CinePost`. Kartu tokoh wajib `faceCam: false, yaw: 0` (kamera selalu lurus ke -Z). Contoh: `src/PratinjauKotak.tsx` (`DuniaKotak`, `UjiKameraKotak` = 6 gerak kamera lurus).

- **PERPINDAHAN ADEGAN LEWAT KAMERA (permintaan user 02-12-2026)**: bila dua lokasi berdekatan secara cerita, hubungkan secara fisik di satu dunia (dinding berlubang pintu `WallZ`, plafon `castShadow` agar sinar matahari tidak masuk ruangan) dan biarkan kamera melintasinya, bukan cut. Jalur kamera = dolly lurus sepanjang satu sumbu menembus pintu (lebih lambat di dalam ruangan, `kamKompleks` + smoothing), lalu truck sejajar sumbu untuk belok; tidak ada roll. Taruh properti/tokoh di sisi lorong dan di depan jalur supaya tampak saat melintas; fov 60-64 untuk lorong. Contoh: `src/KompleksKotak.tsx` (kantor → gudang → apron), komposisi `UjiKompleks`. Cut hanya untuk lompatan tempat/waktu jauh (mis. Melbourne → Los Angeles).

- **AKSI HARUS TERBACA DI SHOT BERGERAK (permintaan user 02-12-2026)**: kamera yang melintasi lokasi wajib punya **titik berhenti (hold)** di tiap aksi penting: plateau jalur kamera + push-in pelan 0,5-1 m selama aksi berlangsung (≥2 detik), lalu lanjut. Ukuran tokoh utama aksi ≥ 45-50% tinggi layar (tinggi tampak = tinggi tokoh / (2·jarak·tan(fov/2))); di layar vertikal sempit, kelompok aksi dirapatkan (bertingkat depan-belakang, lebar total ≤ ±1,3 m dari sumbu kamera) dan tidak ada tokoh terpotong di tepi. Saat transit (melewati pintu) aksi di kejauhan boleh kecil, tapi tokoh dalam keadaan bergerak (memalu, mengintip). Tokoh selalu hidup (`life`, pose animasi per frame). Contoh: `src/KompleksKotak.tsx` (`KEYS` = jalur + hold, `UjiKompleks`).

- **SEMUA PERPINDAHAN LATAR LEWAT KAMERA (permintaan user 02-12-2026, SUDAH DIBUAT untuk cerita peti)**: rantai satu shot `UjiKompleks` (`src/KompleksKotak.tsx`, 1.360 frame): kantor (A) → pintu → gudang (B) → pintu hangar → apron (C) → kamera naik mengikuti peti di ramp lewat pintu kargo pesawat → palka/penampang peti (D) → mundur keluar → crane naik lurus ke langit → truck menyeberangi awan (`Awan`, ada paralaks) → crane turun di Los Angeles → pintu → bea cukai (E) → truck menembus pintu samping → kabin pesawat (F). Teknik: dinding berlubang (`WallZ`/`WallX`), pesawat berpintu (`JetD`, silinder terbuka `G.cyl(..., open, thetaStart, thetaLength)`) dengan palka di dalamnya, wilayah `visible` per bagian dunia + matahari terpisah (utama x<150, LA x>150), awan dijauhkan dari koridor kamera. Cut hanya bila lompatan tempat/waktu tidak bisa dijembatani gerak kamera.

## 2b. Kualitas visual sinematik (acuan: video "Prisoner Who Tunneled Into a Bank" + Napoleon)
Gaya: latar 3D (Blender → GLB) + tokoh kartun 2D datar, tetapi harus terlihat **sinematik**, bukan stiker di ruangan kosong.
- **Pencahayaan**: tiap latar punya 1 sumber cahaya utama berarah jelas (sorot jendela/lampu) dan sisi lain lebih gelap; palet per adegan (dingin biru = tegang, hangat emas = akrab); adegan malam benar-benar gelap dengan cahaya dari lilin/lampu. Jangan cahaya rata.
- **Kamera**: ganti shot tiap 2-3 detik, tidak ada shot statis >3 detik. Paket per adegan: lebar → medium → close-up → insert tangan → lebar. Variasikan gerak (fly-through, push-in/pull-back, orbit lambat, crane, tracking), pakai sudut lurus saja (lihat 2a: tanpa roll/miring), easing halus. Bingkai tokoh dengan benda latar depan (jeruji, tiang, tepi meja) dan blur ringan di kejauhan.
- **Kamera dinamis & pengambilan gambar bagus (permintaan user)**: hampir setiap shot kamera BERGERAK halus (geser/truck, dolly maju-mundur, orbit pelan, crane, tracking mengikuti tokoh). Sudut bebas, **tampak depan juga boleh**; yang penting komposisinya bagus: tokoh di garis sepertiga, ruang kepala & ruang pandang cukup, ada lapisan depan-tengah-belakang (benda latar depan, tokoh, latar), garis/arah yang menuntun mata ke tokoh, sudut dipilih sesuai momen (lebar untuk tempat, medium untuk dialog, close-up untuk reaksi, insert untuk aksi kecil, sudut rendah untuk tokoh berkuasa/heroik, sudut tinggi untuk tokoh kecil/kalah), gerak kamera punya alasan (mengikuti aksi, mengungkap sesuatu, menekankan reaksi), dan jaga arah hadap konsisten antar-shot (tidak melompati garis 180°).
- **Tokoh menyatu dengan latar**: bayangan jatuh nyata di lantai (bukan blob), rim light tipis di tepi, warna ambien dari lampu sekitar, garis tepi seragam tebalnya.
- **Detail bercerita**: papan nama, layar, label nomor, noda/karat/retak, kertas berserakan, figuran di latar belakang; tekstur kotor/lapuk, bukan permukaan "baru".
- **Atmosfer**: debu di sorot cahaya, daun, asap, bendera berkibar, kabut tipis untuk pemisahan lapisan, vignette + grading per adegan.
- Kirim pratinjau still (≥1 per jenis shot) dan minta persetujuan sebelum render.
- **Perkakas siap pakai: `src/cinemaKit.tsx`** (contoh pakai: `src/UjiSinema.tsx`, komposisi `UjiSinema`):
  - `CineStage` + `LIGHT_PRESETS` (siang/senja/malam/tegang/akrab): 1 lampu utama berarah + hemisphere gelap + bayangan nyata; `GlbWorld` memuat GLB dengan `invalidate/advance`.
  - `buildShots({dur, focus, targets, front, reach, style})` membuat paket shot otomatis (lebar/medium/close-up/sudut rendah-miring/crane/orbit, ganti ±2-2,6 detik) → `shotCam(frame, shots)`. `focus` = titik LANTAI; `targets` = posisi kaki tokoh (medium/close-up bergantian menyorot tokoh). `front` = azimut kamera di koordinat Three.js (`atan2(z, x)`, ingat z = -y Blender).
  - `cineCard(cam, preset)` → props `BeanCard` (`tint`, `shade`, `rim`, `lightSide`, `realShadow`) agar tokoh punya bayangan jatuh nyata + rim light.
  - `Foreground` (jeruji/tiang/tepi) untuk bingkai depan; `CineGrade` untuk grading + vignette.
  - Keterbatasan: `buildShots` tidak tahu properti latar. Cek still tiap shot; ruangan dengan meja/tiang besar (mis. tenda Napoleon) perlu kamera manual atau `targets`/`front` disetel agar tidak terhalang.
- **Tokoh hidup seperti referensi (wajib direncanakan di daftar gerakan per adegan)**:
  - **Arah hadap mengikuti gerak**: tokoh tidak selalu menghadap kamera. Yang berjalan/lari menjauh tampak belakang (`back: true` di BeanParams), yang lewat menyamping tampak samping/profil, yang mendekat tampak depan. Jangan pakai kartu depan untuk tokoh yang bergerak menjauh (terlihat lari mundur). Tampak samping/tiga-perempat belum ada di `drawBean`: bila adegan butuh, buat dulu untuk tokoh yang dipakai saja.
  - **Pose sesuai aksi**: berdiri saja tidak cukup. Rencanakan pose duduk (kursi/kasur, kaki menekuk), jongkok/berlutut, berbaring, merangkak, menggali, membawa beban, memanjat, muncul dari lubang. Lari pakai `runPose` + jalur `linePath`/`recedeCam` (`src/motionKit.tsx`), tokoh harus benar-benar berpindah tempat (menjauh/mendekat/melintas), bukan berputar di tempat.
  - **Menyatu dengan latar**: tokoh boleh tertutup sebagian (di dalam lubang hanya kepala, di balik kasur/jeruji, kaki menggantung di tepi ranjang); kontak dengan perabot harus pas (pantat di dudukan, tangan di meja).
  - **Benda di tangan**: tiap tokoh yang beraksi memegang benda yang relevan (sekop, cangkir, koper, karung, papan klip) lewat `beanHandWorld`, bukan digambar menyatu.
  - **Skala ekstrem**: selang-seling close-up wajah yang memenuhi layar dengan tokoh kecil di ruang besar.
  - **Shot penampang (cutaway)** untuk cerita bawah tanah/di dalam dinding/terowongan: irisan latar memperlihatkan tokoh kecil bergerak di dalamnya (model Blender khusus).
  - **Ekspresi + gag visual**: kacamata hitam, gigi meringis, keringat, wajah puas/licik; reaksi tiap kalimat penting.
- **Checklist pratinjau (cek sebelum kirim lembar kontak)**: tiap adegan ≥3 shot berbeda; ada 1 sumber cahaya berarah dengan sisi gelap yang terlihat; bayangan tokoh jatuh di lantai; ada benda bingkai depan di sebagian shot; tokoh tidak terhalang properti; adegan malam benar-benar gelap; **arah hadap tokoh sesuai arah geraknya; ada ≥1 pose selain berdiri per adegan aksi; tokoh yang lari/jalan benar-benar berpindah tempat.**

## 2c. STANDAR DETAIL = video "terowongan-ke-brankas" (wajib ditiru setiap video baru)
Acuan kualitas pilihan user: `exports/terowongan-ke-brankas.mp4` (lembar kontak: `exports/riset/terowongan-final-kontak.jpg`). Video baru harus minimal sedetail ini. Salin polanya, jangan menulis ulang dari nol:
- **Latar Blender per lokasi** (`scripts/build_terowongan_glb.py` + tekstur PIL `scripts/tex_terowongan.py`): tiap lokasi diberi offset X sendiri (0, 400, 800, ...) dalam satu GLB; dinding bertekstur, papan nama, label nomor, retak/noda, figuran. Rancang ≥5-6 lokasi termasuk 1 shot penampang (cutaway) bila cerita punya ruang tersembunyi.
- **Cahaya pantul hasil bake** (wajib): `BAKE=1 BAKE_SAMPLES=160 blender -b -noaudio --python scripts/build_<x>_glb.py -- public/models/<x>.glb` → lightmap `public/models/<x>_lm_<L>.png` (UV kedua "LM"), dimuat lewat `CineStage lightmaps=...`. Cycles: aktifkan addon, `use_denoising=False`. Plafon tidak memberi bayangan (nama "Plafon_*").
- **Pasca-proses** `src/cinePost.tsx`: `CinePost` (ACES, IBL, N8AO, bloom, DOF, SMAA, vignette) + `LightShaft` + `Dust`.
- **Pose lengkap** (`src/three/objectsBean.tsx`): `poseSit`, `poseKneel`, `poseCrouch`, `poseCrawl`, `poseWalkSide`, `poseRunSide`, `poseJump`, `poseDig`, `poseLie`, `poseClimb`; tampak `view: "side"` (profil), `turn` (¾), `back` (belakang). Tiap adegan aksi ≥1 pose selain berdiri.
- **Benda di tangan** sebagai objek 3D (`InHand` di `src/three/objectsTerowongan.tsx`): bor, lentera, karung, uang, borgol, kuas, dll. Aksi kecil (tarik laci, tulis tembok, ambil uang) diperlihatkan langkah demi langkah.
- **Mesin adegan** `src/scenesTerowongan.tsx` (Part/Stage/Multi: shot berkunci, aktor, item, efek) + `TitleHook`, insert tangan SVG (`MapInsert`), `EndCard`, subtitle 1 kata; komposisi `src/Terowongan.tsx` (dissolve 8 frame, `Watermark`, subtitle).
- **Audio** `scripts/build_audio_terowongan.py`: SFX per aksi (bor, laci, tetes air, las, motor, kuas), musik ducking, loudness ±-14 LUFS.
- **Proses persetujuan** seperti video itu: lembar karakter → ekspresi → latar → pose → pratinjau still per adegan → uji aksi → bake → render.
- **Render lokal** (bila user memilih lokal, bukan Colab): `nohup bash scripts/render_lokal.sh <Comp> <frames> <audio> exports/<judul>.mp4 &` (per 300 frame, bisa dilanjutkan, hanya menggabung bila semua bagian ada). Container 4 core: ±20 menit per 300 frame (≈1,5-3 jam untuk 90 detik).

## 2d0. GAYA UTAMA = "RETRO" (pilihan user 02-12-2026, MENGGANTIKAN drawBlob untuk video baru)
Acuan teknik gambar: video referensi "Why Humans Can't Pick Random Numbers" (tiru TEKNIK render-nya, desain tokoh/latar tetap orisinal, jangan menjiplak tokoh/papan nama/latar referensi). Contoh siap pakai: `src/UjiGayaRetro.tsx` (komposisi `SheetGayaRetro` + `UjiGayaRetro`), lembar `exports/riset/gaya-retro-pemeran.png` & `exports/riset/gaya-retro-latar.jpg`.
- **Tokoh**: `src/three/drawRetro.ts` (`drawRetro`, `retroHead`, `retroHandCanvas`, `RetroParams`): kepala bulat putih + bayangan cel lavender tegas satu sisi + bayangan dagu; rambut bergradasi + cel + pita kilap + helai + bayangan jatuh ke dahi (`hair` cap/bun/bob/side/bald/flat); rongga mata berbayang, mata oval hitam + kilap, kelopak per ekspresi (`expr` senang/licik/datar/kaget/marah/takut/meringis/sedih/nyengir); baju bergradasi + cel + lipatan putih, `lapel`, `collar`, `tie`+`tieStripe`, `pocket`+`pen`, `badge`, `nametag`, `belt`, `pants`; garis tinta tebal (`LW` 15, `LIMB` 13), tangan bulatan tinta pekat, sepatu oval hitam; `light` (±1) = sisi cahaya, samakan dengan arah lampu adegan; `build` kurus/sedang/gendut/pir/kekar.
- Di 3D: `BeanCard` dengan `drawFn={(c) => drawRetro(c, p)}` dan **`res={2}`** (wajib, agar close-up tajam); tint kartu hampir putih (`tint "#fff0e4"`, `shade "#e6cfd2"`) supaya bayangan gambar sendiri yang dominan; benda di tangan lewat `retroHandCanvas` + `beanCanvasToWorld` (pola `RetroInHand`).
- **Tampak & gerakan (SUDAH ADA)**: `view: "side"` (profil menghadap KANAN; untuk menghadap kiri beri `flip` pada `BeanCard`), `back: true` (belakang), `turn` (¾). Sudut `armL/armR` `[bahu, siku]` dan `legL/legR` `[pinggul, lutut]` = sudut DUNIA (0 ke bawah, + ke depan); `pitch` = badan condong; `bob` = angkat badan (melayang); `squash` = pmemampat/memanjang. Kaki otomatis menapak lantai (lutut menekuk → badan turun sendiri). Pustaka aksi: `src/three/retroMotion.ts` (`ACTIONS`: jalan, lari, jalan menjauh/mendekat, lompat, duduk di kursi, jongkok, berlutut, ambil barang dari lantai, lempar (lepas di frame `THROW_AT`), bawa kotak, jalan sambil bawa kotak, dorong peti, menunjuk, melambai, lompat girang, kaget). Fungsi dasar: `walkSide(ph)`, `runSide(ph)`, `walkFront(ph, back)` (ph = fase siklus; `phaseOf(jarak, tinggiKartu)` agar kaki tidak meluncur), `kf(t, keys, base)` (pose kunci + easing), `mixPose`. Tokoh selalu pakai `life(f, seed)` (kedip). Lembar uji: komposisi `SheetGerakRetro1..4` (8 frame per aksi), `exports/riset/gerak-retro-*.png`. Benda di tangan: `retroHandCanvas(p, "L"|"R")` + `beanCanvasToWorld` (pola `RetroInHand`); kursi/benda lantai: `retroJoints(p)`.
- Batas kanvas kartu 600 px: rig samping di-offset ke x = 235 agar badan yang condong tidak terpotong; pose baru dengan `pitch` > 45 perlu dicek terpotong atau tidak.
- Kumis/janggut tidak boleh menutupi mulut.
- **Bangunan & barang**: semua mesh pakai `retroMat` (`src/three/retroMat.ts`): gradasi vertikal per benda (`yRange(geometri)` → `y0/y1`), bayangan cel lembut berwarna (`RETRO_LOOKS` senja/siang/malam, `setRetroLook`), kilap tepi hangat, butiran kertas; tetap menerima bayangan nyata & lightmap. Garis tepi tinta `#22160f`, tebal ×1.7 (`OK`). Tekstur kanvas lukis (wallpaper, lantai papan, papan nama, kalender, dll.) dipasang lewat `retroMat({ map })`.
- **Langit luar ruangan**: `RetroSky` (`src/three/RetroSky.tsx`, `<RetroSky at={cam.pos} pal="senja|siang|malam" sunU={..} />`): kubah equirect lukis (cakrawala di tengah tekstur) berisi gradasi, awan kumulus berlapis (sorot hangat + bayangan lavender), awan tipis, matahari + sinar, burung, mesa berlapis kabut. Jangan pakai langit polos. Contoh eksterior: `src/UjiBangunanRetro.tsx`, lembar `exports/riset/gaya-retro-bangunan.jpg`.
- **Cahaya khas**: 1 matahari/lampu utama hangat + `spotLight` ber-`map={blindsGobo()}` + `castShadow` yang menembus lubang jendela → belang cahaya kerai di lantai/dinding; lampu gantung & lampu meja `pointLight` hangat; `CinePost` (AO, bloom); lapisan grading radial + tekstur kertas (`Paper`) di atas kanvas.

## 2d. GAYA TOKOH LAMA (drawBlob, dipakai EUREKA & Tarantula; video baru pakai 2d0)
Tokoh digambar dengan gaya **"kepala lentur + bentuk tubuh beragam"** seperti video referensi "Prisoner Who Tunneled Into a Bank", bukan gaya Bean lama (kepala bulat kaku).
- Perkakas: `src/three/drawBlob.ts` (`drawBlob`, `blobHead`, `BlobParams`); lembar acuan `exports/riset/prototipe-bentuk-tubuh.png` (komposisi `SheetBentukTubuh`).
- Ciri wajib: kepala putih superelips melebar ke bawah, menempel ke badan tanpa leher; garis tepi tebal cokelat tua bergaya tangan; badan satu bentuk dengan bayangan lembut satu sisi + pita warna celana/seragam; lengan & kaki garis tunggal, tangan bulatan kecil, sepatu oval.
- Pilih `build` sesuai tokoh: `gendut`, `kurus`, `sedang`, `kekar`, `pir`, `anak`, `nenek` (tambah bentuk baru bila perlu). Pemeran dalam satu video harus beragam bentuk tubuhnya.
- Status: **SUDAH SIAP PAKAI** (dipakai di EUREKA & Tarantula). Perkakas: `src/three/drawBlob.ts` (wajah ekspresif: mata almond + kelopak per ekspresi, alis tebal, mulut berongga merah + gigi + lidah, `viseme` A/E/O/U/M, `emote` sweat/anger/sparkle/question/exclaim/heart/dizzy, `squash`, `blush`, `hairSway`; pakaian lengkap: seragam, `badge`, `nametag`, `cord`, motif hawaii/stripes/plaid, `gloves`, `strap`, topi polisi/beanie/dll, kacamata hitam bergaris, kumis, janggut, rambut sanggul/botak/dll; tampak `view` front/side/back + `turn`), `src/three/blobKit.tsx` (`BlobCard`, `BlobInHand`/`blobHandWorld`, pose `bSitFront/bSitSide/bCrouchSide/bKneelSide/bBowSide/bJump/bLie`), `src/three/blobMotion.ts` (`travel` = langkah terikat jarak tempuh, tanpa kaki meluncur; `gaitWalk/gaitRun/gaitFront`, `life` napas+kedip+lirik, `pop` kaget memantul, `jumpArc`, `mixPose`, `visemeAt` mulut per suku kata dari `*_timing.json`). Contoh lengkap: `src/SheetTarantula.tsx` (lembar pemeran) + `src/scenesTarantula.tsx`.
- Tiap tokoh di adegan: selalu `life(f, seed)` (tidak pernah diam kaku), mulut `viseme: talk(scene, baris, f)` saat bicara, reaksi `pop` + `emote` tepat di kata pemicu, tokoh beraksi pegang benda lewat `BlobInHand`.

## 2e. RETENSI SHORTS (dari data kanal: video 80-180 dtk mentok ±1k views, bertahan 45-58%, ditonton 40-52%)
- **Durasi target ±55-60 detik (permintaan user: "jangan terlalu pendek, semenit aja"; maks 60).** Bila naskah kurang dari 55 dtk, tambah dialog lucu/reaksi tokoh atau narasi suasana (tanpa klaim fakta baru), bukan jeda kosong. Jeda antarkalimat ≤0,25 dtk, tempo narasi cepat.
- **Detik 0 = hook**: visual paling aneh/lucu + kalimat konflik langsung jalan bersamaan di frame 0 (tanpa fade-in, salam, intro, atau judul kosong). Target bertahan >70%.
- **Judul**: singkat, satu anomali/angka kontras/kejadian tak masuk akal; teks judul di layar sama dengan judul unggahan.
- **Akhir**: twist/punchline di kalimat terakhir, tanpa "kesimpulannya", tanpa ajakan subscribe; kartu akhir ≤1 dtk; usahakan frame terakhir menyambung ke frame pertama (loop) agar ditonton ulang.
- Rasa penasaran dibuka bertahap: pertanyaan utama di detik 0, jawaban baru di 75-85% durasi.

## 2f. STANDAR TERBARU = video "3.000 Tarantula di Kaus Kaki" (`exports/tarantula-kaus-kaki.mp4`, 58,9 dtk)
Alur yang dipakai dan wajib diulang untuk video berikutnya:
1. Riset + rancangan adegan (`exports/riset/<x>-rancangan.md`) → lembar pemeran (`Sheet<X>.tsx`, bentuk tubuh beragam, pakaian lengkap) → latar Blender per lokasi (offset X 0/400/800/...).
2. **Storyboard kamera profesional sebelum naskah** (`src/StoryboardTarantula.tsx`, lembar `exports/riset/tarantula-storyboard-kamera.jpg`): tiap shot 2 frame AWAL|AKHIR + label ukuran shot/lensa/gerak. Urutan klasik lebar → medium → close-up → insert → reaksi; tiap shot punya gerak bermotif (crane mengungkap, push-in saat sadar, goyang halus saat kacau (tanpa miring), over-shoulder untuk dialog, sudut rendah = berkuasa, sudut tinggi = kalah, makro + tarik fokus); insert 2D layar penuh (SVG tangan/layar) untuk aksi kecil. Minta persetujuan user atas storyboard.
3. Naskah `scripts/naskah/<x>.json` → `voice_vox.py` → `build_audio_<x>.py` (salin `build_audio_tarantula.py`: SCENE_CFG, EVENTS, SFX khusus, musik ducking). **Cache suara per `<adegan>_<indeks>.wav`**: menambah kalimat → taruh di akhir daftar adegan, atau ganti nama file cache bila menyisipkan.
4. Adegan pakai mesin `SceneRunner` di `src/scenesTarantula.tsx`: batas shot dihitung dari timing suara (kata/baris), bukan angka tetap, jadi otomatis ikut durasi suara.
5. Pratinjau lembar kontak lewat komposisi `PratinjauVideo<X>` (`src/Tarantula.tsx`: `<Sequence from={i - pick}>`, **jangan `Freeze`** — semua frame jadi sama); isi `CEK` untuk render ulang frame tertentu saja. Render still pakai `--timeout=120000`.
6. Bake lightmap (`BAKE=1`) bisa jalan bersamaan dengan pekerjaan lain, tapi **jeda bake (`kill -STOP`) saat membuat suara** (VoxCPM2 melambat 10× bila berebut CPU), lanjutkan dengan `kill -CONT`.
7. Render gabungan Colab T4 + lokal (Tarantula: Colab 0-949, lokal 950-1767 per 210 frame, ±60 menit, 1,4 unit). T4 `--high-mem` sering "Service Unavailable": langsung pakai T4 biasa. Lokal ±17 frame/menit. Gabung dengan encode ulang, cek frame dari file final, `colab stop`.
8. Kirim video + judul unggahan (= teks judul di layar) + saran komentar pertama (pertanyaan pilihan + catatan "berdasarkan berita, tokoh fiktif, diduga").

## 3. GERAKAN HARUS MASUK AKAL (aturan paling penting)
Setiap aksi yang disebut narasi harus **terlihat dikerjakan dengan tangan/tubuh**, tidak boleh "tiba-tiba sudah terjadi".
- **Benda penting (botol, sumbat, telur, surat, HP, dll) dibuat sebagai objek 3D terpisah** yang posisinya mengikuti titik tangan karakter yang memegang (pakai `beanHandWorld` di `src/three/objectsBean.tsx`), BUKAN digambar di dalam gambar karakter. Dengan begitu benda bisa berpindah tangan.
- **Serah-terima** dipecah: mendekat → menjulurkan tangan → tangan penerima terjulur → benda berpindah (terlihat melayang dari tangan ke tangan dalam 10-20 frame) → penerima menarik benda ke badannya.
- **Aksi kecil (membuka tutup, mencabut sumbat, menulis, menekan tombol, memasukkan sesuatu)** wajib punya **close-up insert** (ilustrasi SVG tangan besar bergaya sama) 1-2 detik, lalu kembali ke shot lebar.
- Arah aksi harus benar secara fisik: mis. menangkap kentut = mulut botol diarahkan ke belakang/bokong, gas terlihat masuk ke botol, lalu disumbat.
- Setiap reaksi muncul 0-3 frame sebelum kata yang memicunya di narasi.
- Tulis daftar gerakan per adegan sebelum membangun, contoh:
  `serah botol: Abu jalan ke depan singgasana (0-40f) → membungkuk & julurkan botol (40-55f) → Raja julurkan tangan (50-60f) → botol pindah (60-75f) → Raja tarik botol ke dada (75-90f)`.

## 4. Suara
- **Pengisi suara standar (pilihan user, wajib dipakai lebih dulu di setiap video baru):** 5 suara bersih di `voices/pengisi_suara.json` →
  `dodi` (narator utama/bawaan, juga pria muda), `nadia` (narator wanita serius/sejarah), `nadia_ceria` (narator wanita komedi),
  `butini` (ibu-ibu/ibu kos), `ara` (cewek muda polos). Pilih per baris naskah (kolom ke-3) atau per adegan (`"voice"`).
  **Favorit user: `dodi` + `ara`.** Utamakan dua ini: `dodi` = narator & tokoh pria, `ara` = tokoh wanita/cewek (juga narator wanita bila perlu).
  `nadia`, `nadia_ceria`, `butini` hanya cadangan, mis. saat ada dua tokoh wanita yang suaranya harus beda.
  Suara lain (bank_karakter, dll.) hanya dipakai bila tokoh butuh suara yang tidak ada di lima ini, dan sebutkan alasannya ke user.
- Narasi pakai suara klon dengan penekanan kata (emph), intonasi naik untuk pertanyaan, pelan/berbisik untuk momen licik.
- **Mesin suara standar: VoxCPM2** (`scripts/voice_vox.py`, jalankan dengan `.venv/bin/python`). Patokan yang dipilih user: `exports/riset/suara/voxcpm2-pembuka-perang-emu.mp3`. Mode referensi (contoh suara dodi per emosi, dipotong di batas kalimat) + tag gaya per kalimat (narasi/santai/tegang/tegas/bisik). Jangan pakai mode lanjutan (prompt_text): tag gaya ikut terbaca.
- **Narasi tidak boleh tersendat**: satuan = kalimat UTUH, jangan pecah jadi frasa pendek lalu disambung (hasilnya cepat-berhenti-cepat-berhenti). Jeda pecahan hanya untuk efek komedi yang disengaja ("perang... melawan burung"). Whisper memilih take terbaik; loudness dinormalisasi seluruh trek. Timing kata ada di `src/<nama>_voice.json` untuk sinkron reaksi.
- Siapkan `.venv` bila belum ada: `python3 -m venv --system-site-packages .venv && .venv/bin/pip install omnivoice==0.2.1 && .venv/bin/pip install --no-deps voxcpm==2.0.3 inflect addict simplejson sortedcontainers argbind` (model diunduh otomatis dari Hugging Face).
- **Tawa tidak boleh datar**: pakai tawa sintetis dari suku kata (`scripts/laugh_lab.py`, hasil di `exports/riset/tawa/`), naik-turun nada, melambat, ada tarikan napas; tawa ramai = beberapa lapis.
- Setiap aksi penting punya efek suara (langkah, pintu, botol, sumbat "pop", angin, dll). Musik ducking di bawah suara.

## 5. Teknis yang sering salah
- Kartu karakter 2D harus dibuat ulang tiap frame (DataTexture baru) atau akan kosong di render video.
- Jangan import `*_timing.json` yang belum ada dari `src/Root.tsx` (bundle gagal).
- Render: `npx remotion render src/index.ts <Comp> out/<x>-silent.mp4 --gl=swangle --browser-executable=/opt/pw-browsers/chromium_headless_shell --concurrency=4 --muted`, lalu mux dengan ffmpeg ke `exports/<judul>.mp4`. Periksa nama file output skrip render setelah meng-copy skrip lama.
- Topik politik/tokoh nyata: tokoh terduga dibuat fiktif, selalu "diduga", kartu parodi + praduga tak bersalah.
- **Pipeline Blender → GLB → Remotion (pelajaran Napoleon)**:
  - Setelah GLB termuat di `@remotion/three`, panggil `invalidate()`/`advance()` dari `useThree` sebelum `continueRender`, kalau tidak latar kosong di render. Clone scene per komponen; tampilkan hanya node latar aktif (+ "Langit").
  - Tokoh berrangka (skinned) dari Blender gagal tampil di Remotion: pakai kartu 2D.
  - Cek kamera dari semua shot: jangan ada properti (kursi, tiang, meja) yang menghalangi tokoh; kamera vertikal sempit, fov interior 40-55. Pakai `blender ... -- <out> none public/models/<x>.glb` untuk ekspor ulang.
  - Container cloud dimatikan saat idle dan menghentikan proses latar: render panjang dipotong per 300 frame (`--frames=a-b`, gabung `ffmpeg concat`) atau pakai Colab T4 (`colab/render_napoleon.ipynb`, ±40 menit). Kompres video akhir (crf 24) agar <100 MB sebelum di-push.
- **ATURAN USER: setiap render video (mp4) dilakukan di Google Colab** (`colab new --gpu T4 --high-mem`), termasuk uji pendek. Still-check (gambar diam untuk lembar kontak) boleh lokal. Jangan render video di container cloud ini kecuali user menyuruh. Render di Colab (T4, ±40 menit untuk 3.300 frame):
  - Notebook siap pakai: `colab/render_napoleon.ipynb` (salin dan ganti `BRANCH`, `COMP`, `AUDIO`, `OUT_NAME`). Runtime T4 GPU; secret `GITHUB_TOKEN` (read) di panel Secrets; mode `--gl=angle-egl`; hasil + audio digabung dan disalin ke Drive `MyDrive/shorts-render/`. Uji 10 detik dulu dengan `FRAMES="0-299"`.
  - Alur per render: (1) `colab new -s <nama> --gpu T4 --high-mem`; (2) minta user menyetujui host runtime di environment (alamat `*.prod.r.colab.dev` unik per sesi, tambahkan host persisnya lewat update_environment); (3) tar proyek (package*.json, tsconfig, remotion.config.ts, src, public/models, **semua `public/**/*.json`** karena `src/Root.tsx` mengimpornya — tanpa itu bundel gagal, + audio komposisi) lalu `colab upload`; (4) jalankan skrip setup+render di runtime secara **latar belakang** (nohup, tulis log ke file) karena `colab exec` memutus koneksi bila 30 detik tanpa keluaran; pantau log dengan `colab exec`/`ls`; (5) `colab download` hasilnya, mux audio, QA frame, kirim; (6) selalu `colab stop` setelah selesai agar compute unit tidak terbuang.
  - Colab CLI (`pip install -U google-colab-cli`, perintah `colab new --gpu T4`, `colab exec`, `colab download`, `colab usage`): login dari container butuh `gcloud auth application-default login --no-launch-browser --scopes=openid,https://www.googleapis.com/auth/cloud-platform,https://www.googleapis.com/auth/userinfo.email,https://www.googleapis.com/auth/colaboratory`, lalu pakai `colab --auth adc ...`. Kode verifikasi hanya berlaku selama proses login hidup (jaga container tetap aktif, mis. dengan Monitor). Host yang harus diizinkan di environment: `colab.research.google.com`, `colab.pa.googleapis.com`, `oauth2.googleapis.com`, `www.googleapis.com`.
  - **RESEP RENDER GPU COLAB (BERHASIL 02-12-2026, ±25× lebih cepat)**: Colab bawaan hanya punya driver CUDA, belum ada pustaka GL/Vulkan NVIDIA yang dibutuhkan Chromium. Sebelum render, di runtime: `V=$(nvidia-smi --query-gpu=driver_version --format=csv,noheader | cut -d. -f1); apt-get install -y -qq libnvidia-gl-$V-server libvulkan1` (jika gagal coba tanpa `-server`), lalu render dengan **`--gl=angle-egl --concurrency=4`** (bukan swangle; `--gl=angle` gagal). Hasil `UjiKompleks` (scene berat, 1.560 frame): 3 potongan × 520 frame = **±117-165 dtk per potongan, total ±6,7 menit, ±0,6 unit** (swangle: 2 jam 50 menit); GPU terpakai ±31%; kualitas gambar identik. concurrency 8 justru lebih lambat dari 4. Skrip siap pakai: `colab/run_gpu_full_kompleks.py` (uji kecepatan: `colab/bench_gl.py`). Catatan "GPU 0%" di bawah sudah usang bila pustaka ini terpasang.
  - **Fakta render GPU (diuji 29/30-11-2026, video EUREKA)**: di Colab T4 `nvidia-smi` menunjukkan GPU **0% / 0 MiB** saat render, baik `--gl=angle-egl` dengan headless shell maupun `--chrome-mode=chrome-for-testing` (malah lebih lambat). Jadi render sebenarnya jalan di CPU: T4 biasa (2 CPU) ±19 frame/menit, lokal (4 CPU) ±14, Kaggle 2×T4 (4 CPU, jatuh ke swangle) ±7,4, TPU v5e-1 ±10. Kecepatan ditentukan CPU, bukan GPU, sampai jalur EGL NVIDIA untuk Chromium berhasil diaktifkan.
  - **(Usang setelah resep GPU di atas)** Cara render tercepat dulu = gabungan: Colab T4 merender frame awal (`--frames=0-N`), container lokal merender sisanya per potongan bersamaan, lalu digabung. Hasil EUREKA (1.343 frame): ±45 menit, ±1,4 unit. Potongan Colab (yuv420p) dan lokal (yuvj420p) beda rentang warna: gabung dengan encode ulang (`scale=in_range=pc:out_range=tv,format=yuv420p`), jangan `concat -c copy`.
  - **Jangan `pkill -f chrome`/`pkill -f run.sh` di runtime Colab**: runtime ikut mati (unit terbuang). Hentikan render dengan PID spesifik.
  - **Sesi "pruned"**: Colab CLI kadang menghapus sesi dari catatan lokal walau runtime hidup. Sambung ulang dengan `python3 scripts/colab_reattach.py <nama>` (ambil token dari daftar assignment server). Jangan jalankan dua perintah `colab` bersamaan.
  - **Kaggle**: token di network secrets (host www.kaggle.com + api.kaggle.com); CLI lewat `python3 scripts/kaggle_cli.py ...` dengan `KAGGLE_USERNAME=hapidfadli` (pemeriksaan token lokal dilewati, proxy menyisipkan token asli). Notebook latar tidak bisa dipantau sebelum selesai: tulis progres ke output kecil.
  - **TPU v5e-1 (`--tpu V5E1`) JANGAN dipakai untuk render** (diuji 29-11-2026): mesin 24 vCPU + 47 GB RAM, tetapi render Remotion tetap ±10 frame/menit (sama dengan container ini, T4 ±80 frame/menit) baik dengan `--concurrency=20` maupun 10 render paralel terpisah; CPU 80-95% menganggur. Biaya ±3,3 unit/jam terbuang.
  - Jika `colab sessions` menampilkan sesi `[?]` (tanpa nama, mis. ganda dari `colab new` yang di-timeout), `colab stop` tidak bisa; matikan lewat `python3 -c "from colab_cli.common import state; from colab_cli.auth import AuthProvider; state.auth_provider=AuthProvider.ADC; state.client.unassign('<endpoint>')"`, lalu pastikan `colab usage` = 0/jam.
  - **Keputusan user 02-12-2026: render video SELALU di Colab** (akun Colab sudah diganti ke `hapidtrading78@gmail.com`, saldo 200 unit). T4 `--high-mem` terbukti bisa dibuat (percobaan pertama "Service Unavailable" → **ulangi 2-3 kali**, `colab new -s <nama> --gpu T4 --high-mem`). Scene dunia-tunggal berat (`UjiKompleks`) pernah "Page crashed!" di T4 biasa: pakai high-mem, `--concurrency=2`, nyalakan `pointLight` hanya dekat kamera (`lit` props), render per potongan (`scripts/render_lokal_bagian.sh` sebagai acuan), dan uji 10 detik dulu. Host runtime `*.prod.r.colab.dev` harus disetujui user lewat `update_environment` sebelum `colab exec`.
  - Sebelum membuat runtime, cek saldo `colab usage` dan minta persetujuan user (memakai compute unit, ±1-2 unit/jam untuk T4). Hentikan runtime (`colab stop`) setelah selesai.

## 6. Gaya standar & perkakas yang dipakai ulang (jangan menulis ulang dari nol)
- Gaya video standar = **3D explainer** (referensi Apache, contoh: `exports/perang-emu-1932.mp4`, `exports/kerja-kelompok.mp4`):
  - toon + garis tepi, tokoh kepala bulat 3D, efek X-ray, hologram grid biru, layar terbelah, subtitle 1 kata;
  - judul pancingan rasa penasaran di 2–3 detik pertama.
- **Referensi gaya latar 3D arsitektur & transisi luar-ke-dalam (pilihan user untuk video cerita berikutnya)**: **Blender Headless → `.glb` → Remotion (`@remotion/three`)** (panduan lengkap: `analysis/text/referensi_blender_25d_flythrough.md`, video contoh: `exports/riset/referensi-blender-sekolah.mp4`):
  - bangun gedung eksterior + interior menyatu (dengan lubang jendela/pintu Boolean nyata & tekstur prosedural *packed*) lewat skrip Python Blender headless (pola: `scripts/build_school_glb.py` → `public/models/school.glb`);
  - di Remotion, load `.glb` sekali (`GLTFLoader` + `delayRender`), pakai kamera `CatmullRomCurve3` untuk *fly-through* mulus dari luar gedung masuk ke dalam ruangan tempat cerita berlangsung (pola: `src/SchoolFlythrough.tsx`);
  - gabungkan dengan karakter cerita (`Bean3` 3D atau cutout 2D di ruang 3D), gerakan fisik masuk akal (bagian 3), dan dialog VoxCPM2 `dodi` + `ara` (bagian 4).
- Perkakas:
  - `src/three/toon.tsx`: `Bean3` (tokoh; tangan → `bean3HandWorld`), `Hat`, `T`/`Limb`/`G` (bentuk toon), `XR` + `BlueGrid` (X-ray/hologram), `CanvasPlane` (teks/layar/kertas), `WordSub`;
  - `src/sceneKit.tsx`: `shotCam`, `pullBack`, `Stage`, `SubWord`, `Chip`, `BigTitle`, `walkLerp`, `talkAt`;
  - properti siap pakai:
    - `objectsEmu.tsx`, `objectsEmu2.tsx`: ladang, truk, kantor, kemah, efek tembak;
    - `objectsKelompok.tsx`: kelas, kos, kafe, HP, laptop, kalender, chat 3D.
- Audio:
  - suara: `scripts/voice_vox.py naskah.json <nama>`; bisa melanjutkan proses yang terhenti; potongan per kalimat disimpan di `out/voice/<nama>/`;
  - mix + jadwal: salin pola `scripts/build_audio_kelompok.py` (`SCENE_CFG` + `EVENTS` dipakai bersama efek suara & animasi; efek suara diambil dari `build_audio_emu.py`).
- Pola file per video:
  - kode: `scripts/naskah/<x>.json` → `scripts/build_audio_<x>.py` → `src/scenes<X>.tsx` + `src/<X>.tsx` + `src/Sheet<X>.tsx`;
  - render: `out/l30/render_<x>.sh`.
- Kamera vertikal 1080×1920 sangat sempit ke samping:
  - pada jarak 4 m hanya ±0,9 m kiri-kanan yang terlihat;
  - tokoh berbaris dibuat bertingkat (depan/belakang), bukan berjajar;
  - cek proyeksi sebelum still.

## 7. Hemat token
- **Satu sesi = satu video.** Mulai sesi baru untuk tiap video baru; aturan & perkakas sudah ada di repo, jadi riwayat lama tidak perlu.
- Sebelum membangun, minta persetujuan lembar karakter/properti/adegan dalam **satu** kali kirim; revisi rancangan jauh lebih murah daripada revisi video.
- Minta user mengirim **semua catatan revisi sekaligus** setelah menonton (bernomor, dengan detik), lalu kerjakan sekaligus dalam satu putaran.
- Still-check hemat:
  - satu lembar kontak (±12–20 frame kecil, `--scale=0.5`) per putaran, bukan banyak gambar terpisah;
  - render ulang hanya frame yang diperbaiki.
- Saat render berjalan: jalankan di latar belakang dengan notifikasi selesai; jawab pertanyaan progres singkat tanpa membaca file besar.
- Jangan membaca ulang file besar yang isinya sudah diketahui; edit dengan potongan kecil.
