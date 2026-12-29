#!/usr/bin/env bash
# Run from a prepared film working directory. Each take has 144 frames.
set -eo pipefail
export OMP_NUM_THREADS=${OMP_NUM_THREADS:-8} OMP_WAIT_POLICY=passive
dest=${DEST:-../fieldcraft/public/cinema-media}
mkdir -p "$dest" sources
mapfile -t names <order.txt
for n in "$@"; do
  slug=${names[n]}
  echo "Starting $n $slug" >&2
  if [[ "$n" -lt 5 ]];then
    ./cinema "$n" 1664 144 0 1 | ffmpeg -y -loglevel error -f rawvideo -pix_fmt rgb24 -s 1664x832 -r 24 -i - -filter_threads 2 -vf 'scale=1440:720:flags=lanczos:out_color_matrix=bt709,format=yuv420p' -colorspace bt709 -color_trc bt709 -color_primaries bt709 -c:v libx264 -preset veryfast -crf 15 -threads 3 -g 48 "sources/$n.mp4"
    ffmpeg -y -loglevel error -threads 2 -i "sources/$n.mp4" -an -c:v libx264 -preset fast -crf 20 -maxrate 4400k -bufsize 5500k -pix_fmt yuv420p -threads 5 -g 48 -movflags +faststart "$dest/$slug.mp4"
  else
    ./cinema "$n" 1536 144 0 1 | ffmpeg -y -loglevel error -f rawvideo -pix_fmt rgb24 -s 1536x768 -r 24 -i - -filter_threads 2 -vf 'scale=1440:720:flags=lanczos:out_color_matrix=bt709,format=yuv420p' -colorspace bt709 -color_trc bt709 -color_primaries bt709 -c:v libx264 -preset veryfast -crf 18 -maxrate 4540k -bufsize 5600k -threads 4 -g 24 -sc_threshold 0 -movflags +faststart "sources/$n.mp4"
    cp "sources/$n.mp4" "$dest/$slug.mp4"
  fi
  echo "Done $n $(du -k "$dest/$slug.mp4")" >&2
done
