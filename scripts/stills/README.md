# Model stills

The drawings and perspective views share the same browser mesh stream. The camera angles, light, procedural plants, sky and mountain profiles are illustrative. Furniture and the architectural geometry come from the models without any hand-placed replacements. Materials follow the model palette, with procedural grain and bevel shading.

## Render the seven plates

Run from the script directory, located at `scripts/stills/` in the repository. This workflow uses the CPU (central processing unit) and works without a graphics card.

```sh
bash build.sh ocotillo lantern porch outpost loft stair spiral
```

The script requires Linux on x86-64, Blender 4.3 with Cycles, Node.js, Python, pip, ImageMagick 6 or a compatible executable, and g++. It places the Intel Open Image Denoise 1.4 runtime in a local dependency folder using the pinned oidn wheel. For an individual frame, pass only the camera name. For a quick review, set WIDTH=600 and SAMPLES=6 in the command environment. The final plates use a 3:2 aspect ratio.

| Camera name | Project | View |
| --- | --- | --- |
| outpost | The Outpost | Sleeping bay and kitchen |
| porch | The Outpost | Cedar porch facing the slatted screen |
| ocotillo | Ocotillo Pavilion | Timber lattice and roof deck |
| stair | Ocotillo Pavilion | Spiral stair beneath the open hatch |
| lantern | Lantern Tipi | Glazed lantern at dusk |
| loft | Lantern Tipi | Looking across the upper bedroom |
| spiral | Spiral Dome | Looking up at the central opening |

The resulting WebP files appear in `final/`. The `raw/` folder contains the unfiltered Cycles renders.

## Interior panorama

Run `WIDTH=2880 SAMPLES=11 bash build.sh inside` for the 2:1 equirectangular view from the Outpost. The viewer applies perspective projection directly on a canvas.
