/* QA jalur kamera SEBELUM render (STANDAR 13 Des 2026).
 * Dipanggil lewat: bash scripts/qa/cek_kamera.sh <slug>
 * Modul video `src/videos/<slug>/kamera.ts` wajib mengekspor:
 *   KUNCI: KunciKamera[]   camAt(f): Cam   TOTAL: number   halangan?(f): Halangan[]
 * Memeriksa tiap frame:
 *   GALAT  kunci tidak urut / frame kembar
 *   GALAT  kamera di dalam benda padat (rumah, papan, ...)
 *   GALAT  kamera menembus dinding "ruang" (kabin, kamar) tanpa potongan
 *   GALAT  kamera di bawah tanah (y < 0,15)
 *   GALAT  kamera menembus tokoh, atau < minJarak (1,2 m) dari tokoh tanpa `closeUp: true`
 *   PERINGATAN kamera < 0,35 m dari permukaan benda (bisa terpotong near-plane / layar penuh satu warna)
 *   PERINGATAN gerak > 2,5 m/frame di luar potongan (terlalu cepat, motion blur berantakan)
 * Potongan = dua kunci berjarak 1 frame (disengaja). Keluar kode 1 bila ada GALAT. */
import { jarakHalangan, TOKOH_CLOSEUP, TOKOH_MIN, type Halangan, type KunciKamera } from "../../src/camera/jalur";

type Mod = { KUNCI: KunciKamera[]; camAt: (f: number) => { pos: number[]; look?: number[]; fov?: number }; TOTAL: number; halangan?: (f: number) => Halangan[]; ASPEK?: number };

// eslint-disable-next-line @typescript-eslint/no-var-requires
const M: Mod = require(process.argv[2]);
const DEKAT = 0.35, CEPAT = 2.5, TANAH = 0.15, SAPUAN = 0.5;

const ASPEK = M.ASPEK ?? 9 / 16; // lebar/tinggi bingkai (Shorts 9:16)

/** Apakah titik q tampak di bingkai kamera (dengan sedikit kelonggaran tepi)? Tokoh di belakang
 *  atau di luar bingkai tidak dihitung "terlalu dekat" — penonton tidak melihatnya. */
const tampak = (pos: number[], look: number[], fov: number, q: number[], longgar = 1.0) => {
  const f = [look[0] - pos[0], look[1] - pos[1], look[2] - pos[2]];
  const n = Math.hypot(...f) || 1; f.forEach((_, i) => (f[i] /= n));
  const kanan = [-f[2], 0, f[0]]; const nk = Math.hypot(...kanan) || 1; kanan.forEach((_, i) => (kanan[i] /= nk));
  const atas = [kanan[1] * f[2] - kanan[2] * f[1], kanan[2] * f[0] - kanan[0] * f[2], kanan[0] * f[1] - kanan[1] * f[0]];
  const d = [q[0] - pos[0], q[1] - pos[1], q[2] - pos[2]];
  const z = d[0] * f[0] + d[1] * f[1] + d[2] * f[2];
  if (z <= 0.02) return false;
  const ty = Math.tan(((fov * Math.PI) / 180) / 2), tx = ty * ASPEK;
  const x = (d[0] * kanan[0] + d[2] * kanan[2]) / (z * tx), y = (d[0] * atas[0] + d[1] * atas[1] + d[2] * atas[2]) / (z * ty);
  return Math.abs(x) < longgar && Math.abs(y) < longgar;
};

const galat: string[] = [], awas: string[] = [];
const K = M.KUNCI;
for (let i = 1; i < K.length; i++) if (!(K[i][0] > K[i - 1][0])) galat.push(`kunci #${i} frame ${K[i][0].toFixed(0)} tidak lebih besar dari kunci #${i - 1} (${K[i - 1][0].toFixed(0)})`);
const potong = new Set<number>();
for (let i = 1; i < K.length; i++) if (K[i][0] - K[i - 1][0] <= 1) potong.add(Math.round(K[i][0]));

/** kumpulkan frame per jenis pesan; `nilai` = angka terburuk (jarak terkecil / gerak terbesar) */
const rentang = new Map<string, { fs: number[]; nilai?: number; besar?: boolean }>();
const catat = (kunci: string, f: number, nilai?: number, besar = false) => {
  const a = rentang.get(kunci) ?? { fs: [], besar };
  a.fs.push(f);
  if (nilai !== undefined) a.nilai = a.nilai === undefined ? nilai : besar ? Math.max(a.nilai, nilai) : Math.min(a.nilai, nilai);
  rentang.set(kunci, a);
};

