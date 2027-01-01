"""Seoul Amsa-dong prehistoric site (서울 암사동 유적, Historic Site No. 267): pit-house village and museum hall.

GLB axes: +X east, +Y up, -Z north, metres, origin 37.560300, 127.130400. y = 0 is DEM 19.25 m.
Hut positions, radii, ground levels and the hall square follow the colliders in landmarks-meta.json.

Facts used, with their sources
  - 1984 to 1988 restoration records in 암사 선사유적 papers (koreascience JAKO198554058411975, JAKO198871663776469):
    pit houses with four posts and cross beams, rafters set as a horn, roof pitch about 50 degrees, posts 1.6 to 1.7 m high
    so a person stoops, a flat entrance with its own small posts and lintel, a lifting door, no windows,
    smoke holes at the top on both sides, a straw cap (주저리) over the apex, reed thatch tied with kudzu rope.
    House 6 has a ridge with gable smoke holes. Most plans are rounded squares, some are round. A hearth in the middle.
  - The same record for the museum hall: one steel framed building of about 310 pyeong and 30 m width, painted,
    anodised aluminium windows, a glazed rear wall 2.9 m high, an upper row of windows, natural ventilation,
    and an entrance shaped like the character for person (a gable) that stands slightly forward.
  - mediahub.seoul.go.kr 1502116 (nine restored houses stand on the site; colliders allow eight here).

Estimates
  - Hut sizes, door positions, fences, stele, lamps, the pottery sculpture and its size.
  - The hall is about 80 percent of the real width so that it stays inside the collider. Its hipped roof, eaves heights,
    louvred ridge vent, bay count and colours are estimates: the record names the parts but gives no elevation.

Five meshes, five draws. Only Thatch_Straw carries a picture: a painted atlas (reed, comb-pattern clay, two sign lines).
Usage: python scripts/blender/gen_hero_amsa_prehistoric.py [-- /tmp/raw.glb]
"""
import math
import os
from pathlib import Path
import sys
from tempfile import gettempdir

import bpy
import numpy as np
from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_output import export_hero  # noqa: E402

WHITE = (.503, .163)  # atlas: a plain spot between brick and sign lines (v from the bottom)
RNG = np.random.default_rng(267)
TAU = 2 * math.pi


def lin(h, k=1.0):
    out = []
    for s in (16, 8, 0):
        c = ((h >> s) & 255) / 255
        out.append(min(1.0, (c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4) * k))
    return tuple(out)


EARTH, EARTH_D, SOOT = 0x7d6a50, 0x5d4c39, 0x1c1510
STONE, STONE_D = 0xa29d92, 0x7f7a70
CLAY = 0xb07a52
CONC, WALL, WALL_D, BRICK = 0x8d8a82, 0xb9ab92, 0x9c8e77, 0x8d6a55
ROOF, ROOF_D, ALU, STEEL = 0x64584c, 0x4c433a, 0x6b6055, 0x4a4640
POLE, POLE_D, FENCE, ROPE = 0x6d543b, 0x4d3a28, 0x80674b, 0x6a5636
GLASS, EMBER = 0x3b4a50, 0x3a2519


class Mesh:
    def __init__(self, name, rough, metal, glow=None, power=0., image=None):
        self.name, self.rough, self.metal, self.glow, self.power, self.image = name, rough, metal, glow, power, image
        self.v, self.c, self.t, self.f, self.s = [], [], [], [], []

    def vert(self, p, c, t=WHITE):
        self.v.append((p[0], -p[2], p[1])); self.c.append(c); self.t.append(t)
        return len(self.v) - 1

    def grid(self, rows, col, uv=None, ref=None, smooth=True, skip=None):
        """rows[i][j] points. col(i, j) linear colour. Faces turn away from ref (a point or a function of the face centre)."""
        ids = [[self.vert(p, col(i, j), uv(i, j) if uv else WHITE) for j, p in enumerate(r)] for i, r in enumerate(rows)]
        for i in range(len(rows) - 1):
            for j in range(len(rows[0]) - 1):
                if skip and skip(i, j):
                    continue
                q = [rows[i][j], rows[i][j+1], rows[i+1][j+1], rows[i+1][j]]
                idx = [ids[i][j], ids[i][j+1], ids[i+1][j+1], ids[i+1][j]]
                self._face(q, idx, ref, smooth)

    def _face(self, q, idx, ref, smooth):
        q, idx = zip(*[(p, k) for n, (p, k) in enumerate(zip(q, idx)) if math.dist(p, q[n-1]) > 1e-5]) if len(q) else (q, idx)
        if len(q) < 3:
            return
        a = np.array(q)
        n = sum(np.cross(a[k] - a[0], a[k+1] - a[0]) for k in range(1, len(a) - 1))
        if np.linalg.norm(n) < 1e-7:
            return
        if ref is not None:
            m = a.mean(0)
            r = np.array(ref(m) if callable(ref) else ref, float)
            if np.dot(n, m - r) < 0:
                idx = idx[::-1]
        self.f.append(tuple(idx)); self.s.append(smooth)

    def poly(self, pts, c, ref=None, uv=None):
        cs = c if isinstance(c, list) else [c] * len(pts)
        self._face(pts, [self.vert(p, k, t) for p, k, t in zip(pts, cs, uv or [WHITE] * len(pts))], ref, False)

    def box(self, o, ax, ay, az, size, h, k=1., bottom=False, k0=.86, back=True, top=True):
        """Box from a base centre o, unit axes, size along them. Slightly darker towards its foot."""
        o, ax, ay, az = (np.array(q, float) for q in (o, ax, ay, az))
        w, t, d = size
        P = lambda a, b, c: tuple(o + ax*a*w/2 + ay*b*t + az*c*d/2)
        lo, hi = lin(h, k * k0), lin(h, k)
        mid = tuple(o + ay * t / 2)
        for a, b in (((-1, -1), (1, -1)), ((1, -1), (1, 1)), ((1, 1), (-1, 1)), ((-1, 1), (-1, -1))):
            if not back and a[1] == b[1] == -1: continue
            self.poly([P(a[0], 0, a[1]), P(b[0], 0, b[1]), P(b[0], 1, b[1]), P(a[0], 1, a[1])], [lo, lo, hi, hi], mid)
        if top:
            self.poly([P(-1, 1, -1), P(1, 1, -1), P(1, 1, 1), P(-1, 1, 1)], lin(h, k * 1.06), mid)
        if bottom:
            self.poly([P(-1, 0, -1), P(1, 0, -1), P(1, 0, 1), P(-1, 0, 1)], lo, mid)

    def abox(self, x0, x1, y0, y1, z0, z1, h, k=1., bottom=False, k0=.92):
        self.box(((x0+x1)/2, y0, (z0+z1)/2), (1, 0, 0), (0, 1, 0), (0, 0, 1), (x1-x0, y1-y0, z1-z0), h, k, bottom, k0)

    def pole(self, a, b, r0, r1=None, h=POLE, k=1., n=6, caps=(True, True), smooth=True):
        a, b = np.array(a, float), np.array(b, float)
        r1 = r0 if r1 is None else r1
        d = b - a; d /= np.linalg.norm(d)
        u = np.cross(d, (0, 1, 0) if abs(d[1]) < .9 else (1, 0, 0)); u /= np.linalg.norm(u)
        w = np.cross(d, u)
        ring = lambda c, r: [tuple(c + u*math.cos(TAU*j/n)*r + w*math.sin(TAU*j/n)*r) for j in range(n+1)]
        A, B = ring(a, r0), ring(b, r1)
        shade = RNG.uniform(.88, 1.1, n + 1); shade[-1] = shade[0]
        axis = lambda m: a + d * np.dot(m - a, d)
        self.grid([A, B], lambda i, j: lin(h, k * shade[j] * (.92 + .1*i)), ref=axis, smooth=smooth)
        for on, R, c in ((caps[0], A, b), (caps[1], B, a)):
            if on:
                self.poly(R[:-1], lin(0xa58a66 if h in (POLE, POLE_D, FENCE) else h, .9*k), tuple(c))

    def rope(self, pts, r, h=ROPE, k=1.):
        """Flat band standing on edge, enough for a rope lying on thatch."""
        self.grid([[(p[0], p[1]+s*r, p[2]) for p in pts] for s in (1, -1)], lambda i, j: lin(h, k*(1.1-.3*i)), ref=lambda m: (np.mean([p[0] for p in pts]), m[1], np.mean([p[2] for p in pts])))

    def stone(self, x, y, z, rx, ry, rz, h, k=1., n=7, m=4):
        """Rough boulder: a jittered low sphere, flat shaded."""
        J = RNG.uniform(.82, 1.14, (m + 1, n + 1)); J[:, -1] = J[:, 0]; J[0] = J[0, 0]; J[-1] = J[-1, 0]
        rot = RNG.uniform(0, TAU)
        rows = [[(x + rx*J[i, j]*math.sin(math.pi*i/m)*math.cos(TAU*j/n+rot), y + ry*J[i, j]*math.cos(math.pi*i/m),
                  z + rz*J[i, j]*math.sin(math.pi*i/m)*math.sin(TAU*j/n+rot)) for j in range(n+1)] for i in range(m+1)]
        kk = RNG.uniform(.85, 1.12, n + 1); kk[-1] = kk[0]
        self.grid(rows, lambda i, j: lin(h, k * kk[j] * (1.1 - .1*i)), ref=(x, y, z), smooth=False)

    def finish(self):
        me = bpy.data.meshes.new(self.name)
        me.from_pydata(self.v, [], self.f); me.update()
        me.polygons.foreach_set('use_smooth', self.s)
        li = np.empty(len(me.loops), int); me.loops.foreach_get('vertex_index', li)
        ca = me.color_attributes.new('Color', 'BYTE_COLOR', 'CORNER')
        ca.data.foreach_set('color', np.c_[np.array(self.c, float), np.ones(len(self.c))][li].ravel())
        mat = bpy.data.materials.new(self.name); mat.use_nodes = True
        nt = mat.node_tree; bsdf = nt.nodes['Principled BSDF']
        bsdf.inputs['Roughness'].default_value, bsdf.inputs['Metallic'].default_value = self.rough, self.metal
        vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Color'; out = vc.outputs['Color']
        if self.image:
            uv = me.uv_layers.new(name='UV'); uv.data.foreach_set('uv', np.array(self.t, float)[li].ravel())
            tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = self.image
            mix = nt.nodes.new('ShaderNodeMix'); mix.data_type, mix.blend_type = 'RGBA', 'MULTIPLY'
            mix.inputs['Factor'].default_value = 1.
            cut = nt.nodes.new('ShaderNodeMath'); cut.operation = 'GREATER_THAN'; cut.inputs[1].default_value = .4   # alpha mask
            nt.links.new(tx.outputs['Alpha'], cut.inputs[0]); nt.links.new(cut.outputs[0], bsdf.inputs['Alpha'])
            nt.links.new(tx.outputs['Color'], mix.inputs[6]); nt.links.new(out, mix.inputs[7]); out = mix.outputs[2]
        nt.links.new(out, bsdf.inputs['Base Color'])
        if self.glow:
            bsdf.inputs['Emission Color'].default_value = (*self.glow, 1)
            bsdf.inputs['Emission Strength'].default_value = self.power
        me.materials.append(mat)
        bpy.context.scene.collection.objects.link(bpy.data.objects.new(self.name, me))
        me.calc_loop_triangles()
        print(self.name, len(me.loop_triangles), 'triangles')


