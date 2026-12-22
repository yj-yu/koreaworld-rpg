"""The body everybody shares: one mesh for women and one for men, plus the changes that make each person different.

All changes are plain differences of points, so the game can add them up: build, height, age, face features and
expressions. Clothes and hair hang on the same points and follow by themselves.
"""
import numpy as np
from scipy.spatial import cKDTree
import mh
import rig
import teeth
from garment import cast

BODY = 13380                       # MakeHuman body points; the rest of the base mesh is helpers
EYES = 'eyes/high-poly/high-poly'
EYE_R = .0135                      # half the width (metres) of the square that the eye texture covers
LASH_ROW = {'upper': (.8795, .9565), 'lower': (.9615, .9995)}          # where the lashes lie in the hair texture, see face.hairs()


def both(d):
    """'eyes/*eye-scale' means the left and the right one."""
    o = {}
    for k, v in d.items():
        for s in ('l-', 'r-') if '/*' in k else ('',): o[k.replace('*', s)] = v
    return o


def spec(base, **change):
    o = {**base, 'detail': dict(base['detail'])}
    for k, v in change.items():
        if k == 'detail': o['detail'].update(both(v))
        else: o[k] = v
    return o


class Patch:
    """A small sheet that rides on the skin (brows, lashes): each point keeps its place in the frame of one skin triangle,
    so lashes swing down with a closing lid. Grid of rows x columns, texture row 0 at the first row."""

    def __init__(self, v, t, root, away, uv, grids):
        """root: points on or near the skin. away: offset of each point from its root. grids: (first point, rows, columns, flip)."""
        d, i = cKDTree(v[t].mean(1)).query(root, 12); self.uv = uv; best = None
        for k in range(12):                                             # the closest of a few near triangles
            b, h = self.inside(v[t[i[:, k]]], root); best = (h, i[:, k], b) if best is None else (np.minimum(h, best[0]), np.where(h < best[0], i[:, k], best[1]), np.where((h < best[0])[:, None], b, best[2]))
        self.vi, self.vw = t[best[1]], best[2]; q = v[self.vi]; o = root + away - (q * self.vw[..., None]).sum(1); self.off = np.einsum('nij,nj->ni', self.frames(q), o); f = []
        for at, r, c, flip in grids:
            a = at + np.arange(r * c).reshape(r, c); x = np.stack([a[:-1, :-1], a[1:, :-1], a[1:, 1:], a[:-1, 1:]], -1).reshape(-1, 4); f.append(x[:, ::-1] if flip else x)
        self.f = self.fuv = np.vstack(f)

    @staticmethod
    def inside(q, p):
        """Barycentric weights of the nearest point of each triangle (clamped) and how far it is."""
        a, b, c = q[:, 1] - q[:, 0], q[:, 2] - q[:, 0], p - q[:, 0]; aa, bb, ab, ca, cb = (a * a).sum(1), (b * b).sum(1), (a * b).sum(1), (c * a).sum(1), (c * b).sum(1); d = np.maximum(aa * bb - ab * ab, 1e-14)
        w = np.stack([(bb * ca - ab * cb) / d, (aa * cb - ab * ca) / d], 1); w = np.c_[1 - w.sum(1), w].clip(0, 1); w /= w.sum(1, keepdims=True); return w, np.linalg.norm((q * w[..., None]).sum(1) - p, axis=1)

    @staticmethod
    def frames(q):
        x = q[:, 1] - q[:, 0]; n = np.cross(x, q[:, 2] - q[:, 0]); x, n = x / np.maximum(np.linalg.norm(x, axis=1, keepdims=True), 1e-9), n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9); return np.stack([x, np.cross(n, x), n], 1)

    def fit(self, v): q = v[self.vi]; return (q * self.vw[..., None]).sum(1) + np.einsum('nij,ni->nj', self.frames(q), self.off)

    def bind(self, W): return (W[self.vi] * self.vw[..., None]).sum(1)


class Lashes(Patch):
    """The skin triangles along a closing lid turn unevenly. Neighbouring lashes share their turn, so they stay combed."""

    def __init__(self, v, t, root, away, uv, grids): self.grids = grids; super().__init__(v, t, root, away, uv, grids)

    def fit(self, v):
        from scipy.ndimage import gaussian_filter1d as even
        q = v[self.vi]; at = (q * self.vw[..., None]).sum(1); d = np.einsum('nij,ni->nj', self.frames(q), self.off); size = np.linalg.norm(self.off, axis=1, keepdims=True)
        for a, r, c, _ in self.grids:
            k = slice(a, a + r * c); x = even(d[k].reshape(r, c, 3), 3., axis=1, mode='nearest').reshape(-1, 3); d[k] = x / np.maximum(np.linalg.norm(x, axis=1, keepdims=True), 1e-9) * size[k]
        return at + d


