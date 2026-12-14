/* ================================================================== */
/* AKSI SINKRON NARASI — `aksiAt()` (standar 11 Des 2026)             */
/* Menjangkar aksi pustaka (`ACTIONS`, mis. "gali", "timba", "tabur")  */
/* ke kata kerja narasi: frame kontak aksi (`hit`) jatuh TEPAT di kata */
/* pemicu, antisipasi sebelumnya, berulang sampai `sampai`, lalu       */
/* kembali halus ke sikap `bodyAt`. Wajah (`faceAt`/lip-sync) tetap    */
/* hidup karena hanya kunci badan yang ditimpa. Deterministik.         */
/*                                                                      */
/*   const base = { ...RAKA, ...bodyAt(f, …), ...faceAt(f, …) };        */
/*   const a = aksiAt(f, base, [{ at: wf(9, 4), id: "gali", sampai: ls(10) }], 30); */
/*   <RetroCard p={a.p} props={a.props} … />                            */
/*   SFX/efek: aksiEvents(list) → [{frame, jenis}] (mis. "tusuk").      */
/* ================================================================== */
import type { RetroParams } from "./drawRetro";
import { ACTIONS, BASE_FRONT, BASE_SIDE, BASE_SIDE_L, mixPose, type PP, type Prop } from "./retroMotion";

export type AksiKey = {
  /** frame KATA KERJA di narasi (dari timing kata Whisper): kontak aksi jatuh di sini */
  at: number;
  /** id aksi di `ACTIONS` (aksi kerja: gali, cangkul, timba, tabur, sapu, aduk; juga hammer, push, pick, …) */
  id: string;
  /** aksi berulang sampai frame ini (bawaan: `ulang` siklus); tokoh lalu kembali ke sikap biasa */
  sampai?: number;
  /** jumlah siklus bila `sampai` tak diisi (bawaan 2 untuk aksi berulang, 1 untuk aksi sekali) */
  ulang?: number;
  /** arah hadap selama aksi (bawaan sideR untuk aksi samping) */
  view?: "sideR" | "sideL" | "front";
  /** pengali kecepatan (1 = tempo pustaka) */
  speed?: number;
  /** false = jangan gambar alat/partikel (mis. alat 3D sendiri lewat RetroInHand) */
  alat?: boolean;
};

/** lama masuk/keluar dari sikap biasa ke aksi (detik) */
export const AKSI_BLEND = 0.2;
const BODY_KEYS = ["pitch", "bob", "squash", "headTilt", "lean", "armL", "armR", "legL", "legR", "view", "back"] as const;
const sm = (x: number) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };

type Span = { k: AksiKey; t0: number; end: number; durF: number; hit: number; loop: boolean };
const spanOf = (k: AksiKey, fps: number): Span | undefined => {
  const a = ACTIONS.find((x) => x.id === k.id);
  if (!a) return undefined;
  const sp = k.speed ?? 1, per = fps / 30 / sp;
  const durF = a.dur * per, t0 = k.at - (a.hit ?? 0) * per;
  const reps = k.ulang ?? (a.loop ? 2 : 1);
  let end = k.sampai ?? t0 + reps * durF;
  if (a.loop && k.sampai !== undefined) end = t0 + Math.max(1, Math.floor((k.sampai - t0) / durF + 0.25)) * durF; // akhiri di batas siklus (pose siap), tak jauh melewati `sampai`
  return { k, t0, end, durF, hit: a.hit ?? 0, loop: !!a.loop };
};

export type AksiOut = { p: RetroParams; props: Prop[]; w: number; id?: string };

