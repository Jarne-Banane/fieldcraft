#!/usr/bin/env python3
"""
qa_gate.py — Automated Geometric & Visual QA Gate for Fieldcraft / Open Building Atlas

Loads ANY binary .glb architectural model and executes 5 deterministic geometric gates:
  1. Watertight / Manifold Topology Check (welded-vertex edge valence == 2, zero open seams)
  2. Non-Overlapping / Anti-Slop Integrity Check (zero degenerate triangles, zero coincident
     z-fighting duplicate faces)
  3. Triangle Budget Check (rejects amateur low-poly boxes < min_tris and unoptimized blobs > max_tris)
  4. Real-World Meter Scale Check (validates realistic architectural dimensions in meters)
  5. Floor-at-Y=0 Alignment Check (verifies min_y == 0.000m within tolerance)

Then renders a headless 6-angle architectural contact sheet PNG (no GPU / EGL / Xvfb needed!):
  - 4 Isometric Corners (NE, NW, SE, SW)
  - Front Architectural Elevation (orthographic)
  - Horizontal section (pixel-clipped at 60 percent of model height)

Outputs `qa_report.json` + `<stem>_contact_sheet.png` and exits 0 (PASS) or 1 (FAIL) for CI.
"""

from __future__ import annotations

import argparse
import json
import sys
from collections import Counter
from pathlib import Path
from typing import Dict, List, Tuple

import numpy as np
from PIL import Image, ImageDraw, ImageFont

# Allow running standalone from repo root
sys.path.insert(0, str(Path(__file__).resolve().parent))
from fieldcraft_geom.mesh import read_glb  # noqa: E402


