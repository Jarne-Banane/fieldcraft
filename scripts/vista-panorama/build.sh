#!/usr/bin/env bash
# Re-render all four views from the original Blender export.
# Requires g++, OpenMP, Embree 4, libwebp, Python with numpy, and ImageMagick.
set -euo pipefail
if [[ $# != 1 ]]; then
  echo "Usage: bash build.sh path/to/Cielo-Vista-Finished.glb" >&2
  exit 2
fi
src=$(cd "$(dirname "$0")" && pwd)
model=$(realpath "$1")
dest=${OUTPUT:-"$src/../../public/land"}
mkdir -p "$dest"
dest=$(realpath "$dest")
scratch=$(mktemp -d)
trap 'rm -rf -- "$scratch"' EXIT
cd "$scratch"
ln -s "$src/../cinema/maps" maps
python "$src/pack.py" "$model"
if [[ -z ${OIDN_LIB:-} ]]; then
  python -m pip install --no-deps --target lib oidn==0.2.1
  OIDN_LIB=$PWD/lib/oidn/lib.linux.x64
  ln -sf libOpenImageDenoise.so.1.4.3 "$OIDN_LIB/libOpenImageDenoise.so.1"
fi
g++ -std=c++17 -O2 "$src/../stills/denoise.cpp" "$OIDN_LIB/libOpenImageDenoise.so.1.4.3" -Wl,-rpath,"$OIDN_LIB" -o denoise
g++ -std=c++17 -fopenmp -O3 -march=native -ffast-math -I"$src/../cinema" "$src/room.cpp" -l:libembree4.so.4 -l:libwebp.so.7 -o roomview

export OMP_NUM_THREADS=${OMP_NUM_THREADS:-4} OMP_WAIT_POLICY=passive
names=(living bedroom bath deck)
ids=(main bed bath deck)
render(){
  ./roomview "$1" "$2" "$3" "$4" | ./denoise "$2" "$3" |
    convert -size "${2}x${3}" -depth 8 rgb:- -quality 93 "vista-$5.webp"
  mv "vista-$5.webp" "$dest/"
  echo "Rendered vista-$5.webp"
}
for i in 0 1 2 3; do
  render "$i" 1344 896 5 "${names[i]}"
  render "$i" 2560 1280 4 "${ids[i]}-360"
done
