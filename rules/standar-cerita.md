# Standar Cerita, Durasi, Tempo & Intonasi Narasi — acuan 3 audio (berlaku 9 Des 2026)

> **Menggantikan penuh** acuan narasi sebelumnya: batas `≤ 50 dtk`, tempo `±170–180 kata/menit` "nyaris tanpa jeda", hook "Pria ini …", dan alur 4 bagian tank. Untuk **durasi, tempo, jeda, intonasi, struktur cerita, dan gaya bahasa**, yang berlaku hanya dokumen ini. Aturan visual (kamera, cahaya, aset, tokoh, efek) tidak berubah.
>
> Acuan = tiga audio pilihan pengguna, **hanya gayanya** (bukan suara orang, bukan isi cerita). Berkas audionya tidak disimpan di repo; yang disimpan hanya angka ukur di bawah (Whisper `small` + pelacak nada autokorelasi; angka nada ±1 semiton, ulang ukur dengan alat yang lebih teliti bila perlu).

| Kode | Acuan | Format | Durasi | Kata | Kalimat |
|---|---|---|---|---|---|
| **A** | "How Come" kucing + roti mentega | Komedi eskalasi berantai | 63 dtk | 158 | 24 |
| **B** | Kolam jembatan teras | Panduan masalah → solusi | 93 dtk | 205 | 19 (panjang) |
| **C** | Kampung & sumur berlilin | Misteri → penjelasan sains | 99 dtk | 229 | 34 |

## 1. Durasi & kerangka waktu
- **Batas durasi: 60–100 dtk** (`≤ 3.000 frame` @30 fps), target 60–95 dtk. Pilih format dulu, lalu durasinya ikut:
  - **Komedi eskalasi (A)**: 60–65 dtk, 150–170 kata.
  - **Panduan masalah → solusi (B)**: 85–95 dtk, 190–210 kata.
  - **Misteri → sains (C)**: 95–100 dtk, 220–235 kata.
- **Kerapatan gagasan**: satu gagasan/aksi baru tiap **±2,5–3 dtk** (A: 2,6 dtk; C: 2,9 dtk). B lebih jarang (±4,9 dtk) karena visual proses; bila membuat tutorial, selipkan gag kecil agar tidak melebihi 5 dtk tanpa kejutan.
- Bila naskah melebihi batas: **pangkas adegan/naskah**. **Narasi tidak dipadatkan** (13 Des 2026, keputusan pengguna): suara ElevenLabs dipakai apa adanya, tanpa `atempo` dan tanpa merapatkan jeda. Durasi diatur hanya lewat panjang naskah sebelum generate.
- **Anggaran kata untuk ElevenLabs "Hary" `eleven_v4` + tag** (`audio-voice.md` §0; terukur di "Lompat Bareng" v2: 162 kata = 73,9 dtk tanpa pemadatan): kira-kira **2,2 kata/dtk** + ekor ±1,3 dtk. Jadi komedi 60–65 dtk ≈ **130–140 kata**, panduan 85–95 dtk ≈ 185–205 kata, misteri 95–100 dtk ≈ 205–215 kata. Hitung otomatis dengan `python3 scripts/audio/eleven_prompt.py <naskah> --format <format>`. Angka kata/menit di §2 adalah acuan gaya penulisan, bukan alasan mempercepat suara.

## 2. Tempo bicara (terukur)
| Ukuran | A | B | C | Aturan standar |
|---|---|---|---|---|
| Kata/menit keseluruhan | 150 | 132 | 139 | **130–150** |
| Kata/menit saat bicara (tanpa jeda) | 181 | 164 | 188 | **160–190** |
| Porsi waktu berbicara | 83% | 81% | 74% | **74–83%** (sisanya jeda & napas) |
| Kata per kalimat (rata-rata) | 6,6 | 10,8 | 6,7 | **4–10**, maks 18 |
| Durasi per kalimat | 2,6 dtk | 4,9 dtk | 2,9 dtk | **1–3,5 dtk** ideal, maks 7 dtk |