# ---------------------------------------------------------------------------
# 1. Geometric Verification Engine
# ---------------------------------------------------------------------------
def run_geometric_checks(
    primitives: List[dict],
    min_tris: int = 200,
    max_tris: int = 150_000,
    min_dim_m: float = 1.5,
    max_dim_m: float = 80.0,
    y0_tol_m: float = 0.005,
) -> dict:
    total_tris = 0
    total_verts = 0
    open_edges_total = 0
    non_manifold_edges_total = 0
    degenerate_tris_total = 0
    coincident_faces_total = 0

    all_min = np.array([np.inf, np.inf, np.inf], dtype=np.float64)
    all_max = np.array([-np.inf, -np.inf, -np.inf], dtype=np.float64)
    node_stats: Dict[str, dict] = {}

    for prim in primitives:
        pos = prim["positions"].astype(np.float64)
        idx = prim["indices"].astype(np.int64)
        n_tris = int(idx.shape[0])
        total_tris += n_tris
        total_verts += int(pos.shape[0])

        if pos.shape[0] > 0:
            all_min = np.minimum(all_min, pos.min(axis=0))
            all_max = np.maximum(all_max, pos.max(axis=0))

        # Degenerate triangle check (area < 1e-9 m^2)
        v0 = pos[idx[:, 0]]
        v1 = pos[idx[:, 1]]
        v2 = pos[idx[:, 2]]
        areas = 0.5 * np.linalg.norm(np.cross(v1 - v0, v2 - v0), axis=1)
        degen = int(np.sum(areas < 1e-9))
        degenerate_tris_total += degen

        # Weld vertices at 0.1 mm quantization to verify true topological watertightness
        quant = np.round(pos * 10_000.0).astype(np.int64)
        # Map unique quantized coordinates to welded vertex IDs
        _, inv = np.unique(quant, axis=0, return_inverse=True)
        w_tris = inv[idx]

        # Undirected edge count (watertight 2-manifold solid => every edge appears exactly 2 times)
        edges = np.concatenate(
            [w_tris[:, [0, 1]], w_tris[:, [1, 2]], w_tris[:, [2, 0]]],
            axis=0,
        )
        # Drop collapsed edges from degenerate tris
        valid_e = edges[:, 0] != edges[:, 1]
        edges = np.sort(edges[valid_e], axis=1)
        # Pack edge pairs into 64-bit keys for fast vectorized counting
        n_w = int(inv.max()) + 1 if inv.size > 0 else 1
        keys = edges[:, 0] * n_w + edges[:, 1]
        _, counts = np.unique(keys, return_counts=True)
        open_e = int(np.sum(counts == 1))
        non_m_e = int(np.sum(counts > 2))
        open_edges_total += open_e
        non_manifold_edges_total += non_m_e

        # Coincident / z-fighting duplicate face check (same sorted welded triangle triple)
        sorted_tris = np.sort(w_tris, axis=1)
        tri_keys = [tuple(row) for row in sorted_tris.tolist()]
        face_counts = Counter(tri_keys)
        dup_faces = sum(c - 1 for c in face_counts.values() if c > 1)
        coincident_faces_total += dup_faces

        nn = prim["node_name"]
        ns = node_stats.setdefault(nn, {"triangles": 0, "open_edges": 0, "materials": []})
        ns["triangles"] += n_tris
        ns["open_edges"] += open_e
        if prim["material_name"] not in ns["materials"]:
            ns["materials"].append(prim["material_name"])

    dims = (all_max - all_min) if np.all(np.isfinite(all_min)) else np.zeros(3)
    min_y = float(all_min[1]) if np.isfinite(all_min[1]) else 0.0

    # Evaluate the 5 QA gates
    watertight_pass = (open_edges_total == 0) and (non_manifold_edges_total == 0)
    non_overlap_pass = (degenerate_tris_total == 0) and (coincident_faces_total == 0)
    tri_budget_pass = min_tris <= total_tris <= max_tris
    scale_pass = bool(np.all(dims >= min_dim_m) and np.all(dims <= max_dim_m))
    floor_y0_pass = abs(min_y) <= y0_tol_m

    checks = {
        "watertight_manifold": {
            "pass": watertight_pass,
            "open_edges": open_edges_total,
            "non_manifold_edges": non_manifold_edges_total,
            "detail": "0 open/non-manifold edges" if watertight_pass else f"{open_edges_total} open, {non_manifold_edges_total} non-manifold",
        },
        "non_overlapping_geometry": {
            "pass": non_overlap_pass,
            "degenerate_triangles": degenerate_tris_total,
            "coincident_zfight_faces": coincident_faces_total,
            "detail": "0 degenerate or z-fighting faces" if non_overlap_pass else f"{degenerate_tris_total} degenerate, {coincident_faces_total} coincident",
        },
        "triangle_budget": {
            "pass": tri_budget_pass,
            "triangles": total_tris,
            "vertices": total_verts,
            "min_allowed": min_tris,
            "max_allowed": max_tris,
            "detail": f"{total_tris:,} tris (budget {min_tris:,}..{max_tris:,})",
        },
        "real_world_meter_scale": {
            "pass": scale_pass,
            "width_x_m": round(float(dims[0]), 3),
            "height_y_m": round(float(dims[1]), 3),
            "depth_z_m": round(float(dims[2]), 3),
            "detail": f"{dims[0]:.2f}m × {dims[1]:.2f}m × {dims[2]:.2f}m",
        },
        "floor_y0_alignment": {
            "pass": floor_y0_pass,
            "min_y_m": round(min_y, 5),
            "tolerance_m": y0_tol_m,
            "detail": f"min_y = {min_y:+.4f}m (tol ±{y0_tol_m}m)",
        },
    }

    overall_pass = all(c["pass"] for c in checks.values())
    return {
        "overall_pass": overall_pass,
        "checks": checks,
        "bounds_min": [round(float(v), 4) for v in all_min],
        "bounds_max": [round(float(v), 4) for v in all_max],
        "nodes": node_stats,
    }


# ---------------------------------------------------------------------------
# 2. Pure-NumPy Headless Z-Buffered Architectural Renderer (Zero GPU/EGL!)
# ---------------------------------------------------------------------------
def _look_at(eye: np.ndarray, target: np.ndarray, up: np.ndarray = np.array([0.0, 1.0, 0.0])) -> np.ndarray:
    f = target - eye
    f = f / (np.linalg.norm(f) + 1e-9)
    r = np.cross(f, up)
    if np.linalg.norm(r) < 1e-6:
        r = np.array([1.0, 0.0, 0.0])
    else:
        r = r / np.linalg.norm(r)
    u = np.cross(r, f)
    m = np.eye(4, dtype=np.float64)
    m[0, :3] = r
    m[1, :3] = u
    m[2, :3] = -f
    m[0, 3] = -np.dot(r, eye)
    m[1, 3] = -np.dot(u, eye)
    m[2, 3] = np.dot(f, eye)
    return m


