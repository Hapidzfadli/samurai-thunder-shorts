/* ================================================================== */
/* KAMERA IKUT-SUBJEK (standar v2, 18 Des 2026 — acuan ricksclip)     */
/*                                                                    */
/* Kamera tidak lagi melompat antar-shot: ia MENGIKUTI benda/tokoh    */
/* yang bergerak (batang dilempar → crane ke balon udara; mobil        */
/* dikejar → masuk lewat jendela → naik ke udara). Semua fungsi murni  */
/* f → Cam (deterministik, aman untuk render paralel Remotion).       */
/*                                                                    */
/*  ikut()      : kamera menempel subjek dengan offset + lag pegas    */
/*  kejar()     : offset relatif arah gerak subjek (chase / samping)  */
/*  derekIkut() : crane naik sambil terus membidik subjek             */
/*  tembus()    : jalur kurva melewati celah (jendela, pintu, pagar)  */
/*  serah()     : alih subjek A → B (match action) tanpa potongan     */
/* Aturan: rules/camera.md §2c.                                       */
/* ================================================================== */
import type { Vec3 } from "../engine/types";
import type { Cam } from "./types";

export type Jalur = (f: number) => Vec3;
const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const lerp = (a: Vec3, b: Vec3, k: number): Vec3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const halus = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * t * (t * (t * 6 - 15) + 10); };

/** posisi subjek yang "telat" mengikuti (rerata berbobot eksponensial frame lampau) — memberi rasa operator kamera. */
export const lagPos = (subj: Jalur, f: number, lag = 6): Vec3 => {
  if (lag <= 0) return subj(f);
  const n = Math.ceil(lag * 3);
  let w = 0; const s: Vec3 = [0, 0, 0];
  for (let i = 0; i <= n; i++) { const k = Math.exp(-i / lag), q = subj(f - i); s[0] += q[0] * k; s[1] += q[1] * k; s[2] += q[2] * k; w += k; }
  return [s[0] / w, s[1] / w, s[2] / w];
};

/** arah gerak subjek (unit, bidang XZ) dari selisih beberapa frame; jatuh ke `cadangan` bila diam. */
export const arahGerak = (subj: Jalur, f: number, cadangan: Vec3 = [0, 0, -1]): Vec3 => {
  const a = subj(f - 4), b = subj(f + 4);
  const dx = b[0] - a[0], dz = b[2] - a[2], d = Math.hypot(dx, dz);
  return d < 1e-3 ? cadangan : [dx / d, 0, dz / d];
};

/** banking otomatis dari belokan subjek (derajat, dibatasi ±maks). */
export const bankDariBelok = (subj: Jalur, f: number, maks = 12, gain = 400): number => {
  const a = arahGerak(subj, f - 6), b = arahGerak(subj, f + 6);
  const silang = a[2] * b[0] - a[0] * b[2];
  return Math.max(-maks, Math.min(maks, silang * gain * 0.1));
};

export type IkutOpts = { offset: Vec3; bidik?: Vec3; fov?: number; lag?: number; lagBidik?: number; roll?: number };
/** Kamera menempel subjek dengan offset dunia tetap; bidikan ke subjek (+bidik) dengan lag lebih kecil. */
export const ikut = (subj: Jalur, f: number, o: IkutOpts): Cam => {
  const pos = add(lagPos(subj, f, o.lag ?? 8), o.offset);
  const look = add(lagPos(subj, f, o.lagBidik ?? 2), o.bidik ?? [0, 0.6, 0]);
  return { pos, look, fov: o.fov ?? 65, roll: o.roll ?? 0 };
};

export type KejarOpts = { belakang?: number; samping?: number; tinggi?: number; depanBidik?: number; fov?: number; lag?: number; bank?: boolean };
/** Chase: offset relatif arah gerak (belakang/samping), bidik sedikit di depan subjek; banking ikut belokan. */
export const kejar = (subj: Jalur, f: number, o: KejarOpts = {}): Cam => {
  const fw = arahGerak(subj, f), kanan: Vec3 = [-fw[2], 0, fw[0]];
  const s = lagPos(subj, f, o.lag ?? 6);
  const b = o.belakang ?? 3, sm = o.samping ?? 1.2, t = o.tinggi ?? 1.4, dp = o.depanBidik ?? 2;
  const pos: Vec3 = [s[0] - fw[0] * b + kanan[0] * sm, s[1] + t, s[2] - fw[2] * b + kanan[2] * sm];
  const ns = subj(f);
  const look: Vec3 = [ns[0] + fw[0] * dp, ns[1] + 0.6, ns[2] + fw[2] * dp];
  return { pos, look, fov: o.fov ?? 68, roll: o.bank === false ? 0 : bankDariBelok(subj, f) };
};

/** Crane-follow: dari offset rendah ke offset tinggi selama [f0,f1] sambil terus membidik subjek. */
export const derekIkut = (subj: Jalur, f: number, f0: number, f1: number, dari: Vec3, ke: Vec3, fov: [number, number] = [65, 55], lag = 6): Cam => {
  const k = halus((f - f0) / Math.max(1, f1 - f0));
  const s = lagPos(subj, f, lag);
  return { pos: add(s, lerp(dari, ke, k)), look: add(lagPos(subj, f, 2), [0, 0.5, 0]), fov: fov[0] + (fov[1] - fov[0]) * k, roll: 0 };
};

/** Catmull-Rom melalui titik-titik (dipakai tembus()). */
const cr = (P: Vec3[], t: number): Vec3 => {
  const n = P.length - 1, x = Math.max(0, Math.min(n - 1e-6, t * n)), i = Math.floor(x), u = x - i;
  const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(n, i + 2)];
  return [0, 1, 2].map((k) => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * u + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u * u + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * u * u * u)) as Vec3;
};
/** Terbang menembus celah: kamera mengikuti kurva titik (luar → celah jendela → dalam), bidik menuju subjek/titik. */
export const tembus = (f: number, f0: number, f1: number, titik: Vec3[], bidik: Vec3 | Jalur, fov: [number, number] = [60, 70]): Cam => {
  const k = halus((f - f0) / Math.max(1, f1 - f0));
  const look = typeof bidik === "function" ? bidik(f) : bidik;
  return { pos: cr(titik, k), look, fov: fov[0] + (fov[1] - fov[0]) * k, roll: 0 };
};

/** Alih subjek tanpa potongan: kamera A berpindah halus ke kamera B selama [f0,f1] (match action / ikuti benda yang dilempar). */
export const serah = (f: number, f0: number, f1: number, A: (f: number) => Cam, B: (f: number) => Cam): Cam => {
  if (f <= f0) return A(f);
  if (f >= f1) return B(f);
  const k = halus((f - f0) / (f1 - f0)), a = A(f), b = B(f);
  return { pos: lerp(a.pos, b.pos, k), look: lerp(a.look, b.look, k), fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k };
};

/** Jarak kamera agar tokoh setinggi `tinggi` m mengisi `porsi` tinggi layar pada fov vertikal (derajat). */
export const jarakIsi = (tinggi: number, porsi: number, fov: number) => tinggi / porsi / (2 * Math.tan((fov * Math.PI) / 360));
