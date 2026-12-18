# Aturan Kamera & Komposisi Vertikal (1080×1920) — acuan "Tank Doormat"

Angka ukur lengkap: [`gaya-sinematik.md`](./gaya-sinematik.md) §1. Ringkas: kamera terbang terus di satu dunia, shot 3–10 dtk, gerak berganti tiap klausa (1–2 dtk), dorong masuk ±30%/dtk, tarik mundur ±45%/dtk, banking ±8–15°, guncangan hanya saat benturan, motion blur wajib.

## 1. Miring Kamera (Roll) Terkendali — mengikuti `rules/gaya-sinematik.md` (8 Des 2026)
- Bawaan tetap `roll = 0` untuk shot statis, close-up wajah, dialog, dan saat kamera diam.
- Saat kamera terbang/orbit/belok seperti drone, kamera **boleh miring ±8–15°** (puncak sesaat ±20° pada transisi cepat), naik-turun dengan *ease in/out*, lalu kembali ke 0°.
- `CameraRig` menerima `cam.roll` (derajat) dan menjepitnya ke ±20°. Jangan memiringkan kamera tanpa alasan gerak (bukan "Dutch angle" diam).

## 2. Satu Dunia 3D & Transisi Kamera Mulus (Tanpa Cut Patah)
- Hubungkan lokasi-lokasi yang berdekatan secara fisik dalam **satu kanvas 3D**.
- **Kamera Menelusuri Dunia**: manfaatkan dunia yang lengkap (lihat `visual-style.md` §3) — kamera aktif menjelajah: terbang melintasi halaman, menyusuri koridor, naik tangga, menembus jendela, dan mengikuti tokoh berlari. Hindari kamera yang hanya berputar di satu ruangan sepanjang video.
- Perpindahan lokasi = **fly-through**: kamera menukik ke tanah, menembus semak/dinding, atau naik ke langit dengan motion blur, lalu muncul di lokasi berikutnya. *Hard cut* hanya untuk lompatan waktu/tempat besar, disamarkan whip pan + whoosh.
- **Beberapa dunia 3D bila cerita butuh (berlaku 17 Des 2026)**: lihat §2b.
- **Dissolve Dinding Depan (Nol Pop!)**: saat kamera masuk/keluar ruangan yang berdinding depan (mis. pintu/jeruji sel), **jangan** mematikan `visible = false` secara mendadak! Kloning material dinding depan dan animasikan `opacity` `1 → 0` (dan `depthWrite`) secara halus selama `0,27–0,5 dtk` (16–30 frame @60) tepat saat lensa melintas (`smoothRamp`).

## 2b. Beberapa Dunia 3D dalam Satu Video (bila dibutuhkan)
Default tetap **satu dunia bersambung** (§2). Dunia kedua/ketiga **boleh** bila lokasi tidak masuk akal digabung di satu peta, yaitu salah satu dari:
- **jarak/tempat jauh**: kota ↔ kampung, Indonesia ↔ luar negeri, darat ↔ laut/udara;
- **skala berbeda**: di dalam tubuh, mikroskopis, luar angkasa, peta/maket;
- **dunia bayangan**: flashback, mimpi, imajinasi "gimana kalo", masa depan/masa lalu;
- **ruang tertutup besar** yang interiornya tidak terhubung ke eksterior dunia utama (pabrik, mal, kapal).

Aturan:
1. **Maks 3 dunia per Short** (60–100 dtk), tiap kunjungan ke satu dunia **≥ 8–10 dtk** (bukan bolak-balik cepat). Di dalam tiap dunia tetap berlaku §1–§2: fly-through, shot 3–10 dtk, potongan ±1 per 6–9 dtk.
2. **Transisi antar dunia = momen yang dirancang**, bukan cut polos. Pilih salah satu, sinkron kata narasi + whoosh/SFX:
   - **match cut**: benda/bentuk sama di kedua dunia (gelas → kolam, roda → matahari, lubang → terowongan);
   - **zoom tembus**: dorong masuk ke layar HP/jendela/mata/lubang, keluar di dunia baru;
   - **whip pan** + motion blur dengan arah yang sama keluar–masuk;
   - **naik ke langit** di dunia A, turun dari langit di dunia B;
   - **flashback/mimpi**: dissolve 0,3–0,5 dtk + grading beda (sepia/desaturasi/ungu), lalu kembali dengan transisi yang sama.
