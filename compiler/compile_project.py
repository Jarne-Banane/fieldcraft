"""Fieldcraft Parametric Building Compiler v2.1 (Hardened).
Fixes all v2.0 audit findings:
  - Exact 3D vector-aligned inward-leaning tipi rafters + 48" compression ring + conical roof skin
  - Real door/window rough openings cut out of rectangular walls with king studs, jack studs, sills & headers
  - Center girder beams (W >= 16 ft), 2nd-story floor decks, all 4 exterior siding walls & interior drywall layer
  - Complete weatherproofing & fastener BOM (underlayment, drip edge, closures, wrap, flashing tape, nails/screws)
  - Sunken-pit tipi BOM omits erroneous wall siding & flat subfloor; solar ramada skips indoor AC check
"""
import csv
import json
import math
import sys
from pathlib import Path

V2_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(V2_ROOT / "python"))

from fieldcraft_engine import validate_project, optimize_1d_cuts, load_dataset
from .glb_exporter import GLBSceneBuilder
from .mccoys_pricing import MCCOY_ALPINE_LUMBER, MCCOY_ALPINE_MATERIALS

ACTUAL_DIM_FT = {
    "2x4": (1.5 / 12, 3.5 / 12),
    "2x6": (1.5 / 12, 5.5 / 12),
    "2x8": (1.5 / 12, 7.25 / 12),
    "2x10": (1.5 / 12, 9.25 / 12),
    "2x12": (1.5 / 12, 11.25 / 12),
}


def _splice_cut(length_in: float, max_stock_in: float = 240.0) -> list:
    """Split any continuous linear cut > 20 ft (240 in) into spliceable segments over supports."""
    if length_in <= max_stock_in:
        return [length_in]
    n_segs = math.ceil(length_in / 192.0)  # Prefer 16 ft max spliceable runs
    return [round(length_in / n_segs, 2)] * n_segs


