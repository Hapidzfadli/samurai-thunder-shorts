/* ================================================================== */
/* Kamera & tata letak "Perang Rendang" (murni, tanpa React) — dicek:  */
/*   bash scripts/qa/cek_kamera.sh perang-rendang                       */
/* Dunia: garis batas (patok) di x = 0; kubu Indonesia barat (x < 0),  */
/* kubu Malaysia timur (x > 0); dapur rendang & meja makan di tengah   */
/* (z 4–8); rumah dua tetangga + pagar di selatan (z ≈ 17); lapangan   */
/* penalti di utara (gawang z = -15).                                  */
/* ================================================================== */
import TIMING from "./data/timing.json";
import EVENTS from "./data/aksi_events.json";
import { buatLinimasa } from "../../engine/linimasa";
import { splinePchip, halanganRumah, halanganTokoh, type KunciKamera, type Halangan, type V3 } from "../../camera/jalur";
import type { Cam } from "../../camera/types";

export const L = buatLinimasa(TIMING);
const { ls, wf, di, akhir } = L;
export const TOTAL: number = TIMING.total;
const smooth = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpV = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/* ---------------------------------------------------------------- tata letak */
export const RUMAH_ID: V3 = [-7.5, 0, 17], RUMAH_MY: V3 = [7.5, 0, 17];
export const PAGAR_Z0 = 13.6, PAGAR_Z1 = 18.0;                 // pagar rebutan di x = 0
export const TANK_X = 11.5, TANK_Z = -0.5;                         // tank tiap kubu (panjang 7,7 m sepanjang x)
export const BENTENG_X = 4.6, BENTENG_Z0 = -2.2, BENTENG_Z1 = 3.4; // dinding karung pasir tiap kubu
export const BENDERA_ID: V3 = [-6.8, 0, -3.6], BENDERA_MY: V3 = [6.8, 0, -3.6];
export const TENDA_ID: V3 = [-12, 0, -8], TENDA_MY: V3 = [12, 0, -8];
export const KUALI_X = 1.4, KUALI_Z = 5.4;                     // dua kuali rendang (±x)
export const MEJA_Z = 7.9, MEJA_W = 5.6;                        // meja makan panjang melintang batas
export const DUDUK_Z = 7.25;                                    // baris duduk (menghadap +z / kamera)
export const GAWANG: V3 = [0, 0, -15], TITIK_PENALTI: V3 = [0, 0, -5.2];
export const PAPAN_SKOR: V3 = [-5.6, 0, -15.8];
export const KAMERA_TV: V3 = [5.6, 0, -2.9];
export const KELAPA_BARAT: V3 = [-17.5, 0, 12];

/* ---------------------------------------------------------------- waktu hari & kejadian */
/** malam 0..1: "Malam ketiga" (baris 12) sampai pagi (baris 16) */
export const NIGHT: number[][] = [[0, 0], [ls(12) - 10, 0], [ls(12) + 6, 1], [ls(16) - 10, 1], [ls(16) + 8, 0], [TOTAL, 0]];
export const nightAt = (f: number) => Math.min(1, Math.max(0, splinePchip(NIGHT, f)[0]));
/** tank meluncur masuk (baris 1) lalu menembak asap di kata "tank" */
export const TEMBAK = wf(1, 6);
export const tankX = (f: number) => TANK_X + 6 * (1 - smooth((f - ls(1) + 6) / 60));
/** benteng karung pasir: baris ke-3 dinding Indonesia selesai di kata "bangun" … "pasir" */
export const bangunAt = (f: number) => smooth((f - wf(9, 2)) / Math.max(8, akhir(9) - wf(9, 2)));
/** frame tendangan penalti (kontak kaki) — sama dengan aksi "tendang" di aksi.json */
export const TENDANG: number = (EVENTS as { frame: number; jenis: string }[]).find((e) => e.jenis === "tendang")?.frame ?? wf(19, 1) + 12;
export const bolaAt = (f: number): V3 => {
  const t = (f - TENDANG) / 16;
  if (t <= 0) return [TITIK_PENALTI[0], 0.11, TITIK_PENALTI[2]];
  if (t >= 1) return [0.9, 0.11 + 0.0, GAWANG[2] - 0.6]; // di jaring pojok kanan
  return [lerp(0, 0.9, t), 0.11 + Math.sin(t * Math.PI) * 1.0 + t * 0.4, lerp(TITIK_PENALTI[2], GAWANG[2] - 0.6, t)];
};
/** skor seri berputar (baris 20): 1–1 → 47–47 */
export const skorAt = (f: number) => (f < ls(20) ? 1 : Math.min(47, 1 + Math.floor(Math.max(0, f - ls(20) - 6) / 1.4)));