3. **Gaya tetap satu**: tokoh `drawRetro` yang sama, bevel + tekstur lukis, aturan cahaya `visual-style.md`; boleh beda jam/mood/grading per dunia, tidak boleh beda gaya visual. Penonton harus tahu "di mana" dalam ≤ 1 dtk: establishing shot lebar atau teks diegetik (papan nama, "JAKARTA", "20 TAHUN LALU").
4. **Teknis**: semua dunia berada di **satu `<ThreeCanvas>` dan satu linimasa kamera** (`kamera.ts`), ditempatkan **berjauhan di koordinat** (offset ≥ 300 m, mis. dunia B di x = 500) dan dirender hanya saat aktif (`f` di rentang dunia itu) agar ringan. Perpindahan dunia = **potongan**: dua kunci kamera berjarak 1 frame, sehingga `cek_kamera.sh` mengenalinya. Cahaya, langit/HDRI, kabut, dan `CinePost` dipilih per dunia. Halangan (`halangan(f)`) memuat dunia yang aktif saja.
5. Catat di naskah kolom `dunia` per baris (mis. `utama`, `flashback`) supaya kamera, cahaya, dan audio (ambience/musik boleh berganti) mengikuti.

## 2c. Kamera Ikut-Subjek (STANDAR v2, 18 Des 2026 — `gaya-sinematik.md` §12)
- **Bawaan video baru**: kamera mengikuti subjek yang bergerak, bukan menunggu di titik tetap. Helper `src/camera/ikutSubjek.ts` (fungsi murni `f → Cam`):
  `ikut(subj, f, {offset, bidik, fov, lag})` menempel subjek dengan lag pegas; `kejar(subj, f, {belakang, samping, tinggi})` chase relatif arah gerak + banking otomatis dari belokan;
  `derekIkut(subj, f, f0, f1, dari, ke)` crane naik sambil membidik; `tembus(f, f0, f1, titik[], bidik)` terbang menembus jendela/pintu (Catmull-Rom);
  `serah(f, f0, f1, kamA, kamB)` alih subjek A → B tanpa potongan (match action, ikuti benda yang dilempar); `jarakIsi(tinggi, porsi, fov)` jarak agar tokoh mengisi porsi layar.
- **Lensa**: fov 60–75° untuk aksi/medium, 50–60° untuk close-up, kamera 1–3 m dari tokoh; tokoh ≥ 35–40% tinggi layar. Ini **menggantikan** lensa tele 24–40° di §5 untuk video baru.
- **Potongan**: ≤ 5 per video (QA `potongan` dari `scdet`); sisanya transisi lewat gerak (`serah`, `tembus`, whip-pan ke benda berikut).
- `subj` boleh posisi tokoh, benda yang dilempar, kendaraan, atau titik tengah dua tokoh yang berinteraksi; `kamera.ts` tetap berisi KUNCI untuk shot statis, `cek_kamera.sh` tetap wajib.

## 3. Kamera Freestyle Sinematik & Hidup (Video Baru 30 fps)
Gunakan sistem di `src/camera/freestyle.ts` agar kamera tidak pernah terasa kaku/statis seperti tripod. Pustaka kamera berbasis 30 fps, jadi di video baru (`30 fps`) angka frame & frekuensi dipakai apa adanya. Hanya video 60 fps lama yang perlu `t30(frame)` dari `src/engine/fps.ts` (atau durasi frame `×2` & frekuensi `÷2`):

