# Video Panjang Landscape YouTube (berlaku 13 Des 2026, tahap uji)

Standar ini dipakai untuk video YouTube biasa (bukan Shorts) berformat **landscape**. Aturan visual Gaya Utama
"Tank Doormat" tetap berlaku: dunia 3D, golden hour, aset ber-bevel, dunia ramai-modern + `<Pemandangan>`, tokoh
"Hacker Gagal", aksi sinkron narasi, dan efek fisik. Dokumen ini hanya mengatur **bagian yang berbeda** dari Shorts.
Uji pertama: `sungai-bambu-panjang` (naskah `scripts/naskah/sungai_bambu_panjang.json`, ±4,5 menit).

## 1. Format
| Hal | Shorts | **Landscape panjang** |
|---|---|---|
| Resolusi | 1080×1920 | **1920×1080**, 30 fps |
| Durasi | 60–100 dtk | **3–5 menit (uji)**, lalu 8–12 menit setelah formatnya terbukti |
| Kata | 150–235 | ±135–140 kata/menit (4 menit ≈ 550–620 kata) |
| Thumbnail | tidak perlu | **wajib** 1280×720 (§7) |
| Berkas | MP4 < 100 MB | MP4 H.264 CRF 20–23, `+faststart`; bila > 95 MB simpan di Google Drive / rilis GitHub, bukan di repo `pzclip-video` (batas 100 MB per berkas) |

## 2. Struktur cerita per bab
- **Cold open (0–30 dtk)**: potongan puncak cerita (flash-forward) dalam 2–3 kalimat, lalu **janji isi**
  ("Ini cerita tentang …, dan kenapa …"). Frame 0 tetap aksi sudah terjadi.
- **Bab 30–60 dtk**, masing-masing satu tujuan: pengenalan dunia/aturan → tokoh peremeh → ritual pertama
  (alarm palsu/tanggung) → pelanggaran → bahaya → penjelasan sains → twist + callback.
- **Loop terbuka di akhir tiap bab**: kalimat terakhir bab menimbulkan pertanyaan yang baru dijawab di bab
  berikutnya ("Buat Dika, itu bukti: Mbah Darmi lebay.").
- **Penjelasan sains boleh lebih dalam** (±60–75 dtk): angka nyata bersumber, tanda-tanda yang bisa dikenali
  penonton, dan apa yang harus dilakukan. Tetap kalimat lisan ≤ 13 kata.
- **Kejutan kecil tiap ±20–30 dtk** (gag, angka, pembalikan) supaya grafik retensi tidak turun landai.
- **Penutup**: twist pendek, lalu **satu** ajakan komentar yang berkaitan dengan cerita. Tanpa "jangan lupa subscribe".
- Tempo, intonasi, dan bahasa mengikuti `standar-cerita.md` §2–§6, dengan **jeda antarbab 0,8–1,5 dtk** (musik naik
  sebentar + kamera establishing).

## 3. Kamera & komposisi 16:9
- **Shot 4–15 dtk** (lebih panjang dari Shorts); tiap bab dibuka dengan **establishing shot lebar** (lembah, sungai,
  gunung), lalu masuk ke tokoh.
- **Aturan sepertiga**: tokoh di garis 1/3 kiri/kanan, arah pandang ke ruang kosong; dua tokoh berdialog = kiri &
  kanan frame. Tokoh utuh dan tingginya ±35–60% tinggi layar pada shot sedang.
- **FOV 32–45°** (lebih sempit dari Shorts supaya latar terasa dalam). Banking ±5–8°, 0° saat tokoh bicara.
- Layar lebar memperlihatkan lebih banyak sisi dunia: **cakrawala dan sisi kiri-kanan wajib terisi**
  (`<Pemandangan>`, `LatarJauh`, hutan), tanpa tepi dunia atau tanah kosong di ujung frame.
- Zona aman: jangan taruh hal penting di 8% tepi bawah (bilah progres YouTube) dan pojok kanan bawah
  (kartu/layar akhir) pada 20 dtk terakhir.

## 4. Subtitle & teks
- Subtitle **di bawah**, garis dasar ±86% tinggi layar, maks 1 baris 4–7 kata, 52–60 px, kata kunci kuning.
  Pop 1–3 kata ala Shorts tidak dipakai (terlalu ramai untuk durasi panjang).
- Unggah juga berkas `.srt` dari pewaktuan Whisper supaya YouTube punya caption sendiri.
- Kartu judul bab kecil (2 dtk, pojok kiri atas, memudar) + **chapters** di deskripsi YouTube (timestamp per bab, bab
  pertama `0:00`).
- Gag teks diegetik tetap minimal satu (mis. judul siaran langsung di layar ponsel).

## 5. Audio
- Narator utama sesuai `audio-voice.md`. Video panjang butuh ±4.000 karakter per 4,5 menit: pakai **VoxCPM2 (`dodi`)
  di Colab**, atau ElevenLabs hanya bila kreditnya cukup (cek `account_get_usage` dulu).
- Musik terus tetapi **berganti suasana per bab** (tenang → tegang → hening saat sains → hangat di penutup);
  SFX ±0,5–1/dtk, lebih padat saat bahaya. `-14 LUFS`.

## 6. Render
- Render **per bab** (setiap bagian ≤ 3.000 frame) lewat `scripts/render/colab_render.sh` (L4/T4, konkurensi ≤ 5 untuk
  dunia berat), lalu gabung dengan `ffmpeg -f concat -c copy` (kodek dan parameter tiap bagian harus sama).
- QA per bagian sama seperti Shorts: lembar kontak (1 frame/2 dtk), kurva kecerahan per frame, cek sambungan
  antarbab (tidak ada frame hitam/ganda).

## 7. Thumbnail
- Still 1280×720 dari dunia 3D: satu momen paling tegang (Dika memeluk bambu, air cokelat datang), wajah tokoh
  ekspresif besar, 2–4 kata teks tebal, kontras tinggi. Render via `npx remotion still` komposisi khusus thumbnail.

## 8. Checklist QA tambahan
- [ ] Cold open ≤ 30 dtk dan berisi janji isi.
- [ ] Tiap bab diakhiri loop terbuka; kejutan tiap ≤ 30 dtk.
- [ ] Tidak ada shot statis > 15 dtk; tiap bab punya establishing shot.
- [ ] Sisi kiri/kanan frame terisi dunia, tanpa tepi dunia.
- [ ] Subtitle bawah tidak menutupi tokoh; `.srt` dan chapters siap.
- [ ] Thumbnail 1280×720 jadi.
