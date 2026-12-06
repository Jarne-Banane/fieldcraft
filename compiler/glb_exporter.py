"""Zero-dependency pure-Python binary glTF 2.0 (.glb) exporter for Fieldcraft layered 3D models.
Every structural piece becomes a named node with Fieldcraft layer prefixes (foundation_*, framing_*,
sheathing_*, siding_*, roofing_*, glazing_*, solar_*, interior_*) and `extras` carrying piece_id,
bom_line_id, nominal_size, and cut_length_in for click-to-inspect in React Three Fiber.
"""
import json
import math
import struct
from pathlib import Path

# Warm architectural material palette (RGBA linear-ish)
LAYER_MATERIALS = {
    "foundation": [0.58, 0.56, 0.52, 1.0],
    "framing":    [0.82, 0.64, 0.42, 1.0],
    "steel":      [0.24, 0.26, 0.28, 1.0],
    "sheathing":  [0.76, 0.62, 0.40, 1.0],
    "siding":     [0.68, 0.45, 0.32, 1.0],
    "roofing":    [0.45, 0.48, 0.50, 1.0],
    "glazing":    [0.55, 0.78, 0.88, 0.55],
    "solar":      [0.10, 0.18, 0.34, 1.0],
    "interior":   [0.92, 0.90, 0.86, 1.0],
}


def _unit_box_geometry():
    """Return positions (24 verts), normals (24), and indices (36) for a 1x1x1 box centered at origin."""
    faces = [
        # +X
        ((0.5, -0.5, -0.5), (0.5, 0.5, -0.5), (0.5, 0.5, 0.5), (0.5, -0.5, 0.5), (1, 0, 0)),
        # -X
        ((-0.5, -0.5, 0.5), (-0.5, 0.5, 0.5), (-0.5, 0.5, -0.5), (-0.5, -0.5, -0.5), (-1, 0, 0)),
        # +Y
        ((-0.5, 0.5, -0.5), (-0.5, 0.5, 0.5), (0.5, 0.5, 0.5), (0.5, 0.5, -0.5), (0, 1, 0)),
        # -Y
        ((-0.5, -0.5, 0.5), (-0.5, -0.5, -0.5), (0.5, -0.5, -0.5), (0.5, -0.5, 0.5), (0, -1, 0)),
        # +Z
        ((-0.5, -0.5, 0.5), (0.5, -0.5, 0.5), (0.5, 0.5, 0.5), (-0.5, 0.5, 0.5), (0, 0, 1)),
        # -Z
        ((0.5, -0.5, -0.5), (-0.5, -0.5, -0.5), (-0.5, 0.5, -0.5), (0.5, 0.5, -0.5), (0, 0, -1)),
    ]
    positions, normals, indices = [], [], []
    for fi, (v0, v1, v2, v3, n) in enumerate(faces):
        base = fi * 4
        for v in (v0, v1, v2, v3):
            positions.extend(v)
            normals.extend(n)
        indices.extend([base, base + 1, base + 2, base, base + 2, base + 3])
    return positions, normals, indices


def _euler_xyz_to_quat(rx, ry, rz):
    cx, sx = math.cos(rx / 2), math.sin(rx / 2)
    cy, sy = math.cos(ry / 2), math.sin(ry / 2)
    cz, sz = math.cos(rz / 2), math.sin(rz / 2)
    return [
        sx * cy * cz + cx * sy * sz,
        cx * sy * cz - sx * cy * sz,
        cx * cy * sz + sx * sy * cz,
        cx * cy * cz - sx * sy * sz,
    ]




