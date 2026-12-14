# Gaya Narasi "Gimana Kalo…" + Voiceover Halus

> **Catatan (9 Des 2026):** standar durasi, tempo, jeda, intonasi, dan struktur kini ada di [`standar-cerita.md`](./standar-cerita.md); dokumen ini = rincian **format A (komedi eskalasi)** saja. Bila angka di sini berbeda dengan `standar-cerita.md`, yang berlaku `standar-cerita.md`.

Format alternatif selain hook "Pria ini …" (`rules/README.md`): **eksperimen pikiran berantai** yang terasa seperti ngobrol dengan penonton. Acuan: analisis video "kucing + roti mentega" (63 dtk, 24 kalimat) — dipakai sebagai pola penulisan & karakter suara, **bukan** meniru suara orang tertentu.

## 0. Acuan video berikutnya: "HowCome" (HANYA gaya)
Video "HowCome" (kucing + roti mentega, 63 dtk) ditetapkan sebagai **acuan gaya narasi & voiceover** untuk video berikutnya. Yang ditiru dan yang tidak:

| Ditiru (gaya) | Tidak ditiru |
|---|---|
| Struktur 5 babak "gimana kalo…" (bagian 1) | Suara narator itu (tanpa klon; suara kita = Dodi atau suara pribadi user berizin) |
| Orang kedua "kamu", bahasa lisan, kalimat 6–7 kata, ±150 kata/mnt, jeda ±0,3 dtk | Isi lelucon (kucing/roti/PLN) dan kalimatnya; tiap video wajib topik & lelucon orisinal |
| Pola solusi → masalah baru → solusi absurd; pembalikan otoritas; penutup pertanyaan ke penonton | Merek/papan "HowCome", gaya visual 3D-nya, subtitle satu kata; visual tetap gaya PZClip |
| Karakter suara terukur: nada sedang (±155 Hz), desis "s" lembut, bass tidak berat, dinamika rapat, derau bersih | Rekaman/unduhan videonya: **tidak** disimpan di repo (publik); hanya angka analisis di bagian 3 |

**Profil terukur narator acuan** (untuk menyetel suara kita sendiri, bukan meniru orangnya): 150 kata/mnt; 24 kalimat/63 dtk (rata-rata 2,3 dtk, 6,5 kata); jeda rata-rata 0,3 dtk; F0 median ≈155 Hz (rentang 113–229); desis 5–8 kHz ≈0,28%; energi >4 kHz ≈0,86%; bass <200 Hz ≈27%; RMS bicara ≈−14 dBFS, dinamika ≈6 dB; −14,1 LUFS.

**Syarat suara**: suara narator video lain tidak boleh diklon tanpa izin tertulis. Suara pribadi user boleh diklon hanya dari rekaman baru berisi kalimat persetujuan (`scripts/audio/tambah_suara.py`), disimpan lokal (tidak di-commit).

## 1. Struktur (5 babak tetap, nada berbeda)
1. **Hook (0–8 dtk)** — dua "hukum" yang bertabrakan, diucapkan paralel: *"Kalo kamu A, pasti X. Kalo kamu B, pasti Y."* Lalu *"Gimana kalo …?"* yang mempertemukan keduanya.
2. **Konflik/aturan main (8–20 dtk)** — hitungan lucu yang naik cepat (1 → 8 → 1.024), tiap kalimat ≤ 7 kata.
3. **Eskalasi (20–40 dtk)** — **solusi → masalah baru → solusi absurd baru** ("Masalahnya, … Jadi kamu ganti …"). Tiap 2–3 detik ada gagasan baru.
4. **Pembalikan (40–52 dtk)** — otoritas datang (PLN/auditor/klien) dan situasi terbalik: yang tadinya rugi malah untung.
5. **Payoff + callback (52–63 dtk)** — satu kalimat gelar absurd *"Selamat, kamu resmi jadi …"*, lalu **pertanyaan ke penonton** *"Habis ini, mau kita bongkar apa?"* (pintu episode berikutnya).

## 2. Bahasa & ritme
- **Orang kedua "kamu"**, Indonesia lisan: *kalo, gak, pengen, dateng, sambel, nyampe-nyampe, doang, banget*. Tanpa "Anda", tanpa bahasa baku.
- **Kalimat pendek**: rata-rata **6–7 kata**, 2–2,5 dtk; satu gagasan per kalimat. Kalimat terakhir sebelum payoff boleh sampai 12 kata.
- **Jeda antar kalimat 0,2–0,55 dtk** (median ±0,33), tanpa ruang kosong > 0,7 dtk; jeda dramatis ±0,5 dtk hanya sebelum pembalikan.
- **Kecepatan ±150 kata/menit** (Dodi bawaan 137 → pakai preset halus).
- **Angka dibaca lengkap** ("seribu dua puluh empat"), singkatan dieja agar Whisper ≥ 0,95.
- **Aturan lucu**: logika tetap konsisten di dunia absurd (setiap solusi punya efek samping nyata); satu *running gag* kecil (benda/zat yang "doyan" sesuatu) yang kembali dua kali.
- Tanpa teknik berbahaya/peretasan nyata; bila fiksi komedi, cantumkan "cerita rekaan" di endcard.

## 3. Voiceover
**Standar (13 Des 2026): ElevenLabs "Hary" `eleven_v4` + tag ekspresi, tanpa pemadatan** (`audio-voice.md` §0). Untuk format ini: hook `[playful]`, pertanyaan "gimana kalo" `[curious]`, tiap "masalahnya…" `[sighs]`/`[surprised]`, tiap "jadi kamu…" `[confident]`, punchline running gag `[deadpan]`/`[laughs]`, payoff `[excited]`, ajakan penutup `[curious]`. Contoh lengkap: `scripts/naskah/lompat_bareng.json`.

### 3b. Cadangan: voiceover "halus" VoxCPM2 (hanya bila ElevenLabs tidak bisa dipakai)
- Emosi baru **`halus`** di `scripts/audio/voice_vox.py` (gaya: *soft-spoken, calm, gentle, smooth, warm intimate storyteller*), suara `dodi`.
- Pasca-proses **`scripts/audio/vo_halus.py`**: nada +4 semiton (formant terjaga, ±150 Hz), tempo +9%, bass sedikit dikurangi, **de-esser kuat** (desis "s" lembut), kompresi lembut, ±−14 dBFS RMS bicara. Parameter disetel otomatis ke profil terukur: kecepatan 150 kata/mnt, F0 ±155 Hz, desis ≈0,3%, energi >4 kHz ≈0,6–0,9%, bass ≈27%.
- Alur: naskah JSON (kolom emosi `halus`) → `voice_vox.py` di Colab T4 (`VOX_FPS=30`, steps 20, skor Whisper ≥ 0,95) → `vo_halus.py` per klip → susun (jeda 0,3 dtk) → loudnorm −14 LUFS.
- **Jangan** memakai rekaman narator pihak lain sebagai acuan klon suara; ukur boleh (nada, tempo, desis), tiru karakter lewat setelan di atas.
