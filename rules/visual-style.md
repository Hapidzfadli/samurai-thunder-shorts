# Gaya Visual Utama: Hybrid PBR + Bokeh DoF + Kaya Efek (Acuan: Kereta Pasir)

## 0. Standar Inti Visual (8 Des 2026; ringkasan lengkap di `rules/README.md`)
- **Dunia 3D + karakter 2.5D**: kartu tokoh diberi bayangan kontak (`BayangKontak`), tint/sisi gelap/rim mengikuti cahaya set (`cardFor` per set & mood), dan ikut DoF.
- **Cahaya jelas & realistis**: key hangat rendah + fill (± 30–50% key) + rim dingin + bounce; cahaya praktis (layar, lampu meja, jendela) wajib punya `pointLight`/`spotLight` nyata di dekatnya. Exposure & grading per adegan (`CinePost` `exposure`/`grade`/`vignette`), jangan satu setelan untuk semua. Uji: wajah tokoh di still harus terbaca di layar HP pada kecerahan sedang.
- **Tekstur jelas**: tekstur PBR Blendkit (`public/models/kit/blendkit/tekstur/`) atau kanvas ≥ 1024 px untuk permukaan besar, `repeat` sesuai ukuran nyata, anisotropi 4–8; jangan memakai warna polos untuk lantai/dinding/jalan yang memenuhi frame.
- **Properti halus**: `RBox` (sudut membulat) sebagai pengganti `Box` untuk perabot & trim, silinder ≥ 24 segmen, permukaan bertekstur ringan (`grime`, `kayu`) bukan warna datar; tidak ada sambungan bercelah atau bidang bertumpuk berkedip.
- **Skala nyata**: semua kit dikalibrasi terhadap manusia 1,75 m (`KalibrasiKit`/`KalibrasiBlendkitModel`) sebelum adegan disusun; tabel skala per kit dicatat di `kit.ts` video.

## 1. Standar Gaya Utama Semua Video Baru
Semua video baru wajib mengikuti gaya visual **Kereta Pasir (`src/videos/kereta-pasir/`)**:

- **Material Lingkungan Hybrid PBR Terkalibrasi (`src/style/retroMat.ts`)**:
  - Karakter tetap ilustrasi 2D bertinta tebal (`RetroCard` / `drawRetro`, `res={2}`, `faceCam: true`), sementara **lingkungan, kendaraan, & mesin 3D memakai `pbrMat()` (Hybrid PBR)**.
  - **Kontrol `envIntensity` agar warna cat tidak pucat**: cat enamel/logam dicat pakai `metal: 0.30–0.44, rough: 0.24–0.34, envIntensity: 0.45–0.65` (global `env: 0.52–0.62`) agar warna gelap/teal/hitam tetap kaya & dalam, sementara kuningan/baja/rel memakai `metal: 0.86–0.92, rough: 0.16–0.22, envIntensity: 0.95–1.15` untuk pantulan specular sempit dan tajam.
  - **Pergantian 4-Mood Pencahayaan Dinamis** mengikuti alur cerita (*golden hour* hangat → siang pegunungan biru `#87BDDD–#94BEE0` + awan krem → gugur berkabut → mendung/hujan gelap agar lampu & percikan meledak kontrasnya, plus 1 babak *pattern interrupt* terang kontras tinggi).
  - **Alam & Tekstur Tidak Datar**: pepohonan dibentuk gugusan tajuk berlapis berbayangan dengan variasi warna (hijau zaitun `#606556–#8F9571` atau gugur multi-nada), kerikil/ballast berbutir tajam dingin (`#50515C–#605E67`), bukan bidang warna polos.
- **Efek Sinematik Kaya Wajib (`src/engine/fx.tsx`)**:
  - **Lampu 3 Lapis (`<HeadlightRig>`)**: lensa pipih mengilap + sprite flare radial lembut + kerucut cahaya volumetrik + `pointLight` nyata menyinari jalan/rel.
  - **Cutaway X-Ray Transparan Lokal & Bergradasi (`<XRayCylinder>`, `<XRayBox>`, `<XRayPipe>`)**: jaga sebagian besar bodi luar tetap **padat**, fokuskan transparansi kaca Fresnel bergradasi (`#1E628D → #40A0AB → #77D0D2`) dengan cincin kontur tipis (tanpa wireframe segitiga poligon!) hanya pada komponen yang sedang dijelaskan; pipa/jalur aliran dibuat melengkung organik (`smooth={true}`) dengan inti kuning-krem hangat & halo lembut.
  - **Transisi Uap 3D (`<SteamWipe>`)**: kepulan uap sprite radial lembut melintas lensa (~0,35 dtk) untuk perpindahan babak besar — bukan hard cut kasar.
  - **Partikel Fisik Realistis**: `<SparkStream>` kipas garis panjang-rapat emas pucat + inti putih panas di titik kontak (tekan `pointLight` tanah agar tidak jadi genangan oranye), `<RainStreaks>` tipis atmosferik, asap cerobong & debu memakai sprite gradasi radial (`getSoftPuffTex`), bukan bola poligon, serta blur putar roda lembut tanpa cincin target putih.
  - **HUD Diegetik & Badge Pil Sinkron Klausa**: grafik progres di atas layar (mis. 3 tahap/bukit) + badge pil berwarna kontras yang ditempatkan rapi tanpa menutupi aksi utama.