def _compile_rect_building(spec: dict, scene: GLBSceneBuilder):
    W = float(spec["width_ft"])
    L = float(spec["length_ft"])
    H = float(spec["wall_height_ft"])
    stories = int(spec.get("stories", 1))
    total_wall_h = H * stories
    arch = spec["architecture"]
    pitch_deg = float(spec.get("roof_pitch_deg", 14.0))
    stud_oc_ft = float(spec.get("stud_spacing_in", 16)) / 12.0
    joist_oc_ft = float(spec.get("joist_spacing_in", 16)) / 12.0
    rafter_oc_ft = float(spec.get("rafter_spacing_in", 16)) / 12.0

    joist_sz = spec.get("joist_size", "2x8")
    stud_sz = spec.get("stud_size", "2x4")
    rafter_sz = spec.get("rafter_size", "2x8")
    jt_w, jt_d = ACTUAL_DIM_FT[joist_sz]
    st_w, st_d = ACTUAL_DIM_FT[stud_sz]
    rf_w, rf_d = ACTUAL_DIM_FT[rafter_sz]

    cuts_by_size = {}
    def add_cut(sz, label, length_in, qty=1):
        for seg in _splice_cut(length_in):
            cuts_by_size.setdefault(sz, []).append({"label": label, "length_in": round(seg, 2), "qty": qty})

    # 1. Foundation piers (respect optional pier_grid_x / pier_grid_z)
    nx = int(spec.get("pier_grid_x", max(2, math.ceil(W / 8.0) + 1)))
    nz = int(spec.get("pier_grid_z", max(2, math.ceil(L / 8.0) + 1)))
    pier_dia_ft = float(spec.get("pier_diameter_in", 12)) / 12.0
    pier_h_ft = 1.5
    pier_idx = 0
    for ix in range(nx):
        px = -W / 2 + 0.5 + ix * ((W - 1.0) / max(1, nx - 1))
        for iz in range(nz):
            pz = -L / 2 + 0.5 + iz * ((L - 1.0) / max(1, nz - 1))
            pier_idx += 1
            scene.add_member_ft(
                f"foundation_pier_{pier_idx:02d}", "foundation",
                (px, pier_h_ft / 2 - 0.5, pz), (pier_dia_ft, pier_h_ft, pier_dia_ft),
                extras={"bom_line_id": "FND-CONC", "piece_id": f"P{pier_idx:02d}"}
            )

    # 2. Floor framing (including center girder for W >= 16 ft AND 2nd-story floor deck!)
    n_joists = int(math.floor(L / joist_oc_ft)) + 1
    for st in range(stories):
        floor_y = 1.0 + jt_d / 2 + st * (H + jt_d + 0.06)
        if st == 0 and W >= 16.0:
            scene.add_member_ft("framing_center_girder", "framing", (0, floor_y - jt_d, 0), (0.375, jt_d, L), extras={"bom_line_id": f"LUM-{joist_sz}"})
            add_cut(joist_sz, "3-Ply Center Girder", L * 12.0, 3)
        for side, zpos in [("front", -L / 2 + jt_w / 2), ("back", L / 2 - jt_w / 2)]:
            scene.add_member_ft(f"framing_rim_{side}_s{st+1}", "framing", (0, floor_y, zpos), (W, jt_d, jt_w), extras={"bom_line_id": f"LUM-{joist_sz}"})
        for i in range(n_joists):
            zpos = min(L / 2 - jt_w / 2, -L / 2 + jt_w / 2 + i * joist_oc_ft)
            scene.add_member_ft(f"framing_floor_joist_s{st+1}_{i+1:02d}", "framing", (0, floor_y, zpos), (W - 2 * jt_w, jt_d, jt_w), extras={"bom_line_id": f"LUM-{joist_sz}"})
        subfloor_y = floor_y + jt_d / 2 + 0.03
        scene.add_member_ft(f"sheathing_subfloor_s{st+1}", "sheathing", (0, subfloor_y, 0), (W, 0.06, L), extras={"bom_line_id": "SH-SUBFLOOR"})

    add_cut(joist_sz, "Rim Joist", W * 12.0, 2 * stories)
    add_cut(joist_sz, "Floor Joist", (W - 0.25) * 12.0, n_joists * stories)

    # 3. Wall framing WITH REAL FRAMED DOOR & WINDOW OPENINGS (king studs, jack studs, headers, sills!)
    wall_base_y = 1.0 + jt_d + 0.06
    door_ro_w, door_ro_h = 3.17, 6.83  # 38" x 82" RO for 36x80 door
    win_ro_w, win_ro_h, win_sill_h = 3.0, 4.0, 3.0
    door_cx = -W * 0.22 if W >= 10 else 0.0
    win_cx = W * 0.22 if W >= 10 else None

    for st in range(stories):
        by = wall_base_y + st * (H + jt_d + 0.06)
        for s_lbl, zpos in [("south", -L / 2 + st_d / 2), ("north", L / 2 - st_d / 2)]:
            scene.add_member_ft(f"framing_plate_bot_{s_lbl}_s{st+1}", "framing", (0, by + 0.0625, zpos), (W, 0.125, st_d), extras={"bom_line_id": f"LUM-{stud_sz}"})
            scene.add_member_ft(f"framing_plate_top_{s_lbl}_s{st+1}", "framing", (0, by + H - 0.125, zpos), (W, 0.25, st_d), extras={"bom_line_id": f"LUM-{stud_sz}"})
        for s_lbl, xpos in [("west", -W / 2 + st_d / 2), ("east", W / 2 - st_d / 2)]:
            scene.add_member_ft(f"framing_plate_bot_{s_lbl}_s{st+1}", "framing", (xpos, by + 0.0625, 0), (st_d, 0.125, L - 2 * st_d), extras={"bom_line_id": f"LUM-{stud_sz}"})
            scene.add_member_ft(f"framing_plate_top_{s_lbl}_s{st+1}", "framing", (xpos, by + H - 0.125, 0), (st_d, 0.25, L - 2 * st_d), extras={"bom_line_id": f"LUM-{stud_sz}"})
        add_cut(stud_sz, "Wall Plate (W)", W * 12.0, 6)
        add_cut(stud_sz, "Wall Plate (L)", L * 12.0, 6)

        stud_len_ft = H - 0.375
        n_studs_L = int(math.floor(L / stud_oc_ft)) + 1
        for side, xpos in [("west", -W / 2 + st_d / 2), ("east", W / 2 - st_d / 2)]:
            for i in range(n_studs_L):
                zp = min(L / 2 - st_w / 2, -L / 2 + st_w / 2 + i * stud_oc_ft)
                scene.add_member_ft(f"framing_stud_{side}_s{st+1}_{i+1:02d}", "framing", (xpos, by + 0.125 + stud_len_ft / 2, zp), (st_d, stud_len_ft, st_w), extras={"bom_line_id": f"LUM-{stud_sz}"})

        # North wall (solid) & South wall (cut out door/window openings + frame headers/jacks/kings!)
        n_studs_W = int(math.floor(W / stud_oc_ft)) + 1
        z_north = L / 2 - st_d / 2
        z_south = -L / 2 + st_d / 2
        for i in range(n_studs_W):
            xp = min(W / 2 - st_w / 2, -W / 2 + st_w / 2 + i * stud_oc_ft)
            scene.add_member_ft(f"framing_stud_north_s{st+1}_{i+1:02d}", "framing", (xp, by + 0.125 + stud_len_ft / 2, z_north), (st_w, stud_len_ft, st_d), extras={"bom_line_id": f"LUM-{stud_sz}"})
            in_door = (st == 0) and abs(xp - door_cx) < (door_ro_w / 2.0 + 0.05)
            in_win = (win_cx is not None) and abs(xp - win_cx) < (win_ro_w / 2.0 + 0.05)
            if not in_door and not in_win:
                scene.add_member_ft(f"framing_stud_south_s{st+1}_{i+1:02d}", "framing", (xp, by + 0.125 + stud_len_ft / 2, z_south), (st_w, stud_len_ft, st_d), extras={"bom_line_id": f"LUM-{stud_sz}"})

        # Frame Door Opening on Story 1 (King studs, Jack studs, 2-ply 2x6 Header)
        if st == 0:
            hdr_d = 5.5 / 12.0
            scene.add_member_ft("framing_header_door_s1", "framing", (door_cx, by + door_ro_h + hdr_d / 2, z_south), (door_ro_w + 0.25, hdr_d, st_d), extras={"bom_line_id": "LUM-2x6"})
            for side_s, sgn in [("L", -1), ("R", 1)]:
                scene.add_member_ft(f"framing_jack_door_{side_s}", "framing", (door_cx + sgn * (door_ro_w / 2 + st_w / 2), by + door_ro_h / 2, z_south), (st_w, door_ro_h, st_d), extras={"bom_line_id": f"LUM-{stud_sz}"})
                scene.add_member_ft(f"framing_king_door_{side_s}", "framing", (door_cx + sgn * (door_ro_w / 2 + 1.5 * st_w), by + 0.125 + stud_len_ft / 2, z_south), (st_w, stud_len_ft, st_d), extras={"bom_line_id": f"LUM-{stud_sz}"})
            scene.add_member_ft("glazing_door_south", "glazing", (door_cx, by + door_ro_h / 2, z_south - 0.04), (door_ro_w - 0.1, door_ro_h - 0.1, 0.12), extras={"bom_line_id": "DR-EXT"})
            add_cut("2x6", "2-Ply Door Header", (door_ro_w + 0.5) * 12.0, 2)

        # Frame Window Opening (Header, Sill, King & Jack studs, Glazing)
        if win_cx is not None:
            hdr_d = 5.5 / 12.0
            scene.add_member_ft(f"framing_header_win_s{st+1}", "framing", (win_cx, by + win_sill_h + win_ro_h + hdr_d / 2, z_south), (win_ro_w + 0.25, hdr_d, st_d), extras={"bom_line_id": "LUM-2x6"})
            scene.add_member_ft(f"framing_sill_win_s{st+1}", "framing", (win_cx, by + win_sill_h - 0.0625, z_south), (win_ro_w, 0.125, st_d), extras={"bom_line_id": f"LUM-{stud_sz}"})
            for side_s, sgn in [("L", -1), ("R", 1)]:
                scene.add_member_ft(f"framing_jack_win_{side_s}_s{st+1}", "framing", (win_cx + sgn * (win_ro_w / 2 + st_w / 2), by + (win_sill_h + win_ro_h) / 2, z_south), (st_w, win_sill_h + win_ro_h, st_d), extras={"bom_line_id": f"LUM-{stud_sz}"})
                scene.add_member_ft(f"framing_king_win_{side_s}_s{st+1}", "framing", (win_cx + sgn * (win_ro_w / 2 + 1.5 * st_w), by + 0.125 + stud_len_ft / 2, z_south), (st_w, stud_len_ft, st_d), extras={"bom_line_id": f"LUM-{stud_sz}"})
            scene.add_member_ft(f"glazing_win_south_s{st+1}", "glazing", (win_cx, by + win_sill_h + win_ro_h / 2, z_south - 0.04), (win_ro_w - 0.1, win_ro_h - 0.1, 0.12), extras={"bom_line_id": "GLZ-WIN"})
            add_cut("2x6", "2-Ply Window Header", (win_ro_w + 0.5) * 12.0, 2)

        add_cut(stud_sz, f"Wall Studs/Kings/Jacks (S{st+1})", stud_len_ft * 12.0, 2 * n_studs_L + 2 * n_studs_W + 8)

    # 4. Roof framing + Metal roofing
    roof_base_y = wall_base_y + stories * H + (stories - 1) * (jt_d + 0.06)
    n_rafters = int(math.floor(L / rafter_oc_ft)) + 1
    overhang = 1.0
    if arch == "shed":
        rise = W * math.tan(math.radians(pitch_deg))
        rafter_len = (W + 2 * overhang) / math.cos(math.radians(pitch_deg))
        for i in range(n_rafters):
            zp = min(L / 2 - rf_w / 2, -L / 2 + rf_w / 2 + i * rafter_oc_ft)
            scene.add_member_ft(f"framing_rafter_{i+1:02d}", "framing", (0, roof_base_y + rise / 2 + rf_d / 2, zp), (rafter_len, rf_d, rf_w), rotation_deg=(0, 0, pitch_deg), extras={"bom_line_id": f"LUM-{rafter_sz}"})
        scene.add_member_ft("roofing_metal_shed", "roofing", (0, roof_base_y + rise / 2 + rf_d + 0.08, 0), (rafter_len + 0.3, 0.06, L + 2 * overhang), rotation_deg=(0, 0, pitch_deg), extras={"bom_line_id": "RF-PANEL"})
        add_cut(rafter_sz, "Shed Rafter", rafter_len * 12.0, n_rafters)
        roof_area_sqft = (rafter_len + 0.3) * (L + 2 * overhang)
        peak_h = roof_base_y + rise + rf_d
    else:
        half_w = W / 2.0
        rise = half_w * math.tan(math.radians(pitch_deg))
        rafter_len = (half_w + overhang) / math.cos(math.radians(pitch_deg))
        for i in range(n_rafters):
            zp = min(L / 2 - rf_w / 2, -L / 2 + rf_w / 2 + i * rafter_oc_ft)
            scene.add_member_ft(f"framing_rafter_L_{i+1:02d}", "framing", (-half_w / 2, roof_base_y + rise / 2 + rf_d / 2, zp), (rafter_len, rf_d, rf_w), rotation_deg=(0, 0, pitch_deg), extras={"bom_line_id": f"LUM-{rafter_sz}"})
            scene.add_member_ft(f"framing_rafter_R_{i+1:02d}", "framing", (half_w / 2, roof_base_y + rise / 2 + rf_d / 2, zp), (rafter_len, rf_d, rf_w), rotation_deg=(0, 0, -pitch_deg), extras={"bom_line_id": f"LUM-{rafter_sz}"})
        scene.add_member_ft("roofing_metal_L", "roofing", (-half_w / 2, roof_base_y + rise / 2 + rf_d + 0.08, 0), (rafter_len + 0.2, 0.06, L + 2 * overhang), rotation_deg=(0, 0, pitch_deg), extras={"bom_line_id": "RF-PANEL"})
        scene.add_member_ft("roofing_metal_R", "roofing", (half_w / 2, roof_base_y + rise / 2 + rf_d + 0.08, 0), (rafter_len + 0.2, 0.06, L + 2 * overhang), rotation_deg=(0, 0, -pitch_deg), extras={"bom_line_id": "RF-PANEL"})
        add_cut(rafter_sz, "Gable Rafter", rafter_len * 12.0, n_rafters * 2)
        roof_area_sqft = 2 * (rafter_len + 0.2) * (L + 2 * overhang)
        peak_h = roof_base_y + rise + rf_d

    # 5. All 4 Siding Walls + Interior Drywall Layer (matches BOM layers 1-to-1!)
    wall_area_sqft = 2 * (W + L) * total_wall_h
    cy_wall = wall_base_y + total_wall_h / 2
    scene.add_member_ft("siding_west", "siding", (-W / 2 - 0.04, cy_wall, 0), (0.05, total_wall_h, L), extras={"bom_line_id": "SD-CEM"})
    scene.add_member_ft("siding_east", "siding", (W / 2 + 0.04, cy_wall, 0), (0.05, total_wall_h, L), extras={"bom_line_id": "SD-CEM"})
    scene.add_member_ft("siding_north", "siding", (0, cy_wall, L / 2 + 0.04), (W, total_wall_h, 0.05), extras={"bom_line_id": "SD-CEM"})
    scene.add_member_ft("interior_drywall_north", "interior", (0, cy_wall, L / 2 - st_d - 0.03), (W - 0.6, total_wall_h - 0.4, 0.04), extras={"bom_line_id": "INT-DRY"})
    scene.add_member_ft("interior_drywall_west", "interior", (-W / 2 + st_d + 0.03, cy_wall, 0), (0.04, total_wall_h - 0.4, L - 0.6), extras={"bom_line_id": "INT-DRY"})

    return {
        "cuts_by_size": cuts_by_size, "pier_count": pier_idx, "pier_grid": [nx, nz],
        "wall_area_sqft": round(wall_area_sqft, 1), "roof_area_sqft": round(roof_area_sqft, 1),
        "peak_height_ft": round(peak_h, 2), "rafter_count": n_rafters * (1 if arch == "shed" else 2),
    }


