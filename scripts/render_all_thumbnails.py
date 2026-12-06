#!/usr/bin/env python3
"""
Render museum-grade 800x500 axonometric CAD architectural hero thumbnails (`preview.png`)
for all 15 buildings in public/projects/ and all 3 utility pods in public/pods/.

Features:
- Warm architectural drafting-paper canvas (#FAF8F4 -> #F4F0E6) that blends seamlessly
  into the Fieldcraft light drafting-paper cards (zero white-box shock).
- Smart front-facade 3/4 isometric camera selection (faces glazing/doors/porches).
- Directional sun-projected soft ground contact shadow + subtle architectural ground ticks.
- Crisp axonometric CAD crease, silhouette, and material-seam ink outlines (#201E1B).
- 1.5x supersampled rendering (1200x750 -> 800x500 Lanczos) for razor-sharp anti-aliased lines.
"""

from __future__ import annotations

import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from fieldcraft_geom.mesh import read_glb  # noqa: E402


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
    gltf_json, _bin_bytes, raw_prims = read_glb(glb_path)
    nodes = gltf_json.get("nodes", [])
    meshes = gltf_json.get("meshes", [])

    parent_map: dict[int, int] = {}
    for p_idx, n in enumerate(nodes):
        for c_idx in n.get("children", []):
            parent_map[c_idx] = p_idx

    world_mats: dict[int, np.ndarray] = {}

    def get_world(idx: int) -> np.ndarray:
        if idx in world_mats:
            return world_mats[idx]
        local = node_local_matrix(nodes[idx])
        wm = get_world(parent_map[idx]) @ local if idx in parent_map else local
        world_mats[idx] = wm
        return wm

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


def _look_at(eye: np.ndarray, target: np.ndarray) -> np.ndarray:
    up = np.array([0.0, 1.0, 0.0], dtype=np.float64)
    f = target - eye
    f = f / (np.linalg.norm(f) + 1e-9)
    r = np.cross(f, up)
    r = np.array([1.0, 0.0, 0.0]) if np.linalg.norm(r) < 1e-6 else r / np.linalg.norm(r)
    u = np.cross(r, f)
    m = np.eye(4, dtype=np.float64)
    m[0, :3] = r
    m[1, :3] = u
    m[2, :3] = -f
    m[0, 3] = -np.dot(r, eye)
    m[1, 3] = -np.dot(u, eye)
    m[2, 3] = np.dot(f, eye)
    return m


def _pick_front_facade_direction(prims: list[dict], dims: np.ndarray) -> np.ndarray:
    """Choose the 3/4 isometric quadrant that best faces glazing, doors, or porches."""
    front_pts = []
    for p in prims:
        name = str(p.get("node_name", "")).lower()
        bc = p.get("base_color", [0.5, 0.5, 0.5, 1.0])
        is_glazing = (
            p.get("alpha_mode") == "BLEND"
            or (bc[2] > bc[0] + 0.12 and bc[2] > 0.45)  # cool sky-blue window material
            or any(k in name for k in ("window", "door", "glass", "glaz", "porch", "deck", "entry", "front", "dormer"))
        )
        if is_glazing and p["positions"].shape[0] > 0:
            front_pts.append(p["positions"].mean(axis=0))

    candidates = [
        np.array([0.78, 0.40, 0.84], dtype=np.float64),
        np.array([-0.78, 0.40, 0.84], dtype=np.float64),
        np.array([0.78, 0.40, -0.84], dtype=np.float64),
        np.array([-0.78, 0.40, -0.84], dtype=np.float64),
    ]
    candidates = [c / np.linalg.norm(c) for c in candidates]

    if not front_pts:
        # Prefer viewing the broader side at a classic 3/4 angle
        if dims[0] < dims[2]:
            return np.array([0.86, 0.40, 0.74], dtype=np.float64) / np.linalg.norm([0.86, 0.40, 0.74])
        return candidates[0]

    centroid = np.mean(np.stack(front_pts, axis=0), axis=0)
    xz = np.array([centroid[0], 0.0, centroid[2]], dtype=np.float64)
    norm_xz = float(np.linalg.norm(xz))
    if norm_xz < 0.08:
        return candidates[0]
    xz /= norm_xz

    best = max(candidates, key=lambda c: float(c[0] * xz[0] + c[2] * xz[2]))
    return best


