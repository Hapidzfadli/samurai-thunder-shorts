# Perang Khatulistiwa — Langit Nusantara, versi 3D

Komposisi utama **Langit3D** berdurasi 90 detik pada 24 fps, 1080 × 1920. **LangitQA** berisi 26 sampel tanpa suara untuk memeriksa komposisi. Keduanya tersedia di Remotion Studio melalui `npm run studio` dari root repo.

## Adegan dan aset

- `index.tsx` memetakan waktu absolut ke kamera, tokoh, formasi, ekspresi, cahaya, efek dan subtitle. Kamera memakai Rig, karakter memakai RetroCard, faceAt dan bodyAt. Arga, Raka, Hale dan warga memakai kartu karakter sesuai gaya kanal.
- `world.tsx` membangun geometri lingkungan 3D, shader ombak dan energi Laut Banda, hujan serta petir. Kota, hanggar, ruang komando, sawah dan struktur purba menggabungkan geometri statis per material untuk mengurangi jumlah operasi gambar.
- `blender/langit-nusantara/build.py` membangun Garuda-X, Aegis, Titan dan Bahari. Model diekspor ke `public/langit`. Sumbu depan di Three.js adalah +Z, atas +Y. Panjang Garuda-X sekitar 13 meter. Bentang Titan 206 meter.
- Awan menggunakan beberapa lapisan sprite bertekstur di ruang 3D. Script `scripts/render/langit_cloud.py` membuat tekstur prosedural. Latar langit memakai tekstur dan pencahayaan lingkungan memakai `public/hdri/mendung.hdr`. Pasca-proses memakai CinePost dari uji-acuan.
- Audio Ardi, musik, SFX dan waktu subtitle memakai master versi pertama. Pembagian teks di dalam setiap kalimat merupakan perkiraan. Versi ini mengikuti pemadatan naskah versi pertama. Nara belum tampil.
- Versi pertama tetap tersedia dengan ID `LangitNusantara`. Hanya data caption dan audio yang dipakai bersama antara kedua versi.

## Render lokal

Jalankan dari root repo dengan dependensi npm proyek dan FFmpeg tersedia di PATH. Gunakan master suara lokal `public/audio/langit_master.mp3`. Jika master belum tersedia, bangun dengan `python scripts/audio/langit.py` sesuai catatan di `src/videos/langit-nusantara/README.md`.

```powershell
node scripts/render/langit3d.cjs --qa
node scripts/render/langit3d.cjs
python scripts/render/check_langit.py --v2
```

Renderer membundel entry Remotion khusus beserta sebagian aset publik untuk mempercepat proses lokal. Chromium memakai ANGLE di Windows. Nama GPU tercatat melalui WebGL. Untuk meninjau bagian pendek, tambahkan `--range=768-839` untuk rentang frame inklusif tanpa suara. Skrip menulis ke `out/langit3d`. Render penuh menggabungkan gambar Remotion dan audio AAC lewat FFmpeg, lalu menulis ulang `exports/langit-nusantara-v2.mp4`. Skrip pemeriksaan membutuhkan numpy, Pillow, ffprobe dan ffmpeg. Hasil pemeriksaan meliputi SRT, 90 sampel dengan jarak satu detik dan 20 gambar pilihan.

## Membangun ulang model

```powershell
blender -b --python-exit-code 1 -P blender/langit-nusantara/build.py
blender -b --python-exit-code 1 -P blender/langit-nusantara/build.py -- --editable
python scripts/render/langit_cloud.py
```

Perintah pertama memperbarui GLB, perintah kedua menyimpan salinan model dengan objek terpisah ke `exports/langit-blender`. Animasi dan kamera diatur di Remotion. File Blender memuat model statis. Perintah tekstur membutuhkan numpy, scipy dan Pillow.

