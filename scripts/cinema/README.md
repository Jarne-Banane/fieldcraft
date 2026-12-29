# Terlingua

Run `npm ci` and `npm run build` at the repository root to export the site. The build and development scripts assemble the 80-second master from the numbered files in reel-parts, verify its checksum, and preserve any different local edit. The 20 individual clips and their posters are ready to serve.

## Render new camera takes

The film uses the interactive models in feet with the vertical axis pointing up along Z. The staging pass adds fittings, furniture and lights. The renderer casts rays against the architecture, terrain, stones and plants. The distant landscapes and soil texture are generated illustrations of the Terlingua area. These frames do not represent photographs or surveyed sites.

Use a Linux machine with GNU C++, Embree 4 headers and libraries, OpenMP, libwebp, Node.js and FFmpeg with libx264, WebP and drawtext. This example assumes the checkout directory is named fieldcraft. Start at its root after running the site build.

```bash
mkdir -p ../film/exports
node scripts/cinema/models.mjs ../film/models
cd ../film
S=../fieldcraft/scripts/cinema
export DEST="$PWD/exports"
node "$S/bake.mjs"
ln -s "$S/maps" maps
ln -s ../fieldcraft/public/atelier/fonts webfonts
g++ -std=c++17 -O3 -ffast-math -fopenmp -march=native "$S/cinema.cpp" -lembree4 -lwebp -o cinema
ln -s cinema vertical
bash "$S/shoot.sh" {0..19}
bash "$S/stills.sh" {0..19}
```

For a short test use just one index, such as 8 for Cielo Vista. For a complete cut, supply an 80-second stereo score at 48 kHz as score.wav in the working directory. The existing master includes the original score. To reuse its mix, undo its two decibel gain before the editing scripts apply it again.

```bash
ffmpeg -i ../fieldcraft/public/cinema-media/terlingua.mp4 -vn -af volume=-2dB -ar 48000 score.wav
bash "$S/grade.sh"
bash "$S/short.sh"
```

The wide edit uses 96 frames from each 144-frame orbit at 24 frames per second. The vertical edit renders seven separate takes. Shot numbers follow order.txt. For a new release, copy approved posters and individual clips into public/cinema-media, replace the existing part set using `split -b 4000000 -d` with prefix part-, update the digest in restore.mjs, and move the old assembled copy aside before running the build.

## The two teepees and Cielo Vista

The separate short films live alongside the original 20-shot master. Its
time codes and score are unchanged. The standalone, silent Cielo Vista tour
has seven four-second chapters. The build assembles its three parts in
cabin-parts and verifies the checksum. The cabin page distinguishes the
shed-roof finish study from the older gable material list.

To regenerate the two seven-second films, use the same cinema binary and
maps described above, recompiled with the additional camera moves. From
the repository root run these commands.

```bash
node scripts/teepee-plates.mjs
node scripts/cinema/teepees.mjs
cd ../film
node ../fieldcraft/scripts/cinema/bake.mjs
bash ../fieldcraft/scripts/cinema/shoot-teepees.sh
```

The models describe concept dimensions and furniture placement only.
The reference products may differ from the illustrated fabrics and details.
