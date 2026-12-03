# Gaya Visual Retro 3D & Pipeline Blender

## 1. Standar Gaya Utama: Retro 3D
Semua video baru menggunakan gaya **Retro 3D** (acuan: `src/style/` + `src/characters/sheets/StyleGuideRetro.tsx`):

- **Material Bangunan & Properti (`src/style/retroMat.ts`)**:
  - Gunakan `retroMat({ color, map, y0, y1 })` untuk gradasi vertikal per benda, bayangan cel lembut berwarna (bukan hitam pekat), kilap tepi hangat (*fresnel*), dan butiran kertas halus.
  - Palet tersedia di `RETRO_LOOKS`: `senja`, `siang`, `malam`.
  - Garis tepi tinta cokelat gelap `#22160f` (`INK`) dengan pengali tebal `OK = 1.7` lewat komponen primitif `P`, `Box`, `Tex` (`src/engine/primitives.tsx`).
- **Langit Luar Ruangan (`src/style/RetroSky.tsx`)**:
  - Wajib pakai `<RetroSky at={cam.pos} pal="senja|siang|malam" sunU={...} />` (kubah equirectangular lukis lengkap dengan awan kumulus, matahari, burung, dan mesa berkabut). Jangan memakai langit polos.
- **Ruangan Padat Properti**:
  - Setiap latar wajib memiliki dinding bertekstur, lantai berpola, lis bawah/wainscoting, papan nama/kalender/jam, lampu, perabot, serta detail kotor/retak/noda agar tidak tampak kosong atau "plastik 3D".
- **Pencahayaan Berarah**:
  - Gunakan 1 sumber cahaya utama berarah jelas + `hemisphereLight` bernuansa kontras + `pointLight` praktis (lampu gantung/meja/monitor).
  - Untuk interior berjendela, gunakan `spotLight` dengan `map={blindsGobo()}` untuk pola belang cahaya kerai.
  - Adegan malam benar-benar gelap dengan pencahayaan dramatis dari lampu praktis/bulan/sirine.
- **Pasca-Proses (`src/engine/postprocess.tsx`)**:
  - Pasang `<CinePost look={{ exposure, env, ao, aoRadius, bloom, dof }} />` (ACES Filmic, IBL `RoomEnvironment`, `N8AO halfRes=true`, Bloom, SMAA, Vignette).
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