- **Double-Smoothed Keyframes (`evaluateCamKeys`)**: interpolasi `pos`, `look`, dan `fov` terpisah dengan *smoothstep* lalu dihaluskan ulang memakai kernel segitiga (radius ~0,23 dtk = ~7 frame basis 30 fps via `t30(frame)`, radius `7` frame langsung di video 30 fps, atau `14` frame di video 60 fps lama) sehingga pergantian sudut super mulus tanpa hentakan.
- **Penghalusan Per-Shot (`evaluateCamShots`)**: untuk video dengan potongan (cut) keras, beri daftar `cuts` (awal adegan + cut di dalam adegan). Tiap shot dihaluskan sendiri (kernel dijepit di batas shot, radius `8–9` frame @30, `16–18` frame @60) sehingga **tidak ada gerakan "whip" palsu** dan tidak ada lompatan akibat radius yang berganti-ganti di sekitar cut. Jangan memakai radius `1` ↔ `12` bergantian.
- **Kalibrasi fps**: frekuensi `addTremor` ditulis untuk 30 fps (mis. `1,3`) dan dipakai apa adanya di video baru; di video 60 fps lama bagi dua (`≈ 0,55–0,85`) agar tidak menjadi getar ±12 Hz yang patah. Amplitudo `≤ 0,05`.
- **Tanpa goyangan acak terus-menerus** (acuan: tenang ±0,1% tinggi frame). Rasa hidup datang dari gerak kamera yang disengaja, bukan getar. `addSteadicamBreathing` hanya boleh sangat kecil (≤ 1 cm) pada shot yang hampir diam.
- **Guncangan hanya saat benturan (`addTremor`)**: ±3–5% tinggi frame selama 0,2–0,4 dtk lalu meluruh, tepat di frame hantaman/ledakan/pendaratan, bersamaan dengan SFX-nya.
- **Banking**: `cam.roll` ±8–15° saat terbang/orbit/belok (puncak ±20°), *ease in/out*, kembali 0° saat diam dan close-up (§1).
- **Motion blur**: wajib pada gerak kamera cepat dan benda melesat.
- **Variasi POV & Motif Gerak**:
  - Kombinasikan *wide corridor*, sudut samping 3/4, *low-angle* setinggi lantai, *over-the-shoulder* (OTS), *high-angle crane*, dan *macro close-up → orbit pullback*.
  - Contoh pola efektif: untuk aksi masuk celah sempit, **tahan close-up di celah dulu** agar penonton melihat sempitnya lubang, lalu **orbit mundur ke samping koridor** untuk menampakkan keseluruhan badan yang merayap.
  - Beri **hold / slow push-in** di setiap aksi kunci agar penonton sempat membaca aksi dan ekspresi.

## 4. Batasan Frame Vertikal `9:16`
- Layar vertikal `1080×1920` sangat sempit secara horizontal: pada jarak 4 m (FOV ~52°), hanya sekitar `±1,1 m` kiri-kanan yang terlihat.
- Subjek cerita harus terbaca. Bila subjeknya manusia: tokoh utama ≥ 40% tinggi layar di close-up ekspresi dan 3 dtk pertama. Bila subjeknya benda besar (kendaraan, bangunan): benda mengisi frame, tokoh boleh 10–20% asal wajahnya terbaca.
- Susun kelompok karakter secara bertingkat (depan–belakang) atau rapatkan dalam lebar `≤ ±1,3 m` agar tidak ada tokoh yang terpotong di tepi layar.
- Pastikan tidak ada tiang, jeruji, kursi, atau kusen yang tepat menutupi wajah/aksi utama (selalu cek lewat lembar kontak still!).

