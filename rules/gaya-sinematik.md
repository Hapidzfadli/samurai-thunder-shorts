# Gaya Sinematik Acuan: Video "Tank Doormat" (1,2 jt views)

**Standar utama PZClip** (menggantikan gaya Kereta Pasir sejak 8 Des 2026): acuan visual, kamera, tokoh, dan audio untuk **semua video baru**, diukur frame-demi-frame (optical flow) dari video tank Churchill ARK "the doormat" (bagian cerita 0–27,5 dtk). Yang ditiru adalah **teknik**; cerita, karakter, dan merek tetap milik PZClip. Angka di bawah adalah patokan QA.

## 1. Kamera: satu dunia, terbang terus
- **Kamera hampir tidak pernah diam.** Diam hanya ≤ 0,5–1 dtk tepat di momen punchline/aksi penting. Di luar itu selalu ada gerak: dorong masuk, tarik mundur, orbit, crane, atau terbang.
- **Shot panjang, sedikit potongan**: 3–10 dtk per shot; ±1 potongan per 6–9 dtk. Di dalam satu shot, gerak kamera berganti tiap 1–2 dtk mengikuti klausa narasi.
- **Pindah lokasi tanpa potongan (fly-through)**: kamera menukik ke tanah / menembus semak / naik ke langit dengan motion blur, lalu muncul di lokasi berikutnya. Potongan keras hanya untuk ganti waktu/tempat besar, sebaiknya disamarkan whip pan cepat.
- **Beberapa dunia boleh bila dibutuhkan** (tempat jauh, skala beda, flashback/mimpi/imajinasi): maks 3 dunia per Short, ≥ 8–10 dtk per kunjungan, transisi dirancang (match cut, zoom tembus, whip pan, flashback dissolve), gaya visual tetap satu. Rincian `camera.md` §2b.
- **Kecepatan zoom/dolly**: dorong masuk sampai ±30%/dtk, tarik mundur sampai ±45%/dtk saat reveal; total perubahan skala dalam satu shot sampai 2,5–2,7×.
- **Crane & drone**: naik dari setinggi tanah ke aerial untuk memperlihatkan skala (barisan kendaraan, kampung), turun menjadi top-down untuk adegan kelompok.
- **Miring kamera terkendali (banking)**: saat kamera terbang/orbit/belok seperti drone, kamera boleh miring **±8–15°** (puncak sesaat sampai ±20° saat transisi cepat), dengan *ease in/out*, dan **kembali ke 0°** saat diam, close-up wajah, dan dialog. Tidak boleh miring pada shot statis. (Menggantikan aturan lama `roll = 0` mutlak; `CameraRig` menerima `roll` sampai ±20°.)
- **Guncangan hanya saat benturan**: tenang ≈ 0,1% tinggi frame; saat benturan/ledakan/kendaraan mendarat ±3–5% tinggi frame selama 0,2–0,4 dtk lalu meluruh (`addTremor`). Tidak ada goyangan tangan acak terus-menerus.
- **Motion blur** pada gerak kamera cepat dan benda melesat (wajib; efek layar berbasis kecepatan kamera agar tetap ringan).
- **Kedalaman bidang (DoF)**: latar depan (rumput, pagar, kawat) kabur dan mengisi tepi frame; subjek tajam; latar belakang lembut.

## 2. Efek fisik (air, tanah, debu)
- **Air**: permukaan memantulkan langit dan benda (reflector), beriak saat disentuh. Saat benda berat masuk: (1) gumpalan lumpur/air terlempar sebagai partikel berat dengan gravitasi dan garis gerak, (2) "dinding" gelombang lumpur naik di depan benda (mesh beranimasi, tepi bergelombang), (3) riak melingkar dan pantulan bergoyang sesudahnya. Kamera mengguncang tepat di momen hantaman.
- **Tanah & debu**: roda/rantai meninggalkan jejak (decal), kepulan debu di belakang kendaraan, gumpalan tanah terlempar saat benturan, asap ledakan yang mengembang lalu memudar.
- **Puing kecil**: kerikil, potongan kayu, selongsong peluru berhamburan dan memantul (antisipasi → lontar → pantul → diam).

