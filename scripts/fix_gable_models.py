#!/usr/bin/env python3
"""
Fix gable roof/rafter alignment on Two-Story Desert Micro Cabin (12x16) and Cielo Vista (16x32),
and upgrade dark mud-brown `mat_siding` to sunlit Western Red Cedar ([0.58, 0.37, 0.21, 1.0]).
"""

from __future__ import annotations

import json
import math
import struct
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def load_glb_raw(glb_path: Path) -> tuple[int, int, dict, bytes]:
    data = glb_path.read_bytes()
    magic, version, _total_len = struct.unpack("<III", data[:12])
    assert magic == 0x46546C67 and version == 2, f"Invalid GLB: {glb_path}"
    json_len, json_type = struct.unpack("<II", data[12:20])
    assert json_type == 0x4E4F534A
    json_end = 20 + json_len
    gltf = json.loads(data[20:json_end].decode("utf-8"))
    rest = data[json_end:]
    return magic, version, gltf, rest


def write_glb_raw(glb_path: Path, magic: int, version: int, gltf: dict, rest: bytes) -> None:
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


def upgrade_cedar_siding(gltf: dict) -> bool:
    changed = False
    for mat in gltf.get("materials", []):
        if mat.get("name") == "mat_siding":
            pbr = mat.setdefault("pbrMetallicRoughness", {})
            pbr["baseColorFactor"] = [0.58, 0.37, 0.21, 1.0]
            pbr["roughnessFactor"] = 0.84
            pbr["metallicFactor"] = 0.0
            changed = True
    return changed


def patch_gable_roof(
    gltf: dict,
    *,
    half_wall_x: float,
    overhang_x: float,
    y_top_plate: float,
    pitch_rise: float,
    rafter_h: float,
    roof_t: float = 0.0183,
) -> int:
    theta = math.atan(pitch_rise / 12.0)
    cos_t = math.cos(theta)
    tan_t = math.tan(theta)
    q_z = math.sin(theta / 2.0)
    q_w = math.cos(theta / 2.0)

    outer_eave_x = half_wall_x + overhang_x
    y_rafter_at_wall = y_top_plate + (rafter_h * 0.5) / cos_t
    y_rafter_ridge = y_rafter_at_wall + half_wall_x * tan_t

    rafter_scale_x = outer_eave_x / cos_t
    rafter_mid_x = outer_eave_x * 0.5
    rafter_mid_y = y_rafter_ridge - rafter_mid_x * tan_t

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
    return updated


def main() -> None:
    specs = [
        (
            ROOT / "public" / "projects" / "cielo-vista-16x32-cabin" / "model.glb",
            dict(half_wall_x=2.4384, overhang_x=0.3048, y_top_plate=2.9456, pitch_rise=4.0, rafter_h=0.1842),
        ),
        (
            ROOT / "public" / "projects" / "two-story-micro-cabin-12x16" / "model.glb",
            dict(half_wall_x=1.8288, overhang_x=0.3048, y_top_plate=5.6881, pitch_rise=6.0, rafter_h=0.1397),
        ),
        (
            ROOT / "public" / "projects" / "mccoys-hack-12x16-dry-cabin" / "model.glb",
            None,
        ),
    ]

    for glb_path, gable_params in specs:
        if not glb_path.exists():
            continue
        magic, version, gltf, rest = load_glb_raw(glb_path)
        cedar_ok = upgrade_cedar_siding(gltf)
        roof_cnt = patch_gable_roof(gltf, **gable_params) if gable_params else 0
        write_glb_raw(glb_path, magic, version, gltf, rest)
        print(f"Patched {glb_path.relative_to(ROOT)}: cedar_siding={cedar_ok}, gable_nodes={roof_cnt}")


if __name__ == "__main__":
    main()
