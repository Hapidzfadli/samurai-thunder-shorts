# Rancangan lengkap: "JEMBATAN INI MENARI SAMPAI RUNTUH" (Tacoma Narrows 1940)

Status: **disetujui user (plan)**; berikutnya lembar pemeran + properti + aksi untuk persetujuan. 60 fps, 1080x1920, target 54-58 dtk (≤3.600 frame), pola 5 babak `rules/README.md`. Slug `tacoma`. Tokoh fiktif, kartu akhir ≤1 dtk "Berdasarkan kejadian nyata".

## 1. Fakta terverifikasi (WSDOT Tacoma Narrows Bridge History, dibaca penuh)
Sumber: wsdot.wa.gov/tnbhistory/collapse.htm, /1940-bridge.htm, /bridges-failure.htm.
- Dibuka 1 Juli 1940; runtuh 7 Nov 1940 (±4 bulan). Biaya US$6,4 juta. Bentang tengah 2.800 ft (nomor 3 terpanjang pada masanya: Golden Gate 4.200, George Washington 3.500, Bronx-Whitestone 2.300).
- Total 5.939 ft; bentang samping 2×1.100 ft; menara 425 ft di atas pilar (443 ft di atas air, 230 ft di atas jalan), pelat baja berpenampang silang, 4 strut horizontal (2 di atas dek, 2 di bawah), gaya Art Deco; dek 195 ft di atas air; 2 lajur, jalan 26 ft, trotoar 5 ft ×2, jarak antar kabel 39 ft; **2 gelagar pelat 8 ft** (usulan awal Eldridge: rangka 25 ft); penggantung tiap 50 ft; jalan beton 5¼ in; kabel Ø17,5 in; cat "Narrows Green" (3 lapis, mulai April 1940).
- "Bounce" terlihat sejak minggu pertama Mei 1940; pekerja mengunyah lemon melawan mabuk laut. Dongkrak hidrolik (Mei) dan kabel pengikat sementara (Okt) gagal; 1 Nov kabel pengikat timur putus. Uji terowongan angin Farquharson (model 1:200 dan 1:20, US$14.500) selesai 2 Nov: gerak puntir di model "berarti tamat" bila terjadi di jembatan asli. Badai >50 mph di musim gugur tidak merusaknya.
- **7 Nov 1940:** angin 38 mph (07:30) → 42 mph; 2-5 ft bergelombang sejak pagi; **10:03 mulai memuntir**; **10:07 tepi jalan naik-turun sampai 28 ft, miring sampai 45°, periode ±5 dtk**; jembatan ditutup; ±10:30 bongkahan beton jatuh; ±11:00 puntiran merobek bentang, 6 tiang lampu patah, penggantung putus; **11:02 ±600 ft jalan (separuh timur bentang tengah) jatuh 195 ft**; 11:10 selesai.
- Penyebab akurat: flutter aeroelastik torsi (osilasi menguat sendiri), bukan sekadar resonansi.
- Tidak dipakai: korban jiwa (anjing), biaya, hal yang tidak terverifikasi.

## 2. Pemeran
Narator `dodi`; **Pak Darmo** (pir, fedora krem, jas cokelat, rompi, dasi bergaris, kacamata bundar, pena di saku, cetak biru), `dodi`; **Dewi** (kurus, bob gelap, blazer abu + rok panjang, kacamata, papan klip), `ara`; **Bowo** (kekar, overall denim, cap pekerja, sabuk perkakas, bot) running gag topi; figuran: wartawan (gendut, kamera pers), pengemudi (sedang), petugas tol (sedang, seragam), anak (ayunan).

## 3. Latar (satu dunia GLB, offset X)
1 Jembatan & selat (siang → mendung → badai), 2 cutaway X-ray gelagar, 3 kantor insinyur + lab terowongan angin, 4 taman ayunan. Dek dianimasikan di kode (bridge.tsx), lainnya dari `tacoma_world.glb`.

## 4. Naskah draf
1. "Jembatan baja ini menari... di atas laut. Empat bulan kemudian, ia jatuh."
2. "Tahun 1940, Amerika membangun jembatan gantung raksasa. Insinyurnya mengganti rangka tebal dengan gelagar tipis. Lebih ramping, lebih murah." Darmo: "Anginnya cuma angin!" Dewi: "Terlalu lentur, Pak."
3. "Sejak hari pertama, jembatan naik-turun seperti ombak. Pekerja menjulukinya Galloping Gertie. Pagi itu angin cuma enam puluh kilometer per jam. Pukul sepuluh lewat tiga menit, gerakannya berubah... memuntir. Jalannya miring empat puluh lima derajat. Lalu kabel tengah selip."
4. (jeda 0,45) "Bayangkan ayunan. Anak ini tidak didorong siapa pun. Ia menekuk lutut tepat saat ayunan bergerak, makin tinggi sendiri. Jembatan itu sama: gerak sendiri memperkuat dorongan angin."
5. "Satu jam kemudian, enam ratus kaki jalan patah dan jatuh ke selat. Bajanya kuat, gelagarnya terlalu ramping." (jeda 0,35-0,45) "Pemenangnya... topi Bowo."

## 5. Gerakan, kamera, FX, audio, file
Lihat plan: `/root/.claude/plans/graceful-drifting-mist.md` (bagian E-I). Ringkas: tiap adegan ada daftar aksi beats; gerakan baru ditambah ke `src/characters/retroMotion.ts` dan dibuktikan di lembar gerak; dek prosedural (θ = θ0·sin(πx/L), puntir dua separuh berlawanan, periode 5 dtk, tilt ≤45°); topi Bowo = prop 3D terpisah; SFX derit logam/kabel/angin/air.

## 6. Keputusan sudah diambil
Judul: JEMBATAN INI MENARI SAMPAI RUNTUH. Penutup: topi Bowo + "Bajanya kuat, gelagarnya terlalu ramping." Running gag topi Bowo. Branch kerja = `claude/beautiful-gauss-e4r51c` (tanpa push ke `main`).
