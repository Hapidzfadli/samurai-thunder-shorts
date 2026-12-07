# Katalog Kit Efek Suara CC0 (PZClip)

Total: **54 efek** prosedural CC0 (`44,1 kHz`, mono, puncak `0,9`), tersebar di **8 kategori**.

- Pemakaian Python: `from sfx_kit import kit` -> `put(out, kit("petir_retak"), t, 0.9)` atau `bed(out, kit("hujan", dur=8), t0, t1, 0.35)`
- Pemakaian Remotion: `<Audio src={staticFile("sfx/cuaca/petir_retak.wav")} />`

## Kategori `cuaca` (7)

| Nama | Durasi | Loop | File | Deskripsi |
|---|---:|:---:|---|---|
| `hujan` | 6.00 dtk | Ya | `sfx/cuaca/hujan.wav` | Hujan sedang berulang halus |
| `hujan_deras` | 6.00 dtk | Ya | `sfx/cuaca/hujan_deras.wav` | Hujan badai deras berulang |
| `angin` | 6.00 dtk | Ya | `sfx/cuaca/angin.wav` | Embusan angin luar ruangan |
| `angin_kencang` | 5.00 dtk | Ya | `sfx/cuaca/angin_kencang.wav` | Angin kencang menderu |
| `petir_retak` | 2.40 dtk | Tidak | `sfx/cuaca/petir_retak.wav` | Sambaran petir retak tajam + gema |
| `guntur` | 3.20 dtk | Tidak | `sfx/cuaca/guntur.wav` | Guntur jauh menggema |
| `ombak` | 6.00 dtk | Ya | `sfx/cuaca/ombak.wav` | Deburan ombak laut berulang |

## Kategori `listrik_api` (7)

| Nama | Durasi | Loop | File | Deskripsi |
|---|---:|:---:|---|---|
| `api_percik` | 1.40 dtk | Tidak | `sfx/listrik_api/api_percik.wav` | Percikan api & gesekan logam |
| `api_unggun` | 5.00 dtk | Ya | `sfx/listrik_api/api_unggun.wav` | Kobaran & letupan kayu bakar |
| `ledakan` | 1.90 dtk | Tidak | `sfx/listrik_api/ledakan.wav` | Ledakan berat sub-bass + blast |
| `listrik_dengung` | 4.00 dtk | Ya | `sfx/listrik_api/listrik_dengung.wav` | Dengung transformator/tegangan tinggi |
| `listrik_sengat` | 0.42 dtk | Tidak | `sfx/listrik_api/listrik_sengat.wav` | Sengatan busur listrik singkat |
| `uap_semprot` | 0.55 dtk | Tidak | `sfx/listrik_api/uap_semprot.wav` | Semburan uap tekanan tinggi (SteamWipe) |
| `desis_panas` | 1.60 dtk | Tidak | `sfx/listrik_api/desis_panas.wav` | Desis penggorengan/logam panas |

## Kategori `benda` (9)

| Nama | Durasi | Loop | File | Deskripsi |
|---|---:|:---:|---|---|
| `hentak_bass` | 0.65 dtk | Tidak | `sfx/benda/hentak_bass.wav` | Hantaman sub-bass sinematik hook/klimaks |
| `debam` | 0.25 dtk | Tidak | `sfx/benda/debam.wav` | Benda jatuh/terbentur tumpul |
| `klik_kayu` | 0.12 dtk | Tidak | `sfx/benda/klik_kayu.wav` | Ketukan kayu/mekanik singkat |
| `kentongan` | 1.04 dtk | Tidak | `sfx/benda/kentongan.wav` | Kentongan bambu beruntun |
| `pintu_derit` | 0.90 dtk | Tidak | `sfx/benda/pintu_derit.wav` | Derit engsel pintu tua |
| `pintu_banting` | 0.55 dtk | Tidak | `sfx/benda/pintu_banting.wav` | Pintu terbanting keras |
| `kaca_pecah` | 0.85 dtk | Tidak | `sfx/benda/kaca_pecah.wav` | Kaca pecah berhamburan |
| `logam_bentur` | 0.90 dtk | Tidak | `sfx/benda/logam_bentur.wav` | Benturan besi/logam nyaring |
| `kertas_robek` | 0.70 dtk | Tidak | `sfx/benda/kertas_robek.wav` | Kertas diremas/dilempar |

## Kategori `gerak` (7)

