/* Gerakan 60 fps (salinan pola Lotito): pose aksi dihaluskan 1-2-1 + cross-blend antar aksi (tanpa "pop") */
import { ACTIONS, poseOf, mixPose, ease, life } from "../../characters";
import type { RetroParams } from "../../characters";

const FPS = 60;
const smoothAt = (who: RetroParams, id: string, f: number, f0: number): RetroParams => {
  const a = ACTIONS.find((x) => x.id === id)!;
  const t = Math.max(0, f - f0) * (30 / FPS), d = 30 / FPS;
  const w = (x: number) => { const u = Math.max(0, x); return a.loop ? ((u % a.dur) + a.dur) % a.dur : Math.min(a.dur, u); };
  return mixPose(mixPose(poseOf(id, w(t - d), who), poseOf(id, w(t + d), who), 0.5), poseOf(id, w(t), who), 0.5) as RetroParams;
};

/** aksi `id` mulai di frame f0; bila `prev` diberikan, pose lama dilebur ke pose baru selama `blend` frame (ease) */
export const actL = (who: RetroParams, id: string, f: number, f0 = 0, seed = 0, prev?: { id: string; f0: number }, blend = 8): RetroParams => {
  let p = smoothAt(who, id, f, f0);
  if (prev && f - f0 < blend) p = mixPose(smoothAt(who, prev.id, f, prev.f0), p, ease((f - f0) / blend)) as RetroParams;
  return { ...p, ...life(f, seed, FPS) } as RetroParams;
};
