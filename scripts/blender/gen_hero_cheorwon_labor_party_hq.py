"""Former Workers' Party office, Cheorwon: a roofless three storey shell.

python3 scripts/blender/gen_hero_cheorwon_labor_party_hq.py
Game frame: metres, +Y up, front facing +Z. The Sculpt class below is shared by
the other Cheorwon, Hwacheon and Yanggu generators.
"""
from math import atan2, cos, floor, hypot, pi, sin, sqrt, tau
from pathlib import Path
from random import Random

import bpy
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt

ROOT = Path(__file__).resolve().parents[2]


def rgb(code):
    out = []
    for i in (0, 2, 4):
        v = int(code[i:i + 2], 16) / 255
        out.append(v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4)
    return tuple(out)


def tone(color, k):
    if isinstance(color, str):
        color = rgb(color)
    return tuple(min(1, max(0, v * k)) for v in color)


def mix(a, b, t):
    a, b = (rgb(v) if isinstance(v, str) else v for v in (a, b))
    t = min(1, max(0, t))
    return tuple(p + (q - p) * t for p, q in zip(a, b))


def _hash(x, y, z):
    n = (x * 374761393 + y * 668265263 + z * 2147483647 + 1013904223) & 0xffffffff
    n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff
    return ((n ^ (n >> 16)) & 0xffff) / 0xffff


def noise(x, y, z=0.0):
    """Smooth value noise, 0 to 1."""
    i, j, k = floor(x), floor(y), floor(z)
    u, v, w = (t * t * (3 - 2 * t) for t in (x - i, y - j, z - k))
    out = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1):
                out += (_hash(i + a, j + b, k + c) * (u if a else 1 - u)
                        * (v if b else 1 - v) * (w if c else 1 - w))
    return out


def inside(p, loop):
    x, y, hit = p[0], p[1], False
    for (a, b), (c, d) in zip(loop, loop[1:] + loop[:1]):
        if (b > y) != (d > y) and x < (c - a) * (y - b) / (d - b) + a:
            hit = not hit
    return hit


def area(loop):
    return sum(a * d - c * b for (a, b), (c, d) in zip(loop, loop[1:] + loop[:1])) / 2


def arch(x, y0, y1, w, n=8):
    """Round headed opening, counterclockwise."""
    r = w / 2
    return [(x - r, y0), (x + r, y0)] + [
        (x + r * cos(i * pi / n), y1 - r + r * sin(i * pi / n)) for i in range(n + 1)]


def rect(x0, x1, y0, y1):
    return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]


