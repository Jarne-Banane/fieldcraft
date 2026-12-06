"""
fieldcraft_geom — Modular Anti-Slop Architectural 3D Geometry Library
for Open Building Atlas / Fieldcraft.
"""

from .materials import PBRMaterial, get_material, list_materials
from .mesh import (
    Mesh,
    SceneBuilder,
    extrude_polygon_2d,
    make_box,
    merge_meshes,
    read_glb,
    rotation_matrix_x,
    rotation_matrix_y,
    rotation_matrix_z,
    translation_matrix,
)
from .walls import OpeningSpec, WallAssembly, build_punched_wall
from .roof import build_gable_standing_seam_roof, build_shed_standing_seam_roof
from .structure import (
    W_BEAM_PROFILES,
    build_hss_tube,
    build_timber_member,
    build_w_beam,
)

__all__ = [
    "PBRMaterial",
    "get_material",
    "list_materials",
    "Mesh",
    "SceneBuilder",
    "extrude_polygon_2d",
    "make_box",
    "merge_meshes",
    "read_glb",
    "rotation_matrix_x",
    "rotation_matrix_y",
    "rotation_matrix_z",
    "translation_matrix",
    "OpeningSpec",
    "WallAssembly",
    "build_punched_wall",
    "build_shed_standing_seam_roof",
    "build_gable_standing_seam_roof",
    "W_BEAM_PROFILES",
    "build_w_beam",
    "build_hss_tube",
    "build_timber_member",
]
