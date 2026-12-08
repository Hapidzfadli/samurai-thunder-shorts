import { Config } from "@remotion/cli/config";
import { existsSync } from "node:fs";

// Container cloud Claude Code: remotion.media diblokir, jadi pakai Chrome Headless Shell
// bawaan Playwright bila ada. Di Colab/lokal lain file ini tidak ada → Remotion unduh sendiri.
const HEADLESS_LOKAL =
  "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
if (existsSync(HEADLESS_LOKAL)) Config.setBrowserExecutable(HEADLESS_LOKAL);

// Three.js needs a real GL backend in headless Chrome. "swangle" = SwiftShader via ANGLE (works without a GPU).
Config.setChromiumOpenGlRenderer("swangle");
Config.setVideoImageFormat("jpeg");
Config.setJpegQuality(92);
