"""Bind an A-pose MakeHuman body to the skeleton the game already animates.

Bone names, order and local axes stay those of the avatar rig (public/avatar-assets), so every clip,
gesture and grip in avatar-motion.js keeps working. Only the joint positions become those of the new body.
"""
import json
import struct
import numpy as np

FIN = {'Index': 2, 'Middle': 3, 'Ring': 4, 'Pinky': 5}
HEADS = {'Body': 'root', 'Hips': 'spine05', 'Abdomen': 'spine04', 'Torso': 'spine03', 'Chest': 'spine02', 'Neck': 'neck01', 'Head': 'head'}
for s in 'LR':
    HEADS |= {f'Shoulder.{s}': f'clavicle.{s}', f'UpperArm.{s}': f'upperarm01.{s}', f'LowerArm.{s}': f'lowerarm01.{s}', f'Wrist.{s}': f'wrist.{s}',
              f'UpperLeg.{s}': f'upperleg01.{s}', f'LowerLeg.{s}': f'lowerleg01.{s}', f'Foot.{s}': f'foot.{s}', f'Toe.{s}': f'toe2-1.{s}',
              **{f'Thumb{i}.{s}': f'finger1-{i}.{s}' for i in (1, 2, 3)}}
    for n, k in FIN.items():
        HEADS |= {f'{n}1.{s}': f'metacarpal{k - 1}.{s}', **{f'{n}{i + 1}.{s}': f'finger{k}-{i}.{s}' for i in (1, 2, 3)}}
# limb bones whose direction must match the rig: (bone, the joint it points at)
AIM = {}
for s in 'LR':
    AIM |= {f'UpperArm.{s}': f'LowerArm.{s}', f'LowerArm.{s}': f'Wrist.{s}', f'Wrist.{s}': f'Middle2.{s}', f'UpperLeg.{s}': f'LowerLeg.{s}', f'LowerLeg.{s}': f'Foot.{s}',
            f'Foot.{s}': f'Toe.{s}', f'Thumb1.{s}': f'Thumb2.{s}', f'Thumb2.{s}': f'Thumb3.{s}', f'Thumb3.{s}': f'finger1-3.{s}'}
    for n, k in FIN.items():
        AIM |= {f'{n}{i}.{s}': f'{n}{i + 1}.{s}' for i in (2, 3)} | {f'{n}4.{s}': f'finger{k}-3.{s}'}


def owner(b):
    """Which rig bone carries the weight of a MakeHuman bone."""
    s = b[-2:] if b[-2:] in ('.L', '.R') else ''
    n = b[:-2] if s else b
    if n in ('root', 'pelvis', 'spine05'): return 'Hips'
    if n == 'spine04': return 'Abdomen'
    if n == 'spine03': return 'Torso'
    if n in ('spine02', 'spine01', 'breast'): return 'Chest'
    if n in ('neck01', 'neck02', 'neck03'): return 'Neck'
    if n in ('clavicle', 'shoulder01'): return 'Shoulder' + s
    if n[:8] == 'upperarm': return 'UpperArm' + s
    if n[:8] == 'lowerarm': return 'LowerArm' + s
    if n == 'wrist': return 'Wrist' + s
    if n[:8] == 'upperleg': return 'UpperLeg' + s
    if n[:8] == 'lowerleg': return 'LowerLeg' + s
    if n == 'foot': return 'Foot' + s
    if n[:3] == 'toe': return 'Toe' + s
    if n[:10] == 'metacarpal': return {v - 1: k for k, v in FIN.items()}[int(n[10])] + '1' + s
    if n[:6] == 'finger':
        f, i = int(n[6]), int(n[8])
        return f'Thumb{i}{s}' if f == 1 else {v: k for k, v in FIN.items()}[f] + str(i + 1) + s
    return 'Head'


def glb(path):
    b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]
    return json.loads(b[20:20 + n]), b[28 + n:]


def accessor(j, b, i):
    a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]
    c = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[a['type']]
    dt = np.dtype({5126: '<f4', 5125: '<u4', 5123: '<u2', 5121: 'u1', 5122: '<i2', 5120: 'i1'}[a['componentType']])
    o, w = v.get('byteOffset', 0) + a.get('byteOffset', 0), dt.itemsize * c
    st = v.get('byteStride', w)
    raw = np.frombuffer(b, 'u1')
    r = np.stack([raw[o + k * st:o + k * st + w] for k in range(a['count'])]).copy().view(dt).astype(float)
    if a.get('normalized'):
        r /= {1: 255 if dt.kind == 'u' else 127, 2: 65535 if dt.kind == 'u' else 32767}[dt.itemsize]
    return np.maximum(r, -1) if a.get('normalized') else r