let prev: number[] | null = null;
let prevDalam = new Map<string, boolean>();
for (let f = 0; f < M.TOTAL; f++) {
  const cam = M.camAt(f);
  const p = cam.pos as [number, number, number];
  if (p[1] < TANAH) catat("GALAT kamera di bawah tanah (y terendah m)", f, p[1]);
  const H = M.halangan ? M.halangan(f) : [];
  const dalamKini = new Map<string, boolean>();
  for (const h of H) {
    const d = jarakHalangan(h, p);
    dalamKini.set(h.nama, d < 0);
    if (h.bentuk === "tokoh") {
      // hanya tokoh yang tampak di bingkai (kaki, pinggang, atau kepala; tepi badan kiri/kanan)
      const terlihat = !cam.look || [0.1, 0.5, 0.92].some((k) => [-h.r, 0, h.r].some((dx) => tampak(p, cam.look!, cam.fov ?? 45, [h.kaki[0] + dx, h.kaki[1] + h.tinggi * k, h.kaki[2]])));
      if (!terlihat) continue;
      const batas = h.closeUp ? TOKOH_CLOSEUP : h.minJarak ?? TOKOH_MIN;
      // sapuan cepat (kamera > 0,5 m/frame) melewati tokoh = wipe sekilas → peringatan saja
      const v = prev ? Math.hypot(p[0] - prev[0], p[1] - prev[1], p[2] - prev[2]) : 0;
      const jenis = v > SAPUAN ? "PERINGATAN" : "GALAT";
      const ket = v > SAPUAN ? " saat sapuan cepat" : "";
      if (d < 0) catat(`${jenis} kamera menembus tokoh "${h.nama}"${ket}`, f);
      else if (d < batas) catat(h.closeUp ? `${jenis} kamera terlalu dekat tokoh "${h.nama}" walau close-up${ket} (jarak terdekat m)` : `${jenis} kamera terlalu dekat tokoh "${h.nama}" tanpa closeUp${ket} (jarak terdekat m)`, f, d);
      continue;
    }
    if (h.ruang) {
      const sebelum = prevDalam.get(h.nama);
      if (sebelum !== undefined && sebelum !== d < 0 && !potong.has(f)) catat(`GALAT kamera menembus dinding "${h.nama}" tanpa potongan`, f);
      if (Math.abs(d) < DEKAT) catat(`PERINGATAN kamera terlalu dekat dinding "${h.nama}" (jarak terdekat m)`, f, Math.abs(d));
    } else if (d < 0) catat(`GALAT kamera di dalam "${h.nama}"`, f);
    else if (d < DEKAT) catat(`PERINGATAN kamera terlalu dekat "${h.nama}" (jarak terdekat m)`, f, d);
  }
  prevDalam = dalamKini;
  if (prev && !potong.has(f)) {
    const v = Math.hypot(p[0] - prev[0], p[1] - prev[1], p[2] - prev[2]);
    if (v > CEPAT) catat("PERINGATAN gerak kamera terlalu cepat, bukan potongan (terbesar m/frame)", f, v, true);
  }
  prev = p;
}

const ringkas = (fs: number[]) => {
  const out: string[] = [];
  let a = fs[0], b = fs[0];
  for (const f of fs.slice(1)) { if (f === b + 1) b = f; else { out.push(a === b ? `${a}` : `${a}–${b}`); a = b = f; } }
  out.push(a === b ? `${a}` : `${a}–${b}`);
  return out.join(", ");
};
for (const [pesan, r] of rentang) {
  const teks = r.nilai === undefined ? pesan.replace(/ \([^)]*\)$/, "") : pesan.replace(/\(([^)]*) (m(\/frame)?)\)$/, (_, a, sat) => `(${a} ${r.nilai!.toFixed(2)} ${sat})`);
  (pesan.startsWith("GALAT") ? galat : awas).push(`${teks} — frame ${ringkas(r.fs)}`);
}

console.log(`cek kamera: ${K.length} kunci, ${M.TOTAL} frame, ${potong.size} potongan disengaja (frame ${[...potong].join(", ") || "-"})`);
for (const g of galat) console.log("  ✗ " + g);
for (const w of awas) console.log("  ! " + w);
if (galat.length) { console.log("KAMERA_GAGAL"); process.exit(1); }
console.log(awas.length ? "KAMERA_LOLOS (dengan peringatan: cek frame di atas di pratinjau)" : "KAMERA_LOLOS");