- **Langit Luar Ruangan (`src/style/RetroSky.tsx`)**:
  - Wajib pakai `<RetroSky at={cam.pos} pal="senja|siang|malam" sunU={...} />` (palet `siang` sudah dikalibrasi biru pegunungan `#87BDDD–#94BEE0` + awan krem hangat).
- **Pasca-Proses Sinematik + Bokeh Depth-of-Field Dinamis (`src/engine/postprocess.tsx`)**:
  - **WAJIB aktifkan `dof`** pada `<CinePost look={{ exposure, env: 0.52–0.62, ao: 1.35, aoRadius: 1.0, bloom: 0.35–0.48, dof: { focus: cam.look, range, blur } }} />` (`height: 360` bokeh buffer, fokus otomatis mengikuti `cam.look` tiap frame tanpa rebuild composer):
    - *Macro / close-up*: `range: 2.6–3.4, blur: 4.5–4.8`
    - *Hero 3/4*: `range: 4.6–5.0, blur: 4.0–4.4`
    - *Wide / aerial*: `range: 12–14, blur: 2.4–2.6`
- **Watermark Wajib (`src/engine/ui/Watermark.tsx`)**:
  - Pasang `<Watermark />` ("PZClip") di pojok kanan atas pada setiap komposisi video final.

## 2. Pipeline Dunia 3D Blender → GLB → Remotion
Untuk dunia arsitektur terhubung (contoh: Sel 04 → Lorong → Pos Jaga di `blender/lubang-nasi/`):

1. **Koordinat Three.js ↔ Blender**:
   - Gunakan helper bersama di `blender/common/helpers.py`: `p3(x, y, z) -> (x, -z, y)` dan `s3(sx, sy, sz) -> (sx, sz, sy)`.
2. **Satu Bangunan Terhubung Nyata**:
   - Bangun ruangan bersebelahan secara fisik menyatu (lantai, dinding, plafon, balok, partisi pintu/lubang Boolean nyata) agar kamera bisa melintas halus tanpa ruang kosong atau *cut* patah.
   - Zona yang jauh secara geografis boleh ditempatkan berjajar sepanjang sumbu `+X` (mis. `0`, `22`, `36`, `49`, `62`) dalam satu file `.glb`.
3. **Tekstur Ter-Pack**:
   - Bangkitkan tekstur lukis PIL (`blender/<slug>/textures.py`) dan *pack* langsung ke `.glb` lewat `im.pack()`. Folder tekstur sementara (`blender/tex_*/`) tidak perlu di-commit ke git.
4. **Pemuatan GLB di Remotion (`src/engine/glbLoader.tsx`)**:
   - Muat `.glb` **sekali** dengan cache Promise (`loadGlbCached`), lalu `scene.clone(true)` per instance komponen.
   - Wajib panggil `invalidate()` dan `advance()` via double `requestAnimationFrame` sebelum `continueRender(handle)` agar frame pertama tidak pernah kosong.
   - Mesh lantai/plafon/bukit: `castShadow = false`, `receiveShadow = true`.
   - Karakter berrangka (*skinned mesh*) dari Blender tidak dipakai di Remotion — selalu gunakan kartu 2D `RetroCard` (`res={2}`) agar ekspresi dan gerakan presisi.

## 2a. Keputusan: Blender untuk Aset, Remotion untuk Render (diukur 7 Des 2026)
Uji animasi Roy di Blender (`blender/roy-sullivan/anim_petir.py`, Cycles GPU, Colab T4, 1080×1920, 64 sampel): **6,3 dtk/frame** → 180 frame = 19 menit; video 56 dtk (3.360 frame) ≈ **5,9 jam**. Denoiser CPU di Colab (2 vCPU) menambah ±40 dtk/frame sehingga tidak dipakai (noise diredam `hqdn3d`); **EEVEE tidak bisa jalan** di runtime Colab (tanpa Vulkan/GL, `EGL_BAD_MATCH`). Remotion merender video yang sama dalam belasan menit.
- **Render video selalu Remotion + Three.js.** Jangan merender video penuh di Blender.
- **Blender dipakai untuk membuat/merapikan aset `.glb`** (skrip per video di `blender/<slug>/`). Shot hook 1–2 buah boleh dirender di Blender bila dibutuhkan, lalu disambung (≈19 menit per 3 dtk).

