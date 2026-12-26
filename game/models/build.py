"""Turn the Sculta scenes into one flat-shaded vertex file for the game.
Vertex: position, normal, colour (9 x f32) and light group (f32; -1 = never lit).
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

def verts(tri, col, group):
    n = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]); l = np.linalg.norm(n, axis=1); tri = tri[l > 1e-9]; n = n[l > 1e-9] / l[l > 1e-9][:, None]
    v = np.zeros((len(tri) * 3, 10), np.float32); v[:, :3] = tri.reshape(-1, 3); v[:, 3:6] = np.repeat(n, 3, 0); v[:, 6:9] = col; v[:, 9] = group
    return v

campus = load('campus'); solid, glass = [], []
for name, mat, col, tri in campus:
    m = re.search(r'_g(\d+)$', mat)
    (glass if mat == 'glass' else solid).append(verts(tri, col, int(m[1]) if m else -1))
stones = [verts(t, c, -1) for _, _, c, t in sorted(load('stones'), key=lambda p: p[0])]
assert len(stones) == 11, len(stones)
chunks = [np.concatenate(solid), np.concatenate(glass)] + stones
with open(f'{here}/../src/models.bin', 'wb') as f:
    f.write(struct.pack('<13I', *[len(c) for c in chunks]))
    for c in chunks: f.write(c.astype('<f4').tobytes())
print('vertices', [len(c) for c in chunks], 'bytes', os.path.getsize(f'{here}/../src/models.bin'))