/* ---------------------------------------------------------------- posisi tokoh (dipakai index.tsx & QA kamera) */
export type Pos = { at: V3; ada: boolean };
const NO: Pos = { at: [0, 0, 0], ada: false };
const di_antara = (f: number, a: number, b: number) => f >= a && f < b;
export const DEBAT_X = 0.72, DEBAT_Z = 6.4;

export const rakaAt = (f: number): Pos => {
  if (di_antara(f, ls(3), ls(9))) return { at: [-5.4, 0, 0.6], ada: true };
  if (di_antara(f, ls(9), ls(10))) return { at: lerpV([-5.9, 0, 5.6], [-4.7, 0, 4.1], smooth((f - ls(9)) / (wf(9, 2) - ls(9) + 4))), ada: true };
  if (di_antara(f, ls(10), di(10, 0.45))) return { at: [-5.2, 0, 0.9], ada: true };
  if (di_antara(f, ls(12), ls(15))) {
    const maju = smooth((f - ls(13)) / 16) * (1 - smooth((f - ls(14) + 4) / 16));
    return { at: lerpV([-KUALI_X - 0.85, 0, KUALI_Z], [-DEBAT_X, 0, DEBAT_Z], maju), ada: true };
  }
  if (di_antara(f, ls(15), ls(18))) return { at: [-0.5, 0, DUDUK_Z], ada: true };
  if (di_antara(f, ls(18), ls(21))) return { at: [0, 0, TITIK_PENALTI[2] + 0.75], ada: true };
  if (f >= ls(21)) return { at: [-0.6, 0, -6.4], ada: true };
  return NO;
};
export const aminAt = (f: number): Pos => {
  if (di_antara(f, ls(3), ls(9))) return { at: [5.4, 0, 0.6], ada: true };
  if (di_antara(f, ls(12), ls(15))) {
    const maju = smooth((f - ls(13)) / 16) * (1 - smooth((f - ls(14) + 4) / 16));
    return { at: lerpV([KUALI_X + 0.85, 0, KUALI_Z], [DEBAT_X, 0, DEBAT_Z], maju), ada: true };
  }
  if (di_antara(f, ls(15), ls(18))) return { at: [0.5, 0, DUDUK_Z], ada: true };
  if (di_antara(f, ls(18), ls(21))) return { at: [0, 0, GAWANG[2] + 0.5], ada: true };
  if (f >= ls(21)) return { at: [0.6, 0, -6.4], ada: true };
  return NO;
};
export const komandanAt = (f: number): Pos => {
  if (di_antara(f, ls(3), ls(9))) return { at: [-7.0, 0, 0.8], ada: true };
  if (di_antara(f, ls(15), ls(18))) return { at: [-1.35, 0, DUDUK_Z], ada: true };
  if (f >= ls(21)) return { at: [-1.7, 0, -7.0], ada: true };
  return NO;
};
export const sepupuAt = (f: number): Pos => {
  if (di_antara(f, ls(10), ls(12))) return { at: [4.1, 0, 4.5], ada: true };
  if (di_antara(f, ls(15), ls(18))) return { at: [1.35, 0, DUDUK_Z], ada: true };
  if (f >= ls(21)) return { at: [1.7, 0, -7.0], ada: true };
  return NO;
};
/** jip tiap jenderal: datang dari utara (baris 16), berhenti di z = 2,4 */
export const JIP_X = 1.95;
export const jipZ = (f: number) => lerp(-12, 2.4, smooth((f - ls(16) + 6) / 50));
export const jenderalAt = (f: number, s: -1 | 1): Pos => {
  if (di_antara(f, ls(16), ls(18))) {
    const t = smooth((f - ls(16) - 44) / 40);
    return { at: lerpV([s * (JIP_X - 1.25), 0, 3.4], [s * 0.32, 0, 6.3], t), ada: f >= ls(16) + 40 };
  }
  if (f >= ls(21)) return { at: [s * 2.6, 0, -7.6], ada: true };
  return NO;
};
/** dua tetangga rebutan pagar (hook) */
export const tetanggaAt = (f: number, s: -1 | 1): Pos => (f < ls(2) ? { at: [s * 0.55, 0, 15.6], ada: true } : NO);

