"""
fieldcraft_geom.mesh
Core watertight 3D mesh primitives, polygon-with-holes extrusion, semantic SceneBuilder,
and zero-dependency binary glTF 2.0 (.glb) writer & reader.

Coordinate system: Right-handed Y-up, 1 unit = 1.0 meter (glTF 2.0 standard).
"""

from __future__ import annotations

import json
import struct
from dataclasses import dataclass, field
from pathlib import Path
from typing import Dict, List, Optional, Sequence, Tuple

import numpy as np
import shapely
from shapely.geometry import Polygon

from .materials import PBRMaterial, get_material


@dataclass
class Mesh:
    """Indexed triangle mesh with per-vertex positions, normals, and UVs."""

    positions: np.ndarray  # (N, 3) float32
    normals: np.ndarray    # (N, 3) float32
    uvs: np.ndarray        # (N, 2) float32
    indices: np.ndarray    # (M, 3) uint32
    material: str = "lime_stucco"

    def translated(self, dx: float, dy: float, dz: float) -> "Mesh":
        offset = np.array([dx, dy, dz], dtype=np.float32)
        return Mesh(
            positions=self.positions + offset,
            normals=self.normals.copy(),
            uvs=self.uvs.copy(),
            indices=self.indices.copy(),
            material=self.material,
        )

    def transformed(self, matrix_4x4: np.ndarray) -> "Mesh":
        """Apply a rigid/affine 4x4 transformation matrix."""
        m = np.asarray(matrix_4x4, dtype=np.float64)
        rot = m[:3, :3]
        trans = m[:3, 3]
        pos = (self.positions.astype(np.float64) @ rot.T + trans).astype(np.float32)
        inv_t = np.linalg.inv(rot).T
        nrm = self.normals.astype(np.float64) @ inv_t.T
        lens = np.linalg.norm(nrm, axis=1, keepdims=True)
        nrm = (nrm / np.maximum(lens, 1e-8)).astype(np.float32)
        idx = self.indices.copy()
        if np.linalg.det(rot) < 0:
            idx = idx[:, [0, 2, 1]]
        return Mesh(pos, nrm, self.uvs.copy(), idx, self.material)

    @property
    def triangle_count(self) -> int:
        return int(self.indices.shape[0])


def rotation_matrix_y(angle_rad: float) -> np.ndarray:
    c, s = np.cos(angle_rad), np.sin(angle_rad)
    return np.array(
        [[c, 0, s, 0], [0, 1, 0, 0], [-s, 0, c, 0], [0, 0, 0, 1]],
        dtype=np.float64,
    )


def rotation_matrix_x(angle_rad: float) -> np.ndarray:
    c, s = np.cos(angle_rad), np.sin(angle_rad)
    return np.array(
        [[1, 0, 0, 0], [0, c, -s, 0], [0, s, c, 0], [0, 0, 0, 1]],
        dtype=np.float64,
    )


def rotation_matrix_z(angle_rad: float) -> np.ndarray:
    c, s = np.cos(angle_rad), np.sin(angle_rad)
    return np.array(
        [[c, -s, 0, 0], [s, c, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]],
        dtype=np.float64,
    )


def translation_matrix(x: float, y: float, z: float) -> np.ndarray:
    m = np.eye(4, dtype=np.float64)
    m[:3, 3] = [x, y, z]
    return m


def _face_quad(
    p0: Sequence[float],
    p1: Sequence[float],
    p2: Sequence[float],
    p3: Sequence[float],
    uv_scale: float = 1.0,
) -> Tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    """Create a single flat-shaded CCW quad (2 triangles) with metric-scaled UVs."""
    pts = np.array([p0, p1, p2, p3], dtype=np.float32)
    u_vec = pts[1] - pts[0]
    v_vec = pts[3] - pts[0]
    n = np.cross(u_vec, v_vec)
    n_len = float(np.linalg.norm(n))
    if n_len < 1e-8:
        n = np.array([0.0, 1.0, 0.0], dtype=np.float32)
    else:
        n = n / n_len
    u_len = float(np.linalg.norm(u_vec))
    v_len = float(np.linalg.norm(v_vec))
    u_dir = u_vec / max(u_len, 1e-8)
    v_dir = np.cross(n, u_dir)
    uvs = np.array(
        [
            [0.0, 0.0],
            [u_len * uv_scale, 0.0],
            [float(np.dot(pts[2] - pts[0], u_dir)) * uv_scale, float(np.dot(pts[2] - pts[0], v_dir)) * uv_scale],
            [float(np.dot(pts[3] - pts[0], u_dir)) * uv_scale, float(np.dot(pts[3] - pts[0], v_dir)) * uv_scale],
        ],
        dtype=np.float32,
    )
    normals = np.repeat(n[None, :], 4, axis=0)
    indices = np.array([[0, 1, 2], [0, 2, 3]], dtype=np.uint32)
    return pts, normals, uvs, indices