def q2m(q):
    x, y, z, w = np.asarray(q, float) / np.linalg.norm(q)
    return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                     [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])


def m2q(m):
    from scipy.spatial.transform import Rotation
    return Rotation.from_matrix(m).as_quat()


def swing(a, b):
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b)
    v, c = np.cross(a, b), a @ b
    if c < -.9999:
        return np.diag([-1., -1, 1])
    k = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + k + k @ k / (1 + c)


class Rig:
    def __init__(self, part_glb):
        j, b = glb(part_glb)
        self.j = j
        sk = j['skins'][0]
        ib = accessor(j, b, sk['inverseBindMatrices'])
        self.names, self.par, self.R0 = [], {}, {}
        parent = {c: i for i, n in enumerate(j['nodes']) for c in n.get('children', [])}
        for k, i in enumerate(sk['joints']):
            n = j['nodes'][i]['name']
            m = np.linalg.inv(ib[k].reshape(4, 4).T)[:3, :3]
            u, _, vt = np.linalg.svd(m)
            self.names.append(n); self.R0[n] = u @ vt
            self.par[n] = j['nodes'][parent[i]]['name'] if i in parent else None
        self.par = {k: v if v in self.names else None for k, v in self.par.items()}
        # One hierarchy for every body: feet hang from the shins, toes are added, the knee poles go.
        for s in 'LR':
            self.names = [n for n in self.names if n != f'PT.{s}']
            self.par[f'Foot.{s}'] = f'LowerLeg.{s}'
            self.names.append(f'Toe.{s}'); self.par[f'Toe.{s}'] = f'Foot.{s}'; self.R0[f'Toe.{s}'] = self.R0[f'Foot.{s}']
        order = []
        def put(n):
            if n in order: return
            if self.par[n]: put(self.par[n])
            order.append(n)
        for n in self.names: put(n)
        self.names = order

    def fit(self, base, v, scale, y0):
        """Joint positions and bind rotations for a shaped body v (decimetres)."""
        S = lambda p: (p - np.array([0, y0, 0])) * scale
        P = {n: S(base.bone(v, HEADS[n])[0]) for n in self.names if n in HEADS}
        P['Root'] = np.zeros(3)
        tip = lambda n: P[n] if n in P else S(base.bone(v, n)[1])
        R = {}
        for n in self.names:
            r = self.R0[n]
            if n in AIM:
                d = tip(AIM[n]) - P[n]
                if n[:4] == 'Foot':                  # yaw only: the sole stays level, the ankle height is not part of the pose
                    d = np.array([d[0], r[1, 1] * np.hypot(d[0], d[2]), d[2]])
                r = self._hand(n, tip, P) @ r if n[:5] == 'Wrist' else swing(r[:, 1], d) @ r
            R[n] = r
        for s in 'LR':
            R[f'Toe.{s}'] = R[f'Foot.{s}']
        self.P, self.R = P, R
        return self

    def _hand(self, n, tip, P):
        """Aim the palm with two axes, so the back of the hand faces the same way as in the source rig."""
        s = n[-1]
        a = tip(f'Middle2.{s}') - P[n]; a /= np.linalg.norm(a)
        side = tip(f'Index2.{s}') - tip(f'Pinky2.{s}'); side -= a * (a @ side); side /= np.linalg.norm(side)
        r = self.R0[n]; a0 = r[:, 1]
        s0 = np.array([0, 0, 1.]); s0 = s0 - a0 * (a0 @ s0); s0 /= np.linalg.norm(s0)     # index side points forward in the T pose
        A = np.stack([a, side, np.cross(a, side)], 1); B = np.stack([a0, s0, np.cross(a0, s0)], 1)
        return A @ B.T

    def local(self, n):
        p = self.par[n]
        if not p:
            return self.P[n], np.eye(3) @ self.R[n]
        return self.R[p].T @ (self.P[n] - self.P[p]), self.R[p].T @ self.R[n]

    def weights(self, base, count):
        W = np.zeros((count, len(self.names)))
        ix = {n: i for i, n in enumerate(self.names)}
        for b, w in base.weights.items():
            np.add.at(W[:, ix[owner(b)]], w[:, 0].astype(int), w[:, 1])
        s = W.sum(1, keepdims=True)
        W = np.where(s > 0, W / np.maximum(s, 1e-9), 0)
        W[s[:, 0] == 0, ix['Hips']] = 1
        return W

    def pose(self, rot, body=(0, 0, 0)):
        """World matrices. rot: local rotations {bone: 3x3}, a missing bone keeps the T-pose rest rotation."""
        W = {}
        for n in self.names:
            p = self.par[n]
            m = np.eye(4)
            m[:3, 3] = self.local(n)[0]
            m[:3, :3] = rot[n] if n in rot else (self.R0[p].T @ self.R0[n] if p else self.R0[n])
            if n == 'Body':
                m[:3, 3] = m[:3, 3] + np.asarray(body)
            W[n] = W[p] @ m if p else m
        return W

    def to_glb(self, g):
        """Append the skeleton (rest: T pose) and one skin to a Glb. Returns the skin index."""
        ix, first = {}, len(g.j['nodes'])
        for i, n in enumerate(self.names):
            p = self.par[n]
            r = self.R0[p].T @ self.R0[n] if p else self.R0[n]
            g.j['nodes'].append({'name': n, 'translation': [round(float(x), 6) for x in self.local(n)[0]], 'rotation': [round(float(x), 7) for x in m2q(r)]})
            ix[n] = first + i
            if p: g.j['nodes'][ix[p]].setdefault('children', []).append(ix[n])
        ib = []
        for n in self.names:
            B = np.eye(4); B[:3, :3] = self.R[n]; B[:3, 3] = self.P[n]
            ib.append(np.linalg.inv(B).T.reshape(-1))
        g.j.setdefault('skins', []).append({'joints': [ix[n] for n in self.names], 'skeleton': ix['Root'], 'inverseBindMatrices': g.acc(np.array(ib, 'f4'), 'MAT4')})
        g.j['scenes'][0]['nodes'].append(ix['Root'])
        return len(g.j['skins']) - 1

    @staticmethod
    def top4(W):
        i = np.argsort(-W, 1)[:, :4]
        w = np.take_along_axis(W, i, 1); w /= w.sum(1, keepdims=True)
        q = np.floor(w * 255 + .5).astype(int); q[:, 0] += 255 - q.sum(1)
        return i, q

    def skin(self, v, W, M):
        out = np.zeros_like(v)
        for i, n in enumerate(self.names):
            w = W[:, i]
            k = w > 0
            if not k.any(): continue
            B = np.eye(4); B[:3, :3] = self.R[n]; B[:3, 3] = self.P[n]
            A = M[n] @ np.linalg.inv(B)
            out[k] += w[k, None] * (v[k] @ A[:3, :3].T + A[:3, 3])
        return out