# Atlas 1024 x 512. Left half reed with a strip of cut-out reed ends below it (v under .125).
# Right half: clay 512 x 352, brick 512 x 72, a plain white spot, two sign lines of 40 px.
def paint_atlas():
    rng = np.random.default_rng(5)
    img = Image.new('RGB', (1024, 512), (255, 255, 255)); d = ImageDraw.Draw(img)
    d.rectangle((0, 0, 511, 511), fill=(176, 160, 132))
    for _ in range(7000):  # single reeds, running down the slope
        x, y, L = rng.uniform(0, 512), rng.uniform(-80, 512), rng.uniform(40, 190)
        g, w = rng.normal(0, 26), rng.uniform(-.045, .045)
        c = tuple(int(np.clip(v + g + e, 40, 255)) for v, e in zip((198, 181, 150), rng.normal(0, 5, 3)))
        for ox in (-512, 0, 512):
            if -20 < x + ox < 532:
                d.line((x+ox, y, x+ox+w*L, y+L), fill=c, width=int(rng.integers(1, 4)))
    a = np.asarray(img).astype(np.float32).copy()
    v = np.linspace(0, 1, 512)[:, None, None]
    a[:, :512] *= .72 + .34 * np.clip(v / .45, 0, 1) ** .8   # shade under the course above
    a[448:, :512] = a[380:444, :512]
    # Clay: pinched body with firing clouds, short strokes at the rim, herringbone on the body, slant lines near the foot.
    small = rng.random((9, 9)).astype(np.float32); small[:, -1] = small[:, 0]
    cloud = np.asarray(Image.fromarray(small).resize((512, 352), Image.Resampling.BICUBIC))
    a[:352, 512:] = np.array((226, 218, 208)) * (.8 + .32 * cloud[..., None])
    img = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(img)

    def cut(x0, y0, x1, y1, w=3):
        for ox in (0, -512, 512):
            q = (x0 + ox, y0, x1 + ox, y1)
            if max(q[0], q[2]) < 0 or min(q[0], q[2]) > 512: continue
            for off, c, ww in ((1, (240, 230, 216), w), (0, (112, 96, 82), w)):
                cx = [min(max(q[k], 0), 511) + 512 for k in (0, 2)]
                d.line((cx[0], q[1]+off*2, cx[1], q[3]+off*2), fill=c, width=ww)
    for r in range(5):
        for i in range(32):
            cut(i*16+2, 14 + r*15, i*16+9, 25 + r*15)
    for r in range(8):
        y = 104 + r*20
        for i in range(32):
            up = r % 2
            cut(i*16, y + (16 if up else 0), i*16 + 15, y + (0 if up else 16), 2)
    for i in range(16):
        cut(i*32, 276, i*32 + 22, 340, 2)
    d.rectangle((512, 352, 1023, 511), fill=(255, 255, 255))
    d.rectangle((512, 352, 1023, 423), fill=(206, 200, 190))
    for row in range(6):                                   # 0.8 m of brick, 3 m long
        for k in range(-1, 16):
            x0 = 512 + k*34 + (17 if row % 2 else 0); t = rng.normal(0, 13)
            if x0 + 32 < 512 or x0 + 1 > 1023: continue
            d.rectangle((max(512, x0+1), 353 + row*12, min(1023, x0+32), 362 + row*12), fill=tuple(int(np.clip(v + t, 0, 255)) for v in (222, 214, 206)))
    font = '/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc'
    for y, text, fill in ((432, '서울 암사동 유적', (62, 58, 52)), (472, '암사동 선사유적박물관', (54, 48, 42))):
        size = 34
        while ImageDraw.Draw(img).textlength(text, ImageFont.truetype(font, size)) > 480: size -= 1
        ft = ImageFont.truetype(font, size); w = d.textlength(text, ft)
        d.text((768 - w/2, y + 20), text, font=ft, fill=fill, anchor='lm', stroke_width=1, stroke_fill=fill)
    # Reed ends: opaque at the top of the strip, single stalks of uneven length below.
    alpha = np.full((512, 1024), 255, np.uint8); strip = Image.new('L', (512, 64), 0); e = ImageDraw.Draw(strip)
    e.rectangle((0, 0, 511, 9), fill=255)
    for k in range(300):
        x, L, w = rng.uniform(0, 512), 12 + 50 * rng.random() ** 1.6, rng.uniform(-4, 4)
        for ox in (-512, 0, 512):
            e.polygon([(x+ox-2.2, 0), (x+ox+2.2, 0), (x+ox+w+.7, L), (x+ox+w-.7, L)], fill=255)
    alpha[448:, :512] = np.asarray(strip)
    # Drawn at 1024 x 512, shipped at 736 x 368 to keep the site under 2 MB of video memory.
    img = Image.fromarray(np.dstack([np.asarray(img), alpha])).convert('RGBa').resize((736, 368), Image.Resampling.LANCZOS).convert('RGBA')
    path = Path(gettempdir()) / 'amsa-atlas.png'
    img.save(path)
    return bpy.data.images.load(str(path))