def _render_view(
    primitives: List[dict],
    eye: np.ndarray,
    target: np.ndarray,
    width: int = 580,
    height: int = 440,
    ortho_scale: float = 1.0,
    hide_nodes: Tuple[str, ...] = (),
    cut_y: float | None = None,
    bg_top: Tuple[int, int, int] = (232, 238, 244),
    bg_bot: Tuple[int, int, int] = (247, 244, 238),
) -> Image.Image:
    """Fast vectorized NumPy orthographic z-buffered architectural shader."""
    # Sky-to-horizon subtle gradient background
    t = np.linspace(0.0, 1.0, height, dtype=np.float32)[:, None, None]
    top_c = np.array(bg_top, dtype=np.float32) / 255.0
    bot_c = np.array(bg_bot, dtype=np.float32) / 255.0
    fb = np.broadcast_to(top_c * (1.0 - t) + bot_c * t, (height, width, 3)).copy()
    zbuf = np.full((height, width), np.inf, dtype=np.float32)

    view = _look_at(eye, target)
    rot = view[:3, :3]
    trans = view[:3, 3]

    # Key sun + cool sky fill + warm bounce directional lighting (in world space)
    sun_dir = np.array([0.52, 0.72, 0.46], dtype=np.float64)
    sun_dir /= np.linalg.norm(sun_dir)
    fill_dir = np.array([-0.60, 0.45, -0.55], dtype=np.float64)
    fill_dir /= np.linalg.norm(fill_dir)

    aspect = width / float(height)
    half_h = ortho_scale
    half_w = ortho_scale * aspect

    # Separate opaque first, then translucent glazing so windows blend cleanly
    ordered_prims = sorted(primitives, key=lambda p: 1 if p["alpha_mode"] == "BLEND" else 0)

    # Subtle ground plane grid at Y = 0 for architectural grounding
    grid_y = 0.0
    grid_lines = []
    for g in np.linspace(-4.0, 10.0, 15):
        grid_lines.append(((g, grid_y, -3.0), (g, grid_y, 10.0)))
        grid_lines.append(((-4.0, grid_y, g), (10.0, grid_y, g)))

    for prim in ordered_prims:
        if prim["node_name"] in hide_nodes:
            continue
        pos = prim["positions"].astype(np.float64)
        idx = prim["indices"]
        if idx.shape[0] == 0:
            continue

        # World-space face normals for crisp architectural shading
        w0 = pos[idx[:, 0]]
        w1 = pos[idx[:, 1]]
        w2 = pos[idx[:, 2]]
        fn = np.cross(w1 - w0, w2 - w0)
        fn_len = np.linalg.norm(fn, axis=1, keepdims=True)
        fn = fn / np.maximum(fn_len, 1e-9)

        # Camera-space coordinates
        cam = pos @ rot.T + trans
        c0 = cam[idx[:, 0]]
        c1 = cam[idx[:, 1]]
        c2 = cam[idx[:, 2]]

        # Orthographic projection to pixel space
        sx = (cam[:, 0] / half_w) * (width * 0.5) + (width * 0.5)
        sy = (-cam[:, 1] / half_h) * (height * 0.5) + (height * 0.5)
        sz = -cam[:, 2]  # depth in front of camera

        # Lighting per triangle
        ndotl_sun = np.maximum(0.0, fn @ sun_dir)
        ndotl_fill = np.maximum(0.0, fn @ fill_dir)
        # Subtle height ambient occlusion near Y = 0
        tri_y = (w0[:, 1] + w1[:, 1] + w2[:, 1]) / 3.0
        ao = np.clip(0.84 + 0.16 * np.tanh(tri_y * 0.8), 0.78, 1.0)

        bc = np.array(prim["base_color"][:3], dtype=np.float32)
        alpha = float(prim["base_color"][3]) if prim["alpha_mode"] == "BLEND" else 1.0
        em = np.array(prim["emissive"], dtype=np.float32)

        shade = (0.32 + 0.62 * ndotl_sun + 0.18 * ndotl_fill) * ao
        tri_colors = np.clip(bc[None, :] * shade[:, None] + em[None, :] * 0.35, 0.0, 1.0).astype(np.float32)

        # Rasterize each visible triangle via NumPy bounding-box barycentric test
        p0x, p0y, p0z = sx[idx[:, 0]], sy[idx[:, 0]], sz[idx[:, 0]]
        p1x, p1y, p1z = sx[idx[:, 1]], sy[idx[:, 1]], sz[idx[:, 1]]
        p2x, p2y, p2z = sx[idx[:, 2]], sy[idx[:, 2]], sz[idx[:, 2]]

        # Backface culling for opaque solids
        area_2d = (p1x - p0x) * (p2y - p0y) - (p1y - p0y) * (p2x - p0x)
        is_blend = prim["alpha_mode"] == "BLEND"

        for ti in range(idx.shape[0]):
            a2 = area_2d[ti]
            if not is_blend and a2 >= -1e-4:
                # Note: sy is flipped (Y-down screen), so CCW in 3D has negative area_2d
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

            mask = (w_0 >= -1e-4) & (w_1 >= -1e-4) & (w_2 >= -1e-4)
            if cut_y is not None:
                heights = w_0*w0[ti,1] + w_1*w1[ti,1] + w_2*w2[ti,1]
                mask &= heights <= cut_y
            if not np.any(mask):
                continue

            z_interp = w_0 * z0 + w_1 * z1 + w_2 * z2
            sub_z = zbuf[min_y : max_y + 1, min_x : max_x + 1]
            vis = mask & (z_interp < sub_z)
            if not np.any(vis):
                continue

            col = tri_colors[ti]
            sub_fb = fb[min_y : max_y + 1, min_x : max_x + 1]
            if not is_blend:
                sub_z[vis] = z_interp[vis]
                sub_fb[vis] = col
            else:
                sub_fb[vis] = sub_fb[vis] * (1.0 - alpha) + col * alpha

    img = Image.fromarray(np.clip(fb * 255.0, 0, 255).astype(np.uint8), mode="RGB")
    return img