def _rot_mat_to_quat(m):
    """Convert 3x3 column-major orthonormal rotation matrix [x_axis, y_axis, z_axis] to [qx, qy, qz, qw]."""
    m00, m10, m20 = m[0]
    m01, m11, m21 = m[1]
    m02, m12, m22 = m[2]
    tr = m00 + m11 + m22
    if tr > 0:
        s = math.sqrt(tr + 1.0) * 2.0
        qw = 0.25 * s
        qx = (m21 - m12) / s
        qy = (m02 - m20) / s
        qz = (m10 - m01) / s
    elif m00 > m11 and m00 > m22:
        s = math.sqrt(1.0 + m00 - m11 - m22) * 2.0
        qw = (m21 - m12) / s
        qx = 0.25 * s
        qy = (m01 + m10) / s
        qz = (m02 + m20) / s
    elif m11 > m22:
        s = math.sqrt(1.0 + m11 - m00 - m22) * 2.0
        qw = (m02 - m20) / s
        qx = (m01 + m10) / s
        qy = 0.25 * s
        qz = (m12 + m21) / s
    else:
        s = math.sqrt(1.0 + m22 - m00 - m11) * 2.0
        qw = (m10 - m01) / s
        qx = (m02 + m20) / s
        qy = (m12 + m21) / s
        qz = 0.25 * s
    return [qx, qy, qz, qw]