def sign(m, a, b, c, d_, row, ref, hexc, k=1.):
    """Quad lower left, lower right, upper right, upper left as seen by the reader."""
    y0, y1 = (471, 432) if row == 0 else (511, 472)
    t = [(514/1024, 1-y0/512), (1022/1024, 1-y0/512), (1022/1024, 1-y1/512), (514/1024, 1-y1/512)]
    m.poly([a, b, c, d_], lin(hexc, k), ref, t)


# Pit houses -------------------------------------------------------------------
def pit_house(M, cx, yg, cz, R, height, door, tone, ridge=0., square=2.5, screen=False):
    earth, thatch, timber, fire = M['earth'], M['thatch'], M['timber'], M['fire']
    H = height * .94
    y0 = yg + .24
    dx, dz = math.cos(door), math.sin(door)
    rx, rz = -dz, dx
    hw = .60                                    # half of the clear opening
    half = math.asin(min(.9, (hw + .02) / (R * .86)))
    n = 25 if R > 4 else 21
    ang = [-half, -half*.34, half*.34, half] + [half + (TAU - 2*half) * (k + RNG.uniform(-.16, .16)) / n for k in range(1, n)] + [TAU - half]
    N = len(ang)
    y_cut = 1.62
    t_cut = (yg + y_cut - y0) / H
    wob = np.array([.02*math.sin(3*a + 1.3*R) + .015*math.sin(5*a + R) for a in ang])

    def at(a, t, off=0., w=0.):
        ca, sa = math.cos(a), math.sin(a)
        # rounded square plan (exponent) that turns into a cone towards the top
        e = square + (2 - square) * min(1, max(0, t))
        base = R * (.965 if square > 2 else 1) / (abs(ca)**e + abs(sa)**e) ** (1/e)
        r = base * (1 - t) * (1 + .10*t) * (1 + w) + off
        lx, lz = ca * r, sa * r                 # door frame: lx along the door axis, lz along the ridge
        lz += ridge * min(1, max(0, t)) * max(-1, min(1, sa * 1.7))
        return (cx + dx*lx + rx*lz, y0 + H*t + off*.55, cz + dz*lx + rz*lz)
    axis = lambda m: (cx, m[1] - 1.2, cz)
    door_col = lambda j: j < 3

    # Low earth bank with a trodden gap at the door, and the deep skirt under it.
    prof = [(1.13, -2.6), (1.12, -.05), (1.06, .24), (.96, .31), (.84, .12)]
    bank = []
    for k, (f, h) in enumerate(prof):
        row = []
        for a in [TAU*q/20 for q in range(21)]:
            gap = max(0, 1 - abs((a + math.pi) % TAU - math.pi) / (half * 2.3))
            j = (0 if k < 1 else .05*math.sin(7*a + R*3) + .03*math.sin(11*a + 2*k))
            yy = h + (j * (.8 if k > 1 else .3)); yy = yy if k < 2 else yy*(1-gap) + .05*gap
            p = at(a, 0, 0); f2 = f * (1 + (.012*math.sin(9*a + k) if k else 0))
            row.append((cx + (p[0]-cx)*f2, yg + yy, cz + (p[2]-cz)*f2))
        bank.append(row)
    bs = RNG.uniform(.88, 1.1, (5, 21)); bs[:, -1] = bs[:, 0]
    earth.grid(bank, lambda i, j: lin(EARTH if i < 4 else EARTH_D, tone * bs[i, j]), ref=axis)
    # Floor, beaten earth, dark inside.
    floor = [at(a, 0, -.15) for a in ang]
    for a, b in zip(floor, floor[1:] + floor[:1]):
        earth.poly([(a[0], yg+.07, a[2]), (b[0], yg+.07, b[2]), (cx, yg+.05, cz)], [lin(EARTH_D, .62), lin(EARTH_D, .62), lin(EARTH_D, .4)], (cx, yg-5, cz))

    # Reed courses: each hangs over the one below, with a ragged lower edge and visible thickness.
    nc = 6 if R > 4 else 5
    cuts = [0] + [k/nc*.9 for k in range(1, nc)] + [.92]
    for k in range(nc):
        lo, hi = cuts[k], min(.93, cuts[k+1] + .035)
        rag = RNG.uniform(-.05, .055, N) + .025*np.sin(np.arange(N)*1.7 + k)
        thick = RNG.uniform(.11, .17, N)
        rag[-1], thick[-1] = rag[0], thick[0]
        shade = tone * RNG.uniform(.88, 1.09, N) * (.9 + .035*k)
        cols = np.where(RNG.random(N) < .5, 0, 1); cols[-1], shade[-1] = cols[0], shade[0]
        u0 = RNG.uniform(0, .2)

        def row(t, off, ragged, kk):
            out = []
            for j in range(N):
                tt = t + (rag[j] / H * 1.3 if ragged else 0)
                out.append(at(ang[j], tt, off if off is not None else thick[j], wob[j]))
            return out
        rows = [row(hi, .03, False, k), row(lo, None, True, k), row(lo + .012, -.05, True, k)][:3 if k < 3 else 2]
        # Lower courses stop at the door: their panels there are left out or cut to the head of the opening.
        clip = lo < t_cut
        pal = (0x9d8e70, 0x90836b)
        c = lambda i, j: lin(pal[cols[j]], shade[j] * (1.0, 1.1, .34)[i])
        turns = 3 if R > 4 else 2.5
        uv = lambda i, j: (.004 + .49 * abs(((ang[j] / TAU * turns * 2 + u0 * 5 + k * .37) % 2) - 1), (.99, .14, .14)[i])
        # The mirrored u keeps every strip inside the reed half of the atlas.
        thatch.grid(rows, c, uv, axis, True, skip=(lambda i, j: door_col(j)) if clip else None)
        if clip and hi > t_cut:
            part = [[at(ang[j], max(t_cut, t), o, wob[j]) for j in range(4)] for t, o in ((hi, .03), (t_cut, .1), (t_cut, -.06))]
            thatch.grid(part, lambda i, j: lin(pal[0], tone*(1, .9, .4)[i]), lambda i, j: (.1 + .03*j, (.9, .1, .1)[i]), axis)
        # Cut-out reed ends hang from the lower edge.
        hang = []
        for j in range(N):
            a, b = np.array(rows[0][j]), np.array(rows[1][j]); dn = (b - a) / np.linalg.norm(b - a)
            hang.append(tuple(b + dn * (.20 if k else .15) + (0, -.02, 0)))
        thatch.grid([rows[1], hang], lambda i, j: lin(pal[cols[j]], shade[j] * (1.1, 1.2)[i]), lambda i, j: (uv(i, j)[0], (.122, .004)[i]), axis, True,
                    skip=(lambda i, j: door_col(j)) if clip else None)
    # Soot-dark inner lining so the door and smoke holes look into shade.
    liner = [[at(a, max(t, t_cut + .02) if (j <= 3 and t < t_cut + .02) else t, -.10) for j, a in enumerate(ang)] for t in (.0, .4, .9)]
    earth.grid(liner, lambda i, j: lin(SOOT, 1.25 - .2*i), ref=lambda m: m + (m - np.array((cx, yg+1, cz))), skip=lambda i, j: door_col(j) and i == 0 and t_cut > .3)
    earth.poly(liner[-1][:-1], lin(SOOT, .5), (cx, yg+50, cz))
    # Kudzu rope laid round the thatch.
    for t in ((.30, .58) if R > 3.6 else (.42,)):
        thick_rope = [at(a, t, .16, wob[j]) for j, a in enumerate(ang)][3 if t < t_cut + .06 else 0:]
        timber.rope(thick_rope, .024)

    # Straw cap over the apex, tied round its neck.
    m = 16
    ca = [TAU*j/m for j in range(m+1)]
    jag = RNG.uniform(-.035, .03, m + 1); jag[-1] = jag[0]
    capr = [[at(a, t + (jag[j] if t == .845 else 0), o) for j, a in enumerate(ca)] for t, o in ((1.0, .10), (.915, .23), (.845, .34), (.86, .05))]
    cs = RNG.uniform(.84, 1.08, m + 1); cs[-1] = cs[0]
    thatch.grid(capr, lambda i, j: lin(0x8a7c62, tone*cs[j]*(.9, .92, 1.1, .3)[i]), lambda i, j: (.49*j/m + .004, (.9, .6, .14, .14)[i]), axis)
    tip = [tuple(np.array(q_) + (np.array(q_) - np.array(p_)) / max(.01, math.dist(p_, q_)) * .2 + (0, -.05, 0)) for p_, q_ in zip(capr[1], capr[2])]
    thatch.grid([capr[2], tip], lambda i, j: lin(0x968769, tone*cs[j]*1.1), lambda i, j: (.49*j/m + .004, (.122, .004)[i]), axis)
    thatch.poly([at(a, 1.0, .10) for a in ca[:-1]], lin(0x7e6d4e, tone), (cx, yg, cz), [(.1 + .05*math.cos(a), .6 + .05*math.sin(a)) for a in ca[:-1]])
    timber.rope([at(a, .925, .25) for a in ca], .035)

    # Poles: rafters crossing out of the apex, and the posts and beams inside.
    top = y0 + H
    ends = [(-ridge, 3), (ridge, 3)] if ridge else [(0, 5)]
    for s, count in ends:
        o = np.array((cx + rx*s, top - .1, cz + rz*s))
        for q in range(count):
            a = TAU*(q + .3)/count + RNG.uniform(-.2, .2) + door
            v = np.array((math.cos(a)*.62, 1., math.sin(a)*.62)); v /= np.linalg.norm(v)
            timber.pole(tuple(o - v*.7), tuple(o + v*RNG.uniform(.48, .8)), .065, .05, POLE, RNG.uniform(.85, 1.1), 5, (False, True))
    if ridge:
        timber.pole((cx - rx*(ridge+.55), top + .16, cz - rz*(ridge+.55)), (cx + rx*(ridge+.55), top + .16, cz + rz*(ridge+.55)), .075, .07)
    q = R * .40
    corner = [(cx + dx*a*q + rx*b*q, cz + dz*a*q + rz*b*q) for a, b in ((1, 1), (-1, 1), (-1, -1), (1, -1))]
    hp = 1.72
    for (ax, az), (bx, bz) in zip(corner, corner[1:] + corner[:1]):
        timber.pole((ax, yg, az), (ax, yg+hp, az), .085, .075, POLE_D, .8, 4, (False, False))
        timber.pole((ax, yg+hp, az), (bx, yg+hp, bz), .07, h=POLE_D, k=.7, n=3, caps=(False, False))
    # Hearth in the middle.
    for j in range(6):
        a = TAU*j/6
        earth.stone(cx + .46*math.cos(a), yg+.12, cz + .46*math.sin(a), .17, .12, .14, STONE_D, .6, 5, 2)
    fire.grid([[(cx + r*math.cos(TAU*j/7), yg + h, cz + r*math.sin(TAU*j/7)) for j in range(8)] for r, h in ((.40, .10), (.22, .2), (.09, .38), (0, .52))],
              lambda i, j: lin(EMBER, 1.1 - .2*i), ref=(cx, yg, cz), smooth=False)

    # Smoke holes under the cap, facing away from the door on both sides.
    def hood(side):
        a = side * math.pi / 2
        p, q_ = np.array(at(a, .82, .13)), np.array(at(a, .64, .13))
        up = p - q_; up /= np.linalg.norm(up)
        out = np.array((rx*side, 0, rz*side)); tn = np.array((dx, 0, dz)); face = np.cross(tn, up); face *= np.sign(np.dot(face, out))
        c0 = (p + q_) / 2 + face * .04
        w, h = (.30, .44) if R > 3.6 else (.24, .36)
        A, B, C = c0 - tn*w - up*h*.5, c0 + tn*w - up*h*.5, c0 + up*h*.6
        earth.poly([tuple(A), tuple(B), tuple(C)], [lin(SOOT, .5)]*3, tuple(c0 - face))
        for e, s in ((A, -1), (B, 1)):
            timber.pole(tuple(e - up*.12 + face*.03 + tn*s*.02), tuple(C + up*.14 + face*.05 - tn*s*.05), .035, h=POLE_D, n=4, caps=(False, True))
        timber.pole(tuple(A - tn*.08), tuple(B + tn*.08), .03, h=POLE_D, n=3)
    hood(1); hood(-1)

    # Flat entrance: two forked posts, a lintel, side walls of reed and a small thatched porch roof.
    P = lambda f, s, y: (cx + dx*f + rx*s, yg + y, cz + dz*f + rz*s)
    rf = R * (1.0 if square > 2 else 1.02) + .22
    rb = R * (1 - 1.62/H) - .25
    hs = hw + .06
    for s in (-1, 1):
        timber.pole(P(rf, s*hs, -.5), P(rf, s*(hs-.03), 1.56), .075, .065, POLE)
        timber.pole(P(rf - .75, s*hs, -.3), P(rf - .75, s*hs, 1.5), .06, h=POLE_D, k=.85, n=4, caps=(False, False))
        for y in (.95,):
            timber.pole(P(rf + .05, s*(hs+.05), y), P(rb + .5, s*(hs+.05), y), .03, h=POLE_D, n=3, caps=(True, False))
        # reed cheek wall, two faces
        for off, kk in ((.03, .55), (.10, .95)):
            q = [P(rf - .03, s*(hs+off), .02), P(rb, s*(hs+off), .02), P(rb, s*(hs+off), 1.62), P(rf - .03, s*(hs+off), 1.62)]
            thatch.poly(q, [lin(0x91846b, tone*kk*g) for g in (.8, .7, .95, 1.05)], P(rf, s*(hs + (.5 if off < .05 else 0)), 1),
                        [(.05, .14), (.33, .14), (.33, .9), (.05, .9)])
        thatch.poly([P(rf - .03, s*(hs+.03), .02), P(rf - .03, s*(hs+.10), .02), P(rf - .03, s*(hs+.10), 1.62), P(rf - .03, s*(hs+.03), 1.62)],
                    lin(0x91846b, tone*.8), P(0, 0, 1), [(.2, .14), (.22, .14), (.22, .9), (.2, .9)])
    timber.pole(P(rf + .02, -hs-.28, 1.58), P(rf + .02, hs+.28, 1.58), .07, h=POLE)
    timber.pole(P(rf + .02, 0, 1.6), P(rf + .02, 0, 2.02), .045, h=POLE_D, n=5)
    timber.pole(P(rf + .34, 0, 2.03), P(rb + .1, 0, 2.03), .05, h=POLE)
    for s in (-1, 1):   # porch roof slopes, ragged at the front and the eaves
        nf = 4
        rows, under = [], []
        for i, (w, y) in enumerate(((0, 2.17), (.55, 1.92), (1.08, 1.52))):
            fr = [rf + .36 + RNG.uniform(-.07, .06) - .05*i] + [rf + .36 - (rf + .36 - rb + .1*0) * k/nf for k in range(1, nf + 1)]
            rows.append([P(f, s*w, y + (RNG.uniform(-.05, .05) if i == 2 else 0)) for f in fr])
        under = [tuple(np.array(p) - np.array((rx*s*.06, .13, rz*s*.06))) for p in rows[2]]
        front = [r[0] for r in rows]
        sh = RNG.uniform(.88, 1.08, nf + 1)
        thatch.grid(rows + [under], lambda i, j: lin(0x968769, tone*sh[j]*(.92, 1.02, 1.12, .4)[i]), lambda i, j: (.03 + .1*j, (.9, .5, .14, .14)[i]), P(rf*.5, 0, 1.0))
        fu = [tuple(np.array(p) - np.array((0, .13, 0))) for p in front]
        thatch.grid([front, fu], lambda i, j: lin(0x968769, tone*(.95, .45)[i]), lambda i, j: (.2 + .03*j, .1 + .1*i), P(0, 0, 1.6), False)
        ends_ = [tuple(np.array(p) + np.array((rx*s*.09, -.15, rz*s*.09))) for p in rows[2]]
        thatch.grid([rows[2], ends_], lambda i, j: lin(0xa3967a, tone), lambda i, j: (.03 + .1*j, (.122, .004)[i]), P(rf*.5, 0, 1.4))
        hangf = [tuple(np.array(p) + np.array((dx*.03, -.24, dz*.03))) for p in front]
        thatch.grid([[tuple(np.array(p) + np.array((dx*.02, -.02, dz*.02))) for p in front], hangf], lambda i, j: lin(0xa3967a, tone*.95), lambda i, j: (.2 + .06*j, (.122, .004)[i]), P(0, 0, 1.6), False)
    # Lifted woven screen door, propped by a stick.
    if screen:
        a, b = P(rf + .1, -hw, 1.50), P(rf + .1, hw, 1.50)
        c_, d_ = P(rf + 1.12, hw, 1.13), P(rf + 1.12, -hw, 1.13)
        thatch.poly([a, b, c_, d_], lin(0x9d8e70, tone), P(rf, 0, -1), [(.05, .3), (.25, .3), (.25, .9), (.05, .9)])
        lo = [tuple(np.array(p) - (0, .05, 0)) for p in (a, b, c_, d_)]
        thatch.poly(lo, lin(0x7c6c50, tone*.7), P(rf, 0, 9), [(.05, .3), (.25, .3), (.25, .9), (.05, .9)])
        for f, y in ((.1, 1.48), (.6, 1.30), (1.12, 1.11)):
            timber.pole(P(rf + f, -hw-.06, y), P(rf + f, hw+.06, y), .028, h=POLE_D, n=4)
        for s in (-1, 1):
            timber.pole(P(rf + 1.08, s*(hw-.03), 1.13), P(rf + 1.16, s*(hw+.02), -.35), .028, h=POLE, n=4)