def render_contact_sheet(
    primitives: List[dict],
    report: dict,
    out_png: str | Path,
    model_name: str = "model.glb",
) -> Path:
    """Render a 6-angle (3x2) architectural QA contact sheet with HUD header & badges."""
    bmin = np.array(report["bounds_min"], dtype=np.float64)
    bmax = np.array(report["bounds_max"], dtype=np.float64)
    center = (bmin + bmax) * 0.5
    extent = np.linalg.norm(bmax - bmin)
    dist = max(12.0, extent * 2.0)
    ortho_iso = max(1.0, extent * 0.54)
    ortho_elev = max(1.0, extent * 0.46)

    views = [
        ("01 / ISOMETRIC NE", center + np.array([1.0, 0.72, 1.0]) / np.sqrt(2.52) * dist, ortho_iso, ()),
        ("02 / ISOMETRIC NW", center + np.array([-1.0, 0.72, 1.0]) / np.sqrt(2.52) * dist, ortho_iso, ()),
        ("03 / ISOMETRIC SE", center + np.array([1.0, 0.72, -1.0]) / np.sqrt(2.52) * dist, ortho_iso, ()),
        ("04 / ISOMETRIC SW", center + np.array([-1.0, 0.72, -1.0]) / np.sqrt(2.52) * dist, ortho_iso, ()),
        ("05 / FRONT ELEVATION", center + np.array([0.0, 0.04, 1.0]) * dist, ortho_elev, ()),
        ("06 / SECTION AT 60% HEIGHT", center + np.array([0.78, 1.15, 0.92]) / np.sqrt(2.77) * dist, ortho_iso, ()),
    ]

    tile_w, tile_h = 580, 430
    pad = 16
    header_h = 84
    footer_h = 70
    sheet_w = pad * 4 + tile_w * 3
    sheet_h = header_h + pad * 3 + tile_h * 2 + footer_h

    sheet = Image.new("RGB", (sheet_w, sheet_h), (18, 21, 26))
    draw = ImageDraw.Draw(sheet)

    try:
        font_title = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 22)
        font_sub = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 14)
        font_label = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 13)
        font_mono = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf", 13)
    except Exception:
        font_title, font_sub, font_label, font_mono = (ImageFont.load_default(size=v) for v in (22,15,13,13))

    # Header bar
    draw.rectangle([0, 0, sheet_w, header_h], fill=(24, 28, 35))
    draw.text((22, 16), f"FIELDCRAFT     /     MODEL REVIEW     /     {model_name}", fill=(242, 245, 248), font=font_title)
    dims_txt = report["checks"]["real_world_meter_scale"]["detail"]
    tris_txt = report["checks"]["triangle_budget"]["detail"]
    y0_txt = report["checks"]["floor_y0_alignment"]["detail"]
    draw.text((22, 49), f"Scale: {dims_txt}   |   Mesh: {tris_txt}   |   Datum: {y0_txt}", fill=(168, 178, 192), font=font_sub)

    # Overall PASS/FAIL badge
    passed = report["overall_pass"]
    badge_bg = (22, 163, 74) if passed else (220, 38, 38)
    badge_txt = "QA GATE: PASS (5/5)" if passed else "QA GATE: FAIL"
    draw.rounded_rectangle([sheet_w - 230, 20, sheet_w - 22, 64], radius=8, fill=badge_bg)
    draw.text((sheet_w - 210, 33), badge_txt, fill=(255, 255, 255), font=font_label)

    # Render and paste 6 camera tiles
    for idx_v, (label, eye, o_scale, hide_nodes) in enumerate(views):
        row = idx_v // 3
        col = idx_v % 3
        x0 = pad + col * (tile_w + pad)
        y0 = header_h + pad + row * (tile_h + pad)

        tile = _render_view(primitives, eye, center, width=tile_w, height=tile_h, ortho_scale=o_scale, hide_nodes=hide_nodes,
                            cut_y=float(bmin[1]+0.60*(bmax[1]-bmin[1])) if idx_v==5 else None)
        sheet.paste(tile, (x0, y0))
        draw.rectangle([x0, y0, x0 + tile_w, y0 + tile_h], outline=(52, 60, 72), width=2)
        # Camera label pill
        draw.rectangle([x0 + 10, y0 + 10, x0 + 265, y0 + 36], fill=(18, 21, 26))
        draw.text((x0 + 18, y0 + 16), label, fill=(240, 244, 248), font=font_label)

    # Footer bar with 5 cleanly spaced gate status pills
    fy = sheet_h - footer_h
    draw.rectangle([0, fy, sheet_w, sheet_h], fill=(24, 28, 35))
    short_names = {
        "watertight_manifold": "WATERTIGHT",
        "non_overlapping_geometry": "TRIANGLE INTEGRITY",
        "triangle_budget": "TRI BUDGET",
        "real_world_meter_scale": "METER SCALE",
        "floor_y0_alignment": "LOWEST POINT AT ZERO",
    }
    col_w = (sheet_w - 44) // 5
    for i, (key, info) in enumerate(report["checks"].items()):
        bx0 = 22 + i * col_w
        bx1 = bx0 + col_w - 12
        status = "PASS" if info["pass"] else "FAIL"
        bg_c = (20, 48, 34) if info["pass"] else (68, 22, 24)
        fg_c = (74, 222, 128) if info["pass"] else (248, 113, 113)
        draw.rounded_rectangle([bx0, fy + 10, bx1, fy + footer_h - 10], radius=6, fill=bg_c)
        label = short_names.get(key, key.upper())
        short_det = info["detail"].split("(")[0].strip()
        draw.text((bx0 + 10, fy + 16), f"{status}   /   {label}", fill=fg_c, font=font_label)
        draw.text((bx0 + 10, fy + 36), short_det, fill=fg_c, font=font_mono)

    out_path = Path(out_png)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(out_path, format="PNG", optimize=True)
    return out_path