## 2b. Pencahayaan Berlapis yang Terasa (Wajib, Blender & R3F)
Satu matahari + hemisphere = datar. Setiap adegan wajib punya **4 lapis cahaya**, dibangun di Blender (lampu `SUN`/`AREA` + bake lightmap) **dan** diulang di R3F (`world.tsx`):
1. **Key** (matahari/lampu utama): sudut **rendah** (elevasi ~25–35°) agar bayangan panjang; warna hangat (`#ffd9a8`–`#fff0cc`) untuk cerah, dingin & redup (`#c4d3e0`) untuk badai/mendung. `castShadow`, shadow map maks `2048`, `shadow-radius ≈ 4` (tepi lembut).
2. **Rim** (cahaya tepi): `directionalLight` dingin (`#a8d0ff`) dari belakang-atas, tanpa bayangan, intensitas `0,5–1,5` (naik saat gelap) → siluet tokoh/objek utama terpisah dari latar.
3. **Fill** (hemisphere/ambient): **dikurangi** (`≈ 0,85`, turun saat badai) supaya kontras key↔bayangan terasa; jangan dinaikkan untuk "menerangkan" adegan.
4. **Bounce** (pantulan lantai/air/rumput): `directionalLight` lemah (`≈ 0,3`) dari bawah dengan warna permukaan (hijau-air, hijau rumput).
- **Mood per adegan** (fungsi `MOOD(f)`): hook hangat-emas → tegang dingin → badai biru-abu → taman cerah kontras → klimaks abu-dramatis. Ubah warna & intensitas key/rim/fog bersama-sama, bukan satu-satu.
- **Lampu diegetik** (lampu meja, lampu depan, tiang lampu) = `pointLight` + material `emissive` (memicu bloom); tambah `LightShaft` untuk jendela/celah awan.
- **Pasca-proses**: `CinePost` dengan `env ≈ 0,34`, `ao ≈ 1,3`, `aoRadius ≈ 1,2`, `bloom ≈ 0,5`; exposure per mood.
- **QA cahaya**: bandingkan lembar kontak sebelum/sesudah; cahaya harus **terasa** (arah jelas, bayangan terbaca, tepi tokoh bercahaya) di semua 18 frame.

## 2c. Perhalus Animasi (Blender & Kode)
- **Di Blender** (bila animasi dibuat di sana): scene `fps = 30` (sama dengan video); interpolasi keyframe **Bezier/Auto-Clamped** (bukan Linear/Constant); pakai *ease in/out*, *anticipation*, *overshoot* & *follow-through* pada aksi besar; sub-frame bake (`bake_anim` step 1 pada 60 fps); aktifkan *motion blur* hanya untuk objek/kamera cepat. Cek di *Graph Editor* tidak ada kurva patah.
- **Di kode** (dunia prosedural R3F, tanpa Blender): lihat `character-action.md` §3b (penghalusan pose) dan `camera.md` §3 (kamera per-shot). Parameter jembatan/benda bergerak antar-tahap memakai **smoothstep** (`e01`), bukan `lerp` linear.
- **Ketersediaan Blender**: kontainer cloud tidak punya Blender/`bpy`. Bila tidak tersedia, **jangan mengaku sudah diperhalus di Blender** — kerjakan aturan di atas di kode dan katakan terus terang.

## 3. Dunia 3D Lengkap & Ramai (Wajib)
Kamera harus bisa **menelusuri dunia 3D secara bebas**, jadi dunia dibangun utuh — bukan set panggung satu sisi:
- **Tanpa ruang hampa**: setiap arah pandang kamera (termasuk sudut 360° saat orbit, *low-angle*, dan *crane*) wajib menampilkan dinding, langit, bangunan, atau lanskap. Tidak boleh terlihat tepi dunia, latar kosong, atau objek setengah jadi.
- **Ruang bersambung lengkap**: lokasi cerita disambung lorong, pintu, tangga, halaman, dan jalan sungguhan sehingga kamera bisa berpindah tanpa *cut*. Dari dalam ruangan, jendela/pintu menampakkan dunia luar yang benar-benar dimodelkan.
- **Ramai & hidup**: setiap area berisi
  - **figuran** (`RetroCard`) yang beraktivitas sesuai lokasi (berjalan, duduk, bekerja, mengobrol) dengan `life()` — minimal 3–6 figuran di area publik,
  - **properti padat** khas lokasi (lihat §1 "Ruangan Padat Properti"), plus kendaraan, hewan, pot tanaman, papan, kabel, sampah kecil bila sesuai,
  - **gerak lingkungan**: asap, debu, daun, kain/bendera, lampu berkedip, burung, air — minimal satu elemen bergerak di setiap frame.
- **Detail jarak dekat & jauh**: objek dekat kamera bertekstur rapi untuk *close-up*; latar jauh tetap berisi siluet bangunan/bukit/kerumunan, bukan bidang datar.
- **QA dunia**: sebelum menyusun adegan, render lembar kontak **tur kamera keliling dunia** (min. 12 frame dari berbagai sudut) untuk membuktikan dunia lengkap tanpa celah.
- **Performa tetap**: figuran & properti jauh memakai culling/LOD sesuai checklist di `render-colab.md`, agar dunia ramai tetap cepat dirender di T4.