def village(M):
    earth, thatch, timber, fire, lamp = M['earth'], M['thatch'], M['timber'], M['fire'], M['hall']
    huts = [  # x, ground, z, radius, height, door angle, tone, half ridge, plan exponent, lifted screen
        (-14.5, -.51, -2.5, 4.75, 6.2, 1.25, 1.02, .75, 2.8, True),
        (-22.0, -.80, -13.5, 4.1, 5.1, 1.05, .93, 0, 2.0, False),
        (-9.5, -.26, -15.5, 3.6, 4.5, 1.45, 1.03, 0, 2.6, False),
        (-26.5, -.92, -2.0, 3.8, 4.7, .85, .90, 0, 2.6, False),
        (-24.5, -.82, 11.5, 4.1, 5.2, .35, .98, .5, 2.6, False),
        (-14.0, -.38, 14.5, 3.5, 4.4, 1.20, 1.05, 0, 2.0, True),
        (-5.5, -.01, 17.5, 3.2, 4.0, 1.55, .97, 0, 2.5, False),
        (-18.5, -.56, 22.5, 3.7, 4.6, .85, .94, 0, 2.0, False),
    ]
    for h in huts:
        pit_house(M, *h)

    # Shared outdoor hearth: ash bed, ring of river stones, crossed logs over embers.
    x, y, z = -15., -.47, 5.5
    ring = lambda r, yy, n=18, j=0.: [(x + r*(1 + j*math.sin(3*TAU*k/n + r))*math.cos(TAU*k/n), yy, z + r*(1 + j*math.sin(3*TAU*k/n + r))*math.sin(TAU*k/n)) for k in range(n+1)]
    earth.grid([ring(2.4, y-1.2), ring(2.35, y+.02, j=.04), ring(1.9, y+.12, j=.03), ring(1.2, y+.10), ring(0, y+.08)],
               lambda i, j: lin(EARTH_D if i < 3 else 0x3f3a35, (.9, 1.1, 1.15, .9, .7)[i]), ref=(x, y-3, z))
    for k in range(13):
        a = TAU*k/13 + RNG.uniform(-.06, .06)
        earth.stone(x + 1.32*math.cos(a), y+.2, z + 1.32*math.sin(a), RNG.uniform(.22, .32), RNG.uniform(.17, .25), RNG.uniform(.2, .27), (0x8c867b, STONE_D, 0x7d7262)[k % 3], .9, 6, 3)
    for a, r, k in ((.3, .10, .75), (1.35, .085, .9), (2.4, .11, .6), (3.4, .08, .8)):
        c, s = math.cos(a), math.sin(a)
        timber.pole((x - c*.9, y+.12, z - s*.9), (x + c*.42, y+.62, z + s*.42), r, r*.8, POLE_D, k)
    fire.grid([[(x + r*math.cos(TAU*j/9 + r)*(1 + .15*math.sin(j*2.3)), y + h, z + r*math.sin(TAU*j/9 + r)*(1 + .15*math.sin(j*2.3))) for j in range(10)] for r, h in ((.8, .10), (.55, .2), (.25, .34), (0, .38))],
              lambda i, j: lin(0x2e2a27, .75 + .5*(j % 2)), ref=(x, y, z), smooth=False)
    # Log seats round the fire.
    for a in (.2, 2.0, 4.0):
        c, s = math.cos(a), math.sin(a)
        timber.pole((x + c*3.1 - s*.85, y+.2, z + s*3.1 + c*.85), (x + c*3.1 + s*.85, y+.2, z + s*3.1 - c*.85), .2, .19, POLE, .9, 9)

    # Comb-pattern pot, pointed foot set in a collar of stones on a round granite plinth.
    px, py, pz = -5.2, -.05, 5.2
    def lathe(m, prof, h, n=24, uv=None, ref=None, kk=None, smooth=True):
        m.grid([[(px + r*math.cos(TAU*j/n), py + yy, pz + r*math.sin(TAU*j/n)) for j in range(n+1)] for r, yy in prof],
               lambda i, j: lin(h, (kk[i] if kk else 1.)), uv, ref or (lambda c: (px, c[1] - .3, pz)), smooth)
    for r0, r1, a, b in ((2.42, 2.38, -1.8, .22), (1.62, 1.58, .22, .60)):
        lathe(earth, [(r0, a), (r1, b-.05)], STONE, kk=(.8, .95))
        lathe(earth, [(r1, b-.05), (r1-.05, b)], STONE, kk=(1.0, 1.1))
        lathe(earth, [(r1-.05, b), (0, b)], STONE, kk=(1.04, 1.0))
    for k in range(9):
        a = TAU*k/9
        earth.stone(px + .56*math.cos(a), py+.70, pz + .56*math.sin(a), .22, .17, .19, STONE_D, 1., 6, 3)
    body = [(.05, .55), (.22, .66), (.40, .90), (.58, 1.2), (.75, 1.55), (.90, 1.92), (1.02, 2.3), (1.11, 2.68), (1.17, 3.02), (1.20, 3.26)]
    ys = [(b[1]-.55)/2.71 for b in body]
    lathe(thatch, body, CLAY, 32, lambda i, j: (.502 + .496*abs(((j/32*4) % 2) - 1), 1 - .6875*(1-ys[i])*.985 - .003), kk=[.8 + .24*q for q in ys])
    lathe(earth, [(1.20, 3.26), (1.17, 3.31), (1.10, 3.30), (1.06, 3.2)], CLAY, 30, kk=(.95, 1.1, 1.0, .8), ref=(px, py+2, pz))
    lathe(earth, [(1.06, 3.2), (.95, 2.4), (.66, 1.5), (0, 1.2)], CLAY, 20, kk=(.7, .4, .22, .15), ref=lambda c: (px + 3*(c[0]-px), c[1] - .5, pz + 3*(c[2]-pz)))
    # Ground lamps: stone foot, lit head, cap.
    for bx, bz in ((px + 2.2, pz + 1.6), (px - 2.6, pz + 2.8)):
        earth.abox(bx-.16, bx+.16, py-.8, py+.55, bz-.16, bz+.16, STONE)
        lamp.abox(bx-.115, bx+.115, py+.55, py+.80, bz-.115, bz+.115, GLASS, 1.6)
        for sx in (-1, 1):
            for sz in (-1, 1):
                timber.abox(bx+sx*.125-.02, bx+sx*.125+.02, py+.55, py+.80, bz+sz*.125-.02, bz+sz*.125+.02, STEEL)
        earth.abox(bx-.18, bx+.18, py+.80, py+.88, bz-.18, bz+.18, STONE, 1.05, True)

    # Post and rail fence: split posts with cut tops, rails lashed with rope.
    for run in ([(-5.4, -13., -.18), (-4.6, -7.2, -.14), (-3.8, -1.8, -.10)], [(-1.8, 7.8, -.02), (1.8, 11.4, .04), (5.8, 15., .06)]):
        pts = []
        for a, b in zip(run, run[1:]):
            k = max(1, round(math.dist(a[:2], b[:2]) / 1.8))
            pts += [tuple(np.array(a) + (np.array(b)-np.array(a))*q/k) for q in range(k)]
        pts.append(run[-1])
        for i, (fx, fz, fy) in enumerate(pts):
            lean = RNG.uniform(-.03, .03, 2); hh = RNG.uniform(.92, 1.06)
            timber.pole((fx, fy-.6, fz), (fx+lean[0], fy+hh, fz+lean[1]), .085, .072, FENCE, RNG.uniform(.85, 1.1), 6, (False, True))
            if i + 1 < len(pts):
                gx, gz, gy = pts[i+1]
                u = np.array((gx-fx, 0, gz-fz)); u /= np.linalg.norm(u); nn = np.array((u[2], 0, -u[0])) * .10
                for h in (.40, .78):
                    dy = RNG.uniform(-.03, .03, 2)
                    timber.pole(tuple(np.array((fx, fy+h+dy[0], fz)) - u*.14 + nn), tuple(np.array((gx, gy+h+dy[1], gz)) + u*.14 + nn), .05, .042, FENCE, RNG.uniform(.88, 1.1), 5)
            for h in (.40, .78):
                timber.pole((fx, fy+h-.035, fz), (fx, fy+h+.035, fz), .098, h=ROPE, n=6, caps=(False, False))

    # Name stone beside the path, on a plinth, lettering cut on the side facing the trail (south east).
    mx, my, mz, yaw = -6.2, -.10, -.8, .9
    ax, az = np.array((math.cos(yaw), 0, -math.sin(yaw))), np.array((math.sin(yaw), 0, math.cos(yaw)))
    up = (0, 1, 0)
    earth.box((mx, my-1.2, mz), ax, up, az, (2.3, 1.42, .95), STONE_D, 1.)
    c0 = np.array((mx, my+.22, mz))
    out = [(-1., 0), (.98, 0), (1.03, .7), (.90, 1.25), (.42, 1.46), (-.35, 1.40), (-.86, 1.18), (-1.04, .62)]
    F = [tuple(c0 + ax*a + az*.24 + np.array((0, b, 0))) for a, b in out]
    Bk = [tuple(c0 + ax*a*.97 - az*.24 + np.array((0, b*.98, 0))) for a, b in out]
    earth.poly(F, [lin(STONE, .92 + .1*(k % 3)) for k in range(8)], tuple(c0)); earth.poly(Bk, lin(STONE, .85), tuple(c0))
    for k in range(8):
        earth.poly([F[k], F[(k+1) % 8], Bk[(k+1) % 8], Bk[k]], lin(STONE, .95 + .08*(k % 2)), tuple(c0 + np.array((0, .7, 0))))
    S = lambda a, b: tuple(c0 + ax*a + az*.248 + np.array((0, b, 0)))
    sign(thatch, S(-.92, .66), S(.92, .66), S(.92, .80), S(-.92, .80), 0, tuple(c0), STONE, .98)