# ---------------------------------------------------------------------------
# 3. CLI Entrypoint (GitHub Actions Ready)
# ---------------------------------------------------------------------------
def main() -> int:
    parser = argparse.ArgumentParser(description="Fieldcraft Anti-Slop .glb Geometric & Visual QA Gate")
    parser.add_argument("glb_path", type=str, help="Path to input .glb model")
    parser.add_argument("--out-dir", type=str, default=None, help="Output directory for qa_report.json and contact_sheet.png")
    parser.add_argument("--min-tris", type=int, default=200)
    parser.add_argument("--max-tris", type=int, default=150_000)
    parser.add_argument("--y0-tol", type=float, default=0.005)
    args = parser.parse_args()

    glb_path = Path(args.glb_path)
    if not glb_path.exists():
        print(f"ERROR: File not found: {glb_path}", file=sys.stderr)
        return 2

    out_dir = Path(args.out_dir) if args.out_dir else glb_path.parent
    out_dir.mkdir(parents=True, exist_ok=True)

    from scripts.render_all_thumbnails import load_transformed_primitives
    primitives = load_transformed_primitives(glb_path, center=False)
    report = run_geometric_checks(
        primitives,
        min_tris=args.min_tris,
        max_tris=args.max_tris,
        y0_tol_m=args.y0_tol,
    )
    report["model_file"] = glb_path.parent.name + "/" + glb_path.name
    report["file_size_kb"] = round(glb_path.stat().st_size / 1024.0, 1)

    report_path = out_dir / "qa_report.json"
    report_path.write_text(json.dumps(report, indent=2), encoding="utf-8")

    sheet_path = out_dir / f"{glb_path.stem}_contact_sheet.png"
    render_contact_sheet(primitives, report, sheet_path, model_name=report["model_file"])

    print(f"=== Fieldcraft Anti-Slop QA Gate: {glb_path.name} ({report['file_size_kb']} KB) ===")
    for k, v in report["checks"].items():
        mark = "PASS" if v["pass"] else "FAIL"
        print(f"  [{mark}] {k:26s} -> {v['detail']}")
    print(f"Overall: {'PASS' if report['overall_pass'] else 'FAIL'}")
    print(f"Report:  {report_path}")
    print(f"Sheet:   {sheet_path}")

    return 0 if report["overall_pass"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
