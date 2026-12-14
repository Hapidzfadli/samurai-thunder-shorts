# Papan Cerita — `nyamuk-hilang` (Format A: Komedi Eskalasi + Debat)

- **Judul Calon:** `Gimana Kalo Semua Nyamuk Hilang Dalam 1 Detik? #animasi` *(alternatif: `Kalo Semua Nyamuk Musnah, Kenapa Ilmuwan Malah Khawatir? #shorts`)*
- **Format:** Komedi eskalasi berantai (`Format A`, `1080×1920`, **30 fps**, target **60–65 dtk**)
- **Naskah:** `scripts/naskah/nyamuk_hilang.json` (**137 kata**, 21 kalimat, rata-rata 6,5 kata/kalimat, perkiraan **63,6 dtk** dengan ElevenLabs Hary `eleven_v4` + tag ekspresi, status `eleven_prompt.py`: **OK**)
- **Sumber Fakta Terverifikasi:**
  - WHO: nyamuk menularkan penyakit (malaria, DBD, dll.) yang menyebabkan **> 700.000 kematian/tahun**.
  - NICD / The Conversation (Dr. Shüné Oliver) & ScienceABC: dari **> 3.500 spesies** nyamuk, hanya sekitar **40 spesies betina** utama yang menyebarkan penyakit mematikan ke manusia; nyamuk jantan tidak mengisap darah melainkan nektar dan ikut menyerbuki sebagian tumbuhan liar (termasuk anggrek tertentu); jentik & nyamuk dewasa menjadi pakan ikan, katak, burung, dan kelelawar; kekosongan relung ekologi berisiko diisi serangga penggigit lain.
- **Peta Satu Dunia 3D Bersambung (`KampungModern` + `<Pemandangan>`):**
  - **Zona A (`x = -8..0, z = 0..4`):** Teras rumah minimalis modern (`RumahMinimalis`, dipan santai/kasur bantal, raket nyamuk, `TongSampah` beroda di tepi pagar, `PotTanaman`, `ACOutdoor`, `Jemuran`).
  - **Zona B (`x = 2..10, z = 0..5`):** Warung obat nyamuk (`Warung` + spanduk diegetik `"OBAT NYAMUK DISKON 99% — TUTUP TOTAL"`, kardus obat nyamuk, `KursiPlastik`, `Galon`, `MotorMatic`).
  - **Zona C (`x = 12..22, z = -2..5`):** Kolam ikan kampung & taman bunga anggrek liar di pinggir rumah (`Water` keruh + riak, papan diegetik `"KANTIN IKAN: STOK JENTIK HABIS"`, pemancing duduk di bangku, rumpun bunga liar & pohon tropis).
  - **Zona D (`x = 6..14, z = 6..11`):** Jalan modern (`JalanModern`, `TiangBeton` + `Kabel`, `MobilKenney`, `Pejalan`, `MotorLewat`, papan pengumuman `"LOWONGAN PENGHISAP DARAH: TERISI!"`) + latar jauh `LatarJauh` dan `<Pemandangan>` (bukit berhutan & gunung berkabut biru terlihat di atas atap).

---

## 1. Tabel Narasi ↔ Adegan

