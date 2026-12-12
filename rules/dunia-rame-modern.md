# Dunia Ramai & Modern — Standar Isi Dunia (berlaku 12 Des 2026)

> **Masalah yang diperbaiki.** Pada video sebelumnya (Kentut Balon, Lele Sumur, Biopori), halaman terasa kosong. Propertinya buatan sendiri dan berbentuk balok polos (mobil lab, APAR, papan), latarnya diam, dan cakrawala hanya rumput. Akibatnya, dunia tampak "kampung lama", bukan Indonesia masa kini.
>
> **Standar ini wajib untuk semua video baru dengan latar permukiman, jalan, atau kota.** Aturan cahaya, kamera, dan tokoh tetap mengikuti `gaya-sinematik.md` dan `visual-style.md`. Dokumen ini hanya mengatur **isi dunia**: kepadatan, kemodernan, dan latar yang hidup.
>
> **Kode:** kit [`src/kits/kampung-modern/`](../src/kits/kampung-modern/). Lembar QA: komposisi `QaKampungModern` (6 sudut kamera) → [`exports/qa/kampung-modern-qa.jpg`](../exports/qa/kampung-modern-qa.jpg). Contoh penerapan: [`src/videos/kentut-balon/`](../src/videos/kentut-balon/).

## 1. Prinsip "ramai"

1. **Tiga lapis di setiap frame.**
   - **Depan (0–3 m dari kamera):** pot, ember, sandal, kursi, atau pagar. Boleh kabur karena DoF.
   - **Tengah (lokasi aksi):** minimal **8–10 benda** di sekitar tokoh, dalam radius ±4 m.
   - **Belakang:** deretan rumah, pohon, tiang, dan kabel sampai cakrawala.
   - Tidak boleh ada **rumput kosong yang mengisi lebih dari 25% frame**.
2. **Latar hidup (minimal satu gerakan latar di setiap shot), di luar tokoh utama:**
   - warga lalu-lalang (`Pejalan`);
   - motor lewat kira-kira setiap 5–6 dtk (`MotorLewat`);
   - ayam (`AyamKeliling`);
   - jemuran berkibar (`Jemuran`);
   - spanduk bergoyang (`Spanduk`);
   - kipas AC berputar (`ACOutdoor`);
   - daun bergoyang (`SemakBergoyang`).
3. **Cakrawala selalu terisi.** Pasang `LatarJauh` (rumah suburban Kenney ×7 + pohon) di belakang dan di depan set, sekitar 15–25 m dari lokasi aksi. Kabut atmosfer memudarkannya.
4. **Kepadatan tidak boleh menutupi cerita.**
   - Area aksi tokoh diberi zona kosong (`kosong: Kotak[]` di `KampungModern`).
   - Tidak ada benda di antara kamera dan wajah tokoh.
   - Benda latar tidak boleh lebih cerah atau lebih jenuh dari subjek. Warna mencolok seperti merah atau kuning dipakai maksimal di 2–3 titik per frame.

## 2. Prinsip "modern" (Indonesia masa kini, bukan kampung 1990-an)

| Kategori | Wajib terlihat modern | Hindari |
|---|---|---|
| Rumah | `RumahMinimalis`: atap dak datar + list gelap, jendela strip berkusen hitam, aksen kayu vertikal, roster, nomor rumah, AC outdoor, parabola, teras keramik | Hanya rumah genteng lama di semua sisi (boleh 1–2 sebagai variasi) |
| Kendaraan | `MotorMatic` (skuter matic, terparkir dan lewat) dan `MobilKenney` (sedan, SUV, van, taksi, dll.), dengan stiker teks bila perlu | Mobil atau van balok polos buatan sendiri |
| Jalan | `JalanModern`: aspal + marka putus-putus, trotoar paving, got beton bertutup grill | Tanah kosong tanpa batas |
| Utilitas | `TiangBeton` + `Kabel` melengkung (catenary, 3 jalur), sambungan kabel ke rumah, `LampuJalan` LED | Tiang tanpa kabel |
| Usaha | `Warung` (rolling door, kanopi bergaris, rak minuman warna-warni, etalase kaca, sachet bergantung), kursi dan meja plastik | — |
| Perabot | `KursiPlastik` (bisa ditumpuk), `Galon`, `Ember`, `Sandal`, `TongSampah` beroda, `PotTanaman` (lidah mertua, bunga, palem) | — |
| Tanda | `Spanduk` kain bertulisan (lomba 17-an, kerja bakti, promo pulsa), papan nama warung | Teks merek asli atau logo perusahaan nyata |

