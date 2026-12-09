# Papan Cerita — `<slug>` (template)

Dibuat **setelah naskah**, sebelum lembar pemeran. Disimpan sebagai `docs/papan-cerita/<slug>.md` lalu
disetujui pengguna (★). Angka detik mengikuti naskah (perkiraan ±175 kata/menit; disesuaikan setelah suara jadi).

## 1. Tabel Narasi ↔ Adegan
Satu baris per klausa narasi. Kolom "Gerakan tokoh" memakai **nama gerakan** yang sama dengan daftar di §2.

| # | Detik | Narasi (kata persis) | Yang tampil di layar | Kamera | Tokoh & gerakan | Efek / properti / teks diegetik | SFX |
|---|---|---|---|---|---|---|---|
| 1 | 0,0–2,5 | "Pria ini …" | (aksi absurd sudah terjadi, frame 0) | rendah, dorong maju | Dimas: `lompat` → `jatuh_lumpur` | lumpur muncrat (frame 20), guncang | cipratan, sub-drop |
| 2 | 2,5–5,0 | "…" | … | … | Pak RT: `tunjuk`, Bu Ijah: `mencuci` | … | … |

Aturan isi:
- Setiap kata kunci narasi punya gambar yang **memperlihatkannya** di dunia (bukan hanya disebut).
- Hook frame 0 sudah aksi; benturan pertama ≤ 1,3 dtk.
- Kamera: shot 3–10 dtk, tokoh utama utuh di bingkai, tidak tertutup tiang/dinding.

## 2. Daftar Gerakan Tokoh (ringkasan dari tabel)
Semua gerakan yang muncul di kolom "Tokoh & gerakan", digabung per tokoh. Gerakan yang belum ada di
`src/videos/uji-acuan/gerakan2d.tsx` dibuat **seperlunya** (hanya yang dipakai cerita), lalu tampil di
**Lembar Gerakan** (`<LembarGerakan>`) untuk disetujui bersama lembar pemeran (★).

| Tokoh | Gerakan | Dipakai di baris | Status | Keterangan gerak (yang harus terlihat) |
|---|---|---|---|---|
| Dimas | `jalan` | 3, 7 | ada (`JALAN`) | kaki & lengan berayun |
| Dimas | `lompat` | 1, 6 | ada (`LOMPAT`) | ancang → tolak → melayang → mendarat |
| Dimas | `jatuh_lumpur` | 1, 6 | **baru** | tengkurap → angkat kepala → duduk cemong |
| Bu Ijah | `mencuci` | 2 | ada (`MENCUCI`) | menggosok bergantian di depan badan + bak cuci 3D |

## 3. Properti & efek yang perlu dibuat
| Properti / efek | Dipakai di baris | Dibuat dengan |
|---|---|---|
| bak cuci | 2 | properti 3D prosedural (`props.tsx`) |
| lumpur muncrat | 1, 6 | `Percik` + `Kepulan` (`efek.tsx`) |