def make_box(
    width: float,
    height: float,
    depth: float,
    material: str = "lime_stucco",
    center: Tuple[float, float, float] = (0.0, 0.0, 0.0),
    uv_scale: float = 0.5,
) -> Mesh:
    """Create a watertight CCW-wound box centered at `center`."""
    hx, hy, hz = width * 0.5, height * 0.5, depth * 0.5
    cx, cy, cz = center
    v000 = (cx - hx, cy - hy, cz - hz)
    v100 = (cx + hx, cy - hy, cz - hz)
    v110 = (cx + hx, cy + hy, cz - hz)
    v010 = (cx - hx, cy + hy, cz - hz)
    v001 = (cx - hx, cy - hy, cz + hz)
    v101 = (cx + hx, cy - hy, cz + hz)
    v111 = (cx + hx, cy + hy, cz + hz)
    v011 = (cx - hx, cy + hy, cz + hz)

    quads = [
        (v001, v101, v111, v011),  # +Z front
        (v100, v000, v010, v110),  # -Z back
        (v101, v100, v110, v111),  # +X right
        (v000, v001, v011, v010),  # -X left
        (v011, v111, v110, v010),  # +Y top
        (v000, v100, v101, v001),  # -Y bottom
    ]
    return _assemble_quads(quads, material=material, uv_scale=uv_scale)


def _assemble_quads(
    quads: List[Tuple[Sequence[float], Sequence[float], Sequence[float], Sequence[float]]],
    material: str,
    uv_scale: float = 0.5,
) -> Mesh:
    pos_list, nrm_list, uv_list, idx_list = [], [], [], []
    base = 0
    for q in quads:
        p, n, u, idx = _face_quad(*q, uv_scale=uv_scale)
        pos_list.append(p)
        nrm_list.append(n)
        uv_list.append(u)
        idx_list.append(idx + base)
        base += 4
    return Mesh(
        positions=np.vstack(pos_list),
        normals=np.vstack(nrm_list),
        uvs=np.vstack(uv_list),
        indices=np.vstack(idx_list),
        material=material,
    )