# Museum hall --------------------------------------------------------------------
def hall(M):
    earth, timber, glass, thatch = M['earth'], M['timber'], M['hall'], M['thatch']
    cx, cz, F0 = 19.8, -7.25, .45
    half = 10.7                       # wall line
    up = np.array((0, 1., 0))
    earth.abox(cx-half-.35, cx+half+.35, -2.6, F0-.08, cz-half-.35, cz+half+.35, CONC, .92)
    earth.abox(cx-half-.42, cx+half+.42, F0-.08, F0, cz-half-.42, cz+half+.42, CONC, 1.12)
    earth.abox(cx-half+.32, cx+half-.32, F0, 3.45, cz-half+.32, cz+half-.32, 0x4a4540, .5)   # dark core behind the glass

    Y1 = 3.40                         # head of the lower storey
    sides = {'w': ((-1, 0, 0), (0, 0, 1)), 's': ((0, 0, 1), (1, 0, 0)), 'e': ((1, 0, 0), (0, 0, -1)), 'n': ((0, 0, -1), (-1, 0, 0))}
    nb = 7; bw = 2*half/nb
    for key, (n, a) in sides.items():
        n, a = np.array(n, float), np.array(a, float)
        o = np.array((cx, F0, cz)) + n*half
        def bx(m, s, y, w, h, d, out, c, k=1., bottom=False, top=True):
            m.box(tuple(o + a*s + n*(out - d/2) + up*y), a, up, n, (w, h, d), c, k, bottom, back=False, top=top)
        def pane(s0, s1, y0, y1, out):
            q = [tuple(o + a*s + n*out + up*y) for s, y in ((s0, y0), (s1, y0), (s1, y1), (s0, y1))]
            glass.poly(q, [lin(GLASS, .8), lin(GLASS, .8), lin(GLASS, 1.35), lin(GLASS, 1.35)], (cx, 1.5, cz))
        def brick(mid, y0, y1, out):
            q = [tuple(o + a*s + n*out + up*y) for s, y in ((mid-bw/2, y0), (mid+bw/2, y0), (mid+bw/2, y1), (mid-bw/2, y1))]
            v0, v1 = 1 - 423.5/512, 1 - 423.5/512 + 71/512*min(1, y1/.82)
            thatch.poly(q, lin(BRICK, 1.15), (cx, 1, cz), [(.5015, v0), (.998, v0), (.998, v1), (.5015, v1)])
        def window(s0, s1, y0, y1, lights, transom=None):
            pane(s0, s1, y0, y1, -.16)
            w = .07
            for y in (y0, y1-w) + ((transom,) if transom else ()):
                bx(timber, (s0+s1)/2, y, s1-s0, w, .10, -.08, ALU, 1., True)
            for q in range(lights+1):
                s = s0 + w/2 + (s1-s0-w)*q/lights
                bx(timber, s, y0, w, y1-y0, .12, -.07, ALU, top=False)
        for i in range(nb):
            s0, s1 = -half + bw*i, -half + bw*(i+1); mid = (s0+s1)/2
            if key == 'w' and i == 3:
                continue
            if key == 'e':                                            # rear wall, 2.9 m of glass
                window(s0+.14, s1-.14, .02, 2.92, 3, 2.2)
            elif key == 'w' and i in (0, 6) or key in 'ns' and i in (0, 3, 6):    # clad bays, four sheets with open joints
                brick(mid, .0, .32, .01)
                ph = 2.60/3
                for r in range(3):
                    for q in (-1, 1):
                        bx(earth, mid + q*(bw-.28)/4, .32 + r*ph, (bw-.28)/2-.03, ph-.03, .14, -.02, WALL, .96 + .05*((r+i+(q > 0)) % 2))
                bx(earth, mid, .3, bw-.28, 2.62, .1, -.10, WALL_D, .45)
            else:                                                     # brick sill with a three light window
                brick(mid, 0, .82, .0)
                bx(earth, mid, .82, bw-.24, .07, .28, .04, CONC, 1.15, True)
                window(s0+.14, s1-.14, .89, 2.92, 3, 2.25)
        for i in range(nb+1):                                         # steel posts
            bx(timber, -half + bw*i, 0, .24, Y1-F0, .30, .08, STEEL, 1.05, top=False)
            bx(earth, -half + bw*i, 0, .36, .18, .42, .14, CONC, 1.1)
        bx(timber, 0, 2.93, 2*half+.3, .34, .22, .02, ROOF_D, 1.2, True)

    # Roofs: a low hipped skirt roof, a strip of upper windows, a main hipped roof with a louvred vent.
    sq = lambda r, y: [(cx-r, y, cz-r), (cx+r, y, cz-r), (cx+r, y, cz+r), (cx-r, y, cz+r), (cx-r, y, cz-r)]
    def hip(e, ye, i, yi, seam, ov):
        E, I = sq(e, ye), sq(i, yi)
        for s in range(4):
            a, b, c, d = (np.array(q) for q in (E[s], E[s+1], I[s+1], I[s]))
            timber.poly([tuple(q) for q in (a, b, c, d)], [lin(ROOF, .88), lin(ROOF, .88), lin(ROOF, 1.06), lin(ROOF, 1.06)], (cx, ye-6, cz))
            u = (b-a)/np.linalg.norm(b-a); nn = np.cross(u, d-a); nn /= np.linalg.norm(nn); nn *= np.sign(nn[1])
            slope = (yi-ye)/(e-i); L = 2*e
            k = int(L/seam)
            for q in range(1, k):                                     # standing seams
                s_ = q*L/k; run = min(s_, L-s_, e-i)
                if run < .3: continue
                p = a + u*s_; inn = np.cross(u, (0, 1, 0)); inn *= np.sign(np.dot(inn, np.array((cx, 0, cz)) - np.array((p[0], 0, p[2]))))
                t = p + inn*run + up*slope*run
                w, h = u*.022, nn*.055
                timber.poly([tuple(p-w), tuple(t-w), tuple(t+h), tuple(p+h)], lin(ROOF, .8), tuple(p+w*9))
                timber.poly([tuple(p+w), tuple(t+w), tuple(t+h), tuple(p+h)], lin(ROOF, 1.2), tuple(p-w*9))
            timber.pole(tuple(a + up*.03), tuple(d + up*.03), .07, h=ROOF_D, k=1.2, n=6, caps=(True, False))
            # fascia, soffit, gutter
            timber.poly([tuple(a-up*.24), tuple(b-up*.24), tuple(b), tuple(a)], lin(ROOF_D, 1.), (cx, ye, cz))
            f = (e-ov)/e
            si = [np.array((cx + (q[0]-cx)*f, ye-.24, cz + (q[2]-cz)*f)) for q in (a, b)]
            timber.poly([tuple(a-up*.24), tuple(b-up*.24), tuple(si[1]), tuple(si[0])], lin(WALL_D, .7), (cx, ye+9, cz))
            out = np.cross(u, up); out *= np.sign(np.dot(out, a - np.array((cx, a[1], cz))))
            m = (a+b)/2 + out*.075 - up*.17
            timber.box(tuple(m), u, up, out, (L+.28, .14, .15), ALU, 1.2, True)
    hip(half+.95, 3.55, 7.7, 4.62, 1.05, 1.05)
    for s in ((-1, -1), (1, -1), (1, 1), (-1, 1)):                    # rainwater pipes on the corners
        x, z = cx + s[0]*(half+.16), cz + s[1]*(half+.16)
        timber.pole((x, F0-.4, z), (x, 3.35, z), .055, h=ALU, k=1.1, n=7, caps=(False, False))
    timber.abox(cx-7.75, cx+7.75, 4.3, 4.85, cz-7.75, cz+7.75, ROOF_D, 1.15)
    for key, (n, a) in sides.items():
        n, a = np.array(n, float), np.array(a, float); o = np.array((cx, 4.85, cz)) + n*7.6
        q = [tuple(o + a*s + up*y) for s, y in ((-7.6, 0), (7.6, 0), (7.6, .98), (-7.6, .98))]
        glass.poly(q, [lin(GLASS, .85)]*2 + [lin(GLASS, 1.2)]*2, (cx, 5, cz))
        for i in range(13):
            s = -7.6 + 15.2*i/12
            wide = i % 3 == 0
            timber.box(tuple(o + a*s), a, up, n, (.22 if wide else .07, .98, .22 if wide else .12), STEEL if wide else ALU, 1.1, back=False, top=False)
        timber.box(tuple(o + up*.45), a, up, n, (15.2, .05, .10), ALU, back=False)
    hip(8.5, 5.98, 1.75, 8.55, 1.05, .9)
    # Ridge vent
    timber.abox(cx-1.75, cx+1.75, 8.4, 8.62, cz-1.75, cz+1.75, ROOF_D, 1.1)
    timber.abox(cx-1.45, cx+1.45, 8.6, 9.08, cz-1.45, cz+1.45, STEEL, .6)
    for y in (8.66, 8.80, 8.94):
        timber.abox(cx-1.56, cx+1.56, y, y+.045, cz-1.56, cz+1.56, ALU, 1.2, True)
    r0, r1 = sq(1.85, 9.08), (cx, 9.52, cz)
    for s in range(4):
        timber.poly([r0[s], r0[s+1], r1], lin(ROOF, 1.05), (cx, 8, cz))
        timber.poly([tuple(np.array(r0[s])-up*.08), tuple(np.array(r0[s+1])-up*.08), r0[s+1], r0[s]], lin(ROOF_D), (cx, 9, cz))

    # Gabled entrance, standing slightly forward of the west wall.
    wx = cx - half; fx = wx - 1.55; g = 2.6
    earth.abox(fx-.1, wx, -2.6, F0, cz-g-.2, cz+g+.2, CONC, 1.05)
    for i in range(2):
        earth.abox(fx-.1-.36*(i+1), fx-.1, -1.6, F0-.17*(i+1), cz-g+.1, cz+g-.1, CONC, 1.16)
    # apex and eaves of the gable
    ya, ye = 5.35, 2.95
    for s in (-1, 1):
        timber.box((fx+.18, F0, cz+s*(g-.12)), (1, 0, 0), up, (0, 0, 1), (.28, 2.75, .24), STEEL, 1.1)
        earth.box((fx+.18, F0, cz+s*(g-.12)), (1, 0, 0), up, (0, 0, 1), (.44, .2, .40), CONC, 1.1)
        A, B = np.array((0, ya, cz)), np.array((0, ye, cz+s*(g+.55)))
        f_, b_ = np.array((fx-.55, 0, 0)), np.array((wx+2.4, 0, 0)); th = up*.2
        ref = (cx, 1., cz)
        timber.poly([tuple(A+f_), tuple(A+b_), tuple(B+b_), tuple(B+f_)], [lin(ROOF, 1.05)]*2+[lin(ROOF, .9)]*2, (cx, -9, cz))
        timber.poly([tuple(A+f_-th), tuple(A+b_-th), tuple(B+b_-th), tuple(B+f_-th)], lin(WALL_D, .75), (fx, 99, cz))
        timber.poly([tuple(B+f_-th), tuple(B+b_-th), tuple(B+b_), tuple(B+f_)], lin(ROOF_D), (cx, ye, cz))
        # barge board
        timber.poly([tuple(A+f_-th*1.6-up*.02), tuple(B+f_-th*1.6-up*.02), tuple(B+f_+up*.05), tuple(A+f_+up*.05)], lin(ROOF_D, 1.25), (cx, 3, cz))
        for q in range(1, 5):
            p = f_ + (b_-f_)*q/5
            w = np.array((.022, 0, 0)); nn = up*.06
            for sg in (-1, 1):
                timber.poly([tuple(A+p+w*sg), tuple(B+p+w*sg), tuple(B+p+nn), tuple(A+p+nn)], lin(ROOF, 1.+.15*sg), tuple(A+p-w*sg*9-up))
        # side cheek walls of the porch
        earth.abox(wx-.45, wx+.1, F0, 2.75, cz+s*(g-.15)-.1, cz+s*(g-.15)+.1, WALL)
    timber.abox(fx+.06, fx+.30, 3.18, 3.42, cz-g, cz+g, STEEL, 1.15, True)
    timber.abox(fx-.02, fx+.05, 3.06, 3.52, cz-2.0, cz+2.0, 0xd8d0c0, 1., True)
    sign(thatch, (fx-.03, 3.14, cz-1.9), (fx-.03, 3.14, cz+1.9), (fx-.03, 3.43, cz+1.9), (fx-.03, 3.43, cz-1.9), 1, (cx, 3, cz), 0xd8d0c0)
    # glazed gable
    pt = lambda x, z, y: (x, y, cz+z)
    ht = lambda z: ya - .22 - (ya-ye)/(g+.55)*abs(z)
    X = fx + .2
    glass.poly([pt(X, -g+.35, 3.42), pt(X, g-.35, 3.42), pt(X, 0, ht(0))], [lin(GLASS, .9), lin(GLASS, .9), lin(GLASS, 1.4)], (cx, 3.5, cz))
    for z in (-1.35, -.68, 0, .68, 1.35):
        timber.abox(X-.06, X+.02, 3.42, ht(z), cz+z-.035, cz+z+.035, ALU)
    # doors: two leaves and side lights in frames, set back under the porch
    D = wx - .10
    glass.poly([pt(D, -g+.3, F0), pt(D, g-.3, F0), pt(D, g-.3, 3.2), pt(D, -g+.3, 3.2)], [lin(GLASS, .7)]*2+[lin(GLASS, 1.2)]*2, (cx, 1, cz))
    for z in (-2.25, -1.05, 0, 1.05, 2.25):
        w = .05 if abs(z) > .1 else .035
        timber.abox(D-.12, D+.02, F0, 3.2, cz+z-w, cz+z+w, ALU, 1.1)
    for y, h in ((F0, .10), (2.62, .08), (3.12, .08)):
        timber.abox(D-.10, D+.02, y, y+h, cz-g+.3, cz+g-.3, ALU, 1.05, True)
    for z in (-.12, .12):
        timber.pole((D-.17, F0+.85, cz+z), (D-.17, F0+1.45, cz+z), .018, h=0xb8b4aa, n=6)
        for y in (.92, 1.38):
            timber.pole((D-.17, F0+y, cz+z), (D-.06, F0+y, cz+z), .012, h=0xb8b4aa, n=4, caps=(False, False))
    glass.abox(fx+.5, wx-.35, 3.05, 3.09, cz-1.2, cz+1.2, 0x9a9488, 1., True)   # soffit light


def build(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    atlas = paint_atlas()
    M = {
        'earth': Mesh('Earth_Stone_Plinth', .9, 0.),
        'thatch': Mesh('Thatch_Straw', .95, 0., image=atlas),
        'timber': Mesh('Timber_DarkMetal', .74, .06),
        'fire': Mesh('Night_Glow_Hearth', .8, 0., (1., .56, .18), 1.95),
        'hall': Mesh('Night_Glow_Museum', .14, .1, (1., .84, .54), 1.2),
    }
    village(M); hall(M)
    for m in M.values():
        m.finish()
    bpy.ops.export_scene.gltf(filepath=str(out), export_format='GLB', export_yup=True, export_texcoords=True, export_normals=True,
                              export_vertex_color='MATERIAL', export_image_format='WEBP', export_image_quality=78,
                              export_animations=False, export_cameras=False, export_lights=False)


if __name__ == '__main__':
    export_hero(build, 'amsa-prehistoric')
    sys.stdout.flush()
    os._exit(0)
