# Gaya Visual Retro 3D & Pipeline Blender

## 1. Standar Gaya Utama: Retro 3D
Semua video baru menggunakan gaya **Retro 3D** (acuan: `src/style/` + `src/characters/sheets/StyleGuideRetro.tsx`):

- **Material Lingkungan Hybrid PBR + Retro (`src/style/retroMat.ts`)**:
  - Karakter tetap ilustrasi 2D bertinta tebal (`RetroCard` / `drawRetro`, `res={2}`), sementara **lingkungan & kendaraan 3D menggunakan `pbrMat()` (Hybrid PBR)** agar logam/kuningan memantulkan cahaya (`metalness 0.7–0.92`, `roughness 0.16–0.32`), rel/aspal basah berkilau, dan tekstur kerikil/kayu tampak nyata — dipadukan dengan `retroMat()` untuk properti bergaya cel.
  - Palet tersedia di `RETRO_LOOKS`: `senja`, `siang`, `malam`, plus pergantian **mood pencahayaan dinamis per babak** (*golden hour* hangat → siang cerah → musim gugur berkabut → mendung/hujan gelap agar percikan api & lampu meledak kontrasnya).
  - Garis tepi tinta cokelat gelap `#22160f` (`INK`) dengan pengali tebal `OK = 1.7` lewat komponen primitif `P`, `Box`, `Tex` (`src/engine/primitives.tsx`).
- **Lampu 3 Lapis, X-Ray 3D, Partikel & Transisi Uap (`src/engine/fx.tsx`)**:
  - Lampu kendaraan/kereta/sorot wajib memakai **`<HeadlightRig>` (3 lapis)**: (1) inti emisif over-bright pemicu Bloom, (2) kerucut cahaya volumetrik + halo aditif, (3) `pointLight` nyata menyinari rel/jalan.
  - Penjelasan mekanisme/isi objek memakai **`<XRayBox>` & `<XRayPipe>`** (wireframe cyan menyala langsung di dalam model 3D, bukan slide datar) + badge pil diegetik & HUD progres di atas layar.
  - Transisi antar babak/lokasi besar memakai **`<SteamWipe>`** (kepulan uap/awan 3D melintas lensa ~0,35 dtk), bukan hard cut kasar.
  - Tambahkan **`<SparkStream>`** & **`<RainStreaks>`** untuk interaksi fisik nyata (percikan logam, hujan, debu).
- **Langit Luar Ruangan (`src/style/RetroSky.tsx`)**:
  - Wajib pakai `<RetroSky at={cam.pos} pal="senja|siang|malam" sunU={...} />` (kubah equirectangular lukis lengkap dengan awan kumulus, matahari, burung, dan mesa berkabut). Jangan memakai langit polos.
- **Ruangan Padat Properti**:
  - Setiap latar wajib memiliki dinding bertekstur, lantai berpola, lis bawah/wainscoting, papan nama/kalender/jam, lampu, perabot, serta detail kotor/retak/noda agar tidak tampak kosong atau "plastik 3D".
- **Pencahayaan Berarah**:
  - Gunakan 1 sumber cahaya utama berarah jelas (*golden hour* hangat) + `hemisphereLight` bernuansa dingin-kontras agar bayangan panjang tajam (warna biru-indigo gelap) membumi di bawah tiap kaki karakter & properti.
  - Untuk interior berjendela, gunakan `spotLight` dengan `map={blindsGobo()}` untuk pola belang cahaya kerai.
  - Adegan malam/hujan benar-benar gelap dengan pencahayaan dramatis dari lampu praktis/lampu kendaraan/percikan api.
- **Pasca-Proses (`src/engine/postprocess.tsx`)**:
  - Pasang `<CinePost look={{ exposure, env: 0.7–1.1, ao: 1.4, aoRadius: 1.0, bloom: 0.55–0.85, dof }} />` (ACES Filmic, IBL `RoomEnvironment`, `N8AO halfRes=true`, Bloom, SMAA, Vignette).
  - Tambahkan `<LightShaft>` dan `<Dust>` untuk kedalaman atmosfer bila sesuai suasana.
- **Watermark Wajib (`src/engine/ui/Watermark.tsx`)**:
  - Pasang `<Watermark />` ("PZClip") di pojok kanan atas pada setiap komposisi video final (di atas grading, di bawah subtitle).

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