def extrude_polygon_2d(
    polygon: Polygon,
    thickness: float,
    material: str = "lime_stucco",
    z_offset: float = 0.0,
    uv_scale: float = 0.5,
) -> Mesh:
    """
    Extrude a 2D Shapely Polygon (with arbitrary holes) along +Z from z_offset to z_offset + thickness.
    Produces a 100% watertight, outward-CCW manifold mesh with crisp architectural face normals.
    """
    poly = shapely.geometry.polygon.orient(polygon, sign=1.0)  # exterior CCW, holes CW
    z0 = float(z_offset)
    z1 = float(z_offset + thickness)

    pos_list: List[np.ndarray] = []
    nrm_list: List[np.ndarray] = []
    uv_list: List[np.ndarray] = []
    idx_list: List[np.ndarray] = []
    base = 0

    # 1. Front (+Z) and Back (-Z) triangulated faces via exact Constrained Delaunay
    cdt = shapely.constrained_delaunay_triangles(poly)
    for tri in cdt.geoms:
        coords = list(tri.exterior.coords)[:3]
        if len(coords) < 3:
            continue
        # Ensure CCW in XY
        (x0, y0), (x1, y1), (x2, y2) = coords
        area2 = (x1 - x0) * (y2 - y0) - (y1 - y0) * (x2 - x0)
        if abs(area2) < 1e-10:
            continue
        if area2 < 0:
            coords = [coords[0], coords[2], coords[1]]
            (x0, y0), (x1, y1), (x2, y2) = coords

        # Front face (+Z, CCW)
        pf = np.array([[x0, y0, z1], [x1, y1, z1], [x2, y2, z1]], dtype=np.float32)
        nf = np.array([[0, 0, 1], [0, 0, 1], [0, 0, 1]], dtype=np.float32)
        uf = np.array([[x0 * uv_scale, y0 * uv_scale], [x1 * uv_scale, y1 * uv_scale], [x2 * uv_scale, y2 * uv_scale]], dtype=np.float32)
        pos_list.append(pf)
        nrm_list.append(nf)
        uv_list.append(uf)
        idx_list.append(np.array([[base, base + 1, base + 2]], dtype=np.uint32))
        base += 3

        # Back face (-Z, reversed winding so outward normal is -Z)
        pb = np.array([[x0, y0, z0], [x2, y2, z0], [x1, y1, z0]], dtype=np.float32)
        nb = np.array([[0, 0, -1], [0, 0, -1], [0, 0, -1]], dtype=np.float32)
        ub = np.array([[x0 * uv_scale, y0 * uv_scale], [x2 * uv_scale, y2 * uv_scale], [x1 * uv_scale, y1 * uv_scale]], dtype=np.float32)
        pos_list.append(pb)
        nrm_list.append(nb)
        uv_list.append(ub)
        idx_list.append(np.array([[base, base + 1, base + 2]], dtype=np.uint32))
        base += 3

    # 2. Side walls (exterior CCW ring + interior CW hole rings -> outward normals on all edges!)
    rings = [list(poly.exterior.coords)] + [list(r.coords) for r in poly.interiors]
    for ring in rings:
        for i in range(len(ring) - 1):
            x0, y0 = ring[i]
            x1, y1 = ring[i + 1]
            if (x1 - x0) ** 2 + (y1 - y0) ** 2 < 1e-12:
                continue
            # For a CCW outer ring, (p0_z0 -> p1_z0 -> p1_z1 -> p0_z1) has outward normal (dy, -dx, 0)
            # For a CW hole ring, the exact same winding produces inward-into-hole (outward from solid!) normal!
            p, n, u, idx = _face_quad(
                (x0, y0, z0),
                (x1, y1, z0),
                (x1, y1, z1),
                (x0, y0, z1),
                uv_scale=uv_scale,
            )
            pos_list.append(p)
            nrm_list.append(n)
            uv_list.append(u)
            idx_list.append(idx + base)
            base += 4

    return Mesh(
        positions=np.vstack(pos_list),
        normals=np.vstack(nrm_list),
        uvs=np.vstack(uv_list),
        indices=np.vstack(idx_list),
        material=material,
    )


def merge_meshes(meshes: List[Mesh], material: str) -> Mesh:
    """Merge multiple meshes sharing a material into one Mesh."""
    pos_list, nrm_list, uv_list, idx_list = [], [], [], []
    offset = 0
    for m in meshes:
        if m.positions.shape[0] == 0:
            continue
        pos_list.append(m.positions)
        nrm_list.append(m.normals)
        uv_list.append(m.uvs)
        idx_list.append(m.indices + offset)
        offset += m.positions.shape[0]
    if not pos_list:
        return Mesh(
            np.zeros((0, 3), dtype=np.float32),
            np.zeros((0, 3), dtype=np.float32),
            np.zeros((0, 2), dtype=np.float32),
            np.zeros((0, 3), dtype=np.uint32),
            material=material,
        )
    return Mesh(
        positions=np.vstack(pos_list),
        normals=np.vstack(nrm_list),
        uvs=np.vstack(uv_list),
        indices=np.vstack(idx_list),
        material=material,
    )


