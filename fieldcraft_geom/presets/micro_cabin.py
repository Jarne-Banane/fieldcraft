"""
fieldcraft_geom.presets.micro_cabin
Reference "Anti-Slop" 12x16 ft (3.66m x 4.88m) Chihuahuan Desert Micro-Cabin
with cantilevered steel-framed porch, standing-seam shed roof, boolean-punched
openings, interior birch-plywood partitions, exposed Douglas fir rafters,
board-formed concrete plinth, Corten steel wind screen, and warm emissive glazing.
"""

from __future__ import annotations

from pathlib import Path

from ..mesh import SceneBuilder, make_box
from ..roof import build_shed_standing_seam_roof
from ..structure import build_hss_tube, build_timber_member, build_w_beam
from ..walls import OpeningSpec, build_punched_wall


def build_reference_micro_cabin(name: str = "Fieldcraft_Desert_MicroCabin_12x16") -> SceneBuilder:
    """Construct the complete reference micro-cabin SceneBuilder (units: meters, Y-up)."""
    scene = SceneBuilder(name=name)

    # Primary dimensions (meters)
    W = 3.66          # 12 ft cabin width (X: 0 .. 3.66)
    L = 4.88          # 16 ft cabin length (Z: 0 .. 4.88)
    PORCH_D = 1.65    # Front cantilevered porch depth (Z: 4.88 .. 6.53)
    T_WALL = 0.165    # 6.5" insulated exterior wall assembly
    T_PART = 0.105    # Interior partition wall thickness

    # Vertical datum elevations (Floor/foundation starts at Y = 0.000m)
    Y_PLINTH_H = 0.42
    Y_BEAM_D = 0.207  # W8x18 depth
    Y_BEAM_BOT = Y_PLINTH_H + 0.002
    Y_BEAM_MID = Y_BEAM_BOT + Y_BEAM_D * 0.5
    Y_SLAB_BOT = Y_BEAM_BOT + Y_BEAM_D + 0.002
    Y_SLAB_H = 0.12
    Y_FLOOR = Y_SLAB_BOT + Y_SLAB_H  # ~0.751 m finished floor

    H_BACK = 2.55     # Low eave wall height at Z = 0
    H_FRONT = 3.25    # High eave wall height at Z = L
    SLOPE = (H_FRONT - H_BACK) / L

    # ------------------------------------------------------------------
    # 1. FOUNDATION: Board-formed concrete plinth & porch pier footings
    # ------------------------------------------------------------------
    # Main recessed concrete foundation stem plinth under cabin
    scene.add(
        "foundation",
        make_box(W - 0.16, Y_PLINTH_H, L - 0.16, "board_formed_concrete", center=(W * 0.5, Y_PLINTH_H * 0.5, L * 0.5)),
    )
    # Two board-formed concrete pier footings at front porch steel columns
    pier_z = L + PORCH_D - 0.18
    for px in (0.18, W - 0.18):
        scene.add(
            "foundation",
            make_box(0.36, Y_PLINTH_H, 0.36, "board_formed_concrete", center=(px, Y_PLINTH_H * 0.5, pier_z)),
        )
    # Two concrete entry steps descending cleanly to Y = 0.000m at porch entry
    step_x = W - 0.78
    scene.add(
        "foundation",
        make_box(1.16, 0.24, 0.34, "board_formed_concrete", center=(step_x, 0.12, L + PORCH_D + 0.50)),
    )
    scene.add(
        "foundation",
        make_box(1.16, 0.48, 0.34, "board_formed_concrete", center=(step_x, 0.24, L + PORCH_D + 0.17)),
    )

    # ------------------------------------------------------------------
    # 2. STRUCTURAL STEEL: Twin AISC W8x18 spine beams + HSS 4x4 porch frame
    # ------------------------------------------------------------------
    for bx in (0.18, W - 0.18):
        scene.add(
            "structure_steel",
            build_w_beam((bx, Y_BEAM_MID, 0.08), (bx, Y_BEAM_MID, L + PORCH_D - 0.04), profile="W8x18"),
        )
    # Cross steel rim beam at front edge of porch
    scene.add(
        "structure_steel",
        build_w_beam((0.26, Y_BEAM_MID, L + PORCH_D - 0.18), (W - 0.26, Y_BEAM_MID, L + PORCH_D - 0.18), profile="W8x18"),
    )

    # Front porch HSS 4x4 steel columns rising from porch deck to roof header beam
    roof_y_at_porch_col = Y_FLOOR + H_BACK + SLOPE * pier_z
    header_d = 0.152  # W6x15 roof porch header beam
    col_top_y = roof_y_at_porch_col - header_d - 0.01
    for px in (0.18, W - 0.18):
        scene.add_many(
            "structure_steel",
            build_hss_tube(
                (px, Y_FLOOR + 0.001, pier_z),
                (px, col_top_y, pier_z),
                width=0.1016,
                depth=0.1016,
                include_baseplate=True,
            ),
        )
    # Front porch roof header W6x15 steel beam spanning between HSS columns
    scene.add(
        "structure_steel",
        build_w_beam(
            (0.02, col_top_y + header_d * 0.5 + 0.002, pier_z),
            (W - 0.02, col_top_y + header_d * 0.5 + 0.002, pier_z),
            profile="W6x15",
        ),
    )

    # ------------------------------------------------------------------
    # 3. FLOOR SLAB & CANTILEVERED WEATHERED CEDAR PORCH DECK + CORTEN FIN
    # ------------------------------------------------------------------
    scene.add(
        "foundation",
        make_box(W, Y_SLAB_H, L, "concrete_floor", center=(W * 0.5, Y_SLAB_BOT + Y_SLAB_H * 0.5, L * 0.5)),
    )
    # Slatted weathered cedar porch deck planks (true individual deck boards!)
    n_planks = 10
    plank_gap = 0.012
    plank_d = (PORCH_D - 0.02 - (n_planks - 1) * plank_gap) / n_planks
    for i in range(n_planks):
        pz = L + 0.015 + plank_d * 0.5 + i * (plank_d + plank_gap)
        scene.add(
            "deck_porch",
            make_box(W, 0.042, plank_d, "weathered_cedar", center=(W * 0.5, Y_FLOOR - 0.021, pz)),
        )
    # Porch timber joists beneath cedar deck boards
    for jx in (0.60, 1.25, 1.83, 2.41, 3.06):
        scene.add(
            "structure_timber",
            build_timber_member(
                (jx, Y_SLAB_BOT + 0.038, L + 0.01),
                (jx, Y_SLAB_BOT + 0.038, L + PORCH_D - 0.04),
                width=0.045,
                depth=0.072,
            ),
        )
    # Architectural Corten steel desert privacy / shade fin on west porch edge
    scene.add(
        "deck_porch",
        make_box(0.035, 2.35, 0.72, "corten_steel", center=(0.04, Y_FLOOR + 1.18, L + 0.55)),
    )

    # ------------------------------------------------------------------
    # 4. EXTERIOR WALLS (Boolean-punched openings + recessed frames/glazing)
    # ------------------------------------------------------------------
    def _add_wall_asm(asm, wall_group: str = "exterior_walls"):
        scene.add_many(wall_group, asm.wall_meshes)
        scene.add_many("openings_frames", asm.frame_meshes)
        scene.add_many("glazing", asm.glass_meshes)
        scene.add_many("interior_glow", asm.glow_meshes)

    # Front (+Z) wall: Shou Sugi Ban with panoramic 3-bay window + entry door
    front_asm = build_punched_wall(
        length=W,
        height_left=H_FRONT,
        height_right=H_FRONT,
        thickness=T_WALL,
        material="shou_sugi_ban",
        origin=(0.0, Y_FLOOR + 0.001, L - T_WALL),
        yaw_deg=0.0,
        openings=[
            OpeningSpec(
                x=0.28, y=0.38, width=1.96, height=2.12,
                kind="window", mullions_v=2, transoms_h=1,
            ),
            OpeningSpec(
                x=2.44, y=0.0, width=0.96, height=2.16,
                kind="door", door_material="weathered_cedar",
            ),
        ],
    )
    _add_wall_asm(front_asm)

    # Back (-Z) wall: Warm desert lime stucco with horizontal clerestory strip window
    back_asm = build_punched_wall(
        length=W,
        height_left=H_BACK,
        height_right=H_BACK,
        thickness=T_WALL,
        material="lime_stucco",
        origin=(W, Y_FLOOR + 0.001, T_WALL),
        yaw_deg=180.0,
        openings=[
            OpeningSpec(
                x=0.58, y=1.68, width=2.50, height=0.56,
                kind="window", mullions_v=2, transoms_h=0,
            ),
        ],
    )
    _add_wall_asm(back_asm)

    # Side walls fit cleanly between front and back walls (zero corner overlap)
    side_len = L - 2.0 * T_WALL
    h_at_back_inner = H_BACK + SLOPE * T_WALL
    h_at_front_inner = H_BACK + SLOPE * (L - T_WALL)

    # East (+X) sloped shed end-wall: Weathered cedar + tall corner portrait window
    east_asm = build_punched_wall(
        length=side_len,
        height_left=h_at_front_inner,
        height_right=h_at_back_inner,
        thickness=T_WALL,
        material="weathered_cedar",
        origin=(W - T_WALL, Y_FLOOR + 0.001, L - T_WALL),
        yaw_deg=90.0,
        openings=[
            OpeningSpec(
                x=0.45, y=0.42, width=1.18, height=2.00,
                kind="window", mullions_v=0, transoms_h=1,
            ),
        ],
    )
    _add_wall_asm(east_asm)

    # West (-X) sloped shed end-wall: Shou Sugi Ban + wide desert vista window
    west_asm = build_punched_wall(
        length=side_len,
        height_left=h_at_back_inner,
        height_right=h_at_front_inner,
        thickness=T_WALL,
        material="shou_sugi_ban",
        origin=(T_WALL, Y_FLOOR + 0.001, T_WALL),
        yaw_deg=-90.0,
        openings=[
            OpeningSpec(
                x=1.85, y=0.88, width=1.55, height=1.22,
                kind="window", mullions_v=1, transoms_h=0,
            ),
        ],
    )
    _add_wall_asm(west_asm)

    # ------------------------------------------------------------------
    # 5. INTERIOR PARTITIONS, BUILT-INS & EXPOSED DOUGLAS FIR RAFTERS
    # ------------------------------------------------------------------
    part_z = 1.68  # Separates rear wet-bath/utility bay from main living/sleep room
    part_h = H_BACK + SLOPE * part_z - 0.08
    part_len = W - 2.0 * T_WALL - 0.006
    part_asm = build_punched_wall(
        length=part_len,
        height_left=part_h,
        height_right=part_h,
        thickness=T_PART,
        material="interior_birch_ply",
        origin=(T_WALL + 0.003, Y_FLOOR + 0.001, part_z),
        yaw_deg=0.0,
        openings=[
            OpeningSpec(
                x=part_len - 1.02, y=0.0, width=0.82, height=2.06,
                kind="cased_pass", frame_material="douglas_fir_timber",
                frame_depth=T_PART + 0.01, recess_from_exterior=0.0,
                include_emissive_glow=False,
            ),
        ],
    )
    _add_wall_asm(part_asm, wall_group="interior_partitions")

    # Perpendicular closet/utility divider inside rear bay
    div_len = part_z - T_WALL - 0.01
    div_asm = build_punched_wall(
        length=div_len,
        height_left=H_BACK - 0.08,
        height_right=part_h,
        thickness=T_PART,
        material="interior_birch_ply",
        origin=(1.78, Y_FLOOR + 0.001, T_WALL + 0.005),
        yaw_deg=-90.0,
        openings=[],
    )
    _add_wall_asm(div_asm, wall_group="interior_partitions")

    # Minimalist built-in Douglas fir sleeping platform (west living bay) + kitchenette counter (east)
    scene.add(
        "interior_partitions",
        make_box(1.15, 0.42, 2.02, "douglas_fir_timber", center=(T_WALL + 0.60, Y_FLOOR + 0.215, part_z + T_PART + 1.05)),
    )
    scene.add(
        "interior_partitions",
        make_box(0.58, 0.88, 1.38, "interior_birch_ply", center=(W - T_WALL - 0.31, Y_FLOOR + 0.445, part_z + T_PART + 0.72)),
    )
    scene.add(
        "interior_partitions",
        make_box(0.62, 0.04, 1.42, "douglas_fir_timber", center=(W - T_WALL - 0.32, Y_FLOOR + 0.908, part_z + T_PART + 0.72)),
    )

    # Exposed Douglas fir 2x8 roof rafters at 24" OC (0.61m) visible from interior & Dollhouse
    rafter_xs = [0.42, 1.03, 1.64, 2.25, 2.86, 3.24]
    for rx in rafter_xs:
        y_r_back = Y_FLOOR + H_BACK - 0.095
        y_r_front = Y_FLOOR + H_FRONT + SLOPE * (PORCH_D - 0.12) - 0.095
        scene.add(
            "structure_timber",
            build_timber_member(
                (rx, y_r_back, T_WALL + 0.01),
                (rx, y_r_front, L + PORCH_D - 0.12),
                width=0.045,
                depth=0.165,
            ),
        )

    # ------------------------------------------------------------------
    # 6. STANDING-SEAM METAL SHED ROOF (roof_assembly group for Dollhouse)
    # ------------------------------------------------------------------
    # Roof sits cleanly atop the sloped walls (Z=0 is low back, Z=L is high front)
    # Note: build_shed_standing_seam_roof slopes from Z=0 (y_high) to Z=span_z (y_low),
    # so pass y_high = Y_FLOOR + H_BACK (at Z=0) and y_low = Y_FLOOR + H_FRONT (at Z=L)!
    roof_meshes = build_shed_standing_seam_roof(
        span_x=W,
        span_z=L,
        y_high=Y_FLOOR + H_BACK + 0.015,
        y_low=Y_FLOOR + H_FRONT + 0.015,
        overhang_x=0.52,
        overhang_z_front=PORCH_D + 0.32,
        overhang_z_back=0.48,
        deck_thickness=0.145,
        rib_spacing=0.406,
        rib_width=0.026,
        rib_height=0.040,
        fascia_height=0.195,
        fascia_thickness=0.032,
        roof_material="standing_seam_charcoal",
        fascia_material="dark_bronze_frame",
        soffit_material="douglas_fir_timber",
    )
    scene.add_many("roof_assembly", roof_meshes)

    # Guarantee exact Floor-at-Y=0 alignment
    scene.align_floor_to_zero()
    return scene


def export_reference_micro_cabin(output_glb: str | Path) -> Path:
    scene = build_reference_micro_cabin()
    return scene.export_glb(output_glb)
