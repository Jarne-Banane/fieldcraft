"""
fieldcraft_geom.materials
Procedural PBR material presets for Open Building Atlas / Fieldcraft.

Generates compact, tileable 256x256 PNG textures (baseColor, metallicRoughness, normal)
purely with NumPy + Pillow—no external texture downloads required.
"""

from __future__ import annotations

import io
from dataclasses import dataclass
from typing import Dict, Optional, Tuple

import numpy as np
from PIL import Image


@dataclass
class PBRMaterial:
    name: str
    base_color_factor: Tuple[float, float, float, float] = (1.0, 1.0, 1.0, 1.0)
    metallic_factor: float = 0.0
    roughness_factor: float = 0.8
    emissive_factor: Tuple[float, float, float] = (0.0, 0.0, 0.0)
    alpha_mode: str = "OPAQUE"  # OPAQUE, BLEND, MASK
    double_sided: bool = False
    base_color_png: Optional[bytes] = None
    metallic_roughness_png: Optional[bytes] = None
    normal_png: Optional[bytes] = None
    uv_scale: float = 1.0


def _tileable_value_noise(size: int, freq_x: int, freq_y: int, seed: int) -> np.ndarray:
    """Fast tileable bilinear value noise in [0, 1]."""
    rng = np.random.default_rng(seed)
    grid = rng.random((freq_y, freq_x), dtype=np.float32)

    y = np.linspace(0, freq_y, size, endpoint=False)
    x = np.linspace(0, freq_x, size, endpoint=False)
    x0 = np.floor(x).astype(int) % freq_x
    y0 = np.floor(y).astype(int) % freq_y
    x1 = (x0 + 1) % freq_x
    y1 = (y0 + 1) % freq_y

    tx = x - np.floor(x)
    ty = y - np.floor(y)
    # Smoothstep
    sx = tx * tx * (3.0 - 2.0 * tx)
    sy = ty * ty * (3.0 - 2.0 * ty)

    c00 = grid[np.ix_(y0, x0)]
    c10 = grid[np.ix_(y0, x1)]
    c01 = grid[np.ix_(y1, x0)]
    c11 = grid[np.ix_(y1, x1)]

    nx0 = c00 * (1.0 - sx[None, :]) + c10 * sx[None, :]
    nx1 = c01 * (1.0 - sx[None, :]) + c11 * sx[None, :]
    return nx0 * (1.0 - sy[:, None]) + nx1 * sy[:, None]


def _fbm(size: int, base_fx: int, base_fy: int, octaves: int = 4, seed: int = 42) -> np.ndarray:
    out = np.zeros((size, size), dtype=np.float32)
    amp = 0.5
    norm = 0.0
    for i in range(octaves):
        fx = min(size // 2, max(2, base_fx * (2**i)))
        fy = min(size // 2, max(2, base_fy * (2**i)))
        out += amp * _tileable_value_noise(size, fx, fy, seed + i * 31)
        norm += amp
        amp *= 0.5
    return out / max(norm, 1e-6)


def _height_to_normal_png(height: np.ndarray, strength: float = 2.0) -> bytes:
    """Convert a tileable [0, 1] heightfield into a tangent-space normal map PNG."""
    dx = (np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)) * strength
    dy = (np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)) * strength
    dz = np.ones_like(height)
    length = np.sqrt(dx * dx + dy * dy + dz * dz) + 1e-8
    nx = (-dx / length) * 0.5 + 0.5
    ny = (-dy / length) * 0.5 + 0.5
    nz = (dz / length) * 0.5 + 0.5
    rgb = np.stack([nx, ny, nz], axis=-1)
    return _rgb_to_png(rgb)


def _rgb_to_png(rgb_float: np.ndarray) -> bytes:
    arr = np.clip(rgb_float * 255.0, 0, 255).astype(np.uint8)
    img = Image.fromarray(arr, mode="RGB")
    buf = io.BytesIO()
    img.save(buf, format="PNG", optimize=True)
    return buf.getvalue()