@dataclass
class SceneBuilder:
    """Semantic architectural scene graph for .glb export."""

    name: str = "FieldcraftBuilding"
    groups: Dict[str, List[Mesh]] = field(default_factory=dict)
    custom_materials: Dict[str, PBRMaterial] = field(default_factory=dict)

    def add(self, group: str, mesh: Mesh) -> None:
        self.groups.setdefault(group, []).append(mesh)

    def add_many(self, group: str, meshes: Sequence[Mesh]) -> None:
        self.groups.setdefault(group, []).extend(meshes)

    def register_material(self, mat: PBRMaterial) -> None:
        self.custom_materials[mat.name] = mat

    def _resolve_material(self, name: str) -> PBRMaterial:
        if name in self.custom_materials:
            return self.custom_materials[name]
        return get_material(name)

    def align_floor_to_zero(self) -> float:
        """Shift entire scene vertically so min_y == 0.000m."""
        min_y = float("inf")
        for meshes in self.groups.values():
            for m in meshes:
                if m.positions.shape[0] > 0:
                    min_y = min(min_y, float(m.positions[:, 1].min()))
        if not np.isfinite(min_y) or abs(min_y) < 1e-7:
            return 0.0
        for group, meshes in self.groups.items():
            self.groups[group] = [m.translated(0.0, -min_y, 0.0) for m in meshes]
        return -min_y

    def export_glb(self, filepath: str | Path) -> Path:
        """Write a spec-compliant binary glTF 2.0 (.glb) file."""
        out_path = Path(filepath)
        out_path.parent.mkdir(parents=True, exist_ok=True)

        bin_chunks = bytearray()
        buffer_views: List[dict] = []
        accessors: List[dict] = []
        images: List[dict] = []
        textures: List[dict] = []
        materials_json: List[dict] = []
        meshes_json: List[dict] = []
        nodes_json: List[dict] = []

        def append_buffer(raw: bytes, target: Optional[int] = None) -> int:
            # 4-byte alignment per glTF 2.0 spec
            pad = (-len(bin_chunks)) % 4
            if pad:
                bin_chunks.extend(b"\x00" * pad)
            byte_offset = len(bin_chunks)
            bin_chunks.extend(raw)
            bv = {"buffer": 0, "byteOffset": byte_offset, "byteLength": len(raw)}
            if target is not None:
                bv["target"] = target
            bv_idx = len(buffer_views)
            buffer_views.append(bv)
            return bv_idx

        def add_png_texture(png_bytes: bytes) -> int:
            bv_idx = append_buffer(png_bytes)
            img_idx = len(images)
            images.append({"bufferView": bv_idx, "mimeType": "image/png"})
            tex_idx = len(textures)
            textures.append({"source": img_idx, "sampler": 0})
            return tex_idx

        # Collect unique materials in deterministic order
        mat_name_to_idx: Dict[str, int] = {}
        for group_name in sorted(self.groups.keys()):
            for m in self.groups[group_name]:
                if m.material not in mat_name_to_idx:
                    mat = self._resolve_material(m.material)
                    pbr: dict = {
                        "baseColorFactor": list(mat.base_color_factor),
                        "metallicFactor": float(mat.metallic_factor),
                        "roughnessFactor": float(mat.roughness_factor),
                    }
                    if mat.base_color_png is not None:
                        pbr["baseColorTexture"] = {"index": add_png_texture(mat.base_color_png)}
                    if mat.metallic_roughness_png is not None:
                        pbr["metallicRoughnessTexture"] = {"index": add_png_texture(mat.metallic_roughness_png)}
                    m_dict: dict = {
                        "name": mat.name,
                        "pbrMetallicRoughness": pbr,
                        "doubleSided": bool(mat.double_sided),
                    }
                    if mat.normal_png is not None:
                        m_dict["normalTexture"] = {"index": add_png_texture(mat.normal_png)}
                    if any(c > 0.0 for c in mat.emissive_factor):
                        m_dict["emissiveFactor"] = list(mat.emissive_factor)
                    if mat.alpha_mode != "OPAQUE":
                        m_dict["alphaMode"] = mat.alpha_mode
                    mat_name_to_idx[m.material] = len(materials_json)
                    materials_json.append(m_dict)

        # Build one node & mesh per semantic group, with one primitive per material inside that group
        root_children: List[int] = []
        for group_name in sorted(self.groups.keys()):
            by_mat: Dict[str, List[Mesh]] = {}
            for m in self.groups[group_name]:
                by_mat.setdefault(m.material, []).append(m)

            primitives: List[dict] = []
            for mat_name in sorted(by_mat.keys()):
                merged = merge_meshes(by_mat[mat_name], mat_name)
                if merged.positions.shape[0] == 0 or merged.indices.shape[0] == 0:
                    continue

                pos = np.ascontiguousarray(merged.positions, dtype=np.float32)
                nrm = np.ascontiguousarray(merged.normals, dtype=np.float32)
                uv = np.ascontiguousarray(merged.uvs, dtype=np.float32)
                idx = np.ascontiguousarray(merged.indices.reshape(-1), dtype=np.uint32)

                pos_bv = append_buffer(pos.tobytes(), target=34962)
                nrm_bv = append_buffer(nrm.tobytes(), target=34962)
                uv_bv = append_buffer(uv.tobytes(), target=34962)
                idx_bv = append_buffer(idx.tobytes(), target=34963)

                pos_acc = len(accessors)
                accessors.append({
                    "bufferView": pos_bv,
                    "componentType": 5126,
                    "count": int(pos.shape[0]),
                    "type": "VEC3",
                    "min": [float(v) for v in pos.min(axis=0)],
                    "max": [float(v) for v in pos.max(axis=0)],
                })
                nrm_acc = len(accessors)
                accessors.append({
                    "bufferView": nrm_bv,
                    "componentType": 5126,
                    "count": int(nrm.shape[0]),
                    "type": "VEC3",
                })
                uv_acc = len(accessors)
                accessors.append({
                    "bufferView": uv_bv,
                    "componentType": 5126,
                    "count": int(uv.shape[0]),
                    "type": "VEC2",
                })
                idx_acc = len(accessors)
                accessors.append({
                    "bufferView": idx_bv,
                    "componentType": 5125,
                    "count": int(idx.shape[0]),
                    "type": "SCALAR",
                })

                primitives.append({
                    "attributes": {
                        "POSITION": pos_acc,
                        "NORMAL": nrm_acc,
                        "TEXCOORD_0": uv_acc,
                    },
                    "indices": idx_acc,
                    "material": mat_name_to_idx[mat_name],
                })

            if not primitives:
                continue
            mesh_idx = len(meshes_json)
            meshes_json.append({"name": group_name, "primitives": primitives})
            node_idx = len(nodes_json)
            nodes_json.append({"name": group_name, "mesh": mesh_idx})
            root_children.append(node_idx)

        # Pad binary buffer to 4-byte boundary
        pad = (-len(bin_chunks)) % 4
        if pad:
            bin_chunks.extend(b"\x00" * pad)

        gltf: dict = {
            "asset": {
                "version": "2.0",
                "generator": "Fieldcraft Anti-Slop Geometry Pipeline v1.0",
            },
            "scene": 0,
            "scenes": [{"name": self.name, "nodes": root_children}],
            "nodes": nodes_json,
            "meshes": meshes_json,
            "materials": materials_json,
            "accessors": accessors,
            "bufferViews": buffer_views,
            "buffers": [{"byteLength": len(bin_chunks)}],
        }
        if textures:
            gltf["samplers"] = [
                {"magFilter": 9729, "minFilter": 9987, "wrapS": 10497, "wrapT": 10497}
            ]
            gltf["images"] = images
            gltf["textures"] = textures

        json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
        json_pad = (-len(json_bytes)) % 4
        if json_pad:
            json_bytes += b" " * json_pad

        total_length = 12 + 8 + len(json_bytes) + 8 + len(bin_chunks)
        header = struct.pack("<III", 0x46546C67, 2, total_length)
        chunk0 = struct.pack("<II", len(json_bytes), 0x4E4F534A) + json_bytes
        chunk1 = struct.pack("<II", len(bin_chunks), 0x004E4942) + bytes(bin_chunks)

        out_path.write_bytes(header + chunk0 + chunk1)
        return out_path