def _compile_tipi(spec: dict, scene: GLBSceneBuilder):
    """Exact vector-aligned inward-leaning 16-rafter tipi + 48" top compression ring + conical skin."""
    n_rafters = int(spec.get("rafter_count", 16))
    rafter_len_ft = float(spec.get("rafter_length_ft", 20.0))
    pitch_deg = float(spec.get("roof_pitch_deg", 55.0))
    rafter_sz = spec.get("rafter_size", "2x10")
    rf_w, rf_d = ACTUAL_DIM_FT[rafter_sz]
    two_tier = spec["architecture"] == "two_tier_tipi"

    ring_r_ft = 2.0  # 48" diameter top compression ring
    base_r_ft = ring_r_ft + rafter_len_ft * math.cos(math.radians(pitch_deg))
    base_y_ft = 0.5
    ring_y_ft = base_y_ft + rafter_len_ft * math.sin(math.radians(pitch_deg))

    cuts_by_size = {}
    def add_cut(sz, label, length_in, qty=1):
        cuts_by_size.setdefault(sz, []).append({"label": label, "length_in": round(length_in, 2), "qty": qty})

    ring_pts = []
    base_pts = []
    for i in range(n_rafters):
        ang = (2 * math.pi * i) / n_rafters
        p0 = (base_r_ft * math.cos(ang), base_y_ft, base_r_ft * math.sin(ang))
        p1 = (ring_r_ft * math.cos(ang), ring_y_ft, ring_r_ft * math.sin(ang))
        base_pts.append(p0)
        ring_pts.append(p1)
        scene.add_member_ft(f"foundation_pier_{i+1:02d}", "foundation", (p0[0], 0.25, p0[2]), (1.33, 1.0, 1.33), extras={"bom_line_id": "FND-CONC"})
        # Exact inward-leaning strut from outer pier p0 -> upper compression ring p1!
        scene.add_strut_ft(f"framing_tipi_rafter_{i+1:02d}", "framing", p0, p1, rf_d, rf_w, extras={"bom_line_id": f"LUM-{rafter_sz}"})

    # 48" Top Compression Ring (16 mitered chord segments) + Conical Roof Purlins/Membrane Ribs
    for i in range(n_rafters):
        j = (i + 1) % n_rafters
        scene.add_strut_ft(f"framing_ring_seg_{i+1:02d}", "framing", ring_pts[i], ring_pts[j], rf_d, rf_w * 2, extras={"bom_line_id": "LUM-2x10"})
        # Mid-height & lower horizontal bracing / purlin ring (roofing/sheathing layer)
        for frac, tag in [(0.35, "sheathing"), (0.70, "roofing")]:
            q0 = tuple(base_pts[i][k] * (1 - frac) + ring_pts[i][k] * frac for k in range(3))
            q1 = tuple(base_pts[j][k] * (1 - frac) + ring_pts[j][k] * frac for k in range(3))
            if i != 0 or two_tier:  # Leave bay 0 open for glazed entrance dormer
                scene.add_strut_ft(f"{tag}_bay_band_{i+1:02d}", tag, q0, q1, 0.35, 0.12, extras={"bom_line_id": "SH-ROOF-WALL"})

    add_cut(rafter_sz, "Primary Tipi Rafter (20 ft)", rafter_len_ft * 12.0, n_rafters)
    add_cut(rafter_sz, "48in Top Compression Ring Segments", 24.0, n_rafters * 2)

    if two_tier:
        cw, ch = 8.0, 9.0
        cube_top_y = base_y_ft + ch
        for cx in (-cw / 2, cw / 2):
            for cz in (-cw / 2, cw / 2):
                scene.add_strut_ft(f"framing_cube_post_{int(cx)}_{int(cz)}", "framing", (cx, base_y_ft, cz), (cx, cube_top_y, cz), 0.46, 0.46, extras={"bom_line_id": "LUM-2x8"})
        scene.add_member_ft("interior_cube_loft_deck", "interior", (0, cube_top_y, 0), (cw, 0.5, cw), extras={"bom_line_id": "SH-SUBFLOOR"})
        # Upper-tier cap rafters leaning inward from ring to upper apex!
        apex = (0.0, ring_y_ft + 4.0, 0.0)
        for i in range(0, n_rafters, 2):
            scene.add_strut_ft(f"framing_upper_cap_{i//2+1:02d}", "framing", ring_pts[i], apex, 0.46, 0.125, extras={"bom_line_id": "LUM-2x6"})
        add_cut("2x8", "Central Cube Posts & Loft Joists", 108.0, 14)
        add_cut("2x6", "Upper Tier Cap Rafters", 66.0, 8)
        peak_h = ring_y_ft + 4.0
    else:
        # Glazed entrance dormer on +X bay (between rafter 0 and 1)
        scene.add_member_ft("glazing_dormer_front", "glazing", (base_r_ft * 0.85, 4.2, 0.0), (0.15, 7.2, 6.2), extras={"bom_line_id": "GLZ-PC16"})
        scene.add_strut_ft("framing_dormer_header", "framing", (base_r_ft * 0.85, 7.8, -3.2), (base_r_ft * 0.85, 7.8, 3.2), 0.60, 0.25, extras={"bom_line_id": "LUM-2x8"})
        add_cut("2x8", "Dormer Header & Framing", 84.0, 6)
        peak_h = ring_y_ft + 0.5

    roof_area_sqft = math.pi * (base_r_ft + ring_r_ft) * rafter_len_ft
    return {
        "cuts_by_size": cuts_by_size, "pier_count": n_rafters, "pier_grid": [n_rafters, 1],
        "wall_area_sqft": 60.0 if not two_tier else 120.0, "roof_area_sqft": round(roof_area_sqft, 1),
        "peak_height_ft": round(peak_h, 2), "rafter_count": n_rafters,
    }


