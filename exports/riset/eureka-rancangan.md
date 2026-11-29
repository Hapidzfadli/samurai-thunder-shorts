# EUREKA! — Rancangan (menunggu persetujuan)

**Judul kerja:** "Ilmuwan Ini Lari Telanjang Demi Mahkota" · durasi ±80-85 detik · 1080x1920 · gaya tokoh baru (drawBlob)

## Riset singkat
- Sumber utama: Vitruvius, *De Architectura* Buku IX, pendahuluan (ditulis ±200 tahun setelah kejadian). Terjemahan Morgan 1914: https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Vitruvius/9*.html · https://math.nyu.edu/Archimedes/Crown/VitruviusOLD.html
- Inti cerita: Raja Hieron II dari Sirakusa memesan mahkota emas persembahan untuk kuil. Ia curiga pandai emas menukar sebagian emas dengan perak, padahal berat mahkota pas. Archimedes diminta membuktikan tanpa merusak mahkota. Di pemandian ia melihat makin dalam tubuhnya tenggelam, makin banyak air tumpah. Ia lari pulang telanjang sambil berteriak "Eureka!" (aku menemukannya). Uji: mahkota menumpahkan air lebih banyak daripada emas murni seberat mahkota → ada perak.
- Catatan jujur di kartu akhir: para ahli meragukan detail kisah ini; Archimedes kemungkinan memakai prinsip daya apung (*On Floating Bodies*). https://arxiv.org/pdf/1108.2204
- Latar era: Sirakusa Yunani abad ke-3 SM. Pemandian umum (balaneion) berbentuk ruang bundar (tholos) dengan bak duduk terakota individual; contoh bak abad ke-3 SM ditemukan di Sirakusa. https://exhibits.museogalileo.it/archimedes/object/Bath.html
- Nama pandai emas (Kallias) dan pelayan pemandian (Dafne) fiktif; sumber tidak menyebut nama.

## Suara
- `dodi`: narator, Archimedes, Raja Hieron (tegas), Kallias (licik/bisik)
- `ara`: Dafne, pelayan pemandian

## Latar & properti (satu GLB, offset X per lokasi, dengan bake cahaya)
| Lokasi | Properti | Cahaya |
|---|---|---|
| L1 Aula takhta Hieron (ox 0) | tiang Doric berlumut, lantai mosaik retak, takhta berukir + bantal ungu, tirai ungu, 2 anglo api perunggu, amfora, fresko dinding, meja batu berisi timbangan emas, penjaga di pintu | sorot matahari emas dari jendela tinggi, sudut lain gelap |
| L2 Bengkel pandai emas (ox 400) | tungku bata menyala, ububan kulit, landasan besi, palu & tang, cetakan, timbangan gantung, batang emas berkilau, karung berisi batang perak, rak pot tanah liat, jelaga di dinding | jingga dari tungku, licik/gelap |
| L3 Ruang kerja Archimedes (ox 800) | baki pasir bergambar lingkaran, gulungan papirus berserakan, tablet lilin, jangka, model sekrup air & tuas, lampu minyak, kendi air, kursi kayu, kucing tidur | malam: lampu minyak hangat |
| L4 Pemandian umum/tholos (ox 1200) | ruang bundar berkubah, 6 bak duduk terakota, kendi & ember, uap tipis, bangku batu, handuk tergantung, lantai basah, mozaik ikan, figuran mandi | sorot dari lubang kubah, uap |
| L5 Jalan kota & agora (ox 1600) | kuil Athena (Doric) di belakang, kios ikan & zaitun, amfora bertumpuk, keledai + gerobak, jemuran kain, laut di ujung jalan, figuran (nenek, penjual ikan, anak) | siang terang |
| L6 Penampang bejana (ox 2000) | dua bejana perunggu berisi air penuh di atas baskom, irisan memperlihatkan permukaan air; batang emas & mahkota; garis takar | sorot studio dari atas |

## Daftar adegan v2 — padat ±50 detik (aturan retensi 2e)
Judul unggahan & judul layar: **"Lari Telanjang Demi Mahkota Raja?!"**
Pertanyaan di detik 0: *kenapa orang paling jenius Yunani lari telanjang?* → jawaban di detik ±38 (75%).

| # | Detik | Latar | Naskah (suara) | Gerakan |
|---|---|---|---|---|
| 1 Hook | 0-4 | L5 jalan | DODI (tegang): "Orang paling jenius di Yunani… lari telanjang keliling kota." | Frame 0 Archimedes sudah berlari mendekat (handuk + SENSOR), nenek menjatuhkan keranjang, judul muncul f0 |
| 2 Pesanan | 4-10 | L1 aula | DODI: "Gara-garanya mahkota emas Raja Hieron… dan pandai emas yang licik." | Raja serahkan karung emas → Kallias membungkuk, terima, senyum licik ke kamera |
| 3 Curang | 10-16 | L2 bengkel | DODI (bisik): "Sebagian emasnya ditukar perak. Beratnya tetap sama." | Ambil batang emas → selipkan ke celemek (insert tangan) → masukkan perak → palu mahkota (jongkok) |
| 4 Masalah | 16-23 | L1 → L3 malam | DODI (tegas, Raja): "Buktikan dia curang… tanpa merusak mahkotaku!" · DODI: "Archimedes buntu berhari-hari." | Raja serahkan mahkota ke Archimedes → malam: duduk lesu, coret baki pasir, keringat |
| 5 Bak | 23-31 | L4 pemandian | ARA (Dafne): "Airnya sudah penuh, Tuan!" · DODI: "Dia tetap masuk… dan airnya tumpah." | Jalan ke bak, melangkah masuk, duduk → penampang air meluber → close-up mata membesar |
| 6 EUREKA | 31-38 | L4 → L5 | DODI (teriak): "EUREKA!" · ARA: "Tuan! Handuknya!!" | Lompat dari bak → lari melintas pasar (profil) → penjual & nenek kaget → Dafne mengejar membawa handuk |
| 7 Uji + twist | 38-49 | L6 → L1 | DODI: "Mahkota asli menumpahkan air lebih banyak dari emas seberat itu. Ada peraknya!" · DODI (punchline): "Pandai emasnya ditangkap… dan Archimedes? Masih lupa pakai baju." | Celup emas → tumpah sedikit · celup mahkota → tumpah banyak → Kallias meringis, penjaga menyeret → potong ke Archimedes masih berhanduk berlari (menyambung ke frame 0 = loop) |
| Akhir | 49-50 | — | (tanpa suara) | Kartu 1 dtk: "Kisah versi Vitruvius, ±200 thn kemudian" kecil di bawah |

Yang dibuang dari v1 agar padat: adegan curiga terpisah (digabung ke #4), jalan masuk aula, close-up timbangan, kartu akhir panjang.

## Pekerjaan teknis sebelum adegan (bagian 2d CLAUDE.md)
Port gaya drawBlob ke 3D: pose (jalan/lari samping, duduk, jongkok, lompat, membungkuk), tampak samping & belakang, gerak mulut, kedip, titik tangan untuk benda, `BlobCard` dengan bayangan nyata + rim light → lembar pose + uji aksi untuk disetujui.