- Kalimat **satu gagasan**; kalimat >12 kata hanya untuk rangkaian langkah yang visualnya jelas (B), selebihnya dipecah.
- Kata/angka kunci **diperlambat ±40%** (±1,6–1,9 kata/dtk, dibanding ±2,6 rata-rata): contoh "7. Padam" (1,6), "2 meter, menyala. 5 meter, menyala." (1,8), "Ini namanya jembatan batu pijak." (1,9). Kalimat punchline komedi justru **dipercepat** (3,5–3,7 kata/dtk), mis. "Meteran kamu kok muter ke belakang?".

## 3. Jeda
- **Antar kalimat: 0,2–0,55 dtk** (median ±0,33 dtk di A/B, ±0,38 dtk di C). Tidak ada ruang kosong >0,7 dtk.
- **Jeda dramatis 0,5–0,65 dtk** hanya sebelum pembalikan/pengungkapan (C: 8 kali; B: 2 kali; A: 0). Contoh: sebelum "Lilin itu bukan ritual." (0,56) dan "3 hari kemudian…" (0,64).
- **Jeda dalam kalimat (>0,3 dtk antar kata)**: ±11% dari kata (A, B), ±20% (C, misteri). Jeda napas/tekanan ini yang membuat narasi terdengar manusia; jangan dirapatkan ke 0.
- Kalimat bersambung langsung (jeda 0) hanya pada pasangan yang satu napas: "Lampu kamar nyala. Sekarang…", "1.000 kucing muter barengan.".

## 4. Intonasi (pola nada & energi)
Terukur dari pelacak nada (F0) per kalimat; semiton = st, relatif terhadap median pembicara.

**Rentang hidup, tidak monoton**: median F0 ±143–158 Hz; persentil 5–95 ±87–107 Hz s.d. ±250–400 Hz; simpangan baku 4,8–6,7 st; rentang per kalimat median ±15 st (7–27 st).

**Aturan intonasi per fungsi kalimat:**

| Fungsi | Nada | Rentang | Kecepatan | Energi | Contoh terukur |
|---|---|---|---|---|---|
| **Setup / menyambung** ("Jadi…", "Tapi…", "Masalahnya…") | akhir **naik tipis atau datar** | sedang | normal | normal | "Jadi kamu pinjem kucing satu kampung." (akhir +11 st) |
| **Punchline / akibat lucu** | akhir **turun tajam** (−7…−8 st) | lebar | cepat di awal, jatuh di akhir | normal | "…jatuh sambel duluan." (−7,8), "Kucingnya mendarat." (−8,1) |
| **Ketegangan / hitung mundur** | rata-rata **naik +4…+8 st**, tiap langkah makin tinggi | **sangat lebar 20–27 st** | pelan, tahan | normal | "2 meter, masih menyalah." (+7,0; rentang 25,6), "Raka turun 1 meter, 2 meter…" (+8,3; akhir +12) |
| **Pengungkapan serius / klimaks** | **turun −2…−4 st**, akhir menurun | sempit | **melambat** | **lebih pelan −3…−4 dB** | "Lilin itu bukan ritual." (−2,8), "Lilin itu, yang mati menggantikan kamu." (−4,3; pelan) |
| **Pertanyaan retoris / kejutan kecil** | naik di kata tanya, akhir turun | lebar | cepat | normal | "Sumur kok ditanya lilin?" (+6,1; akhir −10), "Meteran kamu kok muter ke belakang?" (rentang 20,5) |
| **Penutup ke penonton** | datar-hangat, tidak naik tinggi | sempit | normal | **paling pelan di video** (A: −5 dB) | "Habis ini, mau kita bongkar apa?" (akhir +1,7; energi terendah) |

**Pola akhir kalimat per format** (menentukan "rasa" video):
- **A komedi**: ±50% akhir naik/menggantung (penonton menunggu lanjutannya), ±40% turun (hanya pada punchline).
- **B panduan**: ±58% akhir turun (tegas, informatif), kalimat "Tapi…" membuka dengan nada naik (+3…+5 st).
- **C misteri**: ±75% akhir turun (berwibawa, serius); kenaikan nada hanya pada kalimat tegang.

**Energi (loudness)**: dinamika rapat (kompresi lembut), tetapi kalimat klimaks dan penutup sengaja **−3…−4 dB** dari rata-rata; jangan mengeraskan klimaks.

