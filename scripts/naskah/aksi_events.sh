#!/usr/bin/env bash
# Hitung kejadian aksi (SFX/efek) dari <folder>/aksi.json + timing.json → <folder>/aksi_events.json
set -euo pipefail
cd "$(dirname "$0")/../.."
OUT=$(mktemp -d)/aksi_events.cjs
npx esbuild scripts/naskah/aksi_events.ts --bundle --platform=node --format=cjs --log-level=warning --outfile="$OUT"
node "$OUT" "$1"