def _render_axonometric_cad(
    primitives: list[dict],
    eye: np.ndarray,
    target: np.ndarray,
    ortho_scale: float,
    radius: float,
    width: int = 1200,
    height: int = 750,
) -> Image.Image:
    """Vectorized axonometric architectural CAD shader with cast shadows and ink crease outlines."""
    # Warm drafting-paper gradient (#FAF8F4 -> #F3EFE6)
    t = np.linspace(0.0, 1.0, height, dtype=np.float32)[:, None, None]
    top_c = np.array([250, 248, 244], dtype=np.float32) / 255.0
    bot_c = np.array([243, 239, 230], dtype=np.float32) / 255.0
    fb = np.broadcast_to(top_c * (1.0 - t) + bot_c * t, (height, width, 3)).copy()

    view = _look_at(eye, target)
    rot = view[:3, :3]
    trans = view[:3, 3]

    aspect = width / float(height)
    half_h = ortho_scale
    half_w = ortho_scale * aspect

    def project(pts_world: np.ndarray) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
        cam = pts_world @ rot.T + trans
        sx = (cam[:, 0] / half_w) * (width * 0.5) + (width * 0.5)
        sy = (-cam[:, 1] / half_h) * (height * 0.5) + (height * 0.5)
        sz = -cam[:, 2]
        return sx, sy, sz

    # Sun direction aligned with camera-front-upper-left for strong modeling & readable cast shadow
    cam_fwd = target - eye
    cam_fwd[1] = 0.0
    cam_fwd /= np.linalg.norm(cam_fwd) + 1e-9
    cam_right = np.cross(cam_fwd, np.array([0.0, 1.0, 0.0]))
    cam_right /= np.linalg.norm(cam_right) + 1e-9
    sun_dir = -0.55 * cam_fwd - 0.50 * cam_right + np.array([0.0, 0.85, 0.0])
    sun_dir /= np.linalg.norm(sun_dir)

    fill_dir = -sun_dir * np.array([1.0, -0.5, 1.0])
    fill_dir /= np.linalg.norm(fill_dir)

    # 1. Subtle architectural ground drafting grid at Y = 0
    grid_img = Image.fromarray((fb * 255).astype(np.uint8), mode="RGB")
    draw = ImageDraw.Draw(grid_img, "RGBA")
    grid_span = max(radius * 1.45, 3.0)
    step = max(1.0, round(grid_span / 5.0))
    coords = np.arange(-grid_span, grid_span + 0.01, step)
    for g in coords:
        for seg_a, seg_b in (
            (np.array([[g, 0.0, -grid_span], [g, 0.0, grid_span]]), None),
            (np.array([[-grid_span, 0.0, g], [grid_span, 0.0, g]]), None),
        ):
            sx, sy, _ = project(seg_a)
            draw.line([(float(sx[0]), float(sy[0])), (float(sx[1]), float(sy[1]))], fill=(224, 218, 206, 130), width=1)
    fb = np.asarray(grid_img, dtype=np.float32) / 255.0

    # 2. Directional cast ground shadow on Y = 0 (rasterized onto mask, then soft-blurred)
    shadow_mask = np.zeros((height, width), dtype=np.float32)
    shadow_img = Image.new("L", (width, height), 0)
    sdraw = ImageDraw.Draw(shadow_img)
    for prim in primitives:
        if prim.get("alpha_mode") == "BLEND":
            continue
        pos = prim["positions"].astype(np.float64)
        idx = prim["indices"]
        if idx.shape[0] == 0:
            continue
        # Project vertices along sun ray onto Y = 0
        y_vals = np.maximum(pos[:, 1], 0.0)
        k = y_vals / max(float(sun_dir[1]), 0.25)
        proj_world = np.column_stack([
            pos[:, 0] - k * sun_dir[0],
            np.zeros_like(y_vals),
            pos[:, 2] - k * sun_dir[2],
        ])
        psx, psy, _ = project(proj_world)
        for ti in range(idx.shape[0]):
            i0, i1, i2 = idx[ti]
            sdraw.polygon(
                [
                    (float(psx[i0]), float(psy[i0])),
                    (float(psx[i1]), float(psy[i1])),
                    (float(psx[i2]), float(psy[i2])),
                ],
                fill=255,
            )
    shadow_soft = shadow_img.filter(ImageFilter.GaussianBlur(radius=9))
    shadow_mask = (np.asarray(shadow_soft, dtype=np.float32) / 255.0) * 0.20
    # Warm taupe shadow tint
    shadow_tint = np.array([150, 140, 126], dtype=np.float32) / 255.0
    fb = fb * (1.0 - shadow_mask[:, :, None]) + shadow_tint[None, None, :] * shadow_mask[:, :, None]

    # 3. Z-buffered architectural shading + normal/ID buffers for crisp CAD edge lines
    zbuf = np.full((height, width), np.inf, dtype=np.float32)
    nbuf = np.zeros((height, width, 3), dtype=np.float32)
    pbuf = np.zeros((height, width), dtype=np.int32)
    obj_mask = np.zeros((height, width), dtype=bool)

    ordered_prims = sorted(primitives, key=lambda p: 1 if p["alpha_mode"] == "BLEND" else 0)

    for p_idx, prim in enumerate(ordered_prims, start=1):
        pos = prim["positions"].astype(np.float64)
        idx = prim["indices"]
        if idx.shape[0] == 0:
            continue

        w0 = pos[idx[:, 0]]
        w1 = pos[idx[:, 1]]
        w2 = pos[idx[:, 2]]
        fn = np.cross(w1 - w0, w2 - w0)
        fn_len = np.linalg.norm(fn, axis=1, keepdims=True)
        fn = fn / np.maximum(fn_len, 1e-9)

        sx, sy, sz = project(pos)

        ndotl_sun = np.maximum(0.0, fn @ sun_dir)
        ndotl_fill = np.maximum(0.0, fn @ fill_dir)
        sky_hemi = 0.5 + 0.5 * fn[:, 1]  # brighter upward faces, grounded downward faces
        tri_y = (w0[:, 1] + w1[:, 1] + w2[:, 1]) / 3.0
        ao = np.clip(0.84 + 0.16 * np.tanh(tri_y * 0.75), 0.80, 1.0)

        bc = np.array(prim["base_color"][:3], dtype=np.float32)
        # Gently lift overly muddy dark browns/greys into clean architectural palette
        lum = float(0.299 * bc[0] + 0.587 * bc[1] + 0.114 * bc[2])
        if lum < 0.28 and prim["alpha_mode"] != "BLEND":
            bc = np.clip(bc * 1.28 + 0.06, 0.0, 1.0)
        alpha = float(prim["base_color"][3]) if prim["alpha_mode"] == "BLEND" else 1.0
        if prim["alpha_mode"] == "BLEND":
            # Crisp architectural architectural blue-slate glass
            bc = np.array([0.46, 0.64, 0.74], dtype=np.float32)
            alpha = max(alpha, 0.58)
        em = np.array(prim["emissive"], dtype=np.float32)

        # Warm key sun + cool sky hemisphere fill
        sun_rgb = np.array([1.04, 1.00, 0.94], dtype=np.float32)
        sky_rgb = np.array([0.92, 0.96, 1.02], dtype=np.float32)
        light = (
            (0.26 + 0.24 * sky_hemi[:, None]) * sky_rgb[None, :]
            + (0.58 * ndotl_sun[:, None]) * sun_rgb[None, :]
            + (0.14 * ndotl_fill[:, None]) * sky_rgb[None, :]
        ) * ao[:, None]
        tri_colors = np.clip(bc[None, :] * light + em[None, :] * 0.25, 0.0, 1.0).astype(np.float32)

        p0x, p0y, p0z = sx[idx[:, 0]], sy[idx[:, 0]], sz[idx[:, 0]]
        p1x, p1y, p1z = sx[idx[:, 1]], sy[idx[:, 1]], sz[idx[:, 1]]
        p2x, p2y, p2z = sx[idx[:, 2]], sy[idx[:, 2]], sz[idx[:, 2]]

        area_2d = (p1x - p0x) * (p2y - p0y) - (p1y - p0y) * (p2x - p0x)
        is_blend = prim["alpha_mode"] == "BLEND"

        for ti in range(idx.shape[0]):
            a2 = area_2d[ti]
            if not is_blend and a2 >= -1e-4:
                continue
            if abs(a2) < 1e-4:
                continue

            x0, y0, z0 = p0x[ti], p0y[ti], p0z[ti]
            x1, y1, z1 = p1x[ti], p1y[ti], p1z[ti]
            x2, y2, z2 = p2x[ti], p2y[ti], p2z[ti]

            min_x = max(0, int(np.floor(min(x0, x1, x2))))
            max_x = min(width - 1, int(np.ceil(max(x0, x1, x2))))
            min_y = max(0, int(np.floor(min(y0, y1, y2))))
            max_y = min(height - 1, int(np.ceil(max(y0, y1, y2))))
            if min_x > max_x or min_y > max_y:
                continue

            xs = np.arange(min_x, max_x + 1, dtype=np.float32) + 0.5
            ys = np.arange(min_y, max_y + 1, dtype=np.float32) + 0.5
            gx, gy = np.meshgrid(xs, ys)

            inv_a = 1.0 / a2
            w_0 = ((x1 - gx) * (y2 - gy) - (y1 - gy) * (x2 - gx)) * inv_a
            w_1 = ((x2 - gx) * (y0 - gy) - (y2 - gy) * (x0 - gx)) * inv_a
            w_2 = 1.0 - w_0 - w_1

            inside = (w_0 >= -1e-4) & (w_1 >= -1e-4) & (w_2 >= -1e-4)
            if not np.any(inside):
                continue

            depth = w_0 * z0 + w_1 * z1 + w_2 * z2
            sub_z = zbuf[min_y : max_y + 1, min_x : max_x + 1]
            vis = inside & (depth < sub_z)
            if not np.any(vis):
                continue

            sub_fb = fb[min_y : max_y + 1, min_x : max_x + 1]
            col = tri_colors[ti]
            if is_blend:
                sub_fb[vis] = sub_fb[vis] * (1.0 - alpha) + col * alpha
            else:
                sub_z[vis] = depth[vis]
                sub_fb[vis] = col
                nbuf[min_y : max_y + 1, min_x : max_x + 1][vis] = fn[ti].astype(np.float32)
                pbuf[min_y : max_y + 1, min_x : max_x + 1][vis] = p_idx
                obj_mask[min_y : max_y + 1, min_x : max_x + 1][vis] = True

    # 4. Crisp Axonometric CAD Crease, Silhouette & Material-Seam Ink Outlines
    z_clean = np.where(np.isfinite(zbuf), zbuf, 1e4)
    dz_x = np.abs(z_clean[:, 1:] - z_clean[:, :-1])
    dz_y = np.abs(z_clean[1:, :] - z_clean[:-1, :])
    z_thresh = max(radius * 0.055, 0.14)

    edge_sil = np.zeros((height, width), dtype=np.float32)
    # Object boundary silhouette
    sil_x = (obj_mask[:, 1:] != obj_mask[:, :-1]) | ((dz_x > z_thresh) & obj_mask[:, 1:] & obj_mask[:, :-1])
    sil_y = (obj_mask[1:, :] != obj_mask[:-1, :]) | ((dz_y > z_thresh) & obj_mask[1:, :] & obj_mask[:-1, :])
    edge_sil[:, :-1] = np.maximum(edge_sil[:, :-1], sil_x.astype(np.float32))
    edge_sil[:-1, :] = np.maximum(edge_sil[:-1, :], sil_y.astype(np.float32))

    # Surface normal crease edges (90-deg walls, roof eaves, piers, timber faces)
    ndot_x = np.sum(nbuf[:, 1:] * nbuf[:, :-1], axis=2)
    ndot_y = np.sum(nbuf[1:, :] * nbuf[:-1, :], axis=2)
    both_x = obj_mask[:, 1:] & obj_mask[:, :-1]
    both_y = obj_mask[1:, :] & obj_mask[:-1, :]
    crease_x = both_x & (ndot_x < 0.72)
    crease_y = both_y & (ndot_y < 0.72)
    edge_crease = np.zeros((height, width), dtype=np.float32)
    edge_crease[:, :-1] = np.maximum(edge_crease[:, :-1], crease_x.astype(np.float32))
    edge_crease[:-1, :] = np.maximum(edge_crease[:-1, :], crease_y.astype(np.float32))

    # Material/primitive seam lines
    seam_x = both_x & (pbuf[:, 1:] != pbuf[:, :-1])
    seam_y = both_y & (pbuf[1:, :] != pbuf[:-1, :])
    edge_seam = np.zeros((height, width), dtype=np.float32)
    edge_seam[:, :-1] = np.maximum(edge_seam[:, :-1], seam_x.astype(np.float32))
    edge_seam[:-1, :] = np.maximum(edge_seam[:-1, :], seam_y.astype(np.float32))

    ink_strength = np.clip(
        np.maximum.reduce([edge_sil * 0.78, edge_crease * 0.56, edge_seam * 0.36]),
        0.0,
        0.82,
    )
    ink_color = np.array([28, 25, 22], dtype=np.float32) / 255.0  # #1C1916 warm architectural ink
    fb = fb * (1.0 - ink_strength[:, :, None]) + ink_color[None, None, :] * ink_strength[:, :, None]

    hi_res = Image.fromarray((np.clip(fb, 0.0, 1.0) * 255.0).astype(np.uint8), mode="RGB")
    return hi_res.resize((800, 500), resample=Image.Resampling.LANCZOS)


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
    # Slight vertical offset so the cast shadow beneath Y=0 has breathing room
    target = np.array([center[0], center[1] * 0.92, center[2]], dtype=np.float64)
    radius = float(np.linalg.norm(dims) * 0.5)

    cam_dir = _pick_front_facade_direction(prims, dims)
    eye = target + cam_dir * (radius * 3.0)
    ortho_scale = max(float(dims[1]) * 0.88, radius * 0.72)

    img = _render_axonometric_cad(
        prims,
        eye=eye,
        target=target,
        ortho_scale=ortho_scale,
        radius=radius,
        width=1200,
        height=750,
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
        print(f"  Rendered {label:42s} -> {w}x{h} ({kb:5.1f} KB, contrast std={std:.1f})")

    print(f"Rendered {len(targets)} axonometric CAD hero thumbnails.")


if __name__ == "__main__":
    main()
