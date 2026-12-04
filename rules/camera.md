# Aturan Kamera & Komposisi Vertikal (1080×1920)

## 1. Aturan Keras: `roll = 0` Selalu
- **Kamera tidak boleh miring.** `roll` SELALU `0` (horizon rata). Tidak ada *dutch angle* atau miring asal-asalan.
- `CameraRig` (`src/camera/CameraRig.tsx`) secara otomatis menegakkan `roll = 0` dan mengalihkan vektor `up` ke `(0, 0, -1)` khusus saat kamera menghadap tegak lurus ke bawah (*top-down*).

## 2. Satu Dunia 3D & Transisi Kamera Mulus (Tanpa Cut Patah)
- Hubungkan lokasi-lokasi yang berdekatan secara fisik dalam **satu kanvas 3D**.
- Perpindahan antarruangan dilakukan dengan menggerakkan kamera melintasi koridor, pintu, atau jendela — hindari *hard cut* kecuali untuk insert 2D khusus (mis. X-ray atau foto).
- **Dissolve Dinding Depan (Nol Pop!)**: saat kamera masuk/keluar ruangan yang berdinding depan (mis. pintu/jeruji sel), **jangan** mematikan `visible = false` secara mendadak! Kloning material dinding depan dan animasikan `opacity` `1 → 0` (dan `depthWrite`) secara halus selama **16–30 frame (pada 60 fps, ~0,25–0,5 dtk)** tepat saat lensa melintas (`smoothRamp`).

## 3. Kamera Freestyle Sinematik & Hidup (Kalibrasi 60 fps)
Gunakan sistem di `src/camera/freestyle.ts` agar kamera tidak pernah terasa kaku/statis seperti tripod. Pada standar **`60 fps`**, selalu skalakan parameter berbasis frame (`×2` durasi frame, `÷2` frekuensi per frame — atau pakai waktu `t = f / 60`):

- **Double-Smoothed Keyframes (`evaluateCamKeys`)**: interpolasi `pos`, `look`, dan `fov` terpisah dengan *smoothstep* lalu dihaluskan ulang memakai kernel segitiga (radius **`14` frame pada 60 fps**, setara ~0,23 dtk) sehingga pergantian sudut super mulus tanpa hentakan.
- **Steadicam Breathing (`addSteadicamBreathing`)**: osilasi organik sangat halus (`±2–3 cm`) pada posisi & titik pandang agar frame selalu terasa hidup (pada 60 fps pakai `freqX = 0.042, freqY = 0.058`, atau oper `f * 0.5`).
- **Tremor Teredam (`addTremor`)**: getaran mikro khusus untuk momen ketegangan atau kaget (*roll tetap 0!* — pada 60 fps pakai `freqX = 1.15, freqY = 1.45` agar ritme getar tetap sinematik).
- **Variasi POV & Motif Gerak**:
  - Kombinasikan *wide corridor*, sudut samping 3/4, *low-angle* setinggi lantai, *over-the-shoulder* (OTS), *high-angle crane*, dan *macro close-up → orbit pullback*.
  - Contoh pola efektif: untuk aksi masuk celah sempit, **tahan close-up di celah dulu** agar penonton melihat sempitnya lubang, lalu **orbit mundur ke samping koridor** untuk menampakkan keseluruhan badan yang merayap.
  - Beri **hold / slow push-in** di setiap aksi kunci agar penonton sempat membaca aksi dan ekspresi.

## 4. Batasan Frame Vertikal `9:16`
- Layar vertikal `1080×1920` sangat sempit secara horizontal: pada jarak 4 m (FOV ~52°), hanya sekitar `±1,1 m` kiri-kanan yang terlihat.
- Ukuran tokoh utama aksi minimal **45–50% tinggi layar** pada momen fokus.
- Susun kelompok karakter secara bertingkat (depan–belakang) atau rapatkan dalam lebar `≤ ±1,3 m` agar tidak ada tokoh yang terpotong di tepi layar.
- Pastikan tidak ada tiang, jeruji, kursi, atau kusen yang tepat menutupi wajah/aksi utama (selalu cek lewat lembar kontak still!).
