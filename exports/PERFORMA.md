# Performa Video di YouTube (umpan balik untuk standar)

Tujuan: standar produksi tidak lagi hanya berpatokan pada satu video acuan (tank "doormat"), tetapi pada **data penonton channel sendiri**. Pengguna mengisi angka dari YouTube Studio; Claude membaca tabel ini sebelum mengusulkan ide, hook, judul, format, dan durasi video baru.

**Aturan pakai**
1. Perbarui tiap ±2 minggu (atau tiap ada 3 video baru) dengan screenshot YouTube Studio → *Analytics → Content / Top content* dan, per video, *Analytics → Engagement*.
2. Standar (`rules/standar-cerita.md`, `rules/narasi-gimana-kalo.md`) baru diubah bila pola muncul di **≥ 5 video dengan data retensi**. Sebelum itu, temuan dicatat sebagai **hipotesis** di bawah dan diuji di video berikutnya.
3. Bandingkan video pada **umur tayang yang sama** (mis. 7 hari pertama). Angka 28 hari dari video berumur 2 hari dan 3 minggu tidak setara.

## 1. Data mentah

### 1a. Top content 28 hari — 15 Nov–12 Des 2026 (screenshot 13 Des 2026)
| # | Judul YouTube | Video (slug) | Format / jenis hook | Durasi | Narasi | Views 28H |
|---|---|---|---|---|---|---|
| 1 | Pria ini mengirim dirinya sendiri #animasi | `kotak-komputer` (v6) | kisah nyata, hook "Pria ini + aksi absurd" | 52,0 dtk | VoxCPM2 `dodi` | **30,1K** |
| 2 | Aturan Aneh Kampung: Tiap Sumur Wajib Ada Lele #short #animasi | `lele-sumur` | misteri → sains, hook "aturan aneh" | 99,7 dtk | ElevenLabs Hary `eleven_v4` + tag | **26,8K** |
| 3 | Kenapa Penggali Sumur Selalu Turunkan Lilin Dulu? #shorts | (tidak ada di repo ini) | misteri → sains, hook pertanyaan "kenapa" | ? | ? | **25,0K** |
| 4 | Gimana Kalo Kentut Disimpan? #animasi | `kentut-balon` (versi unggahan: ?) | komedi eskalasi "gimana kalo" | 65,2 dtk | ElevenLabs Hary `eleven_v4` + tag | **15,0K** |
| 5 | Hacker Ini Gagal 47 Kali Nebeng Wifi Tetangga 😭 #shorts | `hacker-gagal` | komedi tokoh, hook "Hacker ini + gagal 47 kali" | 54,1 dtk | VoxCPM2 | 5,3K |
| 6 | kenapa susah bab _ sembelit | (lama, di luar repo) | penjelasan kesehatan, ilustrasi | ? | ? | 3,0K |
| 7 | Dimas Gagal Lagi Kali ini dia mencoba meretas papan nama | `dimas-genteng` | komedi seri tokoh "Dimas" | 50,0 dtk | VoxCPM2 | 2,8K |
| 8 | penyakit liver | (lama, di luar repo) | penjelasan kesehatan, ilustrasi | ? | ? | 1,7K |
| 9 | Kaus Kakinya Bergerak Sendiri… 🕷️ | (tidak ada di repo ini) | misteri | ? | ? | 1,5K |
| 10 | Dimas mencoba bobol papan nama gagal lagi gagal lagi | `dimas-genteng` (kemungkinan cuplikan 18 dtk) | komedi seri tokoh "Dimas" | 18–50 dtk | VoxCPM2 | 1,5K |

Video yang belum muncul di 10 besar (belum diunggah, atau < 1,5K): `biopori`, `pawang-hujan`, `lompat-bareng`, dan video lain di `VIDEOS.md`.

### 1b. Data yang masih kosong (isi dari YouTube Studio per video)
Untuk Shorts, angka terpenting adalah **"Ditonton vs. digeser"** (*Viewed vs. swiped away*, tab *Engagement/Reach* per video) dan **rata-rata persentase ditonton**.

| Video | Tgl unggah | Views 7 hari pertama | Ditonton (vs. digeser) % | Rata-rata % ditonton | Rata-rata durasi tonton | Subscriber + | Views seumur hidup |
|---|---|---|---|---|---|---|---|
| kotak-komputer | | | | | | | |
| lele-sumur | | | | | | | |
| lilin sumur (luar repo) | | | | | | | |
| kentut-balon | | | | | | | |
| hacker-gagal | | | | | | | |
| dimas-genteng | | | | | | | |
| biopori | | | | | | | |
| pawang-hujan | | | | | | | |
| lompat-bareng v2 | | | | | | | |
| nyamuk-hilang | | | | | | | |

## 2. Temuan sementara (data 13 Des 2026: hanya views 28 hari, tanpa tanggal unggah)
Belum cukup untuk mengubah standar; dipakai sebagai hipotesis.

1. **Rasa penasaran pada hal aneh yang konkret menang.** Empat teratas (96,9K = 86% dari total views 10 besar) semua membuka dengan **tindakan/aturan ganjil yang bisa dibayangkan**: mengirim diri sebagai paket, sumur wajib ada lele, menurunkan lilin ke sumur, menyimpan kentut. Judulnya menyebut benda/aksi spesifik, bukan topik umum.
2. **Topik umum dan seri tokoh lemah.** "penyakit liver", "kenapa susah bab" (judul berupa topik) dan seri "Dimas gagal…" (judul berupa nama tokoh + "gagal lagi") berada di bawah 3K. Nama tokoh fiksi belum punya daya tarik; penonton belum kenal Dimas.
3. **Durasi panjang tidak menghalangi.** `lele-sumur` (99,7 dtk, terpanjang) di peringkat 2. Mendukung format misteri 95–100 dtk.
4. **Tema "sumur / aturan kampung yang ternyata sains" muncul 2× di 3 besar** (lele 26,8K, lilin 25,0K). Calon seri.
5. **Hook "Pria ini + aksi absurd nyata" masih kuat** (`kotak-komputer` peringkat 1), padahal `standar-cerita.md` §7 tidak lagi mewajibkannya. Catatan: video ini lebih lama tayang dalam jendela 28 hari, jadi perlu dibandingkan per 7 hari pertama.

## 3. Hipotesis untuk diuji di video berikutnya
| Hipotesis | Cara uji | Status |
|---|---|---|
| H1. Judul = benda/aksi ganjil spesifik + "kenapa"/"aturan aneh" mengalahkan judul topik umum | Semua video baru memakai pola ini; bandingkan "ditonton vs digeser" | aktif |
| H2. Seri "aturan kampung yang ternyata sains" (sumur, sawah, rumah) konsisten ≥ 20K | Buat 2–3 video seri ini berturut-turut | usulan |
| H3. Hook kisah nyata "Pria ini…" setara dengan hook aturan aneh | Satu video kisah nyata baru dengan standar visual & narasi sekarang | usulan |
| H4. Narasi ElevenLabs Hary + tag menaikkan rata-rata % ditonton dibanding VoxCPM2 | Bandingkan kolom retensi lele/kentut/biopori vs hacker/dimas | butuh data 1b |
| H5. Komedi "gimana kalo" (kentut 15K) di bawah misteri→sains (lele 26,8K) | Bandingkan lompat-bareng v2 dengan video misteri berikutnya pada umur 7 hari | butuh data |
