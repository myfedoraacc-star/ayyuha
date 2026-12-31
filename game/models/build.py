"""Turn the Sculta scenes into one vertex file for the game.
Vertex, 16 bytes: position (3 x i16, 40 m = 32767, 2 spare), normal and surface kind (4 x i8),
colour and light group (4 x u8; group 255 = never lit, 250 = takes the coat colour).
Usage: python3 build.py <path to sculta cli>"""
import json, re, struct, subprocess, sys, tempfile, os
import numpy as np
here = os.path.dirname(os.path.abspath(__file__)); cli = sys.argv[1]
SIZE = {5121: np.uint8, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}; N = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}

def load(name):
    out = os.path.join(tempfile.mkdtemp(), name + '.glb')
    r = subprocess.run([cli, 'eval', '--strict', '--scene', '--out', out, '--render', f'/tmp/{name}.png', '--view', 'front', '--size', '900', f'{here}/{name}.sculta'], capture_output=True, text=True)
    if r.returncode: sys.exit(r.stdout[-1500:] + r.stderr)
    b = open(out, 'rb').read(); jl = struct.unpack('<I', b[12:16])[0]; g = json.loads(b[20:20 + jl]); data = b[28 + jl:]
    def acc(i):
        a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]; t = SIZE[a['componentType']]; n = N[a['type']]
        assert v.get('byteStride', 0) in (0, n * t().itemsize)
        return np.frombuffer(data, t, a['count'] * n, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, n)
    parts = []
    def walk(i, m):
        n = g['nodes'][i]; l = np.eye(4)
        if 'matrix' in n: l = np.array(n['matrix']).reshape(4, 4).T
        else:
            if 'rotation' in n:
                x, y, z, w = n['rotation']; l[:3, :3] = [[1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)], [2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w)], [2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)]]
            l[:3, :3] = l[:3, :3] * np.array(n.get('scale', [1, 1, 1])); l[:3, 3] = n.get('translation', [0, 0, 0])
        m = m @ l
        if 'mesh' in n:
            for p in g['meshes'][n['mesh']]['primitives']:
                pos = acc(p['attributes']['POSITION']).astype(float); idx = acc(p['indices']).ravel()
                tri = ((m[:3, :3] @ pos[idx].T).T + m[:3, 3]).reshape(-1, 3, 3)
                mat = g['materials'][p['material']] if 'material' in p else {'name': '', 'pbrMetallicRoughness': {}}
                parts.append((n.get('name', ''), mat.get('name', ''), mat['pbrMetallicRoughness'].get('baseColorFactor', [1, 1, 1, 1])[:3], tri))
        for c in n.get('children', []): walk(c, m)
    for r in g['scenes'][g.get('scene', 0)]['nodes']: walk(r, np.eye(4))
    return parts

# Neighbouring faces share a normal when they meet at less than this angle, so round things look round and edges stay sharp.
def crease(mat): return 0 if mat == '' else 13 if 'canopy' in mat else 80 if re.match('coat|skin|hair|jeans|shoe|scarf|cloth|leaf|bark|flame|peel', mat) else 47
def smooth(tri, n, area, limit):
    if not limit: return np.repeat(n, 3, 0)
    _, key = np.unique(np.round(tri.reshape(-1, 3) * 2000).astype(int), axis=0, return_inverse=True); key = key.ravel()
    order = np.argsort(key, kind='stable'); start = np.flatnonzero(np.r_[True, np.diff(key[order]) > 0]); out = np.repeat(n, 3, 0); least = np.cos(np.radians(limit))
    for g in np.split(order, start[1:]):
        f = g // 3; near = n[f] @ n[f].T > least; v = near @ (n[f] * area[f, None]); out[g] = v / np.maximum(np.linalg.norm(v, axis=1), 1e-9)[:, None]
    return out

KINDS = np.dtype([('p', '<i2', 4), ('n', 'i1', 4), ('c', 'u1', 4)])
def verts(tri, col, mat):
    n = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]); l = np.linalg.norm(n, axis=1); ok = l > 1e-9; tri = tri[ok]; n = n[ok] / l[ok][:, None]
    g, k = re.search(r'_g(\d+)$', mat), re.search(r'_k(\d+)(_|$)', mat)
    v = np.zeros(len(tri) * 3, KINDS); p = tri.reshape(-1, 3) / 40 * 32767
    assert abs(p).max() < 32767, mat
    v['p'][:, :3] = np.round(p); v['n'][:, :3] = np.round(smooth(tri, n, l[ok], crease(mat)) * 127); v['n'][:, 3] = int(k[1]) if k else 0
    v['c'][:, :3] = np.round(np.array(col) * 255); v['c'][:, 3] = int(g[1]) if g else 255
    return v

campus = load('campus'); solid, glass = [], []
for name, mat, col, tri in campus: (glass if mat == 'glass' else solid).append(verts(tri, col, mat))
stones = [verts(t, c, '') for _, _, c, t in sorted(load('stones'), key=lambda p: p[0])]
assert len(stones) == 21, len(stones)
props = {}
for name, mat, col, tri in load('props'): props.setdefault(name[:3], []).append(verts(tri, col, mat))
assert sorted(props) == [f'p{i:02}' for i in range(len(props))], sorted(props)
hall, moving = [], {}
for name, mat, col, tri in load('museum'): (hall if name.startswith('hall') else moving.setdefault(name[:3], [])).append(verts(tri, col, mat))
assert sorted(moving) == [f'q{i:02}' for i in range(13)], sorted(moving)
office, things = [], {}
for name, mat, col, tri in load('office'): (office if name.startswith('office') else things.setdefault(name[:3], [])).append(verts(tri, col, mat))
assert sorted(things) == [f'o{i:02}' for i in range(17)], sorted(things)
# Order: campus, dome, stones, campus props, museum parts, museum hall, office parts, office.
chunks = [np.concatenate(solid), np.concatenate(glass)] + stones + [np.concatenate(props[k]) for k in sorted(props)] + [np.concatenate(moving[k]) for k in sorted(moving)] + [np.concatenate(hall)] + [np.concatenate(things[k]) for k in sorted(things)] + [np.concatenate(office)]
with open(f'{here}/../src/models.bin', 'wb') as f:
    f.write(struct.pack(f'<{len(chunks) + 1}I', len(chunks), *[len(c) for c in chunks]))
    for c in chunks: f.write(c.tobytes())
print('vertices', [len(c) for c in chunks], 'bytes', os.path.getsize(f'{here}/../src/models.bin'))
