#!/usr/bin/env bash
set -eo pipefail
dest=${DEST:-../fieldcraft/public/cinema-media}
mapfile -t names <order.txt
# Visual selects from the actual camera paths.
seconds=(3.31 1.20 1.83 4.56 1.45 1.51 1.41 1.25 1.82 1.91 1.4 4.83 1.40 1.26 1.74 1.63 2.53 1.20 1.59 2.29)
for n in "$@"; do
 slug=${names[n]}
 ffmpeg -y -loglevel error -ss "${seconds[n]}" -threads 2 -i "sources/$n.mp4" -filter_threads 1 -vf "unsharp=5:5:0.28:3:3:0.0" -frames:v 1 -c:v libwebp -quality 91 -compression_level 4 "$dest/$slug.webp"
done
