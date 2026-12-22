"""Hair shapes made by other people, read as paths for our own strands.

A MakeHuman hair (.mhclo with its .obj) is a set of modelled locks. Each lock is one island of its texture map, and
the painted hair runs along one side of that map. Following the map gives the way the hair falls, so our strips can
grow along the modeller's shape and keep our material, distance levels, colours and swing. Their textures are not used.
Sources and licences are listed in HAIR-CREDITS.md. Only add hair whose licence allows changes and sharing.
"""
import glob
import os
import numpy as np
from scipy.interpolate import LinearNDInterpolator
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components


class Borrowed:
    def __init__(self, folder):
        clo = open(glob.glob(os.path.join(folder, '*.mhclo'))[0]).read().splitlines(); obj = glob.glob(os.path.join(folder, '*.obj'))[0]
        self.scale, self.vi, self.vw, self.off, on = {}, [], [], [], False
        for p in map(str.split, clo):
            if not p or p[0][0] == '#': continue
            if p[0][1:] == '_scale': self.scale['xyz'.index(p[0][0])] = int(p[1]), int(p[2]), float(p[3])
            elif p[0] == 'verts': on = True
            elif p[0].lstrip('-').isdigit() and on:
                if len(p) == 1: self.vi.append([int(p[0])] * 3); self.vw.append([1, 0, 0]); self.off.append([0, 0, 0])
                else: self.vi.append([int(x) for x in p[:3]]); self.vw.append([float(x) for x in p[3:6]]); self.off.append([float(x) for x in p[6:9]])
            else: on = on and not p[0][0].isalpha()
        self.vi, self.vw, self.off = map(np.array, (self.vi, self.vw, self.off)); uv, tri = [], []
        for p in map(str.split, open(obj)):
            if p[:1] == ['vt']: uv.append([float(p[1]), float(p[2])])
            elif p[:1] == ['f']: c = [[int(x) - 1 for x in q.split('/')[:2]] for q in p[1:]]; tri += [[c[0], c[i], c[i + 1]] for i in range(1, len(c) - 1)]
        self.uv, self.tri = np.array(uv), np.array(tri)          # tri: faces, corners, (point, map point)

    def fit(self, raw):
        """The points on a body made from the same base mesh."""
        size = np.array([abs(raw[a, k] - raw[b, k]) / d for k, (a, b, d) in sorted(self.scale.items())])
        return (raw[self.vi] * self.vw[..., None]).sum(1) + self.off * size

    def paths(self, v, top, n, steps, R, least=.03):
        """n paths along the locks, spread by area and starting at the end nearer to the crown. v in metres."""
        T = self.tri; e = np.vstack([T[:, [0, 1], 1], T[:, [1, 2], 1]]); m = len(self.uv)
        _, own = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (m, m)), False)
        at = np.zeros(m, int); at[T[..., 1].ravel()] = T[..., 0].ravel(); P = v[at]; tri = own[T[:, 0, 1]]
        a = v[T[:, :, 0]]; area = np.linalg.norm(np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0]), axis=1); out = []
        for k in np.unique(tri):
            share = area[tri == k].sum() / area.sum() * n; count = int(share + R.random())
            if not count: continue
            i = np.unique(T[tri == k][..., 1]); q, p = self.uv[i], P[i]; lo, hi = q.min(0), q.max(0)
            if len(i) < 6 or (hi - lo).min() < 1e-5: continue
            q = (q - lo) / (hi - lo); f = LinearNDInterpolator(q, p); s = np.linspace(.01, .99, 48); g = f(np.stack(np.meshgrid(s, s, indexing='ij'), -1))
            run = [np.nansum(np.linalg.norm(np.diff(g, axis=ax), axis=2)) / max((~np.isnan(np.diff(g, axis=ax)[..., 0])).any(ax).sum(), 1) for ax in (0, 1)]
            ax = int(run[1] > run[0]); x = (np.arange(count) + R.random(count)) / count
            for u in x:
                l = np.linspace(.004, .996, 90); c = np.empty((90, 2)); c[:, 1 - ax] = u; c[:, ax] = l; w = f(c); w = w[~np.isnan(w[:, 0])]
                if len(w) < 8: continue
                d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(w, axis=0), axis=1))]
                if d[-1] < least or np.linalg.norm(np.diff(w, axis=0), axis=1).max() > .05: continue
                if np.linalg.norm(w[0] - top) > np.linalg.norm(w[-1] - top): w, d = w[::-1], d[-1] - d[::-1]
                out.append(np.stack([np.interp(np.linspace(0, d[-1], steps + 1), d, w[:, j]) for j in range(3)], 1))
        return np.stack(out, 1)
