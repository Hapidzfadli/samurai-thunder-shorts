# Rancangan: "Jembatan yang Menari" (Tacoma Narrows 1940), pola 5 babak, 60 fps

Status: **menunggu persetujuan user** (belum ada kode/aset). Slug: `tacoma`. Target 54-58 dtk (≤3.600 frame @60).

## Fakta terverifikasi (riset 1x, tiap angka dicek ulang di tahap riset penuh)
- Dibuka 1 Juli 1940, runtuh 7 November 1940 (±4 bulan). Biaya sekitar US$6,4 juta (sumber beda-beda: ±6 juta).
- Rancangan awal memakai rangka kaku dalam; diganti **gelagar pelat setebal 8 kaki (±2,4 m)**, lebih ringan dan hemat baja. Penyebab menurut WSDOT: "terlalu lentur".
- Angin saat runtuh ±40-42 mph (±64-68 km/jam). Penyebab akurat = **flutter aeroelastik torsi** (memuntir, menguat sendiri), bukan sekadar resonansi.
- Dijuluki "Galloping Gertie" karena bergoyang sejak dibuka. Jembatan pengganti 1950 memakai rangka kaku.
- Korban jiwa manusia: tidak ada; hanya seekor anjing. Karena itu running gag **bukan anjing** (hindari bercanda soal kematian).
- Sumber: WSDOT TNB History (wsdot.wa.gov/TNBHistory), APS News 2016-11, Britannica, PBS Building Big, Wikipedia.
- Tokoh dibuat **fiktif**; kartu akhir: "berdasarkan kejadian nyata".

## Pemeran (bentuk tubuh beragam, suara standar)
| Tokoh | Peran | build | Suara |
|---|---|---|---|
| Narator | cerita | n/a | `dodi` multi-emosi |
| Pak Darmo | insinyur kepala, rival yang meremehkan ("Anginnya cuma angin.") | pir | `dodi` |
| Dewi | peneliti muda, uji model terowongan angin, melihat bahaya | kurus | `ara` |
| Bowo | pekerja jembatan, **running gag topi** tertiup angin | kekar | `dodi` (gumam/efek) |
| Figuran | pengendara + pekerja | sedang/gendut | n/a |

## Lokasi (satu dunia GLB, offset X)
1. Jembatan + selat + menara (siang → mendung → badai), `RetroSky`.
2. Cutaway X-ray lokal: gelagar 8 kaki vs rangka kaku.
3. Lab terowongan angin kecil (model jembatan + kipas + pita asap).
4. Taman ayunan cerah (analogi 3 dtk, kontras terang).

## Alur 5 babak (naskah awal, bisa disesuaikan)
1. **0-4 dtk Hook:** frame 0 jembatan baja menggelombang seperti pita, mobil naik-turun, topi Bowo terbang. Judul: **"JEMBATAN INI MENARI SAMPAI RUNTUH"**. Narasi: "Jembatan baja ini menari. Empat bulan kemudian, ia jatuh."
2. **4-15 dtk Konteks + rival + gag:** X-ray gelagar: insinyur menukar rangka dalam dengan gelagar tipis 8 kaki demi hemat baja. Pak Darmo: "Jembatan lebih ramping, lebih cantik, lebih murah." Dewi menggeleng. Gag: topi Bowo terbang tiap jembatan bergoyang.
3. **15-35 dtk Eskalasi 3 tahap + HUD:** (a) naik-turun, "Galloping Gertie", pengendara mabuk laut; (b) angin ±40 mph, jembatan **memuntir**, cuaca cerah → mendung; (c) kabel tengah lepas, tepi miring, badai, getar kamera, percikan baut. HUD: "NAIK-TURUN → MEMUNTIR → TAK TERKENDALI" (angka numerik hanya bila terverifikasi).
4. **35-43 dtk Pattern interrupt:** jeda 0,45 dtk → taman ayunan terang: Dewi mendorong ayunan tepat saat ayunan bergerak, makin tinggi sendiri ("angin mendorong tepat saat jembatan bergerak") → macro close-up gelagar tipis memuntir.
5. **43-58 dtk Klimaks + callback:** X-ray: gelagar tipis menangkap angin, memuntir sampai patah, dek jatuh ke selat. Jeda 0,35-0,45 dtk. Penutup: topi Bowo mendarat di tiang pengganti 1950 yang kaku, tidak bergerak. Narasi: "Bajanya kuat. Gayanya terlalu ramping." (alternatif: "Hemat baja, boros jembatan.")

## Efek (FX)
Angin + debu, uap/kabut selat, gelombang air, percikan baut, getar kamera (tanpa roll), hujan, X-ray lokal + badge pil, HUD progres, `SteamWipe` antar babak, lensa DoF bokeh, sub-bass punch di detik 0.

## Teknis (aturan main)
60 fps, `src/videos/tacoma/`, `pbrMat` + DoF, `BeanCard` `faceCam: true`, kamera freestyle roll=0, audio VoxCPM2 + SFX 3 lapis + -14 LUFS, render Colab T4 `angle-egl`, QA 18 frame dari MP4 final.

## Keputusan untuk user
1. Judul (hook): "JEMBATAN INI MENARI SAMPAI RUNTUH" (alternatif: "JEMBATAN BAJA YANG KALAH SAMA ANGIN").
2. Penutup: "Bajanya kuat. Gayanya terlalu ramping." atau "Hemat baja, boros jembatan."
3. Running gag topi Bowo (bukan anjing): setuju?
