"""
fieldcraft_geom.structure
Real architectural structural profiles:
  - AISC wide-flange W-beams (true I-beam polygon extrusion, not solid boxes!)
  - Hollow Structural Section (HSS) steel tubes with beveled corners & welded baseplates
  - Dimensional lumber & heavy timber framing members (rafters, posts, ledger beams)
"""

from __future__ import annotations

from typing import Dict, List, Tuple

import numpy as np
from shapely.geometry import Polygon

from .mesh import Mesh, extrude_polygon_2d, make_box


# Standard AISC W-beam dimensions in meters: (depth_d, flange_width_bf, flange_thick_tf, web_thick_tw)
W_BEAM_PROFILES: Dict[str, Tuple[float, float, float, float]] = {
    "W6x15":  (0.152, 0.152, 0.0066, 0.0058),
    "W8x18":  (0.207, 0.133, 0.0084, 0.0058),
    "W10x22": (0.259, 0.146, 0.0091, 0.0061),
    "W12x26": (0.310, 0.165, 0.0097, 0.0058),
    "W14x30": (0.351, 0.171, 0.0098, 0.0069),
    "W18x50": (0.457, 0.190, 0.0145, 0.0090),
}


def _axis_frame_matrix(
    start: Tuple[float, float, float],
    end: Tuple[float, float, float],
    up_hint: Tuple[float, float, float] = (0.0, 1.0, 0.0),
) -> Tuple[np.ndarray, float]:
    """
    Construct a 4x4 rigid transform whose local +Z axis runs from `start` to `end`,
    and local +Y aligns as closely as possible with `up_hint`.
    Returns (matrix_4x4, length).
    """
    p0 = np.asarray(start, dtype=np.float64)
    p1 = np.asarray(end, dtype=np.float64)
    vec = p1 - p0
    length = float(np.linalg.norm(vec))
    if length < 1e-6:
        raise ValueError("Structural member start and end points are identical.")
    z_axis = vec / length

    up = np.asarray(up_hint, dtype=np.float64)
    if abs(float(np.dot(z_axis, up))) > 0.99:
        up = np.array([1.0, 0.0, 0.0], dtype=np.float64)

    x_axis = np.cross(up, z_axis)
    x_axis /= np.linalg.norm(x_axis)
    y_axis = np.cross(z_axis, x_axis)
    y_axis /= np.linalg.norm(y_axis)

    m = np.eye(4, dtype=np.float64)
    m[:3, 0] = x_axis
    m[:3, 1] = y_axis
    m[:3, 2] = z_axis
    m[:3, 3] = p0
    return m, length


def build_w_beam(
    start: Tuple[float, float, float],
    end: Tuple[float, float, float],
    profile: str = "W8x18",
    material: str = "structural_steel_black",
    up_hint: Tuple[float, float, float] = (0.0, 1.0, 0.0),
) -> Mesh:
    """
    Generate a true AISC wide-flange I-beam extruded along start -> end.
    Cross-section is centered at (0, 0) in local XY with web vertical along Y.
    """
    if profile not in W_BEAM_PROFILES:
        raise KeyError(f"Unknown W-beam profile '{profile}'. Options: {list(W_BEAM_PROFILES.keys())}")
    d, bf, tf, tw = W_BEAM_PROFILES[profile]
    # Enforce minimum visual readability thickness for 3D viewer while staying true to AISC envelope
    tf = max(tf, 0.011)
    tw = max(tw, 0.009)
    hd, hbf, htw = d * 0.5, bf * 0.5, tw * 0.5
    fillet = min(0.008, (hbf - htw) * 0.25)

    # 16-point CCW I-beam cross-section with realistic flange-web fillets
    pts = [
        (-hbf, -hd),
        (hbf, -hd),
        (hbf, -hd + tf),
        (htw + fillet, -hd + tf),
        (htw, -hd + tf + fillet),
        (htw, hd - tf - fillet),
        (htw + fillet, hd - tf),
        (hbf, hd - tf),
        (hbf, hd),
        (-hbf, hd),
        (-hbf, hd - tf),
        (-htw - fillet, hd - tf),
        (-htw, hd - tf - fillet),
        (-htw, -hd + tf + fillet),
        (-htw - fillet, -hd + tf),
        (-hbf, -hd + tf),
    ]
    poly = Polygon(pts)
    xform, length = _axis_frame_matrix(start, end, up_hint=up_hint)
    mesh = extrude_polygon_2d(poly, thickness=length, material=material, z_offset=0.0, uv_scale=0.6)
    return mesh.transformed(xform)


