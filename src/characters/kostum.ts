/* ================================================================== */
/* KOSTUM SIAP PAKAI per profesi + penyesuaian cerita (13 Des 2026).    */
/*   { ...KOSTUM.ojol, ...warga }      → kostum profesi                  */
/*   pakaiKostum(warga, "petani")      → gabung aman (hijab dipertahankan)*/
/*   kostumDariCerita("tukang ojek…")  → nama kostum dari kata kunci     */
/*   KOSTUM_LOKASI.pasar               → daftar kostum figuran per lokasi*/
/*   kondisiAt(f, [[0,{}],[300,{lumpur:1}]]) → baju makin kotor per alur  */
/* ================================================================== */
import type { RetroParams } from "./drawRetro";
import type { AksItem, Kondisi } from "./pakaian";

export type NamaKostum =
  | "petani" | "ojol" | "guru" | "dokter" | "satpam" | "tukang" | "pedagang" | "santri" | "ibuRumah"
  | "anakSD" | "anakSMP" | "anakSMA" | "pns" | "nelayan" | "petugasBMKG" | "polisi" | "mahasiswa" | "kantoran" | "wartawan" | "pemancing" | "tentara" | "komandan";

type Kostum = Partial<RetroParams> & { label: string; anak?: boolean };

export const KOSTUM: Record<NamaKostum, Kostum> = {
  petani: { label: "Petani", shirt: "#7a8a5a", pants: "#3a3a40", pantsFrac: 0.28, hat: "caping", hatColor: "#d9b878", aksesori: ["handuk", { jenis: "sepatuBot", warna: "#2b2b30" }] },
  ojol: { label: "Ojol", shirt: "#1fa84a", pants: "#2a2f3a", aksesori: ["jaketOjol", { jenis: "helmMotor", warna: "#1fa84a" }, "kotakOjol", "jamTangan"] },
  guru: { label: "Guru", shirt: "#7a4a2a", motif: "batik", motifWarna: "#e8c890", pants: "#2a2a30", collar: true, buttons: true, aksesori: ["idKantor", "kacamataBaca", "jamTangan"] },
  dokter: { label: "Dokter", shirt: "#bfe0f0", pants: "#3a4050", collar: true, aksesori: ["jasLab", "stetoskop", "idKantor"] },
  satpam: { label: "Satpam", shirt: "#d9c49a", pants: "#4a3a2a", pantsFrac: 0.24, hat: "police", hatColor: "#3a2e22", badge: "#e8c050", belt: "#1c1a18", nametag: true, collar: true, aksesori: ["jamTangan"] },
  tukang: { label: "Tukang", shirt: "#c0622c", pants: "#5a4a3a", aksesori: ["helmProyek", "rompiProyek", { jenis: "sepatuBot", warna: "#3a3a30" }, "kunciGantung"], kondisi: { debu: 0.3 } },
  pedagang: { label: "Pedagang", shirt: "#e2a23a", pants: "#3a3a40", apron: "#3a6ab0", aksesori: ["tasPinggang", "handuk", "sandal"] },
  santri: { label: "Santri", shirt: "#f4f2ec", buttons: true, hat: "peci", aksesori: [{ jenis: "sarung", warna: "#3a5a7a" }, { jenis: "sandal", warna: "#3a3a40" }] },
  ibuRumah: { label: "Ibu rumah tangga", shirt: "#e06a8a", motif: "bunga", pants: "#7a3a5a", pantsFrac: 0.12, aksesori: ["sandal"] },
  anakSD: { label: "Anak SD", anak: true, shirt: "#f6f4ee", pants: "#b0303a", pantsFrac: 0.36, tie: "#b0303a", aksesori: [{ jenis: "ransel", warna: "#3a7ac0" }, "sepatuSekolah"] },
  anakSMP: { label: "Anak SMP", anak: true, shirt: "#f6f4ee", pants: "#26355e", pantsFrac: 0.34, tie: "#26355e", aksesori: [{ jenis: "ransel", warna: "#2a2a30" }, "sepatuSekolah"] },
  anakSMA: { label: "Anak SMA", shirt: "#f6f4ee", pants: "#8a8a92", pantsFrac: 0.3, tie: "#7a7a82", aksesori: [{ jenis: "tasSelempang", warna: "#2a2a30" }, "sepatuSekolah"] },
  pns: { label: "PNS", shirt: "#b8a27a", pants: "#3a3a40", collar: true, pocket: true, pen: "#2a2a30", nametag: true, belt: "#1c1a18", aksesori: ["idKantor", "jamTangan"] },
  nelayan: { label: "Nelayan", shirt: "#2f6db5", motif: "garis", pants: "#3a3a40", hat: "caping", hatColor: "#c9a86a", aksesori: ["handuk", { jenis: "sepatuBot", warna: "#e2b23a" }], kondisi: { basah: 0.35 } },
  petugasBMKG: { label: "Petugas BMKG", shirt: "#2a4a8a", pants: "#2a2a30", aksesori: [{ jenis: "jaket", warna: "#2a4a8a" }, "idKantor"] },
  polisi: { label: "Polisi", shirt: "#8a6a4a", pants: "#4a3424", hat: "police", hatColor: "#5a4030", badge: "#e8c050", belt: "#1c1a18", collar: true, pocket: true, aksesori: ["jamTangan"] },
  mahasiswa: { label: "Mahasiswa", shirt: "#b0383a", motif: "kotak", pants: "#2a3550", aksesori: ["ransel", "jamTangan", "sandal"] },
  kantoran: { label: "Pegawai kantor", shirt: "#f2f0ea", pants: "#2a2a30", collar: true, tie: "#2a4a8a", aksesori: ["idKantor", "jamTangan", "tasSelempang"] },
  wartawan: { label: "Wartawan", shirt: "#5a6a50", pants: "#3a3a40", aksesori: ["kamera", "idKantor", "tasSelempang"] },
  tentara: { label: "Tentara", shirt: "#5e6e3e", motif: "loreng", motifWarna: "#3a3020", pants: "#4c5634", pantsFrac: 0.34, hat: "helm", hatColor: "#5a6a3a", belt: "#1c1a18", pocket: true, collar: true, nametag: true, aksesori: [{ jenis: "sepatuBot", warna: "#1e1c1a" }] },
  komandan: { label: "Komandan", shirt: "#5e6e3e", motif: "loreng", motifWarna: "#3a3020", pants: "#4c5634", pantsFrac: 0.34, hat: "baret", hatColor: "#3a5a2a", belt: "#1c1a18", pocket: true, collar: true, nametag: true, badge: "#e8c050", aksesori: [{ jenis: "sepatuBot", warna: "#1e1c1a" }, "jamTangan"] },
  pemancing: { label: "Pemancing", shirt: "#4a7c3a", motif: "loreng", pants: "#3a3a30", hat: "caping", hatColor: "#c9a86a", aksesori: ["kacamataHitam", "sandal"] },
};
export const NAMA_KOSTUM = Object.keys(KOSTUM) as NamaKostum[];

