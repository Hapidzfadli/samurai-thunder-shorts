/* Pose kunci tokoh 2D per frame (30 fps) untuk 10 detik pertama. */
import { REF_BRIT_MARAH, REF_BRIT_TENANG, REF_JERMAN, type Pose2 } from "./gambar2d";
import { lerpPose } from "./Char2D";

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const ease = (t: number) => { t = clamp(t); return t * t * (3 - 2 * t); };

const ANGKAT: Pose2 = REF_BRIT_MARAH;
const TEBAS: Pose2 = {
  ...REF_BRIT_MARAH, head: [-40, -78], tilt: -10, hats: -16, look: 0.5,
  rArm: [83, 20, 100, 40, 20, 80, -60, 105], tool: { type: "kapak", handle: [-40, 100, -300, 300], kepala: [-300, 300, -0.9] },
};
const LENGAH: Pose2 = { ...REF_BRIT_TENANG, wajah: "o", tilt: -8, head: [10, -104], hats: 6 };

const AYUN: Pose2 = { ...REF_BRIT_MARAH, head: [-30, -92], tilt: -8, hats: -12, rArm: [83, 20, 130, -60, 120, -150, 100, -190], tool: { type: "kapak", handle: [100, -190, -80, -330], kepala: [-80, -330, -0.5] } };
const SIKLUS: [number, Pose2][] = [[0, TEBAS], [4, TEBAS], [8, lerpPose(TEBAS, ANGKAT, 0.5)], [11, ANGKAT], [14, ANGKAT], [16, AYUN], [18, TEBAS]];
const poseSiklus = (ph: number): Pose2 => {
  let i = 0; while (i < SIKLUS.length - 2 && ph >= SIKLUS[i + 1][0]) i++;
  const [t0, a] = SIKLUS[i], [t1, b] = SIKLUS[i + 1];
  return lerpPose(a, b, ease((ph - t0) / (t1 - t0)));
};

/** prajurit Inggris: 0–36 menebang (kena di f9 & f27, siklus 18 frame sesuai acuan), 36–62 menengadah, 62+ bersandar pada kapak */
export const poseBrit = (f: number): Pose2 => {
  if (f < 36) return poseSiklus((((f - 9) % 18) + 18) % 18);
  if (f < 62) return lerpPose(TEBAS, LENGAH, ease((f - 36) / 10));
  const sw = Math.sin(f * 0.11) * 2;
  const tenang: Pose2 = { ...REF_BRIT_TENANG, tilt: REF_BRIT_TENANG.tilt + sw * 0.4, head: [13, -100 + Math.sin(f * 0.15)], wajah: "tenang" };
  return f < 70 ? lerpPose(LENGAH, tenang, ease((f - 62) / 8)) : tenang;
};

const kedip = (f: number, off: number) => ((f + off) % 97 < 3 ? 1 : 0);
void kedip;

export const poseJermanKiri = (f: number): Pose2 => ({
  ...REF_JERMAN, head: [-27 + Math.sin(f * 0.05) * 2, -104], tilt: -2 + Math.sin(f * 0.05) * 1.5, look: f > 200 ? -0.5 : 0.4,
  lArm: [-75, 43, -140, 30, -200, 10, -212, -20], rArm: [73, 43, 120, 58, 147, 148, 143, 228],
  lampu: [-212, -20],
});
export const poseJermanKanan = (f: number): Pose2 => {
  const ramah = f >= 250;
  const w = Math.sin(f * 0.5) * 14;
  return {
    ...REF_JERMAN, head: [-27, -104 + Math.sin(f * 0.1 + 2)], tilt: ramah ? 6 : 0, wajah: ramah ? "senyum" : "tenang", look: -0.2,
    rArm: ramah ? [73, 43, 150, 20, 190 + w, -30, 205 + w, -70] : REF_JERMAN.rArm,
  };
};