def rim(v, t, c, ball, angles):
    """Edge of the open eye seen from the front, at some angles (0 outer corner, 90 top). c: centre of the opening, ball: half sizes of the eyeball."""
    out = np.zeros((len(angles), 3)); r = np.arange(0, .30, .002)
    for i, a in enumerate(np.radians(angles)):
        p = c + np.stack([np.cos(a) * r, np.sin(a) * r * .45, np.full(len(r), 1.)], 1); d = cast(p, np.tile([0, 0, -1.], (len(p), 1)), v, t, 2.)[0]; z = p[:, 2] - d; q = 1 - (((p - c)[:, :2] / ball[:2]) ** 2).sum(1); k = np.argmax((d < 2) & (z > c[2] - ball[2] + .08 + np.where(q > 0, np.sqrt(np.maximum(q, 0)) * ball[2], -1) - .02)); out[i] = [p[k, 0], p[k, 1], z[k]]
    s = lambda x: np.apply_along_axis(lambda y: np.convolve(np.pad(y, 1, 'edge'), [.25, .5, .25], 'valid'), 0, x); return s(s(out))


def brow_patch(v, t, eye, at=.185, tall=.17, cols=17, rows=6):
    """Sheet above each eye, cast onto the forehead. The brow itself is painted, so its style is a choice in the game. Units: decimetres."""
    P, U, G = [], [], []
    for side in (1, -1):
        u, w = np.meshgrid(np.linspace(0, 1, cols), np.linspace(0, 1, rows)); x = .085 + u * .47; y = eye[1] + at + tall * (.5 - w) - .02 * np.clip(u - .6, 0, 1) ; o = np.stack([x * 1.25 * side, y, np.full(x.shape, eye[2] + .9)], -1).reshape(-1, 3)
        d = np.stack([-.25 * x * side, 0 * x, -(x * 0 + .9)], -1).reshape(-1, 3); d /= np.linalg.norm(d, axis=1, keepdims=True); h, k = cast(o, d, v, t, 2.); q = v[t[k]]; n = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]); n /= np.linalg.norm(n, axis=1, keepdims=True)
        G.append((len(np.vstack(P)) if P else 0, rows, cols, side < 0)); P.append(np.c_[o + d * h[:, None], n * .004]); U.append(np.stack([u, 1 - w], -1).reshape(-1, 2))
    P = np.vstack(P); return Patch(v, t, P[:, :3], P[:, 3:], np.vstack(U), G)


def lash_patch(v, t, centre, ball, long=.062, cols=25):
    """Upper and lower lashes, three rows each. The first rows run along the lids and tell the game where the eye opens."""
    R, A, U, G = [], [], [], []
    for side in (1, -1):
        m = [side, 1, 1]; tm = t if side > 0 else t[:, ::-1]
        for part, ang in (('upper', np.linspace(160, 8, cols)), ('lower', np.linspace(-150, -14, cols))):
            r = rim(v * m, tm, centre, ball, ang); u = np.linspace(0, 1, cols); lean = (r[:, 0] - centre[0]) / .13; up = part == 'upper'; size = long * (np.interp(u, [0, .15, .75, 1], [.45, .75, 1, .8]) if up else .42 * np.interp(u, [0, .3, .8, 1], [.3, .7, 1, .8]))
            for w, f, h in ((0, .0, .0), (.5, .46, .06), (1, .74, .5)) if up else ((0, 0, 0), (.5, .42, -.24), (1, .72, -.62)):
                R.append(r * m); A.append(np.stack([lean * w * .42 * size, h * size, f * size], 1) * m); lo, hi = LASH_ROW[part]; U.append(np.stack([u, np.full(cols, 1 - (hi + (lo - hi) * w))], 1))
            G.append(((len(R) - 3) * cols, 3, cols, (side > 0) == up))
    return Lashes(v, t, np.vstack(R), np.vstack(A), np.vstack(U), G)