**Pemetaan ke ElevenLabs (standar)**: tiap fungsi kalimat di atas diberi tag `eleven_v4` sesuai tabel `audio-voice.md` §0a (setup → `[playful]`/`[curious]`, punchline → `[deadpan]`/`[laughs]`, angka besar → `[excited]`, fakta → `[serious]`, sebelum twist → `[mysterious]`/`[nervous]`, pengungkapan → `[softly]`). **Pemetaan ke VoxCPM2 (cadangan)**: A → emosi `halus`/`santai` + `vo_halus.py`; B → `narasi`; C → `tegang` pada hitung mundur lalu `bisik` pada baris pengungkapan. Per baris naskah boleh beda emosi; pilih take Whisper ≥ 0,95 yang pola akhirnya cocok dengan tabel (setup naik, punchline turun). Bila TTS tidak mampu, atur di naskah: pisah kalimat, tambah koma, ubah urutan kata supaya kata penting ada di akhir.

## 5. Struktur cerita per format
Semua format sama dalam satu hal: **tiap kalimat menjawab sesuatu dan membuka pertanyaan berikutnya**, tanpa kalimat penyangga.

### A. Komedi eskalasi berantai ("Gimana kalo…")
| Babak | Waktu | Isi |
|---|---|---|
| Hook | 0–8 dtk | Dua "hukum" yang sudah dipercaya orang bertabrakan ("Kalo kamu A, pasti X. Kalo kamu B, pasti Y."), lalu "Gimana kalo A + B?" |
| Konflik | 8–20 dtk | Aturan main dan hitungan lucu yang naik cepat; kalimat ≤ 7 kata |
| Eskalasi | 20–40 dtk | **Solusi → masalah baru → solusi absurd** ("Tapi satu kucing cuma kuat satu lampu. Jadi kamu pinjem kucing satu kampung. 1.000 kucing.") Skala membesar |
| Pembalikan | 40–52 dtk | Masalah balik ke penonton lewat tokoh baru (otoritas/PLN); yang rugi jadi untung |
| Payoff | 52–63 dtk | Gelar absurd ("Selamat, kamu udah bikin …") + pertanyaan ke penonton |

### B. Panduan masalah → solusi (proyek nyata)
- Kerangka: **tujuan jelas → (Tapi [masalah]. Jadi kamu [solusi].) × 5–6 → hasil + ajakan.** Konektor "Tapi / Jadi" di awal kalimat dipakai tiap 8–15 dtk.
- Tiap solusi **tampak jelas di layar** langkah demi langkah (cor tiang, susun batu satu per satu); angka & nama benda disebut.
- Tutup dengan hasil yang diinginkan ("halaman sempit pun jadi tempat paling adem") + ajakan komentar. Kalimat bisa panjang (≤ 18 kata) bila memuat langkah; tetap beri 1 gag kecil tiap ±15 dtk agar tidak datar.

### C. Misteri → penjelasan sains (fiksi berbasis fakta)
| Babak | Waktu | Isi |
|---|---|---|
| Hook | 0–11 dtk | **Aturan/larangan aneh** di tempat tertentu + akibatnya ("tanpa tawar") |
| Tokoh peremeh | 11–17 dtk | Tokoh luar menertawakan; satu kalimat pendek ejekan |
| Ritual / hitung mundur | 17–32 dtk | Tahap angka berulang dengan ketegangan naik (2 m, 4 m, 6 m, 7: padam), lalu keputusan tegas tokoh bijak tanpa penjelasan |
| Motif & pelanggaran | 32–45 dtk | Alasan tokoh meremehkan melanggar ("dibayar per hari"); suasana makin sunyi |
| Bahaya | 45–60 dtk | Dampak fisik terasa (kepala berat, napas pendek); **penyelamatan datang dari ritual yang diejek** |
| Penjelasan sains | 60–72 dtk | "Bukan setan, tapi [fakta]" dalam 2–3 kalimat jelas |
| Twist & callback | 72–99 dtk | Kalimat bijak yang membalik makna ritual ("Lilin itu yang mati menggantikan kamu"), tokoh meremehkan jadi pelaku ritual, **kejutan akhir** (tokoh bijak sudah turun lebih dulu) |