| # | Detik | Narasi (kata persis) | Yang tampil di layar | Kamera (fly-through, `kamera.ts`) | Tokoh & gerakan (`ACTIONS`) | Efek / properti / teks diegetik | SFX |
|---:|---|---|---|---|---|---|---|
| 1 | 0,0–2,8 | "Satu nyamuk aja bikin tidur rusak." | Frame 0 *in medias res*: nyamuk mendengung dekat wajah **Kamu** di teras rumah modern, tangan langsung menepuk keras — *plak!* | Rendah dorong masuk cepat ke wajah + tangan menepuk, banking 0° di close-up | Kamu: `tepuk` (kontak di "nyamuk") | Nyamuk 3D mini + `ImpactBurst` kecil + guncangan ringan | dengung nyamuk, tepukan keras (`plak`), sub-drop tipis |
| 2 | 2,8–5,6 | "Kalo semua musnah, harusnya hidup damai." | Kamu mengibaskan tangan puas; gerombolan nyamuk di halaman langsung lenyap jadi kepulan debu emas kecil | Orbit 3/4 melebar memperlihatkan teras & halaman ramai | Kamu: `throw` (kibasan puas di "musnah") | `DustBurst` kilau kecil saat nyamuk lenyap | whoosh kamera, pop/poof halus |
| 3 | 5,6–8,5 | "Gimana kalo semua nyamuk hilang sedetik?" | Kamera *crane* naik menyapu kampung modern + bukit & gunung di cakrawala; awan nyamuk di atas atap menghilang serentak | Crane naik banking +10° lalu *fly-through* turun ke teras | Kamu: `idle` mendongak tersenyum | Gelombang cahaya tipis menyapu halaman (`Shockwave`) | whoosh naik, denting tanya |
| 4 | 8,5–11,4 | "Malam pertama, kamu tidur paling nyenyak." | Suasana berubah malam hangat (lampu teras & jalan menyala); Kamu meregangkan tangan senang di teras sambil pamer bantal | Medium dorong pelan, mood malam biru-hangat | Kamu: `cheer` (di "nyenyak") | Lampu teras praktis menyala, `Zzz` diegetik di bantal | jangkrik malam lembut, musik ceria naik |
| 5 | 11,4–14,4 | "Raket nyamuk langsung masuk tempat sampah." | Pagi golden hour cerah; Kamu melempar **raket nyamuk listrik** langsung masuk ke `TongSampah` beroda di tepi pagar (*running gag #1*) | Ikuti lintasan lemparan raket ke tong sampah, banking +8° | Kamu: `throw` (di "masuk") | Raket nyamuk 3D jatuh + tutup tong sampah memantul | lemparan whoosh, klontang tong sampah |
| 6 | 14,4–17,3 | "Warung obat nyamuk langsung tutup total." | Kamera *fly-through* geser kanan ke `Warung`; **Pedagang** mengangkat bahu pasrah di depan rolling door setengah turun & tumpukan kardus obat nyamuk | Fly-through geser ke Warung, lalu tahan medium | Pedagang: `reaksi:shrug` (di "tutup") | **Gag teks diegetik #1:** spanduk `"OBAT NYAMUK DISKON 99% — TUTUP TOTAL"` | suara rolling door turun, trombon komedi pelan |
| 7 | 17,3–19,8 | "DBD dan malaria ikut tamat." | Papan pos kesehatan di sebelah warung menampilkan grafik kasus merah anjlok jatuh ke nol; warga latar bersorak | Dorong masuk ke papan grafik 3D + warga lewat | Warga figuran: `walk` & `nodHappy` | Papan grafik 3D diegetik (`DBD / MALARIA → 0`) | bunyi lonceng skor / notif positif |
| 8 | 19,8–23,0 | "Tujuh ratus ribu nyawa selamat per tahun." | Shot lebar jalan kampung modern penuh warga tersenyum, motor lewat, pegunungan berkabut biru di kejauhan | Crane tarik mundur luas, banking −9° | Kamu + Warga: `cheer` / jalan ramai | Angka diegetik `"700.000 / TAHUN"` di baliho kampung | gemuruh sorak ringan + whoosh |
| 9 | 23,0–25,8 | "Tapi dua minggu kemudian, kolam sepi." | Transisi *fly-through* cepat ke Zona C (kolam ikan); grading mulai bergeser lebih redup/mendung; air kolam tenang tanpa riak ikan | Fly-through cepat melintasi pagar menuju kolam, banking +12° → 0° | Pemancing duduk bengong menatap air | **Gag teks diegetik #2:** papan `"KANTIN IKAN: STOK JENTIK HABIS"` | whoosh transisi, suara angin sepi |
| 10 | 25,8–29,0 | "Jentik nyamuk itu pakan ikan dan katak." | Close-up tepi kolam: ikan-ikan kecil & katak menengok ke atas dengan ekspresi lapar (balon ikon piring kosong), Pemancing angkat bahu | Rendah setinggi permukaan air kolam, DoF dangkal | Pemancing: `reaksi:shrug` (di "pakan") | Ikan & katak prosedural + riak air pelan | suara perut keroncongan / gelembung air |
| 11 | 29,0–31,8 | "Burung dan kelelawar ikut kelaparan." | Kamera mendongak ke kabel listrik `TiangBeton` & dahan pohon tropis: burung-burung bertengger lesu sambil menatap langit kosong | Tilt naik cepat ke kabel & siluet pohon tropis | Burung & kelelawar 3D di kabel/dahan | Siluet burung/kelelawar + kabut tipis | kepak sayap + cicit lesu |
| 12 | 31,8–35,2 | "Ternyata nyamuk jantan minum nektar, bukan darah." | Kamera menukik ke rumpun bunga liar & anggrek di tepi taman; visual 3D mikro nyamuk jantan kecil menghisap nektar bunga (tanda silang di ikon darah) | Makro rendah dekat bunga bergoyang, DoF tajam ke bunga | (Fokus properti alam & papan ilustrasi diegetik) | Bunga liar + partikel serbuk sari berkilau | dengung lembut + chime sains |
| 13 | 35,2–38,3 | "Jadi bunga liar kehilangan tukang kawinnya." | Rumpun bunga liar di tepi taman sebagian mulai layu menunduk, kelopak berguguran tertiup angin | Orbit pelan menyapu petak bunga layu | (Latar hidup: jemuran & daun bergoyang) | Partikel kelopak gugur | angin semilir + nada turun |
| 14 | 38,3–41,3 | "Kamu mikir: ah, masih untung besar." | Kamera kembali ke Kamu di pinggir jalan depan warung; Kamu acungkan jempol santai & tersenyum pede | Fly-through balik ke Kamu (medium close-up, roll 0°) | Kamu: `reaksi:jempol` (di "untung") | Kamu pakai kaos `"TIM TIDUR"` | pop jempol + nada santai |
| 15 | 41,3–44,4 | "Eh, ilmuwan dateng bawa kabar ngeselin." | **Ilmuwan** (jas lab + kacamata + papan klip) berjalan masuk dari samping sambil menunjuk tegas ke papan data; grading bergeser tegang ungu-jingga | Geser samping (*truck*) memperlihatkan Ilmuwan masuk bingkai | Ilmuwan: `walk` → `point` (di "kabar") | Papan klip 3D di tangan Ilmuwan | langkah tegas + stinger kaget |
| 16 | 44,4–49,2 | "Dari tiga ribu lima ratus jenis, yang berbahaya cuma empat puluh." | Ilmuwan menunjuk papan perbandingan 3D di dinding warung: 3.500 titik kecil vs hanya 40 titik merah menyala | Dorong masuk ke Ilmuwan + papan data 3D | Ilmuwan: `reaksi:tunjuk` (di "empat") | Papan data 3D: `"3.500 JENIS — HANYA 40 BERBAHAYA"` | klik presentasi + bass tegang |
| 17 | 49,2–53,0 | "Kalo kursi alam kosong, serangga penggigit lain ngisi." | Kamera menggeser ke papan pengumuman kayu; bayangan gelap serangga besar melintas di atas halaman, kertas pengumuman tertiup angin | Pan + dorong masuk ke papan + bayangan melintas, banking −8° | Kamu & warga menoleh ke atas cemas | **Gag teks diegetik #3:** `"LOWONGAN PENGHISAP DARAH: TERISI!"` + bayangan melintas | dengung rendah berat (bass buzz) |
| 18 | 53,0–56,2 | "Bisa lebih gede, gigitannya lebih perih." | Seekor serangga penggigit besar (lalat/agas raksasa bergaya kartun) menukik mendekat; Kamu melonjak kaget sambil memegangi pipi merah | Rendah dramatis, guncangan kamera (`addTremor`) di "perih" | Kamu: `startle` (di "perih") | Serangga kartun besar + `ImpactBurst` + guncang | dengung kencang + bunyi sengatan *zzt-plak!* |
| 19 | 56,2–59,3 | "Ujungnya kamu korek sampah, cari raket lagi." | *Callback running gag:* Kamu lari balik ke `TongSampah` beroda di Zona A, membungkuk mengorek sampah, dan menarik keluar **raket nyamuk** yang tadi dibuang! | Fly-through cepat balik ke TongSampah, medium 3/4 | Kamu: `pick` (di "korek") | Raket nyamuk 3D keluar lagi dari tong sampah (ada daun menempel!) | suara mengorek sampah + pop komedi |
| 20 | 59,3–62,0 | "Selamat, kamu tuker nyamuk sama monster baru." | Kamu berlari kocar-kacir mengayunkan raket nyamuk melintasi jalan kampung dikejar 3 serangga besar; Pedagang warung di belakang malah senyum buka rolling door lagi | Tracking samping lebar, banking +10° lalu rata | Kamu: `run` (di "monster"); Pedagang: `nodHappy` | Kepulan debu kaki (`DustBurst`) + 3 serangga mengejar | langkah lari cepat + dengung kejaran + tawa ringan |
| 21 | 62,0–63,6 | "Tim musnahin nyamuk, atau biarin hidup? Tulis komentar." | Freeze-pose dinamis / slow orbit di jalan kampung golden hour hangat; Kamu berhenti napas terengah menghadap kamera menunjuk 2 sisi layar | Slow push-in rata (`roll = 0°`), golden hour hangat | Kamu: `idle` terengah menatap kamera | Kartu pilihan ringan diegetik di kanan-kiri (`MUSNAHIN` vs `BIARIN`) | nada penutup hangat + chime komentar |

---

## 2. Daftar Pemeran & Gerakan Tokoh (`drawRetro` / `RetroCard`, Kepala Putih Khas)

| Tokoh | Kostum & Ciri Khas (`p`) | Gerakan dipakai (`ACTIONS`) | Status di `retroMotion.ts` | Keterangan |
|---|---|---|---|---|
| **Kamu** (tokoh utama) | Kaos santai warna biru-hijau, `teksKaos: "TIM TIDUR"`, celana pendek santai, sandal, `build: "sedang"` | `tepuk`, `throw`, `cheer`, `reaksi:jempol`, `startle`, `pick`, `run` | **Semua sudah ada** ✅ | Tidak perlu buat aksi baru di `ACTIONS`; cukup pasang `aksiAt()` + properti 3D raket nyamuk via `RetroInHand` |
| **Pedagang** (Mang Udin) | `pakaiKostum("pedagang")` (apron, tas pinggang, handuk, sandal), `build: "gendut"`, kumis tipis | `reaksi:shrug`, `nodHappy` | **Sudah ada** ✅ | Di depan `Warung` obat nyamuk |
| **Pemancing** (Pak RT / warga) | `pakaiKostum("pemancing")` (caping, kacamata hitam, sandal), `build: "pir"` | `sit`, `reaksi:shrug` | **Sudah ada** ✅ | Duduk di pinggir kolam Zona C |
| **Ilmuwan** (Bu Sari) | `pakaiKostum("dokter")` (jas lab, id kantor, kacamata baca, hijab atau rambut rapi), `build: "kurus"` | `walk`, `point`, `reaksi:tunjuk` | **Sudah ada** ✅ | Membawa papan klip data 3.500 vs 40 |
| **Warga Figuran (4–6 orang)** | `wargaAcak(seed, { lokasi: "kampung" })` (semua berkepala putih khas Hacker Gagal) | `walk`, `nodHappy` | **Sudah ada** ✅ | Latar hidup di jalan & halaman |

---

## 3. Rencana Dunia Ramai, `<Pemandangan>`, & Properti Khusus

- **Kit Wajib (`rules/dunia-rame-modern.md`):**
  - `<KampungModern>` (rumah minimalis, jalan modern + marka + trotoar, tiang beton + kabel, warung, motor matic, mobil Kenney, galon, kursi plastik, tong sampah beroda, pot tanaman, AC outdoor, jemuran, spanduk).
  - `<Pemandangan>` (tanah bergelombang, ~3.500 rumpun rumput + 500 bunga liar bergoyang angin, ≥ 5 pohon tropis BlenderKit, hutan bukit + pegunungan berkabut biru — aset alam sudah terunduh di `public/models/kit/blendkit/alam/`).
  - Latar hidup di tiap shot: `Pejalan`, `MotorLewat`, `AyamKeliling`, `Jemuran`, `Spanduk`, `ACOutdoor`.
- **Properti & Efek Khusus Cerita (prosedural ber-bevel di `dunia.tsx`):**
  1. **Raket nyamuk listrik 3D** (ber-bevel, pegangan + jaring oval) — dipegang `Kamu` lalu pindah ke dalam `TongSampah`, lalu diambil lagi (running gag!).
  2. **Nyamuk mini 3D** (baris 1–3, 12) & **Serangga penggigit kartun besar** (baris 18, 20) — prosedural low-poly ber-bevel + sayap bergetar cepat.
  3. **Kolam ikan kampung** (Zona C): permukaan air berpantulan + ikan & katak mini prosedural.
  4. **3 Gag Teks Diegetik** (kanvas tekstur pada papan/spanduk 3D yang ikut cahaya golden hour):
     - `"OBAT NYAMUK DISKON 99% — TUTUP TOTAL"`
     - `"KANTIN IKAN: STOK JENTIK HABIS"`
     - `"LOWONGAN PENGHISAP DARAH: TERISI!"`
  5. **Papan data 3D** di dinding warung (`DBD / MALARIA → 0` dan `3.500 JENIS — HANYA 40 BERBAHAYA`).
  6. **Efek:** `ImpactBurst`, `DustBurst`, `addTremor` (baris 1 & 18), transisi grading mood 4 babak (golden hour → malam hangat → mendung sepi → tegang ungu-jingga → golden hour payoff).
