# Gaya Narasi "Gimana Kalo…" + Voiceover Halus

Format alternatif selain hook "Pria ini …" (`rules/README.md`): **eksperimen pikiran berantai** yang terasa seperti ngobrol dengan penonton. Acuan: analisis video "kucing + roti mentega" (63 dtk, 24 kalimat) — dipakai sebagai pola penulisan & karakter suara, **bukan** meniru suara orang tertentu.

## 1. Struktur (5 babak tetap, nada berbeda)
1. **Hook (0–8 dtk)** — dua "hukum" yang bertabrakan, diucapkan paralel: *"Kalo kamu A, pasti X. Kalo kamu B, pasti Y."* Lalu *"Gimana kalo …?"* yang mempertemukan keduanya.
2. **Konflik/aturan main (8–20 dtk)** — hitungan lucu yang naik cepat (1 → 8 → 1.024), tiap kalimat ≤ 7 kata.
3. **Eskalasi (20–40 dtk)** — **solusi → masalah baru → solusi absurd baru** ("Masalahnya, … Jadi kamu ganti …"). Tiap 2–3 detik ada gagasan baru.
4. **Pembalikan (40–52 dtk)** — otoritas datang (PLN/auditor/klien) dan situasi terbalik: yang tadinya rugi malah untung.
5. **Payoff + callback (52–63 dtk)** — satu kalimat gelar absurd *"Selamat, kamu resmi jadi …"*, lalu **pertanyaan ke penonton** *"Habis ini, mau kita bongkar apa?"* (pintu episode berikutnya).

## 2. Bahasa & ritme
- **Orang kedua "kamu"**, Indonesia lisan: *kalo, gak, pengen, dateng, sambel, nyampe-nyampe, doang, banget*. Tanpa "Anda", tanpa bahasa baku.
- **Kalimat pendek**: rata-rata **6–7 kata**, 2–2,5 dtk; satu gagasan per kalimat. Kalimat terakhir sebelum payoff boleh sampai 12 kata.
- **Jeda antar kalimat ±0,3 dtk**, hampir tanpa ruang kosong; jeda bedah 0,45 dtk hanya sebelum pembalikan.
- **Kecepatan ±150 kata/menit** (Dodi bawaan 137 → pakai preset halus).
- **Angka dibaca lengkap** ("seribu dua puluh empat"), singkatan dieja agar Whisper ≥ 0,95.
- **Aturan lucu**: logika tetap konsisten di dunia absurd (setiap solusi punya efek samping nyata); satu *running gag* kecil (benda/zat yang "doyan" sesuatu) yang kembali dua kali.
- Tanpa teknik berbahaya/peretasan nyata; bila fiksi komedi, cantumkan "cerita rekaan" di endcard.

## 3. Voiceover "halus"
- Emosi baru **`halus`** di `scripts/audio/voice_vox.py` (gaya: *soft-spoken, calm, gentle, smooth, warm intimate storyteller*), suara `dodi`.
- Pasca-proses **`scripts/audio/vo_halus.py`**: nada +4 semiton (formant terjaga, ±150 Hz), tempo +9%, bass sedikit dikurangi, **de-esser kuat** (desis "s" lembut), kompresi lembut, ±−14 dBFS RMS bicara. Parameter disetel otomatis ke profil terukur: kecepatan 150 kata/mnt, F0 ±155 Hz, desis ≈0,3%, energi >4 kHz ≈0,6–0,9%, bass ≈27%.
- Alur: naskah JSON (kolom emosi `halus`) → `voice_vox.py` di Colab T4 (`VOX_FPS=60`, steps 20, skor Whisper ≥ 0,95) → `vo_halus.py` per klip → susun (jeda 0,3 dtk) → loudnorm −14 LUFS.
- **Jangan** memakai rekaman narator pihak lain sebagai acuan klon suara; ukur boleh (nada, tempo, desis), tiru karakter lewat setelan di atas.
