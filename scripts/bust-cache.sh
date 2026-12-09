#!/usr/bin/env bash
# Actualiza ?v=<hash> de webinar.css/webinar.js en webinar.html para que los navegadores
# no sirvan versiones viejas desde la caché tras cada cambio. Correr antes de cada commit.
set -euo pipefail
cd "$(dirname "$0")/.."
css=$(md5sum webinar.css | cut -c1-8)
js=$(md5sum webinar.js | cut -c1-8)
sed -i -E "s#webinar\.css\?v=[A-Za-z0-9]+#webinar.css?v=$css#; s#webinar\.js\?v=[A-Za-z0-9]+#webinar.js?v=$js#" webinar.html
echo "css v=$css  js v=$js"