**Bentuk modern = sudut membulat + material jujur.**
- Setiap kotak memakai `Bev` (drei `RoundedBox`, radius 1–14 cm).
- Cat semi-kilap (roughness 0,22–0,45).
- Logam dengan metalness 0,4–0,8.
- Kaca biru gelap memantul (roughness 0,05).
- **Dilarang memakai `boxGeometry` polos** untuk benda yang dekat kamera (< 6 m).

## 3. Sumber aset (urutan prioritas)

1. **Kit kampung modern** (`src/kits/kampung-modern/`): prosedural ber-bevel, ringan, tanpa unduhan.
2. **Kenney CC0** (`public/models/kit/kenney/`): sudah ada di repo. Skala nyata:

   | Kit | Faktor skala | Catatan |
   |---|---|---|
   | `car-kit` | ×1,4–1,6 | alas y=0, depan = +z, lebar mentah 1,5 |
   | `city-kit-suburban` | ×7 | rumah dan pohon latar |
   | `city-kit-commercial` | ×7 | ruko latar |
   | `furniture-kit` | ×1 | sudah berskala meter |

   Proporsi Kenney itu "mainan" (mobil lebar). Pakai di lapis tengah dan belakang. Untuk close-up, pakai kit prosedural.
3. **BlenderKit** (`rules/asset-blendkit.md`) untuk benda pahlawan yang di-close-up: rumah, mobil, atau motor. API key disimpan di luar repo.
4. Benda unik cerita (balon, APAR, alat lab) boleh dibuat sendiri, **tetapi tetap ber-bevel** dan berskala nyata.

## 4. Resep penerapan per video

```tsx
import { KampungModern, LatarJauh, Pejalan, MotorLewat, AyamKeliling, RumahMinimalis, MobilKenney } from "../../kits/kampung-modern";
// set lengkap (jalan + rumah + warung + tiang/kabel + mobil + spanduk + LatarJauh)
<KampungModern f={f} jalanZ={6} kosong={[[-4, 4, -3, 5]]} spanduk={[{ teks: "LOMBA 17-AN", sub: "RT 03 / RW 05", at: [3.4, 0, 2.6] }]} />
// atau pilih per bagian bila dunia sudah punya rumah pahlawan sendiri:
<LatarJauh z={-21} /> <LatarJauh z={30} hadap={Math.PI} seed={7} />
<Pejalan f={f} j={{ who: FIGURAN, dari: [5.6, 0, -0.6], ke: [10.5, 0, -0.6], mulai: 0, durasi: 210 }} />
<MotorLewat f={f} z={10.9} x0={-16} x1={16} mulai={20} durasi={110} jeda={170} pengendara={WARGA[0]} sisi={-1} />
```

- **`Pejalan`** berjalan bolak-balik. Arah wajah dipilih otomatis: `walk` samping, `walkcome`, atau `walkaway`.
- **`MotorLewat`**: `sisi` = sisi kamera (+1 bila kamera di +z dari jalur motor). Kartu pengendara diletakkan di sisi ini agar tidak tertutup bodi.
- **Latar hidup tidak boleh lewat di antara kamera dan tokoh utama** saat tokoh sedang bicara. Cek per shot.
- Semua komponen murni bergantung pada `f` (tanpa state), jadi aman untuk render paralel.

## 5. Checklist QA "ramai & modern" (sebelum render final)

- [ ] Setiap still lembar kontak berisi ≥ 8 benda di lapis tengah dan cakrawala terisi, tanpa rumput kosong lebih dari 25% frame.
- [ ] Setiap shot memiliki ≥ 1 gerakan latar, selain tokoh utama.
- [ ] Minimal 5 penanda modern tampak dalam satu video: rumah minimalis, motor matic, mobil, AC, galon, tiang + kabel, warung, atau kursi plastik.
- [ ] Tidak ada balok polos tanpa bevel di jarak kurang dari 6 m dari kamera.
- [ ] Tidak ada benda latar yang menutupi wajah tokoh atau zona subtitle (y 1300–1400 px).
- [ ] Skala benar terhadap manusia 1,75 m: pintu 2,1 m, motor 1,85 m, mobil ±4 m, galon 0,5 m.
- [ ] Teks di dunia (spanduk, stiker, warung) terbaca dan tidak memakai merek nyata.
- [ ] Lembar QA kit `QaKampungModern` tetap lolos bila kit diubah: render 6 frame lalu periksa.
