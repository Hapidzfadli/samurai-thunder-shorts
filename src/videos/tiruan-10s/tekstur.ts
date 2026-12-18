/* Tekstur prosedural: langit lukis, tanah lumpur terakota + genangan + kawah */
import * as THREE from "three";

const hash = (x: number, y: number, s: number) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const sm = (t: number) => t * t * (3 - 2 * t);
export const vnoise = (x: number, y: number, s: number) => {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  const u = sm(xf), v = sm(yf);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
export const fbm = (x: number, y: number, s: number, o = 4) => {
  let a = 0.5, f = 1, r = 0, n = 0;
  for (let i = 0; i < o; i++) { r += a * vnoise(x * f, y * f, s + i * 17); n += a; a *= 0.5; f *= 2.03; }
  return r / n;
};
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hex = (h: string): [number, number, number] => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = (a: [number, number, number], b: [number, number, number], t: number): [number, number, number] => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Langit equirect: biru #2e78d9, awan putih/lila/mauve/gelap, domain-warp berputar */
export const buatLangit = (): THREE.CanvasTexture => {
  const W = 1024, H = 512;
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const ctx = cv.getContext("2d")!; const img = ctx.createImageData(W, H);
  const zen = hex("#2f7ad8"), hor = hex("#b9c4e6"), white = hex("#f1f1fb"), lilac = hex("#8d9bc5"), mauve = hex("#8a7b82"), dark = hex("#4b4452");
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x / W, v = y / H;
    const wx = fbm(u * 9, v * 4, 3) * 2.6, wy = fbm(u * 9 + 9, v * 4 + 4, 8) * 2.6;
    const c = fbm(u * 7 + wx, v * 3.5 + wy, 21, 5);
    const mask = ss(0.40, 0.50, c);
    const sh = fbm(u * 8 + wy, v * 4.5 + wx, 40, 4);
    let base = mix(zen, hor, Math.pow(v, 1.6));
    let cloud = mix(white, mix(lilac, dark, ss(0.62, 0.85, sh) * 0.8), ss(0.42, 0.6, sh));
    cloud = mix(cloud, mauve, ss(0.6, 0.85, sh) * 0.25);
    const col = mix(base, cloud, mask);
    const i = (y * W + x) * 4; img.data[i] = col[0]; img.data[i + 1] = col[1]; img.data[i + 2] = col[2]; img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; return t;
};

/** Tanah: lumpur terakota + genangan biru-lila + kawah. world = lebar dunia (m) yang dicakup */
export const buatTanah = (seed: number, frek: number, genang = 0.6): THREE.CanvasTexture => {
  const S = 1024;
  const cv = document.createElement("canvas"); cv.width = S; cv.height = S;
  const ctx = cv.getContext("2d")!; const img = ctx.createImageData(S, S);
  const a = hex("#784e46"), b = hex("#6a3d34"), c = hex("#865c50"), d = hex("#533136"), p1 = hex("#4e5a8a"), p2 = hex("#8592c0"), rim = hex("#3b2a30");
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S * frek, v = y / S * frek;
    const n = fbm(u, v, seed, 5);
    let col = mix(mix(a, b, ss(0.35, 0.6, n)), c, ss(0.62, 0.78, fbm(u * 2.3, v * 2.3, seed + 5, 3)) * 0.8);
    col = mix(col, d, ss(0.55, 0.75, fbm(u * 0.7 + 3, v * 0.7, seed + 9, 3)) * 0.45);
    const pn = fbm(u * 0.9 + 11, v * 0.9 + 7, seed + 31, 4);
    const edge = ss(genang, genang + 0.025, pn);
    if (edge > 0) {
      const dep = ss(genang, genang + 0.12, pn);
      const refl = mix(p1, p2, fbm(u * 3, v * 3, seed + 2, 3));
      col = mix(col, rim, (edge - Math.max(0, edge - 0.5) * 2) * 0.55 * (1 - dep));
      col = mix(col, refl, edge * 0.8);
    }
    const i = (y * S + x) * 4; img.data[i] = col[0]; img.data[i + 1] = col[1]; img.data[i + 2] = col[2]; img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
};
