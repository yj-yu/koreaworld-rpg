"""The body everybody shares: one mesh for women and one for men, plus the changes that make each person different.

All changes are plain differences of points, so the game can add them up: build, height, age, face features and
expressions. Clothes and hair hang on the same points and follow by themselves.
"""
import os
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


def bary(p, q):
    """Weights of points in triangles, seen from the front."""
    a, b, c = q[:, 0, :2], q[:, 1, :2] - q[:, 0, :2], q[:, 2, :2] - q[:, 0, :2]; d = b[:, 0] * c[:, 1] - b[:, 1] * c[:, 0]; d = np.where(abs(d) < 1e-14, 1e-14, d); r = p - a; u, w = (r[:, 0] * c[:, 1] - r[:, 1] * c[:, 0]) / d, (b[:, 0] * r[:, 1] - b[:, 1] * r[:, 0]) / d; return np.stack([1 - u - w, u, w], 1)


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


LONG = {'f': .076, 'm': .054}


def lash_rows(v, t, centre, ball, long=.062, cols=25, lids=None):
    """Upper and lower lashes, three rows each. The first rows run along the lids and tell the game where the eye opens."""
    R, A, U, G = [], [], [], []
    for side in (1, -1):
        m = [side, 1, 1]; tm = t if side > 0 else t[:, ::-1]
        for part, ang in (('upper', np.linspace(160, 8, cols)), ('lower', np.linspace(-150, -14, cols))):
            r = lids[part] if lids else rim(v * m, tm, centre, ball, ang); u = np.linspace(0, 1, cols); lean = (r[:, 0] - centre[0]) / .13; up = part == 'upper'; size = long * (np.interp(u, [0, .15, .75, 1], [.45, .75, 1, .8]) if up else .42 * np.interp(u, [0, .3, .8, 1], [.3, .7, 1, .8]))
            for w, f, h in ((0, .0, .0), (.5, .46, .06), (1, .74, .5)) if up else ((0, 0, 0), (.5, .42, -.24), (1, .72, -.62)):
                R.append(r * m); A.append(np.stack([lean * w * .42 * size, h * size, f * size], 1) * m); lo, hi = LASH_ROW[part]; U.append(np.stack([u, np.full(cols, 1 - (hi + (lo - hi) * w))], 1))
            G.append(((len(R) - 3) * cols, 3, cols, (side > 0) == up))
    return np.vstack(R), np.vstack(A), np.vstack(U), G