class Sculpt:
    """Two draws: matte vertex colours and an emissive 'glow' surface."""

    def __init__(self, name, seed=7, rough=.92):
        self.name, self.rough = name, rough
        self.rng = Random(seed)
        self.data = {False: ([], [], [], []), True: ([], [], [], [])}

    def face(self, points, color, glow=False, smooth=False):
        verts, faces, colors, soft = self.data[glow]
        n = len(verts)
        verts.extend(points)
        faces.append(tuple(range(n, n + len(points))))
        if isinstance(color, str):
            color = rgb(color)
        if not isinstance(color[0], (tuple, list, str)):
            color = [color] * len(points)
        colors.append([rgb(c) if isinstance(c, str) else c for c in color])
        soft.append(smooth)

    def box(self, center, size, color, yaw=0, glow=False, vary=.08, under=.62, bottom=True):
        """Upright block with a darker underside. yaw turns +Z towards +X."""
        cx, cy, cz = center
        w, h, d = (v / 2 for v in size)
        c, s = cos(yaw), sin(yaw)
        k = 1 + (self.rng.random() - .5) * 2 * vary
        color = tone(color, k)

        def at(x, y, z):
            return cx + x * c + z * s, cy + y, cz - x * s + z * c
        low, dim = tone(color, .86), tone(color, under)
        self.face([at(-w, h, d), at(w, h, d), at(w, h, -d), at(-w, h, -d)], tone(color, 1.06), glow)
        if bottom:
            self.face([at(-w, -h, -d), at(w, -h, -d), at(w, -h, d), at(-w, -h, d)], dim, glow)
        for (x0, z0), (x1, z1) in [((-w, d), (w, d)), ((w, d), (w, -d)),
                                   ((w, -d), (-w, -d)), ((-w, -d), (-w, d))]:
            self.face([at(x0, -h, z0), at(x1, -h, z1), at(x1, h, z1), at(x0, h, z0)],
                      [low, low, color, color], glow)

    def beam(self, a, b, w, h, color, glow=False, vary=.04):
        """Rectangular bar between two points, h measured upwards."""
        a, b = Vector(a), Vector(b)
        d = (b - a).normalized()
        side = d.cross(Vector((0, 1, 0)))
        side = side.normalized() if side.length > 1e-4 else Vector((1, 0, 0))
        up = side.cross(d).normalized()
        color = tone(color, 1 + (self.rng.random() - .5) * 2 * vary)
        ring = [side * w / 2 - up * h / 2, side * w / 2 + up * h / 2,
                -side * w / 2 + up * h / 2, -side * w / 2 - up * h / 2]
        A, B = [tuple(a + r) for r in ring], [tuple(b + r) for r in ring]
        for i in range(4):
            j = (i + 1) % 4
            self.face([A[i], A[j], B[j], B[i]], tone(color, (.95, 1.05, .95, .66)[i]), glow)
        self.face(A[::-1], color, glow)
        self.face(B, color, glow)

    def cable(self, points, r, color, sides=5, glow=False):
        """Round smooth tube along a polyline."""
        points = [Vector(p) for p in points]
        rings = []
        for i, p in enumerate(points):
            d = (points[min(i + 1, len(points) - 1)] - points[max(i - 1, 0)]).normalized()
            side = d.cross(Vector((0, 1, 0)))
            side = side.normalized() if side.length > 1e-4 else Vector((1, 0, 0))
            up = side.cross(d)
            rings.append([tuple(p + r * (side * cos(k * tau / sides) + up * sin(k * tau / sides)))
                          for k in range(sides)])
        for A, B in zip(rings, rings[1:]):
            for i in range(sides):
                j = (i + 1) % sides
                self.face([A[i], A[j], B[j], B[i]], color, glow, True)

    def lathe(self, x, z, profile, color, sides=12, smooth=True, cap=True, glow=False, phase=0,
              a0=0, a1=tau):
        """Turned solid, profile rows (radius, height[, colour]) from bottom to top."""
        def ring(r, y):
            return [(x + r * sin(phase + a0 + (a1 - a0) * i / sides), y,
                     z + r * cos(phase + a0 + (a1 - a0) * i / sides)) for i in range(sides + 1)]
        rows = [(p[0], p[1], p[2] if len(p) > 2 else color) for p in profile]
        for (r, y, ca), (s, t, cb) in zip(rows, rows[1:]):
            A, B = ring(r, y), ring(s, t)
            for i in range(sides):
                if s < 1e-4:
                    self.face([A[i], A[i + 1], B[i]], [ca, ca, cb], glow, smooth)
                elif r < 1e-4:
                    self.face([A[i], B[i + 1], B[i]], [ca, cb, cb], glow, smooth)
                else:
                    self.face([A[i], A[i + 1], B[i + 1], B[i]], [ca, ca, cb, cb], glow, smooth)
        if cap and rows[-1][0] > 1e-4:
            self.face(ring(*rows[-1][:2])[:-1], rows[-1][2], glow)

    def sheet(self, outer, holes, place, paint, step=1.0, points=(), up=False, flip=False,
              smooth=True):
        """Triangulated plane region with interior samples for painted stains.

        place(u, v, d) gives a position, points are extra (u, v, depth, colour).
        """
        loops = [list(outer)] + [list(h) for h in holes]
        coords, depth, colors, edges = [], [], [], []
        for loop in loops:
            n = len(coords)
            for i, (a, b) in enumerate(loop):
                coords.append(Vector((a, b)))
                depth.append(0)
                colors.append(None)
                edges.append((n + i, n + (i + 1) % len(loop)))
        xs, ys = [p[0] for p in outer], [p[1] for p in outer]
        fixed = [(p[0], p[1]) for p in points]
        cu = max(1, round((max(xs) - min(xs)) / step))
        cv = max(1, round((max(ys) - min(ys)) / step))
        for i in range(1, cu):
            for j in range(1, cv):
                p = (min(xs) + (i + (self.rng.random() - .5) * .5) * (max(xs) - min(xs)) / cu,
                     min(ys) + (j + (self.rng.random() - .5) * .5) * (max(ys) - min(ys)) / cv)
                if (inside(p, loops[0]) and not any(inside(p, h) for h in loops[1:])
                        and not any(hypot(p[0] - q[0], p[1] - q[1]) < step * .3 for q in fixed)):
                    coords.append(Vector(p))
                    depth.append(0)
                    colors.append(None)
        for a, b, d, c in points:
            coords.append(Vector((a, b)))
            depth.append(d)
            colors.append(c)
        verts, _, faces, origin, _, _ = delaunay_2d_cdt(coords, edges, [], 0, 1e-5)
        for f in faces:
            mid = [sum(verts[i][k] for i in f) / 3 for k in (0, 1)]
            if not inside(mid, loops[0]) or any(inside(mid, h) for h in loops[1:]):
                continue
            pts, cols = [], []
            for i in (f if not flip else f[::-1]):
                src = origin[i][0] if origin[i] else 0
                pts.append(place(verts[i][0], verts[i][1], depth[src]))
                cols.append(colors[src] or paint(verts[i][0], verts[i][1]))
            self.face(pts, cols, False, smooth and not any(abs(depth[origin[i][0]]) > 1e-6
                                                          for i in f if origin[i]))

    def wall(self, a, b, outer, holes, thick, paint, step=1.0, points=(), inner=None, reveal=None,
             back=True):
        """Pierced wall from plan point a to b, outer face to the right of a -> b seen from above."""
        ax, az = a
        L = hypot(b[0] - ax, b[1] - az)
        ux, uz = (b[0] - ax) / L, (b[1] - az) / L
        nx, nz = -uz, ux

        def place(u, v, d):
            return ax + ux * u + nx * d, v, az + uz * u + nz * d
        if area(outer) < 0:
            outer = outer[::-1]
        holes = [h if area(h) > 0 else h[::-1] for h in holes]
        self.sheet(outer, holes, place, paint, step, points)
        if back:
            self.sheet(outer, holes, lambda u, v, d: place(u, v, -thick), inner or paint, step * 1.7,
                       flip=True)
        reveal = reveal or (lambda u, v: tone(paint(u, v), .72))
        for loop, sign in [(outer, 1)] + [(h, -1) for h in holes]:
            for p, q in zip(loop, loop[1:] + loop[:1]):
                if abs(p[1] - q[1]) < 1e-6 and p[1] == min(v for _, v in outer):
                    continue
                pts = [place(*p, 0), place(*p, -thick), place(*q, -thick), place(*q, 0)]
                cp, cq = reveal(*p), reveal(*q)
                cols = [cp, tone(cp, .8), tone(cq, .8), cq]
                self.face(pts if sign > 0 else pts[::-1], cols if sign > 0 else cols[::-1])

    def ground(self, xs, zs, height, paint, smooth=True):
        """Terrain patch over a grid, height(x, z) and paint(x, y, z)."""
        P = [[(x, height(x, z), z) for x in xs] for z in zs]
        for j in range(len(zs) - 1):
            for i in range(len(xs) - 1):
                q = [P[j + 1][i], P[j + 1][i + 1], P[j][i + 1], P[j][i]]
                self.face(q, [paint(*p) for p in q], False, smooth)

    def rock(self, center, size, color, sides=7, rows=4, rough=.22, moss=None):
        """Irregular boulder with a flat hidden base."""
        cx, cy, cz = center
        w, h, d = size
        s = self.rng.random() * 90
        R = []
        for j in range(rows + 1):
            t = j / rows
            r = (1 - .52 * t ** 2.6) * (1 if j else .92)
            R.append([(cx + w / 2 * r * (1 + rough * 2 * (noise(i * 1.7 + s, j * 1.3) - .5)) * cos(i * tau / sides + j * .2),
                       cy + h * t ** .8 * (1 - rough * .5 * noise(i + s, 7)),
                       cz - d / 2 * r * (1 + rough * 2 * (noise(j * 1.9, i * 1.1 + s) - .5)) * sin(i * tau / sides + j * .2))
                      for i in range(sides)])
        for j in range(rows):
            for i in range(sides):
                k = (i + 1) % sides
                c = tone(color, .8 + .4 * noise(i * 2.3 + s, j * 1.7))
                if moss and j == rows - 1:
                    c = mix(c, moss, .5)
                self.face([R[j][i], R[j][k], R[j + 1][k], R[j + 1][i]],
                          [tone(c, .72 if j == 0 else 1)] * 2 + [c, c])
        self.face(R[-1], tone(color, 1.08) if not moss else moss)

    def pine(self, x, y, z, h, lean=(0, 0), spread=1.0, clumps=7):
        """Red pine: bare crooked trunk under flat layered needle pads."""
        k = self.rng
        path = [(x + lean[0] * t ** 1.4 * h + .09 * h * sin(3.1 * t + x) * t, y + h * t,
                 z + lean[1] * t ** 1.4 * h) for t in (0, .3, .6, .88)]
        for i, (p, q) in enumerate(zip(path, path[1:])):
            self.cable([p, q], .021 * h * (1 - .24 * i), mix('5a4a3e', '95603f', i * .5), 5)
        for i in range(clumps):
            t = .56 + .44 * i / max(1, clumps - 1)
            a = i * 2.4 + x
            reach = spread * h * .24 * (1.12 - t) / .5
            bx, bz = (x + lean[0] * t ** 1.4 * h + reach * cos(a), z + lean[1] * t ** 1.4 * h + reach * sin(a))
            by = y + h * t
            r = spread * h * (.17 + .05 * k.random()) * (1.32 - .5 * t)
            if reach > .3:
                self.cable([(x + lean[0] * t ** 1.4 * h, by - .05 * h, z + lean[1] * t ** 1.4 * h),
                            (bx, by, bz)], .008 * h, '5d3f2e', 4)
            green = mix('2f4630', '55683c', k.random())
            n = 7
            low = [(bx + r * (.8 + .4 * k.random()) * sin(j * tau / n), by - .02 * h * k.random(),
                    bz + r * (.8 + .4 * k.random()) * cos(j * tau / n)) for j in range(n)]
            mid = [(bx + r * (.45 + .3 * k.random()) * sin((j + .5) * tau / n), by + r * (.3 + .16 * k.random()),
                    bz + r * (.45 + .3 * k.random()) * cos((j + .5) * tau / n)) for j in range(n)]
            top, bot = (bx, by + r * .6, bz), (bx, by + r * .06, bz)
            for j in range(n):
                q = (j + 1) % n
                c = tone(green, .85 + .35 * k.random())
                dark = tone(c, .62)
                self.face([low[j], low[q], mid[j]], [dark, dark, c])
                self.face([low[q], mid[q], mid[j]], [dark, c, c])
                self.face([mid[j], mid[q], top], [c, c, tone(c, 1.35)])
                self.face([low[q], low[j], bot], tone(c, .5))

    def save(self, lift=0):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        for glow, (verts, faces, colors, soft) in self.data.items():
            if not faces:
                continue
            index, ids, shared = {}, [], []
            for v in verts:
                key = tuple(round(c, 4) for c in v)
                if key not in index:
                    index[key] = len(shared)
                    shared.append((key[0], -key[2], key[1] + lift))
                ids.append(index[key])
            keep = [i for i, f in enumerate(faces) if len({ids[v] for v in f}) == len(f)]
            mesh = bpy.data.meshes.new(self.name)
            mesh.from_pydata(shared, [], [tuple(ids[v] for v in faces[i]) for i in keep])
            layer = mesh.color_attributes.new(name='Color', type='BYTE_COLOR', domain='CORNER')
            for poly, i in zip(mesh.polygons, keep):
                poly.use_smooth = soft[i]
                for loop, c in zip(poly.loop_indices, colors[i]):
                    layer.data[loop].color = (*c, 1)
            mat = bpy.data.materials.new('night glow' if glow else 'weathered surface')
            mat.use_nodes = True
            mat.use_backface_culling = True
            tree = mat.node_tree
            slot = tree.nodes['Principled BSDF'].inputs
            slot['Roughness'].default_value = .6 if glow else self.rough
            slot['Metallic'].default_value = 0
            paint = tree.nodes.new('ShaderNodeVertexColor')
            paint.layer_name = 'Color'
            tree.links.new(paint.outputs['Color'], slot['Base Color'])
            if glow:
                slot['Emission Color'].default_value = (1, .74, .42, 1)
                slot['Emission Strength'].default_value = 1
            mesh.materials.append(mat)
            bpy.context.scene.collection.objects.link(bpy.data.objects.new(mat.name, mesh))
            mesh.calc_loop_triangles()
            print(self.name, mat.name, len(mesh.loop_triangles), 'triangles')
        out = ROOT / 'public/models/heroes' / f'{self.name}.glb'
        bpy.ops.export_scene.gltf(filepath=str(out), export_format='GLB', export_yup=True,
                                  export_animations=False, export_normals=True)