class Figure:
    """Reference body of one sex, in metres, feet on the ground, in the pose the skeleton is bound in."""

    def __init__(self, base, home, ref, part):
        self.base, self.ref, self.sex = base, ref, ref['sex'][0]; self.rig = rig.Rig(part); self.raw = base.shape(**ref); self.y0 = self.raw[:BODY, 1].min()
        f, fu = base.body_faces(); t, tu = mh.tris(f, fu); k = t.max(1) < BODY; t, tu = t[k], tu[k]; ball = mh.Proxy(base, f'{home}/{EYES}'); one = ball.fit(self.raw); one = one[one[:, 0] > 0]
        eye = (one.min(0) + one.max(0)) / 2; half = (one.max(0) - one.min(0)) / 2 * [1, 1, 2]; mid = eye * [1, 1, 1]; mid[2] = one[:, 2].max() - .08                    # of the left eyeball
        near = (abs(self.raw[t].mean(1) - eye) < [1.2, .6, .9]).all(1) | (abs(self.raw[t].mean(1) * [-1, 1, 1] - eye) < [1.2, .6, .9]).all(1); self.near = t[near]
        self.proxies = [('eyes', ball), ('lashes', lash_patch(self.raw, self.near, mid, half, .064 if self.sex == 'f' else .054)), ('brows', brow_patch(self.raw, self.near, eye)), ('teeth', teeth.Mouth(base, self.raw, self.rig.names.index('Head')))]          # new parts go last: the game counts from the end
        self.v = self.points(self.raw); self.rig.fit(base, self.raw, .1, self.y0)
        W = self.rig.weights(base, len(self.raw)); self.W = np.vstack([W[:BODY]] + [p.bind(W) for _, p in self.proxies])
        self.tris = {'skin': (t, tu, base.uv)}; at = BODY
        for n, p in self.proxies:
            fa, fb, uv = p.f, p.fuv, p.uv
            if n == 'eyes':                                                 # the clear shell is drawn by the eye shader; the texture lies flat on the front of the ball
                c = p.uv[fb].mean(1); k = ~((c[:, 0] > .86) & (c[:, 1] < .14)); fa = fb = fa[k]; q = self.v[at:at + len(p.vi)]; uv = np.zeros((len(q), 2))
                for side in (1, -1): k = q[:, 0] * side > 0; uv[k] = .5 + (q[k, :2] - (q[k, :2].min(0) + q[k, :2].max(0)) / 2) / (2 * EYE_R)
            a, b = mh.tris(fa, fb)
            self.tris[n] = (a + at, b, uv); at += len(p.vi)
        self.n = mh.normals(self.v, np.vstack([t for t, _, _ in self.tris.values()]))
        eyes = np.array([self.place(base.joint(self.raw, f'eye.{s}____head')) for s in 'LR']); self.eyes = eyes[np.argsort(-eyes[:, 0])]

    def place(self, p): return (p - [0, self.y0, 0]) * .1

    def points(self, raw, y0=None):
        y0 = raw[:BODY, 1].min() if y0 is None else y0
        return (np.vstack([raw[:BODY]] + [p.fit(raw) for _, p in self.proxies]) - [0, y0, 0]) * .1

    def joints(self, raw, y0):
        """Every joint, then the ends of the last finger bones, which only give those bones a direction."""
        S = lambda p: (p - [0, y0, 0]) * .1
        P = [S(self.base.bone(raw, rig.HEADS[n])[0]) if n in rig.HEADS else np.zeros(3) for n in self.rig.names]
        return np.array(P + [S(self.base.bone(raw, k)[1]) for k in self.tips()])

    @staticmethod
    def tips(): return [f'finger{k}-3.{s}' for s in 'LR' for k in range(1, 6)]

    def change(self, other):
        """Differences (points, joints) between another body and the reference."""
        raw = self.base.shape(**other); y0 = raw[:BODY, 1].min()
        return self.points(raw, y0) - self.v, self.joints(raw, y0) - self.joints(self.raw, self.y0)

    def vault(self, v, top, wide, back):
        """Grow the skull to a measured size and leave the face as it is. Metres: top and back from the middle of the eyes, wide from side to side."""
        S = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); e = self.eyes[0]; x, y, z = v[:, 0], v[:, 1] - e[1], v[:, 2] - e[2]; b = slice(0, BODY); o = np.zeros(v.shape)
        head = S(-.075, -.015, y); start = .035; now = y[b].max(); o[:, 1] = np.maximum(y - start, 0) ** 1.1 * (top - now) / (now - start) ** 1.1          # the crown rises, the brow stays
        side = S(-.005, -.06, z) * S(-.04, .06, y); o[:, 0] = x * (wide / np.ptp(x[b][(y[b] > .03) & (y[b] < .07)]) - 1) * side          # widest above the ears, not at them
        ear = -.085; far = z[b][y[b] > .0].min(); o[:, 2] = np.minimum(z - ear, 0) * ((-back - ear) / (far - ear) - 1) * head
        return o

    def slim(self, v, cheek, jaw, chin=0.):
        """Bring the sides of the face in and leave eyes, nose and mouth as they are. Metres on each side: at the cheekbones and at the jaw; chin: how much lower it ends."""
        S = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); e = self.eyes[0]; x, y, z = v[:, 0], v[:, 1] - e[1], v[:, 2] - e[2]; o = np.zeros(v.shape)
        far = S(.022, .062, abs(x)); at = np.interp(y, [-.125, -.095, -.070, -.030, .010, .045], [0, .75, 1, 0, 0, 0]) * jaw + np.interp(y, [-.075, -.030, .0, .045], [0, 1, .75, 0]) * cheek
        o[:, 0] = -np.sign(x) * far * at * S(-.13, -.08, z); o[:, 1] = -chin * S(-.055, -.095, y) * S(-.07, -.02, z) * S(-.145, -.115, y)
        return o

    def soften(self, v, mid, nose):
        """A shorter middle face and a nose without hard edges. mid: metres that mouth and chin come up; nose: how far the bridge and its sides are smoothed (0 to 1)."""
        S = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); e = self.eyes[0]; x, y, z = v[:, 0], v[:, 1] - e[1], v[:, 2] - e[2]; o = np.zeros(v.shape)
        o[:, 1] = mid * S(-.010, -.052, y) * S(-.170, -.125, y) * S(-.10, -.04, z)
        q = v[:BODY] + o[:BODY]; w = (nose * S(.030, .016, abs(x)) * S(-.056, -.046, y) * S(.012, -.004, y) * S(.0, .012, z))[:BODY]; t = self.bt[(w[self.bt] > 0).any(1)]
        a, b = np.vstack([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]).T; n = np.bincount(a, minlength=BODY) + np.bincount(b, minlength=BODY)
        for _ in range(14): m = np.stack([np.bincount(a, q[b, c], BODY) + np.bincount(b, q[a, c], BODY) for c in range(3)], 1) / np.maximum(n, 1)[:, None]; q += (m - q) * (w * (n > 0) * .5)[:, None]
        o[:BODY] = q - v[:BODY]; return o

    def rest(self, v, back, forth, press=.0009):
        """A closed, relaxed mouth. The upper lip goes back and the lower one forth (metres in the middle) and they meet with a little pressure."""
        t, tu, uv = self.tris['skin'][:3]; at = np.zeros((BODY, 2)); at[t.ravel()] = uv[tu.ravel()] * 2048; e = self.eyes[0]; q = v[:BODY] - e * [0, 1, 1]; o = np.zeros(v.shape); x = abs(q[:, 0])
        lips = (at[:, 1] > 900) & (at[:, 0] > 1800) & (at[:, 0] < 1920) & (x < .032); low = lips & (at[:, 0] >= 1861.5); up = lips & ~low; edge = lips & (abs(at[:, 0] - 1861) < 13); edge &= abs(q[:, 1] - np.median(q[edge & (x < .012), 1])) < .010          # the seam runs along u = 1861
        c = np.linspace(0, .020, 11); near = lambda m, f: np.array([f(q[m & (abs(x - a) < .0022), 1]) for a in c]); bottom, top = near(edge & up, np.min), near(edge & low, np.max); gap = np.maximum(bottom - top, 0) + press; seam = (bottom + top) / 2
        side = np.clip((.027 - x) / .010, 0, 1); side = side * side * (3 - 2 * side); far = np.exp(-((q[:, 1] - np.interp(x, c, seam)) / .0085) ** 2); open_ = np.interp(x, c, gap)
        o[:BODY, 1] = side * far * open_ * (.6 * low - .4 * up); o[:BODY, 2] = side * far * (forth * low - back * up); return o

    def feature(self, targets, moving=False):
        """Difference made by targets that only touch the head: the same for both sexes, no joints. moving: an expression, not a shape."""
        raw = self.raw.copy()
        targets = dict(targets); vault, slim, soft, rest = (targets.pop(k, None) for k in ('vault', 'slim', 'soft', 'rest'))
        for name, k in both(targets).items():
            if '|' in name: n, lo, hi = name.split('|'); self.base.add(raw, f"{n}-{hi if k > 0 else lo}", abs(k))
            else: self.base.add(raw, name, k)
        d = self.points(raw, self.y0) - self.v
        if soft: d += self.soften(self.v + d, **soft)
        if rest: d += self.rest(self.v + d, **rest)
        if slim: d += self.slim(self.v + d, **slim)
        if vault: d += self.vault(self.v + d, **vault)
        if moving: m = self.proxies[-1][1]; d[-len(m.vi):] = (m.move(raw, self.raw) - m.fit(self.raw)) * .1
        return d