class GLBSceneBuilder:
    """Builds a compact instanced binary glTF 2.0 (.glb) where every member references a shared unit-box mesh."""

    def __init__(self):
        self.nodes = []

    def add_box(self, name: str, layer: str, center_m, size_m, rotation_rad=(0.0, 0.0, 0.0), extras=None):
        """Add an oriented box in glTF Y-up meters."""
        self.nodes.append({
            "name": name,
            "layer": layer,
            "translation": [round(float(c), 4) for c in center_m],
            "scale": [round(max(0.002, float(s)), 4) for s in size_m],
            "rotation": [round(q, 5) for q in _euler_xyz_to_quat(*rotation_rad)],
            "extras": extras or {},
        })

    def add_member_ft(self, name: str, layer: str, center_ft, size_ft, rotation_deg=(0.0, 0.0, 0.0), extras=None):
        """Convenience wrapper accepting feet (X, Y=up, Z) and degrees."""
        FT_TO_M = 0.3048
        self.add_box(
            name=name,
            layer=layer,
            center_m=[c * FT_TO_M for c in center_ft],
            size_m=[s * FT_TO_M for s in size_ft],
            rotation_rad=[math.radians(a) for a in rotation_deg],
            extras=extras,
        )


    def add_strut_ft(self, name: str, layer: str, p0_ft, p1_ft, depth_ft: float, thickness_ft: float, extras=None):
        """Place a structural member spanning exact 3D endpoints p0_ft -> p1_ft with zero Euler ambiguity."""
        FT_TO_M = 0.3048
        dx = p1_ft[0] - p0_ft[0]
        dy = p1_ft[1] - p0_ft[1]
        dz = p1_ft[2] - p0_ft[2]
        length_ft = math.sqrt(dx * dx + dy * dy + dz * dz)
        if length_ft < 1e-6:
            return
        # Local X axis along member p0 -> p1
        ux, uy, uz = dx / length_ft, dy / length_ft, dz / length_ft
        # Reference up vector (avoid parallel singularity)
        ref = (0.0, 1.0, 0.0) if abs(uy) < 0.98 else (1.0, 0.0, 0.0)
        # Local Z = normalize(X x ref)
        zx = uy * ref[2] - uz * ref[1]
        zy = uz * ref[0] - ux * ref[2]
        zz = ux * ref[1] - uy * ref[0]
        zn = math.sqrt(zx * zx + zy * zy + zz * zz)
        zx, zy, zz = zx / zn, zy / zn, zz / zn
        # Local Y = Z x X (depth axis, upright in vertical plane)
        yx = zy * uz - zz * uy
        yy = zz * ux - zx * uz
        yz = zx * uy - zy * ux
        quat = _rot_mat_to_quat(((ux, uy, uz), (yx, yy, yz), (zx, zy, zz)))
        mid = ((p0_ft[0] + p1_ft[0]) * 0.5, (p0_ft[1] + p1_ft[1]) * 0.5, (p0_ft[2] + p1_ft[2]) * 0.5)
        self.nodes.append({
            "name": name,
            "layer": layer,
            "translation": [round(c * FT_TO_M, 4) for c in mid],
            "scale": [round(length_ft * FT_TO_M, 4), round(depth_ft * FT_TO_M, 4), round(thickness_ft * FT_TO_M, 4)],
            "rotation": [round(q, 5) for q in quat],
            "extras": {**(extras or {}), "p0_ft": [round(v, 3) for v in p0_ft], "p1_ft": [round(v, 3) for v in p1_ft]},
        })

    def write_glb(self, out_path: Path) -> dict:
        pos, norm, idx = _unit_box_geometry()
        pos_bytes = struct.pack(f"<{len(pos)}f", *pos)
        norm_bytes = struct.pack(f"<{len(norm)}f", *norm)
        idx_bytes = struct.pack(f"<{len(idx)}H", *idx)
        # Pad index buffer to 4-byte boundary
        while len(idx_bytes) % 4 != 0:
            idx_bytes += b"\x00"

        bin_blob = pos_bytes + norm_bytes + idx_bytes
        while len(bin_blob) % 4 != 0:
            bin_blob += b"\x00"

        mat_names = list(LAYER_MATERIALS.keys())
        materials = []
        meshes = []
        for mi, mname in enumerate(mat_names):
            rgba = LAYER_MATERIALS[mname]
            mat = {
                "name": f"mat_{mname}",
                "pbrMetallicRoughness": {
                    "baseColorFactor": rgba,
                    "metallicFactor": 0.45 if mname in ("steel", "roofing") else 0.05,
                    "roughnessFactor": 0.35 if mname in ("glazing", "solar") else 0.78,
                },
            }
            if rgba[3] < 1.0:
                mat["alphaMode"] = "BLEND"
            materials.append(mat)
            meshes.append({
                "name": f"box_{mname}",
                "primitives": [{
                    "attributes": {"POSITION": 0, "NORMAL": 1},
                    "indices": 2,
                    "material": mi,
                }],
            })

        mat_idx_map = {k: i for i, k in enumerate(mat_names)}
        gltf_nodes = []
        for n in self.nodes:
            layer_key = n["layer"] if n["layer"] in mat_idx_map else "framing"
            node_obj = {
                "name": n["name"],
                "mesh": mat_idx_map[layer_key],
                "translation": n["translation"],
                "rotation": n["rotation"],
                "scale": n["scale"],
                "extras": {"layer": n["layer"], **n["extras"]},
            }
            gltf_nodes.append(node_obj)

        gltf = {
            "asset": {"version": "2.0", "generator": "Fieldcraft Parametric Compiler v2.0"},
            "scene": 0,
            "scenes": [{"name": "FieldcraftModel", "nodes": list(range(len(gltf_nodes)))}],
            "nodes": gltf_nodes,
            "meshes": meshes,
            "materials": materials,
            "buffers": [{"byteLength": len(bin_blob)}],
            "bufferViews": [
                {"buffer": 0, "byteOffset": 0, "byteLength": len(pos_bytes), "target": 34962},
                {"buffer": 0, "byteOffset": len(pos_bytes), "byteLength": len(norm_bytes), "target": 34962},
                {"buffer": 0, "byteOffset": len(pos_bytes) + len(norm_bytes), "byteLength": len(idx) * 2, "target": 34963},
            ],
            "accessors": [
                {"bufferView": 0, "componentType": 5126, "count": 24, "type": "VEC3", "min": [-0.5, -0.5, -0.5], "max": [0.5, 0.5, 0.5]},
                {"bufferView": 1, "componentType": 5126, "count": 24, "type": "VEC3"},
                {"bufferView": 2, "componentType": 5123, "count": 36, "type": "SCALAR"},
            ],
        }

        json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
        while len(json_bytes) % 4 != 0:
            json_bytes += b" "

        total_length = 12 + 8 + len(json_bytes) + 8 + len(bin_blob)
        header = struct.pack("<III", 0x46546C67, 2, total_length)  # 'glTF', version 2
        json_chunk = struct.pack("<II", len(json_bytes), 0x4E4F534A) + json_bytes
        bin_chunk = struct.pack("<II", len(bin_blob), 0x004E4942) + bin_blob

        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_bytes(header + json_chunk + bin_chunk)
        return {"path": str(out_path), "nodes": len(gltf_nodes), "bytes": total_length}
