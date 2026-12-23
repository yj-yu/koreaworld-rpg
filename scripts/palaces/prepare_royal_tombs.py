"""Seoul UNESCO Joseon Royal Tombs pure-Python preparer (zero shapely).

Reads data/palaces/{overture-palaces,regions,sites,chunk-cache}.json,
public/data/world-static.json, and public/chunks/manifest.json, samples real DEM
grids via scripts/palaces/sample-dem.mjs, and writes <out-dir>/<pid>.json for
ONLY the 6 Seoul UNESCO Joseon Royal Tomb complexes.

Usage:
  python3 scripts/palaces/prepare_royal_tombs.py [--out-dir DIR] [pid ...]
"""
import argparse
import json
import math
import os
import subprocess
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
ROYAL_TOMB_PIDS = (
    'seonjeongneung',
    'heoninneung',
    'uireung',
    'taereung',
    'gangneung',
    'jeongneung',
)

VIA_R = 4.0  # 참도 모서리 둥글기 (m)
MODERN_CLS = (
    'school', 'university', 'apartments', 'commercial', 'office',
    'hotel', 'retail', 'kindergarten', 'hospital', 'parking',
)
MODERN = (
    '양관', '박물관', '미술관', '석조전', '돈덕전', '정관헌', '대온실',
    '화장실', '매표', '관리소', '안내', '경찰', '카페', '유림회관',
    '진사식당', '영빈관', '원각사비', '지킴터',
)


def _close_ring(pts):
    pts = [(float(p[0]), float(p[1])) for p in pts]
    if len(pts) >= 2 and pts[0] != pts[-1]:
        pts.append(pts[0])
    return pts


def _ring_signed_area_centroid(pts):
    n = len(pts)
    if n < 4:
        if not pts:
            return 0.0, 0.0, 0.0
        return 0.0, sum(p[0] for p in pts) / n, sum(p[1] for p in pts) / n
    a2 = 0.0
    cx = 0.0
    cy = 0.0
    for i in range(n - 1):
        x0, y0 = pts[i]
        x1, y1 = pts[i + 1]
        c = x0 * y1 - x1 * y0
        a2 += c
        cx += (x0 + x1) * c
        cy += (y0 + y1) * c
    if abs(a2) < 1e-12:
        return 0.0, sum(p[0] for p in pts[:-1]) / (n - 1), sum(p[1] for p in pts[:-1]) / (n - 1)
    return 0.5 * a2, cx / (3.0 * a2), cy / (3.0 * a2)


def _pip(x, y, ring):
    inside = False
    n = len(ring)
    if n < 3:
        return False
    j = n - 1
    for i in range(n):
        xi, yi = ring[i]
        xj, yj = ring[j]
        if ((yi > y) != (yj > y)) and (x < (xj - xi) * (y - yi) / (yj - yi) + xi):
            inside = not inside
        j = i
    return inside


def _seg_intersect(a, b, c, d):
    def ccw(p1, p2, p3):
        return (p3[1] - p1[1]) * (p2[0] - p1[0]) - (p2[1] - p1[1]) * (p3[0] - p1[0])
    d1, d2 = ccw(a, b, c), ccw(a, b, d)
    d3, d4 = ccw(c, d, a), ccw(c, d, b)
    return ((d1 > 0 and d2 < 0) or (d1 < 0 and d2 > 0)) and ((d3 > 0 and d4 < 0) or (d3 < 0 and d4 > 0))


def _convex_hull(pts):
    pts = sorted(set(pts))
    if len(pts) <= 2:
        return pts

    def cross(o, a, b):
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])

    lower = []
    for p in pts:
        while len(lower) >= 2 and cross(lower[-2], lower[-1], p) <= 0:
            lower.pop()
        lower.append(p)
    upper = []
    for p in reversed(pts):
        while len(upper) >= 2 and cross(upper[-2], upper[-1], p) <= 0:
            upper.pop()
        upper.append(p)
    return lower[:-1] + upper[:-1]


class _Ring:
    def __init__(self, coords):
        self.coords = _close_ring(coords)


class Point:
    def __init__(self, x, y=None):
        if y is None:
            self.x, self.y = float(x[0]), float(x[1])
        else:
            self.x, self.y = float(x), float(y)

    def buffer(self, r, quad_segs=24):
        n = max(12, int(quad_segs) * 2)
        pts = [(self.x + r * math.cos(2 * math.pi * i / n), self.y + r * math.sin(2 * math.pi * i / n)) for i in range(n)]
        return Polygon(pts)


class _AreaBox:
    def __init__(self, area):
        self.area = area


