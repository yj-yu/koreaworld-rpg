"""MakeHuman (CC0 assets) mesh maths used to build KO-OP people.

Reads the unpacked MakeHuman data folder (base mesh, targets, rigs, clothes) and
returns plain numpy arrays. Nothing here is copied into the game as is: build_people.py
shapes invented faces and bodies with it and bakes compact files.
"""
import json
import os
import numpy as np

DATA = os.environ.get('MH_DATA', '')


class Base:
    def __init__(self, data=None):
        self.dir = data or DATA
        b = np.load(f'{self.dir}/3dobjs/base.npz', allow_pickle=True)
        self.v0 = b['coord'].astype(np.float64)
        self.uv = b['texco'].astype(np.float64)
        self.f, self.fuv, self.group = b['fvert'].astype(int), b['fuvs'].astype(int), b['group']
        names = b['fgstr'].tobytes().decode('latin1')
        ix = list(b['fgidx']) + [len(names)]
        self.groups = [names[ix[i]:ix[i + 1]].strip('\0') for i in range(len(ix) - 1)]
        self.t = np.load(f'{self.dir}/targets.npz', allow_pickle=True)
        self.keys = {k[:-6] for k in self.t.keys() if k.endswith('.index')}
        w = json.load(open(f'{self.dir}/rigs/default_weights.mhw'))['weights']
        self.weights = {k: np.array(v, dtype=np.float64) for k, v in w.items() if len(v)}
        self.rig = json.load(open(f'{self.dir}/rigs/default.mhskel'))

    def add(self, v, name, k):
        """Add a target. `name` is relative to targets/, a missing one is an error."""
        if not k:
            return
        key = f'targets/{name}'
        if key not in self.keys:
            raise KeyError(key)
        v[self.t[key + '.index'].astype(int)] += self.t[key + '.vector'].astype(np.float64) * 1e-3 * k

    def shape(self, sex, ages, muscle=.5, weight=.5, height=.5, ideal=.5, detail=None, race=None):
        """ages: {'child'|'young'|'old': weight}. muscle, weight, height, ideal run 0..1 (.5 average)."""
        v = self.v0.copy()
        tri = lambda x, lo, mid, hi: {lo: max(0, 1 - 2 * x), mid: 1 - abs(2 * x - 1), hi: max(0, 2 * x - 1)}
        mus = tri(muscle, 'minmuscle', 'averagemuscle', 'maxmuscle')
        wei = tri(weight, 'minweight', 'averageweight', 'maxweight')
        for age, wa in ages.items():
            for rc, wr in (race or {'asian': 1}).items():
                self.add(v, f'macrodetails/{rc}-{sex}-{age}', wa * wr)
            for m, wm in mus.items():
                for w, ww in wei.items():
                    k = wa * wm * ww
                    if k < 1e-6:
                        continue
                    self.add(v, f'macrodetails/universal-{sex}-{age}-{m}-{w}', k)
                    if height != .5:
                        self.add(v, f"macrodetails/height/{sex}-{age}-{m}-{w}-{'max' if height > .5 else 'min'}height", k * abs(2 * height - 1))
                    if ideal != .5:
                        self.add(v, f"macrodetails/proportions/{sex}-{age}-{m}-{w}-{'ideal' if ideal > .5 else 'uncommon'}proportions", k * abs(2 * ideal - 1))
        for name, k in (detail or {}).items():
            # 'nose/nose-width1|less|more': signed pair, otherwise a plain target
            if '|' in name:
                n, lo, hi = name.split('|')
                self.add(v, f"{n}-{hi if k > 0 else lo}", abs(k))
            else:
                self.add(v, name, k)
        return v

    def joint(self, v, name):
        return v[np.array(self.rig['joints'][name])].mean(0)

    def bone(self, v, name):
        b = self.rig['bones'][name]
        return self.joint(v, b['head']), self.joint(v, b['tail'])

    def body_faces(self):
        g = [i for i, n in enumerate(self.groups) if n == 'body']
        m = np.isin(self.group, g)
        return self.f[m], self.fuv[m]


class Proxy:
    """A garment, hair, eye or shoe mesh bound to the base mesh (.mhclo)."""

    def __init__(self, base, path, mesh=None):
        d = np.load(path + '.npz', allow_pickle=True) if mesh is None else None
        self.path = path
        self.uv, self.f, self.fuv = mesh or (d['texco'].astype(np.float64), d['fvert'].astype(int), d['fuvs'].astype(int))
        self.vi, self.vw, self.off, self.scale, self.dele = [], [], [], {}, []
        mode = None
        for ln in open(path + '.mhclo'):
            p = ln.split()
            if not p or p[0][0] == '#':
                continue
            if p[0] in ('x_scale', 'y_scale', 'z_scale'):
                self.scale['xyz'.index(p[0][0])] = (int(p[1]), int(p[2]), float(p[3]))
            elif p[0] == 'verts':
                mode = 'v'
            elif p[0] == 'delete_verts':
                mode = 'd'
            elif p[0][0].isdigit() and mode == 'v':
                if len(p) == 1:
                    self.vi.append([int(p[0])] * 3); self.vw.append([1, 0, 0]); self.off.append([0, 0, 0])
                else:
                    self.vi.append([int(x) for x in p[:3]]); self.vw.append([float(x) for x in p[3:6]]); self.off.append([float(x) for x in p[6:9]])
            elif p[0][0].isdigit() and mode == 'd':
                i = 0
                while i < len(p):
                    if i + 2 < len(p) and p[i + 1] == '-':
                        self.dele += range(int(p[i]), int(p[i + 2]) + 1); i += 3
                    else:
                        self.dele.append(int(p[i])); i += 1
        self.vi, self.vw, self.off = np.array(self.vi), np.array(self.vw), np.array(self.off)

    def fit(self, v):
        s = np.ones(3)
        for ax, (a, b, d) in self.scale.items():
            s[ax] = abs(v[a, ax] - v[b, ax]) / d
        return (v[self.vi] * self.vw[..., None]).sum(1) + self.off * s

    def bind(self, W):
        """Skin weights carried over from the base mesh."""
        w = (W[self.vi] * np.clip(self.vw, 0, None)[..., None]).sum(1)
        return w / np.maximum(w.sum(1, keepdims=True), 1e-9)


