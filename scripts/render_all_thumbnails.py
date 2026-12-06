#!/usr/bin/env python3
"""
Render crisp 800x500 isometric architectural hero thumbnails (`preview.png`)
for all 15 buildings in public/projects/ and all 3 utility pods in public/pods/.

Properly resolves recursive glTF 2.0 node hierarchy transforms (matrix / T*R*S),
grounds min_y=0 centered on XZ, and rasterizes via qa_gate._render_view (pure NumPy).
"""

from __future__ import annotations

import sys
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from fieldcraft_geom.mesh import read_glb  # noqa: E402
from qa_gate import _render_view  # noqa: E402


def quat_to_mat4(q: list[float]) -> np.ndarray:
    x, y, z, w = [float(v) for v in q]
    xx, yy, zz = x * x, y * y, z * z
    xy, xz, yz = x * y, x * z, y * z
    wx, wy, wz = w * x, w * y, w * z
    return np.array(
        [
            [1 - 2 * (yy + zz), 2 * (xy - wz), 2 * (xz + wy), 0.0],
            [2 * (xy + wz), 1 - 2 * (xx + zz), 2 * (yz - wx), 0.0],
            [2 * (xz - wy), 2 * (yz + wx), 1 - 2 * (xx + yy), 0.0],
            [0.0, 0.0, 0.0, 1.0],
        ],
        dtype=np.float64,
    )


def node_local_matrix(node: dict) -> np.ndarray:
    if "matrix" in node:
        return np.array(node["matrix"], dtype=np.float64).reshape((4, 4)).T
    m = np.eye(4, dtype=np.float64)
    if "translation" in node:
        t = np.eye(4, dtype=np.float64)
        t[:3, 3] = [float(v) for v in node["translation"]]
        m = m @ t
    if "rotation" in node:
        m = m @ quat_to_mat4(node["rotation"])
    if "scale" in node:
        s = np.eye(4, dtype=np.float64)
        sx, sy, sz = [float(v) for v in node["scale"]]
        s[0, 0], s[1, 1], s[2, 2] = sx, sy, sz
        m = m @ s
    return m


def load_transformed_primitives(glb_path: Path) -> list[dict]:
    gltf_json, bin_bytes, raw_prims = read_glb(glb_path)
    nodes = gltf_json.get("nodes", [])
    meshes = gltf_json.get("meshes", [])

    # Build child -> parent map to compute full world transforms
    parent_map: dict[int, int] = {}
    for p_idx, n in enumerate(nodes):
        for c_idx in n.get("children", []):
            parent_map[c_idx] = p_idx

    world_mats: dict[int, np.ndarray] = {}

    def get_world(idx: int) -> np.ndarray:
        if idx in world_mats:
            return world_mats[idx]
        local = node_local_matrix(nodes[idx])
        if idx in parent_map:
            wm = get_world(parent_map[idx]) @ local
        else:
            wm = local
        world_mats[idx] = wm
        return wm

    # Map (node_name, primitive_index_within_mesh) to transformed primitives
    # read_glb iterates nodes with "mesh" in order and appends primitives sequentially
    transformed: list[dict] = []
    prim_cursor = 0
    for n_idx, node in enumerate(nodes):
        if "mesh" not in node:
            continue
        wm = get_world(n_idx)
        rot = wm[:3, :3]
        trans = wm[:3, 3]
        det = float(np.linalg.det(rot))
        mesh_def = meshes[node["mesh"]]
        for _ in mesh_def.get("primitives", []):
            p = dict(raw_prims[prim_cursor])
            prim_cursor += 1
            pos = p["positions"].astype(np.float64)
            pos_w = (pos @ rot.T + trans).astype(np.float32)
            idx = p["indices"].copy()
            if det < 0:
                idx = idx[:, [0, 2, 1]]
            p["positions"] = pos_w
            p["indices"] = idx
            transformed.append(p)

    # Center XZ at 0 and seat min_y = 0
    all_min = np.array([np.inf, np.inf, np.inf], dtype=np.float64)
    all_max = np.array([-np.inf, -np.inf, -np.inf], dtype=np.float64)
    for p in transformed:
        if p["positions"].shape[0] > 0:
            all_min = np.minimum(all_min, p["positions"].min(axis=0))
            all_max = np.maximum(all_max, p["positions"].max(axis=0))

    if np.all(np.isfinite(all_min)):
        cx = float((all_min[0] + all_max[0]) * 0.5)
        cz = float((all_min[2] + all_max[2]) * 0.5)
        my = float(all_min[1])
        shift = np.array([-cx, -my, -cz], dtype=np.float32)
        for p in transformed:
            p["positions"] = p["positions"] + shift

    return transformed


def render_glb_thumbnail(glb_path: Path, out_png: Path) -> tuple[int, int, float]:
    prims = load_transformed_primitives(glb_path)
    all_min = np.array([np.inf, np.inf, np.inf], dtype=np.float64)
    all_max = np.array([-np.inf, -np.inf, -np.inf], dtype=np.float64)
    for p in prims:
        if p["positions"].shape[0] > 0:
            all_min = np.minimum(all_min, p["positions"].min(axis=0))
            all_max = np.maximum(all_max, p["positions"].max(axis=0))

    dims = np.maximum(all_max - all_min, 0.5)
    center = (all_min + all_max) * 0.5
    radius = float(np.linalg.norm(dims) * 0.5)

    # Classic clean architectural 3/4 isometric camera angle
    cam_dir = np.array([0.78, 0.44, 0.85], dtype=np.float64)
    cam_dir /= np.linalg.norm(cam_dir)
    eye = center + cam_dir * (radius * 2.8)
    ortho_scale = max(float(dims[1]) * 0.72, radius * 0.62)

    img = _render_view(
        prims,
        eye=eye,
        target=center,
        width=800,
        height=500,
        ortho_scale=ortho_scale,
        bg_top=(230, 237, 243),
        bg_bot=(246, 242, 234),
    )
    img.save(out_png, format="PNG", optimize=True)
    arr = np.asarray(img, dtype=np.float32)
    return img.width, img.height, float(arr.std())


def main():
    targets = []
    for d in sorted((ROOT / "public" / "projects").iterdir()):
        if d.is_dir() and (d / "model.glb").exists():
            targets.append((d / "model.glb", d / "preview.png", f"project/{d.name}"))
    for d in sorted((ROOT / "public" / "pods").iterdir()):
        if d.is_dir() and (d / "model.glb").exists():
            targets.append((d / "model.glb", d / "preview.png", f"pod/{d.name}"))

    for glb_p, out_p, label in targets:
        w, h, std = render_glb_thumbnail(glb_p, out_p)
        assert std > 5.0, f"{label} thumbnail appears blank (std={std:.2f})"
        kb = out_p.stat().st_size / 1024.0
        print(f"  Rendered {label:40s} -> {w}x{h} ({kb:5.1f} KB, contrast std={std:.1f})")

    print(f"Rendered {len(targets)} crisp 3D hero thumbnails.")


if __name__ == "__main__":
    main()
