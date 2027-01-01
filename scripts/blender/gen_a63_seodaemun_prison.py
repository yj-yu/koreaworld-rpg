"""Seodaemun Prison History Hall (서대문형무소역사관, Historic Site 324): the memorial's red brick
exhibition hall, central guard hall, cell blocks, gate, watchtower and perimeter wall.

Usage: /tmp/bv/bin/python scripts/blender/gen_a63_seodaemun_prison.py [-- out.glb]
Font for the name plate: PLATE_FONT (default WenQuanYi Zen Hei, any font with Hangul works).

Axes: x east, y up, z south in metres, rotated in the game by ry 0.677. The buildings keep the
footprints c_-4_-2 #254 #255 #257 #260, the terraces and the skirt depth of the earlier model, so
the entry in public/data/landmarks-meta.json (colliders, far shapes) still fits.

Sources (text only, no photograph was sampled or traced):
  - Encyclopedia of Korean Culture E0005840: opened 1908; blocks 9 to 13 and the central hall
    kept; security office 1923, now the exhibition hall; block 9 said to be of brick, 1929.
  - Academy of Korean Studies wiki (dh.aks.ac.kr, 서대문형무소): security office two storeys and a
    basement, front roof built high and imposing; central hall and cell blocks two storeys,
    central hall joined to blocks 10, 11 and 12, block 9 standing alone.
  - Seoul media hub 176416 and 2003879: red brick wall of 1923, 4 to 4.5 m high, two of six
    watchtowers left, 10 m high; a large Taegukgi hangs on the outer wall of block 9.
Estimates (no measured drawing was available): every storey height, window size, bay count and
spacing, roof pitch and covering, the ridge monitors, stone quoins, dormers, chimneys, brick bond,
the plan of the watchtower, the gate leaves, the lesser corner turret and which wall of block 9
carries the flag.
Laid out from an aerial view (Esri World Imagery, looked at only): the fan shaped exercise yard, the
outer wall, the gate, the five lesser buildings and the bare earth yard. The tower
on the south side stands on an octagon 10.4 m high in the building map. Their heights, openings and
the brick of the fan are estimates; the names of the lesser buildings were not settled.

Six materials, six draws. Red_Brick_Heritage, Charcoal_Slate_Roofs and Dark_Stone_Brick_Skirt
carry small repeating procedural pictures; all else is vertex colour. *_Glow lights after sunset.
"""
import json
import math
import os
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

import bpy
import numpy as np
from mathutils import Vector
from mathutils.geometry import tessellate_polygon
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
from hero_output import export_hero  # noqa: E402

BRICK_TILE = (1.76, 1.68)   # eight stretchers by 24 courses
SLATE_TILE = (1.92, 1.92)   # eight tiles by eight courses
STONE_TILE = (2.40, 1.60)   # four courses of rough ashlar

BRICK, WARM, DARK, ARCH = (.96, .95, .94), (1., 1., 1.), (.80, .77, .77), (1.0, .86, .80)
STONE, STONE_LT, STONE_DK = '#a8a295', '#b7b1a4', '#858076'
FRAME = '#cfc9ba'
IRON, IRON_LT, PANE = '#25282b', '#41464a', '#1c242b'
ROOF, ROOF_DK, RIDGE = (1., 1., 1.), (.80, .80, .82), (1.1, 1.1, 1.12)
COS, SIN = math.cos(.677), math.sin(.677)     # the entry's ry
LIT, LAMP = '#2c343e', '#d6cdb8'


def linear(c):
    if isinstance(c, str):
        c = [int(c[i:i+2], 16) / 255 for i in (1, 3, 5)]
        return tuple(v/12.92 if v <= .04045 else ((v+.055)/1.055)**2.4 for v in c)
    return tuple(min(1., v) for v in c)


# ---------------------------------------------------------------- pictures

