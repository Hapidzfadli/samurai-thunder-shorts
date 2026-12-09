#!/usr/bin/env bash
# ============================================================================
# STANDAR RENDER COLAB (wajib untuk semua video): GPU NVIDIA aktif + terverifikasi.
#
#   bash scripts/render/colab_render.sh <Komposisi> <keluar.mp4> [argumen remotion tambahan...]
#   contoh: bash scripts/render/colab_render.sh KambingKabur /content/kk.mp4
#           bash scripts/render/colab_render.sh KambingKabur /content/klip.mp4 --frames=0-539
#
# Yang dilakukan (urut):
#  1. Node 20 + `npm ci` (dilewati bila node_modules sudah ada di runtime ini).
#  2. Aktifkan driver NVIDIA bawaan Colab untuk Chromium (EGL + Vulkan ICD) -> colab_setup_gpu.sh.
#     Driver TIDAK perlu diinstal: sudah ada di /usr/lib64-nvidia, hanya belum didaftarkan.
#  3. VERIFIKASI: `remotion gpu --gl=angle-egl` harus menyebut NVIDIA. Bila Chromium jatuh ke CPU
#     (SwiftShader/Mesa/llvmpipe = 10-20x lebih lambat), render DIBATALKAN (kecuali IZINKAN_CPU=1).
#  4. Render: --gl=angle-egl, konkurensi = min(vCPU, 5)  (T4 2 vCPU -> 2; L4 -> 5; >5 tab
#     menghabiskan memori GPU -> "WebGL context lost"), crf 19, timeout 600 dtk/frame.
#  5. Log ke /content/render_<Komposisi>.log; baris terakhir "RENDER_SELESAI" atau "RENDER_GAGAL".
# Jalankan terlepas dari kernel (lihat rules/render-colab.md §2):
#   python: subprocess.Popen(["bash","-c","cd /content/r && bash scripts/render/colab_render.sh X /content/x.mp4"], start_new_session=True)
# ============================================================================
set -uo pipefail
KOMP="${1:?Komposisi wajib}"; KELUAR="${2:?file keluaran wajib}"; shift 2
LOG="/content/render_${KOMP}.log"
[ -d /content ] || LOG="./render_${KOMP}.log"
exec > >(tee -a "$LOG") 2>&1
t0=$(date +%s)
echo "== $(date '+%F %T') render $KOMP -> $KELUAR"

# 1. Node + dependensi
if ! command -v node >/dev/null 2>&1; then
  echo "-- pasang Node 20"; curl -fsSL https://deb.nodesource.com/setup_20.x | bash - >/dev/null 2>&1; apt-get install -y -qq nodejs >/dev/null 2>&1
fi
if [ ! -d node_modules/@remotion/cli ]; then
  echo "-- npm ci"; npm ci --no-audit --no-fund >/dev/null 2>&1 || { echo "npm ci gagal"; echo RENDER_GAGAL; exit 1; }
fi

# 2. Aktifkan GPU NVIDIA untuk Chromium
bash "$(dirname "$0")/colab_setup_gpu.sh"
nvidia-smi --query-gpu=name,memory.total,driver_version --format=csv,noheader 2>/dev/null || echo "(nvidia-smi tidak ada)"

# 3. Verifikasi Chromium benar-benar memakai GPU NVIDIA
GPUINFO=$(timeout 180 npx remotion gpu --gl=angle-egl 2>&1 || true)
if echo "$GPUINFO" | grep -qi "nvidia"; then
  echo "-- OK: Chromium memakai GPU NVIDIA ($(echo "$GPUINFO" | grep -io 'nvidia[^,)]*' | head -1))"
else
  echo "$GPUINFO" | grep -iE "renderer|vendor|webgl|swiftshader|llvmpipe|mesa" | head -8
  if [ "${IZINKAN_CPU:-0}" != "1" ]; then
    echo "!! Chromium TIDAK memakai GPU NVIDIA (jatuh ke CPU). Render dibatalkan."
    echo "   Cek: runtime harus GPU (T4/L4), colab_setup_gpu.sh sukses, flag --gl=angle-egl. IZINKAN_CPU=1 untuk paksa."
    echo RENDER_GAGAL; exit 2
  fi
  echo "!! peringatan: render CPU (IZINKAN_CPU=1)"
fi

# 4. Render
N=$(nproc); C=$(( N > 5 ? 5 : N ))
echo "-- konkurensi $C (vCPU $N)"
npx remotion render src/index.ts "$KOMP" "$KELUAR" --gl=angle-egl --concurrency="$C" --crf=19 --timeout=600000 "$@"
rc=$?
echo "== selesai dalam $(( $(date +%s) - t0 )) dtk (kode $rc)"
[ $rc -eq 0 ] && echo RENDER_SELESAI || echo RENDER_GAGAL
exit $rc
