#!/usr/bin/env bash
# QA jalur kamera sebelum render: bash scripts/qa/cek_kamera.sh <slug>
# Butuh src/videos/<slug>/kamera.ts (tanpa React). Lihat scripts/qa/cek_kamera.ts.
set -euo pipefail
cd "$(dirname "$0")/../.."
SLUG="${1:?slug video wajib, mis. lompat-bareng}"
SRC="src/videos/$SLUG/kamera.ts"
[ -f "$SRC" ] || { echo "tidak ada $SRC — pisahkan kunci kamera ke kamera.ts (rules/camera.md §QA otomatis)"; exit 2; }
TMP=$(mktemp -d)
npx esbuild "$SRC" --bundle --platform=node --format=cjs --log-level=warning --outfile="$TMP/kamera.cjs"
npx esbuild scripts/qa/cek_kamera.ts --bundle --platform=node --format=cjs --log-level=warning --outfile="$TMP/cek.cjs"
node "$TMP/cek.cjs" "$TMP/kamera.cjs"