def tris(f, fuv):
    """Quads (a repeated last corner marks a triangle) to triangles."""
    q = f[:, 3] != f[:, 0]
    q &= f[:, 3] != f[:, 2]
    a = np.concatenate([f[:, [0, 1, 2]], f[q][:, [0, 2, 3]]])
    b = np.concatenate([fuv[:, [0, 1, 2]], fuv[q][:, [0, 2, 3]]])
    return a, b


def weld(v, uv, t, tuv, extra=()):
    """Split vertices only where the UV differs. Returns arrays ready for a GPU mesh."""
    key = t.reshape(-1).astype(np.int64) * 1000003 + tuv.reshape(-1)
    _, first, inv = np.unique(key, return_index=True, return_inverse=True)
    vi, ti = t.reshape(-1)[first], tuv.reshape(-1)[first]
    return v[vi], uv[ti], inv.reshape(-1, 3), vi, [e[vi] for e in extra]


def normals(v, t):
    n = np.zeros_like(v)
    fn = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]])
    for i in range(3):
        np.add.at(n, t[:, i], fn)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)


class Glb:
    """Small GLB writer: float positions, normals, UVs, optional skin, external texture names in extras."""

    def __init__(self):
        self.j = {'asset': {'version': '2.0', 'generator': 'KO-OP scripts/people'}, 'scene': 0, 'scenes': [{'nodes': []}],
                  'nodes': [], 'meshes': [], 'materials': [], 'accessors': [], 'bufferViews': [], 'buffers': []}
        self.b = bytearray()

    def acc(self, a, typ, target=None, norm=False):
        ct = {'f': 5126, 'H': 5123, 'I': 5125, 'B': 5121, 'b': 5120, 'h': 5122}[a.dtype.char if a.dtype.char != 'L' else 'I']
        while len(self.b) % 4:
            self.b.append(0)
        view = {'buffer': 0, 'byteOffset': len(self.b), 'byteLength': a.nbytes}
        if target:
            view['target'] = target
        self.b += a.tobytes()
        self.j['bufferViews'].append(view)
        n = a.shape[0] if typ != 'SCALAR' else a.size
        o = {'bufferView': len(self.j['bufferViews']) - 1, 'componentType': ct, 'count': int(n), 'type': typ}
        if norm:
            o['normalized'] = True
        if typ == 'VEC3' and ct == 5126:
            o['min'], o['max'] = [float(x) for x in a.min(0)], [float(x) for x in a.max(0)]
        self.j['accessors'].append(o)
        return len(self.j['accessors']) - 1

    def mesh(self, name, v, t, uv=None, n=None, material=None, extras=None, joints=None, weights=None):
        A = {'POSITION': self.acc(v.astype('f4'), 'VEC3', 34962), 'NORMAL': self.acc((normals(v, t) if n is None else n).astype('f4'), 'VEC3', 34962)}
        if uv is not None:
            A['TEXCOORD_0'] = self.acc(np.stack([uv[:, 0], 1 - uv[:, 1]], 1).astype('f4'), 'VEC2', 34962)
        if joints is not None:
            A['JOINTS_0'] = self.acc(joints.astype('u1'), 'VEC4', 34962)
            A['WEIGHTS_0'] = self.acc(weights.astype('u1'), 'VEC4', 34962, True)
        self.j['materials'].append({'name': material or name, 'extras': extras or {}, 'doubleSided': bool((extras or {}).get('two'))})
        ix = self.acc(t.astype('u2' if len(v) < 65536 else 'u4').reshape(-1), 'SCALAR', 34963)
        self.j['meshes'].append({'name': name, 'primitives': [{'attributes': A, 'indices': ix, 'material': len(self.j['materials']) - 1}]})
        self.j['nodes'].append({'name': name, 'mesh': len(self.j['meshes']) - 1})
        self.j['scenes'][0]['nodes'].append(len(self.j['nodes']) - 1)
        return self.j['nodes'][-1]

    def save(self, path):
        import struct
        while len(self.b) % 4:
            self.b.append(0)
        self.j['buffers'] = [{'byteLength': len(self.b)}]
        s = json.dumps({k: v for k, v in self.j.items() if v != []}, separators=(',', ':')).encode()
        s += b' ' * (-len(s) % 4)
        with open(path, 'wb') as f:
            f.write(struct.pack('<III', 0x46546C67, 2, 28 + len(s) + len(self.b)) + struct.pack('<II', len(s), 0x4E4F534A) + s + struct.pack('<II', len(self.b), 0x004E4942) + self.b)
