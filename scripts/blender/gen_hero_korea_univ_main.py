"""Korea University Main Hall (고려대학교 본관), Historic Site 285, Seongbuk-gu, Seoul.

Usage from the repository root (needs bpy, numpy, Pillow):
  python scripts/blender/gen_hero_korea_univ_main.py                  build and compress the hero
  python scripts/blender/gen_hero_korea_univ_main.py -- /tmp/out.glb  raw file for inspection

Local frame, metres: +X along the front, +Y up, +Z out of the front door towards the
Central Plaza. The game turns the file by ry = 0.83752. The H plan follows the OpenStreetMap
footprint: a 47 m bar and two 12 x 21 m end wings.

Documented (Encyclopedia of Korean Culture E0003443, Seongbuk village archive story 485,
Korean Wikipedia articles on the hall and on the university buildings, KHS record 1331102850000):
  granite Gothic hall by Park Dong-jin, finished September 1934; symmetrical H plan;
  three storeys with a six storey tower in the middle; tower top crenellated like a castle,
  flat buttresses on its four corners; Tudor arch at the entrance; pointed arches at the top
  windows of the tower and at most second floor windows, flat heads elsewhere; vertical sliding
  sashes; gable roofs with triangular dormers, natural slate later replaced with copper sheet;
  tigers carved on the two stone piers of the front entrance, roses of Sharon at the rear one;
  coursed stone. The university clock tower is the West Hall (서관, 1968), so this tower has
  no clock.
Seen on satellite pictures (Esri World Imagery, by eye only): the roof of the bar runs through to coped
gables on both outer flanks and the end wings cross it at the same ridge height; three dormers on
each half of the front slope and none on the wings; pale grey roof sheet; plant on the flat green
tower roof; two paired windows on each tower storey; one wide window group in the wing gables; a
paved forecourt about 9 m wide in front of the door, planted beds on both sides of it, a pale kerb.
Estimates: every height, the number of window bays, the split of the sashes, rear dormers,
the porch width and its side arches (they fill the existing collider), steps, plants and lanterns. No photograph was sampled; both textures are painted here.

Five meshes and five materials. Two small painted textures are embedded: coursed granite
(256 px, one tile is 3.2 m) and one sash light (128 px, also the emissive map).
"""
import math
from pathlib import Path
import random
import sys
from tempfile import TemporaryDirectory

import bpy
import numpy as np
from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parent))
from hero_output import export_hero  # noqa: E402

DECK, SKIRT = .75, -3.80
EAVE, RISE = 14.70, 5.70
FRONT, REAR = 5.30, -6.90                  # bar walls
WING_X, WING_HW, WING_F, WING_R = 29.5, 6.0, 10.40, -10.50
TILE = 3.2
PLAIN = (.055, .945)                       # a flat pale texel of the granite tile

STONE, TRIM, PIER = 0xA3A099, 0xBCB8AF, 0x9A978F
BASE, SHADOW, TREAD = 0x8D8A82, 0x6E6B64, 0xACA99F
COPPER, COPPER_D, BRONZE, OAK = 0x787D7A, 0x4C5250, 0x3C3833, 0x54402F
GLASS, LAMP, HEDGE = 0xFFFFFF, 0xEFE5CB, 0x4D5C3D
SOIL, DECKING = 0x5E5D40, 0x47584B


def lin(code, gain=1.):
    out = []
    for s in (16, 8, 0):
        c = (code >> s & 255) / 255
        c = c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4
        out.append(min(1., c * gain))
    return (*out, 1.)


# Painted pictures ---------------------------------------------------------

def granite_tile():
    """Eight courses of pitch faced blocks, neutral so that vertex colours tint it."""
    n, rng = 256, np.random.default_rng(1934)
    img = np.full((n, n), .60, np.float32)
    grain = rng.random((n, n)).astype(np.float32)
    soft = np.asarray(Image.fromarray(rng.random((32, 32)).astype(np.float32)).resize((n, n), 3))
    h = n // 8
    for row in range(8):
        cuts, x = [], (row * 53) % 40
        start = x
        while x < start + n - 34:
            cuts.append(x)
            x += int(rng.integers(38, 74))
        cuts.append(start + n)
        for a, b in zip(cuts, cuts[1:]):
            tone = .84 + .12 * rng.random()
            if row == 0 and a == cuts[0]:
                tone = .95
            for x in range(a + 1, b - 1):
                xi = x % n
                for y in range(row * h + 1, row * h + h - 1):
                    v = tone + (soft[y, xi] - .5) * .12 + (grain[y, xi] - .5) * .07
                    if y == row * h + 1 or x == a + 1:
                        v += .06
                    if y >= row * h + h - 3 or x == b - 2:
                        v -= .10
                    img[y, xi] = v
    px, py = int(PLAIN[0] * n), int((1 - PLAIN[1]) * n)
    img[py - 1:py + 2, px - 1:px + 2] = .95
    rgb = np.stack([img * 1.0, img * .992, img * .972], -1)
    return Image.fromarray((np.clip(rgb, 0, 1) * 255).astype(np.uint8))


def sash_tile():
    """One light: two sliding sashes of 2 x 2 panes, dark glass by day."""
    w, h = 128, 256
    glass = np.zeros((h, w, 3), np.float32)
    y = np.linspace(0, 1, h)[:, None]
    for i, (top, low) in enumerate(((.36, .17), (.43, .22), (.49, .27))):
        glass[..., i] = top + (low - top) * y
    img = Image.fromarray((glass * 255).astype(np.uint8))
    d = ImageDraw.Draw(img)
    night = Image.new("L", (w, h), 235)
    e = ImageDraw.Draw(night)
    rng = random.Random(7)
    for i in range(2):                     # a slightly different tone in each pane
        for j in range(4):
            box = (i * 64, j * 64, i * 64 + 63, j * 64 + 63)
            k = rng.uniform(.86, 1.12)
            img.paste(img.crop(box).point(lambda v, k=k: int(v * k)), box[:2])
            e.rectangle(box, fill=int(205 + 45 * rng.random()))
    frame, bar, dark = (150, 146, 134), (138, 134, 123), (52, 56, 58)

    def rail(box, color):
        d.rectangle((box[0] - 1, box[1], box[2] + 1, box[3] + 3), fill=dark)
        d.rectangle(box, fill=color)
        e.rectangle((box[0] - 1, box[1], box[2] + 1, box[3] + 2), fill=12)
    rail((62, 0, 65, h), bar)
    for y0 in (62, 190):
        rail((0, y0, w, y0 + 3), bar)
    rail((0, 124, w, 133), frame)
    for box in ((0, 0, 9, h), (w - 10, 0, w, h), (0, 0, w, 9), (0, h - 14, w, h)):
        d.rectangle(box, fill=frame)
        e.rectangle(box, fill=12)
    return img.resize((128, 128), 1), night.resize((128, 128), 1).convert("RGB")


# Geometry -----------------------------------------------------------------

