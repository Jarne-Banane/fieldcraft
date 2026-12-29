#!/usr/bin/env bash
# Run teepees.mjs from the repository root, then bake.mjs and this script
# from the film directory with maps/ and cinema prepared as in README.md.
set -eo pipefail
export OMP_NUM_THREADS=7 OMP_WAIT_POLICY=passive
out=../fieldcraft/public/cinema-media
for i in 20 21;do
  if [[ $i == 20 ]]; then name=teepee-hangout; else name=teepee-sleeper;fi
  ./cinema "$i" 1536 168 0 1 | ffmpeg -y -loglevel error -f rawvideo -pix_fmt rgb24 -s 1536x768 -r 24 -i - -filter_threads 2 -vf "scale=1440:720:flags=lanczos:out_color_matrix=bt709,format=yuv420p" -colorspace bt709 -color_trc bt709 -color_primaries bt709 -c:v libx264 -preset fast -crf 18 -maxrate 4070k -bufsize 4400k -threads 3 -g 24 -sc_threshold 0 -movflags +faststart "$out/$name.mp4"
  ffmpeg -y -loglevel error -ss 2.65 -i "$out/$name.mp4" -frames:v 1 -c:v libwebp -quality 91 -compression_level 4 "$out/$name.webp"
done
