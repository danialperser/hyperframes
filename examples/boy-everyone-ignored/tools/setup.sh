#!/usr/bin/env bash
# Copies runtime libraries next to the composition (renders never fetch) and fetches CC0 HDRIs.
set -euo pipefail
cd "$(dirname "$0")/.."
R=../..
mkdir -p lib/addons assets/env
cp $R/node_modules/three/build/three.module.js lib/three.module.js
cp -r $R/node_modules/three/examples/jsm/. lib/addons/
cp "$(ls -d $R/node_modules/.bun/gsap@3.15.0/node_modules/gsap/dist)/gsap.min.js" lib/gsap.min.js
for f in venice_sunset_1k spruit_sunrise_1k royal_esplanade_1k; do
  [ -f assets/env/$f.hdr ] || curl -sSfL -o assets/env/$f.hdr "https://raw.githubusercontent.com/mrdoob/three.js/r170/examples/textures/equirectangular/$f.hdr"
done
