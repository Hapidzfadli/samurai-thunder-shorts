# "Kurir Paket Terakhir" — rancangan (cerita orisinal, fiksi komedi aksi)

## Premis
Dani, kurir ekspedisi, tinggal satu paket terakhir. Paket itu menggelinding turun tangga dan kabur lewat gang, pasar, kolam, tiang listrik. Dani mengejar dengan segala kekacauan. Sampai di tujuan, isi paket hanya kerupuk remuk... yang justru pesanan pelanggan.
Hook detik 0: paket menggelinding turun tangga sementara Dani terpeleset. Twist: isi paket = kerupuk remuk, pelanggan kasih bintang lima. Loop: paket berikutnya jatuh dari tangga yang sama.

## Naskah draf (±150 kata, 55-60 dtk) — dodi narator & Dani, ara Bu Tina & Bu Haji
HOOK  dodi: Kurir ini cuma punya satu paket terakhir... dan paketnya kabur duluan. / Dani: Paket! Tungguuu!
GANG  dodi: Paketnya menggelinding lewat gang sempit. Menyenggol anjing. Anjingnya tersinggung. / Dani: Maaf, Bang Doggy! 
PASAR dodi: Dani menabrak kuli galon, lalu jatuh ke tumpukan karung beras. / Bu Haji (ara): Heh! Berasku!
KOLAM dodi: Paket jatuh ke kolam ikan. Dani menyelam. Lele pun kaget. / Dani: Jangan dimakan!  / dodi: Anjing menggonggong, Dani panjat tiang listrik.
TERAS dodi: Akhirnya sampai di rumah pelanggan, dalam keadaan compang-camping. / Bu Tina (ara): Wah, kerupuknya sudah remuk! Pas banget buat nasi goreng. Bintang lima, Mas!
TWIST dodi: Dan paket berikutnya sudah menggelinding di tangga. / Dani: Satu lagi?!

## Pemeran (gaya drawBlob, bentuk tubuh beragam)
Dani kurir (kurus, rompi oranye, topi, tas selempang) · Bu Tina pelanggan (pir, daster, rol rambut) · Bu Haji pedagang beras (nenek) · Kuli galon (kekar, ikat kepala) · Tukang becak (gendut, kumis) · Anak kecil figuran · Anjing galak (prop 3D).

## Latar (padat properti)
L1 gudang ekspedisi + tangga panjang · L2 gang perkampungan (becak, jemuran, warung, anjing) · L3 pinggir pasar (galon, karung beras, lapak) · L4 taman kolam ikan + tiang listrik · L5 teras rumah Bu Tina (pot, sepeda, keset, nomor rumah).

## Daftar gerakan (action beats)
1 HOOK: Dani di puncak tangga membawa paket (0-10f) → terpeleset, kaki terangkat (10-20f) → paket terlempar & menggelinding anak tangga (20-60f) → Dani jatuh duduk lalu berguling di belakangnya → bangkit & lari.
2 GANG: paket melewati kolong becak → menabrak ekor anjing → anjing bangun, menggeram → Dani lari (gaitRun) melewati jemuran, anjing mengejar menggigit ujung celana (insert robek).
3 PASAR: Dani menabrak kuli galon, tersangkut ikat galon, terseret → karung beras pecah, beras berhamburan, Bu Haji berteriak sambil memukul dengan sapu.
4 KOLAM: paket jatuh ke kolam, Dani melompat menyelam (splash), lele mengendus (insert), Dani muncul basah, anjing menyalak, Dani memanjat tiang listrik, paket tersangkut kabel.
5 TERAS: Dani compang-camping menyerahkan paket → Bu Tina membuka, isi kerupuk remuk (insert) → Bu Tina girang → Dani lemas → paket baru menggelinding lagi (loop).

## Teknis
tex_kurir.py, build_kurir_glb.py (5 lokasi OX 0/400/800/1200/1600), objectsKurir.tsx (Paket, Anjing, Galon, Karung, Lele), SheetKurir.tsx, StoryboardKurir.tsx (+ GerakKurir).
