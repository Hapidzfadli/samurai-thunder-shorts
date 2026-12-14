# Gaya Visual Utama: Acuan "Tank Doormat" (golden hour + GI + aset ber-bevel)

Angka ukur dan pengamatan lengkap: [`gaya-sinematik.md`](./gaya-sinematik.md) §3 dan §8. Gaya Hybrid PBR + X-Ray "Kereta Pasir" kini arsip teknik; komponennya boleh dipakai bila sesuai, tetapi bukan patokan.

## 0. Ringkasan Wajib
- **Satu matahari rendah kuat** (elevasi 15–30°, `#ffc98a`–`#ffe0a8`), bayangan panjang tegas berpenumbra lembut. Bayangan tidak pernah hitam: biru langit + pantulan warna tanah.
- **AO tebal** di sudut, bawah benda, titik kontak; **kabut atmosfer** warna langit memudarkan latar jauh dan memisahkan 3 lapis kedalaman.
- **Aset stylized ber-bevel**, tekstur bergaya lukis, vegetasi kartu alfa, batu bulat halus. Tanpa outline pada dunia.
- **Grading per babak** (netral → keemasan saturasi ±0,45–0,52 → ungu-magenta redup saat tegang → hangat di payoff), transisi 0,5–1 dtk.
- **Skala nyata** terhadap manusia 1,75 m, dicek di lembar kalibrasi (`KalibrasiKit`/`KalibrasiBlendkitModel`).

## 1. Resep Render di Three.js
- **Cahaya**: `DirectionalLight` hangat intensitas tinggi, `castShadow`, shadow map 4096 untuk area hero (2048 di luar), `shadow.radius` 3–5 / PCSS; `HemisphereLight` langit biru `#9cc4e8` ↔ tanah kuning-cokelat `#a88a5c` (bounce berwarna); HDRI golden hour sebagai IBL (`env` 0,5–0,8).
- **GI sejati untuk set statis**: bake lightmap + AO di Blender Cycles (CPU lokal atau GPU Colab) ke UV kedua → `lightMap`/`aoMap` di Three.js. Benda bergerak dan tokoh tetap cahaya real-time.
- **Pasca-proses `CinePost`**: N8AO kuat (`ao` 1,4–1,8, radius 1–1,5), `FogExp2` warna langit, Bloom ringan (0,2–0,35), **DoF** (`focus: cam.look`; close-up `range` 2,6–3,4, wide 12–14), vignette tipis, grain halus, **motion blur** berbasis kecepatan kamera, grade per shot.
- **Material**: dunia `MeshStandardMaterial`/`pbrMat` dengan roughness tinggi (kering 0,8–0,95), basah/air 0,1–0,25 memantulkan langit; logam cat tank metallic ≤ 0,45 (jangan hitam). Tekstur ≥ 1024 px, anisotropi 4–8.
- **Langit**: HDRI/`RetroSky` cerah berawan; cakrawala berisi siluet pohon/bangunan yang makin pucat.
- **Air**: reflector/planar reflection + normal map beriak; percikan sesuai `gaya-sinematik.md` §2.
- Watermark kecil di pojok kiri atas (`src/engine/ui/Watermark.tsx`).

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

## 2b. Pencahayaan (Blender & R3F) — gaya acuan
1. **Matahari** = satu-satunya key, rendah dan hangat; arah dipilih agar bayangan panjang menyamping/ke kamera dan wajah tokoh tetap terang.
2. **Langit** (hemisphere/IBL) memberi warna biru ke sisi bayangan; **tanah** memantulkan kuning-cokelat ke bawah benda. Jangan menaikkan ambient netral untuk "menerangkan" adegan.
3. **Rim** opsional dan halus, hanya untuk memisahkan tokoh dari latar gelap.
4. **Lampu praktis** (lampu jalan, jendela) hanya pada adegan senja/malam, benar-benar menyala (`pointLight` + `emissive`).
- **Mood** mengikuti grading per babak (§0); ubah warna matahari, fog, dan exposure bersama-sama.
- **QA cahaya**: tiap still harus menunjukkan arah matahari jelas, bayangan panjang terbaca, sisi bayangan berwarna, dan latar jauh berkabut.

## 2c. Perhalus Animasi (Blender & Kode)
- **Di Blender** (bila animasi dibuat di sana): scene `fps = 30` (sama dengan video); interpolasi keyframe **Bezier/Auto-Clamped** (bukan Linear/Constant); pakai *ease in/out*, *anticipation*, *overshoot* & *follow-through* pada aksi besar; sub-frame bake (`bake_anim` step 1 pada 60 fps); aktifkan *motion blur* hanya untuk objek/kamera cepat. Cek di *Graph Editor* tidak ada kurva patah.
- **Di kode** (dunia prosedural R3F, tanpa Blender): lihat `character-action.md` §3b (penghalusan pose) dan `camera.md` §3 (kamera per-shot). Parameter jembatan/benda bergerak antar-tahap memakai **smoothstep** (`e01`), bukan `lerp` linear.
- **Ketersediaan Blender**: `bpy` tersedia di kontainer (Cycles CPU jalan; Workbench/EEVEE tidak, karena tanpa EGL). Bila tidak tersedia, **jangan mengaku sudah diperhalus di Blender** — kerjakan aturan di atas di kode dan katakan terus terang.

## 3. Dunia 3D Lengkap & Ramai (Wajib)
> **Sejak 12 Des 2026:** isi dunia permukiman/jalan wajib mengikuti [`dunia-rame-modern.md`](./dunia-rame-modern.md) — 3 lapis, ≥ 8–10 benda di lapis tengah, latar hidup (warga, motor, ayam, jemuran), properti modern ber-bevel dari kit `src/kits/kampung-modern/` (rumah minimalis, motor matic, mobil Kenney, tiang + kabel, warung, galon, kursi plastik), cakrawala `LatarJauh`.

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