def _mr_to_png(roughness: np.ndarray, metallic: np.ndarray) -> bytes:
    """glTF 2.0 metallicRoughnessTexture: G = roughness, B = metallic, R = 1."""
    r = np.ones_like(roughness)
    rgb = np.stack([r, np.clip(roughness, 0.0, 1.0), np.clip(metallic, 0.0, 1.0)], axis=-1)
    return _rgb_to_png(rgb)


def _make_weathered_cedar(size: int = 256) -> PBRMaterial:
    grain = _fbm(size, 4, 32, octaves=4, seed=101)
    fine = _fbm(size, 8, 64, octaves=3, seed=107)
    # Horizontal/vertical board seams (8 planks across tile)
    x_idx = np.arange(size)
    plank_w = size // 8
    plank_id = x_idx // plank_w
    rng = np.random.default_rng(111)
    plank_shift = rng.uniform(-0.07, 0.07, size=9)[plank_id][None, :]
    seam_mask = ((x_idx % plank_w) == 0) | ((x_idx % plank_w) == plank_w - 1)
    seam = seam_mask.astype(np.float32)[None, :]

    h = 0.65 * grain + 0.35 * fine
    silver = _fbm(size, 4, 4, octaves=3, seed=119)

    # Warm weathered cedar shifting subtly toward desert silver
    r = 0.53 + 0.14 * (h - 0.5) + plank_shift - 0.06 * silver
    g = 0.42 + 0.11 * (h - 0.5) + plank_shift - 0.03 * silver
    b = 0.33 + 0.09 * (h - 0.5) + plank_shift + 0.02 * silver
    rgb = np.stack([r, g, b], axis=-1) * (1.0 - 0.38 * seam[:, :, None])

    rough = 0.78 + 0.14 * (1.0 - h) + 0.08 * seam
    metal = np.zeros_like(rough)
    height = h * (1.0 - 0.5 * seam)

    return PBRMaterial(
        name="weathered_cedar",
        base_color_factor=(1.0, 1.0, 1.0, 1.0),
        metallic_factor=0.0,
        roughness_factor=1.0,
        base_color_png=_rgb_to_png(rgb),
        metallic_roughness_png=_mr_to_png(rough, metal),
        normal_png=_height_to_normal_png(height, strength=3.0),
        uv_scale=0.5,
    )


def _make_shou_sugi_ban(size: int = 256) -> PBRMaterial:
    grain = _fbm(size, 6, 40, octaves=4, seed=201)
    alligator = _fbm(size, 24, 24, octaves=3, seed=209)
    x_idx = np.arange(size)
    plank_w = size // 8
    plank_id = x_idx // plank_w
    rng = np.random.default_rng(215)
    plank_shift = rng.uniform(-0.025, 0.025, size=9)[plank_id][None, :]
    seam = (((x_idx % plank_w) == 0) | ((x_idx % plank_w) == plank_w - 1)).astype(np.float32)[None, :]

    char = 0.6 * grain + 0.4 * alligator
    base = 0.095 + 0.055 * char + plank_shift
    rgb = np.stack([base * 1.05, base * 0.98, base * 0.94], axis=-1) * (1.0 - 0.45 * seam[:, :, None])
    rough = 0.62 + 0.25 * (1.0 - char)
    metal = np.full_like(rough, 0.06)
    height = char * (1.0 - 0.6 * seam)

    return PBRMaterial(
        name="shou_sugi_ban",
        base_color_factor=(1.0, 1.0, 1.0, 1.0),
        metallic_factor=1.0,
        roughness_factor=1.0,
        base_color_png=_rgb_to_png(rgb),
        metallic_roughness_png=_mr_to_png(rough, metal),
        normal_png=_height_to_normal_png(height, strength=4.2),
        uv_scale=0.5,
    )


