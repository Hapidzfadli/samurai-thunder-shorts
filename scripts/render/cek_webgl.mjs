// Cadangan cek GPU bila `remotion gpu` gagal membuka chrome://gpu (ERR_FAILED, ditemui 13 Des 2026 di L4):
// buka Chromium Remotion dengan --gl=angle-egl dan cetak UNMASKED_RENDERER WebGL. Harus menyebut NVIDIA.
import { openBrowser } from "@remotion/renderer";
const b = await openBrowser("chrome", { chromiumOptions: { gl: process.argv[2] ?? "angle-egl" } });
const page = await b.newPage({ context: () => null, logLevel: "error", indent: false, pageIndex: 0, onBrowserLog: null, onLog: () => {} });
const r = await page.evaluate(() => {
  const g = document.createElement("canvas").getContext("webgl");
  if (!g) return "tanpa WebGL";
  const e = g.getExtension("WEBGL_debug_renderer_info");
  return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER);
});
console.log("WEBGL_RENDERER:", r);
await b.close({ silent: true });