class Figure:
    """Reference body of one sex, in metres, feet on the ground, in the pose the skeleton is bound in."""

    def __init__(self, base, home, ref, part):
        self.base, self.ref, self.sex = base, ref, ref['sex'][0]; self.rig = rig.Rig(part); self.raw = base.shape(**ref); self.y0 = self.raw[:BODY, 1].min()
        f, fu = base.body_faces(); t, tu = mh.tris(f, fu); k = t.max(1) < BODY; t, tu = t[k], tu[k]; ball = mh.Proxy(base, f'{home}/{EYES}'); one = ball.fit(self.raw); one = one[one[:, 0] > 0]
        eye = (one.min(0) + one.max(0)) / 2; half = (one.max(0) - one.min(0)) / 2 * [1, 1, 2]; mid = eye * [1, 1, 1]; mid[2] = one[:, 2].max() - .08                    # of the left eyeball
        near = (abs(self.raw[t].mean(1) - eye) < [1.2, .6, .9]).all(1) | (abs(self.raw[t].mean(1) * [-1, 1, 1] - eye) < [1.2, .6, .9]).all(1); self.near = t[near]
        self.proxies = [('eyes', ball), ('lashes', Lashes(self.raw, self.near, *lash_rows(self.raw, self.near, mid, half, LONG[self.sex]))), ('brows', brow_patch(self.raw, self.near, eye)), ('teeth', teeth.Mouth(base, self.raw, self.rig.names.index('Head')))]          # new parts go last: the game counts from the end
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

    def cover(self, d, faces, room=.0006):
        """A body shape that moves the lids (d) may not push them into the eyeballs of any base face: such points are lifted off the ball. faces: what each base face adds to the reference body."""
        n = len(self.proxies[0][1].vi); lift = np.zeros((BODY, 3))
        def depth(v, side):          # metres inside the ball (negative: outside), direction out of it, share of the rule at the eye's front
            b = v[BODY:BODY + n]; b = b[b[:, 0] * side > 0]; c, r = (b.max(0) + b.min(0)) / 2, np.ptp(b, axis=0) / 2; q = v[:BODY] - c; e = np.linalg.norm(q / r, axis=1); g = q / r ** 2
            return (1 - e) * r.mean(), g / np.linalg.norm(g, axis=1, keepdims=True), np.clip((q[:, 2] + .006) / .004, 0, 1) * np.clip((.024 - np.hypot(q[:, 0], q[:, 1])) / .005, 0, 1)
        for f in faces:
            for side in (1, -1):
                was = depth(self.v + f, side)[0]; now, out, near = depth(self.v + f + d, side); up = out * (np.maximum(now - np.maximum(was, -room), 0) * near)[:, None]; k = np.linalg.norm(up, axis=1) > np.linalg.norm(lift, axis=1); lift[k] = up[k]
        d = d.copy(); d[:BODY] += lift; return d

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
        far = S(.022, .062, abs(x)); move = np.interp(y, [-.130, -.104, -.084, -.060, -.026], [0, .85, 1, .62, 0]) * jaw * S(.006, .046, abs(x)) + np.interp(y, [-.075, -.030, .0, .045], [0, 1, .75, 0]) * cheek * far
        o[:, 0] = -np.sign(x) * move * S(-.13, -.08, z); o[:, 1] = -chin * S(-.055, -.095, y) * S(-.07, -.02, z) * S(-.145, -.115, y)
        return o

    def soften(self, v, mid, nose, chin=.8):
        """A shorter middle face and a nose without hard edges. mid: metres that mouth and chin come up; nose: how far the bridge and its sides are smoothed (0 to 1), chin: the same below the lips."""
        S = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); e = self.eyes[0]; x, y, z = v[:, 0], v[:, 1] - e[1], v[:, 2] - e[2]; o = np.zeros(v.shape)
        o[:, 1] = mid * S(-.010, -.052, y) * S(-.170, -.125, y) * S(-.10, -.04, z)
        q = v[:BODY] + o[:BODY]; below = -.076 if self.sex.startswith('f') else -.086; w = (nose * S(.030, .016, abs(x)) * S(*((-.056, -.046) if self.sex.startswith('f') else (-.062, -.052)), y) * S(.012, -.004, y) * S(.0, .012, z) + chin * S(.042, .024, abs(x)) * S(below, below - .006, y) * S(-.125, -.110, y) * S(-.03, -.01, z))[:BODY]; q = self.even(q, w, 26)
        o[:BODY] = q - v[:BODY]; return o

    def gaze(self, v, out, size):
        """Eyes at a measured distance and size. Metres that each eye moves out; size: how much larger the ball, its lids and its lashes are, all together, so that the lids still lie on the ball."""
        S = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); o = np.zeros(v.shape); q = v * [1, 1, 1]; side = np.where(v[:, 0] < 0, -1, 1); q[:, 0] = abs(q[:, 0]); r = q - self.eyes[0]
        w = S(.034, .017, np.hypot(r[:, 0], r[:, 1])) * S(-.045, -.015, r[:, 2]) * S(.003, .013, q[:, 0]); o = r * (size - 1) * w[:, None]; o[:, 0] = (o[:, 0] + out * w) * side; return o

    def short(self, v, chin=0., brow=0.):
        """Face length. Metres that the chin comes up (the lips stay, the neck takes up the rest) and that the top of the forehead comes down, hairline and all."""
        S = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); y, z = v[:, 1] - self.eyes[0][1], v[:, 2] - self.eyes[0][2]; o = np.zeros(v.shape)
        o[:, 1] = chin * S(-.058, -.100, y) * S(-.185, -.125, y) * S(-.10, -.04, z) - brow * S(.028, .062, y) * S(.108, .078, y) * S(-.075, -.030, z); return o

    def slit(self, v):
        """The open left and right eye of a face: middle and half size of the ball, upper and lower edge as functions of the distance from the middle of the face, both corners. Metres."""
        out = []; n = len(self.proxies[0][1].vi); ball = v[BODY:BODY + n]
        for side in (1, -1):
            m = [side, 1, 1]; b = ball[ball[:, 0] * side > 0] * m; c, r = (b.max(0) + b.min(0)) / 2, (b.max(0) - b.min(0)) / 2 * [1, 1, 2]; mid = c.copy(); mid[2] = b[:, 2].max() - .008; t = self.near if side > 0 else self.near[:, ::-1]; E = []
            for ang in (np.linspace(178, 2, 60), np.linspace(-178, -2, 60)): q = rim(v * m * 10, t, mid * 10, r * 10, ang) / 10; q = q[np.argsort(q[:, 0])]; E.append(q)
            lo, hi = max(E[0][0, 0], E[1][0, 0]) - .0008, min(E[0][-1, 0], E[1][-1, 0]); c[2] = b[:, 2].max() - r[2]; out.append((side, c, r, *E, lo, hi))
        return out

    def almond(self, v, up=None, low=None, smooth=.8, roll=.0008, trim=0.):
        """Draw the open eye: the lid edges go to curves of our own, the skin around follows and the edge stays on the ball. up, low: heights (mm from the middle of
        the ball) at the places AT along the eye, inner to outer corner; without them the upper lid closes. smooth: how far hollows of the lids are evened out; roll: metres of the soft roll under the eye;
        trim: metres that the outer corner comes in, for a rounder eye."""
        S = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); from scipy.interpolate import PchipInterpolator as P; o = np.zeros(v.shape); was = v; v = v.copy(); shut = up is None; rest = np.zeros(BODY); add = np.zeros(BODY)
        moves = np.ones(len(v), bool); moves[BODY:BODY + len(self.proxies[0][1].vi)] = False; moves[-len(self.proxies[-1][1].vi) - len(self.proxies[-2][1].vi):] = False; want = None if shut else [P(self.AT, np.array(a) * .001) for a in (up, low)]
        for side, c, r, a, l, lo, hi in self.slit(v) if trim else ():
            x = v[:, 0] * side; h = np.hypot((v[:, 1] - c[1]) / .020, np.maximum(x - hi, 0) / .018); v[:, 0] -= side * trim * S(c[0] + .001, hi, x) * S(1, .3, h) * S(-.045, -.020, v[:, 2] - c[2] - r[2]) * moves
        for side, c, r, a, l, lo, hi in self.slit(v):
            x, y, z = v[:, 0] * side, v[:, 1] - c[1], v[:, 2]; near = np.clip(x, lo + .0016, hi - .0008); u = (near - lo) / (hi - lo); ya, yl = np.interp(near, a[:, 0], a[:, 1]) - c[1], np.interp(near, l[:, 0], l[:, 1]) - c[1]          # beyond a corner points go with the corner
            ya = np.maximum(ya, yl); ends = [(np.interp(q, a[:, 0], a[:, 1]) + np.interp(q, l[:, 0], l[:, 1])) / 2 - c[1] for q in (lo + .0016, hi - .0008)]; arc = ends[0] + (ends[1] - ends[0]) * u - .0028 * np.sin(np.pi * u ** .9)          # the closed eye: a calm curve from corner to corner
            du, dl = (arc - ya - (.0014 + .0009 * S(.45, .15, u)) * S(1, .92, u), arc - yl) if shut else (want[0](u) - ya, want[1](u) - yl); t = np.clip((y - yl) / np.maximum(ya - yl, .0008), 0, 1); d = dl + (du - dl) * t; w = S(.016, .001, y - ya) * S(.014, .001, yl - y) * S(lo - .007, lo, x) * S(hi + .008, hi, x) * S(-.030, -.012, z - c[2] - r[2]) * moves * (x > 0)
            depth = lambda h: np.sqrt(np.maximum(1 - ((x - c[0]) / r[0]) ** 2 - (h / r[1]) ** 2, .02)) * r[2]; o[:, 1] += d * w; o[:, 2] += (depth(y + d * w) - depth(y)) * w * S(.006, .001, y - ya) * S(.006, .001, yl - y) + (.0007 * w * t * S(.010, .002, y - ya) if shut else 0)
            h, k = (y + d * w - ya - du)[:BODY], (yl + dl - y - d * w)[:BODY]; along = (S(lo - .002, lo + .004, x) * S(hi + .012, hi + .001, x) * (z > c[2] + r[2] - .024) * moves)[:BODY]; rest += along * (S(.0012, .0035, h) * S(.015, .010, h) + S(.0010, .0030, k) * S(.013, .009, k))
            tail = np.hypot((x - hi - .0035) / .0050, (y + d * w - (du + ya + dl + yl) / 2) / .0045)[:BODY]; rest += 1.2 * S(1, .5, tail) * S(hi - .0002, hi + .0012, x[:BODY]) * moves[:BODY] * (z > c[2])[:BODY]          # no groove that draws the corner out
            hollow = np.hypot((x - lo + .0035) / .0095, (y - .0105) / .0125)[:BODY]; rest += .9 * S(1, .35, hollow) * (z > c[2] - .006)[:BODY] * S(.0015, .004, h)          # no deep hollow between the inner corner and the brow
            add += roll * np.exp(-((k - .0040) / .0019) ** 2) * S(0, .30, u[:BODY]) * S(1.02, .75, u[:BODY]) * along
            if not shut:          # the lashes grow exactly from the new edges
                first = BODY + len(self.proxies[0][1].vi) + (0 if side > 0 else len(self.proxies[1][1].vi) // 2); cols = len(self.proxies[1][1].vi) // 12
                for part, edge, off in ((0, ya + du, .0001), (1, yl + dl, -.0003)):
                    k = first + part * 3 * cols; root = np.arange(k, k + cols); move = np.clip(edge[root] + off - (y + d * w)[root], -.0016, .0016); o[k:k + 3 * cols, 1] += np.tile(move, 3)
        if shut: return o
        o[:BODY] = self.even(v[:BODY] + o[:BODY], smooth * rest, 14) - v[:BODY]; o[:BODY, 2] += add; return o + v - was
    AT = [0, .08, .2, .35, .5, .65, .8, .92, 1]

    def even(self, q, w, times):
        """Smooth points towards the mean of their neighbours where w is above 0."""
        q = q.copy(); t = self.bt[(w[self.bt] > 0).any(1)]; a, b = np.vstack([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]).T; n = np.bincount(a, minlength=BODY) + np.bincount(b, minlength=BODY)
        for _ in range(times): m = np.stack([np.bincount(a, q[b, c], BODY) + np.bincount(b, q[a, c], BODY) for c in range(3)], 1) / np.maximum(n, 1)[:, None]; q += (m - q) * (w * (n > 0) * .5)[:, None]
        return q

    def neck(self, v, slim):
        """A slimmer neck between jaw and collar, front to back too. slim: share taken off; it is back to nothing where shirts begin."""
        S = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); y, z = v[:, 1] - self.eyes[0][1], v[:, 2] - self.eyes[0][2]; o = np.zeros(v.shape); w = slim * S(-.080, -.112, y) * S(-.182, -.148, y) * S(-.02, -.05, z)
        o[:, 0] = -v[:, 0] * w; o[:, 2] = -(z + .095) * w * .5; return o

    def rest(self, v, back, forth, press=.0009, full=False):
        """A closed, relaxed mouth. The upper lip goes back and the lower one forth (metres in the middle) and they meet with a little pressure."""
        t, tu, uv = self.tris['skin'][:3]; at = np.zeros((BODY, 2)); at[t.ravel()] = uv[tu.ravel()] * 2048; e = self.eyes[0]; q = v[:BODY] - e * [0, 1, 1]; o = np.zeros(v.shape); x = abs(q[:, 0])
        lips = (at[:, 1] > 900) & (at[:, 0] > 1800) & (at[:, 0] < 1920) & (x < .032); low = lips & (at[:, 0] >= 1861.5); up = lips & ~low; edge = lips & (abs(at[:, 0] - 1861) < 13); edge &= abs(q[:, 1] - np.median(q[edge & (x < .012), 1])) < .010          # the seam runs along u = 1861
        end = abs(q[edge, 0]).max() if full else .021; c = np.linspace(0, end - .001, 14 if full else 11); near = lambda m, f: np.array([f(q[m & (abs(x - a) < max(.0022, abs(x[m] - a).min() + .0006)), 1]) for a in c]); bottom, top = near(edge & up, np.min), near(edge & low, np.max); gap = np.maximum(bottom - top, 0) + press; seam = (bottom + top) / 2
        side = np.clip((end + .002 - x) / .003 if full else (.027 - x) / .010, 0, 1); side = side * side * (3 - 2 * side); far = np.exp(-((q[:, 1] - np.interp(x, c, seam)) / .0085) ** 2); open_ = np.interp(x, c, gap)
        o[:BODY, 1] = side * far * open_ * (.6 * low - .4 * up); o[:BODY, 2] = side * far * (forth * low - back * up)
        edge = lips & (abs(at[:, 0] - 1861) < 13); far_ = q[edge][np.argsort(-x[edge])[:6]]; tip = np.array([abs(far_[:, 0]).mean(), far_[:, 1].mean(), far_[:, 2].max()]); r = np.linalg.norm((np.c_[x, q[:, 1:]] - tip) / [.0105, .0070, .011], axis=1)
        now = v[:BODY] + o[:BODY]; o[:BODY] += self.even(now, np.clip(1.5 - r, 0, 1), 26) - now; return o          # the corners end soft, without a lit edge

    def browed(self, p, v, line):
        """The sheets of both brows moved so that their middle lies on a line (x and y from the inner to the outer end) and as far off the skin as before."""
        t = self.bt[self.head[self.bt].all(1)]; t = t[(v[t][:, :, 2].min(1) > self.eyes[0][2] - .04) & (abs(v[t][:, :, 0]).max(1) < .075)]; tree = cKDTree(v[t].mean(1)[:, :2]); q = p.copy()
        def front(xy): _, i = tree.query(xy, 40); return np.max([np.where((lambda w: (w > -.05).all(1))(bary(xy, v[t[i[:, j]]])), (bary(xy, v[t[i[:, j]]]) * v[t[i[:, j]]][:, :, 2]).sum(1), -9) for j in range(40)], 0)
        at = front(p[:, :2]); off = np.where(at > -1, p[:, 2] - at, .0005).clip(.0011, .004)
        for h in (slice(0, len(p) // 2), slice(len(p) // 2, None)):          # rows from the upper to the lower edge, columns along the brow
            g = p[h].reshape(6, -1, 3); s = np.sign(g[:, :, 0].mean()); mid = g[2:4].mean(0) * [s, 1, 1]; flip = mid[0, 0] > mid[-1, 0]; mid = mid[::-1] if flip else mid; u = np.linspace(-.06, 1.04, len(mid)); xx = line[0, 0] + u * np.ptp(line[:, 0])
            yy = np.interp(xx, line[:, 0], line[:, 1]) + np.where(u < 0, u, 0) * .02 - np.maximum(u - 1, 0) * .05; yy = np.convolve(np.pad(yy, 2, mode='reflect', reflect_type='odd'), [.1, .2, .4, .2, .1], 'valid'); d = np.stack([(xx - mid[:, 0]) * s, yy - mid[:, 1]], 1); d = d[::-1] if flip else d; g = g.copy(); g[:, :, :2] += d[None]; q[h] = g.reshape(-1, 3)
        z = front(q[:, :2]); q[:, 2] = np.where(z > -1, z + off, p[:, 2]); return q

    def fitted(self, name):
        """A finished head that our points were fitted to (heads.py): skin and eyeballs from its file; lashes, brows and teeth follow."""
        z = np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'heads', name + '.npz')); o = np.zeros(self.v.shape); o[z['skin']] = z['move'] * 1e-5; k = BODY; n = len(self.proxies[0][1].vi); o[k:k + n] = z['eyes'] * 1e-5
        raw = lambda q: q[:BODY] * 10 + [0, self.y0, 0]; t, tu, uv = self.tris['skin'][:3]; at = np.zeros((BODY, 2)); at[t.ravel()] = uv[tu.ravel()] * 2048; lips = (at[:, 1] > 900) & (at[:, 0] > 1800) & (at[:, 0] < 1920) & (abs(self.v[:BODY, 0]) < .012)
        for kind, p in self.proxies:
            m = len(p.vi)
            if kind == 'brows': o[k:k + m] = (p.fit(raw(self.v + o)) - p.fit(raw(self.v))) * .1
            elif kind == 'lashes':          # combed anew along the lids of this face
                b = (self.v + o)[BODY:BODY + n]; b = b[b[:, 0] > 0] * 10 + [0, self.y0, 0]; half = (b.max(0) - b.min(0)) / 2 * [1, 1, 2]; mid = (b.max(0) + b.min(0)) / 2; mid[2] = b[:, 2].max() - .08
                at_ = np.linspace(.03, .97, 25) * (len(z['upper']) - 1); line = {w: np.stack([np.interp(at_, np.arange(len(z[w])), z[w][:, c]) for c in range(3)], 1) * 10 + [0, self.y0, 0] for w in ('upper', 'lower')}
                R, A = lash_rows(raw(self.v + o), self.near, mid, half, LONG[self.sex], lids=line)[:2]; o[k:k + m] = (R + A - [0, self.y0, 0]) * .1 - self.v[k:k + m]
            elif kind == 'teeth': o[k:k + m] = np.median(o[:BODY][lips], 0)
            if kind == 'brows' and 'brow' in z: o[k:k + m] = self.browed(self.v[k:k + m] + o[k:k + m], (self.v + o)[:BODY], z['brow']) - self.v[k:k + m]
            k += m
        return o + self.rest(self.v + o, 0., 0., press=.0005, full=True)          # the lips meet up to the corners

    def feature(self, targets, moving=False):
        """Difference made by targets that only touch the head: the same for both sexes, no joints. moving: an expression, not a shape."""
        raw = self.raw.copy()
        if 'close' in targets:          # a blink, measured on the face everybody starts from; the lashes ride on the lid
            v = self.v + self.feature(targets['close'][self.sex]); d = self.almond(v); raw = lambda q: q[:BODY] * 10 + [0, self.y0, 0]; k = BODY
            for n, p in self.proxies:
                if n == 'lashes': d[k:k + len(p.vi)] = (p.fit(raw(v + d)) - p.fit(raw(v))) * .1
                k += len(p.vi)
            return d
        if 'head' in targets: return self.fitted(targets['head']) - (self.fitted(targets['off']) if 'off' in targets else 0)          # off: the head that it is a change of
        targets = dict(targets); vault, slim, soft, rest, short, gaze, neck, almond = (targets.pop(k, None) for k in ('vault', 'slim', 'soft', 'rest', 'short', 'gaze', 'neck', 'almond'))
        for name, k in both(targets).items():
            if '|' in name: n, lo, hi = name.split('|'); self.base.add(raw, f"{n}-{hi if k > 0 else lo}", abs(k))
            else: self.base.add(raw, name, k)
        d = self.points(raw, self.y0) - self.v
        if soft: d += self.soften(self.v + d, **soft)
        if gaze: d += self.gaze(self.v + d, **gaze)
        if almond: d += self.almond(self.v + d, **almond)
        if short: d += self.short(self.v + d, **short)
        if neck: d += self.neck(self.v + d, **neck)
        if rest: d += self.rest(self.v + d, **rest)
        if slim: d += self.slim(self.v + d, **slim)
        if vault: d += self.vault(self.v + d, **vault)
        if moving: m = self.proxies[-1][1]; d[-len(m.vi):] = (m.move(raw, self.raw) - m.fit(self.raw)) * .1
        return d
