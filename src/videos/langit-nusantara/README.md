# Perang Khatulistiwa — Langit Nusantara

Animasi uji vertikal berdasarkan storyboard pengguna. Durasi 90 detik, 1080 × 1920, 24 fps. Semua waktu memakai detik. Komposisi Remotion bernama `LangitNusantara`.

## Cara melihat dan merender

Jalankan dari root repo dengan dependensi proyek, FFmpeg dan FFprobe tersedia.

1. Jika master suara lokal belum ada, jalankan `python scripts/audio/langit.py`. Perlu Python dengan numpy, scipy, edge-tts dan koneksi untuk sintesis suara Indonesia Ardi. Klip disimpan di `out/langit/vo*.mp3` berdasarkan nomor. Saat mengubah naskah, pindahkan klip nomor yang berubah dari cache sebelum menjalankan kembali. Proses ini menghasilkan audio dan captions.json.
2. Jalankan `npm run studio` untuk membuka komposisi. Latar di public/langit sudah tersedia. Untuk membuatnya ulang gunakan `python scripts/render/langit_sky.py` dengan numpy dan Pillow.
3. Untuk render lokal yang dipakai pada versi ini, jalankan `npm install --prefix out/langit @napi-rs/canvas@1.2.1`, lalu `node scripts/render/langit.mjs --sheet` untuk pratinjau atau `node scripts/render/langit.mjs` untuk MP4. Hasil render bernama exports/langit-nusantara-v1.mp4. Renderer menimpa versi tersebut.
4. Jalankan `python scripts/render/check_langit.py` untuk memeriksa video 24 fps, mengekspor SRT dan membuat lembar kontak dari MP4.

## Struktur

- `film.mjs` menggambar tiap frame dari waktu absolut ke Canvas. Pesawat memakai proyeksi perspektif dan pengurutan bidang. Tokoh, bangunan, air, awan dan efek memakai lapisan grafis 2D. Ini animasi campuran, belum menggunakan model GLB atau simulasi volumetrik.
- `index.tsx` memuat kedua tekstur, font dan audio untuk Remotion. Skrip Node memakai renderer gambar yang sama. Rasterisasi font dapat sedikit berbeda antarplatform.
- `scripts/audio/langit.py` menyimpan dialog, musik sintetis, efek dari public/sfx dan waktu per bagian. Subtitle membagi tiap bagian menurut jumlah kata. Waktu kata individual merupakan perkiraan.
- Naskah dipadatkan untuk durasi, terutama pada pembuka dan klimaks. Sorotan utama tetap pada Arga, keputusan Raka, kemunculan Titan dan mata purba. Nara belum tampil di versi ini.

