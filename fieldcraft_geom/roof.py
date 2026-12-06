"""
fieldcraft_geom.roof
Standing-seam metal roof generators (shed mono-slope and gable dual-slope)
with true vertical batten/standing-seam ribs, structural roof deck, overhanging
eaves/rakes, fascia boards, and ridge/drip flashing.
"""

from __future__ import annotations

from typing import List, Tuple

import numpy as np

from .mesh import (
    Mesh,
    make_box,
    rotation_matrix_x,
    rotation_matrix_z,
    translation_matrix,
)


def build_shed_standing_seam_roof(
    span_x: float,
    span_z: float,
    y_low: float,
    y_high: float,
    overhang_x: float = 0.55,
    overhang_z_front: float = 0.75,
    overhang_z_back: float = 0.45,
    deck_thickness: float = 0.14,
    rib_spacing: float = 0.406,  # 16" OC standard architectural standing seam
    rib_width: float = 0.026,
    rib_height: float = 0.038,
    fascia_height: float = 0.19,
    fascia_thickness: float = 0.032,
    roof_material: str = "standing_seam_charcoal",
    fascia_material: str = "dark_bronze_frame",
    soffit_material: str = "douglas_fir_timber",
    origin: Tuple[float, float, float] = (0.0, 0.0, 0.0),
) -> List[Mesh]:
    """
    Build a mono-slope shed standing-seam metal roof sloping down from Z=0 (high, y_high)
    to Z=span_z (low, y_low), centered in X around [0, span_x].

    Note: Front eave is at Z = span_z + overhang_z_front (low side) or high side depending on
    y_low vs y_high. Here: Z=0 has elevation y_high, Z=span_z has elevation y_low.
    """
    ox, oy, oz = origin
    slope_dy = y_low - y_high
    pitch_rad = float(np.arctan2(slope_dy, span_z))
    cos_p = float(np.cos(pitch_rad))

    total_x = span_x + 2.0 * overhang_x
    total_z_horiz = span_z + overhang_z_front + overhang_z_back
    slope_len = total_z_horiz / max(cos_p, 1e-6)

    # Center of roof deck in world coordinates
    cx = ox + span_x * 0.5
    z_mid_local = (span_z + overhang_z_front - overhang_z_back) * 0.5
    # Elevation at z_mid_local along slope line
    y_mid = oy + y_high + (z_mid_local / span_z) * slope_dy
    cz = oz + z_mid_local

    # Rotation around X: positive Z moves down when pitch_rad < 0, so rot_x(-pitch_rad) maps +Z -> (0, sin(pitch), cos(pitch))
    xform = translation_matrix(cx, y_mid, cz) @ rotation_matrix_x(-pitch_rad)

    meshes: List[Mesh] = []

    # 1. Warm timber soffit / structural roof deck substrate (bottom half)
    soffit_t = deck_thickness * 0.45
    metal_pan_t = deck_thickness * 0.55
    soffit = make_box(
        total_x - 2.0 * fascia_thickness - 0.004,
        soffit_t,
        slope_len - 2.0 * fascia_thickness - 0.004,
        material=soffit_material,
        center=(0.0, soffit_t * 0.5, 0.0),
    )
    meshes.append(soffit.transformed(xform))

    # 2. Metal standing-seam roof pan sitting cleanly atop soffit deck
    pan = make_box(
        total_x,
        metal_pan_t,
        slope_len,
        material=roof_material,
        center=(0.0, soffit_t + metal_pan_t * 0.5 + 0.001, 0.0),
    )
    meshes.append(pan.transformed(xform))

    # 3. Standing-seam vertical ribs running parallel to slope (along local Z)
    n_ribs = max(3, int(np.floor(total_x / rib_spacing)) + 1)
    rib_xs = np.linspace(-total_x * 0.5 + rib_width * 0.5 + 0.02, total_x * 0.5 - rib_width * 0.5 - 0.02, n_ribs)
    rib_y = soffit_t + metal_pan_t + rib_height * 0.5 + 0.002
    for rx in rib_xs:
        rib = make_box(
            rib_width,
            rib_height,
            slope_len - 0.01,
            material=roof_material,
            center=(float(rx), rib_y, 0.0),
        )
        meshes.append(rib.transformed(xform))

    # 4. Perimeter fascia boards (4 non-overlapping edge trims around eave & rake)
    fascia_y = deck_thickness - fascia_height * 0.5 + 0.018
    # Left & Right rake fascias
    for side in (-1.0, 1.0):
        rake = make_box(
            fascia_thickness,
            fascia_height,
            slope_len,
            material=fascia_material,
            center=(side * (total_x * 0.5 + fascia_thickness * 0.5 + 0.001), fascia_y, 0.0),
        )
        meshes.append(rake.transformed(xform))

    # Front & Back eave fascias
    for side in (-1.0, 1.0):
        eave = make_box(
            total_x + 2.0 * fascia_thickness + 0.002,
            fascia_height,
            fascia_thickness,
            material=fascia_material,
            center=(0.0, fascia_y, side * (slope_len * 0.5 + fascia_thickness * 0.5 + 0.001)),
        )
        meshes.append(eave.transformed(xform))

    return meshes


