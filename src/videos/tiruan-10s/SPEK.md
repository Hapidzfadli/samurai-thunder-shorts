# Spesifikasi ukur — tiruan 10 detik pertama klip acuan

Sumber: klip vertikal 576×1024, 30 fps, 70,7 dtk. Segmen ditiru: **0–10,0 dtk (300 frame)**.
Semua angka diukur dari frame asli (piksel pada bingkai 576×1024, lalu dinormalkan). Toleransi ±3 px.
Keluaran dibuat ulang dari nol (kode + kanvas + three.js); tidak ada piksel/suara klip asli yang dipakai, watermark platform tidak ditiru.

## 1. Bingkai
- Rasio 9:16. Render 1080×1920 (skala 1,875× dari 576×1024), 30 fps, 300 frame.
- Lensa lebar: FOV vertikal ≈ 75–85° (tepi melengkung jelas di shot 1–2), banking 3–8°.
- Subtitle: putih tebal huruf kecil-besar, kontur hitam ±6 px (pada 576), tinggi huruf besar ≈ 28 px, **pusat di y = 70,3 %** tinggi layar, ditengah horizontal, 1–2 kata per 0,5 dtk.

## 2. Linimasa shot
| Frame | Dtk | Shot | Kamera | Aksi |
|---|---|---|---|---|
| 0–44 | 0–1,5 | S1 | rendah (0,7 m), miring kanan 4°, FOV 80–82, tilt naik | batang pohon raksasa kiri; prajurit Inggris kanan menebang 3 ayunan, ledakan serpih di frame 28, pohon terangkat ke atas |
| 45–74 | 1,5–2,5 | S2 | mundur & tengadah ke langit, FOV 78 | balon udara cokelat muncul kiri-atas, menurunkan pohon "palsu" (ikatan serat) dengan kabel + kait, mendarat di tunggul + debu |
| 75–119 | 2,5–4,0 | S3 | rendah dekat dasar pohon, orbit pelan, FOV 75 | prajurit Inggris bersandar pada kapak, senyum miring, serpih berserakan |
| 120–179 | 4,0–6,0 | S4 | tinggi, terbang mundur menjauhi pohon ke kubu Jerman, FOV 75→70 | lubang kawah, genangan, kayu silang kawat, tiang listrik jauh, pohon mengecil di cakrawala |
| 180–284 | 6,0–9,5 | S5 | sebaris mata dengan prajurit, hanyut pelan ke kanan, FOV 60 | dua prajurit Jerman berdiri di atas peti di balik karung pasir, tangga, lampu minyak |
| 285–299 | 9,5–10 | akhir | tahan | pudar ganda ke adegan berikut (tidak ditiru) |

## 3. Tokoh (gaya kartun garis tebal di dunia 3D)
Ukuran dalam "du" (piksel acuan pada bingkai 576×1024, tokoh Inggris dekat kamera). Tinggi total topi→kaki = **292 du ≈ 28,5 % tinggi layar**.

| Bagian | Ukuran | Warna / garis |
|---|---|---|
| Topi Brodie (Inggris) | lebar 106, tinggi 45, pinggiran datar sedikit miring | zaitun `#8b7b49`, bayangan `#6b5f38`, kontur `#41331f` 4 du |
| Helm baja (Jerman) | lebar ±96, tinggi ±52, jambul tengah, pelindung leher | abu `#8e847d` / `#6d6b66`, kontur `#2a1f1c` |
| Kepala | elips 80 × 72 du, pusat 55 du dari puncak topi | putih krem `#fffbe4`, bayangan kanan-bawah `#ebd7c5`, kontur `#2a1f18` 4 du |
| Badan (kacang) | 69 × 88 du, mulai 82 du dari puncak | Inggris: khaki zaitun-kuning `#b39a3c` (bayangan `#795f3e`); Jerman: abu `#736c68` (bayangan `#56504c`) |
| Detail baju | 2 kantong dada persegi, 4 kancing bulat, ikat pinggang 4–5 kantong amunisi, kerah | garis `#43291c` / `#2c1915` |
| Kaki | panjang 122 du, tebal 5 du, lurus melebar sedikit | hitam `#1d1411`, tanpa sepatu |
| Lengan | garis 4 du, tangan bulat 8 du | hitam, tangan `#1d1411` |
| Alis | tebal 5 du, miring marah (menebang) / datar (tenang) | `#2a1f18` |
| Mulut marah | persegi gigi 28 × 14 du, 3 kolom × 2 baris | putih, garis hitam |

Ekspresi: marah-menebang (alis V, gigi), senyum miring puas (satu alis naik, mata setengah tertutup), datar bosan (kelopak setengah, mulut garis), tersenyum ramah (Jerman kanan, frame 255+).

## 4. Properti & dunia
- **Pohon asli/palsu**: tinggi 9 m (≈ 5 × tinggi prajurit), radius dasar 1,3 m menyempit 0,5 m di ±60 % tinggi, bibir atas melebar dengan 6 serpihan runcing; kulit kayu alur vertikal 28 punggung (`#e0c19c` terang, `#9e8069` tengah, `#473835` celah, bayangan dingin `#a4aecc`). Pohon palsu = serat bundel dengan tali ikat di 35 % tinggi dan cincin gelap di dasar.
- **Balon udara**: panjang 10 m, tebal 3,6 m, krem-cokelat `#c8964a` / sorot `#e8c07a`, 3 sirip, keranjang `#8a6a3a`, kabel tipis.
- **Tanah**: lumpur terakota `#784e46 / #6a3d34 / #533136`, genangan biru-lila memantulkan langit `#8d9bc5 → #c4cde8`, kawah dengan pinggir gelap.
- **Kayu silang (rintangan)**: X dua balok 1,4 m, kuning-oranye `#d9a441`.
- **Langit**: biru `#2e78d9`, awan putih `#d8dbe9`, lila `#8d9bc5`, mauve `#8a7b82`, gelap `#4b4452`; awan lukis berputar.
- **Parit Jerman**: panel papan abu horizontal `#9d8788`, 6–8 lapis karung pasir krem `#efd4b7` (bayangan `#a08681`), peti hijau-cokelat `#483520`–`#604730` dengan tali hitam, tangga kayu `#7a5a3a`, lampu minyak kuning.
- **Cahaya**: matahari rendah hangat dari kanan-belakang `#ffd9a0`, langit lila-biru `#8d9bc5` sebagai pengisi, bayangan panjang.
- **Serpih kayu**: kotak 8–14 cm `#e8c870`, lontar balistik 0,8 dtk.

## 5. Teks subtitle yang tampil (kata per 0,5 dtk)
He cut · a tree · battlefield, · battlefield, · a fake · one in · its place. · You see, · between · the two · trenches, · trenches, · a strip · of mud · nothing's · alive · except · dead · tree. · anybody

## 6. Batas kejujuran
Ini tiruan dengan kode: bentuk, warna, proporsi, komposisi, dan gerak kamera dibuat mengikuti ukuran di atas, tetapi bukan salinan piksel. Detail tekstur (alur kayu, awan) dibangkitkan prosedural sehingga mirip, tidak identik.
