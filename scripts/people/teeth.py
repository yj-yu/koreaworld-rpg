"""Teeth and tongue: two rows modelled here from a dental arch, behind the lips of the base body.

Units are those of the base mesh (decimetres). Sizes are ordinary textbook widths and heights of adult teeth.
"""
import numpy as np

WIDE = {'upper': [.085, .065, .076, .070, .068, .100], 'lower': [.053, .058, .068, .070, .072, .108]}          # from the middle to the first molar
TALL = {'upper': [.100, .088, .100, .084, .078, .070], 'lower': [.086, .088, .102, .086, .078, .070]}
LIFT, BACK = -.02, -.115                 # of the biting edge from the middle of the lips: just clear of their inside
COLS, ROWS = 5, 7                          # points across one tooth and from the gum over the edge to the back


def arch(s, wide, deep):
    """Point and outward direction on the row at arc length s from the middle: a parabola-like curve."""
    a = np.linspace(0, 1.35, 400); x, z = wide * np.sin(a), deep * (np.cos(a) - 1); L = np.r_[0, np.cumsum(np.hypot(np.diff(x), np.diff(z)))]; q = np.interp(abs(s), L, a)
    n = np.array([deep * np.sin(q), wide * np.cos(q)]); return np.array([np.sign(s) * wide * np.sin(q), deep * (np.cos(q) - 1)]), n / np.linalg.norm(n) * [np.sign(s) or 1, 1]


class Mouth:
    """Follows the lips when the face changes shape. When a face moves, the upper row stays with the skull and the
    lower one turns about the jaw joint, see move()."""

    def __init__(self, base, v, head):
        self.base, self.head = base, head; P, U, F = [], [], []
        for part, sign in (('upper', 1), ('lower', -1)):
            w, h = WIDE[part], TALL[part]; full = [*w[::-1], *w]; hh = [*h[::-1], *h]; edge = np.r_[0, np.cumsum(full)] - sum(w); at = len(P); back = -.030 if part == 'lower' else 0; cols = 0
            for i, (a, b) in enumerate(zip(edge, edge[1:])):
                for u in np.linspace(0, 1, COLS):
                    s = a + (b - a) * u; p, n = arch(s, .27, .34); k = 2 * u - 1; round_ = 1 - abs(k) ** 3; tip = hh[i] * (1 - .10 * abs(k) ** 4 - (.10 * abs(k) if i in (3, 8) else 0))
                    for r, (y, out) in enumerate(((1.55, -.012), (1.05, .004), (.96, .010), (.55, .020), (.12, .012), (0, -.004), (.35, -.045))):
                        d = out * (round_ if r in (2, 3, 4) else 1) - (.012 * abs(k) ** 6 if 1 < r < 5 else 0); P.append([p[0] + n[0] * d, sign * (y * tip + (-.058 if part == 'upper' else .046)), p[1] + n[1] * d + back]); U.append([(abs(i - 5.5) - .5 + (u if i > 5 else 1 - u)) / 6 * .5 + (0 if part == 'upper' else .5), r / (ROWS - 1) * .8])
                    cols += 1
            for i in range(cols - 1):
                a = at + i * ROWS + np.arange(ROWS - 1); q = np.stack([a, a + ROWS, a + ROWS + 1, a + 1], 1); F.append(q if sign > 0 else q[:, ::-1])
        at = len(P); self.low = at // 2; n, m = 9, 8
        for i in range(n):
            for j in range(m):
                k, z = 2 * i / (n - 1) - 1, j / (m - 1); w = .165 * np.sqrt(1 - .75 * z ** 3); P.append([k * w, -.075 + .055 * (1 - k * k) * (1 - z ** 4) + .018 * abs(k) - .012 * np.exp(-(k / .12) ** 2) * (1 - z) - .02 * z ** 3, -.50 + .43 * z]); U.append([i / (n - 1), .82 + .18 * z])
        for i in range(n - 1): a = at + i * m + np.arange(m - 1); F.append(np.stack([a, a + 1, a + m + 1, a + m], 1))
        self.shape = np.array(P); self.uv = np.array(U); self.f = self.fuv = np.vstack(F); self.vi = np.zeros(len(P), int); self.ref = self.anchor(v)

    def anchor(self, v):
        up, lo = self.base.bone(v, 'oris05')[1], self.base.bone(v, 'oris01')[1]; a, b = self.base.bone(v, 'oris07.L')[1], self.base.bone(v, 'oris07.R')[1]; return (up + lo) / 2, abs(a[0] - b[0]), up, lo

    def fit(self, v):
        c, w, *_ = self.anchor(v); k = 1 + .6 * (w / self.ref[1] - 1); return c + [0, LIFT, BACK] + self.shape * k

    def move(self, v, was):
        """Where the teeth go in an expression: `was` is the face at rest."""
        p = self.fit(was); f, _ = self.base.body_faces(); q = was[:f.max() + 1]; mid = np.where((abs(q[:, 0]) < .03) & (q[:, 2] > self.anchor(was)[0][2] - .5) & (q[:, 1] < self.anchor(was)[0][1] - .25) & (q[:, 1] > self.anchor(was)[0][1] - .5))[0]
        down = (v[mid] - was[mid])[:, 1].mean(); hinge = np.array([0, p[:, 1].mean() + .45, p[:, 2].min() - .45]); r = p[self.low:] - hinge; chin = was[mid].mean(0) - hinge; a = -down / chin[2]; o = p.copy()
        o[self.low:, 1] = hinge[1] + r[:, 1] * np.cos(a) - r[:, 2] * np.sin(a); o[self.low:, 2] = hinge[2] + r[:, 2] * np.cos(a) + r[:, 1] * np.sin(a); return o

    def bind(self, W): h = np.zeros((len(self.shape), W.shape[1])); h[:, self.head] = 1; return h
