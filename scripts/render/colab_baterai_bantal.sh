#!/usr/bin/env bash
# ==============================================================================
# Pipeline produksi final 60 fps "BOM DI BAWAH BANTAL" di GPU Google Colab T4
# Menjalankan:
#   0. Bootstrap Node.js >= 20, npm ci, dan VoxCPM2 + faster-whisper bila belum ada
#   1. VoxCPM2 voice-over multi-emosi (dodi) -> voice.json
#   2. build_baterai_bantal.py (vo_polish + 3-lapis spatial SFX + -14 LUFS)
#   3. Validasi TypeScript (npx tsc --noEmit)
#   4. Aktivasi NVIDIA EGL GPU (colab_setup_gpu.sh)
#   5. Render Remotion ThreeCanvas 60 fps (--gl=angle-egl)
#   6. Mux audio AAC 192k + faststart -> exports/baterai-bantal-60fps-v1.mp4
#   7. Ekstrak lembar kontak QA 18 frame + verifikasi ffprobe, ebur128 & HDRI
# ==============================================================================
set -euo pipefail

cd "$(dirname "$0")/../.."
mkdir -p out exports/qa

echo "=== [0/7] Bootstrap Lingkungan Colab ==="
if ! command -v node >/dev/null 2>&1 || [ "$(node -v | sed 's/v//' | cut -d. -f1)" -lt 20 ]; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y nodejs
fi
if [ ! -d node_modules ]; then
  npm ci --no-audit --no-fund
fi
if [ "${SKIP_AUDIO:-0}" = "1" ] && [ -f public/audio/baterai_bantal_master.mp3 ] && [ -f src/videos/baterai-bantal/data/timing.json ]; then
  echo "=== [1/7] & [2/7] SKIP_AUDIO=1: memakai audio master & timing.json yang sudah ada di repo ==="
else
  if ! python3 -c "import voxcpm, faster_whisper, scipy" >/dev/null 2>&1; then
    pip install -q voxcpm faster-whisper scipy soundfile
  fi

  if [ "${SKIP_VOX:-0}" = "1" ] && [ -f src/videos/baterai-bantal/data/voice.json ]; then
    echo "=== [1/7] SKIP_VOX=1: memakai voice.json & klip WAV yang sudah ada ==="
  else
    echo "=== [1/7] VoxCPM2 Multi-Emosi Voice-Over (60 fps, CUDA) ==="
    if [ -f .venv/bin/activate ]; then
      # shellcheck disable=SC1091
      source .venv/bin/activate
    fi
    export VOX_DEVICE="${VOX_DEVICE:-cuda}"
    export VOX_FPS=60
    export VOX_STEPS="${VOX_STEPS:-20}"
    python3 scripts/audio/voice_vox.py scripts/naskah/baterai_bantal.json baterai_bantal
  fi

  echo "=== [2/7] Build Audio Master (-14 LUFS) & Timing 60 fps ==="
  python3 scripts/audio/build_baterai_bantal.py
fi

echo "=== [3/7] Validasi TypeScript ==="
npx tsc --noEmit

echo "=== [4/7] Konfigurasi NVIDIA EGL / Vulkan ICD untuk GPU Colab ==="
bash scripts/render/colab_setup_gpu.sh
nvidia-smi --query-gpu=name,memory.total --format=csv,noheader

echo "=== [5/7] Render Video 60 fps Tanpa Audio (--gl=angle-egl) ==="
CONC="$(nproc)"
if [ "$CONC" -gt 4 ]; then
  CONC=4
fi
npx remotion render src/index.ts BateraiBantal out/silent.mp4 \
  --gl=angle-egl \
  --concurrency="$CONC" \
  --muted \
  --crf=19 \
  --x264-preset=fast

echo "=== [6/7] Mux Video + Audio Master AAC 192k + Faststart ==="
FINAL_MP4="exports/baterai-bantal-60fps-v1.mp4"
ffmpeg -y -v error \
  -i out/silent.mp4 \
  -i public/audio/baterai_bantal_master.mp3 \
  -map 0:v -map 1:a \
  -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart \
  "$FINAL_MP4"

SIZE_BYTES=$(stat -c%s "$FINAL_MP4")
if [ "$SIZE_BYTES" -gt 99614720 ]; then
  echo "Ukuran $FINAL_MP4 ($SIZE_BYTES byte) > 95 MB, re-encode CRF 21..."
  ffmpeg -y -v error \
    -i "$FINAL_MP4" \
    -c:v libx264 -crf 21 -preset fast -pix_fmt yuv420p -c:a copy -movflags +faststart \
    "${FINAL_MP4}.tmp.mp4"
  mv "${FINAL_MP4}.tmp.mp4" "$FINAL_MP4"
fi

echo "=== [7/7] Ekstrak Lembar Kontak 18 Frame + Audit ffprobe & ebur128 ==="
DUR_SEC=$(ffprobe -v error -show_entries format=duration -of default=nw=1:nk=1 "$FINAL_MP4")
export DUR_SEC
ffmpeg -y -v error -i "$FINAL_MP4" \
  -vf "fps=18/${DUR_SEC},scale=360:640,tile=6x3" \
  -frames:v 1 -q:v 3 \
  exports/qa/baterai-bantal-qa.jpg

echo "--- Stream & Container Info ---"
ffprobe -v error -show_format -show_streams -of compact=p=0:nk=0 "$FINAL_MP4"

echo "--- Audit Loudness EBU R128 ---"
ffmpeg -hide_banner -nostats -i "$FINAL_MP4" -af ebur128=framelog=verbose -f null - 2>&1 | tail -n 15

echo "--- Audit Kecerahan Latar MP4 (Anti Black-Sky / Frame Kosong) ---"
python3 - <<'PY'
import os, subprocess, numpy as np
dur = float(os.environ["DUR_SEC"])
bad = []
for frac in [0.04, 0.16, 0.28, 0.42, 0.56, 0.70, 0.84, 0.94]:
    sec = round(dur * frac, 2)
    raw = subprocess.check_output([
        "ffmpeg", "-v", "error", "-ss", str(sec), "-i", "exports/baterai-bantal-60fps-v1.mp4",
        "-vf", "crop=200:100:440:30", "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"
    ])
    m = float(np.frombuffer(raw, dtype=np.uint8).mean())
    print(f"t={sec:5.2f}s ({int(frac*100):2d}%): sky_mean={m:.1f}")
    if m < 10.0:
        bad.append((sec, m))
if bad:
    raise SystemExit(f"SKY_AUDIT_FAILED: latar gelap terdeteksi di {bad}")
print("SKY_AUDIT_OK")
PY

rm -f out/silent.mp4
touch /content/baterai_bantal.done
echo "SELESAI: $FINAL_MP4 (dan exports/qa/baterai-bantal-qa.jpg)"