class Mesh:
    def __init__(self, name, rough, metal=0., picture=None, glow=None, strength=0., mask=None):
        self.name, self.rough, self.metal = name, rough, metal
        self.picture, self.glow, self.strength, self.mask = picture, glow, strength, mask
        self.v, self.f, self.c, self.uv = [], [], [], []

    def face(self, pts, n, color, gain=1., uv=PLAIN, gains=None):
        """Flat polygon, wound to face the hint n. uv: one plain texel, 'wall' or a list."""
        a = np.asarray(pts, float)
        m = np.zeros(3)
        for i in range(1, len(a) - 1):
            m += np.cross(a[i] - a[0], a[i + 1] - a[0])
        if np.linalg.norm(m) < 1e-6:
            return
        uvs = uv if isinstance(uv, list) else [uv] * len(a)
        if uv == "wall":
            if abs(m[1]) > 1.5 * max(abs(m[0]), abs(m[2])):
                uvs = [(p[0] / TILE, -p[2] / TILE) for p in a]
            elif abs(m[0]) > abs(m[2]):
                uvs = [(-p[2] / TILE, (p[1] - DECK) / TILE) for p in a]
            else:
                uvs = [(p[0] / TILE, (p[1] - DECK) / TILE) for p in a]
        g = gains or [gain] * len(a)
        order = range(len(a)) if np.dot(m, n) > 0 else range(len(a) - 1, -1, -1)
        base = len(self.v)
        for i in order:
            self.v.append((a[i][0], -a[i][2], a[i][1]))
            self.c.append(lin(color, g[i]))
            self.uv.append(uvs[i])
        self.f.append(tuple(range(base, base + len(a))))

    def box(self, x0, x1, y0, y1, z0, z1, color, gain=1., uv=PLAIN, skip=""):
        """Axis box; skip lists hidden sides: l r (x), d u (y), b f (z)."""
        for key, n, pts in (
                ("l", (-1, 0, 0), [(x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0)]),
                ("r", (1, 0, 0), [(x1, y0, z0), (x1, y0, z1), (x1, y1, z1), (x1, y1, z0)]),
                ("d", (0, -1, 0), [(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)]),
                ("u", (0, 1, 0), [(x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1)]),
                ("b", (0, 0, -1), [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0)]),
                ("f", (0, 0, 1), [(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)])):
            if key not in skip:
                self.face(pts, n, color, gain * (.8 if key == "d" else 1.), uv)

    def emit(self, tmp):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.v, [], self.f)
        mesh.update()
        col = mesh.color_attributes.new(name="Color", type="BYTE_COLOR", domain="POINT")
        for i, c in enumerate(self.c):
            col.data[i].color = c
        if self.picture:
            layer = mesh.uv_layers.new(name="UVMap")
            for i, loop in enumerate(mesh.loops):
                layer.data[i].uv = self.uv[loop.vertex_index]
        mat = bpy.data.materials.new(self.name)
        mat.use_nodes = True
        mat.use_backface_culling = True
        nt = mat.node_tree
        bsdf = nt.nodes["Principled BSDF"]
        bsdf.inputs["Roughness"].default_value = self.rough
        bsdf.inputs["Metallic"].default_value = self.metal
        vc = nt.nodes.new("ShaderNodeVertexColor")
        vc.layer_name = "Color"
        out = vc.outputs["Color"]

        def tex(picture, label):
            path = Path(tmp) / f"{label}.jpg"
            picture.save(path, quality=86)
            node = nt.nodes.new("ShaderNodeTexImage")
            node.image = bpy.data.images.load(str(path), check_existing=True)
            return node.outputs["Color"]
        if self.picture:
            mix = nt.nodes.new("ShaderNodeMix")
            mix.data_type, mix.blend_type = "RGBA", "MULTIPLY"
            mix.inputs[0].default_value = 1
            nt.links.new(tex(self.picture, "sash" if self.mask else "granite"), mix.inputs[6])
            nt.links.new(out, mix.inputs[7])
            out = mix.outputs[2]
        nt.links.new(out, bsdf.inputs["Base Color"])
        if self.glow:
            bsdf.inputs["Emission Color"].default_value = (*self.glow, 1)
            bsdf.inputs["Emission Strength"].default_value = self.strength
            if self.mask:
                # The colour of the light is painted into the map: one image, no factor needed.
                arr = np.asarray(self.mask, float) * np.array(self.glow) ** (1 / 2.2)
                nt.links.new(tex(Image.fromarray(arr.astype(np.uint8)), self.name + "_night"),
                             bsdf.inputs["Emission Color"])
        mesh.materials.append(mat)
        bpy.context.collection.objects.link(bpy.data.objects.new(self.name, mesh))
        return sum(len(f) - 2 for f in self.f)


POINTED = [(1, 0), (.879, .395), (.532, .742), (0, 1)]   # two centred arch
PLAINER = [(1, 0), (.72, .60), (0, 1)]                      # the same arch where nobody stands close
TUDOR = [(1, 0), (.95, .42), (.74, .70), (0, 1)]


