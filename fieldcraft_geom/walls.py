"""
fieldcraft_geom.walls
Boolean-punched architectural walls (rectangular, sloped shed, gable) with recessed
window/door frames, mullions, transoms, sills, glass panes, door leaves, and warm
emissive interior glazing.

Eliminates "solid boxes with pasted-on window stickers" via exact Shapely 2D CSG.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import List, Optional, Sequence, Tuple

import numpy as np
from shapely.geometry import Polygon

from .mesh import (
    Mesh,
    extrude_polygon_2d,
    make_box,
    rotation_matrix_y,
    translation_matrix,
)


@dataclass
class OpeningSpec:
    """Window or door opening specified in local wall coordinates (meters)."""

    x: float              # left edge along wall length (m)
    y: float              # bottom sill elevation from wall base (m)
    width: float          # rough opening width (m)
    height: float         # rough opening height (m)
    kind: str = "window"  # "window", "door", or "cased_pass" (interior doorway)
    mullions_v: int = 0   # vertical mullions dividing width
    transoms_h: int = 0   # horizontal transoms dividing height
    frame_width: float = 0.055
    frame_depth: float = 0.14
    recess_from_exterior: float = 0.045
    frame_material: str = "dark_bronze_frame"
    glass_material: str = "architectural_glass"
    glow_material: str = "interior_warm_glow"
    door_material: str = "weathered_cedar"
    include_emissive_glow: bool = True


@dataclass
class WallAssembly:
    """Separated meshes returned by build_punched_wall for semantic grouping."""

    wall_meshes: List[Mesh] = field(default_factory=list)
    frame_meshes: List[Mesh] = field(default_factory=list)
    glass_meshes: List[Mesh] = field(default_factory=list)
    glow_meshes: List[Mesh] = field(default_factory=list)


def _wall_transform(origin: Tuple[float, float, float], yaw_deg: float) -> np.ndarray:
    """Local wall coordinates: +X along wall length, +Y up, +Z outward normal (exterior)."""
    return translation_matrix(*origin) @ rotation_matrix_y(np.radians(yaw_deg))


def build_punched_wall(
    length: float,
    height_left: float,
    height_right: Optional[float] = None,
    gable_peak_height: Optional[float] = None,
    gable_peak_x: Optional[float] = None,
    thickness: float = 0.165,
    openings: Sequence[OpeningSpec] = (),
    material: str = "shou_sugi_ban",
    origin: Tuple[float, float, float] = (0.0, 0.0, 0.0),
    yaw_deg: float = 0.0,
    uv_scale: float = 0.5,
) -> WallAssembly:
    """
    Build a watertight architectural wall with boolean-punched openings and full 3D frames.

    Local wall convention before transform:
      - X in [0, length]
      - Y in [0, height(x)]
      - Z in [0, thickness], where Z = thickness is the EXTERIOR face and Z = 0 is INTERIOR.
    """
    hr = height_left if height_right is None else height_right

    if gable_peak_height is not None:
        px = length * 0.5 if gable_peak_x is None else gable_peak_x
        outer_ring = [
            (0.0, 0.0),
            (length, 0.0),
            (length, hr),
            (px, gable_peak_height),
            (0.0, height_left),
        ]
    else:
        outer_ring = [
            (0.0, 0.0),
            (length, 0.0),
            (length, hr),
            (0.0, height_left),
        ]

    wall_poly = Polygon(outer_ring)
    xform = _wall_transform(origin, yaw_deg)
    asm = WallAssembly()

    # Boolean-subtract every opening cleanly from the wall polygon
    for op in openings:
        # Clamp floor-reaching doors slightly below y=0 in subtraction so no bottom sliver remains
        y_bot = -0.01 if op.y <= 0.005 else op.y
        hole_poly = Polygon([
            (op.x, y_bot),
            (op.x + op.width, y_bot),
            (op.x + op.width, op.y + op.height),
            (op.x, op.y + op.height),
        ])
        wall_poly = wall_poly.difference(hole_poly)

    # Support MultiPolygon if a full-height door splits a wall into two panels
    polys = list(wall_poly.geoms) if wall_poly.geom_type == "MultiPolygon" else [wall_poly]
    for p in polys:
        if p.area < 1e-6:
            continue
        m = extrude_polygon_2d(p, thickness=thickness, material=material, z_offset=0.0, uv_scale=uv_scale)
        asm.wall_meshes.append(m.transformed(xform))

    # Build recessed architectural frames, mullions, transoms, glazing, and door leaves
    for op in openings:
        _append_opening_details(asm, op, thickness=thickness, xform=xform)

    return asm


def _append_opening_details(
    asm: WallAssembly,
    op: OpeningSpec,
    thickness: float,
    xform: np.ndarray,
) -> None:
    fw = op.frame_width
    fd = min(op.frame_depth, thickness - 0.004)
    # Recessed from exterior face (Z = thickness)
    z_ext = thickness - op.recess_from_exterior
    z_center = max(fd * 0.5 + 0.002, min(thickness - fd * 0.5 - 0.002, z_ext - fd * 0.5))

    cx = op.x + op.width * 0.5
    cy = op.y + op.height * 0.5

    # Left & Right Jambs (1mm architectural reveal from Head/Sill to guarantee clean manifold shells)
    gap = 0.001
    inner_h = op.height - (fw + gap if op.kind in ("door", "cased_pass") else 2.0 * (fw + gap))
    inner_cy = op.y + (inner_h * 0.5 if op.kind in ("door", "cased_pass") else fw + gap + inner_h * 0.5)

    left_jamb = make_box(fw, inner_h, fd, op.frame_material, center=(op.x + fw * 0.5, inner_cy, z_center))
    right_jamb = make_box(fw, inner_h, fd, op.frame_material, center=(op.x + op.width - fw * 0.5, inner_cy, z_center))
    head = make_box(op.width, fw, fd, op.frame_material, center=(cx, op.y + op.height - fw * 0.5, z_center))

    asm.frame_meshes.append(left_jamb.transformed(xform))
    asm.frame_meshes.append(right_jamb.transformed(xform))
    asm.frame_meshes.append(head.transformed(xform))

    if op.kind == "window":
        # Projecting architectural sill with exterior drip lip
        sill_depth = thickness + 0.035
        sill_z = thickness * 0.5 + 0.0175
        sill = make_box(op.width, fw, sill_depth, op.frame_material, center=(cx, op.y + fw * 0.5, sill_z))
        asm.frame_meshes.append(sill.transformed(xform))

        clear_w = op.width - 2.0 * fw - 0.004
        clear_h = op.height - 2.0 * fw - 0.004
        mullion_w = fw * 0.65
        mullion_d = fd * 0.72

        # Vertical mullions
        if op.mullions_v > 0:
            step = clear_w / (op.mullions_v + 1)
            for i in range(1, op.mullions_v + 1):
                mx = op.x + fw + i * step
                mul = make_box(mullion_w, clear_h, mullion_d, op.frame_material, center=(mx, cy, z_center))
                asm.frame_meshes.append(mul.transformed(xform))

        # Horizontal transoms (segmented cleanly between mullions to avoid overlap)
        if op.transoms_h > 0:
            step_h = clear_h / (op.transoms_h + 1)
            n_cols = op.mullions_v + 1
            col_step = clear_w / n_cols
            for j in range(1, op.transoms_h + 1):
                my = op.y + fw + j * step_h
                for c in range(n_cols):
                    seg_x0 = op.x + fw + 0.002 + c * col_step + (mullion_w * 0.5 + 0.001 if c > 0 else 0.001)
                    seg_x1 = op.x + fw + 0.002 + (c + 1) * col_step - (mullion_w * 0.5 + 0.001 if c < n_cols - 1 else 0.001)
                    seg_w = seg_x1 - seg_x0
                    if seg_w > 0.01:
                        tr = make_box(seg_w, mullion_w, mullion_d, op.frame_material, center=((seg_x0 + seg_x1) * 0.5, my, z_center))
                        asm.frame_meshes.append(tr.transformed(xform))

        # Recessed double-pane glazing (clear gap from mullions/frames)
        glass_t = 0.014
        glass_z = z_center + 0.006
        glass = make_box(clear_w - 0.004, clear_h - 0.004, glass_t, op.glass_material, center=(cx, cy, glass_z))
        asm.glass_meshes.append(glass.transformed(xform))

        # Warm emissive interior glazing layer (offset cleanly behind exterior glass for Night mode)
        if op.include_emissive_glow:
            glow_t = 0.008
            glow_z = z_center - 0.024
            glow = make_box(clear_w - 0.008, clear_h - 0.008, glow_t, op.glow_material, center=(cx, cy, glow_z))
            asm.glow_meshes.append(glow.transformed(xform))

    elif op.kind == "door":
        # Threshold sill + architectural insulated door leaf with vision lite + pull bar
        thresh_h = 0.022
        thresh = make_box(op.width - 2.0 * fw, thresh_h, thickness, op.frame_material, center=(cx, op.y + thresh_h * 0.5, thickness * 0.5))
        asm.frame_meshes.append(thresh.transformed(xform))

        leaf_w = op.width - 2.0 * fw - 0.008
        leaf_h = op.height - fw - thresh_h - 0.006
        leaf_t = 0.048
        leaf_y0 = op.y + thresh_h + 0.003

        # Door leaf with punched vertical vision lite
        lite_w = leaf_w * 0.28
        lite_h = leaf_h * 0.58
        lite_x = op.x + fw + 0.004 + leaf_w * 0.56
        lite_y = leaf_y0 + leaf_h * 0.30

        leaf_poly = Polygon([
            (op.x + fw + 0.004, leaf_y0),
            (op.x + fw + 0.004 + leaf_w, leaf_y0),
            (op.x + fw + 0.004 + leaf_w, leaf_y0 + leaf_h),
            (op.x + fw + 0.004, leaf_y0 + leaf_h),
        ]).difference(Polygon([
            (lite_x, lite_y),
            (lite_x + lite_w, lite_y),
            (lite_x + lite_w, lite_y + lite_h),
            (lite_x, lite_y + lite_h),
        ]))
        leaf_mesh = extrude_polygon_2d(leaf_poly, thickness=leaf_t, material=op.door_material, z_offset=z_center - leaf_t * 0.5)
        asm.frame_meshes.append(leaf_mesh.transformed(xform))

        # Vision lite glass & glow
        vg = make_box(lite_w - 0.004, lite_h - 0.004, 0.012, op.glass_material, center=(lite_x + lite_w * 0.5, lite_y + lite_h * 0.5, z_center + 0.004))
        asm.glass_meshes.append(vg.transformed(xform))
        if op.include_emissive_glow:
            vglow = make_box(lite_w - 0.008, lite_h - 0.008, 0.006, op.glow_material, center=(lite_x + lite_w * 0.5, lite_y + lite_h * 0.5, z_center - 0.014))
            asm.glow_meshes.append(vglow.transformed(xform))

        # Exterior vertical bar pull hardware
        pull_x = op.x + fw + 0.004 + leaf_w * 0.16
        pull_y = leaf_y0 + leaf_h * 0.48
        pull_z = z_center + leaf_t * 0.5 + 0.032
        bar = make_box(0.022, 0.55, 0.022, "structural_steel_black", center=(pull_x, pull_y, pull_z))
        st_top = make_box(0.018, 0.018, 0.021, "structural_steel_black", center=(pull_x, pull_y + 0.22, pull_z - 0.0215))
        st_bot = make_box(0.018, 0.018, 0.021, "structural_steel_black", center=(pull_x, pull_y - 0.22, pull_z - 0.0215))
        asm.frame_meshes.extend([bar.transformed(xform), st_top.transformed(xform), st_bot.transformed(xform)])
