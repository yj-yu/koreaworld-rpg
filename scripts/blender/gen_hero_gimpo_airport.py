"""
scripts/blender/gen_hero_gimpo_airport.py, Blender headless hero generator (MIT License)

Gimpo International Airport domestic terminal (김포국제공항 국내선 청사), Seoul, in its state after the
remodel finished on 2018-10-17, and the control tower on the roof of the neighbouring terminal.
Origin 37.55904, 126.80358, ry = -0.7854: local +X runs SE along the terminal, -Z is the landside
(NE, car park), +Z the airside (SW, apron).

Sources (view only, nothing copied into the repository):
  - Satellite pictures (Esri World Imagery), rectified into the local frame: outlines of the two mirrored wing
    roofs with their pointed ends, the flat landside roof with its long skylight over the drop-off,
    the roofs between the wings, the sloping airside roof, both concourse piers (u = -297..320), the
    twelve boarding bridges, the glass canopies to the car park, the SE office wing, the tower's spot.
  - namu.wiki "김포국제공항 국내선청사": departures on the 3rd floor, 12 boarding bridges after 2018.
Estimates: every height (from shadow lengths), the elevated departures road level and the slope of
its ramps, facade grids, doors, columns, roof curvature, the tower's outline. The tower stands at its
real place, 490 m WNW of the origin, through the roof of the city building there.

Five vertex coloured primitives, no textures: Terminal_Concrete, Aviation_Glass, Airport_Steel,
Night_Glow_Warm (dark glass and lamps by day), Night_Glow_Beacon.

Usage: python scripts/blender/gen_hero_gimpo_airport.py -- /tmp/out/gimpo-airport.glb
Without a path it writes and compresses public/models/heroes/gimpo-airport.glb.
"""
import math
import os
import sys
import bpy
import bmesh

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_output import export_hero  # noqa: E402

