#!/usr/bin/env bash
# Unduh ulang aset alam BlenderKit (royalty_free → TIDAK di-commit, repo publik; rules/asset-blendkit.md §8).
# Aset gratis tidak butuh API key. Jalankan sebelum render bila public/models/kit/blendkit/alam/*.glb belum ada.
set -e
cd "$(dirname "$0")/../.."
export BK_OUT=public/models/kit/blendkit/alam
while IFS='|' read -r q n; do
  [ -f "$BK_OUT/$n.glb" ] || python3 scripts/kit/blendkit_get.py unduh "$q" "$n"
done <<'L'
Bent Coconut Palm Tree|kelapa-bengkok
Stylized Grass Clump|rumput-rumpun
Mangrove Tree|pohon-tropis
Fantesy tree|pohon-stylized
Low Poly Multicolor Palm Tree|palem-lowpoly
L
