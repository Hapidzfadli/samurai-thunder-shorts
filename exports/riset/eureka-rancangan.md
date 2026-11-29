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

## Daftar adegan + gerakan (± frame @30fps)
1. **Hook** (0-5 s) · L5 — Archimedes berlari menuju kamera (tampak depan, handuk + SENSOR) lalu melintas (profil) sambil berteriak "EUREKA!"; nenek menjatuhkan keranjang. Judul: "ILMUWAN INI LARI TELANJANG… DEMI MAHKOTA".
   `lari mendekat 0-45f → lewat menyamping 45-75f → nenek jatuhkan keranjang 70-90f → judul 20-140f`
2. **Pesanan mahkota** (±8 s) · L1 — Narasi: Raja Hieron ingin mahkota emas untuk dewa.
   `Raja berdiri di takhta → angkat karung emas (InHand) → Kallias berjalan mendekat & membungkuk → serah karung (melayang 15f) → Kallias peluk karung, senyum licik ke kamera`
3. **Curang** (±9 s) · L2 — Kallias diam-diam menukar emas dengan perak.
   `taruh emas di timbangan → ambil 1 batang emas, sembunyikan di balik celemek (insert tangan) → ambil batang perak dari karung → masukkan ke cetakan → palu mahkota (pose jongkok/membungkuk) → bisik: "Beratnya sama… siapa yang tahu?"`
4. **Curiga** (±8 s) · L1 — Raja menimbang mahkota: pas, tapi curiga. Memanggil Archimedes: "Buktikan… tanpa merusaknya!"
   `Kallias serahkan mahkota → Raja taruh di timbangan (insert jarum timbangan seimbang) → Raja menyipit curiga → Archimedes masuk dari pintu (jalan profil) → Raja serahkan mahkota ke Archimedes`
5. **Buntu** (±9 s) · L3 malam — Archimedes tidak boleh melebur mahkota. Berjalan bolak-balik, menggambar di pasir, menghapus, menjambak rambut, duduk lesu.
   `jalan bolak-balik (profil kiri/kanan) → jongkok gambar di baki pasir (insert) → sapu pasir → duduk di kursi, kepala di tangan → keringat`
6. **Pemandian** (±10 s) · L4 — Dafne (Ara): "Airnya sudah penuh, Tuan! Jangan masuk dulu!" Archimedes melamun, masuk bak.
   `Archimedes jalan masuk (tampak belakang lalu depan) → Dafne mengisi bak dengan kendi → Archimedes duduk masuk bak (pose duduk, hanya badan atas terlihat) → air tumpah (cutaway irisan bak: air naik & meluber) → close-up wajah: mata membesar`
7. **EUREKA!** (±10 s) · L4 → L5 — "Air yang tumpah sama dengan besar tubuhku!" Melompat keluar, lari ke jalan. Dafne mengejar membawa handuk: "Tuan! Handuknya!!"
   `lompat dari bak (poseJump) → lari keluar pintu (tampak belakang) → di jalan lari melintas (profil) → penjual ikan menjatuhkan ikan, nenek pingsan → Dafne lari di belakang membawa handuk (InHand)`
8. **Uji bejana** (±12 s) · L1 + L6 cutaway — Archimedes (sudah berpakaian) celupkan batang emas seberat mahkota: tumpah sedikit. Celupkan mahkota: tumpah lebih banyak! Narasi: perak lebih ringan, jadi butuh lebih banyak supaya beratnya sama → mahkota lebih besar.
   `angkat batang emas → masukkan perlahan → cutaway air meluber ke baskom, takar "sedikit" → angkat mahkota → masukkan → cutaway meluber banyak → insert dua takaran dibandingkan`
9. **Ketahuan + akhir** (±10 s) · L1 — Kallias meringis berkeringat; Raja: "Tangkap dia!" Penjaga menyeret Kallias. Archimedes puas. Narasi: "Sejak itu, 'Eureka' jadi teriakan semua orang yang menemukan jawaban… biasanya sambil berpakaian." Kartu akhir + catatan sumber.
   `zoom ke wajah Kallias meringis → Raja menunjuk → penjaga menangkap & menyeret (jalan profil) → Archimedes senyum puas → kartu akhir`

## Pekerjaan teknis sebelum adegan (bagian 2d CLAUDE.md)
Port gaya drawBlob ke 3D: pose (jalan/lari samping, duduk, jongkok, lompat, membungkuk), tampak samping & belakang, gerak mulut, kedip, titik tangan untuk benda, `BlobCard` dengan bayangan nyata + rim light → lembar pose + uji aksi untuk disetujui.
