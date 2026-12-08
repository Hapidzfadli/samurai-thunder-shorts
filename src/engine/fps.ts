/* ================================================================== */
/* Standar frame rate PZClip.                                         */
/* Video BARU = 30 fps (sejak 8 Des 2026). Video 60 fps sebelumnya     */
/* (kereta-pasir, tacoma, sawah-tikus, lotito, hacker-gagal) selalu     */
/* mengoper fps-nya sendiri dari timing.json, jadi tidak terpengaruh.   */
/*                                                                    */
/* Pustaka gerakan `retroMotion` & kamera `freestyle` ditulis dalam    */
/* "frame basis 30 fps". Di komposisi 60 fps, ubah frame komposisi ke  */
/* frame basis dengan `t30(f)` sebelum memanggil pustaka tersebut,     */
/* sehingga kecepatan gerak tetap benar (hanya lebih halus).           */
/* ================================================================== */

/** Frame rate standar untuk semua video baru. */
export const FPS = 30;

/** Frame rate basis pustaka gerakan (retroMotion, freestyle, ACTIONS). */
export const BASE_FPS = 30;

/** Detik → jumlah frame pada `fps` (default 30). */
export const sec = (s: number, fps: number = FPS): number => Math.round(s * fps);

/** Frame komposisi → detik. */
export const toSec = (f: number, fps: number = FPS): number => f / fps;

/** Frame komposisi (mis. 60 fps) → frame basis 30 fps untuk retroMotion/freestyle (pecahan dipertahankan). */
export const t30 = (f: number, fps: number = FPS): number => (f * BASE_FPS) / fps;

/** Frekuensi mulut `talkAt` yang setara 0.92/frame @30 fps, disesuaikan ke `fps`. */
export const mouthFreq = (fps: number = FPS): number => (0.92 * BASE_FPS) / fps;