## 3. Dunia 3D & cahaya
- **Cahaya matahari rendah keemasan** (golden hour) sebagai bawaan: bayangan panjang lembut, AO di sudut dan cekungan, langit cerah berawan. Adegan senja: ungu-jingga dengan lampu praktis yang benar-benar menyala.
- **Warna**: hangat (kanal merah jelas di atas biru), saturasi sedang (±0,4), kecerahan sedang; kontras jelas tanpa hitam pekat.
- **Grading berubah mengikuti cerita** (terukur di acuan): pembuka netral-dingin (saturasi ±0,25) → eskalasi jingga keemasan (saturasi naik ke ±0,45–0,52) → momen gelap/tegang ungu-magenta lebih redup (kecerahan turun ±40%) → kembali hangat di payoff. Pakai grade per shot di `CinePost`, transisi grade 0,5–1 dtk, bukan loncat.
- **Dunia padat dan berlapis**: tanah bertekstur (lapisan tanah di dinding parit, batu, rumput), barisan pohon dan bangunan di latar belakang sampai cakrawala, properti tematik di tengah (karung pasir, kawat, tumpukan selongsong, jaring kamuflase), detail kecil di depan. Ikuti Standar Inti no. 7–9 (`rules/README.md`).

## 4. Tokoh 2.5D
- Tokoh = **gaya "Hacker Gagal" default** (`drawRetro`/`RetroCard`, 4 tampak, 9 ekspresi, gerak hidup; `tokoh2d.tsx` = arsip): kepala bulat dengan **wajah kartun 2D**, garis tinta tebal, berpakaian sesuai peran. Tokoh latar banyak dan ikut bergerak.
- **Skala tokoh vs. subjek besar**: di acuan, tokoh sering kecil (±10–20% tinggi layar) karena subjeknya kendaraan besar. Aturan kita: tokoh **utama** tetap ≥ 40% tinggi layar di hook & close-up (Standar Inti no. 10); shot lebar/aerial yang memamerkan skala benda besar boleh tokoh kecil, asal wajahnya tetap terbaca (kontras, tidak tertutup) dan shot itu ≤ 3 dtk.
- Kartu tokoh 2D selalu punya bayangan kontak, ikut DoF & grading set (Standar Inti no. 2). Kapsul 3D tidak dipakai.

## 5. Narasi & subtitle
- **Hook kalimat**: mengikuti `standar-cerita.md` §7 (bukan lagi "Pria ini …"); aksi absurd/aturan aneh tetap terlihat di frame 0.
- **Frame 0 langsung di tengah aksi (in medias res)**: kamera sudah bergerak dan benda sudah beraksi (acuan: tank sudah menukik ke parit berlumpur di 0,13 dtk). Tanpa fade-in, tanpa judul layar penuh, tanpa establishing shot diam.
- **Gag teks diegetik**: tempelkan lelucon visual pada benda di dunia 3D yang menjawab kata narasi (acuan: tulisan "WELCOME" dicat di atap tank saat narasi "doormat"). Teks dicat/ditempel sebagai tekstur (decal) mengikuti cahaya, bukan overlay 2D. Minimal 1 gag per video.
- **Tempo narasi**: ikuti `standar-cerita.md` §2–§4 (130–150 kata/menit, kalimat 4–10 kata, jeda 0,2–0,55 dtk; angka tempo tank lama tidak berlaku); tiap kata kunci muncul sebagai aksi di layar (Standar Inti no. 5).
- **Subtitle potongan 1–3 kata** (terukur: ganti potongan tiap ±0,2–0,7 dtk mengikuti kata): huruf sans tebal membulat putih dengan garis + bayangan gelap, tanpa kotak latar; tinggi huruf ±3% tinggi layar (≈ 56–60 px pada 1920), pusat di ±68–72% tinggi layar.
- **Animasi pop tiap potongan**: muncul skala 1,18 → 1,0 dalam 3 frame (±0,1 dtk) dengan *ease-out*, tanpa fade. Kata kunci **kuning** memudar masuk ±0,25 dtk, tahan selama kata diucapkan, lalu memudar kembali ke putih ±0,3 dtk (bukan langsung).
- Watermark kecil di pojok kiri atas.