# The shell.

HALF, FRONT, REAR = 17.75, 5.45, -5.45
BAY, WINGS = 2.9, [4.32, 7.05, 9.0, 11.6, 13.55, 16.15]
FLOORS = [(.35, 2.95), (4.85, 6.85), (8.35, 10.35)]


def plaster(seed, brick=.80):
    def paint(u, v):
        n = noise(u * .55 + seed, v * .4, seed)
        fine = noise(u * 2.6, v * 1.9 + seed, 3)
        streak = noise(u * 2.4 + seed, v * .16, 9)
        c = mix('948b76', 'c4bba4', n * .7 + fine * .4)
        c = mix(c, '4f4d47', max(0, streak - .52) * 1.7 * min(1, max(.15, v / 9)))
        bare = noise(u * .9 + seed * 3, v * .9, seed + 5) - brick
        if bare > 0:
            c = mix(c, '7d5e4e', min(.7, .3 + 4 * bare))
        return tone(c, .72 + .28 * min(1, v / 1.4))
    return paint


def ruin(top, u0, u1, seed, bite, base=-1.2, step=.75):
    """Outline whose crown is chipped down from top by bite(u)."""
    n = round((u1 - u0) / step)
    crown = []
    for i in range(n, -1, -1):
        u = u0 + (u1 - u0) * i / n
        h = top - bite(u) - .34 * noise(u * 1.9 + seed, seed) - (.22 if i % 2 else 0)
        crown.append((u, h))
    return [(u0, base), (u1, base)] + crown