## 6. Bahasa & perangkat naratif
- **Bahasa lisan Indonesia**, tanpa "Anda"; A & B memakai orang kedua **"kamu"** (penonton jadi pelaku), C memakai orang ketiga dengan nama tokoh (Raka, Pak Karso), nada serius-puitis.
- **Konektor pembuka kalimat**: Tapi / Jadi / Masalahnya / Ternyata / Terus / Lalu / Sekarang. Konektor ini menciptakan rantai sebab-akibat.
- **Angka & benda konkret selalu disebut** (1.000 kucing, 7 meter, 3 hari). Angka dibaca lengkap di naskah.
- **Pola tiga**: A "Rotinya dijilatin sampai abis. Kucingnya mendarat. Kampung kamu gelap lagi."; C "2 meter… 4 meter… 6 meter… 7. Padam."
- **Running gag/callback**: satu benda/aturan yang kembali (mentega → sambel; lilin turun lebih dulu → Pak Karso sudah turun).
- **Skala naik terus**: satu → banyak → satu kota → di luar bumi (A); 2 → 7 meter (C).
- **Pembalikan peran**: yang rugi jadi untung (A), yang meremehkan jadi pelaku (C).
- **Fakta nyata** dicatat sumbernya; klaim belum pasti dinarasikan "konon/menurut laporan".

## 7. Hook (0–3 dtk)
- **Kalimat pertama** salah satu dari: (a) dua fakta yang dipercaya orang saling bertabrakan (A), (b) tujuan proyek yang langsung dikerjakan "Kalo kamu bongkar halaman depan…" (B), (c) aturan/larangan aneh dengan akibat ("Di kampung ini, tak ada yang boleh turun ke sumur sebelum…") (C). Tanpa salam, tanpa judul, tanpa "halo guys".
- Pola "Pria ini [hal absurd]…" **tidak lagi wajib**; boleh dipakai bila ceritanya memang tokoh nyata.
- Visual frame 0 tetap langsung di tengah aksi (Standar Inti no. 8).
- Uji 3 detik: orang asing harus bertanya "terus gimana?" atau "kenapa?".
- **Suara pembuka penuh, tidak berbisik** (permintaan pengguna 14 Des 2026): 3 kalimat pertama diucapkan jelas dan bertenaga, juga di format misteri. Suasana seram dibangun lewat musik, SFX, dan visual, bukan bisikan. `[whispers]`/`[softly]` hanya untuk pengungkapan di tengah/akhir (`audio-voice.md` §0a; dicek otomatis `eleven_prompt.py`).

## 8. Penutup
- A & B: **gelar/hasil** ("Selamat, kamu udah bikin …") lalu **ajakan komentar atau pertanyaan** ("Habis ini, mau kita bongkar apa?" / "Tulis di komentar"), diucapkan hangat dan pelan.
- C: **twist yang membalik makna** (tanpa ajakan), cukup 1–2 kalimat setelah kejutan.
- Tanpa "jangan lupa subscribe", tanpa ringkasan panjang.

## 9. Kerangka naskah (isi slot)
```
HOOK (1–2 kalimat, ≤ 8 kata):  [Fakta/aturan A]. [Fakta/aturan B]. / [Aturan aneh + akibat]
PREMIS (1–2 kalimat):          Gimana kalo [A+B]? / [Tokoh + syarat]
RANTAI (10–24 kalimat):        Tapi/Masalahnya [masalah konkret + angka]. Jadi [solusi absurd/nyata + benda].
PEMBALIKAN (2–3 kalimat):      [otoritas/tokoh baru] datang → [yang rugi jadi untung / yang meremehkan terkena].
PAYOFF (1–2 kalimat):          Selamat, kamu udah [gelar absurd]. / [Twist makna].
PENUTUP (1 kalimat):           Habis ini, mau [aksi lanjutan]? / (C: tanpa)
```