## 6. Audio (terukur dari acuan)
- **Musik latar tonal terus berjalan** di bawah narasi pada level hampir setara suara (selisih ±0–3 dB terukur), ducking ringan saja (−3 sampai −6 dB, bukan −12 dB); musik tidak pernah berhenti total kecuali sebagai efek dramatis ≤ 1 dtk.
- **SFX padat, ±1 per detik**, masing-masing tepat di frame aksi visualnya (hantaman, lontaran, mesin, langkah, whoosh kamera). Whoosh di tiap gerak kamera cepat/fly-through.
- **Tanpa sub-bass besar di detik 0** pada acuan; untuk kita sub-bass hook tetap boleh (`rules/audio-voice.md`) asal tidak menutupi kata pertama.
- Loudness akhir −14 LUFS.

## 7. QA khusus gaya ini
- Lembar kontak per 0,5 dtk + pengukuran gerak kamera (optical flow) pada render: tidak ada diam > 1 dtk, miring kembali ke 0 saat close-up, guncangan hanya di benturan.
- Momen benturan diperiksa per 0,1 dtk (partikel, gelombang, guncangan, suara tepat di frame yang sama).
- Subtitle: ukur posisi/tinggi huruf di 6 still dan pastikan pop 3 frame; grade: rata-rata saturasi/kecerahan per 2 dtk harus menunjukkan busur mood cerita.
- Audio: hitung onset SFX (≥ 0,8 per dtk di bagian cerita) dan selisih level musik vs. suara.

## 8. Resep visual (bedah tekstur, cahaya, bentuk aset)
Hasil pengamatan close-up frame acuan dan cara membuatnya di pipeline kita (Blender untuk aset/bake, Three.js untuk render).

**Bentuk aset**
- *Stylized low–mid poly*: bentuk sederhana dan proporsional nyata, tetapi **semua tepi dibevel** (bevel 2–3 segmen, ±1–2% ukuran benda) sehingga sorot cahaya terlihat di sudut. Batu bulat halus (*smooth shading*), peti kayu dengan papan dimodelkan, keranjang anyaman, tank dengan panel/baut/las dimodelkan sebagai geometri, bukan sekadar normal map.
- Cara: Blender modifier `Bevel` + `Weighted Normal` sebelum ekspor `.glb` (`standarkan_aset.py`); di Three.js pakai `RBox`/geometri ber-bevel, jangan `boxGeometry` polos.
- **Sumber aset (diuji 8 Des 2026)**: properti utama **dibuat sendiri** dengan `blender/common/gaya_acuan.py` (primitif proporsional + bevel + material lukis prosedural yang di-bake ke albedo 1024 px → `.glb` ringan 70–300 KB, titik asal tengah-bawah, skala nyata). Contoh: `public/models/kit/gaya-acuan/` (peti kayu, drum, karung pasir, batu, kotak amunisi, tiang pagar). Aset Blendkit foto-scan tetap terlihat realistis meski di-`restyle` (bentuk bergerigi, warna gelap), jadi hanya dipakai untuk latar jauh/kecil; untuk aset Blendkit pilih yang bergaya *stylized/low poly*. Benda besar unik (kendaraan, bangunan khas cerita) dimodelkan sendiri dengan resep yang sama.
- **Vegetasi kartu alfa**: rumput, semak, jaring kamuflase = bidang bertekstur alfa (alpha-test) berlapis, digoyang angin pelan. Pohon latar sederhana (kerucut/silinder) dan makin pucat ke cakrawala.

**Tekstur**
- Albedo **bergaya lukis**: warna dasar rata + variasi lembut (noise besar), *edge wear* tipis di tepi, kotoran di bagian bawah. Detail mikro (pori, karat kecil) hampir tidak ada; yang terlihat adalah blok warna dan gradasi.
- Dinding parit/tebing: **lapisan strata** jingga-cokelat horizontal + bintik kerikil. Tanah: dua–tiga warna dicampur dengan *mask* noise + jejak roda (decal).
- Lumpur/air: **basah = roughness rendah** (0,1–0,25) sehingga memantulkan langit; tanah kering roughness 0,8–0,95.
- Cara: tekstur PBR 1–2K dari Blendkit/Poly Haven lalu disederhanakan (blur 2–4 px, saturasi +15%), atau *bake* dari node Blender ke albedo/roughness/normal 1024–2048 px.