/** Gabung kostum ke tokoh/warga: bentuk badan, kulit, umur, ekspresi tetap; hijab dipertahankan
 *  (topi seragam diganti hijab, helm tetap dipakai di atas hijab); aksesori digabung. */
export const pakaiKostum = <T extends RetroParams>(base: T, nama: NamaKostum, tambahan: AksItem[] = []): T => {
  const { label: _l, anak: _a, ...k } = KOSTUM[nama];
  const out = { ...base, ...k } as T;
  const helm = (k.aksesori ?? []).concat(tambahan).some((a) => /^helm/.test(typeof a === "string" ? a : a.jenis));
  if (base.hat === "hijab") { out.hat = "hijab"; out.hatColor = base.hatColor; }
  else if (helm && !k.hat) out.hat = "none";
  out.aksesori = [...(base.aksesori ?? []), ...(k.aksesori ?? []), ...tambahan];
  return out;
};

/** Kata kunci cerita → kostum (pertama yang cocok). */
const KATA: [RegExp, NamaKostum][] = [
  [/ojol|ojek|gojek|grab|kurir|antar makanan/i, "ojol"],
  [/sawah|petani|cangkul|padi|panen|ladang/i, "petani"],
  [/nelayan|perahu|laut|jaring ikan/i, "nelayan"],
  [/pemancing|mancing|kail/i, "pemancing"],
  [/dokter|rumah sakit|puskesmas|perawat|klinik/i, "dokter"],
  [/satpam|security|penjaga/i, "satpam"],
  [/tukang|proyek|bangunan|kuli|semen|las/i, "tukang"],
  [/pasar|pedagang|jualan|warung|penjual/i, "pedagang"],
  [/santri|pesantren|ngaji|masjid|musala|mushola/i, "santri"],
  [/anak sd|murid sd|sekolah dasar/i, "anakSD"],
  [/smp/i, "anakSMP"],
  [/sma|smk/i, "anakSMA"],
  [/guru|mengajar|kelas/i, "guru"],
  [/bmkg|gempa|cuaca|seismograf/i, "petugasBMKG"],
  [/komandan|jenderal|perwira/i, "komandan"],
  [/tentara|prajurit|tni|serdadu|perang/i, "tentara"],
  [/polisi|polantas|tilang/i, "polisi"],
  [/pns|kelurahan|kecamatan|dinas/i, "pns"],
  [/mahasiswa|kampus|kuliah|skripsi/i, "mahasiswa"],
  [/kantor|karyawan|rapat|meeting/i, "kantoran"],
  [/wartawan|reporter|jurnalis|liputan/i, "wartawan"],
  [/ibu rumah|emak|ibu-ibu|dapur/i, "ibuRumah"],
];
export const kostumDariCerita = (teks: string): NamaKostum | undefined => KATA.find(([re]) => re.test(teks))?.[1];

