"""Pack the supplied Cielo Vista finished model in architectural coordinates without altering it."""

import json
import struct
import subprocess
import sys
from pathlib import Path

import numpy as np

b = Path(sys.argv[1]).read_bytes()
n = struct.unpack_from("<I", b, 12)[0]
g = json.loads(b[20 : n + 20])
b = memoryview(b)[28 + n :]


def view(i):
    v = g["bufferViews"][i]
    return b[v["byteOffset"] : v["byteOffset"] + v["byteLength"]]


def data(i):
    a = g["accessors"][i]
    return np.frombuffer(
        view(a["bufferView"]),
        {5121: "u1", 5123: "u2", 5125: "u4", 5126: "f4"}[a["componentType"]],
    ).reshape((a["count"], -1))


target = Path("room")
target.mkdir(exist_ok=True)
for i in range(6, 10):
    o = g["images"][g["textures"][i]["source"]]
    subprocess.run(
        ["convert", "-", "-quality", "96", str(target / (str(i) + ".webp"))],
        input=view(o["bufferView"]),
        check=True,
    )
with (target / "vertices.bin").open("wb") as f:
    for node in g["nodes"]:
        name = node["name"]
        for p in g["meshes"][node["mesh"]]["primitives"]:
            a = p["attributes"]
            mesh = g["materials"][p["material"]]
            props = mesh["pbrMetallicRoughness"]
            m = mesh["name"]
            xyz = data(a["POSITION"])
            # Convert from glTF meters to feet. Set the origin at the center of the cabin floor.
            v = xyz[:, [2, 0, 1]] * np.array([-1, -1, 1]) / 0.3048 + [-16.04, 8, 0]
            # Treat glazing as transparent and omit the two unconfirmed heat pump runs.
            if m in ["pane", "screen"] or (
                name == "Service" and m in ["metal", "#d9d7cd"]
            ):
                continue
            if m in ["glow", "B lamp", "K bulb", "bd_lens", "pStepLight", "lv_pearl"]:
                tag = 11
            elif m == "B glass":
                tag = 12
            else:
                tag = props.get("baseColorTexture", {}).get("index", -1) + 20
            rgb = props["baseColorFactor"][:3]
            # Model check paint and Galvalume corrections applied only for rendering.
            if m == "chalk":
                rgb = [0.939, 0.904, 0.858]
            if m in ["metal", "rib"]:
                rgb = [0.78, 0.795, 0.807]
            if m == "sand":
                rgb = [0.90, 0.771, 0.681]
            if m == "dove":
                rgb = [0.9, 0.89, 0.84]
            ids = data(p["indices"]).reshape((-1, 3))
            uv = data(a["TEXCOORD_0"]) if "TEXCOORD_0" in a else np.zeros((len(v), 2))
            u = np.concatenate((v, uv), axis=1)[ids]
            header = np.tile([tag, *rgb], (len(ids), 1))
            np.concatenate((header, u.reshape((-1, 15))), axis=1).astype("f4").tofile(f)