/* ---------------------------------------------------------------- kamera: [frame, pos xyz, look xyz, fov, roll] */
export const KUNCI: KunciKamera[] = [
  // 0 hook: dua tetangga sudah tarik-menarik pagar, kamera bergerak sejak frame 0
  [0, 1.4, 1.5, 20.4, 0, 1.05, 15.6, 46, 5],
  [di(0, 0.6), -0.8, 1.55, 20.1, 0, 1.05, 15.6, 46, 0],
  [akhir(0) - 2, -3.0, 6.5, 16.0, -3.5, 1.6, 6.0, 48, -6],
  // 1 dua tentara + tank: dari belakang tank Indonesia ke tank Malaysia di seberang
  [ls(1) + 14, -21.0, 3.4, 4.6, -7, 2.0, 0.0, 44, 6],
  [TEMBAK - 2, -19.8, 3.9, 3.6, 4, 1.8, -0.4, 42, 0],
  [akhir(1) - 4, -19.0, 4.6, 3.2, 6, 1.6, -0.4, 42, 0],
  // 2 "Gimana kalo…": udara, dua kubu & dua bendera
  [ls(2) + 12, 0, 13, 19, 0, 0, -1, 52, -7],
  [akhir(2) - 4, 0, 16, 21.5, 0, 0, -1.5, 50, 0],
  // 3 pasukan Indonesia siap tempur di balik karung pasir
  [ls(3) + 12, -1.7, 1.6, 4.0, -5.4, 1.15, 0.5, 46, 5],
  [akhir(3) - 4, -2.1, 1.5, 3.2, -5.4, 1.15, 0.6, 44, 0],
  // 4 komandan: "Serbu!"
  [ls(4) + 8, -8.5, 1.45, 3.1, -7.0, 1.3, 0.8, 40, -3],
  [akhir(4) - 4, -8.3, 1.5, 2.9, -7.0, 1.32, 0.8, 38, 0],
  // 5 seberang juga ngerti: tele melintasi batas ke kubu Malaysia
  [ls(5) + 12, -2.6, 1.7, 2.6, 5.4, 1.2, 0.8, 34, -5],
  [akhir(5) - 4, -1.8, 1.6, 2.4, 5.4, 1.25, 0.6, 30, 0],
  // 6 Amin: "Sabar, kejap!"
  [ls(6) + 8, 3.3, 1.45, 2.9, 5.4, 1.3, 0.6, 40, 3],
  [akhir(6) - 4, 3.5, 1.45, 2.7, 5.4, 1.32, 0.6, 38, 0],
  // 7 kode bahasa Jawa halus: komandan membaca kertas
  [ls(7) + 12, -8.9, 1.5, 3.4, -7.0, 1.3, 0.8, 40, 4],
  [akhir(7) - 4, -8.9, 1.5, 3.1, -7.0, 1.32, 0.8, 38, 0],
  // 8 pasukan sendiri bingung
  [ls(8) + 12, -1.9, 1.7, 4.6, -5.4, 1.1, 0.6, 48, -4],
  [akhir(8) - 4, -2.3, 1.6, 3.9, -5.4, 1.1, 0.6, 46, 0],
  // 9 bangun benteng karung pasir
  [ls(9) + 8, -2.0, 1.3, 7.2, -4.7, 0.8, 3.6, 42, 4],
  [akhir(9) - 2, -2.3, 1.45, 6.6, -4.8, 0.85, 3.4, 42, 0],
  // 10 ngintip benteng musuh → terbang ke tukangnya (sepupu)
  [ls(10) + 6, -6.6, 1.75, 1.6, 4.2, 1.1, 4.0, 34, 0],
  [di(10, 0.55), 1.7, 1.5, 7.2, 4.2, 1.0, 4.4, 40, -6],
  [akhir(10) - 4, 2.4, 1.45, 7.1, 4.1, 1.1, 4.5, 38, 0],
  // 11 "Lebaran pulang gak?"
  [ls(11) + 8, 2.6, 1.5, 7.0, 4.1, 1.22, 4.5, 36, 3],
  [akhir(11) - 2, 2.7, 1.5, 6.9, 4.1, 1.22, 4.5, 34, 0],
  // 12 malam ketiga: dua kuali, bau rendang melayang
  [ls(12) + 12, 0, 1.9, 12.0, 0, 1.0, KUALI_Z, 50, -5],
  [akhir(12) - 4, 0, 2.2, 12.6, 0, 1.0, KUALI_Z, 50, 0],
  // 13 debat "ini rendang siapa?"
  [ls(13) + 10, 0, 1.5, 10.4, 0, 1.2, DEBAT_Z, 46, 4],
  [akhir(13) - 4, 0, 1.45, 9.9, 0, 1.22, DEBAT_Z, 44, 0],
  // 14 makin panas, apinya dipakai masak: kuali kiri → kuali kanan
  [ls(14) + 10, -1.1, 1.4, 8.7, -1.85, 0.9, KUALI_Z, 44, 4],
  [di(14, 0.5), 1.1, 1.4, 8.7, 1.85, 0.9, KUALI_Z, 44, -4],
  [akhir(14) - 4, 1.25, 1.4, 8.5, 1.9, 0.9, KUALI_Z, 44, 0],
  // 15 semua duduk di tengah, bawa piring
  [ls(15) + 10, 0, 1.75, 10.9, 0, 1.0, MEJA_Z - 0.6, 48, 0],
  [akhir(15) - 4, 0, 1.9, 11.6, 0, 1.0, MEJA_Z - 0.6, 50, 0],
  // 16 pagi: dua jenderal datang dengan jip, mau marah
  [ls(16) + 12, 0, 2.6, 16.0, 0, 1.2, 5.0, 50, -5],
  [akhir(16) - 4, 0, 2.0, 13.4, 0, 1.3, 6.0, 46, 0],
  // 17 meja penuh rendang & teh tarik
  [ls(17) + 10, 0, 1.55, 11.4, 0, 1.1, 7.3, 42, 3],
  [akhir(17) - 4, 0, 1.5, 10.8, 0, 1.15, 7.2, 40, 0],
  // 18 diganti cara paling adil: terbang ke lapangan penalti
  [ls(18) + 12, 0, 7.0, 5.0, 0, 1.0, -8, 50, -8],
  [akhir(18) - 4, 3.6, 1.7, -1.6, 0, 1.0, -8.5, 46, 0],
  // 19 adu penalti: samping penendang → ikuti bola ke gawang
  [ls(19) + 6, 3.7, 1.25, -3.8, 0, 0.8, -5.6, 42, 0],
  [TENDANG + 2, 3.6, 1.3, -4.6, 0, 0.85, -7.0, 44, 0],
  [akhir(19) - 4, 2.8, 1.5, -10.0, 0, 1.0, -14.0, 46, -4],
  // 20 skor masih seri: papan skor
  [ls(20) + 10, -5.0, 2.5, -6.6, PAPAN_SKOR[0], 2.4, PAPAN_SKOR[2], 40, 0],
  [akhir(20) - 4, -5.2, 2.45, -7.2, PAPAN_SKOR[0], 2.4, PAPAN_SKOR[2], 40, 0],
  // 21 payoff: semua bersorak di lapangan
  [ls(21) + 10, 0, 2.0, -1.2, 0, 1.3, -6.8, 52, -5],
  [akhir(21) - 4, 0, 2.3, 0.2, 0, 1.4, -6.8, 54, 0],
  // 22 ajakan: Raka menunjuk penonton
  [ls(22) + 10, -0.6, 1.5, -3.7, -0.6, 1.35, -6.4, 38, 0],
  [TOTAL, -0.6, 1.5, -3.4, -0.6, 1.35, -6.4, 36, 0],
];
export const camAt = (f: number): Cam => {
  const [px, py, pz, lx, ly, lz, fov, roll] = splinePchip(KUNCI, f);
  return { pos: [px, py, pz], look: [lx, ly, lz], fov, roll };
};

