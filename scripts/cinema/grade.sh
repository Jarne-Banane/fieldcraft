#!/usr/bin/env bash
# Make an edit decision list using hard cuts every four seconds.
set -eo pipefail
dest=${DEST:-../fieldcraft/public/cinema-media}
: > cuts.txt
# Starting frames. Trim each orbit to the part that best matches its neighbours.
starts=(26 7 4 38 3 23 8 16 23 37 21 16 30 12 1 5 23 26 10 24)
for n in ${!starts[@]}; do
 s=${starts[n]}
 [[ -s sources/$n.mp4 ]] || exit 2
 echo "file sources/$n.mp4" >>cuts.txt
 awk -v s=$s 'BEGIN{printf "inpoint %.7f\noutpoint %.7f\nduration 4\n",(s-.32)/24,(s-.32)/24+4}' >>cuts.txt
done
src=$(dirname "$0")
ffmpeg -y -hide_banner -loglevel warning -threads 3 -copyts -segment_time_metadata 1 -safe 0 -f concat -i cuts.txt -i score.wav \
 -filter_complex_threads 3 -filter_complex_script "$src/grade.ff" -map '[v]' -map 1:a -af 'volume=2dB,afade=t=in:st=0:d=0.05,afade=t=out:st=79.35:d=0.65' \
 -c:v libx264 -r 24 -fps_mode cfr -threads 6 -preset veryfast -crf 19 -maxrate 4M -bufsize 5M -pix_fmt yuv420p -g 48 -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
 -c:a aac -b:a 192k -ar 48000 -movflags +faststart -t 80 "$dest/terlingua.mp4"