def srgb_to_linear(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def hex_rgb(h, shade=1.0):
    r = ((h >> 16) & 255) / 255.0
    g = ((h >> 8) & 255) / 255.0
    b = (h & 255) / 255.0
    return (
        min(1.0, srgb_to_linear(r) * shade),
        min(1.0, srgb_to_linear(g) * shade),
        min(1.0, srgb_to_linear(b) * shade),
    )


def to_b(lx, ly, lz):
    return (lx, -lz, ly)


class BucketBuilder:
    def __init__(self, name, roughness, metallic, emissive_rgb=None, emissive_strength=0.0):
        self.name = name
        self.roughness = roughness
        self.metallic = metallic
        self.emissive_rgb = emissive_rgb
        self.emissive_strength = emissive_strength
        self.bm = bmesh.new()
        self.vcols = {}

    def _v(self, pt, rgba):
        v = self.bm.verts.new(to_b(*pt))
        self.vcols[v] = rgba
        return v

    def quad(self, p0, p1, p2, p3, hex_c, shade=1.0, smooth=False):
        c = hex_rgb(hex_c, shade)
        rgba = (c[0], c[1], c[2], 1.0)
        vs = [self._v(p, rgba) for p in (p0, p1, p2, p3)]
        try:
            f = self.bm.faces.new(vs)
            f.smooth = smooth
        except ValueError:
            pass

    def box(self, cx, y0, cz, w, h, d, hex_c, shade=1.0, cap_top=True, cap_bot=False):
        hx, hz = w * 0.5, d * 0.5
        y1 = y0 + h
        x0, x1, z0, z1 = cx - hx, cx + hx, cz - hz, cz + hz
        self.quad((x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1), hex_c, shade * 1.00)
        self.quad((x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0), hex_c, shade * 0.94)
        self.quad((x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0), hex_c, shade * 0.89)
        self.quad((x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1), hex_c, shade * 0.96)
        if cap_top:
            self.quad((x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0), hex_c, shade * 1.05)
        if cap_bot:
            self.quad((x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1), hex_c, shade * 0.78)

    def face(self, pts, hint, hex_c, shade=1.0, shades=None):
        """Flat polygon turned so that its normal looks along hint."""
        n = [0.0, 0.0, 0.0]
        for i, p in enumerate(pts):
            q = pts[(i + 1) % len(pts)]
            n[0] += (p[1] - q[1]) * (p[2] + q[2])
            n[1] += (p[2] - q[2]) * (p[0] + q[0])
            n[2] += (p[0] - q[0]) * (p[1] + q[1])
        if shades is None:
            shades = [shade] * len(pts)
        if sum(a * b for a, b in zip(n, hint)) < 0:
            pts, shades = pts[::-1], shades[::-1]
        vs = [self._v(p, (*hex_rgb(hex_c, s), 1.0)) for p, s in zip(pts, shades)]
        try:
            self.bm.faces.new(vs)
        except ValueError:
            pass

    def prism(self, poly, y0, y1, hex_c, shade=1.0, top=True, bottom=False, top_hex=None):
        cx = sum(p[0] for p in poly) / len(poly)
        cz = sum(p[1] for p in poly) / len(poly)
        for i, (ax, az) in enumerate(poly):
            bx, bz = poly[(i + 1) % len(poly)]
            h = (bz - az, 0.0, ax - bx)
            if h[0] * ((ax + bx) / 2 - cx) + h[2] * ((az + bz) / 2 - cz) < 0:
                h = (-h[0], 0.0, -h[2])
            s = 0.95 if abs(h[0]) > abs(h[2]) else 1.0
            self.face([(ax, y0, az), (bx, y0, bz), (bx, y1, bz), (ax, y1, az)], h, hex_c, shade * s)
        if top:
            self.face([(x, y1, z) for x, z in poly], (0, 1, 0), top_hex or hex_c, shade * 1.03)
        if bottom:
            self.face([(x, y0, z) for x, z in poly], (0, -1, 0), hex_c, shade * 0.8)

    def grid(self, rows, hex_c, up, shades):
        """Smooth surface through rows of points; up tells which side is seen."""
        r0, r1 = rows[0], rows[1]
        a = [r0[1][k] - r0[0][k] for k in range(3)]
        b = [r1[0][k] - r0[0][k] for k in range(3)]
        flip = (a[2] * b[0] - a[0] * b[2]) * up < 0
        vs = [[self._v(p, (*hex_rgb(hex_c, s), 1.0)) for p in row] for row, s in zip(rows, shades)]
        for i in range(len(rows) - 1):
            for j in range(len(r0) - 1):
                f = [vs[i][j], vs[i][j + 1], vs[i + 1][j + 1], vs[i + 1][j]]
                self.bm.faces.new(f[::-1] if flip else f).smooth = True

    def to_object(self):
        bmesh.ops.triangulate(self.bm, faces=self.bm.faces)
        mesh = bpy.data.meshes.new(self.name)
        self.bm.verts.ensure_lookup_table()
        cols = [self.vcols.get(v, (0.5, 0.5, 0.5, 1.0)) for v in self.bm.verts]
        self.bm.to_mesh(mesh)
        self.bm.free()

        col_attr = mesh.color_attributes.new(name="Color", type="BYTE_COLOR", domain="POINT")
        for vi, rgba in enumerate(cols):
            col_attr.data[vi].color = rgba
        mesh.color_attributes.active_color = col_attr

        mat = bpy.data.materials.new(name=self.name)
        mat.use_nodes = True
        nt = mat.node_tree
        bsdf = nt.nodes.get("Principled BSDF")
        bsdf.inputs["Roughness"].default_value = self.roughness
        bsdf.inputs["Metallic"].default_value = self.metallic
        vc = nt.nodes.new("ShaderNodeVertexColor")
        vc.layer_name = "Color"
        nt.links.new(vc.outputs["Color"], bsdf.inputs["Base Color"])
        if self.emissive_rgb is not None:
            bsdf.inputs["Emission Color"].default_value = (*self.emissive_rgb, 1.0)
            bsdf.inputs["Emission Strength"].default_value = self.emissive_strength
        mesh.materials.append(mat)

        obj = bpy.data.objects.new(self.name, mesh)
        bpy.context.collection.objects.link(obj)
        return obj


# Local frame helpers ---------------------------------------------------------
STONE, STONE_D, WHITE = 0xb9b8b1, 0x7d7f7e, 0xdcdedb
ASPHALT, ROOF_TAR = 0x55585a, 0x8b8a82
ROOF, ROOF_FLAT, RIB, DARK = 0x9fabb0, 0xb4bab9, 0x86939a, 0x39434a
GLASS, GLASS_D, SKY = 0x3f6470, 0x2a434d, 0x4a7d7a
LAMP_DAY = 0x31474f
RED, GREEN = 0xff3b2f, 0x2be67a


def lerp(a, b, t):
    return a + (b - a) * t


def on(poly, z):
    """Piecewise linear value of ((z, value), ...)."""
    if z <= poly[0][0]:
        return poly[0][1]
    for (a, ya), (b, yb) in zip(poly, poly[1:]):
        if z <= b:
            return lerp(ya, yb, (z - a) / (b - a))
    return poly[-1][1]


# Roof profiles, height over z (estimates). The two wings mirror each other.
FRONT = ((-30, 22.6), (6, 24.4))
WING_B = ((7, 25.0), (9.5, 26.1), (13, 27.0), (17, 27.3), (21, 26.9), (25, 25.8), (29, 24.0), (32, 22.2))
WING_D = ((54, 21.8), (57, 23.7), (61, 25.4), (66, 26.7), (71, 27.0), (76, 26.4), (81, 25.0), (85, 23.0), (87, 21.6))
PIER = ((62, 11.8), (64.5, 13.0), (68, 13.8), (72, 14.1), (76, 13.8), (79.5, 13.0), (82.5, 11.8))
# Slanted roof ends in plan, x over z, from the satellite picture
FL, FR = ((-30, -83), (6, -106)), ((-30, 51), (6, 70))
BL, BR = ((7, -107), (32, -128)), ((7, 75), (32, 98))
DL, DR = ((54, -108), (80, -82), (87, -81.5)), ((54, 80), (80, 47), (87, 46))


def wing(steel, conc, prof, left, right, seams, eave):
    """Curved metal roof with soffit, edge bands, seam joints and standing ribs."""
    n = len(prof)
    sh = [0.98 + 0.12 * math.sin(math.pi * min(1, i / (n - 1) * 1.15)) for i in range(n)]
    spans = [(left, None, seams[0] - .25), (None, seams[0] + .25, seams[1] - .25), (None, seams[1] + .25, right)]
    for a, c, b in spans:
        top, low = [], []
        for z, y in prof:
            x0 = on(a, z) if a else c
            x1 = b if isinstance(b, (int, float)) else on(b, z)
            xs = [x0, x1]
            top.append([(x, y, z) for x in xs])
            low.append([(x, y - .9, z) for x in (xs[0], xs[-1])])
        steel.grid(top, ROOF, 1, sh)
        steel.grid(low, WHITE, -1, [.72] * n)
        for e, s in ((0, -1), (-1, 1)):
            for i in range(n - 1):
                p, q = top[i][e], top[i + 1][e]
                steel.face([p, q, (q[0], q[1] - .9, q[2]), (p[0], p[1] - .9, p[2])], (s, 0, 0), WHITE, .96)
        for i, s in ((0, -1), (n - 1, 1)):
            p, q = top[i][0], top[i][-1]
            steel.face([p, q, (q[0], q[1] - 1.1, q[2]), (p[0], p[1] - 1.1, p[2])], (0, 0, s), WHITE, 1.0)
    # raised standing seams, parallel to the span, clipped at the slanted ends
    x = math.ceil(on(left, prof[-1 if eave > 0 else 0][0]) / 13) * 13
    while x < on(right, prof[-1 if eave > 0 else 0][0]):
        pts = [(x, y + .12, z) for z, y in prof if on(left, z) + .4 < x < on(right, z) - .4]
        for p, q in zip(pts, pts[1:]):
            steel.face([(p[0] - .16, p[1], p[2]), (p[0] + .16, p[1], p[2]), (q[0] + .16, q[1], q[2]), (q[0] - .16, q[1], q[2])],
                       (0, 1, 0), RIB, .9)
        x += 13


def glazed(glass, steel, a, b, y0, y1, out, step, rails, fin=.28, depth=.35, hex_c=GLASS, y1b=None):
    """Curtain wall from a to b (x, z) with proud mullions and transoms on the outward side."""
    y1b = y1 if y1b is None else y1b
    dx, dz = b[0] - a[0], b[1] - a[1]
    length = math.hypot(dx, dz)
    tx, tz = dx / length, dz / length
    nx, nz = (tz, -tx) if tz * out[0] - tx * out[1] > 0 else (-tz, tx)
    glass.face([(a[0], y0, a[1]), (b[0], y0, b[1]), (b[0], y1b, b[1]), (a[0], y1, a[1])], (nx, 0, nz), hex_c,
               shades=[.8, .8, 1.15, 1.15])
    n = max(1, round(length / step))
    for i in range(n + 1):
        t = i / n
        x, z, top = a[0] + dx * t, a[1] + dz * t, lerp(y1, y1b, t)
        f, d = fin / 2, depth
        p = [(x - tx * f, z - tz * f), (x - tx * f + nx * d, z - tz * f + nz * d),
             (x + tx * f + nx * d, z + tz * f + nz * d), (x + tx * f, z + tz * f)]
        for k, h in ((0, (-tx, 0, -tz)), (1, (nx, 0, nz)), (2, (tx, 0, tz))):
            (ax, az), (bx, bz) = p[k], p[k + 1]
            steel.face([(ax, y0, az), (bx, y0, bz), (bx, top, bz), (ax, top, az)], h, WHITE, (.9, 1, .9)[k])
    for y in rails:
        d = depth * .7
        o = [(a[0] + nx * d, a[1] + nz * d), (b[0] + nx * d, b[1] + nz * d)]
        steel.face([(o[0][0], y, o[0][1]), (o[1][0], y, o[1][1]), (o[1][0], y + .3, o[1][1]), (o[0][0], y + .3, o[0][1])],
                   (nx, 0, nz), WHITE, .95)
        steel.face([(a[0], y + .3, a[1]), (b[0], y + .3, b[1]), (o[1][0], y + .3, o[1][1]), (o[0][0], y + .3, o[0][1])],
                   (0, 1, 0), WHITE, 1)
    return (nx, nz), (tx, tz), length


def lamps(warm, a, b, out, y0, y1, n, gap=.8, off=.08):
    """Window panes that light up after sunset, dark glass by day."""
    for i in range(n):
        p = [lerp(a[k], b[k], i / n) for k in (0, 1)]
        q = [lerp(a[k], b[k], (i + 1) / n) for k in (0, 1)]
        dx, dz = q[0] - p[0], q[1] - p[1]
        length = math.hypot(dx, dz)
        g = gap / 2 / length
        p, q = ((p[0] + dx * g, p[1] + dz * g), (q[0] - dx * g, q[1] - dz * g))
        ox, oz = out[0] * off, out[1] * off
        warm.face([(p[0] + ox, y0, p[1] + oz), (q[0] + ox, y0, q[1] + oz), (q[0] + ox, y1, q[1] + oz), (p[0] + ox, y1, p[1] + oz)],
                  (out[0], 0, out[1]), LAMP_DAY, shades=[.8, .8, 1.25, 1.25])


DECK = 8.2


def landside(conc, glass, steel, warm):
    # Flat landside roof over the drop-off, with the long louvred skylight
    zs = (-30, -25, -10, 6)
    edge = {z: (on(FL, z), on(FR, z), on(FRONT, z)) for z in zs}
    sky = {-25: (-78, 44), -10: (-85, 50)}

    def slab(p, q, r, s, sh=1.0):
        steel.face([p, q, r, s], (0, 1, 0), ROOF_FLAT, sh)
    for a, b in ((-30, -25), (-10, 6)):
        (l0, r0, y0), (l1, r1, y1) = edge[a], edge[b]
        slab((l0, y0, a), (r0, y0, a), (r1, y1, b), (l1, y1, b))
    (l0, r0, y0), (l1, r1, y1) = edge[-25], edge[-10]
    (a0, b0), (a1, b1) = sky[-25], sky[-10]
    slab((l0, y0, -25), (a0, y0, -25), (a1, y1, -10), (l1, y1, -10))
    slab((b0, y0, -25), (r0, y0, -25), (r1, y1, -10), (b1, y1, -10))
    glass.face([(a0, y0 - .25, -25), (b0, y0 - .25, -25), (b1, y1 - .25, -10), (a1, y1 - .25, -10)], (0, 1, 0), SKY)
    for i in range(8):
        t = i / 7
        z, y, l, r = lerp(-25, -10, t), lerp(y0, y1, t) + .1, lerp(a0, a1, t), lerp(b0, b1, t)
        steel.face([(l, y, z - .28), (r, y, z - .28), (r, y, z + .28), (l, y, z + .28)], (0, 1, 0), RIB, .62)
        steel.face([(l, y - .35, z + .28), (r, y - .35, z + .28), (r, y, z + .28), (l, y, z + .28)], (0, 0, 1), RIB, .5)
    for i in range(1, 18):
        t = i / 18
        p, q = lerp(a0, b0, t), lerp(a1, b1, t)
        steel.face([(p - .1, y0 + .04, -25), (p + .1, y0 + .04, -25), (q + .1, y1 + .04, -10), (q - .1, y1 + .04, -10)],
                   (0, 1, 0), RIB, .8)
    # soffit, with the skylight seen from the drop-off below
    for a, b in ((-30, -25), (-10, 6)):
        (l0, r0, h0), (l1, r1, h1) = edge[a], edge[b]
        steel.face([(l0, h0 - 1.1, a), (r0, h0 - 1.1, a), (r1, h1 - 1.1, b), (l1, h1 - 1.1, b)], (0, -1, 0), WHITE, .78)
    (l0, r0, y0), (l1, r1, y1) = edge[-25], edge[-10]
    for p, q, r, s in ((l0, a0, a1, l1), (b0, r0, r1, b1)):
        steel.face([(p, y0 - 1.1, -25), (q, y0 - 1.1, -25), (r, y1 - 1.1, -10), (s, y1 - 1.1, -10)], (0, -1, 0), WHITE, .78)
    glass.face([(a0, y0 - .8, -25), (b0, y0 - .8, -25), (b1, y1 - .8, -10), (a1, y1 - .8, -10)], (0, -1, 0), 0x7fb0ae, 1.1)
    for i in range(1, 12):
        t = i / 12
        p, q = lerp(a0, b0, t), lerp(a1, b1, t)
        steel.face([(p - .3, y0 - 1.0, -25), (p + .3, y0 - 1.0, -25), (q + .3, y1 - 1.0, -10), (q - .3, y1 - 1.0, -10)],
                   (0, -1, 0), WHITE, .9)
    (l0, r0, y0), (l1, r1, y1) = edge[-30], edge[6]
    steel.face([(l0, y0, -30), (r0, y0, -30), (r0, y0 - 1.1, -30), (l0, y0 - 1.1, -30)], (0, 0, -1), WHITE, 1.02)
    for p, q, s in ((l0, l1, -1), (r0, r1, 1)):
        steel.face([(p, y0, -30), (q, y1, 6), (q, y1 - 1.1, 6), (p, y0 - 1.1, -30)], (s, 0, -.6), WHITE, .96)
    # gutter wall between the flat roof and the higher wing
    steel.face([(-107, 24.0, 6.4), (74, 24.0, 6.4), (74, 25.0, 6.9), (-107, 25.0, 6.9)], (0, 0, -1), DARK, .8)
    for x in (-50.5, 15):
        steel.box(x, 23.6, -1.8, 10, 2.0, 4.2, ROOF_FLAT, .97)
        steel.box(x, 24.4, -3.95, 8.6, .7, .1, DARK, .9, cap_top=False)
    # downlights in the soffit
    for i in range(11):
        x = -76 + i * 12
        y = on(FRONT, -5) - 1.14
        warm.face([(x - 2.2, y - .09, -5.6), (x + 2.2, y - .09, -5.6), (x + 2.2, y, -4.2), (x - 2.2, y, -4.2)], (0, -1, 0), WHITE, .8)

    # Elevated departures road on the third floor level, ramps to the ground at both ends (estimate)
    prof = [(-215, .3), (-112, DECK), (78, DECK), (184, -2.2)]
    for (xa, ya), (xb, yb) in zip(prof, prof[1:]):
        for z0, z1, up, c, sh in ((-20.5, -20.1, 1.0, WHITE, .9), (-20.1, -8, 0, ASPHALT, 1), (-8, -5.6, .16, STONE, 1.05)):
            if xa == -112 and z1 == -5.6:
                z1 = -2
            conc.face([(xa, ya + up, z0), (xb, yb + up, z0), (xb, yb + up, z1), (xa, ya + up, z1)], (0, 1, 0), c, sh)
            if up:
                conc.face([(xa, ya + up, z0), (xb, yb + up, z0), (xb, yb, z0), (xa, ya, z0)], (0, 0, -1), c, sh)
                if up == 1:
                    conc.face([(xa, ya + up, z1), (xb, yb + up, z1), (xb, yb, z1), (xa, ya, z1)], (0, 0, 1), c, sh * .8)
        for z, s in ((-20.6, -1), (-5.6 if xa != -112 else -2.05, 1)):
            lo = [min(-4.5, ya), min(-4.5, yb)] if xa != -112 else [ya - 1.4, yb - 1.4]
            conc.face([(xa, ya + .1, z), (xb, yb + .1, z), (xb, lo[1], z), (xa, lo[0], z)], (0, 0, s), STONE, .86)
        if xa == -112:
            conc.face([(xa, ya - 1.4, -20.5), (xb, yb - 1.4, -20.5), (xb, yb - 1.4, -2), (xa, ya - 1.4, -2)], (0, -1, 0), STONE_D, .85)
            for x, s in ((xa, 1), (xb, -1)):
                conc.face([(x, -4.5, -20.5), (x, -4.5, -5.6), (x, ya - 1.4, -5.6), (x, ya - 1.4, -20.5)], (s, 0, 0), STONE_D, .8)
        else:
            conc.face([(xa, ya + 1.1, -5.7), (xb, yb + 1.1, -5.7), (xb, yb + .16, -5.7), (xa, ya + .16, -5.7)], (0, 0, -1), WHITE, .9)
            conc.face([(xa, ya + 1.1, -5.6), (xb, yb + 1.1, -5.6), (xb, yb + .1, -5.6), (xa, ya + .1, -5.6)], (0, 0, 1), WHITE, .9)
    for i in range(12):  # lane dashes
        x = -106 + i * 16
        conc.face([(x, DECK + .03, -14.2), (x + 3, DECK + .03, -14.2), (x + 3, DECK + .03, -14), (x, DECK + .03, -14)],
                  (0, 1, 0), WHITE, 1)
    # columns under the deck, tall columns with two arms that carry the roof
    for i in range(10):
        x = -74 + i * 13
        conc.prism([(x - .7, -19.6), (x + .7, -19.6), (x + .7, -18.2), (x - .7, -18.2)], -4.5, DECK - 1.4, STONE, 1, top=False)
        ring = [(x + .55 * math.cos(k * math.tau / 6), -21.6 + .55 * math.sin(k * math.tau / 6)) for k in range(6)]
        steel.prism(ring, -4.5, 16.6, WHITE, 1, top=False)
        for zt in (-28.4, -11.5):
            yt = on(FRONT, zt) - 1.1
            for s in (-1, 1):
                steel.face([(x + s * .3, 16.2, -21.9), (x + s * .3, 16.2, -21.3), (x + s * .3, yt, zt + .5), (x + s * .3, yt, zt - .5)],
                           (s, 0, 0), WHITE, .93)
            for o, h in ((.5, 1), (-.5, -1)):
                steel.face([(x - .3, 16.2, -21.6 + o * .6), (x + .3, 16.2, -21.6 + o * .6), (x + .3, yt, zt + o), (x - .3, yt, zt + o)],
                           (0, 0, h), WHITE, 1)

    # Departures hall front (3rd floor) and arrivals front under the deck
    rails = (DECK + 3.4, DECK + 7.4, DECK + 11)
    glazed(glass, steel, (-95, -2), (62, -2), DECK + .1, on(FRONT, -2) - 1.1, (0, -1), 5.23, rails)
    lamps(warm, (-95, -2), (62, -2), (0, -1), DECK + 3.9, DECK + 7.2, 30, .5)
    lamps(warm, (-95, -2), (62, -2), (0, -1), DECK + 7.9, DECK + 10.8, 30, .5)
    for i in range(6):  # entrances: glass lobbies with a flat canopy
        x = -82 + i * 26.2
        glass.prism([(x - 4.2, -5.2), (x + 4.2, -5.2), (x + 4.2, -2), (x - 4.2, -2)], DECK + .16, DECK + 3, GLASS_D, 1, top=False)
        steel.box(x, DECK + 3, -4.3, 10.4, .5, 5.2, WHITE, 1, cap_bot=True)
        for k in range(5):
            steel.box(x - 4.2 + k * 2.1, DECK + .16, -5.24, .13, 2.84, .16, WHITE, .95, cap_top=False)
        warm.box(x, DECK + 3.08, -6.94, 6.6, .34, .06, LAMP_DAY, 1.1, cap_top=False)
    conc.box(-16.5, -4.5, -1.2, 157, 3.1, 1.8, STONE_D, .9, cap_top=False)
    glazed(glass, steel, (-95, -2.1), (62, -2.1), -1.6, DECK - 1.4, (0, -1), 6.3, (1.6,), .4, .45, GLASS_D)
    lamps(warm, (-95, -2.1), (62, -2.1), (0, -1), 2.0, DECK - 2.2, 25, .8)


def hall_body(conc, glass, steel, warm):
    """Walls under the landside wing: slanted ends follow the roof ends, set back."""
    for s, (a, b, c) in ((-1, ((-95, -2), (-99, 7), (-116, 30.5))), (1, ((62, -2), (68, 7), (89, 30.5)))):
        out = (s, 0)
        for p, q in ((a, b), (b, c)):
            conc.face([(p[0], -4.5, p[1]), (q[0], -4.5, q[1]), (q[0], 8.2, q[1]), (p[0], 8.2, p[1])], (s, 0, 0), STONE, 1)
            hp, hq = [(on(FRONT, z) if z < 6 else on(WING_B, z)) - .95 for z in (p[1], q[1])]
            glazed(glass, steel, p, q, 8.2, hp, out, 6, (12, 16, 20), y1b=hq)
        # gable infill under the arched part
        z = [7] + [w[0] for w in WING_B[1:-1]] + [30.5]
        xs = lambda v: lerp(b[0], c[0], (v - 7) / 23.5)
        top = [(xs(v), on(WING_B, v) - .92, v) for v in z]
        glass.face(top, (s, 0, -.6), GLASS, 1.0)
    # courtyard side: solid base, two window bands
    conc.face([(-116, -4.5, 30.5), (89, -4.5, 30.5), (89, 22.0, 30.5), (-116, 22.0, 30.5)], (0, 0, 1), WHITE, .93)
    for y0, y1 in ((9, 12), (15.2, 20)):
        glass.face([(-113, y0, 30.6), (86, y0, 30.6), (86, y1, 30.6), (-113, y1, 30.6)], (0, 0, 1), GLASS_D)
        lamps(warm, (-113, 30.6), (86, 30.6), (0, 1), y0 + .3, y1 - .3, 22, 1.6)


def between(conc, glass, steel):
    """Lower roofs between the wings with the plant seen from above."""
    conc.prism([(-79, 30.5), (62, 30.5), (62, 57), (-79, 57)], -4.5, 13.6, STONE, .9, top_hex=ROOF_TAR)
    conc.prism([(-98.5, 32.5), (-79, 32.5), (-79, 50.5), (-98.5, 50.5)], -4.5, 12.4, STONE, .95, top_hex=0x3f7a4c)
    for x0, x1 in ((-70, -51), (38, 55)):
        steel.prism([(x0, 30.6), (x1, 30.6), (x1, 56), (x0, 56)], 13.6, 18.2, ROOF_FLAT, .93)
    for x, z, w, d, h in ((-46, 40, 5, 9, 2.6), (-38, 36, 6, 3.4, 2.2), (-26, 45.6, 7.6, 2.6, 2), (-22, 35, 4, 3, 1.6), (-12, 35.4, 5, 3, 1.8),
                          (-8, 47, 3, 5, 1.4), (4, 44.5, 6, 3, 2.4), (13, 37, 3, 6, 1.8), (21, 34.8, 3.6, 3, 1.6), (26, 46, 5, 6, 2.4), (32, 40, 6.4, 7, 3)):
        steel.box(x, 13.6, z, w, h, d, ROOF_FLAT, .82 + (x % 5) * .04)


def airside(conc, glass, steel, warm):
    # walls under the airside wing
    for s, a, b in ((-1, (-95, 57), (-78, 86)), (1, (67, 57), (44, 86))):
        conc.face([(a[0], -4.5, a[1]), (b[0], -4.5, b[1]), (b[0], 13.6, b[1]), (a[0], 13.6, a[1])], (s, 0, 0), STONE, 1)
        z = [57] + [w[0] for w in WING_D if 57 < w[0] < 86] + [86]
        top = [(lerp(a[0], b[0], (v - 57) / 29), on(WING_D, v) - .92, v) for v in z]
        glass.face([(b[0], 13.6, b[1]), (a[0], 13.6, a[1])] + top, (s, 0, 0), GLASS, 1)
        for k in range(1, 8):
            t = k / 8
            x, z = lerp(a[0], b[0], t), lerp(a[1], b[1], t)
            steel.box(x, 13.6, z, .5, on(WING_D, z) - 14.6, .3, WHITE, .95, cap_top=False)
    glass.face([(-95, 13.6, 57), (67, 13.6, 57), (67, 22.4, 57), (-95, 22.4, 57)], (0, 0, -1), GLASS_D, 1)
    for i in range(17):
        steel.box(-95 + i * 10, 13.6, 56.9, .35, 8.8, .3, WHITE, .95, cap_top=False)
    # sloping roof down to the apron, trapezoid in plan
    top, low = 20.6, 13.4
    P = [(-78, top, 87.6), (40, top, 87.6), (19.5, low, 112.2), (-57.5, low, 112.2)]
    steel.face([(-81, 21.4, 87), (46, 21.4, 87), (46, 20.5, 87.6), (-81, 20.5, 87.6)], (0, 0, 1), WHITE, .95)
    steel.face(P, (0, 1, 0), 0x7c949f, shades=[1.02, 1.02, .9, .9])
    steel.face([(x, y - .8, z) for x, y, z in P], (0, -1, 0), WHITE, .75)
    for a, b, h in ((P[1], P[2], (1, 0, .6)), (P[2], P[3], (0, 0, 1)), (P[3], P[0], (-1, 0, .6))):
        steel.face([a, b, (b[0], b[1] - .8, b[2]), (a[0], a[1] - .8, a[2])], h, WHITE, 1)
    for i in range(1, 10):
        t = i / 10
        a, b = [lerp(P[0][k], P[1][k], t) for k in range(3)], [lerp(P[3][k], P[2][k], t) for k in range(3)]
        steel.face([(a[0] - .14, a[1] + .1, a[2]), (a[0] + .14, a[1] + .1, a[2]), (b[0] + .14, b[1] + .1, b[2]), (b[0] - .14, b[1] + .1, b[2])],
                   (0, 1, 0), RIB, .8)
    # glass front and slanted sides of the gate lounge
    A, B, C, D = (-75, 87), (-56, 110.5), (18, 110.5), (37, 87)
    for a, b, out in ((A, B, (-1, .7)), (C, D, (1, .7))):
        conc.face([(a[0], -4.5, a[1]), (b[0], -4.5, b[1]), (b[0], 5.2, b[1]), (a[0], 5.2, a[1])], (out[0], 0, out[1]), STONE, 1)
        ya, yb = (19.7, 12.9) if a is A else (12.9, 19.7)
        glazed(glass, steel, a, b, 5.2, ya, out, 5, (9,), y1b=yb)
    conc.face([(-56, -4.5, 110.5), (18, -4.5, 110.5), (18, 5.2, 110.5), (-56, 5.2, 110.5)], (0, 0, 1), STONE, 1)
    glazed(glass, steel, B, C, 5.2, 12.9, (0, 1), 4.625, (8.6,))
    lamps(warm, B, C, (0, 1), 5.6, 8.3, 16, .5)
    lamps(warm, B, C, (0, 1), 9.1, 12.4, 16, .5)
    conc.prism([(-59, 110.6), (20, 110.6), (18, 117), (-60, 117)], -4.5, 4.9, WHITE, .95, top_hex=ROOF_FLAT)
    for i in range(9):
        steel.box(-52 + i * 8, -.2, 117.05, 5, 3.6, .1, DARK, .85 + .05 * (i % 3), cap_top=False)


def pier(conc, glass, steel, warm, x0, x1, tip, roof_boxes):
    """Two storey concourse: apron level with doors, glazed gate lounge, low curved metal roof."""
    n = len(PIER)
    west = tip < x0
    rows = []
    for z, y in PIER:
        t = (z - PIER[0][0]) / (PIER[-1][0] - PIER[0][0])
        e = lerp(tip + (8 if west else -8), tip, t)
        xs = (e, x0, x1) if west else (x0, x1, e)
        rows.append([(x, y, z) for x in xs])
    steel.grid(rows, 0x8b9da3, 1, [1, 1.08, 1.12, 1.1, 1.04, .96, .88])
    k, s = (0, -1) if west else (-1, 1)
    for i in range(n - 1):
        p, q = rows[i][k], rows[i + 1][k]
        steel.face([p, q, (q[0], q[1] - .7, q[2]), (p[0], p[1] - .7, p[2])], (s, 0, 0), WHITE, 1)
    lo = min(r[0][0] for r in (rows[0], rows[-1]))
    hi = max(r[-1][0] for r in (rows[0], rows[-1]))
    for row, sg in ((rows[0], -1), (rows[-1], 1)):
        a, b = row[0], row[-1]
        steel.face([a, b, (b[0], b[1] - .7, b[2]), (a[0], a[1] - .7, a[2])], (0, 0, sg), WHITE, 1)
        steel.face([(a[0], a[1] - .7, a[2]), (b[0], b[1] - .7, b[2]), (b[0], b[1] - .7, b[2] - sg * 2), (a[0], a[1] - .7, a[2] - sg * 2)],
                   (0, -1, 0), WHITE, .75)
    ends = [(tip + (10 if west else -10), 64), (tip + (2.5 if west else -2.5), 80.8)]
    inner = x1 if west else x0
    for (e, z), sg in zip(ends, (-1, 1)):
        a, b = ((e, z), (inner, z)) if west else ((inner, z), (e, z))
        conc.face([(a[0], -4.5, z), (b[0], -4.5, z), (b[0], 5.6, z), (a[0], 5.6, z)], (0, 0, sg), WHITE, .92)
        count = round(abs(b[0] - a[0]) / 10)
        glazed(glass, steel, a, b, 5.6, 11.2, (0, sg), 10, (8.2,), .35, .3)
        lamps(warm, a, b, (0, sg), 6, 8.1, count, .7)
        lamps(warm, a, b, (0, sg), 8.7, 11, count, .7)
        if sg > 0:
            m = round(abs(b[0] - a[0]) / 20)
            for i in range(m):
                x = lerp(a[0], b[0], (i + .5) / m)
                steel.face([(x - 4, .1, z + .12), (x + 4, .1, z + .12), (x + 4, 3.9, z + .12), (x - 4, 3.9, z + .12)], (0, 0, 1), DARK, .8 + .1 * (i % 3))
    a, b = ends
    conc.face([(a[0], -4.5, a[1]), (b[0], -4.5, b[1]), (b[0], 5.6, b[1]), (a[0], 5.6, a[1])], (s, 0, 0), WHITE, .9)
    glazed(glass, steel, a, b, 5.6, 11.2, (s, 0), 4, (8.2,), .35, .3)
    glass.face([(a[0], 11.2, a[1]), (b[0], 11.2, b[1])] + [(lerp(a[0], b[0], (z - 64) / 16.8), y - .6, z) for z, y in PIER[::-1] if 64 < z < 80.8],
               (s, 0, 0), GLASS)
    for x, z, w, d, h, c in roof_boxes:
        y = on(PIER, z - d / 2 if z > 72 else z + d / 2)
        steel.box(x, min(on(PIER, z - d / 2), on(PIER, z + d / 2)) - .1, z, w, h, d, c, .95)


def bridge(conc, steel, warm, glass, pts):
    """Boarding bridge: fixed walkway, rotunda on a column, telescoping tunnel, cab on a wheeled truck."""
    y = 5.4
    for (a, b, w, h) in ((pts[0], pts[1], 2.9, 3.0), (pts[1], pts[2], 2.9, 2.9)):
        parts = [(a, b, w, h)]
        if a is pts[1]:
            m = [lerp(a[k], b[k], .5) for k in (0, 1)]
            parts = [(a, m, 3.3, 3.2), (m, b, 2.7, 2.8)]
        for p, q, ww, hh in parts:
            dx, dz = q[0] - p[0], q[1] - p[1]
            n = math.hypot(dx, dz)
            tx, tz = dx / n, dz / n
            nx, nz = -tz * ww / 2, tx * ww / 2
            c = [(p[0] + nx, p[1] + nz), (q[0] + nx, q[1] + nz), (q[0] - nx, q[1] - nz), (p[0] - nx, p[1] - nz)]
            steel.prism(c, y, y + hh, WHITE, .95, bottom=True)
            for s in (1, -1):
                o = 1.02
                e = [(lerp(p[0], q[0], t) + s * nx * o, lerp(p[1], q[1], t) + s * nz * o) for t in (.07, .93)]
                warm.face([(e[0][0], y + 1.1, e[0][1]), (e[1][0], y + 1.1, e[1][1]), (e[1][0], y + 2.2, e[1][1]), (e[0][0], y + 2.2, e[0][1])],
                          (s * nx, 0, s * nz), LAMP_DAY, 1.1)
    r, t, c = pts[1], pts[2], pts[1]
    ring = lambda cx, cz, rad, k: [(cx + rad * math.cos(i * math.tau / k), cz + rad * math.sin(i * math.tau / k)) for i in range(k)]
    steel.prism(ring(*r, 2.5, 8), y - .2, y + 3.5, ROOF_FLAT, .95, bottom=True)
    conc.prism(ring(*r, .75, 6), -4.5, y - .2, STONE, 1, top=False)
    dx, dz = t[0] - r[0], t[1] - r[1]
    n = math.hypot(dx, dz)
    tx, tz = dx / n, dz / n
    at = lambda u, v: (r[0] + tx * u - tz * v, r[1] + tz * u + tx * v)
    q = n * .78
    for v in (-1.9, 1.9):
        steel.prism([at(q - .25, v - .25), at(q + .25, v - .25), at(q + .25, v + .25), at(q - .25, v + .25)], .8, y, STONE_D, 1, top=False)
    conc.prism([at(q - .8, -2.4), at(q + .8, -2.4), at(q + .8, 2.4), at(q - .8, 2.4)], -.6, 1.0, DARK, .8)
    steel.prism([at(n - .8, -2), at(n + 1.8, -2), at(n + 1.8, 2), at(n - .8, 2)], y - .3, y + 3.3, WHITE, 1, bottom=True)
    glass.prism([at(n + 1.8, -1.9), at(n + 2.7, -1.9), at(n + 2.7, 1.9), at(n + 1.8, 1.9)], y - .2, y + 3.1, DARK, .8, bottom=True)


def canopies(conc, glass, steel, warm):
    """Glass canopies over the crossings to the car park, long platform roofs at the kerb."""
    for x0, x1, z0, z1, y in ((-28.5, -14.5, -61, -36.5, 9.0), (18.5, 29.5, -76, -30.6, 10.2), (30.5, 48.5, -76, -42, 9.6)):
        glass.face([(x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1)], (0, 1, 0), 0x6f9b98)
        glass.face([(x0, y - .1, z0), (x1, y - .1, z0), (x1, y - .1, z1), (x0, y - .1, z1)], (0, -1, 0), 0x6f9b98, .9)
        for x in (x0, x1):
            steel.box(x, y - .5, (z0 + z1) / 2, 1.1, .8, z1 - z0, WHITE, 1, cap_bot=True)
        for z in (z0, z1):
            steel.box((x0 + x1) / 2, y - .5, z, x1 - x0, .8, .6, WHITE, 1, cap_bot=True)
        n = round((z1 - z0) / 4)
        for i in range(1, n):
            steel.box((x0 + x1) / 2, y - .3, lerp(z0, z1, i / n), x1 - x0 - 1, .5, .2, WHITE, .97, cap_bot=True)
        for i in range(1, 3 if x1 - x0 < 15 else 4):
            steel.box(lerp(x0, x1, i / (3 if x1 - x0 < 15 else 4)), y - .2, (z0 + z1) / 2, .2, .34, z1 - z0, WHITE, .97)
        m = 4 if z1 - z0 > 30 else 3
        for i in range(m):
            z = lerp(z0 + 2.5, z1 - 2.5, i / (m - 1))
            for x in (x0 + .4, x1 - .4):
                steel.box(x, -4.5, z, .55, y + 4.1, .55, WHITE, .95, cap_top=False)
        warm.face([(lerp(x0, x1, .3), y - .55, z0 + 3), (lerp(x0, x1, .36), y - .55, z0 + 3), (lerp(x0, x1, .36), y - .55, z1 - 3), (lerp(x0, x1, .3), y - .55, z1 - 3)],
                  (0, -1, 0), WHITE, .8)
    for x0, x1, z in ((-53, -34, -40.4), (-13, 11.5, -40), (51, 101, -40)):
        steel.box((x0 + x1) / 2, 2.6, z, x1 - x0, .35, 3.2, WHITE, 1, cap_bot=True)
        n = round((x1 - x0) / 8)
        for i in range(n):
            x = lerp(x0 + 1.5, x1 - 1.5, i / (n - 1))
            steel.box(x, -4.5, z, .28, 7.1, .28, DARK, 1, cap_top=False)


def annex(conc, glass, steel, warm):
    """Office wing at the south east end: white bands, terraces and plant on its flat roof."""
    poly = [(74, 3.5), (152, 3.5), (152, 39), (92, 39)]
    conc.prism(poly, -4.5, 15.4, WHITE, .95, top_hex=ROOF_TAR)
    for y in (1.2, 5, 8.8, 12.4):
        glass.face([(95, y, 39.06), (150, y, 39.06), (150, y + 1.9, 39.06), (95, y + 1.9, 39.06)], (0, 0, 1), GLASS_D)
        glass.face([(152.06, y, 6), (152.06, y, 37), (152.06, y + 1.9, 37), (152.06, y + 1.9, 6)], (1, 0, 0), GLASS_D)
        glass.face([(80, y, 3.44), (150, y, 3.44), (150, y + 1.9, 3.44), (80, y + 1.9, 3.44)], (0, 0, -1), GLASS_D)
        lamps(warm, (95, 39.06), (150, 39.06), (0, 1), y + .1, y + 1.8, 9, .9)
        for i in range(10):
            steel.box(95 + i * 6.1, y, 39.1, .35, 1.9, .22, WHITE, 1, cap_top=False)
    for x0, x1, z0, z1 in ((74, 152, 3.5, 3.9), (92, 152, 38.6, 39), (151.6, 152, 3.9, 38.6)):
        conc.box((x0 + x1) / 2, 15.4, (z0 + z1) / 2, x1 - x0, 1, z1 - z0, WHITE, 1)
    conc.box(106.5, 15.4, 20, 7, 4.6, 26, WHITE, 1)
    conc.box(115, 15.4, 20, 8.4, 3.6, 26, WHITE, .97)
    for x, z, w, d, h in ((84, 12, 5, 6, 2), (90, 20, 5, 9, 2.4), (96, 30, 4, 7, 2), (128, 12, 6, 5, 2), (137, 28, 8, 5, 2.2)):
        steel.box(x, 15.4, z, w, h, d, ROOF_FLAT, .85)


def tower(conc, glass, steel, warm, bcn):
    """Control tower at its real place on the neighbouring terminal. Outline estimated from the satellite picture."""
    ox, oz = -458., 172.
    c = math.sqrt(.5)

    def rot(e, s):  # metres east and south to the local frame
        return (ox + c * (e + s), oz + c * (s - e))

    def rect(e0, e1, s0, s1):
        return [rot(e0, s0), rot(e1, s0), rot(e1, s1), rot(e0, s1)]

    def ring(r, k=8, e=4.):
        return [rot(e + r * math.cos((i + .5) * math.tau / k), r * math.sin((i + .5) * math.tau / k)) for i in range(k)]
    conc.prism(rect(-9.5, 9.5, -5.5, 5.5), 0, 44.5, WHITE, .95)
    for e in (-6, -2, 2, 6):
        for sg in (-1, 1):
            z = 5.56 * sg
            p, q = rot(e - .8, z), rot(e + .8, z)
            h = (q[1] - p[1], p[0] - q[0])
            m = rot(e, z * 2)
            if h[0] * (m[0] - p[0]) + h[1] * (m[1] - p[1]) < 0:
                h = (-h[0], -h[1])
            glass.face([(p[0], 29, p[1]), (q[0], 29, q[1]), (q[0], 42.5, q[1]), (p[0], 42.5, p[1])], (h[0], 0, h[1]), GLASS_D)
    conc.prism(rect(-10.5, 10.5, -6.5, 6.5), 44.5, 45.6, WHITE, 1, bottom=True)
    steel.prism(rect(-9, -3, -4, 4), 45.6, 48.6, 0x6f8894, 1)
    conc.prism(ring(5.0), 45.6, 49, STONE, 1, top=False)
    a, b = ring(5.6), ring(7.2)
    conc.prism(ring(6.6), 48.6, 49.4, WHITE, 1, bottom=True)
    for i in range(8):
        j = (i + 1) % 8
        m = ((a[i][0] + a[j][0]) / 2 - ring(0)[0][0], 0, (a[i][1] + a[j][1]) / 2 - ring(0)[0][1])
        glass.face([(a[i][0], 49.4, a[i][1]), (a[j][0], 49.4, a[j][1]), (b[j][0], 53.4, b[j][1]), (b[i][0], 53.4, b[i][1])], m, 0x2c5650)
        l = [(lerp(a[i][k], a[j][k], t), lerp(b[i][k], b[j][k], t)) for t in (.08, .92) for k in (0, 1)]
        at = lambda k, t: (lerp(l[k * 2][0], l[k * 2][1], t) + m[0] * .02, lerp(49.4, 53.4, t), lerp(l[k * 2 + 1][0], l[k * 2 + 1][1], t) + m[2] * .02)
        warm.face([at(0, .15), at(1, .15), at(1, .9), at(0, .9)], m, 0x2c5650, 1.1)
    steel.prism(ring(7.7), 53.4, 54.3, WHITE, 1, bottom=True)
    ex, ez = rot(4, 0)
    steel.box(ex, 54.3, ez, .3, 4.4, .3, WHITE, 1)
    bcn.box(ex, 58.7, ez, .7, .7, .7, RED, 1.1)
    ax, az = rot(-6, 0)
    steel.box(ax, 48.6, az, .25, 5, .25, WHITE, 1)
    bcn.box(ax, 53.6, az, .5, .5, .5, GREEN, 1.1)


BRIDGES = (((-284, 80.5), (-300, 96), (-291, 124)), ((-262, 80.5), (-262, 112), (-248, 121)), ((-209, 80.5), (-207, 104), (-197, 115)),
           ((-135, 80.5), (-134, 107), (-121, 117)), ((-59, 107), (-64, 116), (-68, 134)), ((18, 109), (13, 118), (7, 133)),
           ((73, 80.5), (63, 98), (74, 113)), ((143, 80.5), (136, 105), (149, 121)), ((199, 80.5), (198, 112), (205, 126)),
           ((241, 80.5), (241, 110), (252, 124)), ((267, 80.5), (266, 108), (275, 119)), ((291, 80.5), (287, 110), (297, 126)))


def build(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    conc = BucketBuilder("Terminal_Concrete", roughness=0.82, metallic=0.04)
    glass = BucketBuilder("Aviation_Glass", roughness=0.12, metallic=0.46)
    steel = BucketBuilder("Airport_Steel", roughness=0.42, metallic=0.45)
    warm = BucketBuilder("Night_Glow_Warm", roughness=0.25, metallic=0.06, emissive_rgb=(1.00, 0.84, 0.56), emissive_strength=1.22)
    bcn = BucketBuilder("Night_Glow_Beacon", roughness=0.20, metallic=0.12, emissive_rgb=(1.00, 0.28, 0.18), emissive_strength=2.35)
    landside(conc, glass, steel, warm)
    wing(steel, conc, WING_B, BL, BR, (-80, 47), 1)
    hall_body(conc, glass, steel, warm)
    between(conc, glass, steel)
    wing(steel, conc, WING_D, DL, DR, (-80.2, 45), -1)
    airside(conc, glass, steel, warm)
    pier(conc, glass, steel, warm, -200, -79, -298, (
        (-257, 73, 5, 5, 2, ROOF_FLAT), (-220, 72, 5, 7, 2.2, WHITE), (-197, 71.5, 16, 7, .7, DARK), (-166, 72, 6, 6, 1.4, ROOF_FLAT),
        (-150, 77, 16, 2, .9, WHITE), (-134, 71, 6, 7, 2, ROOF_FLAT), (-119, 71.5, 14, 7, .7, DARK)))
    pier(conc, glass, steel, warm, 45, 200, 320, (
        (100, 71.5, 14, 7, .7, DARK), (112, 71.5, 4.5, 6, 2, WHITE), (130, 78, 18, 2, .9, WHITE), (155, 71.5, 30, 7, .7, DARK), (174, 71.5, 5, 7, 1.6, ROOF_FLAT),
        (192, 71.5, 5, 6, 2, WHITE), (211, 73, 6, 6, 1.2, ROOF_FLAT), (285, 73, 5, 6, 2.2, WHITE)))
    for p in BRIDGES:
        bridge(conc, steel, warm, glass, p)
    canopies(conc, glass, steel, warm)
    annex(conc, glass, steel, warm)
    tower(conc, glass, steel, warm, bcn)
    for x, y, z in ((-128, 22.3, 31.8), (97.5, 22.3, 31.8), (-107.5, 21.9, 54.4), (79.5, 21.9, 54.4)):
        bcn.box(x, y, z, .6, .6, .6, RED, 1.1)
    objs = [b.to_object() for b in (conc, glass, steel, warm, bcn)]
    print("[gimpo-airport]", sum(len(o.data.polygons) for o in objs), "tris", [(o.name, len(o.data.polygons)) for o in objs])
    bpy.ops.export_scene.gltf(filepath=str(out), export_format="GLB", export_yup=True, export_apply=True, export_normals=True,
                              export_attributes=True, export_materials="EXPORT", export_texcoords=False, export_animations=False)


if __name__ == "__main__":
    export_hero(build, "gimpo-airport")