def _make_lime_stucco(size: int = 256) -> PBRMaterial:
    trowel = _fbm(size, 4, 4, octaves=4, seed=301)
    sand = _fbm(size, 32, 32, octaves=2, seed=307)
    h = 0.75 * trowel + 0.25 * sand
    # Warm Chihuahuan desert adobe/lime plaster
    r = 0.84 + 0.08 * (h - 0.5)
    g = 0.77 + 0.07 * (h - 0.5)
    b = 0.67 + 0.06 * (h - 0.5)
    rgb = np.stack([r, g, b], axis=-1)
    rough = 0.86 + 0.10 * (1.0 - sand)
    metal = np.zeros_like(rough)

    return PBRMaterial(
        name="lime_stucco",
        base_color_factor=(1.0, 1.0, 1.0, 1.0),
        metallic_factor=0.0,
        roughness_factor=1.0,
        base_color_png=_rgb_to_png(rgb),
        metallic_roughness_png=_mr_to_png(rough, metal),
        normal_png=_height_to_normal_png(h, strength=1.8),
        uv_scale=0.45,
    )


def _make_corten_steel(size: int = 256) -> PBRMaterial:
    streaks = _fbm(size, 12, 3, octaves=4, seed=401)
    patina = _fbm(size, 8, 8, octaves=4, seed=409)
    h = 0.55 * streaks + 0.45 * patina
    # Deep oxidized rust-orange to dark umber
    r = 0.46 + 0.22 * h
    g = 0.21 + 0.11 * h
    b = 0.11 + 0.05 * h
    rgb = np.stack([r, g, b], axis=-1)
    rough = 0.72 + 0.20 * h
    metal = 0.45 - 0.25 * h

    return PBRMaterial(
        name="corten_steel",
        base_color_factor=(1.0, 1.0, 1.0, 1.0),
        metallic_factor=1.0,
        roughness_factor=1.0,
        base_color_png=_rgb_to_png(rgb),
        metallic_roughness_png=_mr_to_png(rough, metal),
        normal_png=_height_to_normal_png(h, strength=2.6),
        uv_scale=0.5,
    )


