"""Leaves out what nobody can see of a hairstyle: points on straight stretches, and strands that lie under others.

Strands stay whole runs of quads, because the lighter versions further away are picked from them (public/people/parts.js).
"""
import numpy as np
from numba import njit

PIXEL, VIEWS, SHOWN = .0004, 56, .03          # metres; directions looked from; the share of a quad that has to show in one of them


def rungs(P, U, close):
    """The points of one strand that carry its shape: middle, width and place in the picture change evenly between them."""
    mid, wide = P.mean(1), P[:, 1] - P[:, 0]; x = np.c_[mid, wide * .5, U[:, 0, 1] * .02]; keep = np.zeros(len(x), bool); keep[[0, -1]] = True; todo = [(0, len(x) - 1)]
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(mid, axis=0), axis=1))]
    while todo:
        a, b = todo.pop()
        if b - a < 2: continue
        k = ((s[a + 1:b] - s[a]) / max(s[b] - s[a], 1e-9))[:, None]; off = np.linalg.norm(x[a + 1:b] - (x[a] * (1 - k) + x[b] * k), axis=1); i = off.argmax()
        if off[i] > close: keep[a + 1 + i] = True; todo += [(a, a + 1 + i), (a + 1 + i, b)]
    return np.where(keep)[0]


@njit(cache=True)
def draw(xy, z, uv, t, kind, quad, al, near, W, H, write, seen, total):
    """Triangles into one depth picture (write), or counts what of each quad is in front of it."""
    size = al.shape[0]
    for i in range(len(t)):
        a, b, c = t[i]; ax, ay = xy[a]; bx, by = xy[b]; cx, cy = xy[c]; area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax)
        if abs(area) < 1e-9: continue
        x0, x1 = max(int(np.ceil(min(ax, bx, cx))), 0), min(int(max(ax, bx, cx)), W - 1); y0, y1 = max(int(np.ceil(min(ay, by, cy))), 0), min(int(max(ay, by, cy)), H - 1)
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                v = ((x - ax) * (cy - ay) - (y - ay) * (cx - ax)) / area; w = ((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / area; u = 1 - v - w
                if u < 0 or v < 0 or w < 0: continue
                d = u * z[a] + v * z[b] + w * z[c]
                if kind[i]:
                    q = al[min(int((u * uv[a, 1] + v * uv[b, 1] + w * uv[c, 1]) * size), size - 1), min(int((u * uv[a, 0] + v * uv[b, 0] + w * uv[c, 0]) * size), size - 1)]
                    if q < (.5 if kind[i] == 1 else .06): continue
                if write:
                    if kind[i] < 2 and d < near[y, x]: near[y, x] = d
                else:
                    total[quad[i]] += 1
                    if d <= near[y, x] + 2e-4: seen[quad[i]] += 1


def shown(v, uv, t, kind, quad, count, al, around):
    """For every quad, whether enough of it shows from anywhere at or above the height of the shoulders."""
    i = np.arange(VIEWS) + .5; y = 1 - 1.55 * i / VIEWS; a = i * 2.399963; r = np.sqrt(1 - y * y); out = np.zeros(count, bool)
    for d in np.stack([np.sin(a) * r, y, np.cos(a) * r], 1):
        side = np.cross([0, 1, .001], d); side /= np.linalg.norm(side); up = np.cross(d, side); q = v - around; xy = np.c_[q @ side, q @ up] / PIXEL; low = xy.min(0); xy = xy - low + 1; W, H = (xy.max(0) + 2).astype(int)
        near = np.full((H, W), 1e9); seen, total = np.zeros(count), np.zeros(count); z = -(q @ d)
        draw(xy, z, uv, t, kind, quad, al, near, W, H, True, seen, total); hair = kind > 0; draw(xy, z, uv, t[hair], kind[hair], quad[hair], al, near, W, H, False, seen, total)
        out |= (seen > 2) & (seen > SHOWN * total)
    return out


def thin(strips, head, al, close=.0002):
    """strips: (rank, [points, normals, uv, tangent, depth, sway], solid quads, blended quads) as hair.grow makes them."""
    light = []
    for rank, x, solid, soft in strips:
        k = rungs(x[0].reshape(-1, 2, 3), x[2].reshape(-1, 2, 2), close); has = [np.isin(np.arange(len(x[0]) // 2 - 1), q[:, 0] // 2) for q in (solid, soft)]          # a longer quad is drawn when any part of it was
        light.append((rank, [y.reshape(-1, 2, y.shape[1])[k].reshape(-1, y.shape[1]) for y in x], *[np.array([h[a:b].any() for a, b in zip(k[:-1], k[1:])]) for h in has]))
    n = np.cumsum([0] + [len(s[1][0]) for s in light]); m = np.cumsum([0] + [len(s[2]) for s in light]); face = np.array([0, 2, 1, 1, 2, 3])
    quads = lambda s, on: (np.where(on)[0][:, None] * 2 + face).reshape(-1, 3)
    v = np.concatenate([s[1][0] for s in light]); uv = np.concatenate([s[1][2] for s in light]); T, K, Q = [head.t + len(v)], [np.zeros(len(head.t), int)], [np.zeros(len(head.t), int)]
    for i, s in enumerate(light):
        for j, on in ((1, s[2]), (2, s[3])): T.append(quads(s, on) + n[i]); K.append(np.full(on.sum() * 2, j)); Q.append(np.repeat(np.where(on)[0] + m[i] + (j - 1) * m[-1], 2))
    see = shown(np.vstack([v, head.v]).astype(float), np.vstack([uv, np.zeros((len(head.v), 2))]).astype(float), np.concatenate(T), np.concatenate(K), np.concatenate(Q), 2 * m[-1], al, head.c); out = []
    for i, (rank, x, solid, soft) in enumerate(light):
        a, b = (see[m[i] + o:m[i + 1] + o] for o in (0, m[-1])); loose = x[5].max() > .35          # what swings may show its other side
        if not loose:
            on = np.where(solid & a)[0]; run = np.zeros(len(solid), bool)
            if len(on): run[max(on[0] - 1, 0):on[-1] + 2] = True
            solid, soft = solid & run, soft & b
        if not solid.any() and not soft.any(): continue
        any_ = np.where(solid | soft)[0]; a, b = any_[0], any_[-1] + 1; x, solid, soft = [y[a * 2:(b + 1) * 2] for y in x], solid[a:b], soft[a:b]
        out.append((rank, x, quads(x, solid), quads(x, soft)))
    return out
