# Rancangan: "DIA MAKAN SATU PESAWAT" (Michel Lotito, "Monsieur Mangetout")

Hook gaya Kotak Komputer (`rules/README.md` → "Hook Gaya Kotak Komputer"). Teknik produksi: dunia toon + kit CC0 (`rules/dunia-toon-kit.md`). 1080×1920, 60 fps, target 54–58 dtk.

## A. Fakta & sumber
Sumber utama: Wikipedia *Michel Lotito* (dibaca dari teks mentah, merujuk NYT 30 Agu 2000 "Not Half Bad With Ketchup", CBS 2012, Leader-Post 7 Sep 1978, Snopes 7 Mar 2022).
| Fakta | Status |
|---|---|
| Lahir 16 Jun 1950 Villard-Bonnot, wafat 25 Jun 2007 (57 th, Grenoble), sebab alami | [OK] |
| Julukan "Monsieur Mangetout" (Tuan Makan-Semua) | [OK] |
| Mulai makan benda tak lazim ±usia 16, tampil publik sejak 1966 (sumber saling bertentangan soal mulai) | [OK sebagian] jangan sebut angka usia |
| Pica (gangguan makan benda non-gizi); dokter menyatakan lapisan lambung & usus lebih tebal | [OK] |
| Ia memotong benda kecil-kecil, ±1 kg bahan/hari, didahului minyak mineral + banyak air | [OK] |
| Daftar (klaim): 18 sepeda, 15 troli belanja, 7 televisi, 6 lampu gantung, 2 ranjang, 1 pasang ski, 1 komputer, 1 peti mati, 45 engsel pintu | [OK sebagai klaim] |
| Cessna 150, ±2 tahun (1978–1980) | **[KLAIM]** Snopes (2022): tidak bisa mengonfirmasi satu pesawat utuh (bahkan sebagian). **Wajib dinarasikan "mengaku/katanya"** |
| Rekor Guinness "diet teraneh"; plakat kuningan penghargaannya ia makan | [OK] |
| "±9 ton logam 1959–1997" | **[?] jangan dipakai** (tahun mulai bertentangan) |
Catatan keamanan: akhiri dengan "Jangan ditiru." (endcard ≤1 dtk bersama "Kisah nyata").

## B. Naskah draf (`dodi`, Dokter = `ara`; jeda rapat 0,06–0,14; jeda bedah 0,45 sebelum analogi dan 0,35 sebelum punchline)
1. s01_hook [tegang]: "Pria ini mengaku makan satu pesawat... sampai habis." (judul layar: DIA MAKAN SATU PESAWAT)
2. s02_dokter [narasi]: "Namanya Michel Lotito, julukannya Tuan Makan-Semua." / Dokter [tegas, ara]: "Perutmu kok tidak bolong?" / [santai]: "Kata dokter, dinding perutnya lebih tebal."
3. s03_eskalasi [tegang→tegas] (HUD: SEPEDA · TROLI · PESAWAT): "Awalnya delapan belas sepeda." / "Lalu lima belas troli belanja." / "Tujuh televisi, dua ranjang, satu komputer." / "Lalu satu pesawat kecil."
4. s04_analogi [santai, jeda 0,45]: "Bayangkan menghabiskan gunung nasi... sesendok demi sesendok." / "Dia potong logam sekecil kerikil, telan dengan minyak dan air, sekitar satu kilo sehari."
5. s05_klimaks [tegas→santai]: "Dua tahun kemudian, katanya, pesawatnya habis." / "Tapi pemeriksa fakta tak bisa memastikan." [jeda 0,35] / "Plakat rekornya? ... dimakan juga."
Total ±16 baris, estimasi 54–58 dtk setelah suara asli. Endcard: "Kisah nyata · Jangan ditiru".