/** Penghalang dunia untuk QA kamera. */
export const halangan = (f: number): Halangan[] => {
  const tx = tankX(f);
  const out: Halangan[] = [
    halanganRumah("rumah tetangga barat", RUMAH_ID, -Math.PI / 2, 1),
    halanganRumah("rumah tetangga timur", RUMAH_MY, Math.PI / 2, 1),
    { nama: "tank Indonesia", bentuk: "kotak", min: [-tx - 3.9, 0, TANK_Z - 1.7], max: [-tx + 3.9, 2.6, TANK_Z + 1.7] },
    { nama: "tank Malaysia", bentuk: "kotak", min: [tx - 3.9, 0, TANK_Z - 1.7], max: [tx + 3.9, 2.6, TANK_Z + 1.7] },
    { nama: "benteng Indonesia", bentuk: "kotak", min: [-BENTENG_X - 0.35, 0, BENTENG_Z0], max: [-BENTENG_X + 0.35, 1.05, BENTENG_Z1] },
    { nama: "benteng Malaysia", bentuk: "kotak", min: [BENTENG_X - 0.35, 0, BENTENG_Z0], max: [BENTENG_X + 0.35, 1.05, BENTENG_Z1 + 0.6] },
    { nama: "tenda Indonesia", bentuk: "kotak", min: [TENDA_ID[0] - 1.4, 0, TENDA_ID[2] - 2.1], max: [TENDA_ID[0] + 1.4, 2.3, TENDA_ID[2] + 2.1] },
    { nama: "tenda Malaysia", bentuk: "kotak", min: [TENDA_MY[0] - 1.4, 0, TENDA_MY[2] - 2.1], max: [TENDA_MY[0] + 1.4, 2.3, TENDA_MY[2] + 2.1] },
    { nama: "gawang", bentuk: "kotak", min: [-2.7, 0, GAWANG[2] - 1.2], max: [2.7, 2.2, GAWANG[2] + 0.1] },
    { nama: "kamera TV", bentuk: "kotak", min: [KAMERA_TV[0] - 0.6, 0, KAMERA_TV[2] - 0.6], max: [KAMERA_TV[0] + 0.6, 2.0, KAMERA_TV[2] + 0.6] },
    { nama: "kelapa barat (batang)", bentuk: "kotak", min: [KELAPA_BARAT[0] - 0.4, 0, KELAPA_BARAT[2] - 0.4], max: [KELAPA_BARAT[0] + 0.4, 9, KELAPA_BARAT[2] + 0.4] },
    { nama: "kelapa barat (daun)", bentuk: "kotak", min: [KELAPA_BARAT[0] - 2.5, 6, KELAPA_BARAT[2] - 2.5], max: [KELAPA_BARAT[0] + 2.5, 10, KELAPA_BARAT[2] + 2.5] },
    { nama: "papan skor", bentuk: "kotak", min: [PAPAN_SKOR[0] - 1.6, 0, PAPAN_SKOR[2] - 0.2], max: [PAPAN_SKOR[0] + 1.6, 3.2, PAPAN_SKOR[2] + 0.2] },
  ];
  if (f >= ls(15) && f < ls(18)) out.push({ nama: "meja makan", bentuk: "kotak", min: [-MEJA_W / 2, 0, MEJA_Z - 0.45], max: [MEJA_W / 2, 0.8, MEJA_Z + 0.45] });
  if (f >= ls(16) && f < ls(18)) for (const s of [-1, 1]) out.push({ nama: `jip ${s}`, bentuk: "kotak", min: [s * JIP_X - 1.0, 0, jipZ(f) - 2.0], max: [s * JIP_X + 1.0, 1.9, jipZ(f) + 2.1] });
  const tokoh: [string, Pos, number, boolean][] = [
    ["Raka", rakaAt(f), 1.7, f >= ls(22) || (f >= ls(9) && f < ls(11))],
    ["Amin", aminAt(f), 1.7, f >= ls(6) && f < ls(7)],
    ["Komandan", komandanAt(f), 1.72, (f >= ls(4) && f < ls(5)) || (f >= ls(7) && f < ls(8))],
    ["Sepupu", sepupuAt(f), 1.7, f >= ls(10) && f < ls(12)],
    ["Jenderal A", jenderalAt(f, -1), 1.7, false],
    ["Jenderal B", jenderalAt(f, 1), 1.7, false],
    ["Tetangga A", tetanggaAt(f, -1), 1.65, false],
    ["Tetangga B", tetanggaAt(f, 1), 1.65, false],
  ];
  for (const [n, p, h, cu] of tokoh) if (p.ada) out.push(halanganTokoh(n, p.at, h, { closeUp: cu }));
  return out;
};
