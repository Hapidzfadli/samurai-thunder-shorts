# Aturan Kamera & Komposisi Vertikal (1080×1920)

## 1. Miring Kamera (Roll) Terkendali — mengikuti `rules/gaya-sinematik.md` (8 Des 2026)
- Bawaan tetap `roll = 0` untuk shot statis, close-up wajah, dialog, dan saat kamera diam.
- Saat kamera terbang/orbit/belok seperti drone, kamera **boleh miring ±8–15°** (puncak sesaat ±20° pada transisi cepat), naik-turun dengan *ease in/out*, lalu kembali ke 0°.
- `CameraRig` menerima `cam.roll` (derajat) dan menjepitnya ke ±20°. Jangan memiringkan kamera tanpa alasan gerak (bukan "Dutch angle" diam).

## 2. Satu Dunia 3D & Transisi Kamera Mulus (Tanpa Cut Patah)
- Hubungkan lokasi-lokasi yang berdekatan secara fisik dalam **satu kanvas 3D**.
- **Kamera Menelusuri Dunia**: manfaatkan dunia yang lengkap (lihat `visual-style.md` §3) — kamera aktif menjelajah: terbang melintasi halaman, menyusuri koridor, naik tangga, menembus jendela, dan mengikuti tokoh berlari. Hindari kamera yang hanya berputar di satu ruangan sepanjang video.
- Perpindahan antarruangan dilakukan dengan menggerakkan kamera melintasi koridor, pintu, atau jendela — hindari *hard cut* kecuali untuk insert 2D khusus (mis. X-ray atau foto).
- **Dissolve Dinding Depan (Nol Pop!)**: saat kamera masuk/keluar ruangan yang berdinding depan (mis. pintu/jeruji sel), **jangan** mematikan `visible = false` secara mendadak! Kloning material dinding depan dan animasikan `opacity` `1 → 0` (dan `depthWrite`) secara halus selama `0,27–0,5 dtk` (16–30 frame @60) tepat saat lensa melintas (`smoothRamp`).

## 3. Kamera Freestyle Sinematik & Hidup (Video Baru 30 fps)
Gunakan sistem di `src/camera/freestyle.ts` agar kamera tidak pernah terasa kaku/statis seperti tripod. Pustaka kamera berbasis 30 fps, jadi di video baru (`30 fps`) angka frame & frekuensi dipakai apa adanya. Hanya video 60 fps lama yang perlu `t30(frame)` dari `src/engine/fps.ts` (atau durasi frame `×2` & frekuensi `÷2`):

- **Double-Smoothed Keyframes (`evaluateCamKeys`)**: interpolasi `pos`, `look`, dan `fov` terpisah dengan *smoothstep* lalu dihaluskan ulang memakai kernel segitiga (radius ~0,23 dtk = ~7 frame basis 30 fps via `t30(frame)`, radius `7` frame langsung di video 30 fps, atau `14` frame di video 60 fps lama) sehingga pergantian sudut super mulus tanpa hentakan.
- **Penghalusan Per-Shot (`evaluateCamShots`)**: untuk video dengan potongan (cut) keras, beri daftar `cuts` (awal adegan + cut di dalam adegan). Tiap shot dihaluskan sendiri (kernel dijepit di batas shot, radius `8–9` frame @30, `16–18` frame @60) sehingga **tidak ada gerakan "whip" palsu** dan tidak ada lompatan akibat radius yang berganti-ganti di sekitar cut. Jangan memakai radius `1` ↔ `12` bergantian.
- **Kalibrasi fps**: frekuensi `addTremor` ditulis untuk 30 fps (mis. `1,3`) dan dipakai apa adanya di video baru; di video 60 fps lama bagi dua (`≈ 0,55–0,85`) agar tidak menjadi getar ±12 Hz yang patah. Amplitudo `≤ 0,05`.
- **Steadicam Breathing (`addSteadicamBreathing`)**: osilasi organik sangat halus (`±2–3 cm`) pada posisi & titik pandang agar frame selalu terasa hidup (pakai `t30(frame)` atau `freqX = 0.042, freqY = 0.058`).
- **Tremor Teredam (`addTremor`)**: getaran mikro khusus untuk momen ketegangan atau kaget (*roll tetap 0!* — pakai `t30(frame)` atau `freqX = 1.15, freqY = 1.45`).
- **Variasi POV & Motif Gerak**:
  - Kombinasikan *wide corridor*, sudut samping 3/4, *low-angle* setinggi lantai, *over-the-shoulder* (OTS), *high-angle crane*, dan *macro close-up → orbit pullback*.
  - Contoh pola efektif: untuk aksi masuk celah sempit, **tahan close-up di celah dulu** agar penonton melihat sempitnya lubang, lalu **orbit mundur ke samping koridor** untuk menampakkan keseluruhan badan yang merayap.
  - Beri **hold / slow push-in** di setiap aksi kunci agar penonton sempat membaca aksi dan ekspresi.

## 4. Batasan Frame Vertikal `9:16`
- Layar vertikal `1080×1920` sangat sempit secara horizontal: pada jarak 4 m (FOV ~52°), hanya sekitar `±1,1 m` kiri-kanan yang terlihat.
- Ukuran tokoh utama aksi minimal **45–50% tinggi layar** pada momen fokus.
- Susun kelompok karakter secara bertingkat (depan–belakang) atau rapatkan dalam lebar `≤ ±1,3 m` agar tidak ada tokoh yang terpotong di tepi layar.
- Pastikan tidak ada tiang, jeruji, kursi, atau kusen yang tepat menutupi wajah/aksi utama (selalu cek lewat lembar kontak still!).

## 5. Posisi Tokoh terhadap Kamera (Standar Inti 8 Des 2026)
- **Ukuran di layar**: tokoh utama ≥ 40% tinggi layar pada shot medium/close, ≥ 45% di 3 dtk pertama. Shot lebar boleh lebih kecil, tetapi tokoh tetap terbaca (≥ 15%) dan berada di area terang.
- **Jarak kamera per jenis shot** (dalam skala dunia, tokoh 2,2 unit): close-up 1,2–2 m, medium 2,5–4 m, wide 6–12 m. Pilih fov 28–40° untuk close/medium agar wajah tidak terdistorsi.
- **Komposisi**: mata di sekitar garis sepertiga atas; ruang kepala cukup; tokoh tidak terpotong di sendi (leher, lutut).
- **Zona aman 9:16**: jangan letakkan wajah di zona subtitle (y 1380–1500 px) atau di bawah HUD (y < 260 px); periksa di lembar kontak dengan overlay aktif.
- **Tidak terhalang**: benda latar depan (foreground framing) boleh mengisi tepi frame tetapi tidak menutupi wajah atau aksi utama; uji tiap shot di still pada frame kata kunci narasi.
- **Arah kartu 2D**: tokoh menghadap kamera atau 3/4; kamera tidak boleh melihat kartu dari samping (> 60°) atau dari belakang.
