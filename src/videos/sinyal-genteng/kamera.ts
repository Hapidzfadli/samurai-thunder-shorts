/* ================================================================== */
/* Kamera & tata letak "Sinyal di Genteng" (murni, tanpa React) — dicek dulu: */
/*   bash scripts/qa/cek_kamera.sh sinyal-genteng                              */
/* Dunia: rumah Pak Darto (rumah_a, atap pelana) di (0,0,-5.2) menghadap +z;  */
/* tangga bambu bersandar ke tepi atap di x = 0; Raka kiri, Pak Darto kanan;  */
/* papan "MAKS. 1 ORANG" di kaki tangga; kerumunan warga di halaman z 2,8–5,6.*/
/* STATUS: baru adegan hook (baris 0–2); sesudah baris 3 kamera menahan bingkai */
/* akhir hook (penanda kerja, belum dirancang).                                */
/* ================================================================== */
import TIMING from "./data/timing.json";
import { buatLinimasa } from "../../engine/linimasa";
import { splinePchip, halanganTokoh, type KunciKamera, type Halangan, type V3 } from "../../camera/jalur";
import type { Cam } from "../../camera/types";

export const L = buatLinimasa(TIMING);
const { ls, di } = L;
export const TOTAL: number = TIMING.total;

/* ---------------------------------------------------------------- tata letak */
export const RUMAH: V3 = [0, 0, -5.2];          // rumah_a: dinding depan z ≈ −2,3; tepi atap depan z ≈ −0,42 pada y ≈ 2,95; bubungan y 5,58
export const TANGGA_BAWAH: V3 = [0, 0, 0.5], TANGGA_ATAS: V3 = [0, 3.05, -0.45];
export const RAKA_POS: V3 = [-1.8, 0, 1.3];
export const DARTO_POS: V3 = [2.3, 0, 1.1];
export const PAPAN_POS: V3 = [1.15, 0, 1.25];
export const IKON_ATAP: V3 = [0, 6.7, -1.0];   // ikon sinyal penuh melayang di atas bubungan
/** antrean dua lajur menuju tangga (|x| = 1,4; koridor kamera x ≈ 0 tetap kosong) — layar vertikal hanya ±1,5 m lebar pada jarak 4–5 m */
export const KERUMUNAN_POS: [number, number][] = [[-1.4, 3.2], [-1.4, 4.8], [-1.4, 6.4], [1.4, 3.6], [1.4, 5.2], [1.4, 6.8]];
export const KERUMUNAN_MUNCUL = () => ls(2) + 2;

/* ---------------------------------------------------------------- kamera: [frame, pos xyz, look xyz, fov, roll] */
export const KUNCI: KunciKamera[] = [
  // 0 hook: sudah bergerak — Raka (kiri-tengah) menunjuk atap di kata "genteng", lalu kamera menengadah ke atap & ikon sinyal
  [0, -2.2, 1.3, 6.2, -1.3, 1.5, 1.3, 46, -5],
  [di(0, 0.6), -2.0, 1.4, 6.0, -0.8, 2.0, 1.0, 46, 0],
  [ls(1) - 3, 0.2, 1.9, 6.2, 0.0, 4.4, -1.2, 48, 3],
  // 1 genteng cuma kuat satu orang: turun ke papan (tengah) & Pak Darto (kanan), keduanya utuh di bingkai
  [ls(1) + 14, 1.2, 1.5, 5.0, 1.8, 1.2, 1.1, 46, 3],
  [ls(2) - 4, 1.1, 1.5, 4.8, 1.8, 1.2, 1.1, 44, 0],
  // 2 satu kampung butuh sinyal: ke koridor tengah (x = 0), mundur & naik, antrean dua lajur terungkap
  [ls(2) + 6, 0.0, 1.7, 5.4, 0.2, 1.5, 2.0, 48, -3],
  [ls(2) + 34, 0.0, 3.4, 11.5, 0.0, 1.4, 4.5, 58, 0],
  [ls(3) - 4, 0.0, 3.5, 11.8, 0.0, 1.4, 4.5, 58, 0],
  // sesudah hook: tahan bingkai akhir (penanda kerja)
  [TOTAL, 0.2, 3.6, 12.0, 0.0, 1.4, 4.5, 58, 0],
];
export const camAt = (f: number): Cam => {
  const [px, py, pz, lx, ly, lz, fov, roll] = splinePchip(KUNCI, f);
  return { pos: [px, py, pz], look: [lx, ly, lz], fov, roll };
};

/** Penghalang dunia untuk QA kamera. */
export const halangan = (f: number): Halangan[] => {
  const out: Halangan[] = [
    { nama: "badan rumah Pak Darto", bentuk: "kotak", min: [-3.3, 0, RUMAH[2] - 4.3], max: [3.3, 3.45, -2.1], ruang: true },
    { nama: "atap rumah Pak Darto", bentuk: "kotak", min: [-3.5, 2.9, RUMAH[2] - 4.8], max: [3.5, 5.6, -0.4] },
    { nama: "tangga bambu", bentuk: "kotak", min: [-0.45, 0, -0.5], max: [0.45, 3.1, 0.6] },
    { nama: "papan 1 orang", bentuk: "kotak", min: [PAPAN_POS[0] - 0.4, 0, PAPAN_POS[2] - 0.1], max: [PAPAN_POS[0] + 0.4, 1.6, PAPAN_POS[2] + 0.1] },
    halanganTokoh("Raka", RAKA_POS, 1.74),
    halanganTokoh("Pak Darto", DARTO_POS, 1.55),
  ];
  if (f >= KERUMUNAN_MUNCUL()) KERUMUNAN_POS.forEach((p, i) => out.push(halanganTokoh(`warga ${i}`, [p[0], 0, p[1]], 1.6)));
  return out;
};