def relax(r, R, curl=(9, 13, 8), more=(0, 3, 5, 8)):
    """Fingers of a hand at rest: each a little more bent towards the little finger. R holds rotations relative to the parent."""
    from scipy.spatial.transform import Rotation
    for s in 'LR':
        across = r.P[f'Index1.{s}'] - r.P[f'Pinky1.{s}']; along = r.P[f'Middle1.{s}'] - r.P[f'Wrist.{s}']; palm = np.cross(across, along) * (1 if s == 'L' else -1); palm /= np.linalg.norm(palm)
        tips = r.P[f'Thumb2.{s}'] - r.P[f'Wrist.{s}']                            # the thumb lies on the palm side
        if tips @ palm < 0: palm = -palm
        for f, m in zip(('Index', 'Middle', 'Ring', 'Pinky'), more):
            for j, c in enumerate(curl, 1):
                k = f'{f}{j}.{s}'
                if k not in r.par: continue
                nxt = f'{f}{j + 1}.{s}'; d = (r.P[nxt] - r.P[k]) if nxt in r.P else r.P[k] - r.P[f'{f}{j - 1}.{s}']; ax = np.cross(d, palm); ax /= np.linalg.norm(ax)
                R[k] = r.R[r.par[k]].T @ Rotation.from_rotvec(ax * np.radians(c + m)).as_matrix() @ r.R[k]
    return R


def clip(path, name):
    """Source clip: {bone: (times, quats)} and translations of Body."""
    j, b = glb(path)
    a = next(x for x in j['animations'] if x['name'] == name)
    out = {}
    for c in a['channels']:
        s = a['samplers'][c['sampler']]; n = j['nodes'][c['target']['node']]['name']
        out[n, c['target']['path']] = (accessor(j, b, s['input'])[:, 0], accessor(j, b, s['output']), s.get('interpolation', 'LINEAR'))
    return out


def sample(cl, t):
    from scipy.spatial.transform import Rotation, Slerp
    R, T = {}, {}
    for (n, p), (tt, v, _) in cl.items():
        u = np.clip(t, tt[0], tt[-1])
        if p == 'rotation':
            R[n] = Rotation.from_quat(v[0]).as_matrix() if len(tt) < 2 else Slerp(tt, Rotation.from_quat(v))(u).as_matrix()
        elif p == 'translation':
            T[n] = np.array([np.interp(u, tt, v[:, i]) for i in range(3)])
    return R, T
