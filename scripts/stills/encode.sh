#!/bin/bash
set -eo pipefail
mkdir -p ${OUTPUT:-plates}
for path in "$@"; do
  read w h <<< "$(identify -format '%w %h' "$path")"
  convert "$path" -depth 8 rgb:- | ./denoise $w $h | convert -size "${w}x${h}" -depth 8 rgb:- -unsharp 0x0.8+0.5+0.015 -quality 90 "${OUTPUT:-plates}/$(basename "${path%.*}").webp"
done
