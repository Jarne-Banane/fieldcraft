#!/usr/bin/env bash
set -eo pipefail
export OMP_NUM_THREADS=7 OMP_WAIT_POLICY=passive
src=$(dirname "$0")
output=${1:-Terlingua-Afterglow.mp4}
for i in 0 1 4 8 17 18 2; do
 ./vertical "$i" 720 96 0 1 0 1
done | ffmpeg -loglevel error -y -f rawvideo -r 24 -s 720x1280 -pixel_format rgb24 -i - -ss 52 -t 28 -i score.wav -filter_threads 2 \
 -vf "scale=720:1280:out_color_matrix=bt709,format=yuv420p,fade=in:st=0:d=0.22,drawtext=fontfile=webfonts/dm-sans.woff2:text='F I E L D C R A F T     /     T E X A S':fontsize=23:fontcolor=0xfff5dc:x=(w-tw)/2:y=h*.158:shadowcolor=black@0.55:shadowx=1:shadowy=1:alpha='clip((3.1-t)*2.2,0,1)*clip(t*3,0,1)':enable='lt(t,3.2)',drawtext=fontfile=webfonts/newsreader.woff2:text='Terlingua':fontsize=108:fontcolor=0xfffbf1:x=(w-tw)/2:y=h*.202:shadowcolor=black@0.4:shadowx=0:shadowy=3:alpha='clip((3.3-t)*2.5,0,1)*clip(t*3,0,1)':enable='lt(t,3.4)',fade=out:st=26.9:d=1.1,drawtext=fontfile=webfonts/dm-sans.woff2:text='Fieldcraft':fontsize=56:fontcolor=0xfff5e1:x=(w-tw)/2:y=h*.80:alpha='clip((t-25.7)*2,0,1)*clip((28-t)*2.5,0,1)':enable='gt(t,25.7)'" \
 -colorspace bt709 -color_trc bt709 -color_primaries bt709 -c:v libx264 -threads 4 -g 48 -crf 18 -preset veryfast -pix_fmt yuv420p -movflags +faststart \
 -af 'asetpts=PTS-STARTPTS,volume=2dB,afade=t=in:st=0:d=0.12,afade=t=out:st=27.6:d=0.4' -c:a aac -ar 48000 -b:a 192k "$output"