class Side:
    """A vertical wall plane: u runs to the right when seen from outside, w points outwards."""

    def __init__(self, hall, origin, face):
        self.h, self.o = hall, origin
        self.n = {"f": (0, 0, 1), "b": (0, 0, -1), "r": (1, 0, 0), "l": (-1, 0, 0)}[face]
        self.a = {"f": (1, 0), "b": (-1, 0), "r": (0, -1), "l": (0, 1)}[face]

    def p(self, u, y, w=0.):
        return (self.o[0] + self.a[0] * u + self.n[0] * w, y,
                self.o[1] + self.a[1] * u + self.n[2] * w)

    def dirn(self, u, y, w):
        return (self.a[0] * u + self.n[0] * w, y, self.a[1] * u + self.n[2] * w)

    def quad(self, mesh, u0, u1, y0, y1, w, color, gain=1., uv="wall"):
        mesh.face([self.p(u0, y0, w), self.p(u1, y0, w), self.p(u1, y1, w), self.p(u0, y1, w)],
                  self.n, color, gain, uv)

    def block(self, mesh, u0, u1, y0, y1, w1, color, gain=1., w0=0., slope=0., uv=PLAIN, ends=True, under=True):
        """Projecting course: front, weathered top, underside and ends."""
        mesh.face([self.p(u0, y0, w1), self.p(u1, y0, w1), self.p(u1, y1, w1), self.p(u0, y1, w1)],
                  self.n, color, gain, uv)
        mesh.face([self.p(u0, y1, w1), self.p(u1, y1, w1), self.p(u1, y1 + slope, w0),
                   self.p(u0, y1 + slope, w0)], (0, 1, 0), color, gain * 1.04, PLAIN)
        if under:
            mesh.face([self.p(u0, y0, w1), self.p(u1, y0, w1), self.p(u1, y0, w0), self.p(u0, y0, w0)],
                      (0, -1, 0), color, gain * .75, PLAIN)
        if ends:
            for u, s in ((u0, -1), (u1, 1)):
                mesh.face([self.p(u, y0, w0), self.p(u, y0, w1), self.p(u, y1, w1), self.p(u, y1 + slope, w0)],
                          self.dirn(s, 0, 0), color, gain, uv)

    @staticmethod
    def outline(o, grow=0.):
        """Head of an opening from the left spring over the top to the right spring."""
        hw, spring, rise = o["w"] / 2, o["y"] + o["h"], o.get("rise", 0)
        if not rise:
            return [(o["u"] - hw - grow, spring + grow), (o["u"] + hw + grow, spring + grow)]
        half = [(o["u"] + x * (hw + grow), spring + y * (rise + grow * 1.15))
                for x, y in o.get("curve", POINTED)]
        return [(2 * o["u"] - x, y) for x, y in half] + half[-2::-1]

    def wall(self, u0, u1, y0, top, openings=(), color=STONE, gain=1., breaks=(), w=0.):
        """Stone around the openings. top is a height or a function of u."""
        tops = top if callable(top) else (lambda u: top)
        m, cols = self.h.stone, {}
        for o in openings:
            cols.setdefault((round(o["u"] - o["w"] / 2, 4), round(o["u"] + o["w"] / 2, 4)), []).append(o)

        def cap(a, b, low):
            cuts = [a] + [c for c in breaks if a + 1e-4 < c < b - 1e-4] + [b]
            for c, d in zip(cuts, cuts[1:]):
                m.face([self.p(c, low, w), self.p(d, low, w), self.p(d, tops(d), w), self.p(c, tops(c), w)],
                       self.n, color, gain, "wall")
        at = u0
        for (a, b), group in sorted(cols.items()):
            if a > at + 1e-4:
                cap(at, a, y0)
            low = y0
            for o in sorted(group, key=lambda q: q["y"]):
                if o["y"] > low + 1e-4:
                    self.quad(m, a, b, low, o["y"], w, color, gain)
                low = o["y"] + o["h"] + o.get("rise", 0)
                if o.get("rise"):
                    pts = self.outline(o)
                    k = len(pts) // 2
                    for corner, part in ((pts[0][0], pts[:k + 1]), (pts[-1][0], pts[k:])):
                        for (p, q) in zip(part, part[1:]):
                            m.face([self.p(corner, low, w), self.p(*p, w), self.p(*q, w)],
                                   self.n, color, gain, "wall")
            cap(a, b, low)
            at = b
        if u1 > at + 1e-4:
            cap(at, u1, y0)

    def reveal(self, o, depth, color=PIER, w=0., sill=True):
        """Jambs, head and sloping sill of an opening."""
        m, hw = self.h.stone, o["w"] / 2
        for s in (-1, 1):
            u = o["u"] + s * hw
            m.face([self.p(u, o["y"], w), self.p(u, o["y"], w - depth),
                    self.p(u, o["y"] + o["h"], w - depth), self.p(u, o["y"] + o["h"], w)],
                   self.dirn(-s, 0, 0), color, .86)
        pts = self.outline(o)
        for p, q in zip(pts, pts[1:]):
            mid = ((p[0] + q[0]) / 2 - o["u"])
            m.face([self.p(*p, w), self.p(*q, w), self.p(*q, w - depth), self.p(*p, w - depth)],
                   self.dirn(-mid, -1, 0), color, .66)
        if sill:
            m.face([self.p(o["u"] - hw, o["y"] - .02, w), self.p(o["u"] + hw, o["y"] - .02, w),
                    self.p(o["u"] + hw, o["y"] + .06, w - depth), self.p(o["u"] - hw, o["y"] + .06, w - depth)],
                   (0, 1, 0), TRIM, 1.)

    def glass(self, o, depth, lights=2):
        hw, y0 = o["w"] / 2, o["y"]
        top = y0 + o["h"] + o.get("rise", 0)
        pts = [(o["u"] - hw, y0), (o["u"] + hw, y0)] + self.outline(o)[::-1]
        uv = [((u - o["u"] + hw) / o["w"] * lights, (y - y0) / (top - y0)) for u, y in pts]
        self.h.glass.face([self.p(u, y, -depth) for u, y in pts], self.n, GLASS,
                          self.h.rng.uniform(.82, 1.), uv)

    def hood(self, o, band=.2, out=.09, color=TRIM, edge=True):
        """Projecting moulding over an arched head."""
        m = self.h.stone
        a, b = self.outline(o), self.outline(o, band)
        for i in range(len(a) - 1):
            m.face([self.p(*a[i], out), self.p(*a[i + 1], out), self.p(*b[i + 1], out), self.p(*b[i], out)],
                   self.n, color, 1.)
            if not edge:
                continue
            mid = (b[i][0] + b[i + 1][0]) / 2 - o["u"]
            m.face([self.p(*b[i], out), self.p(*b[i + 1], out), self.p(*b[i + 1]), self.p(*b[i])],
                   self.dirn(mid, 1, 0), color, 1.05)

    def window(self, o, depth=.34, lights=2, fancy=True):
        m, hw = self.h.stone, o["w"] / 2
        self.reveal(o, depth, sill=False)
        self.glass(o, depth, lights)
        for i in range(1, lights):
            u = o["u"] - hw + o["w"] * i / lights
            top = o["y"] + o["h"] + o.get("rise", 0) * (.98 if lights == 2 else .62)
            t = .085
            wf = -.12
            self.quad(m, u - t, u + t, o["y"], top, wf, TRIM, .98, PLAIN)
            for s in (-1, 1):
                m.face([self.p(u + s * t, o["y"], wf), self.p(u + s * t, top, wf),
                        self.p(u + s * t, top, -depth), self.p(u + s * t, o["y"], -depth)],
                       self.dirn(s, 0, 0), TRIM, .85)
        self.block(m, o["u"] - hw - .12, o["u"] + hw + .12, o["y"] - .2, o["y"] - .03, .10, TRIM, 1.,
                   w0=-depth, slope=.09, ends=False)
        if o.get("rise"):
            self.hood(o, out=.09 if fancy else .03, edge=fancy)
        else:
            self.quad(m, o["u"] - hw - .2, o["u"] + hw + .2, o["y"] + o["h"], o["y"] + o["h"] + .30,
                      .03, TRIM, 1., PLAIN)

    def course(self, u0, u1, y, h=.26, out=.13, color=TRIM, ends=False):
        self.block(self.h.stone, u0, u1, y, y + h, out, color, 1., slope=.10, ends=ends)

    def buttress(self, u, w, stages, color=PIER):
        """stages: (y0, y1, projection). Every stage ends in a weathered slope."""
        for i, (y0, y1, out) in enumerate(stages):
            nxt = stages[i + 1][2] if i + 1 < len(stages) else 0.
            self.block(self.h.stone, u - w / 2, u + w / 2, y0, y1, out, color, 1., w0=nxt,
                       slope=(out - nxt) * 1.5, uv="wall", under=False)


