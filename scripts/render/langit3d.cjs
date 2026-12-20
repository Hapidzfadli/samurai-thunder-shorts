// Runs the actual Remotion composition, same component as src/Root.tsx.
const { bundle } = require("@remotion/bundler");
const { renderMedia, selectComposition, openBrowser } = require("@remotion/renderer");
const fs = require("node:fs"),
  path = require("node:path");
const dir = "out/langit3d",
  pub = dir + "/static";
const preview = process.argv.includes("--qa");
async function main() {
  for (const file of [
    "draco",
    "langit",
    "audio/langit_master.mp3",
    "hdri/mendung.hdr",
    "hdri/senja.hdr",
    "models/kit/nature/PalmTree_1.glb",
    "models/kit/city/concrete_road_barrier.glb",
  ]) {
    fs.mkdirSync(path.dirname(pub + "/" + file), { recursive: true });
    fs.cpSync("public/" + file, pub + "/" + file, { recursive: true });
  }
  const serveUrl = await bundle({
    entryPoint: path.resolve("src/videos/langit-3d/entry.tsx"),
    publicDir: path.resolve(pub),
  });
  const chromiumOptions = {
    gl: process.env.LANGIT_GL || "angle",
    flags: { "ignore-gpu-blocklist": true, "enable-gpu": true, "force-high-performance-gpu": true },
  };
  const puppeteerInstance = await openBrowser("chrome", { chromiumOptions });
  try {
    const config = {
      serveUrl,
      chromiumOptions,
      puppeteerInstance,
      timeoutInMilliseconds: 120000,
      onBrowserLog: (l) => {
        if (l.text.includes("GPU:") || l.type === "error") console.log(l.text.slice(0, 600));
      },
    };
    const composition = await selectComposition({ ...config, id: preview ? "LangitQA" : "Langit3D" });
    const range = process.argv
      .find((v) => v.startsWith("--range="))
      ?.slice(8)
      .split("-")
      .map(Number);
    const outputLocation = preview
      ? dir + "/preview.mp4"
      : range
        ? dir + "/part" + range[0] + ".mp4"
        : dir + "/video.mp4";
    let n = -1;
    await renderMedia({
      ...config,
      composition,
      outputLocation,
      frameRange: range,
      codec: "h264",
      crf: 16,
      x264Preset: "veryfast",
      concurrency: Number(process.env.WORKERS || 1),
      jpegQuality: 95,
      muted: true,
      onProgress: ({ renderedFrames: r }) => {
        if (r > n && (preview || r % 24 === 0 || r === 1)) {
          console.log(new Date().toISOString(), r);
          n = r;
        }
      },
    });
    if (!preview && !range)
      require("node:child_process").execFileSync("ffmpeg", [
        "-v",
        "error",
        "-y",
        "-i",
        outputLocation,
        "-i",
        "public/audio/langit_master.mp3",
        "-map",
        "0:v",
        "-map",
        "1:a",
        "-c:v",
        "copy",
        "-c:a",
        "aac",
        "-b:a",
        "192k",
        "-movflags",
        "+faststart",
        "-t",
        "90",
        "exports/langit-nusantara-v3.mp4",
      ]);
  } finally {
    await puppeteerInstance.close({ silent: true });
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