/** pose tokoh pada frame `f`: `base` (= tokoh + bodyAt + faceAt) ditimpa aksi aktif dengan campuran halus */
export const aksiAt = (f: number, base: RetroParams, list: AksiKey[], fps = 30): AksiOut => {
  const B = AKSI_BLEND * fps;
  let cur: Span | undefined;
  for (const k of list) {
    const s = spanOf(k, fps);
    if (s && f >= s.t0 - B && f <= s.end + B && (!cur || s.k.at >= cur.k.at)) cur = s;
  }
  if (!cur) return { p: base, props: [], w: 0 };
  const a = ACTIONS.find((x) => x.id === cur!.k.id)!;
  const sp = cur.k.speed ?? 1;
  const raw = (Math.min(Math.max(f, cur.t0), cur.end) - cur.t0) * (30 / fps) * sp;
  const t = a.loop ? raw % a.dur : Math.min(a.dur, raw);
  const w = f < cur.t0 ? sm((f - (cur.t0 - B)) / B) : f > cur.end ? sm(1 - (f - cur.end) / B) : 1;

  const view = cur.k.view ?? (a.view === "side" ? "sideR" : "front");
  const act = { ...a.pose(t, base), view, back: false } as PP;
  // titik awal campuran: bila tampak berbeda, mulai dari pose netral tampak aksi (sudut lengan depan ≠ samping)
  const baseSide = base.view === "side" || base.view === "sideR" || base.view === "sideL";
  const actSide = view !== "front";
  const from: PP = baseSide === actSide ? base : { ...(actSide ? (view === "sideL" ? BASE_SIDE_L : BASE_SIDE) : BASE_FRONT), bob: base.bob, squash: base.squash, view };
  const mixed = mixPose(from, act, w);
  const p = { ...base } as RetroParams;
  for (const key of BODY_KEYS) if (mixed[key] !== undefined) (p as Record<string, unknown>)[key] = mixed[key];
  p.view = w > 0 ? view : base.view;
  const props = cur.k.alat === false || w < 0.35 || !a.props ? [] : a.props(t, p);
  return { p, props, w, id: a.id };
};

/** frame kejadian (kontak, buang tanah, tarik tali, …) untuk SFX & efek 3D — dari daftar aksi yang sama */
export const aksiEvents = (list: AksiKey[], fps = 30): { frame: number; jenis: string; id: string }[] => {
  const out: { frame: number; jenis: string; id: string }[] = [];
  for (const k of list) {
    const s = spanOf(k, fps);
    const a = ACTIONS.find((x) => x.id === k.id);
    if (!s || !a?.events) continue;
    const per = fps / 30 / (k.speed ?? 1);
    for (let r = 0; s.t0 + r * s.durF < s.end; r++)
      for (const [ev, jenis] of a.events) {
        const fr = Math.round(s.t0 + r * s.durF + ev * per);
        if (fr <= s.end) out.push({ frame: fr, jenis, id: a.id });
      }
  }
  return out.sort((x, y) => x.frame - y.frame);
};

/* ---------------------------------------------------------------- daftar aksi dari data (naskah ↔ pewaktuan kata)
 * `data/aksi.json` per video = sumber tunggal untuk adegan (aksiAt) DAN skrip audio (aksiEvents → SFX):
 *   [{ "tokoh": "raka", "id": "gali", "at": [11, 4], "sampai": [12, 0, -8] }, …]
 * Rujukan frame: angka = frame mutlak; [baris, kata] = frame kata ke-k di baris itu; [baris, null, +off] = awal baris + off.
 */
export type FrameRef = number | [number, number | null, number?];
export type AksiRow = { tokoh: string; id: string; at: FrameRef; sampai?: FrameRef; ulang?: number; view?: AksiKey["view"]; speed?: number; alat?: boolean };
export type TimingLike = { lineStarts: number[]; words: { from: number }[] };

export const frameOf = (r: FrameRef, T: TimingLike): number => {
  if (typeof r === "number") return r;
  const [line, word, off = 0] = r;
  const a = T.lineStarts[line];
  if (word === null) return a + off;
  const W = T.words.filter((w) => w.from >= a);
  return W[Math.min(word, W.length - 1)].from + off;
};

/** baris data → AksiKey per tokoh (frame sudah dihitung dari pewaktuan kata) */
export const aksiDariData = (rows: AksiRow[], T: TimingLike): Record<string, AksiKey[]> => {
  const out: Record<string, AksiKey[]> = {};
  for (const r of rows) {
    const k: AksiKey = { at: frameOf(r.at, T), id: r.id };
    if (r.sampai !== undefined) k.sampai = frameOf(r.sampai, T);
    if (r.ulang !== undefined) k.ulang = r.ulang;
    if (r.view) k.view = r.view;
    if (r.speed) k.speed = r.speed;
    if (r.alat === false) k.alat = false;
    (out[r.tokoh] ??= []).push(k);
  }
  return out;
};