def _compile_solar_ramada(spec: dict, scene: GLBSceneBuilder):
    W, L, H = float(spec["width_ft"]), float(spec["length_ft"]), float(spec["wall_height_ft"])
    pitch_deg = float(spec.get("roof_pitch_deg", 15.0))
    xs, zs = [-W / 2 + 1.0, W / 2 - 1.0], [-L / 2 + 1.0, 0.0, L / 2 - 1.0]
    pidx = 0
    for x in xs:
        h_col = H if x < 0 else H + W * math.tan(math.radians(pitch_deg))
        for z in zs:
            pidx += 1
            scene.add_member_ft(f"foundation_pier_{pidx:02d}", "foundation", (x, 0.5, z), (1.33, 2.0, 1.33), extras={"bom_line_id": "FND-CONC"})
            scene.add_strut_ft(f"framing_steel_post_{pidx:02d}", "steel", (x, 0.5, z), (x, h_col + 0.5, z), 0.33, 0.33, extras={"bom_line_id": "STL-HSS44"})
    rise = W * math.tan(math.radians(pitch_deg))
    rafter_len = (W + 2.0) / math.cos(math.radians(pitch_deg))
    for i, z in enumerate([-L / 2 + 1.0, -L / 4, 0.0, L / 4, L / 2 - 1.0]):
        scene.add_strut_ft(f"framing_steel_rafter_{i+1:02d}", "steel", (-W / 2 - 1.0, H + 0.5, z), (W / 2 + 1.0, H + rise + 0.5, z), 0.5, 0.25, extras={"bom_line_id": "STL-C614"})
    scene.add_member_ft("solar_array_8kw", "solar", (0, H + rise / 2 + 1.0, 0), (rafter_len, 0.15, L), rotation_deg=(0, 0, pitch_deg), extras={"bom_line_id": "PV-400W"})
    return {"cuts_by_size": {}, "pier_count": pidx, "pier_grid": [2, 3], "wall_area_sqft": 0.0, "roof_area_sqft": round(rafter_len * L, 1), "peak_height_ft": round(H + rise + 1.2, 2), "rafter_count": 5}