class Polygon:
    def __init__(self, shell=None, holes=None):
        if not shell or len(shell) < 3:
            self.exterior = _Ring([])
            self.interiors = []
            self.is_empty = True
            self.area = 0.0
            self.bounds = (0.0, 0.0, 0.0, 0.0)
            self.centroid = Point(0.0, 0.0)
            return
        self.exterior = _Ring(shell)
        self.interiors = [_Ring(h) for h in (holes or []) if len(h) >= 3]
        sa, cx, cy = _ring_signed_area_centroid(self.exterior.coords)
        tot_a = abs(sa)
        wx, wy = cx * tot_a, cy * tot_a
        for h in self.interiors:
            ha, hcx, hcy = _ring_signed_area_centroid(h.coords)
            haa = abs(ha)
            tot_a = max(0.0, tot_a - haa)
            wx -= hcx * haa
            wy -= hcy * haa
        self.area = tot_a
        self.is_empty = self.area < 1e-9
        xs = [p[0] for p in self.exterior.coords]
        ys = [p[1] for p in self.exterior.coords]
        self.bounds = (min(xs), min(ys), max(xs), max(ys))
        self.centroid = Point(wx / tot_a, wy / tot_a) if tot_a > 1e-9 else Point(cx, cy)

    def contains(self, pt):
        if self.is_empty:
            return False
        x, y = pt.x, pt.y
        x0, y0, x1, y1 = self.bounds
        if x < x0 - 1e-9 or x > x1 + 1e-9 or y < y0 - 1e-9 or y > y1 + 1e-9:
            return False
        if not _pip(x, y, self.exterior.coords[:-1]):
            return False
        for h in self.interiors:
            if _pip(x, y, h.coords[:-1]):
                return False
        return True

    def buffer(self, dist):
        if self.is_empty or abs(dist) < 1e-9:
            return self
        cx, cy = self.centroid.x, self.centroid.y
        pts = self.exterior.coords[:-1]
        sa, _, _ = _ring_signed_area_centroid(self.exterior.coords)
        ccw = sa >= 0
        out = []
        n = len(pts)
        for i in range(n):
            p_prev = pts[(i - 1) % n]
            p_cur = pts[i]
            p_next = pts[(i + 1) % n]
            e1x, e1y = p_cur[0] - p_prev[0], p_cur[1] - p_prev[1]
            e2x, e2y = p_next[0] - p_cur[0], p_next[1] - p_cur[1]
            l1 = math.hypot(e1x, e1y) or 1.0
            l2 = math.hypot(e2x, e2y) or 1.0
            if ccw:
                n1 = (e1y / l1, -e1x / l1)
                n2 = (e2y / l2, -e2x / l2)
            else:
                n1 = (-e1y / l1, e1x / l1)
                n2 = (-e2y / l2, e2x / l2)
            nx, ny = n1[0] + n2[0], n1[1] + n2[1]
            nl = math.hypot(nx, ny)
            if nl < 1e-6:
                vx, vy = p_cur[0] - cx, p_cur[1] - cy
                vl = math.hypot(vx, vy) or 1.0
                nx, ny = vx / vl, vy / vl
            else:
                nx, ny = nx / nl, ny / nl
                denom = max(0.5, nx * n1[0] + ny * n1[1])
                nx, ny = nx / denom, ny / denom
            out.append((p_cur[0] + nx * dist, p_cur[1] + ny * dist))
        return Polygon(out)

    def intersects(self, other):
        if self.is_empty or other.is_empty:
            return False
        if isinstance(other, _MultiPoly):
            return any(self.intersects(g) for g in other.geoms)
        ax0, ay0, ax1, ay1 = self.bounds
        bx0, by0, bx1, by1 = other.bounds
        if ax1 < bx0 or bx1 < ax0 or ay1 < by0 or by1 < ay0:
            return False
        if other.contains(self.centroid) or self.contains(other.centroid):
            return True
        ap = self.exterior.coords
        bp = other.exterior.coords
        if any(other.contains(Point(p)) for p in ap[:-1]) or any(self.contains(Point(p)) for p in bp[:-1]):
            return True
        for i in range(len(ap) - 1):
            for j in range(len(bp) - 1):
                if _seg_intersect(ap[i], ap[i + 1], bp[j], bp[j + 1]):
                    return True
        return False

    def intersection(self, other):
        if not self.intersects(other):
            return _AreaBox(0.0)
        ax0, ay0, ax1, ay1 = self.bounds
        bx0, by0, bx1, by1 = other.bounds
        x0, y0 = max(ax0, bx0), max(ay0, by0)
        x1, y1 = min(ax1, bx1), min(ay1, by1)
        if x1 <= x0 or y1 <= y0:
            return _AreaBox(0.0)
        n_grid = 20
        dx, dy = (x1 - x0) / n_grid, (y1 - y0) / n_grid
        hits = 0
        for j in range(n_grid):
            py = y0 + (j + 0.5) * dy
            for i in range(n_grid):
                px = x0 + (i + 0.5) * dx
                pt = Point(px, py)
                if self.contains(pt) and other.contains(pt):
                    hits += 1
        return _AreaBox(hits * dx * dy)

    @property
    def minimum_rotated_rectangle(self):
        hull = _convex_hull(self.exterior.coords[:-1])
        if len(hull) < 3:
            x0, y0, x1, y1 = self.bounds
            return Polygon([(x0, y0), (x1, y0), (x1, y1), (x0, y1)])
        best = None
        nh = len(hull)
        for i in range(nh):
            p0, p1 = hull[i], hull[(i + 1) % nh]
            dx, dy = p1[0] - p0[0], p1[1] - p0[1]
            L = math.hypot(dx, dy)
            if L < 1e-9:
                continue
            ux, uy = dx / L, dy / L
            vx, vy = -uy, ux
            us = [p[0] * ux + p[1] * uy for p in hull]
            vs = [p[0] * vx + p[1] * vy for p in hull]
            u0, u1 = min(us), max(us)
            v0, v1 = min(vs), max(vs)
            area = (u1 - u0) * (v1 - v0)
            if best is None or area < best[0]:
                best = (area, ux, uy, vx, vy, u0, u1, v0, v1)
        _, ux, uy, vx, vy, u0, u1, v0, v1 = best
        corners = [
            (u0 * ux + v0 * vx, u0 * uy + v0 * vy),
            (u1 * ux + v0 * vx, u1 * uy + v0 * vy),
            (u1 * ux + v1 * vx, u1 * uy + v1 * vy),
            (u0 * ux + v1 * vx, u0 * uy + v1 * vy),
        ]
        return Polygon(corners)


class _MultiPoly:
    def __init__(self, geoms):
        self.geoms = [g for g in geoms if g and not g.is_empty]
        self.is_empty = not self.geoms
        if self.geoms:
            self.bounds = (
                min(g.bounds[0] for g in self.geoms),
                min(g.bounds[1] for g in self.geoms),
                max(g.bounds[2] for g in self.geoms),
                max(g.bounds[3] for g in self.geoms),
            )
        else:
            self.bounds = (0.0, 0.0, 0.0, 0.0)

    def contains(self, pt):
        if self.is_empty:
            return False
        x0, y0, x1, y1 = self.bounds
        if pt.x < x0 or pt.x > x1 or pt.y < y0 or pt.y > y1:
            return False
        return any(g.contains(pt) for g in self.geoms)

    def intersects(self, other):
        return any(g.intersects(other) for g in self.geoms)

    def buffer(self, dist):
        return _MultiPoly([g.buffer(dist) for g in self.geoms])