**Cahaya (paling menentukan)**
- **Satu matahari rendah kuat** (elevasi 15–30°), warna jingga-kuning, bayangan tajam dengan penumbra lembut, panjang ke arah kamera atau menyamping.
- **Cahaya pantul (GI) kuat**: sisi bayangan tidak hitam, tetapi kebiruan dari langit dan kekuningan dari tanah (*color bleeding*). **AO tebal** di sudut, bawah peti, kontak roda.
- **Kabut atmosfer**: latar jauh memudar ke warna langit (aerial perspective), plus haze tipis yang memisahkan lapisan depan–tengah–belakang.
- Cara di Three.js: `DirectionalLight` hangat + bayangan lunak (PCSS/`shadow.radius`, map 4096) + HDRI golden hour sebagai IBL + `HemisphereLight` biru/kuning + N8AO kuat + `FogExp2` warna langit + Bloom ringan. Untuk GI sejati: **bake lightmap/AO di Blender Cycles** (CPU/GPU Colab, sudah terbukti jalan) ke tekstur kedua (`uv2`, `lightMap`/`aoMap`) untuk set statis; benda bergerak tetap pakai cahaya real-time.

**Tokoh**
- **Hacker Gagal default** (`src/characters/` `drawRetro`/`RetroCard`; hewan `hewan2d.tsx`): garis tinta tebal hanya pada tokoh, dunia tanpa outline → tokoh selalu menonjol. Detail di `character-action.md` §0.

**Kamera & lensa**
- Lensa sedang–tele (setara 35–85 mm), DoF dangkal pada close-up, **motion blur berat** saat kamera/benda cepat, vignette tipis, grain halus.

**Kemungkinan alat acuan**: hasil GI, motion blur, dan bayangannya khas render path-tracing/real-time GI (Blender Cycles/EEVEE atau Unreal Engine 5). Kita mendekatinya dengan bake Blender + Three.js; bila ingin setara penuh, render set di Blender Cycles Colab T4 (lebih lambat, lihat `rules/render-colab.md`).