/** Figuran per lokasi adegan (dipakai wargaAcak({ lokasi })). */
export type Lokasi = "kampung" | "pasar" | "sawah" | "sekolah" | "proyek" | "masjid" | "kantor" | "pantai" | "rumahSakit" | "jalan" | "kampus";
export const KOSTUM_LOKASI: Record<Lokasi, NamaKostum[]> = {
  kampung: ["ibuRumah", "pedagang", "ojol", "petani", "santri", "anakSD"],
  pasar: ["pedagang", "pedagang", "ibuRumah", "ojol", "satpam"],
  sawah: ["petani", "petani", "petani", "anakSD"],
  sekolah: ["anakSD", "anakSD", "anakSMP", "guru", "satpam"],
  proyek: ["tukang", "tukang", "tukang", "satpam"],
  masjid: ["santri", "santri", "ibuRumah"],
  kantor: ["kantoran", "kantoran", "pns", "satpam"],
  pantai: ["nelayan", "nelayan", "pemancing", "pedagang"],
  rumahSakit: ["dokter", "dokter", "satpam", "ibuRumah"],
  jalan: ["ojol", "ojol", "polisi", "kantoran", "mahasiswa"],
  kampus: ["mahasiswa", "mahasiswa", "anakSMA", "satpam"],
};

/** Kondisi kain berubah sesuai alur: kunci [frame, kondisi] urut naik, diinterpolasi linear per jenis. */
export const kondisiAt = (f: number, kunci: [number, Kondisi][]): Kondisi => {
  const jenis = ["basah", "lumpur", "debu", "sobek", "gosong"] as const;
  const out: Kondisi = {};
  for (const j of jenis) {
    const titik = kunci.map(([fr, k]) => [fr, k[j] ?? 0] as const);
    let v = titik[0]?.[1] ?? 0;
    for (let i = 0; i < titik.length; i++) {
      if (f >= titik[i][0]) v = titik[i][1];
      if (i + 1 < titik.length && f >= titik[i][0] && f < titik[i + 1][0]) { const u = (f - titik[i][0]) / (titik[i + 1][0] - titik[i][0]); v = titik[i][1] + (titik[i + 1][1] - titik[i][1]) * u; }
    }
    if (v > 0.001) out[j] = v;
  }
  return out;
};