### 9b. Kolom aksi di naskah (wajib sejak 11 Des 2026)
Gerakan tokoh direncanakan **bersama naskah**, bukan dipikirkan belakangan saat membangun adegan. Berkas
`scripts/naskah/<slug>.json` memakai baris `[emosi, teks]` atau `[emosi, teks, aksi]`:
```json
{"scene": "motif", "lines": [
  ["datar", "Biar hemat, kakus dia gali empat meter dari sumur.", {"tokoh": "raka", "aksi": "gali", "kata": "gali"}],
  ["datar", "Tiap subuh, Mbah Sumi tabur dedak ke sumur.",        {"tokoh": "mbah", "aksi": "tabur", "kata": "tabur"}],
  ["serius", "Lele makan jentik nyamuk.",                          {"tokoh": "raka", "aksi": "reaksi:think", "kata": "jentik"}]
]}
```
- `aksi` = id di pustaka `ACTIONS` (`character-action.md` §5c) atau `reaksi:<gestur>` (`emph`, `think`, `shrug`, `nod`, …)
  untuk kalimat tanpa tindakan; `kata` = kata kerja/pemicu yang menjadi frame kontak setelah pewaktuan Whisper.
- Kalimat yang menyebut tindakan tokoh **wajib** punya `aksi` fisik (bukan sekadar reaksi). Tulis kata kerja yang bisa
  digambar ("dia gali", "dia tarik timba") daripada ringkasan ("dia bikin kakus").
- Sebelum suara dibuat: semua `aksi` sudah ada di pustaka (buat yang belum ada, `character-action.md` §5c).
- Elemen tambahan setelah `teks`: **string** = nama suara pengganti (format lama `voice_vox.py`), **objek** = kolom aksi. `voice_vox.py` mengabaikan objek aksi; skrip `build_<slug>.py` yang membaca naskah wajib memakai `ln[0], ln[1]` (bukan membongkar seluruh baris).

## 10. Checklist QA narasi (lulus/gagal sebelum suara & render)
1. Durasi VO akhir **60–100 dtk** dan sesuai format (A 60–65, B 85–95, C 95–100).
2. Kecepatan keseluruhan **130–150 kata/menit**; saat bicara 160–190.
3. Rata-rata kalimat **4–10 kata**; tidak ada kalimat >18 kata; tidak ada kalimat >7 dtk.
4. Jeda antar kalimat 0,2–0,55 dtk; tidak ada >0,7 dtk; jeda dramatis hanya sebelum pembalikan.
5. Simpangan baku nada **≥ 4,5 st** (tidak monoton); punchline turun, setup menggantung, hitung mundur naik.
6. Kalimat klimaks & penutup **−3…−4 dB** dari rata-rata; kata kunci diperlambat.
7. Tiap 2,5–5 dtk ada gagasan/aksi baru; tidak ada kalimat penyangga.
8. Setiap kata kunci, angka, benda punya visual di layar (±0,2 dtk dari timestamp kata).
9. Ada satu running gag/callback dan satu pembalikan peran/skala.
10. Penutup sesuai format (ajakan komentar atau twist).
11. Setiap kalimat yang menyebut tindakan tokoh punya kolom `aksi` fisik, dan aksinya sudah ada di pustaka `ACTIONS` (§9b).
12. Setelah render: still di frame kata kerja tiap aksi menunjukkan tokoh sedang mengerjakannya (alat terlihat, kontak di kata ±0,1 dtk).

## 11. Dampak ke produksi & yang tidak ditiru
- **Render**: hingga 3.000 frame @30 fps (±8–14 menit di T4, kira-kira dua kali video 50 dtk); jalankan `colab stop` setelahnya.
- **Visual**: adegan per kalimat/klausa (±25–35 beat), kamera tetap fly-through shot 3–10 dtk; tokoh default Hacker Gagal.
- **Narator**: ElevenLabs "Hary" `eleven_v4` + tag ekspresi (`audio-voice.md` §0); suara pribadi pengguna / `dodi` / `ara` (VoxCPM2) cadangan. Suara kreator lain tidak diklon.
- **Tidak ditiru**: isi cerita & lelucon, merek, visual 3D dan subtitle satu kata mereka. Tiap video wajib topik dan lelucon orisinal.
- Rincian pengisi suara & pasca-proses: [`audio-voice.md`](./audio-voice.md), [`narasi-gimana-kalo.md`](./narasi-gimana-kalo.md) (khusus format A).