def _make_board_formed_concrete(size: int = 256) -> PBRMaterial:
    aggregate = _fbm(size, 16, 16, octaves=4, seed=501)
    grain = _fbm(size, 32, 6, octaves=3, seed=509)
    y_idx = np.arange(size)
    board_h = size // 6
    board_id = y_idx // board_h
    rng = np.random.default_rng(517)
    board_shift = rng.uniform(-0.04, 0.04, size=7)[board_id][:, None]
    seam = (((y_idx % board_h) == 0) | ((y_idx % board_h) == 1)).astype(np.float32)[:, None]

    # Tie-rod dimples
    yy, xx = np.mgrid[0:size, 0:size]
    dimples = np.zeros((size, size), dtype=np.float32)
    for ty in (board_h // 2, board_h * 3 + board_h // 2):
        for tx in (size // 4, 3 * size // 4):
            dist2 = (xx - tx) ** 2 + (yy - ty) ** 2
            dimples += np.exp(-dist2 / 14.0)

    base = 0.64 + 0.09 * (aggregate - 0.5) + 0.05 * (grain - 0.5) + board_shift - 0.16 * seam - 0.14 * dimples
    rgb = np.stack([base * 1.01, base * 1.00, base * 0.97], axis=-1)
    rough = 0.85 + 0.10 * aggregate
    metal = np.zeros_like(rough)
    height = 0.6 * aggregate + 0.4 * grain - 0.45 * seam - 0.5 * dimples

    return PBRMaterial(
        name="board_formed_concrete",
        base_color_factor=(1.0, 1.0, 1.0, 1.0),
        metallic_factor=0.0,
        roughness_factor=1.0,
        base_color_png=_rgb_to_png(rgb),
        metallic_roughness_png=_mr_to_png(rough, metal),
        normal_png=_height_to_normal_png(height, strength=2.8),
        uv_scale=0.5,
    )


def _make_douglas_fir(size: int = 256) -> PBRMaterial:
    grain = _fbm(size, 4, 36, octaves=4, seed=601)
    r = 0.72 + 0.12 * (grain - 0.5)
    g = 0.52 + 0.10 * (grain - 0.5)
    b = 0.32 + 0.07 * (grain - 0.5)
    rgb = np.stack([r, g, b], axis=-1)
    rough = 0.70 + 0.15 * (1.0 - grain)
    metal = np.zeros_like(rough)
    return PBRMaterial(
        name="douglas_fir_timber",
        base_color_factor=(1.0, 1.0, 1.0, 1.0),
        metallic_factor=0.0,
        roughness_factor=1.0,
        base_color_png=_rgb_to_png(rgb),
        metallic_roughness_png=_mr_to_png(rough, metal),
        normal_png=_height_to_normal_png(grain, strength=1.8),
        uv_scale=0.6,
    )


def _make_interior_birch_ply(size: int = 256) -> PBRMaterial:
    grain = _fbm(size, 6, 20, octaves=3, seed=701)
    r = 0.87 + 0.06 * (grain - 0.5)
    g = 0.78 + 0.05 * (grain - 0.5)
    b = 0.64 + 0.05 * (grain - 0.5)
    rgb = np.stack([r, g, b], axis=-1)
    rough = 0.65 + 0.10 * (1.0 - grain)
    metal = np.zeros_like(rough)
    return PBRMaterial(
        name="interior_birch_ply",
        base_color_factor=(1.0, 1.0, 1.0, 1.0),
        metallic_factor=0.0,
        roughness_factor=1.0,
        base_color_png=_rgb_to_png(rgb),
        metallic_roughness_png=_mr_to_png(rough, metal),
        normal_png=_height_to_normal_png(grain, strength=0.9),
        uv_scale=0.5,
    )


_PRESET_FACTORIES = {
    "weathered_cedar": _make_weathered_cedar,
    "shou_sugi_ban": _make_shou_sugi_ban,
    "lime_stucco": _make_lime_stucco,
    "corten_steel": _make_corten_steel,
    "board_formed_concrete": _make_board_formed_concrete,
    "douglas_fir_timber": _make_douglas_fir,
    "interior_birch_ply": _make_interior_birch_ply,
}

_SOLID_PRESETS: Dict[str, PBRMaterial] = {
    "standing_seam_charcoal": PBRMaterial(
        name="standing_seam_charcoal",
        base_color_factor=(0.15, 0.16, 0.18, 1.0),
        metallic_factor=0.68,
        roughness_factor=0.38,
    ),
    "dark_bronze_frame": PBRMaterial(
        name="dark_bronze_frame",
        base_color_factor=(0.13, 0.11, 0.10, 1.0),
        metallic_factor=0.72,
        roughness_factor=0.32,
    ),
    "structural_steel_black": PBRMaterial(
        name="structural_steel_black",
        base_color_factor=(0.12, 0.13, 0.15, 1.0),
        metallic_factor=0.82,
        roughness_factor=0.42,
    ),
    "architectural_glass": PBRMaterial(
        name="architectural_glass",
        base_color_factor=(0.56, 0.72, 0.78, 0.36),
        metallic_factor=0.10,
        roughness_factor=0.08,
        alpha_mode="BLEND",
        double_sided=True,
    ),
    "interior_warm_glow": PBRMaterial(
        name="interior_warm_glow",
        base_color_factor=(0.98, 0.84, 0.58, 0.55),
        metallic_factor=0.0,
        roughness_factor=0.25,
        emissive_factor=(0.95, 0.68, 0.32),
        alpha_mode="BLEND",
        double_sided=True,
    ),
    "concrete_floor": PBRMaterial(
        name="concrete_floor",
        base_color_factor=(0.56, 0.55, 0.53, 1.0),
        metallic_factor=0.0,
        roughness_factor=0.72,
    ),
}

_CACHE: Dict[str, PBRMaterial] = {}


def get_material(name: str, texture_size: int = 256) -> PBRMaterial:
    """Return a cached procedural PBRMaterial preset by name."""
    key = f"{name}_{texture_size}"
    if key in _CACHE:
        return _CACHE[key]
    if name in _PRESET_FACTORIES:
        mat = _PRESET_FACTORIES[name](size=texture_size)
        _CACHE[key] = mat
        return mat
    if name in _SOLID_PRESETS:
        return _SOLID_PRESETS[name]
    raise KeyError(f"Unknown material preset '{name}'. Available: {list_materials()}")


def list_materials() -> list[str]:
    return sorted(list(_PRESET_FACTORIES.keys()) + list(_SOLID_PRESETS.keys()))
