"""Read the original Cielo Vista model and stream its individual solids to compact.mjs.

The generated geometry can run independently of Python and the large design source.
Requires NumPy and SciPy for welding duplicate points and identifying individual parts.
"""
import json
import struct
import sys
from pathlib import Path

import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

source = Path(sys.argv[1]).read_bytes()
length = struct.unpack_from('<I', source, 12)[0]
design = json.loads(source[20:20 + length])
blob = source[28 + length:]
fields = {node['mesh']: node['name'] for node in design['nodes']}
exterior = {'East', 'West', 'North', 'South'}
finishes = {
    'metal': '#e4e8eb', 'roof': '#d8dde1', 'rib': '#c6ced2',
    'chalk': '#fff9ec', 'trim': '#fffaf2', 'sand': '#f3e4d2',
    'fascia': '#815743', '#604438': '#e4e8eb', 'pine': 'pine',
    'pane': 'glass', 'B glass': 'glass',
    **dict.fromkeys(('glow', 'pStepLight', 'B lamp', 'bd_lens', 'lv_lens', 'K bulb'), 'light'),
}


def read_accessor(index):
    accessor = design['accessors'][index]
    view = design['bufferViews'][accessor['bufferView']]
    dtype = {5126: '<f4', 5125: '<u4', 5123: '<u2', 5121: 'u1'}[accessor['componentType']]
    count = accessor['count'] * {'VEC2': 2, 'VEC3': 3, 'SCALAR': 1}[accessor['type']]
    offset = view.get('byteOffset', 0) + accessor.get('byteOffset', 0)
    return np.frombuffer(blob, dtype, count, offset)


def components(mesh):
    for primitive in mesh['primitives']:
        material = design['materials'][primitive['material']]
        rgb = material['pbrMetallicRoughness']['baseColorFactor'][:3]
        color = '#' + ''.join('%02x' % round(255 * c**(1/2.2)) for c in rgb)
        x, y, z = read_accessor(primitive['attributes']['POSITION']).reshape(-1, 3).T.astype(float) / .3048
        # GLB metres to viewer feet, with positive axes north, west and up.
        points = np.stack((-z - 16.04, 8 - x, y + 2.8), axis=1).round(5)
        vertices, remap = np.unique(points, return_inverse=True, axis=0)
        faces = remap.flatten()[read_accessor(primitive['indices']).reshape(-1, 3)]
        a, b = faces.ravel(), faces[:, [1, 2, 0]].ravel()
        graph = coo_matrix((np.ones(len(a)), (a, b)), shape=(len(vertices), len(vertices)))
        count, part = connected_components(graph, directed=False)
        indices = part[faces[:, 0]]
        for i in range(count):
            triangles = faces[indices == i]
            if len(triangles):
                unique, local = np.unique(triangles, return_inverse=True)
                yield material['name'], color, vertices[unique], local.reshape(-1, 3)


def assembly(group, name):
    if group in ('Foundation', 'Floor', 'Porch'):
        return 'base'
    if group in ('Service', 'Court'):
        return 'scene'
    if group in ('Roof', 'Overhead', 'Pendant'):
        return 'roof'
    if group == 'Door' or name in ('vinyl', 'pane', 'frame'):
        return 'frame'
    return 'shell' if group in exterior or group == 'Dividers' else 'inside'


for i, mesh in enumerate(design['meshes']):
    group = fields[i]
    for name, color, v, f in components(mesh):
        if name == 'pFastener' or (group in exterior and len(f) == 20 and name == 'steel'):
            continue
        # The service check identifies these two disconnected line cover materials.
        if group == 'Service' and name in ('metal', '#aeaa9d'):
            continue
        # The wall prints are reconstructed directly from the embedded artwork.
        if name in ('lv_Mural', 'bd_Mural', 'lv_FirstLight', 'Ocotillo at Dusk'):
            continue
        layer = assembly(group, name)
        tint = finishes.get(name, color)
        lo, hi = v.min(0), v.max(0)
        # Reduce simple square stock to its flat bounding planes, keeping angled
        # members, window openings, and all irregular fixtures in their source form.
        stock = (len(v), len(f)) in ((8, 12), (56, 108))
        if stock and ((v-lo < 1e-5).sum(0) >= 4).all() and ((hi-v < 1e-5).sum(0) >= 4).all():
            print(json.dumps([tint, layer, [*lo, *hi]]))
        else:
            print(json.dumps([tint, layer, v.flatten().tolist(), f.flatten().tolist()]))