def scars(rng, outer, holes, count, seed):
    """Bullet and shell craters as depressed vertices in the wall sheet."""
    out, made = [], []
    us = [p[0] for p in outer]
    while len(made) < count:
        u, v = rng.uniform(min(us) + .3, max(us) - .3), .3 + 10 * rng.random() ** 1.25
        r = .055 + .16 * rng.random() ** 4
        clear = lambda q: inside(q, outer) and not any(inside(q, h) for h in holes)
        if (not all(clear((u + 1.7 * r * cos(a * tau / 6), v + 1.7 * r * sin(a * tau / 6))) for a in range(6))
                or any(hypot(u - a, v - b) < 1.6 * (r + s) for a, b, s in made)):
            continue
        made.append((u, v, r))
        out.append((u, v, -.9 * r, rgb('38332d') if r < .12 else rgb('6f4335')))
        for a in range(5):
            out.append((u + r * cos(a * tau / 5 + seed), v + r * sin(a * tau / 5 + seed), 0,
                        tone('d0cab9', .8 + .3 * rng.random())))
    return out


def shell(m):
    rng = m.rng
    # Wings: six openings a side, set single, pair, pair, single between flat piers.
    for side in (-1, 1):
        openings = []
        for u in WINGS:
            for k, (y0, y1) in enumerate(FLOORS):
                w = 1.62 if u > 16 else 1.36
                openings.append(rect(side * u - w / 2, side * u + w / 2, y0, y1))
        lo, hi = sorted((side * BAY, side * HALF))
        loss = lambda u: .3 * max(0, noise(u * .4, side) - .55)
        outer = ruin(11.55, lo, hi, 3 + side, loss, step=1.5)
        shift = lambda loop: [(u - lo, v) for u, v in loop]
        outer, openings = shift(outer), [shift(h) for h in openings]
        m.wall((lo, FRONT), (hi, FRONT), outer, openings, .48, plaster(4 + side), 1.5,
               scars(rng, outer, openings, 26, side), inner=plaster(12 + side, .72))
        for u, w in ((5.75, .5), (10.3, .5), (14.9, .5), (17.42, .62)):
            m.box((side * u, 4.9, FRONT + .13), (w, 12.2, .3), 'b4ab95', vary=.05, bottom=False)
        u = BAY
        while u < 17.7:
            w = min(17.95 - u, 2.4 + 1.7 * rng.random())
            for y, h, d in ((10.98, .22, .5), (11.3, .16, .36)):
                m.box((side * (u + w / 2), y, FRONT + d / 2 - .02), (w - .02, h, d), 'a69d88')
            u += w
        for u in WINGS:
            for y0, _ in FLOORS[1:]:
                m.box((side * u, y0 - .07, FRONT + .08), (1.62, .13, .26), 'b9b09a', bottom=False)

    # Narrow centre bay: three slim arched lights over square ones, a row of small round heads below.
    z = FRONT + .42
    openings = [rect(-1.3, 1.3, 0, 3.0)]
    for u in (-1.0, 0, 1.0):
        openings += [arch(u, 8.35, 10.45, .62, 6), rect(u - .31, u + .31, 6.75, 8.0), arch(u, 4.95, 6.05, .72, 6)]
    shift = lambda loop: [(u + BAY, v) for u, v in loop]
    outer = shift([(-BAY, -1.2), (BAY, -1.2), (BAY, 12.55), (1.9, 12.6), (1.85, 12.35), (.4, 12.3), (-1.1, 12.4),
                   (-1.9, 12.35), (-1.95, 12.6), (-BAY, 12.5)])
    openings = [shift(h) for h in openings]
    m.wall((-BAY, z), (BAY, z), outer, openings, .5, plaster(21, .9), 1.1,
           scars(rng, outer, openings, 14, 2), inner=plaster(24, .72))
    for s in (-1, 1):
        face = [(0, -1.2), (.43, -1.2), (.43, 12.4), (0, 12.4)]
        a, b = ((BAY, z), (BAY, FRONT - .01)) if s > 0 else ((-BAY, FRONT - .01), (-BAY, z))
        m.wall(a, b, face, [], .3, plaster(30 + s), 3, back=False)
        m.box((s * 2.42, 8.4, z + .14), (.72, 8.0, .3), 'c6bda6', vary=.04)
        m.box((s * 2.42, 12.3, z + .2), (.95, .75, .5), 'c0b7a1')
        m.box((s * 2.42, 11.6, z + .2), (.86, .2, .44), 'aaa18b')
    # The large blind arch that frames the slim lights.
    for i in range(12):
        t0, t1 = pi * i / 12, pi * (i + 1) / 12
        q = [(r * cos(t), 9.5 + r * .95 * sin(t), z + d) for r, t, d in ((1.62, t0, .1), (1.86, t0, .1), (1.86, t1, .1), (1.62, t1, .1))]
        m.face(q, tone('cbc2ab', .92 + .12 * rng.random()))
        m.face([q[3], q[0], (q[0][0], q[0][1], z), (q[3][0], q[3][1], z)], '8b836f')
    for s in (-1, 1):
        m.box((s * 1.74, 8.05, z + .06), (.24, 2.9, .13), 'cbc2ab')
        m.box((s * .5, 8.0, z + .05), (.2, 2.6, .12), 'bdb49d')
    for y, w, d in ((8.18, 3.3, .14), (6.55, 3.7, .2), (11.62, 4.3, .24), (12.25, 4.0, .16)):
        m.box((0, y, z + d / 2), (w, .17, d), 'b3aa94')
    for i in range(7):
        m.box((-1.5 + .5 * i, 11.95, z + .06), (.26, .3, .12), 'bdb49d')

    # Broad porch slab on two stout round columns and square piers at the wall.
    P = z + 3.55
    for s in (-1, 1):
        m.box((s * 2.35, .1, P - .95), (1.15, .3, 1.15), '9d9582')
        m.lathe(s * 2.35, P - .95, [(.46, .25, rgb('8d8571')), (.44, 1.4, rgb('b3aa94')),
                                    (.40, 3.2, rgb('bdb49e')), (.56, 3.45, rgb('9d9582')),
                                    (.56, 3.62, rgb('a79e8a'))], 'b3aa94', 12)
        m.box((s * 1.9, 1.75, z + .35), (.75, 3.75, .72), 'b3aa94')
    m.box((0, 3.74, z + 1.78), (7.0, .3, 3.5), '8d8571', under=.5)
    m.box((0, 4.08, z + 1.86), (7.9, .42, 4.0), 'aaa18c', under=.55)
    m.box((0, 4.34, z + 1.8), (7.5, .12, 3.7), '9a917c', bottom=False)

    # Ends: three bays; rear: two storeys left standing with a deep breach.
    for s in (-1, 1):
        depth = FRONT - REAR
        openings = []
        for v in (2.1, 5.45, 8.8):
            for y0, y1 in FLOORS:
                openings.append(rect(v - .68, v + .68, y0, y1))
        a, b = ((HALF, FRONT), (HALF, REAR)) if s > 0 else ((-HALF, REAR), (-HALF, FRONT))
        outer = ruin(11.4, 0, depth, 40 + s, lambda u: 0, step=1.5)
        openings = [h for h in openings if all(inside((u, v + .25), outer) for u, v in h)]
        m.wall(a, b, outer, openings, .48, plaster(50 + s, .74), 1.7,
               scars(rng, outer, openings, 12, 5), inner=plaster(60 + s, .72))
        for v in (3.78, 7.12):
            m.box((s * (HALF + .1), 4.2, FRONT - v), (.24, 10.2, .42), 'a19c8f')
    openings = []
    for i in range(11):
        u = 1.75 + 3.2 * i
        for y0, y1 in FLOORS:
            openings.append(rect(u - .7, u + .7, y0, y1))
    openings[15] = rect(1.75 + 16 - 1.0, 1.75 + 16 + 1.0, -.02, 2.7)
    outer = ruin(11.2, 0, 35.5, 71, lambda u: 2.6 * max(0, 1 - abs(u - 12) / 6), step=1.4)
    openings = [h for h in openings if all(inside((u, v + .2), outer) for u, v in h)]
    m.wall((HALF, REAR), (-HALF, REAR), outer, openings, .48, plaster(77, .74), 1.8,
           scars(rng, outer, openings, 14, 1), inner=plaster(80, .68))


