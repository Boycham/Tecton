#!/bin/sh
# Thins the seed models for the site, so phones download and draw less (run after export_seeds.py).
#   sh lighten.sh <in.glb> <out.glb>        e.g. sh lighten.sh /tmp/export/cicada.glb ../../models/cicada.glb
# simplify: meshoptimizer collapses edges while the surface moves less than 0.1% of the model's size (about 0.2 mm on
#   Cicada, 0.1 mm on Onyx). At the closest label view on a desktop screen, fewer than 0.02% of the pixels change.
# reorder: puts the triangles in an order the GPU's vertex cache and gzip both handle better.
# No Draco or meshopt compression: their decoders run WebAssembly, which the site's Content-Security-Policy does not allow.
set -e
cd "$(dirname "$0")"
tmp="$(mktemp -d)"
npx gltf-transform simplify "$1" "$tmp/s.glb" --ratio 0 --error 0.001
npx gltf-transform reorder "$tmp/s.glb" "$2"
rm -rf "$tmp"