class LineString:
    def __init__(self, coords):
        self.coords = [(float(p[0]), float(p[1])) for p in coords]
        self.is_empty = len(self.coords) < 2
        self._cum = [0.0]
        for i in range(1, len(self.coords)):
            self._cum.append(self._cum[-1] + math.dist(self.coords[i - 1], self.coords[i]))
        self.length = self._cum[-1] if self._cum else 0.0

    def interpolate(self, dist):
        if not self.coords:
            return Point(0.0, 0.0)
        if dist <= 0:
            return Point(self.coords[0])
        if dist >= self.length:
            return Point(self.coords[-1])
        for i in range(1, len(self._cum)):
            if self._cum[i] >= dist:
                seg = self._cum[i] - self._cum[i - 1]
                t = (dist - self._cum[i - 1]) / seg if seg > 1e-9 else 0.0
                a, b = self.coords[i - 1], self.coords[i]
                return Point(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
        return Point(self.coords[-1])

    def clip(self, keep_fn):
        if self.is_empty:
            return []
        runs = []
        cur = []
        for i in range(len(self.coords) - 1):
            a, b = self.coords[i], self.coords[i + 1]
            L = math.dist(a, b)
            steps = max(1, int(math.ceil(L / 1.5)))
            for s in range(steps + (1 if i == len(self.coords) - 2 else 0)):
                t = s / steps
                px, py = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t
                if keep_fn(Point(px, py)):
                    cur.append((px, py))
                else:
                    if len(cur) >= 2:
                        runs.append(LineString(cur))
                    cur = []
        if len(cur) >= 2:
            runs.append(LineString(cur))
        return runs


def rotate_poly(poly, ang, origin):
    ox, oy = origin.x, origin.y
    ca, sa = math.cos(ang), math.sin(ang)

    def rot_ring(coords):
        out = []
        for x, y in coords[:-1]:
            dx, dy = x - ox, y - oy
            out.append((ox + dx * ca - dy * sa, oy + dx * sa + dy * ca))
        return out

    return Polygon(rot_ring(poly.exterior.coords), [rot_ring(h.coords) for h in poly.interiors])


def principal_angle(poly):
    r = poly.minimum_rotated_rectangle
    c = list(r.exterior.coords)
    e = [(c[i + 1][0] - c[i][0], c[i + 1][1] - c[i][1]) for i in range(2)]
    e.sort(key=lambda v: -math.hypot(*v))
    return math.atan2(e[0][1], e[0][0])


def cluster(vals, tol=0.7):
    vals = sorted(vals)
    out = [vals[0]]
    for v in vals[1:]:
        if v - out[-1] > tol:
            out.append(v)
        else:
            out[-1] = (out[-1] + v) / 2
    return out


def decompose(poly):
    ang = principal_angle(poly)
    c = poly.centroid
    rp = rotate_poly(poly, -ang, c)
    mrr_ratio = poly.area / poly.minimum_rotated_rectangle.area
    if mrr_ratio > 0.86:
        x0, z0, x1, z1 = rp.bounds
        lx, lz = (x0 + x1) / 2 - c.x, (z0 + z1) / 2 - c.y
        wx = c.x + lx * math.cos(ang) - lz * math.sin(ang)
        wz = c.y + lx * math.sin(ang) + lz * math.cos(ang)
        return [(wx, wz, x1 - x0, z1 - z0, ang, lx, lz)], ang, c, mrr_ratio
    allc = list(rp.exterior.coords) + [q for h in rp.interiors for q in h.coords]
    xs = cluster([p[0] for p in allc])
    zs = cluster([p[1] for p in allc])
    nx, nz = len(xs) - 1, len(zs) - 1
    inside = [[rp.contains(Point((xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2)) for i in range(nx)] for j in range(nz)]
    used = [[False] * nx for _ in range(nz)]
    rects = []
    while True:
        best = None
        for j in range(nz):
            for i in range(nx):
                if not inside[j][i] or used[j][i]:
                    continue
                i2 = i
                while i2 + 1 < nx and inside[j][i2 + 1] and not used[j][i2 + 1]:
                    i2 += 1
                j2 = j
                while j2 + 1 < nz and all(inside[j2 + 1][k] and not used[j2 + 1][k] for k in range(i, i2 + 1)):
                    j2 += 1
                a = (xs[i2 + 1] - xs[i]) * (zs[j2 + 1] - zs[j])
                j3 = j
                while j3 + 1 < nz and inside[j3 + 1][i] and not used[j3 + 1][i]:
                    j3 += 1
                i3 = i
                while i3 + 1 < nx and all(inside[k][i3 + 1] and not used[k][i3 + 1] for k in range(j, j3 + 1)):
                    i3 += 1
                b = (xs[i3 + 1] - xs[i]) * (zs[j3 + 1] - zs[j])
                for ii, jj, area in ((i2, j2, a), (i3, j3, b)):
                    if best is None or area > best[0]:
                        best = (area, i, j, ii, jj)
        if best is None:
            break
        _, i, j, i2, j2 = best
        for jj in range(j, j2 + 1):
            for ii in range(i, i2 + 1):
                used[jj][ii] = True
        x0, x1, z0, z1 = xs[i], xs[i2 + 1], zs[j], zs[j2 + 1]
        if min(x1 - x0, z1 - z0) < 2.2 or (x1 - x0) * (z1 - z0) < 10:
            continue
        lx, lz = (x0 + x1) / 2 - c.x, (z0 + z1) / 2 - c.y
        wx = c.x + lx * math.cos(ang) - lz * math.sin(ang)
        wz = c.y + lx * math.sin(ang) + lz * math.cos(ang)
        rects.append((wx, wz, x1 - x0, z1 - z0, ang, lx, lz))
    return rects, ang, c, mrr_ratio


def kind_of(name, w, d, n_rects):
    n = name or ''
    short, long_ = min(w, d), max(w, d)
    if '행각' in n or (n_rects > 1 and short < 7.5) or (short < 6.2 and long_ > 3.2 * short and not n.endswith('문')):
        return 'corridor'
    if n.endswith('문') or n.endswith('門'):
        return 'gate'
    if n.endswith('정') and not n.endswith('전정') or n.endswith('루') or n.endswith('대') and short < 8:
        return 'pavilion'
    if not n and short < 5.5 and long_ < 9:
        return 'annex'
    return 'hall'


def rect_world_pts(r):
    wx, wz, w, d, ang = r[:5]
    ca, sa = math.cos(ang), math.sin(ang)
    return [(wx + sx * w / 2 * ca - sz * d / 2 * sa, wz + sx * w / 2 * sa + sz * d / 2 * ca) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]


def sample_dem(points):
    if not points:
        return []
    proc = subprocess.run(
        ['node', os.path.join(ROOT, 'scripts/palaces/sample-dem.mjs')],
        input=json.dumps(points),
        capture_output=True,
        text=True,
        check=True,
    )
    return json.loads(proc.stdout)


def build_tomb(pid, src, reg_map, sites, ws, cache, origin, out_dir):
    toX = lambda lon: (lon - origin['lon']) * origin['kx']
    toZ = lambda lat: (origin['lat'] - lat) * origin['kz']

    reg = Polygon([(toX(lo), toZ(la)) for la, lo in reg_map[pid]])
    cx, cz = reg.centroid.x, reg.centroid.y
    rx0, rz0, rx1, rz1 = reg.bounds

    heroes = []
    for l in ws['heroLandmarks']:
        if l['id'].startswith('palace-'):
            continue
        x, z = toX(l['lon']), toZ(l['lat'])
        if isinstance(l.get('exclusionPoly'), list):
            p = Polygon([(toX(lo), toZ(la)) for la, lo in l['exclusionPoly']])
        elif isinstance(l.get('exclusionOutline'), list):
            k = l.get('exclusionScale', 1)
            p = Polygon([(x + dx * k, z + dz * k) for dx, dz in l['exclusionOutline']])
        else:
            p = Point(x, z).buffer(l.get('exclusionRadius', 52), 24)
        hp = p.buffer(l.get('exclusionMargin', 0) or 0)
        if hp.bounds[2] >= rx0 - 60 and hp.bounds[0] <= rx1 + 60 and hp.bounds[3] >= rz0 - 60 and hp.bounds[1] <= rz1 + 60:
            heroes.append((l['id'], hp))

    site = sites.get(pid, {})
    blds = []
    modern_polys = []
    for b in src['buildings']:
        if not b['ring']:
            continue
        fx0, fz0 = toX(b['ring'][0][1]), toZ(b['ring'][0][0])
        if fx0 < rx0 - 150 or fx0 > rx1 + 150 or fz0 < rz0 - 150 or fz0 > rz1 + 150:
            continue
        poly = Polygon(
            [(toX(lo), toZ(la)) for la, lo in b['ring']],
            [[(toX(lo), toZ(la)) for la, lo in h] for h in b.get('holes', [])],
        )
        if poly.is_empty or poly.area < 6:
            continue
        if not reg.contains(poly.centroid):
            continue
        name = b['name'] or ''
        hit = next((hid for hid, hp in heroes if hp.contains(poly.centroid) or hp.intersection(poly).area > 0.4 * poly.area), None)
        if hit:
            continue
        if any(m in name for m in MODERN) or b.get('cls') in MODERN_CLS or (b.get('h') or 0) > 12 or (site.get('namedOnly') and not name):
            modern_polys.append(poly)
            continue
        blds.append((b, poly))

    out = []
    bldg_samples = []
    others = _MultiPoly([pl for _, pl in blds])
    for b, poly in blds:
        name = b['name'] or ''
        rects, ang, c, ratio = decompose(poly)
        if not rects:
            continue
        mr = poly.minimum_rotated_rectangle
        mc = list(mr.exterior.coords)
        e1, e2 = math.dist(mc[0], mc[1]), math.dist(mc[1], mc[2])
        k = kind_of(name, e1, e2, len(rects)) if (len(rects) == 1 or name) else 'corridor'
        rec = {
            'name': name,
            'kind': k,
            'osm': b['id'],
            'area': round(poly.area, 1),
            'ratio': round(ratio, 2),
            'double': False,
            'noRidge': False,
            'plain': bool(site.get('plain')),
            'blue': False,
            'woldae': 0,
            'raise': 0,
            'hex': 0,
            'ujingak': False,
            'rects': [],
            'poly': [[round(x - cx, 2), round(z - cz, 2)] for x, z in poly.exterior.coords][:-1],
        }
        for r in rects:
            wx, wz, w, d, a = r[:5]
            if d > w:
                w, d, a = d, w, a + math.pi / 2
            vx, vz = -math.sin(a), math.cos(a)
            score = []
            for sg in (1, -1):
                hits = 0
                for dist in (d / 2 + 4, d / 2 + 8, d / 2 + 13):
                    for off in (-w / 4, 0, w / 4):
                        px = wx + sg * vx * dist + off * math.cos(a)
                        pz = wz + sg * vz * dist + off * math.sin(a)
                        if others.contains(Point(px, pz)) or not reg.contains(Point(px, pz)):
                            hits += 1
                score.append(hits - (0.5 if sg * vz > 0.3 else 0))
            front = 1 if score[0] <= score[1] else -1
            rec['rects'].append({'x': round(wx - cx, 2), 'z': round(wz - cz, 2), 'w': round(w, 2), 'd': round(d, 2), 'a': round(a, 5), 'f': front})
            for px, pz in rect_world_pts((wx, wz, w, d, a)) + [(wx, wz)]:
                bldg_samples.append((len(out), px, pz))
        out.append(rec)

    mine = _MultiPoly([Polygon([(x + cx, z + cz) for x, z in r['poly']]) for r in out])
    modern_u = _MultiPoly(modern_polys)
    for c in cache.get(pid, []):
        P = Polygon([(c['pts'][i], c['pts'][i + 1]) for i in range(0, len(c['pts']), 2)])
        if P.is_empty or not P.intersects(reg):
            continue
        if any(hp.contains(P.centroid) for _, hp in heroes):
            continue
        if P.intersection(mine).area > 0.3 * P.area:
            continue
        if 'chunk:' + c['c'] + ':' + str(c['i']) in site.get('skipChunk', []):
            continue
        inside = P.intersection(reg).area / P.area
        if inside < 0.5 or c['h'] > 9.5 or site.get('namedOnly') or P.intersection(modern_u).area > 0.3 * P.area:
            continue
        rects, ang, cc, ratio = decompose(P)
        if not rects:
            continue
        rec = {
            'name': '',
            'kind': 'annex',
            'osm': 'chunk:' + c['c'] + ':' + str(c['i']),
            'area': round(P.area, 1),
            'ratio': round(ratio, 2),
            'double': False,
            'noRidge': False,
            'plain': bool(site.get('plain')),
            'blue': False,
            'woldae': 0,
            'raise': 0,
            'hex': 0,
            'ujingak': False,
            'h': c['h'],
            'rects': [],
            'poly': [[round(x - cx, 2), round(z - cz, 2)] for x, z in P.exterior.coords][:-1],
        }
        for r in rects:
            wx, wz, w, d, a = r[:5]
            if d > w:
                w, d, a = d, w, a + math.pi / 2
            rec['rects'].append({'x': round(wx - cx, 2), 'z': round(wz - cz, 2), 'w': round(w, 2), 'd': round(d, 2), 'a': round(a, 5), 'f': 1})
            for px, pz in rect_world_pts((wx, wz, w, d, a)) + [(wx, wz)]:
                bldg_samples.append((len(out), px, pz))
        out.append(rec)

    existing_excl = next(
        (l.get('exclusionPoly') for l in ws['heroLandmarks'] if l.get('id') == f'palace-{pid}' and isinstance(l.get('exclusionPoly'), list)),
        None,
    )
    excl = Polygon([(toX(lo), toZ(la)) for la, lo in existing_excl]) if existing_excl else reg

    walls = []
    regb = reg.buffer(10)
    hero_union = _MultiPoly([hp for _, hp in heroes]).buffer(1.5)
    for wl in ([] if site.get('noWalls') else src['walls']):
        line = LineString([(toX(lo), toZ(la)) for la, lo in wl['line']])
        xs = [p[0] for p in line.coords]
        zs = [p[1] for p in line.coords]
        px0, pz0, px1, pz1 = regb.bounds
        if max(xs) < px0 or min(xs) > px1 or max(zs) < pz0 or min(zs) > pz1:
            continue
        segs = line.clip(lambda pt: regb.contains(pt) and not hero_union.contains(pt))
        for seg in segs:
            if seg.is_empty or seg.length < 4:
                continue
            steps = max(1, math.ceil(seg.length / 8))
            pts = [seg.interpolate(t * seg.length / steps) for t in range(steps + 1)]
            walls.append({'cls': wl['cls'], 'pts': [[p.x, p.y] for p in pts]})

    # Parse site features and prepare batched DEM queries
    mounds_info = []
    feats = []
    dem_pts = []
    dem_tags = []

    def add_dem(tag, wx, wz):
        idx = len(dem_pts)
        dem_pts.append([round(wx, 3), round(wz, 3)])
        dem_tags.append(tag)
        return idx

    # Region origin sample
    origin_idx = add_dem(('origin',), cx, cz)

    # Building samples
    bldg_dem_indices = []
    for bi, px, pz in bldg_samples:
        bldg_dem_indices.append((bi, add_dem(('bldg', bi), px, pz)))

    # Wall samples
    wall_dem_indices = []
    for wi, w in enumerate(walls):
        w_idxs = [add_dem(('wall', wi), p[0], p[1]) for p in w['pts']]
        wall_dem_indices.append(w_idxs)

    # Site features (defer Chamdo until Jeongjagak DEM & exact Singye/Donggye bounds are known)
    feat_jobs = []
    chamdo_specs = []
    for fi, f in enumerate(site.get('features', [])):
        t = f['t']
        if t == 'mound':
            fx, fz = toX(f['lon']), toZ(f['lat'])
            a = float(f['a'])
            ca, sa = math.cos(a), math.sin(a)
            rec = {**{k: v for k, v in f.items() if k not in ('lat', 'lon')}, 'x': round(fx - cx, 2), 'z': round(fz - cz, 2)}
            # hallAxis: 정자각 축이 봉분 방향과 다른 능 (헌릉)
            mounds_info.append((fx - cx, fz - cz, float(f.get('hallAxis', a))))
            ctr_idx = add_dem(('feat_ctr', fi), fx, fz)
            # DEM (u, v) grid: u in [-32, +44] step 4 m (20), v in [-28, +28] step 4 m (15)
            u0, u_step, nu = -32.0, 4.0, 20
            v0, v_step, nv = -28.0, 4.0, 15
            grid_idxs = []
            for iu in range(nu):
                u = u0 + iu * u_step
                for iv in range(nv):
                    v = v0 + iv * v_step
                    wx = fx + u * ca - v * sa
                    wz = fz + u * sa + v * ca
                    grid_idxs.append(add_dem(('mound_grid', fi), wx, wz))
            feat_jobs.append(('mound', len(feats), ctr_idx, (u0, u_step, nu, v0, v_step, nv, grid_idxs)))
            feats.append(rec)
        elif t == 'hongsal':
            fx, fz = toX(f['lon']), toZ(f['lat'])
            a = float(f['a'])
            ca, sa = math.cos(a), math.sin(a)
            rec = {**{k: v for k, v in f.items() if k not in ('lat', 'lon')}, 'x': round(fx - cx, 2), 'z': round(fz - cz, 2)}
            ctr_idx = add_dem(('hong_ctr', fi), fx, fz)
            corner_idxs = [
                add_dem(('hong_c', fi), fx + du * ca - dv * sa, fz + du * sa + dv * ca)
                for du, dv in ((-2.6, -1.2), (2.6, -1.2), (-2.6, 1.2), (2.6, 1.2))
            ]
            # Panwi (royal bowing platform) east/inside of Hongsalmun (+u = +3.8, -v = -3.4)
            pu, pv = 3.8, -3.4
            panwi_idxs = [
                add_dem(('panwi', fi), fx + (pu + du) * ca - (pv + dv) * sa, fz + (pu + du) * sa + (pv + dv) * ca)
                for du, dv in ((0.0, 0.0), (-2.1, -2.1), (2.1, -2.1), (2.1, 2.1), (-2.1, 2.1))
            ]
            feat_jobs.append(('hongsal', len(feats), ctr_idx, (corner_idxs, panwi_idxs)))
            feats.append(rec)
        elif t == 'bigak':
            fx, fz = toX(f['lon']), toZ(f['lat'])
            a = float(f['a'])
            ca, sa = math.cos(a), math.sin(a)
            rec = {**{k: v for k, v in f.items() if k not in ('lat', 'lon')}, 'x': round(fx - cx, 2), 'z': round(fz - cz, 2)}
            ctr_idx = add_dem(('bigak_ctr', fi), fx, fz)
            corner_idxs = [
                add_dem(('bigak_c', fi), fx + du * ca - dv * sa, fz + du * sa + dv * ca)
                for du, dv in ((-3.2, -3.2), (3.2, -3.2), (3.2, 3.2), (-3.2, 3.2))
            ]
            feat_jobs.append(('bigak', len(feats), ctr_idx, corner_idxs))
            feats.append(rec)
        elif t == 'chamdo':
            # via: ㄱ자로 꺾이는 참도의 모서리 (정릉). 마지막 구간은 모서리에서 정자각까지로 계산한다
            la0, lo0 = f.get('via') or f['from']
            la1, lo1 = f['to']
            x0, z0 = toX(lo0), toZ(la0)
            x1, z1 = toX(lo1), toZ(la1)
            a_path = math.atan2(z1 - z0, x1 - x0)
            rec = {
                't': 'chamdo',
                'name': f.get('name', ''),
                'x': round(x0 - cx, 2),
                'z': round(z0 - cz, 2),
                'a': round(a_path, 5),
                'est': bool(f.get('est', True)),
            }
            chamdo_specs.append((len(feats), f, x0, z0, x1, z1))
            feats.append(rec)

    # Tag royal Jeongjagak and Bigak Overture buildings with tomb axis + fine DEM samples
    bldg_extra_jobs = []
    for bi, rec in enumerate(out):
        name = rec['name']
        bx = sum(p[0] for p in rec['poly']) / len(rec['poly'])
        bz = sum(p[1] for p in rec['poly']) / len(rec['poly'])
        if '정자각' in name:
            rec['royalRole'] = 'jeongjagak'
            if mounds_info:
                best_m = min(mounds_info, key=lambda m: math.hypot(m[0] - bx, m[1] - bz))
                rec['tombAxis'] = round(best_m[2], 5)
            else:
                rec['tombAxis'] = 0.0
            a_up = rec['tombAxis']
            a_tr = a_up + math.pi / 2.0
            ca, sa = math.cos(a_tr), math.sin(a_tr)
            grid_idxs = []
            for du in (-8.5, 0.0, 8.5):
                for dv in (-6.5, 0.0, 6.5, 11.0):
                    wx = cx + bx + du * ca - dv * sa
                    wz = cz + bz + du * sa + dv * ca
                    grid_idxs.append(add_dem(('jjg_g', bi), wx, wz))
            # Yegam sunken burning pit position at rear-left (-u, -v)
            yu, yv = -9.5, -5.8
            yeg_idx = add_dem(('jjg_yeg', bi), cx + bx + yu * ca - yv * sa, cz + bz + yu * sa + yv * ca)
            bldg_extra_jobs.append(('jeongjagak', bi, grid_idxs, yeg_idx))
        elif '비각' in name or '신도비' in name:
            rec['royalRole'] = 'bigak'
            rec['monumental'] = ('신도비' in name)
            if mounds_info:
                best_m = min(mounds_info, key=lambda m: math.hypot(m[0] - bx, m[1] - bz))
                rec['tombAxis'] = round(best_m[2] + math.pi / 2.0, 5)
            else:
                rec['tombAxis'] = rec['rects'][0]['a'] if rec['rects'] else 0.0
            c_idx = add_dem(('bg_c', bi), cx + bx, cz + bz)
            bldg_extra_jobs.append(('bigak', bi, [c_idx], c_idx))

    # Execute first batched DEM query (origin, buildings, walls, mounds, hongsal, bigak)
    hs = sample_dem(dem_pts)
    y0 = hs[origin_idx]
    if y0 is None:
        raise RuntimeError(f'{pid}: origin DEM returned None')

    gmin, gmax = {}, {}
    for bi, idx in bldg_dem_indices:
        h = hs[idx]
        if h is None:
            continue
        gmin[bi] = min(gmin.get(bi, 1e9), h)
        gmax[bi] = max(gmax.get(bi, -1e9), h)
    for bi, rec in enumerate(out):
        rec['g0'] = round(gmin.get(bi, y0) - y0, 2)
        rec['g1'] = round(gmax.get(bi, y0) - y0, 2)

    for role, bi, g_idxs, yeg_idx in bldg_extra_jobs:
        vals = [hs[idx] - y0 for idx in g_idxs if hs[idx] is not None]
        if vals:
            out[bi]['gCtr'] = round(vals[len(vals) // 2], 2)
            out[bi]['gMin'] = round(min(vals), 2)
            out[bi]['gMax'] = round(max(vals), 2)
        if role == 'jeongjagak' and hs[yeg_idx] is not None:
            out[bi]['gYegam'] = round(hs[yeg_idx] - y0, 2)

    for w, w_idxs in zip(walls, wall_dem_indices):
        for p, idx in zip(w['pts'], w_idxs):
            h = hs[idx]
            p[0] = round(p[0] - cx, 2)
            p[1] = round(p[1] - cz, 2)
            p.append(round((h if h is not None else y0) - y0, 2))

    for job in feat_jobs:
        kind = job[0]
        if kind == 'mound':
            _, fi, ctr_idx, (u0, u_step, nu, v0, v_step, nv, grid_idxs) = job
            hc = hs[ctr_idx]
            feats[fi]['g'] = round((hc if hc is not None else y0) - y0, 2)
            gh = [round((hs[idx] if hs[idx] is not None else y0) - y0, 2) for idx in grid_idxs]
            feats[fi]['demGrid'] = {
                'u0': u0, 'uStep': u_step, 'nu': nu,
                'v0': v0, 'vStep': v_step, 'nv': nv,
                'h': gh,
            }
        elif kind == 'hongsal':
            _, fi, ctr_idx, (corner_idxs, panwi_idxs) = job
            hc = hs[ctr_idx]
            feats[fi]['g'] = round((hc if hc is not None else y0) - y0, 2)
            cvals = [(hs[idx] if hs[idx] is not None else y0) - y0 for idx in corner_idxs]
            feats[fi]['g0'] = round(min(cvals), 2)
            feats[fi]['g1'] = round(max(cvals), 2)
            pvals = [(hs[idx] if hs[idx] is not None else y0) - y0 for idx in panwi_idxs]
            feats[fi]['gPanwi'] = round(pvals[0], 2)
            feats[fi]['gPanwi0'] = round(min(pvals), 2)
        elif kind == 'bigak':
            _, fi, ctr_idx, corner_idxs = job
            hc = hs[ctr_idx]
            feats[fi]['g'] = round((hc if hc is not None else y0) - y0, 2)
            cvals = [(hs[idx] if hs[idx] is not None else y0) - y0 for idx in corner_idxs]
            feats[fi]['g0'] = round(min(cvals), 2)
            feats[fi]['g1'] = round(max(cvals), 2)

    # Compute exact Jeongjagak Woldae/Singye/Donggye footprints (matching gen_palaces.py royal_jeongjagak)
    jjg_geom = []
    for rec in out:
        if rec.get('royalRole') != 'jeongjagak':
            continue
        pts = rec['poly']
        jcx = sum(p[0] for p in pts) / len(pts)
        jcz = sum(p[1] for p in pts) / len(pts)
        a_up = rec.get('tombAxis', 0.0)
        a_tr = a_up + math.pi / 2.0
        ca, sa = math.cos(a_tr), math.sin(a_tr)
        us_p = [(p[0] - jcx) * ca + (p[1] - jcz) * sa for p in pts]
        vs_p = [-(p[0] - jcx) * sa + (p[1] - jcz) * ca for p in pts]
        span_u = max(us_p) - min(us_p)
        span_v = max(vs_p) - min(vs_p)
        W_m = max(10.2, min(14.8, span_u * 0.86))
        D_m = max(5.4, min(7.2, span_v * 0.42))
        D_p = max(4.4, min(6.0, span_v * 0.36))
        v_m_ctr = -D_p * 0.35
        v_m1 = v_m_ctr + D_m * 0.5
        v_p1 = v_m1 + D_p
        wu = W_m * 0.5 + 2.35
        wv1 = v_p1 + 2.05
        g0_j = rec.get('gMin', rec['g0'])
        g1_j = rec.get('gMax', rec['g1'])
        g_ctr_j = rec.get('gCtr', 0.5 * (g0_j + g1_j))
        y_wol = max(g_ctr_j + 0.92, g1_j + 0.38)
        n_st = max(3, min(6, int(round((y_wol - g0_j) / 0.30))))
        singye_v_end = wv1 + 0.22 + n_st * 0.38
        donggye_u_end = wu + 0.22 + n_st * 0.38
        donggye_v = v_m1 + D_p * 0.45
        jjg_geom.append({
            'jcx': jcx, 'jcz': jcz, 'ca': ca, 'sa': sa,
            'wu': wu, 'wv1': wv1, 'n_st': n_st,
            'singye_v_end': singye_v_end,
            'donggye_u_end': donggye_u_end,
            'donggye_v': donggye_v,
        })

    # Second batched DEM query for Chamdo & East Eodo L-turn spur aligned cleanly to each Jeongjagak
    if chamdo_specs:
        ch_dem_pts = []

        def add_ch_dem(wx, wz):
            idx = len(ch_dem_pts)
            ch_dem_pts.append([round(wx, 3), round(wz, 3)])
            return idx

        chamdo_jobs = []
        for feat_idx, f, x0, z0, x1, z1 in chamdo_specs:
            dx, dz = x1 - x0, z1 - z0
            L_tot = math.hypot(dx, dz) or 1.0
            ux, uz = dx / L_tot, dz / L_tot
            vx, vz = -uz, ux
            start_off = VIA_R if f.get('via') else float(f.get('startAfter', 1.6))
            sx0, sz0 = x0 - cx, z0 - cz
            sx1, sz1 = x1 - cx, z1 - cz

            jjg = min(jjg_geom, key=lambda j: math.hypot(j['jcx'] - sx1, j['jcz'] - sz1)) if jjg_geom else None
            if jjg is not None:
                jcx, jcz, ca, sa = jjg['jcx'], jjg['jcz'], jjg['ca'], jjg['sa']
                u_j0 = (sx0 - jcx) * ca + (sz0 - jcz) * sa
                v_j0 = -(sx0 - jcx) * sa + (sz0 - jcz) * ca
                du_j = ux * ca + uz * sa
                dv_j = -ux * sa + uz * ca
                # Terminate cleanly at singye_v_end + 0.10 (+ tiny angular margin so full Chamdo width stays clear)
                v_end_target = jjg['singye_v_end'] + 0.10 + abs(du_j) * 1.80
                if dv_j < -0.2:
                    s_end = (v_end_target - v_j0) / dv_j
                else:
                    s_end = L_tot - float(f.get('stopBefore', 12.5))
                L_walk = max(6.0, s_end - start_off)
            else:
                L_walk = max(6.0, L_tot - start_off - float(f.get('stopBefore', 12.5)))

            n_seg = max(4, int(math.ceil(L_walk / 2.5)))
            path = []
            if f.get('via'):
                gx, gz = toX(f['from'][1]), toZ(f['from'][0])
                L0 = math.hypot(x0 - gx, z0 - gz)
                wx, wz = (x0 - gx) / L0, (z0 - gz) / L0
                s0, s1 = float(f.get('startAfter', 1.6)), L0 - VIA_R
                n0 = max(2, int(math.ceil((s1 - s0) / 2.5)))
                path += [(gx + wx * (s0 + (s1 - s0) * k / n0), gz + wz * (s0 + (s1 - s0) * k / n0)) for k in range(n0 + 1)]
                for k in range(1, 5):
                    t = k / 5.0
                    p, q = VIA_R * (1 - t) ** 2, VIA_R * t * t
                    path.append((x0 - wx * p + ux * q, z0 - wz * p + uz * q))
            path += [(x0 + ux * (start_off + L_walk * k / n_seg), z0 + uz * (start_off + L_walk * k / n_seg)) for k in range(n_seg + 1)]
            stations = []
            for k, (px, pz) in enumerate(path):
                pa, pb = path[max(0, k - 1)], path[min(len(path) - 1, k + 1)]
                tL = math.hypot(pb[0] - pa[0], pb[1] - pa[1]) or 1.0
                vx, vz = -(pb[1] - pa[1]) / tL, (pb[0] - pa[0]) / tL
                c_i = add_ch_dem(px, pz)
                l_i = add_ch_dem(px - vx * 1.8, pz - vz * 1.8)
                r_i = add_ch_dem(px + vx * 1.8, pz + vz * 1.8)
                stations.append((px - cx, pz - cz, c_i, l_i, r_i))

            # Route East Eodo L-turn spur cleanly outside Singye & Woldae, curving smoothly uphill to East Donggye stair
            spur_stations = []
            if jjg is not None:
                jcx, jcz, ca, sa = jjg['jcx'], jjg['jcz'], jjg['ca'], jjg['sa']
                v_spur = jjg['singye_v_end'] + 0.90
                u_j0 = (sx0 - jcx) * ca + (sz0 - jcz) * sa
                v_j0 = -(sx0 - jcx) * sa + (sz0 - jcz) * ca
                du_j = ux * ca + uz * sa
                dv_j = -ux * sa + uz * ca
                s_br = (v_spur - v_j0) / dv_j if dv_j < -0.2 else (start_off + L_walk - 0.80)
                u_br = u_j0 + s_br * du_j
                u_start = u_br + 1.56  # 0.03 m clear of Chamdo right curb (+1.53)
                u_turn = jjg['donggye_u_end'] + 0.88  # inner curb at donggye_u_end + 0.10 (zero overlap!)
                v_donggye_end = jjg['donggye_v'] - 0.65
                r_arc = min(1.40, max(0.95, (u_turn - u_start) * 0.25))

                uv_pts = []
                # Leg 1: Eastward along +u at v = v_spur
                L1 = max(0.6, (u_turn - r_arc) - u_start)
                n1 = max(2, int(math.ceil(L1 / 2.2)))
                for k in range(n1 + 1):
                    uv_pts.append((u_start + L1 * k / n1, v_spur))
                # Smooth 90-deg circular bend around SE Woldae corner
                n_arc = 4
                for k in range(1, n_arc + 1):
                    phi = (math.pi * 0.5) * k / n_arc
                    uv_pts.append(((u_turn - r_arc) + r_arc * math.sin(phi), (v_spur - r_arc) + r_arc * math.cos(phi)))
                # Leg 2: Uphill along -v at u = u_turn cleanly to East Donggye stair bottom
                v_leg2_start = v_spur - r_arc
                L2 = max(0.6, v_leg2_start - v_donggye_end)
                n2 = max(2, int(math.ceil(L2 / 2.2)))
                for k in range(1, n2 + 1):
                    uv_pts.append((u_turn, v_leg2_start - L2 * k / n2))

                world_pts = [
                    (cx + jcx + pu * ca - pv * sa, cz + jcz + pu * sa + pv * ca)
                    for pu, pv in uv_pts
                ]
                for k in range(len(world_pts)):
                    px, pz = world_pts[k]
                    p_prev = world_pts[max(0, k - 1)]
                    p_next = world_pts[min(len(world_pts) - 1, k + 1)]
                    tdx, tdz = p_next[0] - p_prev[0], p_next[1] - p_prev[1]
                    tL = math.hypot(tdx, tdz) or 1.0
                    nvx, nvz = -tdz / tL, tdx / tL
                    c_i = add_ch_dem(px, pz)
                    l_i = add_ch_dem(px - nvx * 0.9, pz - nvz * 0.9)
                    r_i = add_ch_dem(px + nvx * 0.9, pz + nvz * 0.9)
                    spur_stations.append((px - cx, pz - cz, c_i, l_i, r_i))

            chamdo_jobs.append((feat_idx, stations, spur_stations))

        ch_hs = sample_dem(ch_dem_pts)
        for feat_idx, stations, spur_stations in chamdo_jobs:
            pts_out = []
            for lx, lz, ci, li, ri in stations:
                hc = (ch_hs[ci] if ch_hs[ci] is not None else y0) - y0
                hl = (ch_hs[li] if ch_hs[li] is not None else y0) - y0
                hr = (ch_hs[ri] if ch_hs[ri] is not None else y0) - y0
                pts_out.append([round(lx, 2), round(lz, 2), round(hc, 2), round(min(hc, hl, hr), 2)])
            spur_out = []
            for lx, lz, ci, li, ri in spur_stations:
                hc = (ch_hs[ci] if ch_hs[ci] is not None else y0) - y0
                hl = (ch_hs[li] if ch_hs[li] is not None else y0) - y0
                hr = (ch_hs[ri] if ch_hs[ri] is not None else y0) - y0
                spur_out.append([round(lx, 2), round(lz, 2), round(hc, 2), round(min(hc, hl, hr), 2)])
            feats[feat_idx]['pts'] = pts_out
            feats[feat_idx]['spur'] = spur_out
            feats[feat_idx]['g'] = pts_out[0][2]

    lat = origin['lat'] - cz / origin['kz']
    lon = origin['lon'] + cx / origin['kx']
    data = {
        'id': pid,
        'lat': round(lat, 6),
        'lon': round(lon, 6),
        'demY': round(y0, 2),
        'buildings': out,
        'walls': walls,
        'features': feats,
        'wallH': site.get('wallH'),
        'region': [[round(x - cx, 2), round(z - cz, 2)] for x, z in reg.exterior.coords][:-1],
        'excl': [[round(x - cx, 2), round(z - cz, 2)] for x, z in excl.exterior.coords][:-1],
    }
    os.makedirs(out_dir, exist_ok=True)
    out_path = os.path.join(out_dir, f'{pid}.json')
    with open(out_path, 'w', encoding='utf-8') as fp:
        json.dump(data, fp, ensure_ascii=False)
    print(f'[prepare_royal_tombs] {pid}: bldgs={len(out)} walls={len(walls)} feats={len(feats)} demPts={len(dem_pts)} -> {out_path}')
    return data


def main():
    ap = argparse.ArgumentParser(description='Prepare Seoul UNESCO Joseon Royal Tomb build JSONs.')
    ap.add_argument('--out-dir', default=os.path.join(ROOT, 'build', 'palaces'), help='Output directory for <pid>.json')
    ap.add_argument('pids', nargs='*', help='Royal tomb IDs (defaults to all 6 Seoul UNESCO tombs)')
    args = ap.parse_args()

    pids = args.pids if args.pids else list(ROYAL_TOMB_PIDS)
    unknown = [p for p in pids if p not in ROYAL_TOMB_PIDS]
    if unknown:
        raise SystemExit(f'Unsupported non-royal-tomb IDs: {unknown}. Allowed: {ROYAL_TOMB_PIDS}')

    src = json.load(open(os.path.join(ROOT, 'data/palaces/overture-palaces.json'), encoding='utf-8'))
    reg_map = json.load(open(os.path.join(ROOT, 'data/palaces/regions.json'), encoding='utf-8'))
    sites = json.load(open(os.path.join(ROOT, 'data/palaces/sites.json'), encoding='utf-8'))
    ws = json.load(open(os.path.join(ROOT, 'public/data/world-static.json'), encoding='utf-8'))
    cache_path = os.path.join(ROOT, 'data/palaces/chunk-cache.json')
    cache = json.load(open(cache_path, encoding='utf-8')) if os.path.exists(cache_path) else {}
    origin = json.load(open(os.path.join(ROOT, 'public/chunks/manifest.json'), encoding='utf-8'))['origin']

    for pid in pids:
        build_tomb(pid, src, reg_map, sites, ws, cache, origin, args.out_dir)


if __name__ == '__main__':
    main()