def read_glb(filepath: str | Path) -> Tuple[dict, bytes, List[dict]]:
    """
    Lightweight pure-Python binary glTF 2.0 (.glb) reader.
    Returns (gltf_json, bin_bytes, extracted_primitives) where each extracted primitive has:
      name, material_name, base_color, alpha_mode, emissive, positions (N,3), normals (N,3), indices (M,3).
    """
    raw = Path(filepath).read_bytes()
    magic, version, length = struct.unpack_from("<III", raw, 0)
    if magic != 0x46546C67 or version != 2 or length != len(raw):
        raise ValueError(f"Not a valid glTF 2.0 .glb file: {filepath}")

    offset = 12
    gltf_json = None
    bin_bytes = b""
    while offset < len(raw):
        chunk_len, chunk_type = struct.unpack_from("<II", raw, offset)
        offset += 8
        chunk_data = raw[offset : offset + chunk_len]
        offset += chunk_len
        if chunk_type == 0x4E4F534A:
            gltf_json = json.loads(chunk_data.decode("utf-8"))
        elif chunk_type == 0x004E4942:
            bin_bytes = chunk_data

    if gltf_json is None:
        raise ValueError("Missing JSON chunk in .glb")

    comp_dtypes = {
        5120: np.int8,
        5121: np.uint8,
        5122: np.int16,
        5123: np.uint16,
        5125: np.uint32,
        5126: np.float32,
    }
    type_counts = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}

    def read_accessor(acc_idx: int) -> np.ndarray:
        acc = gltf_json["accessors"][acc_idx]
        bv = gltf_json["bufferViews"][acc["bufferView"]]
        dtype = comp_dtypes[acc["componentType"]]
        n_comp = type_counts[acc["type"]]
        count = acc["count"]
        start = bv.get("byteOffset", 0) + acc.get("byteOffset", 0)
        stride = bv.get("byteStride")
        itemsize = np.dtype(dtype).itemsize * n_comp
        if stride and stride != itemsize:
            arr = np.empty((count, n_comp), dtype=dtype)
            for i in range(count):
                s = start + i * stride
                arr[i] = np.frombuffer(bin_bytes, dtype=dtype, count=n_comp, offset=s)
        else:
            arr = np.frombuffer(bin_bytes, dtype=dtype, count=count * n_comp, offset=start).copy()
            if n_comp > 1:
                arr = arr.reshape((count, n_comp))
        return arr

    # Decode average baseColor for textured materials so headless QA renderer gets accurate colors
    from PIL import Image
    import io as _io

    tex_avg_rgb: Dict[int, Tuple[float, float, float]] = {}
    for t_idx, tex in enumerate(gltf_json.get("textures", [])):
        img_def = gltf_json["images"][tex["source"]]
        if "bufferView" in img_def:
            bv = gltf_json["bufferViews"][img_def["bufferView"]]
            start = bv.get("byteOffset", 0)
            img_bytes = bin_bytes[start : start + bv["byteLength"]]
            im = Image.open(_io.BytesIO(img_bytes)).convert("RGB")
            mean_rgb = np.asarray(im, dtype=np.float32).mean(axis=(0, 1)) / 255.0
            tex_avg_rgb[t_idx] = (float(mean_rgb[0]), float(mean_rgb[1]), float(mean_rgb[2]))

    extracted: List[dict] = []
    materials = gltf_json.get("materials", [])
    meshes = gltf_json.get("meshes", [])
    nodes = gltf_json.get("nodes", [])

    for node in nodes:
        if "mesh" not in node:
            continue
        mesh_def = meshes[node["mesh"]]
        node_name = node.get("name", mesh_def.get("name", "unnamed"))
        for prim in mesh_def.get("primitives", []):
            attrs = prim["attributes"]
            pos = read_accessor(attrs["POSITION"]).astype(np.float32)
            if "NORMAL" in attrs:
                nrm = read_accessor(attrs["NORMAL"]).astype(np.float32)
            else:
                nrm = np.zeros_like(pos)
            if "indices" in prim:
                idx = read_accessor(prim["indices"]).astype(np.uint32).reshape(-1, 3)
            else:
                idx = np.arange(pos.shape[0], dtype=np.uint32).reshape(-1, 3)

            mat_idx = prim.get("material")
            mat_name = "default"
            base_color = (0.75, 0.75, 0.75, 1.0)
            alpha_mode = "OPAQUE"
            emissive = (0.0, 0.0, 0.0)
            if mat_idx is not None and mat_idx < len(materials):
                mdef = materials[mat_idx]
                mat_name = mdef.get("name", f"mat_{mat_idx}")
                pbr = mdef.get("pbrMetallicRoughness", {})
                bcf = pbr.get("baseColorFactor", [1.0, 1.0, 1.0, 1.0])
                if "baseColorTexture" in pbr:
                    t_i = pbr["baseColorTexture"]["index"]
                    tr, tg, tb = tex_avg_rgb.get(t_i, (0.7, 0.7, 0.7))
                    base_color = (tr * bcf[0], tg * bcf[1], tb * bcf[2], bcf[3])
                else:
                    base_color = (float(bcf[0]), float(bcf[1]), float(bcf[2]), float(bcf[3]))
                alpha_mode = mdef.get("alphaMode", "OPAQUE")
                ef = mdef.get("emissiveFactor", [0.0, 0.0, 0.0])
                emissive = (float(ef[0]), float(ef[1]), float(ef[2]))

            extracted.append({
                "node_name": node_name,
                "material_name": mat_name,
                "base_color": base_color,
                "alpha_mode": alpha_mode,
                "emissive": emissive,
                "positions": pos,
                "normals": nrm,
                "indices": idx,
            })

    return gltf_json, bin_bytes, extracted