def build_gable_standing_seam_roof(
    span_x: float,
    span_z: float,
    eave_y: float,
    ridge_y: float,
    overhang_x: float = 0.50,
    overhang_z: float = 0.50,
    deck_thickness: float = 0.14,
    rib_spacing: float = 0.406,
    rib_width: float = 0.026,
    rib_height: float = 0.038,
    roof_material: str = "standing_seam_charcoal",
    fascia_material: str = "dark_bronze_frame",
    soffit_material: str = "douglas_fir_timber",
    origin: Tuple[float, float, float] = (0.0, 0.0, 0.0),
) -> List[Mesh]:
    """
    Build a symmetric dual-slope gable standing-seam roof with ridge along Z,
    sloping down to left (-X) and right (+X) eaves, plus standing-seam ribs and ridge cap.
    """
    ox, oy, oz = origin
    half_x = span_x * 0.5
    rise = ridge_y - eave_y
    pitch_rad = float(np.arctan2(rise, half_x))
    cos_p = float(np.cos(pitch_rad))

    horiz_slope_run = half_x + overhang_x
    slope_len_x = horiz_slope_run / max(cos_p, 1e-6)
    total_z = span_z + 2.0 * overhang_z

    meshes: List[Mesh] = []
    n_ribs = max(3, int(np.floor(total_z / rib_spacing)) + 1)
    rib_zs = np.linspace(-total_z * 0.5 + 0.04, total_z * 0.5 - 0.04, n_ribs)

    for side in (-1.0, 1.0):
        # Midpoint of this roof slope plane
        mid_x_local = side * (horiz_slope_run * 0.5)
        mid_y_local = ridge_y - (horiz_slope_run * 0.5) * (rise / half_x)
        xform = (
            translation_matrix(ox + half_x + mid_x_local, oy + mid_y_local, oz + span_z * 0.5)
            @ rotation_matrix_z(-side * pitch_rad)
        )
        soffit_t = deck_thickness * 0.45
        pan_t = deck_thickness * 0.55

        meshes.append(
            make_box(slope_len_x - 0.02, soffit_t, total_z - 0.04, soffit_material, center=(0.0, soffit_t * 0.5, 0.0)).transformed(xform)
        )
        meshes.append(
            make_box(slope_len_x, pan_t, total_z, roof_material, center=(0.0, soffit_t + pan_t * 0.5 + 0.001, 0.0)).transformed(xform)
        )
        rib_y = soffit_t + pan_t + rib_height * 0.5 + 0.002
        for rz in rib_zs:
            meshes.append(
                make_box(slope_len_x - 0.01, rib_height, rib_width, roof_material, center=(0.0, rib_y, float(rz))).transformed(xform)
            )
        # Eave fascia
        eave_f = make_box(0.032, 0.18, total_z, fascia_material, center=(side * (slope_len_x * 0.5 + 0.017), deck_thickness * 0.5, 0.0))
        meshes.append(eave_f.transformed(xform))

    # Ridge cap flashing
    ridge_cap = make_box(
        0.22,
        0.045,
        total_z + 0.02,
        material=fascia_material,
        center=(ox + half_x, oy + ridge_y + deck_thickness / max(cos_p, 1e-6) + rib_height + 0.015, oz + span_z * 0.5),
    )
    meshes.append(ridge_cap)

    return meshes