## 5. Posisi Tokoh terhadap Kamera (Standar Inti 8 Des 2026)
- **Ukuran di layar**: tokoh utama ≥ 40% tinggi layar pada close-up ekspresi dan 3 dtk pertama (bila subjeknya manusia). Shot lebar/aerial yang memamerkan skala boleh tokoh 10–20%, maksimal 3 dtk, wajah terbaca dan di area terang.
- **Jarak kamera per jenis shot** (dalam skala dunia, tokoh 2,2 unit): close-up 1,2–2 m, medium 2,5–4 m, wide 6–12 m, aerial 20–60 m. Lensa sedang–tele (fov 24–40°, setara 35–85 mm) untuk close/medium — **video baru: lihat §2c (fov 60–75°, 1–3 m, tokoh ≥ 35–40%)**.
- **Komposisi**: mata di sekitar garis sepertiga atas; ruang kepala cukup; tokoh tidak terpotong di sendi (leher, lutut).
- **Zona aman 9:16**: jangan letakkan wajah di zona subtitle (y 1300–1400 px) atau di bawah HUD (y < 260 px); periksa di lembar kontak dengan overlay aktif.
- **Tidak terhalang**: benda latar depan (foreground framing) boleh mengisi tepi frame tetapi tidak menutupi wajah atau aksi utama; uji tiap shot di still pada frame kata kunci narasi.
- **Arah tokoh**: tokoh = kartu ilustrasi 2D dari kode, jadi kamera melihat tokoh dari depan atau 3/4 (tidak dari samping > 60°, belakang, atau top-down); arah jalan ditunjukkan lewat lirikan mata, condong badan & pembalikan kartu.

## 6. QA Jalur Kamera Otomatis & Waktu Relatif (STANDAR 13 Des 2026)
Bug yang memicu aturan ini (Lompat Bareng): kamera masuk ke dalam rumah, menembus dinding badan pesawat (layar abu/krem penuh), dan lewat di dalam sayap — semuanya baru ketahuan setelah render penuh 10 menit.

- **Kunci kamera di modul murni** `src/videos/<slug>/kamera.ts` (tanpa import React/three/remotion). Wajib mengekspor `KUNCI` (`[frame, pos xyz, look xyz, fov, roll]`), `camAt(f)`, `TOTAL`, dan `halangan(f)`: daftar benda besar di dekat jalur kamera (`src/camera/jalur.ts`: kotak padat, `halanganRumah()`, `silinderX`, dan `ruang: true` untuk interior yang boleh dimasuki seperti kabin/kamar). Benda bergerak ditulis bergantung `f`. Acuan: `src/videos/lompat-bareng/kamera.ts`.
- **`bash scripts/qa/cek_kamera.sh <slug>`** (lokal, ±5 dtk) wajib lolos sebelum render: kunci urut, kamera tidak di dalam benda padat, tidak menembus dinding `ruang` tanpa potongan, tidak di bawah tanah; peringatan bila < 0,35 m dari permukaan atau gerak > 2,5 m/frame di luar potongan.
- **Tokoh = penghalang** (`halanganTokoh`, `rules/character-action.md` §6e): kamera tidak boleh menembus tokoh atau < 1,2 m dari tokoh yang tampak di bingkai, kecuali `closeUp: true` (batas 0,3 m). Jangan menaruh kamera di sela barisan kerumunan; taruh di depan barisan.
- **Pindah dalam ↔ luar ruang tertutup** (kabin, rumah, gerbong) = **potongan cepat**: dua kunci berjarak 1 frame + whoosh (pengecualian sah dari §2 "tanpa cut"), atau terbang lewat bukaan nyata (pintu/jendela yang benar-benar terbuka di model).
- **Waktu relatif kalimat** (`src/engine/linimasa.ts`): `const { ls, wf, di } = buatLinimasa(TIMING)`; `di(i, 0.5)` = tengah kalimat i, `di(i, 1, -6)` = 6 frame sebelum kalimat berikutnya. Offset frame tetap hanya untuk transisi pendek (≤ 20 frame, `ls(i) + 16`). Offset besar seperti `ls(3) + 50` dilarang: saat narasi dibuat ulang dan kalimat memendek, kunci melompati kalimat berikutnya (bug Lompat Bareng v2).
