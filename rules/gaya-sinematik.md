# Gaya Sinematik Acuan: Video "Tank Doormat" (1,2 jt views)

Acuan visual & kamera untuk **semua video baru**, diukur frame-demi-frame (optical flow) dari video tank Churchill ARK "the doormat" (bagian cerita 0–27,5 dtk). Yang ditiru adalah **teknik**; cerita, karakter, dan merek tetap milik PZClip. Angka di bawah adalah patokan QA.

## 1. Kamera: satu dunia, terbang terus
- **Kamera hampir tidak pernah diam.** Diam hanya ≤ 0,5–1 dtk tepat di momen punchline/aksi penting. Di luar itu selalu ada gerak: dorong masuk, tarik mundur, orbit, crane, atau terbang.
- **Shot panjang, sedikit potongan**: 3–10 dtk per shot; ±1 potongan per 6–9 dtk. Di dalam satu shot, gerak kamera berganti tiap 1–2 dtk mengikuti klausa narasi.
- **Pindah lokasi tanpa potongan (fly-through)**: kamera menukik ke tanah / menembus semak / naik ke langit dengan motion blur, lalu muncul di lokasi berikutnya. Potongan keras hanya untuk ganti waktu/tempat besar, sebaiknya disamarkan whip pan cepat.
- **Kecepatan zoom/dolly**: dorong masuk sampai ±30%/dtk, tarik mundur sampai ±45%/dtk saat reveal; total perubahan skala dalam satu shot sampai 2,5–2,7×.
- **Crane & drone**: naik dari setinggi tanah ke aerial untuk memperlihatkan skala (barisan kendaraan, kampung), turun menjadi top-down untuk adegan kelompok.
- **Miring kamera terkendali (banking)**: saat kamera terbang/orbit/belok seperti drone, kamera boleh miring **±8–15°** (puncak sesaat sampai ±20° saat transisi cepat), dengan *ease in/out*, dan **kembali ke 0°** saat diam, close-up wajah, dan dialog. Tidak boleh miring pada shot statis. (Menggantikan aturan lama `roll = 0` mutlak; `CameraRig` menerima `roll` sampai ±20°.)
- **Guncangan hanya saat benturan**: tenang ≈ 0,1% tinggi frame; saat benturan/ledakan/kendaraan mendarat ±3–5% tinggi frame selama 0,2–0,4 dtk lalu meluruh (`addTremor`). Tidak ada goyangan tangan acak terus-menerus.
- **Motion blur** pada gerak kamera cepat dan benda melesat (wajib; efek layar berbasis kecepatan kamera agar tetap ringan).
- **Kedalaman bidang (DoF)**: latar depan (rumput, pagar, kawat) kabur dan mengisi tepi frame; subjek tajam; latar belakang lembut.

## 2. Efek fisik (air, tanah, debu)
- **Air**: permukaan memantulkan langit dan benda (reflector), beriak saat disentuh. Saat benda berat masuk: (1) gumpalan lumpur/air terlempar sebagai partikel berat dengan gravitasi dan garis gerak, (2) "dinding" gelombang lumpur naik di depan benda (mesh beranimasi, tepi bergelombang), (3) riak melingkar dan pantulan bergoyang sesudahnya. Kamera mengguncang tepat di momen hantaman.
- **Tanah & debu**: roda/rantai meninggalkan jejak (decal), kepulan debu di belakang kendaraan, gumpalan tanah terlempar saat benturan, asap ledakan yang mengembang lalu memudar.
- **Puing kecil**: kerikil, potongan kayu, selongsong peluru berhamburan dan memantul (antisipasi → lontar → pantul → diam).

## 3. Dunia 3D & cahaya
- **Cahaya matahari rendah keemasan** (golden hour) sebagai bawaan: bayangan panjang lembut, AO di sudut dan cekungan, langit cerah berawan. Adegan senja: ungu-jingga dengan lampu praktis yang benar-benar menyala.
- **Warna**: hangat (kanal merah jelas di atas biru), saturasi sedang (±0,4), kecerahan sedang; kontras jelas tanpa hitam pekat.
- **Dunia padat dan berlapis**: tanah bertekstur (lapisan tanah di dinding parit, batu, rumput), barisan pohon dan bangunan di latar belakang sampai cakrawala, properti tematik di tengah (karung pasir, kawat, tumpukan selongsong, jaring kamuflase), detail kecil di depan. Ikuti Standar Inti no. 7–9 (`rules/README.md`).

## 4. Tokoh 2.5D
- Kepala bulat dengan **wajah kartun 2D**, badan berbentuk kapsul yang ikut cahaya dan bayangan dunia 3D, berpakaian sesuai peran (baret, seragam). Tokoh latar banyak dan ikut bergerak.
- Sampai badan kapsul 3D dibangun di engine, gunakan `RetroCard` (`faceCam: true`) dengan bayangan kontak, tint/rim sesuai cahaya set, dan DoF (Standar Inti no. 2).

## 5. Narasi & subtitle
- **Hook** sama dengan pola kita: kalimat pertama "Pria ini [hal absurd] …" dengan aksi absurd terlihat di frame 0.
- **Tempo cepat**: ±170–180 kata/menit (setara ±230 kata/menit narasi Inggris acuan), kalimat pendek, nyaris tanpa jeda; tiap kata kunci muncul sebagai aksi di layar (Standar Inti no. 5).
- **Subtitle satu kata**, putih tebal dengan garis/bayangan gelap, di ±70% tinggi layar; kata kunci boleh diberi warna aksen (kuning).
- Watermark kecil di pojok kiri atas.

## 6. QA khusus gaya ini
- Lembar kontak per 0,5 dtk + pengukuran gerak kamera (optical flow) pada render: tidak ada diam > 1 dtk, miring kembali ke 0 saat close-up, guncangan hanya di benturan.
- Momen benturan diperiksa per 0,1 dtk (partikel, gelombang, guncangan, suara tepat di frame yang sama).