class Hall:
    def __init__(self):
        self.rng = random.Random(285)
        g = granite_tile()
        day, night = sash_tile()
        self.plinth = Mesh("Granite_Plinth", .90, 0., g)
        self.stone = Mesh("Granite_Gothic", .86, 0., g)
        self.roof = Mesh("Roof_Slate_Bronze", .62, .12)
        self.glass_ = None
        self.glass = Mesh("Night_Glow_Windows", .24, .05, day, (1., .78, .42), 1.65, night)
        self.lamp = Mesh("Night_Glow_Tower", .45, 0., None, (1., .86, .58), 1.25)

    # Ground ---------------------------------------------------------------
    def ground(self):
        p, s = self.plinth, self.stone
        # Deep skirt, following the H plan, one battered plinth course above it.
        ring = [(-WING_X - 6, WING_F), (-WING_X + 6, WING_F), (-WING_X + 6, FRONT), (WING_X - 6, FRONT),
                (WING_X - 6, WING_F), (WING_X + 6, WING_F), (WING_X + 6, WING_R), (WING_X - 6, WING_R),
                (WING_X - 6, REAR), (-WING_X + 6, REAR), (-WING_X + 6, WING_R), (-WING_X - 6, WING_R)]
        k = len(ring)
        for i in range(k):
            (x0, z0), (x1, z1) = ring[i], ring[(i + 1) % k]
            nx, nz = (z0 - z1), (x1 - x0)
            ln = math.hypot(nx, nz)
            nx, nz = nx / ln, nz / ln

            def grow(j, d):
                x, z = ring[j % k]
                (ax, az), (bx, bz) = ring[(j - 1) % k], ring[(j + 1) % k]
                n1 = np.array([az - z, x - ax]) / math.hypot(az - z, x - ax)
                n2 = np.array([z - bz, bx - x]) / math.hypot(z - bz, bx - x)
                q = (n1 + n2) * d
                return x + q[0], z + q[1]
            for y0, y1, d0, d1, col in ((SKIRT, DECK, .30, .30, BASE), (DECK, 1.62, .22, .22, BASE),
                                        (1.62, 1.80, .22, 0., TRIM)):
                a, b = grow(i, d0), grow(i + 1, d0)
                c, d = grow(i, d1), grow(i + 1, d1)
                parts = [(a, b, c, d)]
                gap = {2: 5.2, 8: 1.55}.get(i) if y0 != SKIRT else None
                if gap:                     # leave the doorways open
                    g0 = math.copysign(gap, a[0])
                    parts = [(a, (g0, a[1]), c, (g0, c[1])), ((-g0, b[1]), b, (-g0, d[1]), d)]
                for a, b, c, d in parts:
                    p.face([(a[0], y0, a[1]), (b[0], y0, b[1]), (d[0], y1, d[1]), (c[0], y1, c[1])],
                           (nx, .1, nz), col, 1., "wall" if col == BASE else PLAIN,
                           gains=[.72, .72, 1, 1] if y0 == SKIRT else None)
            a, b, c, d = grow(i, .30), grow(i + 1, .30), grow(i, .22), grow(i + 1, .22)
            p.face([(a[0], DECK, a[1]), (b[0], DECK, b[1]), (d[0], DECK, d[1]), (c[0], DECK, c[1])],
                   (0, 1, 0), TRIM)
        # Paved forecourt in front of the door, steps at its end, planted beds on both sides.
        z1, half = 9.45, 4.4
        p.face([(-7.6, DECK, FRONT), (7.6, DECK, FRONT), (7.6, DECK, z1), (-7.6, DECK, z1)],
               (0, 1, 0), TREAD, .98, "wall")
        rises, tread = 6, .56
        for i in range(rises):
            y, z = DECK - .21 * i, z1 + tread * i
            p.face([(-half, y - .21, z), (half, y - .21, z), (half, y, z), (-half, y, z)], (0, 0, 1),
                   BASE, .84, PLAIN)
            p.face([(-half, y - .21, z), (half, y - .21, z), (half, y - .21, z + tread), (-half, y - .21, z + tread)],
                   (0, 1, 0), TREAD, 1.03, "wall")
        zz, yy = z1 + tread * rises, DECK - .21 * rises
        p.face([(-half, SKIRT, zz), (half, SKIRT, zz), (half, yy, zz), (-half, yy, zz)], (0, 0, 1), BASE, .9, "wall")
        for sx in (-1, 1):
            x0, x1 = sorted((sx * half, sx * 5.5))
            p.box(x0, x1, SKIRT, DECK + .3, z1, 12.9, BASE, 1., "wall", "db")
            s.box(x0 - .08, x1 + .08, DECK + .3, DECK + .46, z1 - .1, 13.0, TRIM, 1.02, skip="d")
            # Bed that falls from the plinth to a low kerb.
            x0, x1 = sorted((sx * 5.5, sx * 23.2))
            yb, yf, ze = DECK - .05, .32, 12.55
            a, b = sorted((sx * 7.6, sx * 23.2))
            p.face([(a, yb, FRONT), (b, yb, FRONT), (b, yb, z1), (a, yb, z1)], (0, 1, 0), SOIL, .9)
            p.face([(x0, yb, z1), (x1, yb, z1), (x1, yf, ze), (x0, yf, ze)], (0, 1, 0), SOIL, 1.05)
            p.box(x0, x1, SKIRT, yf + .12, ze, ze + .4, TRIM, .95, skip="dlr")
            # Shrubs in loose rows, higher towards the wall.
            for i in range(7):
                u = 8.8 + i * 2.05
                for z, k in ((7.1, 1.0), (9.0 + .5 * (i % 2), .82), (11.2 - .4 * (i % 3), .62)):
                    if self.rng.random() < .86:
                        self.bush(sx * (u + self.rng.uniform(-.4, .4)), DECK - .2 - (.3 if z > 10 else 0), z,
                                  k * self.rng.uniform(.9, 1.3))
            for z in (9.95, 12.45):
                x, y = sx * 4.95, DECK + .46
                s.box(x - .45, x + .45, y, y + .9, z - .45, z + .45, PIER, 1., "wall", "d")
                s.box(x - .54, x + .54, y + .9, y + 1.02, z - .54, z + .54, TRIM, 1.03)
                y += 1.02
                self.lamp.box(x - .2, x + .2, y, y + .56, z - .2, z + .2, LAMP, .9, skip="du")
                for dx in (-1, 1):
                    for dz in (-1, 1):
                        self.roof.box(x + dx * .21 - .03, x + dx * .21 + .03, y, y + .56,
                                      z + dz * .21 - .03, z + dz * .21 + .03, BRONZE, 1.,
                                      skip="du" + ("l" if dx > 0 else "r") + ("b" if dz > 0 else "f"))
                self.pyramid(self.roof, x, y + .56, z, .34, .30, BRONZE)

    def bush(self, x, y, z, k):
        """Rounded shrub: five sided skirt, belly and crown."""
        n, a0, col = 5, self.rng.random() * 6, self.rng.choice((HEDGE, 0x455633, 0x5A6638))
        ring = [[(x + math.cos(a0 + i * math.tau / n) * r * k, y + h * k, z + math.sin(a0 + i * math.tau / n) * r * k)
                 for i in range(n)] for r, h in ((.78, 0), (.95, .8), (.5, 1.5))]
        g = (.5, .9, 1.2)
        for i in range(n):
            j = (i + 1) % n
            d = (math.cos(a0 + (i + .5) * math.tau / n), .3, math.sin(a0 + (i + .5) * math.tau / n))
            for q in (0, 1):
                self.plinth.face([ring[q][i], ring[q][j], ring[q + 1][j], ring[q + 1][i]], d, col,
                                 gains=[g[q], g[q], g[q + 1], g[q + 1]])
        self.plinth.face(ring[2], (0, 1, 0), col, 1.3)

    def pyramid(self, m, x, y, z, r, h, color, gain=1.):
        q = [(x - r, y, z + r), (x + r, y, z + r), (x + r, y, z - r), (x - r, y, z - r)]
        for i, n in enumerate(((0, .5, 1), (1, .5, 0), (0, .5, -1), (-1, .5, 0))):
            m.face([q[i], q[(i + 1) % 4], (x, y + h, z)], n, color, gain * (1.03, .97, .9, .97)[i])
        m.face(q, (0, -1, 0), color, .7)

    # Wings and bar --------------------------------------------------------
    @staticmethod
    def storeys(u, w, curve=POINTED):
        return [dict(u=u, w=w, y=2.55, h=2.75), dict(u=u, w=w, y=7.05, h=1.5, rise=1.55 if w > 2.4 else 1.4, curve=curve),
                dict(u=u, w=w, y=11.55, h=2.25)]

    def facade(self, side, u0, u1, bays, w, breaks=(), top=EAVE, lights=2, piers=(), fancy=True):
        ops = [o for b in bays for o in self.storeys(b, w, POINTED if fancy else PLAINER)]
        side.wall(u0, u1, 1.80, top, ops, breaks=breaks)
        for o in ops:
            side.window(o, lights=lights, fancy=fancy)
        side.course(u0, u1, 6.25)
        side.course(u0, u1, 10.75)
        for q in piers:
            side.buttress(q, .74, [(DECK, 6.6, .52), (6.6, 12.6, .34)] if fancy else [(DECK, 12.6, .40)])

    def wings(self):
        bays = (8.45, 12.75, 17.05, 21.15)
        for sx in (-1, 1):
            u = sorted((sx * 5.0, sx * 23.5))
            f = Side(self, (0, FRONT), "f")
            self.facade(f, *u, [sx * b for b in bays], 2.5, piers=[sx * q for q in (10.6, 14.9, 19.1)])
            f.block(self.stone, *u, EAVE - .42, EAVE, .22, TRIM, 1., ends=False)
            b = Side(self, (0, REAR), "b")
            self.facade(b, *u, [sx * q for q in bays], 2.5, piers=[sx * q for q in (6.3, 10.6, 14.9, 19.1)],
                        fancy=False)
            b.block(self.stone, *u, EAVE - .42, EAVE, .22, TRIM, 1., ends=False)
        # Middle of the rear, above the rear door.
        b = Side(self, (0, REAR), "b")
        door = dict(u=0, w=2.6, y=DECK, h=2.55, rise=.85, curve=TUDOR)
        mids = [dict(u=q, w=1.7, y=y, h=h, rise=r) for q in (-3.1, 0, 3.1)
                for y, h, r in ((7.05, 1.6, 1.3), (11.55, 2.25, 0))]
        lows = [dict(u=q, w=1.7, y=2.55, h=2.75) for q in (-3.1, 3.1)]
        b.wall(-5, 5, 6.25, EAVE, mids)
        # The door is wider than the windows above, so the ground floor is its own band.
        b.wall(-5, 5, DECK, 6.25, lows + [door])
        for o in lows + mids:
            b.window(o, fancy=False)
        b.course(-5, 5, 6.25)
        b.course(-5, 5, 10.75)
        b.block(self.stone, -5, 5, EAVE - .42, EAVE, .22, TRIM, 1., ends=False)
        self.doorway(b, door, .9)
        b.hood(door, .24, .12)
        for s in (-1, 1):
            b.buttress(s * 1.86, .62, [(DECK, 4.55, .55)])
            self.rose(b, s * 1.86, 3.75, .57, .25)
        p = self.plinth
        for i in range(4):
            y = DECK - .2 * i
            p.box(-2.6 - .1 * i, 2.6 + .1 * i, y - .2 if i < 3 else SKIRT, y, REAR - 1.0 - .36 * i, REAR - .2,
                  TREAD, 1. - .03 * (i % 2), "wall", "df")

        # End wings: gabled to the front and to the rear.
        for sx in (-1, 1):
            cx = sx * WING_X

            def rake(u):
                return EAVE + .45 + (WING_HW - abs(u)) * RISE / WING_HW
            for z, face in ((WING_F, "f"), (WING_R, "b")):
                s = Side(self, (cx, z), face)
                small = dict(u=0, w=1.9, y=16.05, h=1.0, rise=1.1)
                if face == "f":             # one wide group in the middle, narrow lights beside it
                    ops = self.storeys(0, 3.9, TUDOR) + [o for q in (-3.9, 3.9) for o in self.storeys(q, 1.0)[:2]]
                else:
                    ops = [o for q in (-3.5, 0, 3.5) for o in self.storeys(q, 1.9, PLAINER)]
                s.wall(-6, 6, 1.80, EAVE, ops)
                s.wall(-6, 6, EAVE, rake, [small], breaks=(0,))
                for o in ops + [small]:
                    s.window(o, lights=1 if o["w"] < 1.5 else 4 if o["w"] > 3 else 2, fancy=face == "f")
                s.course(-6, 6, 6.25)
                s.course(-6, 6, 10.75)
                s.course(-6, 6, EAVE - .30, .30, .15)
                for q in (-5.55, 5.55):
                    s.buttress(q, .95, [(DECK, 6.6, .62), (6.6, 11.6, .42), (11.6, 14.3, .22)])
                self.coping(s, 0, 6, rake)
            # Outer flank, and the short returns towards the bar.
            out = Side(self, (cx + sx * 6, 0), "r" if sx > 0 else "l")
            k = -1 if sx > 0 else 1        # u = k * z
            u = sorted((k * WING_F, k * WING_R))
            self.facade(out, *u, [k * q for q in (-8.4, -4.4, -.8, 2.8, 7.2)], 2.2, piers=[k * q for q in (-6.5, 5.0)],
                        fancy=False)
            mid, hz = k * (FRONT + REAR) / 2, (FRONT - REAR) / 2
            for a, b in ((u[0], mid - hz), (mid + hz, u[1])):
                out.block(self.stone, a, b, EAVE - .42, EAVE, .22, TRIM, 1., ends=False)
            flank = lambda q, mid=mid, hz=hz: EAVE + .45 + (hz - abs(q - mid)) * RISE / WING_HW
            small = dict(u=mid, w=1.9, y=16.05, h=1.0, rise=1.1, curve=PLAINER)
            out.wall(mid - hz, mid + hz, EAVE, flank, [small], breaks=(mid,))
            out.window(small, fancy=False)
            self.coping(out, mid, hz, flank)
            inner = Side(self, (cx - sx * 6, 0), "l" if sx > 0 else "r")
            k = -k
            for z0, z1 in ((FRONT, WING_F), (WING_R, REAR)):
                u = sorted((k * z0, k * z1))
                self.facade(inner, *u, [sum(u) / 2], 1.7, fancy=False)
                inner.block(self.stone, *u, EAVE - .42, EAVE, .22, TRIM, 1., ends=False)

    def coping(self, s, mid, half, rake):
        """Coped gable parapet: front moulding, top, the back above the roof, kneelers and a finial."""
        st, up = self.stone, .22
        top, k = rake(mid), (rake(mid) - rake(mid + half)) / half
        for d in (-1, 1):
            a, b_ = (mid + d * (half + .22), top - (half + .22) * k), (mid, top)
            st.face([s.p(*a, .12), s.p(*b_, .12), s.p(b_[0], b_[1] + up, .12), s.p(a[0], a[1] + up, .12)],
                    s.n, TRIM, 1.05)
            st.face([s.p(a[0], a[1] + up, .12), s.p(b_[0], b_[1] + up, .12),
                     s.p(b_[0], b_[1] + up, -.45), s.p(a[0], a[1] + up, -.45)], s.dirn(d, 1, 0), TRIM, 1.1)
            st.face([s.p(*a, .12), s.p(*b_, .12), s.p(*b_), s.p(*a)], s.dirn(-d, -1, 0), TRIM, .7)
            st.face([s.p(a[0], a[1] - .5, -.45), s.p(b_[0], b_[1] - .5, -.45),
                     s.p(b_[0], b_[1] + up, -.45), s.p(a[0], a[1] + up, -.45)],
                    tuple(-c for c in s.n), PIER, .9)
            lo, hi = sorted((mid + d * (half - .25), mid + d * (half + .42)))
            s.block(st, lo, hi, EAVE - .38, EAVE + .62, .24, TRIM, 1., w0=-.45, slope=.25)
        lo, hi = mid - .24, mid + .24
        s.block(st, lo, hi, top + .1, top + .75, .16, TRIM, 1.04, w0=-.36)
        st.face([s.p(lo, top + .1, -.36), s.p(hi, top + .1, -.36), s.p(hi, top + .75, -.36), s.p(lo, top + .75, -.36)],
                tuple(-c for c in s.n), TRIM)
        q = s.p(mid, top + .75, -.10)
        self.pyramid(st, q[0], q[1], q[2], .33, .62, TRIM, 1.04)

    # Roofs ----------------------------------------------------------------
    def slope(self, eave, ridge, n, step=1.6):
        """Sheet slope: eave and ridge are (point, point) lines, both along x or both along z.
        Standing seams run straight up and stop at the valley where the slope is cut on the skew."""
        r = self.roof
        a, b, d, c = (np.array(q, float) for q in (*eave, *ridge))
        r.face([a, b, c, d], n, COPPER, 1.)
        ax = 0 if abs(b[0] - a[0]) > .01 else 2
        if a[ax] > b[ax]:
            a, b, c, d = b, a, d, c
        up = np.array([0., 0., 0.]); up[1] = 1.
        run = c - b; run[ax] = 0
        along = np.zeros(3); along[ax] = 1.
        nn = np.cross(along, run); nn /= np.linalg.norm(nn)
        nn = nn if nn[1] > 0 else -nn
        lo_s, hi_s = min(a[ax], d[ax]), max(b[ax], c[ax])
        cnt = max(2, round((hi_s - lo_s) / step))
        for i in range(1, cnt):
            q = lo_s + (hi_s - lo_s) * i / cnt
            t0, t1 = 0., 1.
            for p0, p1, sg in ((a[ax], d[ax], 1), (b[ax], c[ax], -1)):   # sides of the slope
                if (q - p0) * sg < 0 or (q - p1) * sg < 0:
                    t = (q - p0) / (p1 - p0)
                    if (q - p0) * sg < 0:
                        t0 = max(t0, t)
                    else:
                        t1 = min(t1, t)
            if t1 - t0 < .08:
                continue
            at = lambda t: a + run * t + along * (q - a[ax])
            lo, hi = at(t0), at(t1)
            r.face([lo - along * .05, lo + nn * .07, hi + nn * .07, hi - along * .05], nn - along * .8, COPPER, 1.14)
            r.face([lo + along * .05, lo + nn * .07, hi + nn * .07, hi + along * .05], nn + along * .8, COPPER, .7)

    def roofs(self):
        r = self.roof
        over, k = .42, RISE / WING_HW
        low = EAVE - over * k + .32
        zc, hz = (FRONT + REAR) / 2, (FRONT - REAR) / 2
        top = low + (hz + over) * k            # one ridge height for the bar and for the wings
        wide = WING_HW + over
        flank = WING_X + WING_HW - .4          # inner face of the flank parapets
        for sz in (-1, 1):
            z = zc + sz * (hz + over)
            for sx in (-1, 1):
                # Bar slope to the valley, and the small piece beyond the wing up to the flank gable.
                self.slope(((sx * 4.8, low, z), (sx * (WING_X - wide), low, z)),
                           ((sx * 4.8, top, zc), (sx * WING_X, top, zc)), (0, 1, sz))
                cut = top - (flank - WING_X) * k
                r.face([(sx * WING_X, top, zc), (sx * flank, top, zc),
                        (sx * flank, cut, zc + sz * (hz + over) * (flank - WING_X) / wide)], (0, 1, sz), COPPER, 1.)
                x0, x1 = sorted((sx * 4.8, sx * (WING_X - wide)))
                r.box(x0, x1, low - .16, low + .03, *sorted((z, z + sz * .14)), COPPER_D, 1.,
                      skip="lr" + ("b" if sz > 0 else "f"))
            if sz < 0:
                self.slope(((-4.8, low, z), (4.8, low, z)),
                           ((-4.8, low + 2.4 * k, z + 2.4), (4.8, low + 2.4 * k, z + 2.4)), (0, 1, -1))
                r.box(-4.8, 4.8, low - .16, low + .03, z - .14, z, COPPER_D, 1., skip="lrf")
        for sx in (-1, 1):
            r.box(*sorted((sx * 4.8, sx * flank)), top - .06, top + .12, zc - .13, zc + .13, COPPER_D, 1.05, skip="lrd")
            cx = sx * WING_X
            for sz, end in ((1, WING_F - .4), (-1, WING_R + .4)):
                z = zc + sz * (hz + over)
                for d in (-1, 1):
                    x = cx + d * wide
                    self.slope(((x, low, end), (x, low, z)), ((cx, top, end), (cx, top, zc)), (d, 1, 0))
                    r.box(*sorted((x, x + d * .14)), low - .16, low + .03, *sorted((z, end + sz * .4)), COPPER_D, 1.,
                          skip="l" if d > 0 else "r")
            r.box(cx - .13, cx + .13, top - .06, top + .12, WING_R + .4, WING_F - .4, COPPER_D, 1.05, skip="bfd")
        # Three dormers on each half of the front slope, over the piers; one on each half at the rear.
        for z, f in ((zc + hz + over, "f"), (zc - hz - over, "b")):
            face = Side(self, (0, z), f)
            for u in (-19.1, -14.9, -10.6, 10.6, 14.9, 19.1) if f == "f" else (-13.8, 13.8):
                self.dormer(face, u, low, k)

    def dormer(self, s, u, low, k):
        """Small gabled dormer standing on the slope. w = 0 is the eave edge."""
        back, hw, wall, gable = 1.25, .98, .85, 1.35
        y0 = low + back * k
        y1, y2 = y0 + wall, y0 + wall + gable
        st, r = self.stone, self.roof
        o = dict(u=u, w=1.0, y=y0 + .22, h=.62, rise=.62)
        s2 = Side.__new__(Side)
        s2.__dict__.update(s.__dict__)
        s2.o = (s.o[0] - s.n[0] * back, s.o[1] - s.n[2] * back)
        st.face([s2.p(u - hw, y0 - .1), s2.p(u + hw, y0 - .1), s2.p(u + hw, y1), s2.p(u, y2), s2.p(u - hw, y1)],
                s.n, STONE, .95, "wall")
        s2.glass(o, -.02, 1)
        s2.hood(o, .1, .05, edge=False)
        run = wall / k
        for d in (-1, 1):
            st.face([s2.p(u + d * hw, y0 - .1), s2.p(u + d * hw, y1), s2.p(u + d * hw, y1, -run)],
                    s2.dirn(d, 0, 0), PIER, .9)
            e, ey = hw + .16, y1 - .16 * gable / hw
            tail_e, tail_r = -(ey - y0) / k, -(y2 - y0) / k
            r.face([s2.p(u + d * e, ey, .16), s2.p(u, y2, .16), s2.p(u, y2, tail_r), s2.p(u + d * e, ey, tail_e)],
                   s2.dirn(d, 1, 0), COPPER, 1.02)
            r.face([s2.p(u + d * e, ey - .14, .16), s2.p(u, y2 - .14, .16), s2.p(u, y2, .16), s2.p(u + d * e, ey, .16)],
                   s2.n, COPPER_D, 1.)

    # Entrances ------------------------------------------------------------
    def doorway(self, side, o, depth):
        """Pair of panelled oak doors under a glazed Tudor head."""
        side.reveal(o, depth, sill=False)
        r, hw, y0 = self.roof, o["w"] / 2, o["y"]
        t = y0 + 2.35
        side.quad(r, o["u"] - hw, o["u"] + hw, y0, t, -depth, OAK, .8, PLAIN)
        for s in (-1, 1):
            u = o["u"] + s * hw / 2
            for a, b in ((.25, .95), (1.08, 1.45)):
                side.block(r, u - hw * .36, u + hw * .36, y0 + a, y0 + b, -depth + .05, OAK, 1.15, w0=-depth)
            win = dict(u=u, w=hw * .72, y=y0 + 1.55, h=.62)
            side.glass(win, depth - .02, 1)
        side.block(r, o["u"] - .05, o["u"] + .05, y0, t, -depth + .07, BRONZE, 1., w0=-depth)
        side.block(self.stone, o["u"] - hw, o["u"] + hw, t, t + .16, -depth + .18, TRIM, 1., w0=-depth, ends=False)
        head = dict(o, y=t + .16, h=o["y"] + o["h"] - t - .16)
        side.glass(head, depth, 3)

    def porch(self):
        """Stone porch with a broad Tudor arch between the two tiger piers."""
        st = self.stone
        x0, z0, z1, top = 7.45, 5.5, 8.35, 6.35
        mid = dict(u=0, w=3.7, y=DECK, h=2.75, rise=1.25, curve=TUDOR)
        wing = [dict(u=s * 5.0, w=2.3, y=DECK, h=2.45, rise=.8, curve=TUDOR) for s in (-1, 1)]
        f = Side(self, (0, z1), "f")
        f.wall(-x0, x0, DECK, top, [mid] + wing)
        for o in [mid] + wing:
            f.reveal(o, .85, sill=False)
            f.hood(o, .26 if o is mid else .2, .12)
        inner = Side(self, (0, z1 - .85), "b")
        inner.wall(-x0, x0, DECK, 5.6, [mid] + wing, PIER, .8)
        for sx in (-1, 1):
            side = Side(self, (sx * x0, 0), "r" if sx > 0 else "l")
            k = -1 if sx > 0 else 1
            u = sorted((k * z0, k * z1))
            o = dict(u=k * 6.5, w=1.2, y=DECK, h=2.6, rise=.6, curve=TUDOR)
            side.wall(*u, DECK, top, [o])
            side.reveal(o, .5, sill=False)
            side.course(*u, 5.55, .22)
            side.block(st, *u, top - .1, top + .16, .2, TRIM, 1., ends=False)
        st.face([(-x0, 5.6, z0), (x0, 5.6, z0), (x0, 5.6, z1 - .8), (-x0, 5.6, z1 - .8)], (0, -1, 0), PIER, .7, "wall")
        self.lamp.box(-.9, .9, 5.5, 5.58, 6.4, 7.0, LAMP, .9, skip="u")
        for x in (-5, 5):
            self.lamp.box(x - .4, x + .4, 5.5, 5.58, 6.4, 7.0, LAMP, .9, skip="u")
        st.face([(-x0, top, z0), (x0, top, z0), (x0, top, z1), (-x0, top, z1)], (0, 1, 0), TREAD, .85, "wall")
        f.course(-x0, x0, 5.55, .22)
        f.block(st, -x0 - .2, x0 + .2, top - .1, top + .16, .2, TRIM, 1.)
        # Four piers; the inner pair carries the tigers.
        for q in (-6.95, 6.95):
            f.buttress(q, 1.0, [(DECK, 3.6, .55), (3.6, 5.5, .30)])
        for q in (-2.72, 2.72):
            f.buttress(q, 1.14, [(DECK, 1.35, .78), (1.35, 5.5, .60)], TRIM)
            self.tiger(f, q, 3.75, .60)
        # Low crenellated parapet.
        y = top + .16
        st.box(-x0, x0, y, y + .5, z1 - .38, z1, STONE, 1., "wall", "d")
        for sx in (-1, 1):
            st.box(*sorted((sx * x0, sx * (x0 - .38))), y, y + .5, z0, z1 - .38, STONE, 1., "wall", "dbf")
        for i in range(8):
            u = -x0 + .55 + i * (2 * x0 - 1.1) / 7
            st.box(u - .5, u + .5, y + .5, y + 1.02, z1 - .40, z1 + .02, TRIM, 1., skip="d")

        # Inside: the lobby wall with its doors.
        lobby = Side(self, (0, z0), "f")
        doors = [dict(u=0, w=2.9, y=DECK, h=2.75, rise=.95, curve=TUDOR)]
        sides = [dict(u=s * 3.7, w=1.5, y=2.0, h=1.9) for s in (-1, 1)]
        lobby.wall(-5.2, 5.2, DECK, 6.35, doors + sides, PIER, .95)
        self.doorway(lobby, doors[0], .4)
        for o in sides:
            lobby.window(o)

    def lump(self, s, u, y, w, radii, color, rows=4, cols=8, gain=1.):
        """Half ellipsoid of carved stone on a wall."""
        ru, ry, rw = radii

        def at(i, j):
            t, a = math.pi / 2 * i / rows, 2 * math.pi * j / cols
            return (math.cos(t) * math.cos(a) * ru, math.cos(t) * math.sin(a) * ry, math.sin(t) * rw)
        for i in range(rows):
            for j in range(cols):
                q = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)]
                if i == rows - 1:
                    q = q[:3]
                c = np.mean(q, 0)
                n = (c[0] / ru, c[1] / ry, c[2] / rw)
                self.stone.face([s.p(u + a, y + b, w + d) for a, b, d in q], s.dirn(*n), color,
                                gain * (.86 + .16 * n[1]))

    def tiger(self, s, u, y, w):
        """Carved tiger head: ruff, skull, brow, muzzle, ears, eyes and an open jaw."""
        st = self.stone
        self.lump(s, u, y, w, (.53, .56, .20), PIER, 2, 10)
        self.lump(s, u, y + .05, w + .05, (.41, .42, .48), TRIM, 3, 10)
        self.lump(s, u, y - .13, w + .34, (.25, .17, .34), TRIM, 3, 8, 1.06)
        s.block(st, u - .15, u + .15, y - .40, y - .33, w + .52, TRIM, .95, w0=w + .1)
        s.block(st, u - .13, u + .13, y - .33, y - .25, w + .50, SHADOW, .45, w0=w + .1, under=False)
        s.block(st, u - .075, u + .075, y - .06, y + .02, w + .70, SHADOW, .6, w0=w + .3)
        for d in (-1, 1):
            self.lump(s, u + d * .33, y + .43, w + .06, (.13, .16, .15), TRIM, 2, 6)
            a = (u + d * .17, y + .13)
            s.block(st, a[0] - .065, a[0] + .065, a[1] - .035, a[1] + .035, w + .52, SHADOW, .4, w0=w + .2)
            s.block(st, a[0] - .11, a[0] + .11, a[1] + .05, a[1] + .11, w + .55, TRIM, 1.05, w0=w + .2)
            s.block(st, u + d * .10 - .022, u + d * .10 + .022, y - .31, y - .22, w + .56, TRIM, 1.2, w0=w + .4)

    def rose(self, s, u, y, w, r):
        """Rose of Sharon: five petals around a raised stamen."""
        for i in range(5):
            a = math.pi / 2 + 2 * math.pi * i / 5
            c, n = math.cos(a), math.sin(a)
            pts = [(.14, 0), (.6, -.36), (1, -.22), (1, .22), (.6, .36)]
            ring = [(u + r * (p * c - q * n), y + r * (p * n + q * c)) for p, q in pts]
            mid = s.p(u + r * .62 * c, y + r * .62 * n, w + .12)
            for j in range(5):
                p, q = ring[j], ring[(j + 1) % 5]
                e = ((p[0] + q[0]) / 2 - u - r * .62 * c, (p[1] + q[1]) / 2 - y - r * .62 * n)
                self.stone.face([s.p(*p, w), s.p(*q, w), mid], s.dirn(e[0], e[1], .2), TRIM, 1.05)
        self.lump(s, u, y, w, (r * .2, r * .2, .2), TRIM, 1, 5, .85)

    # Tower ----------------------------------------------------------------
    def tower(self):
        st = self.stone
        hx, zf, zb = 5.0, 5.55, -4.55
        zc, hz = (zf + zb) / 2, (zf - zb) / 2
        sides = [Side(self, (0, zf), "f"), Side(self, (0, zb), "b"),
                 Side(self, (hx, zc), "r"), Side(self, (-hx, zc), "l")]
        TOP = 30.1
        for i, s in enumerate(sides):
            half = hx if i < 2 else hz
            front = i == 0
            if front:
                two = [dict(u=u, w=1.9, y=7.6, h=1.6, rise=1.35) for u in (-1.85, 1.85)]
                three = [dict(u=u, w=1.9, y=11.75, h=2.1) for u in (-1.85, 1.85)]
                s.wall(-half, half, 6.35, 15.0, two + three)
                for o in two + three:
                    s.window(o)
                s.course(-half, half, 10.75)
            start = 15.0 if front else EAVE
            four = [dict(u=u, w=1.8, y=16.4, h=2.0) for u in (-1.85, 1.85)] if front else []
            five = [dict(u=u, w=1.8, y=20.75, h=2.0) for u in (-1.85, 1.85)]
            s.wall(-half, half, start, 19.5, four)
            s.wall(-half, half, 19.5, 23.8, five)
            six = [dict(u=u, w=2.3, y=24.6, h=2.6, rise=1.95) for u in (-1.75, 1.75)]
            s.wall(-half, half, 23.8, TOP, six)
            for o in four + five:
                s.window(o)
            for o in six:
                s.window(o, .45)
                # Stone transom across the two lights.
                s.block(st, o["u"] - 1.15, o["u"] + 1.15, 26.15, 26.31, -.16, TRIM, .95, w0=-.45, ends=False)
            for y in (15.0, 19.4, 23.65):
                if y > 15.1 or front:
                    s.course(-half, half, y, .3, .17)
            # Corbel table, string and the battlements.
            n = 7
            for j in range(n):
                u = -half + 1.1 + j * (2 * half - 2.2) / (n - 1)
                s.block(st, u - .15, u + .15, 29.45, 30.05, .26, TRIM, .95, under=False)
            self.lamp.face([s.p(-half + .7, 29.42, .05), s.p(half - .7, 29.42, .05), s.p(half - .7, 29.42, .26),
                            s.p(-half + .7, 29.42, .26)], (0, -1, 0), LAMP, .8)
            s.block(st, -half - .1, half + .1, 30.05, 30.4, .40, TRIM, 1., ends=False)
            s.quad(st, -half, half, 30.4, 31.0, .22, STONE)
            inner = tuple(-c for c in s.n)
            st.face([s.p(-half, 30.2, -.24), s.p(half, 30.2, -.24), s.p(half, 31.0, -.24), s.p(-half, 31.0, -.24)],
                    inner, PIER, .8, "wall")
            st.face([s.p(-half, 31.0, -.24), s.p(half, 31.0, -.24), s.p(half, 31.0, .22), s.p(-half, 31.0, .22)],
                    (0, 1, 0), TRIM, 1.)
            for u in (-2.55, -.85, .85, 2.55):
                a, b = u - .48, u + .48
                s.block(st, a, b, 31.0, 31.75, .22, STONE, 1., w0=-.24, uv="wall", under=False)
                s.block(st, a - .06, b + .06, 31.75, 31.90, .28, TRIM, 1.03, w0=-.30, under=False)
                st.face([s.p(a, 31.0, -.24), s.p(b, 31.0, -.24), s.p(b, 31.9, -.27), s.p(a, 31.9, -.27)], inner, PIER, .85)
        self.roof.face([(-hx, 30.35, zb), (hx, 30.35, zb), (hx, 30.35, zf), (-hx, 30.35, zf)], (0, 1, 0), DECKING, 1.)
        # Stair head and plant in the middle of the deck.
        st.box(-1.1, 1.0, 30.35, 32.3, -2.6, -.5, STONE, 1., PLAIN, "d")
        st.box(-1.25, 1.15, 32.3, 32.45, -2.75, -.35, TRIM, 1.03, skip="")
        self.roof.box(-2.6, -1.5, 30.35, 31.3, -2.4, .6, COPPER, 1.1, skip="d")
        self.roof.box(1.4, 2.8, 30.35, 31.1, 2.2, 3.4, COPPER, 1.1, skip="d")
        # Clasping corner buttresses, thinner at each stage, ending above the battlements.
        for sx in (-1, 1):
            for sz in (-1, 1):
                x, z = sx * hx, zc + sz * hz
                y = DECK if sz > 0 else EAVE
                for y1, out, inn in ((14.7, .72, .95), (23.4, .52, .92), (29.9, .36, .90)):
                    if y1 <= y:
                        continue
                    xs, zs = sorted((x + sx * out, x - sx * inn)), sorted((z + sz * out, z - sz * inn))
                    st.box(*xs, y, y1, *zs, PIER, 1., "wall", "du")
                    nxt = {.72: .52, .52: .36, .36: .30}[out]
                    X = (x - sx * inn, x + sx * out, x + sx * nxt)
                    Z = (z - sz * inn, z + sz * out, z + sz * nxt)
                    h = (out - nxt) * 1.6 + .02
                    st.face([(X[0], y1, Z[1]), (X[1], y1, Z[1]), (X[2], y1 + h, Z[2]), (X[0], y1 + h, Z[2])],
                            (0, 1, sz), TRIM, 1.05)
                    st.face([(X[1], y1, Z[0]), (X[1], y1, Z[1]), (X[2], y1 + h, Z[2]), (X[2], y1 + h, Z[0])],
                            (sx, 1, 0), TRIM, 1.)
                    y = y1
                xs, zs = sorted((x + sx * .30, x - sx * .85)), sorted((z + sz * .30, z - sz * .85))
                st.box(*xs, 29.9, 32.1, *zs, PIER, 1.03, "wall", "du")
                mx, mz = sum(xs) / 2, sum(zs) / 2
                st.box(mx - .68, mx + .68, 32.1, 32.32, mz - .68, mz + .68, TRIM, 1.04, skip="u")
                self.pyramid(st, mx, 32.32, mz, .68, .5, TRIM, 1.03)

    def build(self, out):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        self.ground()
        self.wings()
        self.roofs()
        self.porch()
        self.tower()
        with TemporaryDirectory() as tmp:
            parts = [self.plinth, self.stone, self.roof, self.glass, self.lamp]
            counts = {m.name: m.emit(tmp) for m in parts}
            print(counts, sum(counts.values()))
            bpy.ops.export_scene.gltf(
                filepath=str(out), export_format="GLB", export_yup=True, export_apply=True,
                export_normals=True, export_texcoords=True, export_vertex_color="ACTIVE",
                export_image_format="AUTO", export_lights=False, export_cameras=False,
                export_animations=False)


if __name__ == "__main__":
    export_hero(lambda out: Hall().build(out), "korea-univ-main")
