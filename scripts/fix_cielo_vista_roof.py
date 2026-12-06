#!/usr/bin/env python3
"""
Fix the gable roof & rafter ridge/seat alignment in Cielo Vista 16x32 Cabin model.glb.

Before this fix:
- `framing_rafter_L/R` and `roofing_metal_L/R` had `translation.x = ±1.2192` with
  `scale.x = 2.891 / 2.952`, causing both roof slopes to overshoot the X=0 ridge by 18 cm
  and cross in an 'X', while floating above the top plate.

After this fix:
- Rafters seat cleanly at the 4:12 gable top plate (Y = 2.9456 m at X = ±2.4384 m)
  and terminate cleanly at the X=0 ridge plane.
- Metal roofing panels sit flush on top of the rafters with a 12-inch (0.3048 m) eave overhang
  and meet cleanly at the X=0 ridge peak with zero crossover.
"""

from __future__ import annotations

import json
import math
import struct
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def patch_glb(glb_path: Path) -> None:
    data = glb_path.read_bytes()
    magic, version, total_len = struct.unpack("<III", data[:12])
    assert magic == 0x46546C67 and version == 2, f"Invalid GLB: {glb_path}"

    json_len, json_type = struct.unpack("<II", data[12:20])
    assert json_type == 0x4E4F534A
    json_end = 20 + json_len
    gltf = json.loads(data[20:json_end].decode("utf-8"))
    rest = data[json_end:]

    theta = math.atan(4.0 / 12.0)  # 4:12 gable pitch (18.4349 deg)
    cos_t = math.cos(theta)
    sin_t = math.sin(theta)
    tan_t = math.tan(theta)
    q_z = math.sin(theta / 2.0)
    q_w = math.cos(theta / 2.0)

    half_wall_x = 2.4384  # 8 ft (half of 16 ft)
    overhang_x = 0.3048   # 12 in eave overhang
    outer_eave_x = half_wall_x + overhang_x  # 2.7432 m
    y_top_plate = 2.9456  # top of double top plate in local GLB coordinates

    # Rafters (2x8 -> height = 0.1842 m)
    rafter_h = 0.1842
    # Centerline Y at X = half_wall_x so bottom face seats on y_top_plate:
    y_rafter_at_wall = y_top_plate + (rafter_h * 0.5) / cos_t
    y_rafter_ridge = y_rafter_at_wall + half_wall_x * tan_t

    # Span from X=0 (ridge) to X=outer_eave_x
    rafter_scale_x = outer_eave_x / cos_t
    rafter_mid_x = outer_eave_x * 0.5
    rafter_mid_y = y_rafter_ridge - rafter_mid_x * tan_t

    # Roofing (thickness = 0.0183 m) seated flush on rafter top (+(rafter_h/2 + roof_t/2) normal)
    roof_t = 0.0183
    y_roof_ridge = y_rafter_ridge + (rafter_h * 0.5 + roof_t * 0.5) / cos_t
    roof_outer_x = outer_eave_x + 0.0381  # 1.5" fascia overhang past rafter tail
    roof_scale_x = roof_outer_x / cos_t
    roof_mid_x = roof_outer_x * 0.5
    roof_mid_y = y_roof_ridge - roof_mid_x * tan_t

    updated = 0
    for node in gltf.get("nodes", []):
        name = node.get("name", "")
        if name.startswith("framing_rafter_L_"):
            z = float(node["translation"][2])
            node["translation"] = [round(-rafter_mid_x, 4), round(rafter_mid_y, 4), z]
            node["rotation"] = [0.0, 0.0, round(q_z, 5), round(q_w, 5)]
            node["scale"] = [round(rafter_scale_x, 4), rafter_h, float(node["scale"][2])]
            updated += 1
        elif name.startswith("framing_rafter_R_"):
            z = float(node["translation"][2])
            node["translation"] = [round(rafter_mid_x, 4), round(rafter_mid_y, 4), z]
            node["rotation"] = [0.0, 0.0, round(-q_z, 5), round(q_w, 5)]
            node["scale"] = [round(rafter_scale_x, 4), rafter_h, float(node["scale"][2])]
            updated += 1
        elif name == "roofing_metal_L":
            z = float(node["translation"][2])
            node["translation"] = [round(-roof_mid_x, 4), round(roof_mid_y, 4), z]
            node["rotation"] = [0.0, 0.0, round(q_z, 5), round(q_w, 5)]
            node["scale"] = [round(roof_scale_x, 4), roof_t, float(node["scale"][2])]
            updated += 1
        elif name == "roofing_metal_R":
            z = float(node["translation"][2])
            node["translation"] = [round(roof_mid_x, 4), round(roof_mid_y, 4), z]
            node["rotation"] = [0.0, 0.0, round(-q_z, 5), round(q_w, 5)]
            node["scale"] = [round(roof_scale_x, 4), roof_t, float(node["scale"][2])]
            updated += 1

    new_json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    pad_len = (-len(new_json_bytes)) % 4
    new_json_bytes += b" " * pad_len

    new_total_len = 12 + 8 + len(new_json_bytes) + len(rest)
    out = (
        struct.pack("<III", magic, version, new_total_len)
        + struct.pack("<II", len(new_json_bytes), 0x4E4F534A)
        + new_json_bytes
        + rest
    )
    glb_path.write_bytes(out)
    print(f"Patched {updated} gable roof/rafter nodes in {glb_path.relative_to(ROOT)} ({len(out)} bytes)")


def main() -> None:
    targets = [
        ROOT / "public" / "projects" / "cielo-vista-16x32-cabin" / "model.glb",
        ROOT / "projects" / "cielo-vista-16x32-cabin" / "model.glb",
    ]
    for t in targets:
        if t.exists():
            patch_glb(t)


if __name__ == "__main__":
    main()