## 9. Acuan implementasi: klip uji "Keset" (8 Des 2026, disetujui user)
Contoh kerja yang lolos standar ini: **[`src/videos/uji-acuan/`](../src/videos/uji-acuan/)** → [`uji-gaya-acuan-30fps.mp4`](https://github.com/Hapidzfadli/pzclip-video/blob/main/uji-gaya-acuan-30fps.mp4) (komposisi `UjiAcuan`). Video baru menyalin pola dan modulnya, bukan mulai dari nol.

**Detail alam wajib** (modul [`alam.tsx`](../src/videos/uji-acuan/alam.tsx), semua deterministik per frame):
- **Air**: permukaan `Water` (three/examples) berpantulan nyata + normal map riak bergerak (`time = detik × 0,45`), **keruh**: transparan (`alpha` ±0,4) di atas dasar lumpur cokelat; riak melingkar berulang di sekitar benda yang terendam (`Riak`); genangan kecil mengilap di tanah (`Genangan`).
- **Cipratan**: mahkota air (silinder terbuka naik–melebar–runtuh, `Mahkota`) + 90–180 butiran kecil (radius 2–8 cm, memanjang mengikuti kecepatan) + debu lembut; guncangan & SFX di frame yang sama.
- **Tanah**: tekstur lukis 2K (bercak warna, tambalan rumput kering, retakan, kerikil lukis) + `bumpMap`; jejak rantai/roda sebagai decal; ±700 kerikil 3D ber-instance (ukuran acak, kecil dominan).
- **Tebing/dinding tanah**: bidang ber-subdivisi dengan perpindahan noise (tidak rata), strata bergelombang, akar, dan pita basah gelap di dekat air.
- **Langit**: gradasi cakrawala hangat → zenit biru + piringan matahari, **awan lukis** (sprite cumulus, bawah teduh) bergerak pelan; IBL dari langit yang sama (`CinePost` `envMap`) agar pantulan cat & air cocok.
- **Vegetasi**: pohon tajuk bulat 3–5 gumpalan dua nada + cemara ramping (deretan di kejauhan), semak gumpalan, **±900–1.300 rumpun rumput** kartu alfa bervariasi warna & bergoyang angin, bunga kecil warna lembut (bukan bola permen), ilalang di tepi air. Semua `InstancedMesh`.

**Linimasa mengikuti narasi**: adegan didesain dalam "frame desain", lalu tiap awal kalimat narasi (dan kata punchline) menjadi **jangkar**; frame video dipetakan ke frame desain secara linear di antara jangkar (`toDesign`, `data/timing.json` dari `scripts/audio/build_uji_acuan.py`). SFX memakai pemetaan yang sama. Dengan ini narasi ↔ adegan cocok per kata berapa pun panjang suaranya.

**Subtitle dari kata narasi**: timing dari Whisper, **ejaan dari naskah** (gabung token `-xxx`, pasangkan per indeks; Whisper sering salah eja, mis. "Priya", "pari"). Potongan 1–3 kata, kata kunci berdiri sendiri, potong setelah tanda baca. Font Poppins ExtraBold **lokal** (`public/fonts/`, dimuat `FontFace` + `delayRender`) karena browser render tidak bisa mengambil fonts.gstatic.com lewat proxy.

## 12. STANDAR v2 (18 Des 2026): acuan "ricksclip" — mulus, cerah, tokoh besar & berakting
Diukur dari 3 video acuan pengguna (otak dalam toples 2D, pohon palsu PD I 3D, setir berpaku kota 3D), `scdet` ambang 12 + `signalstats` 2 fps. **Mengoreksi** bagian 1, 3 & 4 di atas bila bertentangan; teknik lain tetap.

| Ukuran | Toples | Pohon palsu | Setir paku | Mobil Jemuran (kita, v1) | **Target v2** |
|---|---|---|---|---|---|
| Durasi | 61 dtk | 70,7 dtk | 64,2 dtk | 89,2 dtk | ikut `standar-cerita.md` |
| Potongan kamera | 1 | 3 | 5 | 10 | **≤ 5 per video** |
| Saturasi rata-rata (SATAVG) | 19,2 | 18,6 | 15,6 | 8,4 | **15–19** (QA: peringatan < 13) |
| Kecerahan rata-rata (YAVG) | 144,7 | 117,3 | 108,2 | 95,2 | **110–140** (QA: 100–150) |

Enam poin wajib:
1. **Kamera ikut-subjek** (`src/camera/ikutSubjek.ts`, `camera.md` §2c): kamera mengikuti benda/tokoh yang bergerak — batang dilempar → crane mengikutinya ke balon udara; mobil dikejar → masuk lewat jendela → naik ke udara; push-in ke toples → match ke adegan berikut. Pindah lokasi = mengikuti sesuatu (`serah()`), bukan potongan. Maksimal 5 potongan, masing-masing beralasan (ganti dunia, lompatan waktu, punchline).
2. **Lensa lebar & dekat**: fov 60–75° untuk aksi, kamera 1–3 m dari tokoh, **tokoh ≥ 35–40% tinggi layar** hampir sepanjang video (pakai `jarakIsi(tinggi, porsi, fov)`). Shot lebar tanpa tokoh besar hanya untuk pamer skala, ≤ 2 dtk. Tidak ada lagi tele fov 36–46 dari jauh (terasa "ngezoom" & tokoh kecil).
3. **Warna cerah & jenuh**: `<CinePost look={LOOK_V2}>` (exposure 1,15, saturasi ×1,16, bloom 0,75, bayangan kebiruan + sorotan hangat) + langit `RetroSky pal="cerah"` (biru jenuh, awan lukis besar). Golden hour hanya untuk babak yang butuh suasana (senja, klimaks), bukan bawaan. Properti berwarna jelas (merah, kuning, toska), bukan abu-krem semua.
4. **Tokoh berakting fisik 2.5D** (`character-action.md` §8): tangan benar-benar memegang benda (kartu berlapis `RetroCard25`, `raihDunia`), smear pada ayunan cepat, jalan memantul `jalanSampingV2/jalanDepanV2`, partikel besar tepat di kata kerja (serpihan kayu, debu, percikan), ekspresi ganti per kata kunci. Wajah v2 (mata putih berkelopak, alis meruncing, telinga, hidung) — bukan wajah polos.
5. **Satu kit per video**: semua aset satu gaya (stylized ber-bevel bertekstur lukis); aset realistis BlenderKit boleh asal di-grading/dimaterialkan senada. Tidak mencampur low-poly polos dengan foto-real di satu bingkai.
6. **Hook**: frame 0 aksi besar sudah terjadi, subjek besar (≥ 40% layar), kamera bergerak; kalimat premis "Kalau setiap … punya …" / fakta bertabrakan (`standar-cerita.md` §7).

QA: `qa_video.py` kini mencetak `gaya v2: saturasi …, kecerahan …, potongan …` dan memberi peringatan bila di luar target. Lembar uji tokoh: komposisi `UjiTokoh25`, `LembarKepalaV2`, `LembarWajahV2`.