## C. Pemeran (`drawRetro`, `res={2}`, `faceCam:true`)
| Tokoh | Build | Tampilan | Suara |
|---|---|---|---|
| **Michel** | pir | kumis tipis, baret, kaus bergaris, garpu raksasa (running gag: garpu ikut di tiap adegan), serbet di leher | `dodi` (narator) |
| **Dokter** | kurus | kacamata, jas putih, stetoskop, papan klip | `ara` |
| **Tukang potong** | kekar | helm las, sarung tangan, gerinda | n/a |
| **Penonton** | beragam | 3–4 figuran di bangku panggung | n/a |

## D. Latar & properti (toon tanpa garis, kit CC0 hanya untuk dekor luar)
1. **Panggung kecil** (hook + eskalasi): lampu sorot hangat, tirai, meja panjang, tumpukan benda yang menyusut (sepeda, troli, TV, ranjang, lampu gantung, komputer, ski).
2. **Ruang periksa dokter**: meja periksa, poster organ, jam dinding, sinar-X lambung tebal (cutaway Fresnel lokal).
3. **Analogi terang**: dapur cerah, gunung nasi besar, sendok (kontras terang 3 dtk).
4. **Hangar**: Cessna 150 toon (hidung, sayap, ekor, roda, baling-baling) terpotong bertahap + botol minyak mineral + gelas air.
5. Klimaks: hanya rangka kosong, lalu **plakat Guinness** dimakan.

## E. Hook frame 0 (uji 1 detik)
Michel besar di tengah (≥50% tinggi layar), mengunyah sepotong sayap pesawat kecil, garpu di tangan, sisa pesawat yang sudah terkikis di belakang; judul + sub-bass punch di detik 0. Kamera menukik ke wajah, lalu dolly mundur.

## F. Gerakan baru yang dibutuhkan (`retroMotion.ts` + `MotionSheetRetro`)
mengunyah berat (rahang), menelan (leher), minum air, menggosok perut puas, dokter mengetuk perut/menempel stetoskop, tukang gerinda (percikan), mengangkat garpu raksasa, mengangguk puas.

## A2. Verifikasi Snopes (7 Mar 2022, dibaca penuh) — koreksi fakta
- **Jangan pakai "18 sepeda"**: kutipan Guinness di Snopes menulis "8 bicycles", Wikipedia "18" → bertentangan. Pakai detail koran **Leader-Post 7 Sep 1978**: ia makan ±15 pon (±7 kg) sepeda yang dipotong "1–2 cm³" **dalam 12 hari**, plus ±10 botol minyak mineral dan ±25 galon air; Madison Courier 1980: ia membatasi ±3 sepeda per tahun.
- Konsisten di kedua sumber (aman): 15 troli belanja, 7 televisi, 6 lampu gantung, 2 ranjang, sepasang ski, 1 komputer, peti mati lengkap dengan pegangannya.
- Guinness: gelar "Strangest Diet"; juru bicara Guinness: makan logam & kaca "sejak 1959" (usia mulai: Wikipedia 16 th vs Snopes "usia 9" → **jangan sebut usia**). Dokter yang menyinar-X perutnya konon menyatakan sanggup ±2 pon (±0,9 kg)/hari (Snopes: dokumen X-ray tidak bisa diverifikasi) → narasi "sekitar satu kilo sehari" + "katanya".
- Cessna 150 1978–1980: sumber Ripley's; Ben Sherwood (penulis novel *The Man Who Ate the 747*) mewawancarai Lotito 1999: ia "mengaku" makan Cessna, tapi tak bisa memverifikasi. Snopes: **tidak bisa mengonfirmasi satu pesawat utuh, bahkan sebagian**.
- Plakat kuningan Guinness: Academy of Aviation menyebut ia memakannya juga (dikutip Snopes) → punchline aman dengan "katanya".
- Bahaya (jangan ditiru): keracunan logam berat, robek saluran cerna; Lotito melumasi sistem dengan minyak mineral, memotong logam jadi butiran, banyak air.
