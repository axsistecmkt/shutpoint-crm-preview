#!/usr/bin/env bash
# Genera dist-webinar/ con SOLO la landing del webinar (webinar.html -> index.html).
# Uso local:        bash scripts/build-webinar.sh
# Cloudflare Pages: Build command = bash scripts/build-webinar.sh
#                   Build output directory = dist-webinar
set -euo pipefail
cd "$(dirname "$0")/.."

OUT=dist-webinar
rm -rf "$OUT"
mkdir -p "$OUT/assets/brand"

cp webinar.html "$OUT/index.html"
cp webinar.css webinar.js "$OUT/"
cp -r assets/webinar "$OUT/assets/webinar"
rm -f "$OUT/assets/webinar/hero-oficina-playa.webp" "$OUT/assets/webinar/wendy.webp"   # sin uso en la landing
cp assets/brand/shutpoint-icon.png "$OUT/assets/brand/"
cp _headers "$OUT/_headers"

echo "Listo: $OUT/ ($(find "$OUT" -type f | wc -l) archivos)"