def grain(rng, h, w, n):
    """Tiling smooth noise around 0."""
    g = rng.random((n, n))
    g = np.pad(g, 2, mode='wrap')
    im = Image.fromarray(g.astype(np.float32))
    s = np.asarray(im.resize((w*(n+4)//n, h*(n+4)//n), Image.Resampling.BICUBIC))
    a, b = 2*h//n, 2*w//n
    return s[a:a+h, b:b+w] - .5


def brick_picture(path):
    """English bond: a course of stretchers over a course of headers, 70 mm a course."""
    n, rng = 384, np.random.default_rng(1908)
    img = np.zeros((n, n, 3))
    img[:] = np.array([.60, .56, .50])
    img += rng.normal(0, .02, (n, n, 1))
    edge = np.round(np.linspace(0, n, 25)).astype(int)
    for c in range(24):
        stretch = c % 2 == 0
        count = 8 if stretch else 16
        off = 0 if stretch else n/32
        for k in range(count):
            a, b = round(k*n/count+off)+1, round((k+1)*n/count+off)-1
            tone = 1 + rng.normal(0, .07)
            col = np.array([.490, .285, .232])*tone
            if rng.random() < .07:
                col = np.array([.415, .255, .220])*tone
            if rng.random() < .05:
                col = np.array([.535, .325, .265])*tone
            xs = np.arange(a, b) % n
            ys = np.arange(edge[c]+2, edge[c+1]-1)
            img[np.ix_(ys, xs)] = col + rng.normal(0, .018, (len(ys), len(xs), 1))
            img[np.ix_(ys[:1], xs)] *= 1.10
            img[np.ix_(ys[-1:], xs)] *= .82
    img *= (1 + .16*grain(rng, n, n, 4) + .10*grain(rng, n, n, 16))[..., None]
    save(img, path)


def slate_picture(path):
    n, rng = 128, np.random.default_rng(1923)
    img = np.zeros((n, n, 3))
    s = n//8
    for r in range(8):
        for k in range(8):
            xs = (np.arange(k*s, (k+1)*s) + (s//2 if r % 2 else 0)) % n
            col = np.array([.285, .300, .318])*(1+rng.normal(0, .075))
            cell = np.ones((s, s, 1))*col
            cell *= np.linspace(.90, 1.06, s)[:, None, None]
            cell[-2:] *= .52
            cell[:, 0] *= .66
            img[np.ix_(np.arange(r*s, (r+1)*s), xs)] = cell
    img *= (1 + .18*grain(rng, n, n, 4))[..., None] + rng.normal(0, .012, (n, n, 1))
    save(img, path)


def stone_picture(path):
    n, rng = 128, np.random.default_rng(1907)
    img = np.zeros((n, n, 3))
    s = n//4
    for r in range(4):
        cuts = [0, 39, 85, 128] if r % 2 else [0, 50, 93, 128]
        off = 19*r
        for a, b in zip(cuts, cuts[1:]):
            xs = (np.arange(a, b)+off) % n
            cell = np.ones((s, b-a, 1))*np.array([.44, .425, .395])*(1+rng.normal(0, .07))
            cell[:2] *= .62
            cell[2:4] *= 1.1
            cell[:, :2] *= .62
            img[np.ix_(np.arange(r*s, (r+1)*s), xs)] = cell
    img *= (1 + .2*grain(rng, n, n, 8))[..., None] + rng.normal(0, .02, (n, n, 1))
    save(img, path)


def save(img, path):
    Image.fromarray((np.clip(img, 0, 1)*255).astype(np.uint8)).save(path, quality=88)


# ---------------------------------------------------------------- mesh building

class Mesh:
    def __init__(self, name, rough, metal, picture=None, tile=None, glow=None):
        self.name, self.rough, self.metal = name, rough, metal
        self.picture, self.tile, self.glow = picture, tile, glow
        self.v, self.f, self.c, self.uv, self.soft = [], [], [], [], {}

    def poly(self, pts, col=(1, 1, 1), uv=None, order=None):
        """Flat convex polygon, counter clockwise from outside. col is one colour or one a corner."""
        col = [linear(col)]*len(pts) if isinstance(col, str) or np.ndim(col) == 1 else [linear(c) for c in col]
        if self.tile and uv is None:
            p = [Vector(q) for q in pts]
            n = Vector((0, 0, 0))
            for i in range(1, len(p)-1):
                n += (p[i]-p[0]).cross(p[i+1]-p[0])
            n.normalize()
            h = Vector((n.z, 0, -n.x))
            h = h.normalized() if h.length > 1e-4 else Vector((1, 0, 0))
            up = n.cross(h)
            uv = [(q.dot(h)/self.tile[0], q.dot(up)/self.tile[1]) for q in p]
        b = len(self.v)
        self.v += [(x, -z, y) for x, y, z in pts]
        self.c += col
        self.uv += uv or [(0, 0)]*len(pts)
        for t in order or [(0, i, i+1) for i in range(1, len(pts)-1)]:
            self.f.append(tuple(b+i for i in t))

    def build(self, folder):
        me = bpy.data.meshes.new(self.name)
        me.from_pydata(self.v, [], self.f)
        ca = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT')
        ca.data.foreach_set('color', np.c_[np.array(self.c), np.ones(len(self.c))].astype(np.float32).ravel())
        me.color_attributes.active_color = ca
        if self.tile:
            layer = me.uv_layers.new(name='UVMap')
            idx = np.array(self.f).ravel()
            layer.data.foreach_set('uv', np.array(self.uv, np.float32)[idx].ravel())
        mat = bpy.data.materials.new(self.name)
        mat.use_nodes = True
        nt = mat.node_tree
        bs = nt.nodes['Principled BSDF']
        bs.inputs['Roughness'].default_value, bs.inputs['Metallic'].default_value = self.rough, self.metal
        vc = nt.nodes.new('ShaderNodeVertexColor')
        vc.layer_name = 'Color'
        src = vc.outputs['Color']
        if self.picture:
            path = Path(folder)/(self.name+'.jpg')
            self.picture(path)
            tex = nt.nodes.new('ShaderNodeTexImage')
            tex.image = bpy.data.images.load(str(path))
            tex.image.pack()
            mix = nt.nodes.new('ShaderNodeMix')
            mix.data_type, mix.blend_type = 'RGBA', 'MULTIPLY'
            mix.inputs[0].default_value = 1
            nt.links.new(tex.outputs['Color'], mix.inputs[6])
            nt.links.new(src, mix.inputs[7])
            src = mix.outputs[2]
        nt.links.new(src, bs.inputs['Base Color'])
        if self.glow:
            bs.inputs['Emission Color'].default_value = (*self.glow[0], 1)
            bs.inputs['Emission Strength'].default_value = self.glow[1]
        if self.soft:                   # the yard is one smooth sheet, everything else keeps its flat faces
            n = np.zeros((len(self.v), 3))
            for p in me.polygons:
                for i in p.vertices:
                    n[i] = p.normal
            same = {}
            for i, k in self.soft.items():
                same.setdefault(k, []).append(i)
            for group in same.values():
                m = n[group].sum(0)
                n[group] = m/np.linalg.norm(m)
            me.normals_split_custom_set_from_vertices(n.tolist())
        me.materials.append(mat)
        bpy.context.collection.objects.link(bpy.data.objects.new(self.name, me))
        print(f'  {self.name}: {len(self.f)} triangles')
        return len(self.f)


class Face:
    """A vertical plane. u runs right seen from outside, v is height, d is out of the wall."""

    def __init__(self, x, z, ux, uz):
        self.o, self.u, self.n = (x, z), (ux, uz), (-uz, ux)

    def __call__(self, u, v, d=0.):
        return (self.o[0]+u*self.u[0]+d*self.n[0], v, self.o[1]+u*self.u[1]+d*self.n[1])

    def rect(self, m, u0, v0, u1, v1, d=0., col=(1, 1, 1)):
        m.poly([self(u0, v0, d), self(u1, v0, d), self(u1, v1, d), self(u0, v1, d)], col)

    def box(self, m, u0, u1, v0, v1, d0, d1, col=(1, 1, 1), sides='ftlr'):
        p = self
        quads = {'f': ((u0, v0, d1), (u1, v0, d1), (u1, v1, d1), (u0, v1, d1)),
                 'k': ((u1, v0, d0), (u0, v0, d0), (u0, v1, d0), (u1, v1, d0)),
                 't': ((u0, v1, d1), (u1, v1, d1), (u1, v1, d0), (u0, v1, d0)),
                 'b': ((u0, v0, d0), (u1, v0, d0), (u1, v0, d1), (u0, v0, d1)),
                 'l': ((u0, v0, d0), (u0, v0, d1), (u0, v1, d1), (u0, v1, d0)),
                 'r': ((u1, v0, d1), (u1, v0, d0), (u1, v1, d0), (u1, v1, d1))}
        for s in sides:
            m.poly([p(*q) for q in quads[s]], col)


class Block:
    """A rectangular building: length L along its own x axis, width W along z."""

    def __init__(self, cx, cz, L, W, yaw=0.):
        self.cx, self.cz, self.L, self.W = cx, cz, L, W
        self.a = a = (math.cos(yaw), math.sin(yaw))
        mk = lambda lx, lz, ux, uz: Face(*self.at(lx, lz), ux*a[0]-uz*a[1], ux*a[1]+uz*a[0])
        self.S, self.N = mk(0, W/2, 1, 0), mk(0, -W/2, -1, 0)
        self.E, self.Wt = mk(L/2, 0, 0, -1), mk(-L/2, 0, 0, 1)
        self.sides = [(self.S, L), (self.E, W), (self.N, L), (self.Wt, W)]

    def at(self, lx, lz):
        return self.cx+lx*self.a[0]-lz*self.a[1], self.cz+lx*self.a[1]+lz*self.a[0]

    def p(self, lx, y, lz):
        x, z = self.at(lx, lz)
        return (x, y, z)

    def band(self, m, v0, v1, out, col=(1, 1, 1), only='SENW', top=True, bottom=True, slope=0.):
        """A projecting course with mitred ledges. slope lowers its outer top edge (weathering)."""
        for key, (f, w) in zip('SENW', self.sides):
            if key not in only:
                continue
            h, o = w/2, w/2+out
            m.poly([f(-o, v0, out), f(o, v0, out), f(o, v1-slope, out), f(-o, v1-slope, out)], col)
            if top:
                m.poly([f(-o, v1-slope, out), f(o, v1-slope, out), f(h, v1, 0), f(-h, v1, 0)], col)
            if bottom:
                m.poly([f(-h, v0, 0), f(h, v0, 0), f(o, v0, out), f(-o, v0, out)], col)


class Site:
    def __init__(self):
        world = json.load(open('public/data/world-static.json'))
        o = json.load(open('public/chunks/manifest.json'))['origin']
        h = next(h for h in world['heroLandmarks'] if h['id'] == 'seodaemun-prison')
        self.pivot = (h['lon']-o['lon'])*o['kx'], (o['lat']-h['lat'])*o['kz']
        self.dem = world['landmarkDemY']['seodaemun-prison']
        self.boxes = []             # corners and top of every wall and building of the yard, for the colliders
        self.brick = Mesh('Red_Brick_Heritage', .88, 0., brick_picture, BRICK_TILE)
        self.stone = Mesh('White_Granite_Quoins_Plinth', .82, 0.)
        self.slate = Mesh('Charcoal_Slate_Roofs', .74, .04, slate_picture, SLATE_TILE)
        self.iron = Mesh('Dark_Iron_Frames_Bars', .50, .45)
        self.skirt = Mesh('Dark_Stone_Brick_Skirt', .90, 0., stone_picture, STONE_TILE)
        self.glow = Mesh('Memorial_Floodlight_Glow', .30, .05, glow=((1., .72, .34), 1.75))

    # ------------------------------------------------------------ openings
    def arc(self, u, w, top, rise, n):
        """Points of a circular head from right to left; the ends lie rise below the crown."""
        if rise <= 0:
            return [(u+w/2, top), (u-w/2, top)]
        r = (w*w/4+rise*rise)/(2*rise)
        a = math.asin(min(1, w/2/r))
        return [(u+r*math.sin(a-2*a*i/n), top-r+r*math.cos(a-2*a*i/n)) for i in range(n+1)]

    def wall(self, f, half, v0, v1, holes, col=BRICK, tops=None):
        """Brick wall from -half to half with real openings. holes with one centre stack in a column.

        A hole: u, w, v (sill), h, rise, n segments, dep (reveal), kind.
        """
        cols = {}
        for h in holes:
            cols.setdefault((h['u'], h['w']), []).append(h)
        at = -half
        foot = tuple(c*.84 for c in col)
        def part(u0, a, u1, b):
            c0, c1 = (foot if a == v0 else col), col
            self.brick.poly([f(u0, a), f(u1, a), f(u1, b), f(u0, b)], [c0, c0, c1, c1])
        # A regular cell wall needs only piers beside the windows and whole courses between them.
        rows = sorted({(h['v'], h['v']+h['h']+h['ring']) for h in holes})
        even = all(h['kind'] == 'cell' for h in holes) and len(holes) == len(rows)*len(cols)
        for (u, w), stack in sorted(cols.items()):
            for a, b in rows if even else [(v0, v1)]:
                part(at, a, u-w/2, b)
            at = u+w/2
            base = [(u+w/2, v0), (u-w/2, v0)]          # right to left
            for h in sorted(stack, key=lambda h: h['v']):
                sill = h['v']
                if not even:
                    self.cap(f, base, [(u+w/2, sill), (u-w/2, sill)], col, foot if base[0][1] == v0 else col)
                head = self.arc(u, w, sill+h['h'], h['rise'], h['n'])
                ring = [(a, b+h['ring']) for a, b in head]
                if h['kind'] == 'cell':                 # level top, as a gauged segmental arch is cut
                    ring = [(a, sill+h['h']+h['ring']) for a, _ in head]
                for (a, b), (c, d), (c2, d2), (a2, b2) in zip(head, head[1:], ring[1:], ring):
                    # Soldier bricks: the picture turned a quarter so the joints radiate.
                    uv = [(q/BRICK_TILE[0], p/BRICK_TILE[1]) for p, q in ((a, b), (a, b2), (c, d2), (c, d))]
                    self.brick.poly([f(a, b), f(a2, b2), f(c2, d2), f(c, d)], ARCH, uv)
                base = [ring[0], ring[-1]] if h['kind'] == 'cell' else ring
                self.fit(f, h, head)
            if not even:
                self.cap(f, base, [(u+w/2, v1), (u-w/2, v1)], col, col)
        for a, b in rows if even else [(v0, v1)]:
            part(at, a, half, b)
        if even:
            for a, b in zip([v0]+[r[1] for r in rows], [r[0] for r in rows]+[v1]):
                part(-half, a, half, b)

    def cap(self, f, low, high, col, colow):
        """Wall between a (curved) lower line and a straight upper line, both right to left."""
        v = high[0][1]
        if max(p[1] for p in low) > v-.005:
            return
        for (a, b), (c, d) in zip(low, low[1:]):
            self.brick.poly([f(c, d), f(a, b), f(a, v), f(c, v)], [colow, colow, col, col])

    def fit(self, f, h, head):
        """Reveal, sill, pane, sash and bars of one opening."""
        u, w, v, dep, kind = h['u'], h['w'], h['v'], h['dep'], h['kind']
        line = [(u+w/2, v)] + head + [(u-w/2, v)]
        shade = tuple(c*.72 for c in BRICK)
        for (a, b), (c, d) in zip(line, line[1:]):
            self.brick.poly([f(a, b, 0), f(a, b, -dep), f(c, d, -dep), f(c, d, 0)][::-1], shade)
        if kind == 'open':
            return
        mesh, col = (self.glow, LIT) if h.get('lit') else (self.iron, PANE)
        if kind == 'door':
            mesh, col = self.iron, '#343a3c'
        f.rect(mesh, u-w/2, v, u+w/2, v+h['h'], -dep, col)          # corners hide behind the arch
        if kind == 'door':
            self.door(f, h)
            return
        spring = head[0][1]
        a, b = u-w/2-.09, u+w/2+.09                    # weathered sill, undercut back to the wall
        self.stone.poly([f(a, v-.02, .085), f(b, v-.02, .085), f(u+w/2, v+.05, -dep), f(u-w/2, v+.05, -dep)], STONE_LT)
        self.stone.poly([f(a, v-.16, .012), f(b, v-.16, .012), f(b, v-.02, .085), f(a, v-.02, .085)], STONE)
        if kind == 'cell':
            n = 2
            for i in range(n):
                x = u-w/2+w*(i+1)/(n+1)
                f.rect(self.iron, x-.014, v, x+.014, v+h['h']-h['rise']*.3, -.09, IRON_LT)
            f.rect(self.iron, u-w/2, v+.52*h['h'], u+w/2, v+.52*h['h']+.035, -.10, IRON_LT)
        else:
            e, d = .065, -dep+.05                      # painted sash proud of the pane
            f.rect(self.stone, u-.035, v, u+.035, v+h['h']-.02, d, FRAME)
            for y in (v+(spring-v)*.34, v+(spring-v)*.68, spring-e):
                f.rect(self.stone, u-w/2, y, u+w/2, y+e, d+.004, FRAME)

    def door(self, f, h):
        """Panelled iron leaves with strap rails and a wicket pull."""
        u, w, v, d = h['u'], h['w'], h['v'], -h['dep']
        spring = v+h['h']-h['rise']
        f.rect(self.iron, u-.015, v, u+.015, spring, d+.03, '#111315')
        for s in (-1, 1):
            c = u+s*w/4
            for y0, y1 in ((.12, .44), (.52, .94)):
                f.box(self.iron, c-w*.17, c+w*.17, v+(spring-v)*y0, v+(spring-v)*y1, d, d+.035, '#4a5152')
            f.box(self.iron, u+s*.10-.02, u+s*.10+.02, v+1., v+1.3, d+.035, d+.09, '#8a8878')
        f.rect(self.iron, u-w/2, spring-.03, u+w/2, spring+.05, d+.045, IRON_LT)
        f.box(self.stone, u-w/2-.15, u+w/2+.15, v-.16, v, d, .16, STONE)

    @staticmethod
    def hole(u, w, v, h, rise=.14, n=2, dep=.24, kind='cell', ring=.22, **kw):
        return dict(u=u, w=w, v=v, h=h, rise=rise, n=n, dep=dep, kind=kind, ring=ring, **kw)

    # ------------------------------------------------------------ roofs and trim
    def gutter(self, f, half, v, d, drops=(), foot=0., back=0.):
        """Half-round read as three planes, and square downpipes with an offset under the eaves."""
        a = [(d, v-.02), (d+.03, v-.13), (d+.12, v-.13), (d+.15, v)]
        for (d0, y0), (d1, y1) in zip(a, a[1:]):
            self.iron.poly([f(-half, y0, d0), f(half, y0, d0), f(half, y1, d1), f(-half, y1, d1)], IRON_LT)
        for u in drops:
            e = back+.12
            self.iron.poly([f(u-.05, v-.55, e), f(u+.05, v-.55, e), f(u+.05, v-.12, d+.12), f(u-.05, v-.12, d+.12)], IRON_LT)
            f.box(self.iron, u-.05, u+.05, foot, v-.55, back+.02, e, IRON_LT, 'flr')

    def gable(self, b, y, rise, eave, verge=(.45, .45), ridge=True):
        """Pitched roof along the block's length with thickness, soffits and verges."""
        hw, L, t = b.W/2, b.L/2, .13
        m = rise/hw
        x0, x1 = -L-verge[0], L+verge[1]
        lo = y-m*eave
        for s in (1, -1):
            e = s*(hw+eave)
            P = lambda x, yy, z: b.p(x, yy, z)
            o = 1 if s > 0 else -1
            q = [P(x0, lo+t, e), P(x1, lo+t, e), P(x1, y+rise+t, 0), P(x0, y+rise+t, 0)]
            self.slate.poly(q[::o], [ROOF_DK, ROOF_DK, ROOF, ROOF][::o])
            q = [P(x0, lo, e), P(x1, lo, e), P(x1, lo+t, e), P(x0, lo+t, e)]
            self.iron.poly(q[::o], '#3a3a38')
            zi = s*(hw-.02)
            q = [P(x0, y, zi), P(x1, y, zi), P(x1, lo, e), P(x0, lo, e)]
            self.stone.poly(q[::o], '#77716a')
            for x, k in ((x0, -1), (x1, 1)):
                q = [P(x, lo, e), P(x, y+rise, 0), P(x, y+rise+t, 0), P(x, lo+t, e)]
                self.iron.poly(q[::-1] if o*k > 0 else q, '#4a4843')
                # underside of the verge
                xi = x-k*(verge[0] if k < 0 else verge[1])
                if abs(xi-x) > .02:
                    q = [P(xi, lo, e), P(x, lo, e), P(x, y+rise, 0), P(xi, y+rise, 0)]
                    self.stone.poly(q[::-1] if o*k > 0 else q, '#77716a')
        if ridge:
            for s in (1, -1):
                q = [b.p(x0, y+rise+t-.02, s*.2), b.p(x1, y+rise+t-.02, s*.2), b.p(x1, y+rise+t+.13, 0), b.p(x0, y+rise+t+.13, 0)]
                self.slate.poly(q[::s], RIDGE)

    def hip(self, b, y, rise, eave, ridge, t=.16):
        """Hipped roof; ridge is the half length of the ridge along the longer axis of the block."""
        X, Z = b.L/2+eave, b.W/2+eave
        rx, rz = (ridge, 0.) if b.L > b.W else (0., ridge)
        c = [(-X, Z), (X, Z), (X, -Z), (-X, -Z)]
        r = [(-rx, rz), (rx, rz), (rx, -rz), (-rx, -rz)]
        for i in range(4):
            a, d = c[i], c[(i+1) % 4]
            a1, d1 = r[i], r[(i+1) % 4]
            pts = [b.p(a[0], y+t, a[1]), b.p(d[0], y+t, d[1]), b.p(d1[0], y+t+rise, d1[1])]
            cols = [ROOF_DK, ROOF_DK, ROOF]
            if math.dist(a1, d1) > .02:
                pts.append(b.p(a1[0], y+t+rise, a1[1]))
                cols.append(ROOF)
            self.slate.poly(pts, cols)
            self.iron.poly([b.p(a[0], y, a[1]), b.p(d[0], y, d[1]), b.p(d[0], y+t, d[1]), b.p(a[0], y+t, a[1])], '#3a3a38')
            # hip cap
            hx, hz = a[0]-a1[0], a[1]-a1[1]
            n = math.hypot(hx, hz)
            px, pz = -hz/n*.13, hx/n*.13
            for s in (1, -1):
                q = [b.p(a[0]+s*px, y+t+.0, a[1]+s*pz), b.p(a1[0]+s*px, y+t+rise, a1[1]+s*pz),
                     b.p(a1[0], y+t+rise+.12, a1[1]), b.p(a[0], y+t+.12, a[1])]
                self.slate.poly(q[::-s], RIDGE)
        self.stone.poly([b.p(x, y, z) for x, z in c][::-1], '#77716a')
        if ridge:
            for s in (1, -1):
                q = [(-rx, -rz), (rx, rz)]
                off = (0, s*.18) if rx else (s*.18, 0)
                p = [b.p(q[0][0]+off[0], y+t+rise-.03, q[0][1]+off[1]), b.p(q[1][0]+off[0], y+t+rise-.03, q[1][1]+off[1]),
                     b.p(q[1][0], y+t+rise+.13, q[1][1]), b.p(q[0][0], y+t+rise+.13, q[0][1])]
                self.slate.poly(p[::s if rx else -s], RIDGE)

    def triangle(self, f, half, y, rise, d=0.):
        self.brick.poly([f(-half, y, d), f(half, y, d), f(0, y+rise, d)], BRICK)

    def chimney(self, x, z, y0, y1, w=1.):
        b = Block(x, z, w, w)
        for f, _ in b.sides:
            f.rect(self.brick, -w/2, y0, w/2, y1, 0, DARK)
        b.band(self.brick, y1-.75, y1-.55, .07, DARK)
        b.band(self.stone, y1-.02, y1+.18, .13, STONE_DK, top=False)
        cap = Block(x, z, w+.26, w+.26)
        self.stone.poly([cap.p(-w/2-.13, y1+.18, w/2+.13), cap.p(w/2+.13, y1+.18, w/2+.13),
                         cap.p(w/2+.13, y1+.18, -w/2-.13), cap.p(-w/2-.13, y1+.18, -w/2-.13)], STONE_DK)
        pot = Block(x, z, w*.5, w*.5)
        for f, _ in pot.sides:
            f.rect(self.iron, -w*.25, y1+.18, w*.25, y1+.50, 0, '#17191a')
        self.iron.poly([pot.p(-w/4, y1+.5, w/4), pot.p(w/4, y1+.5, w/4), pot.p(w/4, y1+.5, -w/4), pot.p(-w/4, y1+.5, -w/4)], '#0c0d0e')

    def base(self, b, y, bottom, plinth, only='SENW'):
        """Coursed stone skirt down into the slope, then a dressed plinth with a weathered top."""
        for key, (f, w) in zip('SENW', b.sides):
            if key in only:
                f.rect(self.skirt, -w/2-.2, bottom, w/2+.2, y+.02, .2, (.92, .92, .92))
        b.band(self.stone, y, y+plinth, .20, STONE_DK, only=only, bottom=False, slope=.07)

    # ------------------------------------------------------------ cell blocks
    def cells(self, ends, W, y, bays, skirt, open_ends=(True, True), flag=False, chimneys=()):
        """One terrace of a two storey cell block between two ground points."""
        (x0, z0), (x1, z1) = ends
        L = math.hypot(x1-x0, z1-z0)
        b = Block((x0+x1)/2, (z0+z1)/2, L, W, math.atan2(z1-z0, x1-x0))
        only = 'SN'+('W' if open_ends[0] else '')+('E' if open_ends[1] else '')
        w0, w1 = y+.55, y+8.30
        rise = 3.05
        self.base(b, y, y-skirt, .55, only)
        step = L/bays
        for k, (f, _) in enumerate((b.sides[0], b.sides[2])):
            holes = []
            for i in range(bays):
                u = -L/2+(i+.5)*step
                holes += [self.hole(u, 1.02, y+2.15, 1.20, lit=(i*2+k) % 5 == 1),
                          self.hole(u, 1.02, y+5.70, 1.20, lit=(i*3+k) % 7 == 2)]
            self.wall(f, L/2, w0, w1, holes)
            posts = [-L/2+.30]+[-L/2+i*step for i in range(3, bays-1, 3)]+[L/2-.30]
            for u in posts:                            # buttress strips with a sloped head
                f.box(self.brick, u-.28, u+.28, w0, w1-.62, 0, .17, DARK, 'flr')
                self.brick.poly([f(u-.28, w1-.62, .17), f(u+.28, w1-.62, .17), f(u+.28, w1-.44, 0), f(u-.28, w1-.44, 0)], DARK)
            self.gutter(f, L/2+(.3 if L > 30 else 0), w1-.33, .56, [posts[0]+.42]+([posts[-1]-.42] if L > 25 else []), y+.5)
        b.band(self.brick, y+4.62, y+4.76, .055, DARK, only=only)
        b.band(self.brick, w1-.30, w1-.16, .06, DARK, only=only, top=False)
        b.band(self.brick, w1-.16, w1, .12, DARK, only=only, top=False)
        for k, f in enumerate((b.Wt, b.E)):
            if open_ends[k]:
                holes = [self.hole(0, 1.75, y+.60, 2.75, .30, 4, .34, 'door')]
                if not (flag and k == 1):
                    holes += [self.hole(0, 1.75, y+5.20, 2.05, .30, 3, .28, 'sash', lit=True)]
                    holes += [self.hole(s*W*.30, 1.02, v, 1.20) for s in (-1, 1) for v in (y+2.15, y+5.70)]
                else:
                    holes += [self.hole(s*W*.30, 1.02, y+2.15, 1.20) for s in (-1, 1)]
                self.wall(f, W/2, w0, w1, holes)
                for u in (-W/2+.28, W/2-.28):
                    f.box(self.brick, u-.28, u+.28, w0, w1-.62, 0, .17, DARK, 'flr')
            else:
                f.rect(self.brick, -W/2, w0, W/2, w1, 0, BRICK)
            self.triangle(f, W/2, w1, rise)
            if open_ends[k]:                            # louvred vent in the gable
                f.box(self.stone, -.52, .52, w1+.55, w1+1.65, 0, .07, STONE, 'ftlr')
                for i in range(4):
                    v = w1+.68+i*.22
                    self.iron.poly([f(-.40, v, .13), f(.40, v, .13), f(.40, v+.18, .075), f(-.40, v+.18, .075)], IRON_LT)
            if flag and k == 1:
                self.taegukgi(f, 0, y+6.12, .14, 3.9)
        self.gable(b, w1, rise, .50, [.45 if o else .06 for o in open_ends], ridge=False)
        # Ridge monitor that lights the corridor: brick curb, glazing between posts, own roof.
        m = Block(b.cx, b.cz, L-3.4, 2.1, math.atan2(z1-z0, x1-x0))
        y0, y1, y2 = w1+2.45, w1+2.78, w1+3.42
        for f, w in m.sides:
            f.rect(self.brick, -w/2, y0, w/2, y1, 0, DARK)
            f.rect(self.glow, -w/2, y1, w/2, y2, -.05, LIT)
            f.box(self.stone, -w/2, w/2, y1-.05, y1+.04, -.05, .05, STONE_DK, 'ft')
            n = max(2, round(w/1.9))
            for i in range(n+1):
                u = -w/2+.05+i*(w-.1)/n
                f.rect(self.stone, u-.05, y1, u+.05, y2, 0, FRAME)
            if w > 3:
                f.rect(self.stone, -w/2, y1+.30, w/2, y1+.345, -.02, FRAME)
        self.gable(m, y2, .72, .34, (.30, .30))
        for f in (m.E, m.Wt):
            self.triangle(f, 1.05, y2, .72)
        n = max(1, round(L/13))
        for i in range(n):                              # turbine-free sheet ventilators on the ridge
            lx = (i+.5)*(L-3.4)/n-(L-3.4)/2
            v = Block(*m.at(lx, 0), .5, .5, math.atan2(z1-z0, x1-x0))
            for f, w in v.sides:
                f.rect(self.iron, -.25, y2+.55, .25, y2+1.20, 0, IRON_LT)
                self.iron.poly([f(-.42, y2+1.16, .17), f(.42, y2+1.16, .17), f(0, y2+1.42, -.25)], IRON)
                self.iron.poly([f(.42, y2+1.16, .17), f(-.42, y2+1.16, .17), f(-.25, y2+1.16, 0), f(.25, y2+1.16, 0)], IRON)
        for lx in chimneys:
            x, z = b.at(lx, 3.2)
            self.chimney(x, z, w1+.8, w1+3.5, .72)

    def taegukgi(self, f, u, v, d, w):
        """The national flag, laid out by its legal construction (3:2, disc half the height)."""
        s = w/72
        f.box(self.stone, u-w/2, u+w/2, v-w/3, v+w/3, d-.04, d, '#e4e1d8', 'ftblr')
        def pts(p, ang, dd):
            c, k = math.cos(ang), math.sin(ang)
            return [f(u+(a*c-b*k)*s, v+(a*k+b*c)*s, d+dd) for a, b in p]
        lean = math.radians(56.31)
        half = [(12*math.cos(t), 12*math.sin(t)) for t in np.linspace(math.pi/2, 3*math.pi/2, 13)]
        half += [(6*math.cos(t), -6+6*math.sin(t)) for t in np.linspace(-math.pi/2, math.pi/2, 8)[1:]]
        half += [(6*math.cos(t), 6+6*math.sin(t)) for t in np.linspace(-math.pi/2, -3*math.pi/2, 8)[1:-1]]
        tri = tessellate_polygon([[Vector((a, b, 0)) for a, b in half]])
        def ccw(t):
            (ax, ay), (bx, by), (cx, cy) = (half[i] for i in t)
            return t if (bx-ax)*(cy-ay)-(by-ay)*(cx-ax) > 0 else t[::-1]
        tri = [ccw(t) for t in tri]
        self.stone.poly(pts(half, lean, .012), '#2b4a86', order=tri)
        self.stone.poly(pts([(-a, -b) for a, b in half], lean, .012), '#b23a3c', order=tri)
        for ang, up, down in ((lean, '111', '000'), (-lean, '010', '101')):
            for side, code in ((1, up), (-1, down)):
                for i, solid in enumerate(code):
                    b0 = side*(20+3*i)
                    for a0, a1 in (((-6, 6),) if solid == '1' else ((-6, -.5), (.5, 6))):
                        self.stone.poly(pts([(a0, b0-1), (a1, b0-1), (a1, b0+1), (a0, b0+1)], ang, .012), '#26262a')

    # ------------------------------------------------------------ exhibition hall
    def hall(self):
        b = Block(21.2, 23., 18., 30.)
        y, w0, w1 = .40, 1.55, 9.85
        self.base(b, y, -4.65, 1.15)
        W = lambda u, v, h=2.35, **k: self.hole(u, 1.22, v, h, .20, 3, .26, 'sash', ring=.26, lit=True, **k)
        front = [s*(6.1+i*3.1) for i in range(3) for s in (-1, 1)]
        self.wall(b.E, 15, w0, w1, [W(u, v) for u in front for v in (2.35, 6.35)], WARM)
        self.wall(b.Wt, 15, w0, w1, [W(-9.2+i*3.7, v) for i in range(7) for v in (2.35, 6.35)], WARM)
        for f in (b.S, b.N):
            self.wall(f, 9, w0, w1, [W(-6.3+i*4.2, v) for i in range(4) for v in (2.35, 6.35)], WARM)
        for f, us in ((b.E, front), (b.S, [-6.3, -2.1, 2.1, 6.3]), (b.Wt, [-9.2+i*3.7 for i in range(7)])):
            for u in us:                                 # basement lights behind iron grilles
                f.box(self.stone, u-.55, u+.55, .62, 1.24, .20, .25, STONE, 'ftlr')
                f.rect(self.iron, u-.45, .70, u+.45, 1.16, .255, '#14181b')
                for i in range(4):
                    f.rect(self.iron, u-.30+i*.2-.012, .70, u-.30+i*.2+.012, 1.16, .27, IRON_LT)
        b.band(self.stone, 5.30, 5.56, .10, STONE_LT, slope=.05)
        b.band(self.brick, 9.02, 9.16, .05, DARK)
        for f, w in b.sides[:2]:                         # brick dentils under the cornice
            n = int(w/.80)
            for i in range(n):
                u = -w/2+.31+i*(w-.62)/(n-1)
                if not (f is b.E and abs(u) < 4.3):
                    f.box(self.brick, u-.12, u+.12, 9.36, 9.56, 0, .13, DARK, 'flr')
        b.band(self.stone, 9.56, 9.85, .26, STONE_LT, top=False)
        for f, w in b.sides:                             # quoins, long and short in turn
            for s in (-1, 1):
                for i in range(9):
                    v = 1.62+i*.85
                    if 5.2 < v+.4 < 5.7:
                        continue
                    ln = .78 if (i+(f in (b.E, b.Wt))) % 2 else .46
                    u0, u1 = sorted((s*(w/2+.035), s*(w/2-ln)))
                    f.box(self.stone, u0, u1, v, v+.42, 0, .035, STONE, 'f'+('r' if s < 0 else 'l'))
        self.hip(b, w1, 4.25, .75, 8.2)
        for f, w in b.sides:
            self.gutter(f, w/2+.72, w1+.12, .75, () if f is b.E else (-w/2+1.0, w/2-1.0), y+.3)
        self.gutter(b.E, 0, w1, .75, (-13.9, 13.9), y+.3)
        for z in (15.0, 31.0):                           # roof dormers with louvres
            d = Block(26.6, z, 2.8, 1.9)
            for f in (d.S, d.N):
                f.rect(self.brick, -1.4, 10.2, 1.4, 12.25, 0, DARK)
            self.wall(d.E, .95, 10.2, 12.25, [self.hole(0, .95, 11.0, 1.0, .12, 3, .10, 'sash', ring=.14, lit=True)], WARM)
            self.triangle(d.E, .95, 12.25, .62)
            r = Block(25.8, z, 4.4, 1.9)
            self.gable(r, 12.25, .62, .28, (0, .28))
        for z in (12.8, 33.2):
            self.chimney(17.6, z, 11.5, 15.3, 1.15)

        # Entrance bay: open arched porch, three lights above, and the tall front gable.
        x0, x1, hw = 30.2, 32.5, 4.3
        p = Block((x0+x1)/2, 23., x1-x0, hw*2)
        self.base(p, y, -4.65, 1.15, 'SN')
        for s in (-1, 1):
            u0, u1 = sorted((s*1.7, s*(hw+.2)))
            p.E.box(self.stone, u0, u1, y, w0, 0, .20, STONE_DK)
            p.E.rect(self.skirt, u0, -4.65, u1, y+.02, .20)
        p.E.rect(self.skirt, -1.7, -4.65, 1.7, y+.02, .20)
        arch = self.hole(0, 3.0, 1.55, 3.45, 1.5, 8, .55, 'open', ring=.0001)
        trio = [self.hole(s*1.75, 1.12, 6.35, 2.35, .30, 4, .26, 'sash', ring=.26, lit=True) for s in (-1, 0, 1)]
        # Two storeys built as two sheets, because the arch spans more than one column.
        self.wall(p.E, hw, w0, 5.43, [arch], WARM)
        self.wall(p.E, hw, 5.43, w1, trio, WARM)
        for f in (p.S, p.N):
            self.wall(f, (x1-x0)/2, w0, w1, [self.hole(0, 1.0, v, 2.35, .20, 3, .26, 'sash', ring=.24, lit=True) for v in (2.35, 6.35)], WARM)
        ins = self.arc(0, 3.0, 5.0, 1.5, 8)              # stone archivolt with a keystone
        r = 1.5
        out = [(a+(a/r)*.34, b+((b-(5.0-r))/r)*.34) for a, b in ins]
        for i in range(8):
            q = [ins[i], out[i], out[i+1], ins[i+1]]
            self.stone.poly([p.E(a, b2, .08) for a, b2 in q], STONE_LT if i % 2 else STONE)
            self.stone.poly([p.E(*out[i], .08), p.E(*out[i], 0), p.E(*out[i+1], 0), p.E(*out[i+1], .08)], STONE)
            self.stone.poly([p.E(*ins[i], 0), p.E(*ins[i], .08), p.E(*ins[i+1], .08), p.E(*ins[i+1], 0)], STONE)
        p.E.box(self.stone, -.2, .2, 4.92, 5.42, .08, .16, STONE_LT, 'ftblr')
        for s in (-1, 1):
            p.E.box(self.stone, s*1.68-.19, s*1.68+.19, 1.55, 3.40, 0, .08, STONE, 'ftlr')
            p.E.box(self.stone, s*1.68-.25, s*1.68+.25, 3.32, 3.50, 0, .13, STONE_LT, 'ftblr')
        # Porch interior: floor, side walls, ceiling, back wall and the inner doors.
        E, k = p.E, -2.24
        E.rect(self.brick, -2.9, w0, 2.9, 5.2, k, DARK)
        for s in (-1, 1):
            q = [E(s*2.9, w0, k), E(s*2.9, w0, -.55), E(s*2.9, 5.2, -.55), E(s*2.9, 5.2, k)]
            self.brick.poly(q[::-1] if s > 0 else q, DARK)
            u0, u1 = sorted((s*1.5, s*2.9))
            q = [E(u0, w0, -.55), E(u1, w0, -.55), E(u1, 5.2, -.55), E(u0, 5.2, -.55)]
            self.brick.poly(q[::-1], DARK)
        self.brick.poly([E(a, b2, -.55) for a, b2 in ins]+[E(-1.5, 5.2, -.55), E(1.5, 5.2, -.55)], DARK,
                        order=[(i, i+1, 10) if i < 4 else (i, i+1, 9) for i in range(8)]+[(4, 9, 10)])
        self.stone.poly([E(-2.9, w0, 0), E(2.9, w0, 0), E(2.9, w0, k), E(-2.9, w0, k)], STONE)
        self.stone.poly([E(-2.9, 5.2, k), E(2.9, 5.2, k), E(2.9, 5.2, -.55), E(-2.9, 5.2, -.55)], '#a8a294')
        E.box(self.stone, -1.45, 1.45, w0, 4.75, k, k+.10, FRAME, 'ftlr')
        E.rect(self.glow, -1.27, w0+.75, 1.27, 4.57, k+.105, LIT)
        for s in (-1, 1):
            E.box(self.iron, s*.64-.60, s*.64+.60, w0+.02, w0+.80, k+.10, k+.14, '#4b3a2c')
            E.box(self.stone, s*.64-.62, s*.64-.54, w0+.8, 3.95, k+.10, k+.15, FRAME, 'flr')
            E.box(self.stone, s*.64+.54, s*.64+.62, w0+.8, 3.95, k+.10, k+.15, FRAME, 'flr')
            E.box(self.iron, s*.10-.02, s*.10+.02, w0+.75, w0+1.45, k+.15, k+.21, '#9a907a')
        E.box(self.stone, -1.45, 1.45, 3.90, 4.02, k+.10, k+.16, FRAME, 'ftb')
        E.box(self.stone, -.04, .04, 4.02, 4.6, k+.10, k+.15, FRAME, 'flr')
        lamp = Block(31.3, 23., .34, .34)
        for f, _ in lamp.sides:
            f.rect(self.glow, -.17, 4.55, .17, 4.92, 0, LAMP)
        self.glow.poly([lamp.p(-.17, 4.55, -.17), lamp.p(.17, 4.55, -.17), lamp.p(.17, 4.55, .17), lamp.p(-.17, 4.55, .17)], LAMP)
        E.box(self.iron, -.21, .21, 4.92, 5.2, -1.41, -.99, IRON, 'fblrk')
        # Six risers down to the forecourt, cheek walls either side.
        for i in range(6):
            top = w0-i*.178
            E.box(self.stone, -1.9, 1.9, .30, top, i*.28-.05, .22+(i)*.28, STONE_LT if i % 2 else STONE, 'ft')
        for s in (-1, 1):
            u0, u1 = sorted((s*1.9, s*2.35))
            E.box(self.stone, u0, u1, .25, 1.75, .2, .75, STONE, 'ftlr')
            E.box(self.stone, u0, u1, .25, 1.10, .75, 1.75, STONE, 'ftlr')
            E.box(self.stone, u0-.05, u1+.05, 1.75, 1.87, .15, .80, STONE_LT, 'ftblr')
            E.box(self.stone, u0-.05, u1+.05, 1.10, 1.22, .75, 1.80, STONE_LT, 'ftblr')
        p.band(self.stone, 5.43, 5.66, .10, STONE_LT, 'SEN', slope=.05)
        for u in (-hw+.32, hw-.32):                      # giant brick pilasters with stone caps
            E.box(self.brick, u-.32, u+.32, w0, 5.43, 0, .10, DARK, 'flr')
            E.box(self.brick, u-.32, u+.32, 5.66, 9.2, 0, .10, DARK, 'flr')
            E.box(self.stone, u-.38, u+.38, 9.2, 9.5, 0, .17, STONE_LT, 'ftblr')
        p.band(self.stone, 9.62, 9.88, .22, STONE_LT, 'SEN', slope=.06)
        r = Block(26.9, 23., 11.2, hw*2)
        rise = 3.75
        self.triangle(E, hw, w1, rise)
        self.gable(r, w1, rise, .45, (0, .55))
        for s in (-1, 1):                                # stone raking course below the verge
            q = [(s*hw, w1-.02), (0, w1+rise-.02), (0, w1+rise-.42), (s*(hw-.46), w1-.02)]
            self.stone.poly([E(a, c, .06) for a, c in q][::s], STONE)
        for i in range(12):                              # round louvred light in the gable
            a, c = i*math.tau/12, (i+1)*math.tau/12
            q = lambda ang, rad, d: E(math.cos(ang)*rad, 11.35+math.sin(ang)*rad, d)
            self.stone.poly([q(a, .55, .07), q(a, .78, .07), q(c, .78, .07), q(c, .55, .07)], STONE_LT)
            self.stone.poly([q(a, .78, .07), q(a, .78, 0), q(c, .78, 0), q(c, .78, .07)], STONE)
        self.iron.poly([E(math.cos(i*math.tau/12)*.56, 11.35+math.sin(i*math.tau/12)*.56, .055) for i in range(12)], PANE)
        for i in range(5):
            v = 10.99+i*.18
            h = math.sqrt(.55**2-(v-11.35)**2)
            E.rect(self.iron, -h, v-.035, h, v+.035, .064, IRON_LT)

        # Low corridor to the central hall.
        c = Block(8.0, 8.5, 9.0, 4.8)
        self.base(c, .30, -4.4, .5, 'SN')
        for f in (c.S, c.N):
            self.wall(f, 4.5, .80, 5.2, [self.hole(-2.4+i*2.4, 1.1, 2.0, 1.75, .16, 3, .22, 'sash', lit=i != 1) for i in range(3)])
            self.gutter(f, 4.4, 4.95, .42)
        c.band(self.brick, 4.92, 5.20, .09, DARK, 'SN', top=False)
        self.gable(c, 5.2, 1.7, .38, (0, 0))

    # ------------------------------------------------------------ central guard hall
    def guard(self):
        b = Block(-3.4, -2.1, 15., 25.4)
        y, w0, w1 = .55, 1.40, 9.55
        self.base(b, y, -4.5, .85)
        lo, hi = 2.55, 6.35
        W = lambda u, v, **k: self.hole(u, 1.15, v, 2.05, .19, 3, .26, 'sash', ring=.24, lit=True, **k)
        us = [-4.4, -1.1, 2.2, 5.5, 8.8]
        self.wall(b.E, 12.7, w0, w1, [W(u, v) for u in us for v in (lo, hi)])
        self.wall(b.Wt, 12.7, w0, w1, [W(-u, v) for u in (8.8, 5.5, 2.2, -1.1, -4.4, -7.7, -11.) for v in (lo, hi)])
        door = self.hole(0, 1.9, 1.45, 3.0, .40, 6, .40, 'door', ring=.26)
        self.wall(b.S, 7.5, w0, w1, [W(s*4.6, v) for s in (-1, 1) for v in (lo, hi)]+[door, self.hole(0, 1.9, hi, 2.05, .3, 6, .26, 'sash', ring=.24, lit=True)])
        b.N.rect(self.brick, -7.5, w0, 7.5, w1, 0, BRICK)
        for i in range(3):
            b.S.box(self.stone, -1.5, 1.5, .1, 1.40-i*.30, .16+i*.32-.02, .5+i*.32, STONE)
        b.band(self.stone, 5.45, 5.66, .08, STONE, slope=.04)
        b.band(self.brick, 9.02, 9.20, .07, DARK, top=False)
        b.band(self.brick, 9.20, 9.38, .14, DARK, top=False)
        b.band(self.stone, 9.38, 9.55, .22, STONE, top=False)
        for f, w, posts in ((b.E, 25.4, (-12.35, -6.1, .55, 7.15, 12.35)), (b.Wt, 25.4, (-12.35, 12.35)), (b.S, 15, (-7.15, 7.15))):
            for u in posts:
                f.box(self.brick, u-.33, u+.33, w0, 5.45, 0, .15, DARK, 'flr')
                f.box(self.brick, u-.33, u+.33, 5.66, 9.02, 0, .15, DARK, 'flrt')
        self.hip(b, w1, 3.85, .70, 7.2)
        self.gutter(b.E, 13.4, w1+.12, .70, (-11.7, 11.7), y+.3)
        self.gutter(b.S, 8.2, w1+.12, .70)
        self.gutter(b.Wt, 13.4, w1+.12, .70, (-11.7, 11.7), y+.3)
        # Watch lantern over the crossing of the three corridors.
        c = Block(-3.4, -6.1, 5.4, 5.4)
        y0, y1, y2 = 11.0, 13.05, 14.25
        for f, w in c.sides:
            f.rect(self.brick, -2.7, y0, 2.7, y1, 0, DARK)
            f.rect(self.glow, -2.7, y1, 2.7, y2, -.06, LIT)
            for i in range(7):
                u = -2.62+i*5.24/6
                f.box(self.stone, u-.08, u+.08, y1, y2, -.06, .02, FRAME, 'flr')
            f.rect(self.stone, -2.7, y1+.66, 2.7, y1+.73, -.03, FRAME)
        c.band(self.stone, y1-.12, y1+.03, .10, STONE)
        c.band(self.stone, y2, y2+.16, .10, FRAME, top=False)
        self.hip(c, y2+.14, 1.65, .55, 0)
        self.chimney(-8.0, -11.2, 10.4, 14.0, .95)
        self.chimney(1.2, 4.6, 10.4, 14.0, .95)

    # ------------------------------------------------------------ perimeter
    def rampart(self, line, h=4.5, w=.62, step=9., piers=True, ends=(1, 1)):
        """Brick wall on the slope: stone foot, piers on both faces, sheet of coping. Returns its boxes."""
        pts = []
        for (ax, az), (bx, bz) in zip(line, line[1:]):
            n = max(1, round(math.hypot(bx-ax, bz-az)/step))
            pts += [(ax+(bx-ax)*k/n, az+(bz-az)*k/n) for k in range(n)]
        pts.append(line[-1])
        g = self.ground(pts)
        for i, ((ax, az), (bx, bz)) in enumerate(zip(pts, pts[1:])):
            L = math.hypot(bx-ax, bz-az)
            b = Block((ax+bx)/2, (az+bz)/2, L, w, math.atan2(bz-az, bx-ax))
            t = [.84, .94, .89, 1.][(i*7+3) % 4]
            for f, y0, y1 in ((b.S, g[i], g[i+1]), (b.N, g[i+1], g[i])):
                self.skirt.poly([f(-L/2, y0-1.5, .1), f(L/2, y1-1.5, .1), f(L/2, y1+.5, .1), f(-L/2, y0+.5, .1)], (.80, .72, .68))
                self.brick.poly([f(-L/2, y0+.5), f(L/2, y1+.5), f(L/2, y1+h), f(-L/2, y0+h)],
                                [(t*.80,)*3, (t*.80,)*3, (t,)*3, (t,)*3])
                self.stone.poly([f(-L/2, y0+h, .14), f(L/2, y1+h, .14), f(L/2, y1+h+.28, -w/2), f(-L/2, y0+h+.28, -w/2)], '#6d6a66')
                if piers:
                    f.box(self.brick, -L/2-.28, -L/2+.28, y0-.6, y0+h-.7, 0, .3, DARK, 'ftlr')
            for f, y, e in ((b.Wt, g[i], i == 0 and ends[0]), (b.E, g[i+1], i == len(pts)-2 and ends[1])):
                if e:
                    f.rect(self.brick, -w/2, y-1.5, w/2, y+h+.1, .02, DARK)
            c = [b.at(lx, lz) for lx, lz in ((-L/2, w/2), (L/2, w/2), (L/2, -w/2), (-L/2, -w/2))]
            self.boxes.append((c, max(g[i], g[i+1])+h))

    def ground(self, pts):
        """Height of the game's ground above the landmark's pivot, at points of the model."""
        x, z = self.pivot
        q = [[x+u*COS+v*SIN, z-u*SIN+v*COS] for u, v in pts]+[[x, z]]
        r = json.loads(subprocess.run(['node', 'scripts/palaces/sample-dem.mjs'], input=json.dumps(q),
                                      text=True, capture_output=True, check=True).stdout)
        return [a-self.dem for a in r[:-1]]

    def yard(self, outline):
        """Bare earth inside the walls (a convex outline): the ground's own 10 m triangles, a hand above them, cut to the outline."""
        x, z = self.pivot
        W = [(x+u*COS+v*SIN, z-u*SIN+v*COS) for u, v in outline]
        back = lambda p: ((p[0]-x)*COS-(p[1]-z)*SIN, (p[0]-x)*SIN+(p[1]-z)*COS)
        area = sum(a[0]*b[1]-b[0]*a[1] for a, b in zip(W, W[1:]+W[:1]))
        if area < 0:
            W.reverse()
        cells = []
        lo = [math.floor(min(p[k] for p in W)/10) for k in (0, 1)]
        hi = [math.ceil(max(p[k] for p in W)/10) for k in (0, 1)]
        for i in range(lo[0], hi[0]):
            for j in range(lo[1], hi[1]):
                a, b, c, d = [(10*(i+p), 10*(j+q)) for p, q in ((0, 0), (1, 0), (0, 1), (1, 1))]
                for tri in ([a, b, c], [b, d, c]):
                    for (px, pz), (qx, qz) in zip(W, W[1:]+W[:1]):
                        side = [(qx-px)*(v[1]-pz)-(qz-pz)*(v[0]-px) for v in tri]
                        out = []
                        for k, v in enumerate(tri):
                            m, s0, s1 = tri[k-1], side[k-1], side[k]
                            if (s0 >= 0) != (s1 >= 0):
                                t = s0/(s0-s1)
                                out.append((m[0]+(v[0]-m[0])*t, m[1]+(v[1]-m[1])*t))
                            if s1 >= 0:
                                out.append(v)
                        tri = out
                    if len(tri) > 2:
                        cells.append([back(v) for v in tri])
        g = iter(self.ground([p for c in cells for p in c]))
        for c in cells:
            q = [(u, next(g)+.12, v) for u, v in c]
            col = []
            for u, _, v in q:
                t = 1+.07*math.sin(u*.21+v*.13)+.05*math.sin(v*.37-u*.11)
                col.append((.33*t, .245*t, .155*t))
            k = len(self.stone.v)
            self.stone.poly(q[::-1], col[::-1])
            self.stone.soft.update({k+i: (round(a, 1), round(b, 1)) for i, (a, _, b) in enumerate(q[::-1])})

    def shed(self, cx, cz, L, W, eave, rise, bays, along=True, roof=ROOF):
        """A plain one or two storey brick building of the yard. Panes and sills are flat sheets."""
        b = Block(cx, cz, L, W, math.pi/2 if along else 0.)
        c = [b.at(x, z) for x, z in ((-L/2, W/2), (L/2, W/2), (L/2, -W/2), (-L/2, -W/2), (0, 0))]
        g = self.ground(c)
        y, w1 = max(g[4], sum(g)/5)+.15, 0
        w1 = y+eave
        self.boxes.append((c[:4], w1+rise*.6))
        for f, w in b.sides:
            f.rect(self.skirt, -w/2-.1, min(g)-1., w/2+.1, y+.45, .1, (.92, .92, .92))
            f.rect(self.brick, -w/2, y+.4, w/2, w1, 0, BRICK)
        rows = [1.5] if eave < 5.5 else [1.5, 4.5]
        for k, f in enumerate((b.S, b.N)):
            for i in range(bays):
                u = -L/2+(i+.5)*L/bays
                for v in rows:
                    lit = (i*2+k) % 4 == 1
                    f.rect(self.glow if lit else self.iron, u-.5, y+v, u+.5, y+v+1.35, .02, LIT if lit else PANE)
                    f.rect(self.stone, u-.62, y+v-.16, u+.62, y+v, .06, STONE_LT)
                    f.rect(self.stone, u-.035, y+v, u+.035, y+v+1.35, .04, FRAME)
                    f.rect(self.brick, u-.62, y+v+1.35, u+.62, y+v+1.6, .05, ARCH)
        for f in (b.E, b.Wt):
            f.rect(self.iron, -.8, y+.4, .8, y+2.7, .03, '#343a3c')
            f.rect(self.brick, -.98, y+2.7, .98, y+2.98, .05, ARCH)
            self.triangle(f, W/2, w1, rise)
        self.gable(b, w1, rise, .45, (.35, .35))

    def fan(self):
        """The exercise yard: low walls fan out from a watch stand so prisoners could not meet."""
        A, r0, r1, n, h = (-29.8, 58.8), 2.4, 21.2, 11, 2.7
        ang = [math.radians(117+i*114/(n-1)) for i in range(n)]
        at = lambda a, r: (A[0]+math.cos(a)*r, A[1]+math.sin(a)*r)
        for a in ang:
            self.rampart([at(a, r0), at(a, r1)], h, .34, 9.5, False)
        self.rampart([at(a, r1) for a in ang], h, .34, 99, False)
        g = self.ground([A])[0]
        b = Block(*A, 2.5, 2.5)
        for f, _ in b.sides:
            f.rect(self.skirt, -1.25, g-1, 1.25, g+.9, 0, (.9, .9, .9))
            for u in (-1.2, 1.12):
                f.rect(self.iron, u, g+.9, u+.08, g+1.9, 0, IRON_LT)
            f.rect(self.iron, -1.2, g+1.82, 1.2, g+1.9, 0, IRON_LT)
        self.stone.poly([b.p(x, g+.9, z) for x, z in ((-1.25, 1.25), (1.25, 1.25), (1.25, -1.25), (-1.25, -1.25))], STONE)
        self.boxes.append(([b.at(*q) for q in ((-1.25, 1.25), (1.25, 1.25), (1.25, -1.25), (-1.25, -1.25))], g+.9))

    def moved(self, dx, dy, dz, draw):
        ms = (self.brick, self.stone, self.slate, self.iron, self.skirt, self.glow)
        at = [len(m.v) for m in ms]
        draw()
        for m, a in zip(ms, at):
            m.v[a:] = [(x+dx, y-dz, z+dy) for x, y, z in m.v[a:]]

    def grounds(self):
        """Everything of the yard that the aerial view shows."""
        self.yard([(55, -77.5), (55, 107), (3, 118), (-4, 118), (-50, 98), (-82, 79), (-82, -77.5)])
        self.rampart([(55, 17.8), (55, -77.5), (-82, -77.5), (-82, -55)])
        self.rampart([(-82, -22), (-82, 79)])
        self.rampart([(55, 38.4), (55, 106)])
        g = self.ground([(55, 23), (55, 36.3), (0, 117.2)])
        self.moved(20.4, g[0]-.35, 0, self.gate)
        self.rampart([(55, 28.2), (55, 34.4)], ends=(1, 0))
        self.tower(55, 36.3, g[1], 2.30, 7.25, 2.75, .72)
        self.tower(0, 117.2, g[2], 2.30, 7.25, 2.75, .72)
        for x, z, y in ((55, 36.3, g[1]), (0, 117.2, g[2])):
            self.boxes.append(([(x+a, z+b) for a, b in ((-2.3, 2.3), (2.3, 2.3), (2.3, -2.3), (-2.3, -2.3))], y+11))
        for z in (18.8, 27.2):
            self.boxes.append(([(55+a, z+b) for a, b in ((-1, 1), (1, 1), (1, -1), (-1, -1))], g[0]+6))
        self.fan()
        self.shed(16., 85.5, 54.7, 9.6, 4.6, 2.3, 12)
        self.shed(33.5, -31.4, 41., 7.8, 4.4, 2.0, 10)
        self.shed(-71.4, -38.8, 31., 10., 7.2, 2.8, 8)
        self.shed(17.6, -69.5, 10., 8., 4.2, 2.0, 3)
        self.shed(46., 57.5, 9., 8., 3.6, 1.8, 2)
        self.shed(-77., 9., 12., 6., 3.4, 1.9, 3)
        self.rampart([(-81.6, -2), (-71, -2), (-71, 7)], 4.6, .5, 12, False)
        self.rampart([(-71, 11), (-71, 21), (-81.6, 21)], 4.6, .5, 12, False)

    def gate(self):
        for gz, s in ((18.8, 1), (27.2, -1)):
            b = Block(34.6, gz, 1.55, 1.55)
            for f, _ in b.sides:
                f.rect(self.skirt, -.98, -4.5, .98, .42, .20)
                f.rect(self.brick, -.775, 1.1, .775, 5.55, 0, WARM)
                f.box(self.brick, -.45, .45, 1.65, 4.75, 0, .05, DARK, 'ftlr')
            b.band(self.stone, .40, 1.10, .20, STONE_DK, slope=.08, bottom=False)
            b.band(self.brick, 5.12, 5.28, .06, DARK)
            b.band(self.brick, 5.40, 5.55, .10, DARK, top=False)
            b.band(self.stone, 5.55, 5.80, .24, STONE_LT, top=False)
            c = Block(34.6, gz, 2.03, 2.03)
            for f, _ in c.sides:
                self.stone.poly([f(-1.015, 5.80, 0), f(1.015, 5.80, 0), f(.30, 6.14, -.715), f(-.30, 6.14, -.715)], STONE)
            q = Block(34.6, gz, .52, .52)               # lantern
            for f, _ in q.sides:
                f.rect(self.glow, -.26, 6.22, .26, 6.86, 0, LAMP)
                for u in (-.26, .22):
                    f.rect(self.iron, u, 6.14, u+.04, 6.9, .012, IRON)
                f.rect(self.iron, -.30, 6.10, .30, 6.22, .03, IRON)
                self.iron.poly([f(-.38, 6.86, .12), f(.38, 6.86, .12), f(0, 7.22, -.26)], IRON)
                self.iron.poly([f(.38, 6.86, .12), f(-.38, 6.86, .12), f(-.26, 6.86, 0), f(.26, 6.86, 0)], IRON)
            # Leaf folded back flat against the inner face of the wall.
            z = gz-s*2.65
            f = Block(33.86, z, .07, 3.1)
            for g in (f.Wt, f.E):
                g.rect(self.iron, -1.55, .62, 1.55, 1.75, 0, '#39424a')
                for v in (.62, 1.75, 3.35):
                    g.rect(self.iron, -1.55, v, 1.55, v+.09, .02, '#4a545c')
                for i in range(12):
                    u = -1.5+i*3.0/11
                    g.rect(self.iron, u-.018, 1.75, u+.018, 3.62, .004, '#39424a')
            for v in (1.1, 3.3):
                Face(34.6-.775, gz-s*.95, 0, 1).box(self.iron, -.18, .18, v, v+.10, -.1, .08, IRON)
        # Name plate on the pier to the left of the entrance.
        E = Block(34.6, 27.2, 1.55, 1.55).E
        E.box(self.stone, -.25, .25, 1.95, 4.55, .05, .10, '#d9d5ca', 'ftblr')
        self.letters(E, '서대문형무소역사관', 0, 4.36, .265, .235, .108)

    def letters(self, f, text, u, v, step, size, d):
        font = os.environ.get('PLATE_FONT', '/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc')
        if not os.path.exists(font):
            raise SystemExit('Set PLATE_FONT to a font with Hangul for the gate name plate.')
        fnt = bpy.data.fonts.load(font)
        for i, ch in enumerate(text):
            cu = bpy.data.curves.new('t', 'FONT')
            cu.body, cu.font, cu.size, cu.resolution_u = ch, fnt, 1, 1
            ob = bpy.data.objects.new('t', cu)
            bpy.context.collection.objects.link(ob)
            bpy.context.view_layer.update()
            me = ob.to_mesh()
            me.calc_loop_triangles()
            co = np.array([(p.co.x, p.co.y) for p in me.vertices])
            lo, hi = co.min(0), co.max(0)
            co = (co-(lo+hi)/2)*size/max(hi-lo)
            for t in me.loop_triangles:
                a, b, c = (co[k] for k in t.vertices)
                if (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]) < 0:
                    b, c = c, b
                self.iron.poly([f(u+q[0], v-i*step+q[1], d) for q in (a, b, c)], '#17181a')
            ob.to_mesh_clear()
            bpy.data.objects.remove(ob)

    def tower(self, x, z, y, R, shaft, room, gallery):
        """Octagonal brick lookout: battered stone foot, corbelled head, glazed watch room."""
        n, ap = 8, math.cos(math.pi/8)
        def faces(r):
            for i in range(n):
                a = i*math.tau/n
                yield i, Face(x+math.cos(a)*r*ap, z+math.sin(a)*r*ap, math.sin(a), -math.cos(a)), r*math.sin(math.pi/8)
        def ring(m, r0, v0, r1, v1, col):
            for i in range(n):
                a, b = (i-.5)*math.tau/n, (i+.5)*math.tau/n
                P = lambda t, r, v: (x+math.cos(t)*r, v, z+math.sin(t)*r)
                if r0 < .01 or r1 < .01:
                    pts = [P(b, r0, v0), P(a, r0, v0), (x, v1, z)] if r1 < .01 else [(x, v0, z), P(a, r1, v1), P(b, r1, v1)]
                else:
                    pts = [P(b, r0, v0), P(a, r0, v0), P(a, r1, v1), P(b, r1, v1)]
                m.poly(pts, col)
        ring(self.skirt, R+.42, -4.6, R+.32, y+.25, (.92, .92, .92))
        ring(self.stone, R+.32, y+.25, R+.12, y+1.15, STONE_DK)
        ring(self.stone, R+.12, y+1.15, R, y+1.22, STONE)
        top = y+shaft
        big = R > 2
        for i, f, h in faces(R):
            holes = []
            if big and i % 2 == 0:
                holes = [self.hole(0, .55, y+3.0, 1.1, .10, 3, .24), self.hole(0, .55, y+5.4, 1.1, .10, 3, .24)]
            if i == 4:
                holes = [self.hole(0, .95, y+1.24, 2.1, .16, 4, .22, 'door', ring=.2)]
            self.wall(f, h, y+1.2, top, holes, WARM)
        ring(self.brick, R, y+shaft*.60, R+.06, y+shaft*.60+.03, DARK)
        ring(self.brick, R+.06, y+shaft*.60+.03, R+.06, y+shaft*.60+.17, DARK)
        ring(self.brick, R+.06, y+shaft*.60+.17, R, y+shaft*.60+.2, DARK)
        r, v = R, top-.55
        for i in range(3):                              # three corbel courses
            ring(self.brick, r, v, r+.10, v, DARK)
            r += .10
            ring(self.brick, r, v, r, v+.185, DARK)
            v += .185
        G = R+gallery
        ring(self.stone, r, top, G, top+.06, STONE)
        ring(self.stone, G, top+.06, G, top+.24, STONE_LT)
        ring(self.stone, G, top+.24, 0, top+.241, STONE)
        fl, q = top+.24, R-(.30 if gallery > .5 else .05)
        if gallery > .5:                                # iron railing round the walk
            for i, f, h in faces(G-.10):
                for v0 in (fl+.12, fl+.55, fl+1.0):
                    f.box(self.iron, -h, h, v0, v0+.045, -.045, 0, IRON_LT, 'fk')
                for k in range(4):
                    u = -h+.02+k*2*h/4
                    f.box(self.iron, u-.018, u+.018, fl, fl+1.0, -.04, -.004, IRON_LT, 'fk')
        dado = fl+(.85 if big else .35)
        ring(self.brick, q, fl, q, dado, DARK)
        ring(self.stone, q+.07, dado-.06, q+.07, dado+.04, STONE)
        ring(self.stone, q+.07, dado+.04, q-.1, dado+.05, STONE)
        rt = fl+room
        ring(self.glow, q-.07, dado, q-.07, rt, LIT)
        for i, f, h in faces(q):
            f.box(self.stone, -h, -h+.10, dado+.03, rt, -.08, 0, FRAME, 'fr')
            f.box(self.stone, h-.10, h, dado+.03, rt, -.08, 0, FRAME, 'fl')
            f.rect(self.stone, -.03, dado, .03, rt, -.03, FRAME)
            f.rect(self.stone, -h, dado+(rt-dado)*.6, h, dado+(rt-dado)*.6+.05, -.025, FRAME)
            f.rect(self.stone, -h, rt-.14, h, rt, .005, FRAME)
        e = max(q+.62, G-.05) if big else q+.35
        ring(self.stone, q, rt-.001, e, rt, '#77716a')
        ring(self.iron, e, rt, e, rt+.15, '#3a3a38')
        rise = 1.75 if big else 1.15
        for i in range(n):
            a, b = (i-.5)*math.tau/n, (i+.5)*math.tau/n
            P = lambda t, rr, v: (x+math.cos(t)*rr, v, z+math.sin(t)*rr)
            self.slate.poly([P(b, e, rt+.15), P(a, e, rt+.15), (x, rt+.15+rise, z)], [ROOF_DK, ROOF_DK, ROOF])
            w = .05
            for s in (1, -1):
                g = [P(a+s*w, e, rt+.15), (x, rt+.17+rise, z), P(a, e+.01, rt+.25)]
                self.slate.poly(g[::s], RIDGE)
        ring(self.iron, .16, rt+rise+.05, .12, rt+rise+.42, IRON_LT)
        ring(self.iron, .12, rt+rise+.42, 0, rt+rise+(1.05 if big else .7), IRON_LT)

    # ------------------------------------------------------------ everything
    def site(self):
        self.hall()
        self.guard()
        # Block 10 on the long axis, 11 on the diagonal in three terraces, 12 in two; 9 stands alone.
        self.cells(((-3.9, -14.8), (-3.9, -65.5)), 10.8, .25, 13, 4.7, (False, True), chimneys=(-8, 14))
        c = math.sqrt(.5)
        P = lambda s: (-20.2-s*c, -26.5-s*c)
        for s0, s1, y, e, ch in ((-9.75, 9.3, 1.45, (True, False), (2,)), (9.3, 28.0, 3.85, (False, False), ()), (28.0, 47.1, 6.35, (False, True), (2,))):
            self.cells((P(s0), P(s1)), 10.6, y, 5, 5.2, e, chimneys=ch)
        self.cells(((-17.6, -7.6), (-36.4, -7.6)), 9.8, 1.80, 5, 4.8, (True, False))
        self.cells(((-36.4, -7.6), (-55.2, -7.6)), 9.8, 3.75, 5, 5.0, (False, True), chimneys=(3,))
        self.cells(((-56.8, 26.4), (-18.0, 26.4)), 9.5, 2.85, 10, 5.2, flag=True, chimneys=(-10, 8))

        self.grounds()
        # Forecourt between the exhibition hall and the gate.
        b = Block(32.5, 23., 4.6, 30.)
        for f, w in b.sides:
            f.rect(self.skirt, -w/2, -4.4, w/2, .38)
        self.skirt.poly([b.p(-2.3, .38, 15), b.p(2.3, .38, 15), b.p(2.3, .38, -15), b.p(-2.3, .38, -15)], (1., 1., 1.))
        b = Block(33.5, 23., 2.2, 6.6)
        for f, w in b.sides:
            f.rect(self.stone, -w/2, .38, w/2, .46, 0, STONE)
        for i in range(4):
            for k in range(2):
                a, d = -3.3+i*1.65, -1.1+k*1.1
                self.stone.poly([b.p(d, .46, a+1.65), b.p(d+1.1, .46, a+1.65), b.p(d+1.1, .46, a), b.p(d, .46, a)], (STONE, STONE_LT, '#b0aa9d')[(i*2+k) % 3])


def build(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = Site()
    s.site()
    with TemporaryDirectory() as tmp:
        total = sum(m.build(tmp) for m in (s.brick, s.stone, s.slate, s.iron, s.skirt, s.glow))
        print(f'seodaemun-prison: {total} triangles')
        if os.environ.get('COLL'):
            json.dump([{'pts': [[round(a, 2), round(b, 2)] for a, b in c], 'h': round(y, 2)} for c, y in s.boxes], open(os.environ['COLL'], 'w'))
        bpy.ops.export_scene.gltf(
            filepath=str(out), export_format='GLB', export_yup=True, export_apply=True, export_normals=True,
            export_materials='EXPORT', export_texcoords=True, export_tangents=False, export_image_format='JPEG',
            export_jpeg_quality=85, export_vertex_color='MATERIAL', export_animations=False,
            export_cameras=False, export_lights=False)


if __name__ == '__main__':
    export_hero(build, 'seodaemun-prison')
