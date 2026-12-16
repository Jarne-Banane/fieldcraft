import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import { layouts, type Layout, type Placement } from "@/lib/layouts";

function interior(layout: Layout) {
  const pieces: THREE.BufferGeometry[] = [];
  const oak = "#af7142",
    clay = "#b65132",
    linen = "#f4e7cc",
    pine = "#444f40",
    iron = "#332c24";
  function at([x, y, z, turn = 0]: Placement) {
    return (
      w: number,
      h: number,
      d: number,
      dx: number,
      dy: number,
      dz: number,
      color: string,
      radius = 0,
    ) => {
      const part = radius
        ? new RoundedBoxGeometry(w, h, d, 2, radius)
        : new THREE.BoxGeometry(w, h, d).toNonIndexed();
      part
        .translate(dx, dy, dz)
        .rotateY((turn * Math.PI) / 2)
        .translate(x, y, z);
      const count = part.attributes.position.count;
      const colors = new THREE.BufferAttribute(new Float32Array(count * 3), 3);
      const c = new THREE.Color(color);
      for (let i = 0; i < count; i++) colors.setXYZ(i, c.r, c.g, c.b);
      part.setAttribute("color", colors);
      pieces.push(part);
    };
  }
  if (layout.bed) {
    const box = at(layout.bed);
    const w = layout.single ? 0.9 : 1.48;
    box(w - 0.14, 0.26, 1.85, 0, 0.13, 0, iron);
    box(w, 0.12, 2, 0, 0.31, 0, oak);
    box(w, 0.8, 0.065, 0, 0.4, 1, oak);
    box(w, 0.23, 1.98, 0, 0.485, 0, linen, 0.07);
    for (const x of layout.single ? [0] : [-0.36, 0.36])
      box(0.62, 0.13, 0.42, x, 0.66, 0.7, "#fff7e8", 0.065);
    box(w + 0.035, 0.095, 1.18, 0, 0.62, -0.38, clay, 0.04);
    for (const z of [-0.7, -0.64, 0.08])
      box(w, 0.006, 0.022, 0, 0.67, z, linen);
  }
  if (layout.kitchen) {
    const box = at(layout.kitchen);
    box(1.88, 0.84, 0.56, 0, 0.42, 0, iron);
    box(1.95, 0.07, 0.63, 0, 0.875, 0, oak);
    for (const x of [-0.7, -0.23, 0.23, 0.7]) {
      box(0.45, 0.74, 0.04, x, 0.46, -0.29, pine);
      box(0.22, 0.025, 0.04, x, 0.74, -0.33, "#b39756");
    }
    box(0.56, 0.02, 0.39, -0.5, 0.92, 0, iron);
    box(0.48, 0.02, 0.32, -0.5, 0.93, 0, "#79817f");
    box(0.033, 0.29, 0.033, -0.5, 1.05, 0.22, iron);
    box(0.033, 0.033, 0.24, -0.5, 1.19, 0.12, iron);
    box(0.52, 0.03, 0.43, 0.54, 0.92, 0, iron);
  }
  if (layout.dining) {
    const box = at(layout.dining);
    box(1.12, 0.06, 0.78, 0, 0.74, 0, oak, 0.02);
    for (const x of [-0.47, 0.47])
      for (const z of [-0.3, 0.3]) box(0.05, 0.71, 0.05, x, 0.355, z, iron);
    for (const z of [-0.64, 0.64]) {
      box(0.47, 0.07, 0.43, 0, 0.43, z, oak, 0.025);
      box(0.43, 0.34, 0.045, 0, 0.66, z * 1.29, pine, 0.02);
      for (const x of [-0.17, 0.17])
        for (const d of [-0.16, 0.16])
          box(0.04, 0.4, 0.04, x, 0.2, z + d, iron);
    }
    box(0.21, 0.18, 0.21, 0, 0.86, 0, clay, 0.04);
    box(0.15, 0.16, 0.15, 0, 1, 0, pine, 0.07);
  }
  if (layout.lounge) {
    const box = at(layout.lounge);
    box(1.96, 0.025, 1.09, 0, 0.014, -0.78, "#b38256");
    box(1.84, 0.28, 0.78, 0, 0.22, 0, oak, 0.035);
    box(1.84, 0.54, 0.16, 0, 0.55, 0.31, linen, 0.056);
    for (const x of [-0.44, 0.44])
      box(0.86, 0.18, 0.62, x, 0.43, -0.07, linen, 0.05);
    box(0.4, 0.36, 0.17, 0.6, 0.67, 0.12, clay, 0.07);
    box(0.35, 0.34, 0.14, -0.62, 0.66, 0.14, pine, 0.07);
  }
  const merged = mergeGeometries(pieces);
  pieces.forEach((p) => p.dispose());
  return merged;
}

export function ConceptInteriors({ slug }: { slug: string }) {
  const geometry = useMemo(() => interior(layouts[slug]), [slug]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry} castShadow receiveShadow>
      <meshStandardMaterial vertexColors roughness={0.78} />
    </mesh>
  );
}