def build_hss_tube(
    start: Tuple[float, float, float],
    end: Tuple[float, float, float],
    width: float = 0.1016,      # HSS 4x4 (4 inches)
    depth: float = 0.1016,
    wall_thickness: float = 0.008,
    hollow: bool = False,
    include_baseplate: bool = False,
    material: str = "structural_steel_black",
    up_hint: Tuple[float, float, float] = (0.0, 1.0, 0.0),
) -> List[Mesh]:
    """
    Generate an HSS rectangular/square structural steel tube with chamfered corners.
    Optionally includes a welded steel baseplate & 4 anchor bolts at `start`.
    """
    hw, hd = width * 0.5, depth * 0.5
    c = min(width, depth) * 0.12  # realistic cold-formed HSS corner bevel

    outer = [
        (-hw + c, -hd),
        (hw - c, -hd),
        (hw, -hd + c),
        (hw, hd - c),
        (hw - c, hd),
        (-hw + c, hd),
        (-hw, hd - c),
        (-hw, -hd + c),
    ]
    if hollow and wall_thickness < min(hw, hd) * 0.6:
        iw, id_ = hw - wall_thickness, hd - wall_thickness
        ic = c * 0.5
        inner = [
            (-iw + ic, -id_),
            (iw - ic, -id_),
            (iw, -id_ + ic),
            (iw, id_ - ic),
            (iw - ic, id_),
            (-iw + ic, id_),
            (-iw, id_ - ic),
            (-iw, -id_ + ic),
        ]
        poly = Polygon(outer, [inner])
    else:
        poly = Polygon(outer)

    xform, length = _axis_frame_matrix(start, end, up_hint=up_hint)
    meshes: List[Mesh] = []

    z_start = 0.016 if include_baseplate else 0.0
    tube_len = max(0.02, length - z_start)
    tube = extrude_polygon_2d(poly, thickness=tube_len, material=material, z_offset=z_start, uv_scale=0.8)
    meshes.append(tube.transformed(xform))

    if include_baseplate:
        bp_w = width + 0.09
        bp_d = depth + 0.09
        bp_t = 0.015
        plate = make_box(bp_w, bp_d, bp_t, material=material, center=(0.0, 0.0, bp_t * 0.5))
        meshes.append(plate.transformed(xform))
        # 4 anchor bolt nuts
        bx = bp_w * 0.5 - 0.024
        by = bp_d * 0.5 - 0.024
        for sx in (-1.0, 1.0):
            for sy in (-1.0, 1.0):
                bolt = make_box(0.016, 0.016, 0.014, material=material, center=(sx * bx, sy * by, bp_t + 0.0075))
                meshes.append(bolt.transformed(xform))

    return meshes


def build_timber_member(
    start: Tuple[float, float, float],
    end: Tuple[float, float, float],
    width: float = 0.038,   # nominal 2x (1.5")
    depth: float = 0.184,   # nominal 8" (7.25")
    material: str = "douglas_fir_timber",
    up_hint: Tuple[float, float, float] = (0.0, 1.0, 0.0),
) -> Mesh:
    """
    Generate a watertight dimensional lumber or heavy timber framing member
    (rafter, joist, post, rim beam, collar tie) spanning from `start` to `end`.
    """
    xform, length = _axis_frame_matrix(start, end, up_hint=up_hint)
    member = make_box(width, depth, length, material=material, center=(0.0, 0.0, length * 0.5), uv_scale=0.6)
    return member.transformed(xform)