| Nama | Durasi | Loop | File | Deskripsi |
|---|---:|:---:|---|---|
| `langkah_kaki` | 1.61 dtk | Tidak | `sfx/gerak/langkah_kaki.wav` | Langkah kaki 4 ketuk ritmis |
| `desir_cepat` | 0.35 dtk | Tidak | `sfx/gerak/desir_cepat.wav` | Swoosh gerakan cepat / transisi kamera |
| `lesat` | 0.35 dtk | Tidak | `sfx/gerak/lesat.wav` | Benda kecil melesat cepat |
| `pantul_komik` | 0.35 dtk | Tidak | `sfx/gerak/pantul_komik.wav` | Efek pegas/komik memantul |
| `teguk` | 0.25 dtk | Tidak | `sfx/gerak/teguk.wav` | Menelan/kaget komik |
| `pasir_tuang` | 1.80 dtk | Tidak | `sfx/gerak/pasir_tuang.wav` | Butiran pasir/beras dituang |
| `gemerisik` | 1.20 dtk | Tidak | `sfx/gerak/gemerisik.wav` | Gemerisik dedaunan/pakaian |

## Kategori `ui` (7)

| Nama | Durasi | Loop | File | Deskripsi |
|---|---:|:---:|---|---|
| `pop` | 0.12 dtk | Tidak | `sfx/ui/pop.wav` | Pop gelembung/callout muncul |
| `bip` | 0.12 dtk | Tidak | `sfx/ui/bip.wav` | Bip digital bersih |
| `hud_hitung` | 0.22 dtk | Tidak | `sfx/ui/hud_hitung.wav` | Bunyi HUD progres/tahap |
| `kamera_jepret` | 0.45 dtk | Tidak | `sfx/ui/kamera_jepret.wav` | Jepret kamera + kilat |
| `lonceng_ting` | 1.10 dtk | Tidak | `sfx/ui/lonceng_ting.wav` | Ting lonceng ide/jawaban benar |
| `kilau_berhasil` | 0.85 dtk | Tidak | `sfx/ui/kilau_berhasil.wav` | Arpeggio kilau sukses/payoff |
| `alarm_salah` | 0.42 dtk | Tidak | `sfx/ui/alarm_salah.wav` | Buzz peringatan gagal/salah |

## Kategori `kendaraan` (7)

| Nama | Durasi | Loop | File | Deskripsi |
|---|---:|:---:|---|---|
| `kereta_lewat` | 2.60 dtk | Tidak | `sfx/kendaraan/kereta_lewat.wav` | Kereta uap melintas Doppler 3 lapis |
| `mesin` | 5.00 dtk | Ya | `sfx/kendaraan/mesin.wav` | Mesin kendaraan/lokomotif idle berulang |
| `mesin_ngebut` | 2.50 dtk | Tidak | `sfx/kendaraan/mesin_ngebut.wav` | Mesin akselerasi putaran tinggi |
| `klakson` | 0.55 dtk | Tidak | `sfx/kendaraan/klakson.wav` | Klakson mobil klasik dua nada |
| `rem_decit` | 1.20 dtk | Tidak | `sfx/kendaraan/rem_decit.wav` | Decit rem mendadak/ban selip |
| `baling_kipas` | 4.00 dtk | Ya | `sfx/kendaraan/baling_kipas.wav` | Putaran kipas/baling-baling |
| `drone_dengung` | 4.00 dtk | Ya | `sfx/kendaraan/drone_dengung.wav` | Dengung baling-baling drone |

## Kategori `makhluk` (5)

| Nama | Durasi | Loop | File | Deskripsi |
|---|---:|:---:|---|---|
| `burung_hantu` | 0.90 dtk | Tidak | `sfx/makhluk/burung_hantu.wav` | Suara hu-huu burung hantu malam |
| `jangkrik` | 5.00 dtk | Ya | `sfx/makhluk/jangkrik.wav` | Jangkrik malam berulang |
| `cit_tikus` | 0.70 dtk | Tidak | `sfx/makhluk/cit_tikus.wav` | Cicit tikus/hewan kecil |
| `kicau_burung` | 0.90 dtk | Tidak | `sfx/makhluk/kicau_burung.wav` | Kicau burung pagi 3 nada |
| `serangga_dengung` | 3.50 dtk | Ya | `sfx/makhluk/serangga_dengung.wav` | Dengung lebah/serangga terbang |

## Kategori `suasana` (5)

| Nama | Durasi | Loop | File | Deskripsi |
|---|---:|:---:|---|---|
| `ruang` | 5.00 dtk | Ya | `sfx/suasana/ruang.wav` | Ambience ruangan hening |
| `ruang_ramai` | 5.00 dtk | Ya | `sfx/suasana/ruang_ramai.wav` | Suasana ruangan dengan gumaman pelan |
| `kabel_tegang` | 1.30 dtk | Tidak | `sfx/suasana/kabel_tegang.wav` | Kabel baja putus/denting tegang |
| `logam_mengerang` | 2.20 dtk | Tidak | `sfx/suasana/logam_mengerang.wav` | Derit rangka besi menahan beban |
| `beton_runtuh` | 1.60 dtk | Tidak | `sfx/suasana/beton_runtuh.wav` | Runtuhan batu/beton keras |