def rooms(m):
    rng = m.rng
    # Concrete floor with grass at the edges and debris against the walls.
    def floor_paint(x, y, z):
        n = noise(x * .7, z * .7, 2)
        edge = min(HALF - abs(x), FRONT - abs(z)) < 1.4
        return tone(mix('827c6e', '5f6b3d', (n - .35) * 1.6 + (.35 if edge else 0)), .62 + .3 * noise(x * 2, z * 2))
    m.ground([-17.3 + 34.6 * i / 14 for i in range(15)], [-5 + 10.7 * i / 6 for i in range(7)],
             lambda x, z: .02 + .16 * noise(x * .9, z * .9, 1) * (0 if abs(x) < 1.4 else 1), floor_paint)
    # Cross walls keep the first storey, stepped down from the outer walls.
    for x, seed in ((-11.2, 3), (-4.7, 5), (4.7, 8), (11.2, 11)):
        length = FRONT - REAR - .94
        crown = ruin(7.4, 0, length, seed, lambda u: 4.4 * sin(u / length * pi) ** .6 + (1.4 if x > 0 else 0))
        doors = [rect(length / 2 - .65, length / 2 + .65, -.02, 2.3)]
        m.wall((x + .15, FRONT - .47), (x + .15, REAR + .47), crown, doors, .3, plaster(90 + seed, .66), 1.15)
    # Ragged remnants of upper floor slabs, still clinging to the walls.
    for side in (-1, 1):
        for z, out in ((FRONT - .48, -1), (REAR + .48, 1)):
            u = 5.0
            while u < 17:
                w = .9 + rng.random() * 1.3
                d = .3 + rng.random() * 1.0
                if rng.random() > .22:
                    m.box((side * min(16.7, u + w / 2), 3.9, z + out * d / 2), (w, .24, d), '7d776a', vary=.15)
                    if rng.random() > .5:
                        m.cable([(side * (u + .3), 3.9, z + out * d), (side * (u + .5), 3.66, z + out * (d + .55))],
                                .012, '6e3d28', 4)
                u += w
    # The stairwell behind the entrance hall survives as two concrete flights.
    for i in range(11):
        m.box((2.0 - .0, .17 + .17 * i, 1.1 - .3 * i), (1.9, .2, .32), '8c867a')
    m.beam((2.0, -.1, 1.55), (2.0, 1.75, -1.95), 1.86, .2, '6d685d')
    m.box((0, 2.03, -3.1), (5.9, .22, 1.95), '7f796d')
    for i in range(6):
        m.box((-2.0, 2.2 + .17 * i, -2.0 + .3 * i), (1.9, .2, .32), '8c867a')
    m.beam((-2.0, 1.95, -2.35), (-2.0, 3.0, -.4), 1.86, .2, '6d685d')
    for x, z in ((-2.6, -3.8), (2.6, -3.8), (-2.7, 2.9), (2.7, 2.9)):
        m.box((x, 1.95, z), (.4, 3.9, .4), '8f897c')
    for i in range(34):
        x, z = rng.uniform(-16.8, 16.8), rng.choice([-1, 1]) * rng.uniform(2.7, 4.7)
        if abs(x) < 3.2 and z > 0:
            continue
        s = .16 + .4 * rng.random() ** 2
        m.box((x, .1 + s * .2, z), (s * 1.6, s, s), rng.choice(['8c8678', '8a5743', '9a9486']),
              rng.random() * 3, vary=.2, bottom=False)