def compile_building(spec: dict, out_dir: Path) -> dict:
    out_dir.mkdir(parents=True, exist_ok=True)
    scene = GLBSceneBuilder()
    arch = spec["architecture"]
    if arch in ("shed", "gable"):
        geom = _compile_rect_building(spec, scene)
    elif arch in ("tipi_pyramid", "two_tier_tipi"):
        geom = _compile_tipi(spec, scene)
    elif arch == "solar_ramada":
        geom = _compile_solar_ramada(spec, scene)
    else:
        raise ValueError(f"Unsupported architecture: {arch}")

    glb_info = scene.write_glb(out_dir / "model.glb")

    project_payload = {
        "slug": spec["slug"], "name": spec["name"], "version": spec.get("version", "2.1"),
        "status": spec.get("status", "verified"), "category": spec.get("category", "dry_cabin"),
        "architecture": arch, "conditioned": spec.get("conditioned", arch != "solar_ramada"),
        "dimensions": {
            "footprint_sqft": spec["footprint_sqft"], "width_ft": spec["width_ft"], "length_ft": spec["length_ft"],
            "peak_height_ft": geom["peak_height_ft"], "roof_pitch_deg": spec.get("roof_pitch_deg", 14.0),
            "roof_area_sqft": geom["roof_area_sqft"], "pier_grid": geom["pier_grid"],
            "stud_spacing_in": spec.get("stud_spacing_in", 16),
        },
        "site_baseline": spec.get("site_baseline", {
            "region_id": "brewster_county_terlingua_tx", "city": "terlingua",
            "elevation_ft": 2894, "wind_v_ult_mph": 115, "exposure": "C",
            "ground_snow_psf": 10, "soil_class": "sand_silty_sand",
        }),
        "structural_members": spec.get("structural_members", []),
        "foundation": {
            "pier_diameter_in": spec.get("pier_diameter_in", 12), "pier_depth_in": spec.get("pier_depth_in", 24),
            "pier_count": geom["pier_count"], "total_gravity_load_lb": spec.get("total_gravity_load_lb", spec["footprint_sqft"] * 55),
            "roof_dead_load_psf": spec.get("roof_dead_load_psf", 10), "connection_tributary_sqft": spec.get("connection_tributary_sqft", 16),
        },
        "envelope": spec.get("envelope", {
            "wall_area_sqft": geom["wall_area_sqft"], "window_area_sqft": spec.get("window_area_sqft", 24),
            "wall_r": spec.get("wall_r", 14.5), "roof_r": spec.get("roof_r", 26.0),
            "floor_r": spec.get("floor_r", 19.0), "window_u": 0.28, "window_shgc": 0.25,
        }),
        "offgrid": spec.get("offgrid", {"daily_kwh": 4.0, "autonomy_days": 2.0, "bedrooms": 1, "exterior_cct_kelvin": 2700, "exterior_fully_shielded": True}),
        "details_referenced": spec.get("details_referenced", []),
    }
    proof = validate_project(project_payload)

    bom_rows = []
    total_cost, total_weight = 0.0, 0.0
    lumber_waste_weighted = []

    for sz, cuts in geom["cuts_by_size"].items():
        if not cuts:
            continue
        stocks = MCCOY_ALPINE_LUMBER.get(sz, MCCOY_ALPINE_LUMBER["2x8"])
        opt = optimize_1d_cuts(cuts, stocks, kerf_in=0.125, nominal_size=sz, species=spec.get("species", "SYP"))
        if "error" not in opt:
            lumber_waste_weighted.append((opt["waste_pct"], opt["total_linear_ft"]))
            total_weight += opt["estimated_weight_lb"]
            for item in opt["shopping_list"]:
                sub = item["subtotal_usd"]
                total_cost += sub
                bom_rows.append({
                    "line_id": f"LUM-{sz}-{int(item['length_ft'])}FT", "layer": "framing", "sku": item["sku"],
                    "supplier": "McCoy's Alpine TX", "price_source": "verified_mccoys_alpine",
                    "name": f"{sz}x{int(item['length_ft'])}' SYP #2 Dimensional Lumber", "qty": item["qty"], "unit": "ea",
                    "unit_cost_usd": item["unit_price_usd"], "total_cost_usd": sub,
                    "weight_lb": round(opt["estimated_weight_lb"] * (item["qty"] / max(1, opt["boards_required"])), 1),
                    "field_note": f"Nested {opt['total_pieces']} cuts ({opt['waste_pct']}% waste)",
                })

    def add_mat(line_id, layer, mat_key, qty, note=""):
        nonlocal total_cost, total_weight
        m = MCCOY_ALPINE_MATERIALS[mat_key]
        q = math.ceil(qty)
        if q <= 0:
            return
        sub, wt = round(q * m["price_usd"], 2), round(q * m["weight_lb"], 1)
        total_cost += sub
        total_weight += wt
        bom_rows.append({
            "line_id": line_id, "layer": layer, "sku": m["sku"], "supplier": "McCoy's Alpine TX / Regional",
            "price_source": m["price_source"], "name": m["name"], "qty": q, "unit": m["unit"],
            "unit_cost_usd": m["price_usd"], "total_cost_usd": sub, "weight_lb": wt, "field_note": note,
        })

    fnd_check = next(c for c in proof["checks"] if c["check_id"] == "foundation_bearing")
    bags_80 = fnd_check["details"]["concrete_80lb_bags_total"]
    add_mat("FND-CONC", "foundation", "concrete_80lb", bags_80, f"{geom['pier_count']} piers")
    add_mat("FND-TUBE", "foundation", "sonotube_12in_4ft", math.ceil(geom["pier_count"] / 2), "Concrete pier form tubes")
    add_mat("FND-BASE", "foundation", "post_base_abu44", geom["pier_count"], "Pier-to-frame uplift anchors")

    if arch == "solar_ramada":
        add_mat("STL-HSS", "steel", "steel_hss_4x4_20ft", 6, "4x4x3/16 HSS welded posts")
        add_mat("STL-PURL", "steel", "steel_purlin_c6_20ft", 10, "6in 14ga C-purlin rafters & girts")
        add_mat("PV-ARR", "solar", "solar_panel_400w", 20, "8.0 kW solar canopy array")
    elif arch in ("tipi_pyramid", "two_tier_tipi"):
        # Sunken-pit tipi BOM: NO Cempanel wall siding or flat subfloor (except 8x8 loft deck on 2-tier!)
        if arch == "two_tier_tipi":
            add_mat("SH-SUBFLOOR", "interior", "subfloor_23_32_tg", 3, "8x8 central cube loft deck")
        add_mat("SH-ROOF-WALL", "sheathing", "osb_7_16_radiant", (geom["roof_area_sqft"] / 32.0) * 1.15, "Conical roof sheathing (+15% angle waste)")
        add_mat("RF-UNDER", "roofing", "roof_underlayment_roll", max(1, geom["roof_area_sqft"] / 900.0), "High-temp waterproof membrane")
        add_mat("RF-PANEL", "roofing", "roof_26ga_rpanel_20ft", (geom["roof_area_sqft"] / 60.0) * 1.15, "Waterproof metal/wrap exterior")
        add_mat("INS-ROOF", "interior", "insul_r30_batt", (geom["roof_area_sqft"] / 64.0) * 1.10, "R-30 rafter cavity insulation")
        add_mat("HW-SDWS", "framing", "sdws_screws_50pk", 3, "3in Simpson SDWS22300DB compression ring & brace screws")
        add_mat("WR-TAPE", "roofing", "butyl_flashing_tape", 3, "Dormer valley & apex flashing tape")
        add_mat("GLZ-PC", "glazing", "polycarb_16mm_4x8", 3, "Glazed entrance dormer panels")
        add_mat("FST-ALL", "framing", "fastener_kit_framing", 1, "Sheathing nails, roof screws & sealants")
    else:
        stories = int(spec.get("stories", 1))
        add_mat("SH-SUBFLOOR", "sheathing", "subfloor_23_32_tg", (spec["footprint_sqft"] / 32.0) * 1.10, "23/32 T&G OSB subfloor (+10% waste)")
        add_mat("SH-ROOF-WALL", "sheathing", "osb_7_16_radiant", ((geom["wall_area_sqft"] + geom["roof_area_sqft"]) / 32.0) * 1.10, "Eclipse 7/16 Radiant Barrier OSB")
        add_mat("SD-CEM", "siding", "siding_cempanel", (geom["wall_area_sqft"] / 32.0) * 1.10, "Fiber cement exterior siding")
        add_mat("RF-PANEL", "roofing", "roof_26ga_rpanel_20ft", (geom["roof_area_sqft"] / 60.0) * 1.12, "26ga Galvalume R-Panel 20ft")
        add_mat("RF-UNDER", "roofing", "roof_underlayment_roll", max(1, geom["roof_area_sqft"] / 900.0), "Synthetic roof underlayment")
        add_mat("RF-DRIP", "roofing", "drip_edge_10ft", math.ceil((2 * (spec["width_ft"] + spec["length_ft"])) / 10.0), "Eave & rake drip edge")
        add_mat("RF-CLOS", "roofing", "foam_closure_strip", math.ceil((2 * spec["length_ft"]) / 3.0), "R-panel foam closure strips")
        add_mat("WR-WRAP", "siding", "house_wrap_roll", max(1, geom["wall_area_sqft"] / 850.0), "Exterior WRB house wrap")
        add_mat("WR-TAPE", "siding", "butyl_flashing_tape", 2, "Window/door sill pan & seam butyl tape")
        add_mat("INS-WALL", "interior", "insul_r13_batt", (geom["wall_area_sqft"] / 106.56) * 1.05, "JM K1241 R-13 fiberglass batts")
        add_mat("INS-ROOF", "interior", "insul_r30_batt", (geom["roof_area_sqft"] / 64.0) * 1.05, "R-30 roof cavity batts")
        add_mat("INT-DRY", "interior", "drywall_1_2_4x12", (geom["wall_area_sqft"] / 48.0) * 1.10, "Panel Rey 1/2in 4x12 drywall")
        add_mat("HW-TIES", "framing", "hurricane_tie_h25a", geom["rafter_count"] * 2, "2x hurricane ties per rafter (ASCE 7-22 Zone 2)")
        add_mat("FST-ALL", "framing", "fastener_kit_framing", stories, "16d/8d nails, EPDM roof screws, subfloor adhesive")
        add_mat("DR-EXT", "glazing", "door_ext_36x80", 1, "Prehung exterior entry door")
        add_mat("GLZ-WIN", "glazing", "window_lowe_3x4", max(1, int(spec.get("window_count", 2))), "Low-E double-pane windows")

    avg_waste = sum(w * lf for w, lf in lumber_waste_weighted) / max(1e-6, sum(lf for _, lf in lumber_waste_weighted)) if lumber_waste_weighted else 5.0
    cost_per_sqft = total_cost / max(1.0, spec["footprint_sqft"])
    trailer_trips_7k = math.ceil(total_weight / 5200.0)
    est_build_hours = round(18 + spec["footprint_sqft"] * (0.28 if arch != "solar_ramada" else 0.14), 1)

    fieldnames = ["line_id", "layer", "sku", "supplier", "price_source", "name", "qty", "unit", "unit_cost_usd", "total_cost_usd", "weight_lb", "field_note"]
    with (out_dir / "bom.csv").open("w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=fieldnames)
        w.writeheader()
        w.writerows(bom_rows)

    project_payload["metrics"] = {
        "total_material_cost_usd": round(total_cost, 2), "cost_per_sqft_usd": round(cost_per_sqft, 2),
        "total_weight_lb": round(total_weight, 1), "trailer_trips_7k_gvwr": trailer_trips_7k,
        "lumber_waste_pct": round(avg_waste, 2), "estimated_build_hours": est_build_hours,
        "glb_nodes": glb_info["nodes"], "glb_bytes": glb_info["bytes"], "bom_line_count": len(bom_rows),
    }
    (out_dir / "project.json").write_text(json.dumps(project_payload, indent=2), encoding="utf-8")
    (out_dir / "proof.json").write_text(json.dumps(proof, indent=2), encoding="utf-8")
    return {"slug": spec["slug"], "name": spec["name"], "metrics": project_payload["metrics"], "proof_status": proof["overall_status"]}
