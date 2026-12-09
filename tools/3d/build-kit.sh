#!/bin/sh
# Bundles the parts of three.js that scene3d.js uses into vendor/three-kit.js (one self-hosted file, no CDN).
# Run from tools/3d after `npm install`.
set -e
cd "$(dirname "$0")"
npx esbuild kit-entry.js --bundle --format=esm --minify --target=es2020 --legal-comments=none \
  --banner:js="/* three.js r187 (MIT, https://threejs.org), the classes scene3d.js uses, bundled by tools/3d/build-kit.sh */" \
  --outfile=../../vendor/three-kit.js