def approach(m):
    rng = m.rng
    # Raised terrace, a retaining wall and the broad flight down to the lane.
    top, edge = -.12, 11.2
    m.box((0, top - 2.6, 1.7), (38.5, 5.2, 14.6), '77715f', vary=0, bottom=False)
    def lawn(x, y, z):
        return mix('6d7446', '9a9075', noise(x * .6, z * .6, 4) * .9 if abs(x) > 3.6 else .95)
    m.ground([-19 + 38 * i / 12 for i in range(13)], [6.35, 7.3, 8.5, 9.8, edge - .05],
             lambda x, z: top + .04 + .03 * noise(x, z), lawn)
    # Grass bank on both sides of the flight, with a few boulders, and the iron fence on its brow.
    for s in (-1, 1):
        xs = [s * (4.3 + 15 * i / 7) for i in range(8)]
        rows = [(edge - .06, top + .03), (13.4, -1.0), (15.6, -2.2), (18.1, -3.9)]
        for (z0, y0), (z1, y1) in zip(rows, rows[1:]):
            for x0, x1 in zip(xs, xs[1:]):
                q = [(x0, y1, z1), (x1, y1, z1), (x1, y0, z0), (x0, y0, z0)]
                q = q if s > 0 else q[::-1]
                m.face(q, [mix('66743c', '938a6a', noise(x * .7, z * .9, 4) * .8) for x, _, z in q], smooth=True)
        for i in range(5):
            m.rock((s * rng.uniform(5, 18), -1.7 - .3 * i, 14.2 + .6 * i), (1.3, .7, 1.0), '9a9282', 6, 2)
        for h in (.25, .95):
            m.beam((s * 4.3, top + h, edge - .5), (s * 19, top + h, edge - .5), .05, .05, '232526')
        for i in range(46):
            x = s * (4.4 + .32 * i)
            q = [(x - .02, top, edge - .5), (x + .02, top, edge - .5), (x + .02, top + 1.12, edge - .5), (x - .02, top + 1.12, edge - .5)]
            m.face(q, '232526')
            m.face(q[::-1], '232526')
    n = 20
    for i in range(n):
        m.box((0, top - .1 - .17 * i, edge - .3 + .36 * i), (7.8, .9, .37 + .02), 'a39d90', vary=.1, bottom=False)
    for s in (-1, 1):
        m.beam((s * 4.1, top - .22, edge - .4), (s * 4.1, top - .22 - .17 * n, edge - .4 + .36 * n), .42, .85, '938d80')
        m.cable([(s * 4.1, top + .95, edge - .3), (s * 4.1, top + .95 - .17 * n, edge - .3 + .36 * n)], .03, '4a4c4d', 6)
        for i in range(8):
            m.beam((s * 4.1, top + .1 - .476 * i, edge - .3 + 1.0 * i), (s * 4.1, top + .95 - .476 * i, edge - .3 + 1.0 * i),
                   .05, .05, '4a4c4d')
    # Information board and night uplights along the terrace.
    m.box((8.4, .45, 9.6), (.1, 1.1, .1), '4c4d4c')
    m.box((9.9, .45, 9.6), (.1, 1.1, .1), '4c4d4c')
    m.box((9.15, 1.05, 9.62), (1.9, .95, .1), '5d625f')
    m.box((9.15, 1.05, 9.69), (1.74, .8, .03), 'd3cdb9')
    for x in (-15, -10.5, -6, 6, 10.5, 15):
        m.box((x, .02, 7.6), (.34, .22, .28), '3c3e3f')
        m.box((x, .14, 7.58), (.26, .04, .18), 'ffe2ae', glow=True)


if __name__ == '__main__':
    model = Sculpt('cheorwon-labor-party-hq', 22)
    shell(model)
    rooms(model)
    approach(model)
    model.save()
