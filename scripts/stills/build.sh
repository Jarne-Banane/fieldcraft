#!/usr/bin/env bash
# Run from the script directory. Requires Blender 4.3, ImageMagick, Node, g++ and Intel OIDN 1.4.3.
# The Python wheel supplies the shared object on Linux x86_64.
set -euo pipefail
node prepare.mjs
if [[ ! -f ./lib/oidn/lib.linux.x64/libOpenImageDenoise.so.1.4.3 ]]; then
  python -m pip install --no-deps --target ./lib oidn==0.2.1
fi
L=$PWD/lib/oidn/lib.linux.x64
ln -sf libOpenImageDenoise.so.1.4.3 "$L/libOpenImageDenoise.so.1"
g++ -O2 denoise.cpp "$L/libOpenImageDenoise.so.1.4.3" -Wl,-rpath,"$L" -o denoise
for shot in "${@}"; do
  echo "Processing $shot"
  OUT=raw WIDTH=${WIDTH:-1260} SAMPLES=${SAMPLES:-15} blender -t 5 -b --python-exit-code 1 -P render.py -- "$shot" >"render-$shot.log" 2>&1
  OUTPUT=final bash encode.sh "raw/$shot.png"
  echo "Saved final/$shot.webp"
done
