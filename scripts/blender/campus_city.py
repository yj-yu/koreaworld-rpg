"""Seoul campus landmarks. Invoke from repo root with Blender and Noto Sans CJK.

blender -b -t 1 --python-exit-code 1 -P scripts/blender/campus_city.py -- /tmp/city-campuses.json
node scripts/compress-heroes.mjs public/models/heroes/campus-city-*.glb

An optional second argument after -- sets an alternate output directory.
Coordinates in metres, local +Y up and +Z towards the viewer. All variation
is baked offline. The game changes only the existing night material uniform.
See campus_city_sites.json for measured outlines and source IDs.

The chunk building keeps its body, collision, roof cap, 1 m parapet and, on
wide plans, a 3 m plant room at the centre (CORE). This kit wraps it: masonry
stands 34 cm proud of the survey line and the glass 13 cm, so every window has
a real sill, head and jambs. Copings, plinths, downpipes, roof decks and roof
plant sit on the same body.

LOOK and ROOFS were read by eye from Esri World Imagery (satellite, looked at
2026-12-23): wall and roof colours, pitched roofs, stair heads, cooling
towers, rooflights. Tall buildings lean in those pictures, so roof items are
placed to about 3 m. Their heights, all window counts, entrances and joints
remain estimates. No picture was traced or stored.

CAMPUS_FONT may name another Korean bold font file (Noto Sans KR Bold is the
same design) where the system package is missing.
"""
import json
import math
import os
import random
import sys
from pathlib import Path

import bpy

ROOT = Path(__file__).resolve().parents[2]
SITES = json.loads(Path(__file__).with_name("campus_city_sites.json").read_text())
ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
DEST = Path(ARGS[1]) if len(ARGS) > 1 else ROOT / "public/models/heroes"
FONT = os.environ.get("CAMPUS_FONT", "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc")
ALLOY = "a2aeb0"
JOINT = "46525b"
SAND = "d9cdb6"
SLATE = "3c474c"
GLASS = "537880"
FRAME = "39444b"
COPING = "b9b6ac"
SKIN, PANE, LIFT = .34, .13, .26   # masonry face, glass, extra depth of front features
KEEP = {"soongsil"}                # model made elsewhere: only its placement is written

# Wall colour and window family, read from the satellite pictures. Sites that
# are not listed keep the values of campus_city_sites.json.
LOOK = {
    "sejong": dict(color="dcd6c8"), "kookmin": dict(color="d8d1c5"),
    "baewha": dict(color="8d6153"), "knou": dict(color="a56f5e"), "kopo": dict(color="c4b79f"), "mtu": dict(color="cfc5b2", style="lecture"), "dongduk": dict(color="d6cebf"),
    "dongyang": dict(color="d2c9b6", style="lecture"), "seoil": dict(color="d3ccbe"),
    "snu-yeongeon": dict(color="b48f7b"), "swu": dict(color="a08069"),
    "chongshin": dict(color="d6d1c5"), "kaist": dict(color="d6cdc0"),
    "karts": dict(color="d3cec4"), "hansung": dict(color="d2cabb", style="lecture"),
    "hanshin": dict(color="c8bca9", style="school"), "hywu": dict(color="d1cdc5"),
    "induk": dict(color="d8d0c2"), "shu": dict(color="d2d4d2"),
}

LIMIT = {  # triangles before this kit + 2450
    "baewha": 3812, "catholic": 5322, "chongshin": 6360, "chungang": 7402, "dongduk": 5072, "dongguk": 11246, "dongyang": 5547, "hanshin": 5185, "hansung": 6693, "hanyang": 5464, "hongik": 7724, "hufs": 8600, "hywu": 4376, "induk": 5258, "kaist": 4128, "karts": 4549, "knou": 4986, "konkuk": 4434, "kookmin": 6713, "kopo": 4883, "kwangwoon": 4927, "kyonggi": 5359, "mjc": 5689, "mtu": 4588, "myongji": 7206, "sahmyook": 4376, "sangmyung": 4653, "sejong": 8700, "seoil": 4035, "shu": 5073, "shyu": 4643, "skku": 4643, "skuniv": 8250, "snu-yeongeon": 5902, "snue": 5072, "sogang": 7685, "sookmyung": 4922, "sungshin": 7064, "swu": 5162}

# x, z, sizes in metres in the building frame (+x east, +z south), angles in
# degrees clockwise from east. Every item stands on the flat deck.
ROOFS = {
    "sejong": dict(deck="a3a59c", items=[("patch", -5.4, -31.6, 27, 15, 137, "628a63"), ("patch", -10, 7, 24, 15, 47, "b9b8b0"),
        ("hut", -14, -24, 9, 7, 3.4, 137), ("hut", 5, 21, 8, 8, 3.6, 47), ("units", -24, -6, 6, 47), ("rooflight", 1.6, -37, 11, 3, 137)]),
    "konkuk": dict(deck="c3c1b8", items=[("tank", -14.8, -20, 2.9), ("tank", 18, -7.5, 2.7), ("tank", 23.8, -5.5, 2.7),
        ("ring", -15, -34, 3), ("ring", -34, 12.3, 3), ("ring", 12.6, 31.5, 3), ("ring", 31.4, -15.6, 2.8),
        ("patch", -22.7, -8.5, 13, 15, 23, "7f8057"), ("patch", 17, 8, 13, 14, 23, "7f8057"),
        ("rooflight", -3, 17.5, 46, 4, 23), ("rooflight", -10, 24, 34, 3.4, 23)]),
    "kwangwoon": dict(deck="8f8b80", items=[("gable", .2, -1.2, 58, 12.6, 28.6, 2.6, "bcbdba"), ("hut", 36.4, 15, 7, 7, 3, 27.5), ("units", 25, 18.5, 4, 28.6)]),
    "kookmin": dict(deck="6e6d57", items=[("hut", -18.5, -16.5, 13, 10, 3.8, 37.6), ("units", 18, 11, 5, 37.6), ("tank", 23, 15, 1.7), ("patch", -9, -5, 9, 15, 37.6, "7a7860")]),
    "dongguk": dict(deck="74786c", items=[("pitched", 36.5, 14, 28, 12.2, 107.6, 3.7, "667264"), ("pitched", -34.2, -8.5, 27.8, 12.2, 107.6, 3.7, "667264"),
        ("pitched", 16.5, 1.5, 32, 12.2, 18.2, 3.5, "667264"), ("pitched", -16, -8.8, 27, 12.2, 18.2, 3.5, "667264"), ("hut", 1.4, -3.7, 6.6, 14.6, 5, 16)]),
    "chungang": dict(deck="c6c4bb", items=[("patch", -13, -5, 18, 21, 33, "b1aea3"), ("hut", 12, 9, 7, 5, 2.8, 33), ("units", -14, 2, 4, 33)]),
    "sahmyook": dict(deck="4f9a78", items=[("hut", 22, 2.5, 6.4, 8, 3.2, -20), ("units", 11, 11, 8, -20), ("units", 27, -20, 4, 70), ("units", 32, 1, 2, 70),
        *[("vent", 1.5+6.1*i, 23.4-2.25*i, 4, 2.4, -20) for i in range(8)], *[("vent", 38.5-1.95*i, -22-5.4*i, 4.4, 2.2, 70) for i in range(3)],
        *[("vent", -24.5+4.7*i, 15.6+3.3*i, 4.2, 2.2, 35) for i in range(3)], *[("vent", -26.5+4.4*i, 1.6+3*i, 4, 2.2, 35) for i in range(2)]]),
    "skku": dict(deck="bab9ae", items=[("vault", 21.6, -2, 53, 17, 63.5, 1.6, "4a5a4d"), ("hut", -2.5, 22.5, 9, 7, 3.4, 63.5), ("units", -14, -13, 6, 63.5), ("rooflight", -11.6, 13.4, 12, 4.4, 63.5)]),
    "sungshin": dict(deck="c6c9c8", items=[("hut", 12, -3.4, 13, 7, 3.2, 10), ("pergola", 29, .5, 20, 9, 10), ("units", -22, -7, 7, 10), ("patch", -28, -3.6, 20, 11, 10, "b4b8b8")]),
    "sogang": dict(deck="9f9985", items=[("hut", 13, -6, 9.5, 9, 3.8, -14.5), ("hut", 24.5, -9, 9.5, 9, 3.8, -14.5), ("units", -17, 4, 8, -14.5), ("units", 16, 6.5, 6, -14.5), ("patch", -18, 9.5, 24, 8, -14.5, "837d6c")]),
    "hanyang": dict(deck="bfc1bd", items=[("units", 13, -13, 8, 19), ("units", 14, 14.5, 6, 19), ("hut", -24, -5, 9, 8, 3.2, 19), ("hut", 25, 12, 8, 8, 3.2, 19), ("patch", -23, 3, 24, 5, 19, "7f8f7c")]),
    "hufs": dict(deck="aeaa9c", items=[("hut", 25, 24, 10, 10, 4, -3), ("hut", 22, -31, 9, 8, 3.4, -3), ("hut", -20, -28, 9, 8, 3.4, -3), ("units", -18, 30, 7, -3), ("units", 22, -4, 5, 87), ("patch", 20, 6, 12, 18, -3, "8f948d")]),
    "sookmyung": dict(deck="9da194", items=[("hip", 15.4, -1.8, 20, 20, -3, 4.6, "76877a"), ("hip", -15, .2, 17, 18, -3, 3.8, "76877a"), ("units", -1.2, -9.5, 3, -3)]),
    "catholic": dict(deck="b7b6ad", items=[("gable", -11.3, -4.5, 26.5, 10.4, 16.3, 1.9, "5c8bbd"), ("gable", 29.6, -.6, 27, 10.4, 14.5, 1.9, "5c8bbd"), ("gable", 7.6, 14.3, 11, 9.6, 14.5, 1.5, "5c8bbd"), ("hut", 12, -8, 5, 6, 2.8, 14.5)]),
    "mtu": dict(deck="6d9f7a", items=[("tank", 12.4, 3.8, 1.9), ("tank", 8, 6.6, 1.9), ("rooflight", -9, 7.4, 6, 3.4, -29), ("units", 10, -10, 4, 61), ("patch", -20, -6, 11, 13, -29, "a8a798")]),
    "kyonggi": dict(deck="8d8f89", items=[("gable", -9.6, 16.8, 23, 8.8, 129, 2, "59656c"), ("gable", 13.6, -9.4, 17, 13, 129, 2.5, "59656c"), ("hut", 1.4, .6, 6, 6, 3, 129)]),
    "dongduk": dict(deck="4f7c62", items=[("hut", -30.2, 4, 7, 13, 2.8, -10.5), ("hut", 29, 3.6, 7, 9, 2.8, -10.5), ("hut", 2, 5.5, 6, 7, 3, -10.5), ("units", -11, 10, 6, -10.5), ("units", 15, 5, 5, -10.5)]),
    "dongyang": dict(deck="908c7f", items=[("vault", -14.6, -6.6, 14, 9, 31, 1.5, "7f8b9b"), ("vault", 14, -.4, 16, 9, 31, 1.5, "7f8b9b"), ("units", -5, 6.6, 4, 31), ("tank", 7.8, 3.8, 1.5)]),
    "myongji": dict(deck="a2a69e", items=[("patch", 18, 8, 24, 17, -3.6, "79b083"), ("patch", -14, 10.5, 30, 17, -3.6, "79b083"), ("rooflight", -15, 7, 24, 3, -3.6), ("rooflight", -15, 13.5, 24, 3, -3.6),
        ("hut", 27, 8, 7, 10, 3.2, -3.6), ("hut", 1, 9, 6, 9, 3, -3.6), ("units", 12, 4, 6, -3.6), ("hut", -44, 17.8, 6, 5, 2.8, -3.6)]),
    "mjc": dict(deck="b7b4a8", items=[("patch", -22, 3.2, 17, 18, -6, "cdc6b7"), ("rooflight", 14, 3.4, 18, 6, -6), ("units", 12, -7.5, 6, -6), ("hut", -34, 4.6, 6, 8, 3, -6), ("units", -45, 5.5, 5, 84)]),
    "baewha": dict(deck="c9c6bd", items=[("hut", -1.2, -2.5, 10, 13, 3, -3.5), ("units", -5.5, 17, 4, 87), ("patch", -5, -20, 16, 12, -3.5, "b6b3aa")]),
    "shu": dict(deck="59605a", items=[("gable", 12.8, 15.4, 21, 20, 33.4, 2.8, "a5645a"), ("gable", -27.4, -11.4, 13, 8, 121.4, 1.6, "a5645a"), ("hut", -8.5, -18, 6, 5, 3, 33), ("units", -14, 0, 5, 33)]),
    "sangmyung": dict(deck="6f9d8a", items=[("ring", 15.4, -8, 2.5), ("ring", -13.2, 2.6, 2), ("hut", -8, 15, 8, 9, 3, -47), ("rooflight", -9.5, 26, 11, 3, -47), ("units", 6, 7, 6, -47)]),
    "skuniv": dict(deck="6d726a", items=[("pitched", -9.6, -14.7, 38, 28.4, 26.2, 6.4, "5f6d66"), ("rotunda", 19.8, .2, 10.8, 6.2)]),
    "snue": dict(deck="b6bbb4", items=[("gable", -26.6, 15.4, 35, 13.5, 67, 1.5, "7096b8"), ("patch", -8, -3, 32, 17, 67, "71a073"), ("tank", -13, -12.5, 2.5), ("tank", -9.5, -4.5, 2.5),
        ("hut", -7.5, 9.5, 6, 6, 3.2, 67), ("units", 2, 20.5, 6, -23), ("hut", 13.5, 9, 7, 6, 2.8, -23)]),
    "snu-yeongeon": dict(deck="478259", items=[*[("vent", -20.5, -14+9*i, 2.4, 6, 0) for i in range(6)], ("hut", -17.6, 43, 7, 8, 3.2, 0), ("hut", 11, -22.6, 6, 6, 3.2, 0), ("units", -10, -22, 8, 0), ("patch", -13, 13, 5, 50, 0, "90917c")]),
    "swu": dict(deck="8c8272", items=[("patch", -3, -17, 13, 9, 6, "6ba27e"), ("patch", -7.4, 12, 11, 9, 6, "6ba27e"), ("hut", 10.5, -9, 5, 9, 3, 6), ("units", -9.5, 3, 4, 96), ("rooflight", 17, 8, 4, 22, 6)]),
    "shyu": dict(deck="bec0bb", items=[("patch", -3, 11, 15, 10, -13.5, "6fb086"), ("units", 6, -12, 5, 76), ("hut", -9, 12, 6, 6, 3, -13.5), ("rooflight", -3, -14.5, 11, 4, -13.5)]),
    "seoil": dict(deck="71995f", items=[("hut", 13.6, -12, 6.5, 5.4, 2.8, 8), ("patch", .5, 13.6, 13, 7, 8, "8da271"), ("units", -4, -14, 5, 8)]),
    "induk": dict(deck="867d6a", items=[("patch", -8, 14.6, 32, 9, 24, "c7c3b6"), ("tank", -9.5, -5, 2.6), ("hut", 11.3, 17, 7, 7, 3.2, 24), ("units", -18, 1, 5, 24), ("rooflight", 14, 6, 12, 5, 24)]),
    "chongshin": dict(deck="c4c7bf", items=[("fan", 2.2, 6.2, 27, "49554f"), ("hut", 21, 20, 10, 9, 3.2, 5.8), ("hut", 3, 18.6, 9, 9, 3, 5.8), ("ring", 39.5, 21, 3), ("tank", 32.5, 18.5, 2), ("units", -14, 17, 9, 5.8), ("rooflight", -10, 22.6, 24, 3, 5.8)]),
    "kaist": dict(deck="a7aba7", items=[("hut", 0, -10.6, 9, 7, 2.8, 3), ("units", -13, 0, 5, 93), ("patch", 14, 1, 9.5, 12, 3, "c9ccc9"), ("rooflight", -1.5, 10, 11, 4, 3)]),
    "knou": dict(deck="d3d5d0", items=[("patch", -27.2, 4.2, 11.4, 20, -11.5, "565d5e"), ("rooflight", -11.5, .8, 11, 7, -11.5), ("rooflight", 13.2, -2.8, 13, 7, -11.5), ("units", -11, -6, 7, -11.5), ("hut", 32, -10, 7, 7, 3, -11.5)]),
    "karts": dict(deck="8a887c", items=[("patch", 9.8, -18.2, 35, 14, 5.5, "a7a9a4"), ("hut", 33, -15.3, 7, 7, 3, 5.5), ("units", -20, -20, 8, 5.5), ("hut", 11, 34.6, 6, 6, 2.8, 5.5), ("patch", 40, 8, 9, 40, 5.5, "9b998e")]),
    "kopo": dict(deck="a9adae", items=[("gable", -1.6, -25.6, 26, 7.4, 0, 1.3, "7f8d94"), ("gable", -1, 16.7, 29, 6.8, -1.5, 1.3, "7f8d94"), ("rooflight", -.8, -5.5, 5, 24, 0),
        ("ring", -21.6, 15.4, 2.6), ("ring", 19.6, 14.8, 2.2), ("ring", -21.8, -19.2, 2.2), ("ring", 19.2, -19.6, 2.2), ("units", -16, -4, 6, 90), ("units", 14, -4, 6, 90), ("patch", 17, -3, 8, 20, 0, "cfd1cf")]),
    "hansung": dict(deck="7b7567", items=[("vault", 9.6, 8.6, 11, 9, -90, 1, "3f474b"), ("vault", 9.4, -10.2, 11, 9, -90, 1, "3f474b"), ("units", -4.8, 9, 6, 90), ("hut", -3, -14.5, 9, 8, 3.6, 0)]),
    "hanshin": dict(deck="55625a", items=[("gable", 25, -3.2, 40, 9.5, 0, 1.6, "6f7873"), ("gable", -31, -3.8, 36, 9.5, 0, 1.6, "6f7873"), ("rooflight", 26, 10.5, 28, 6, 0), ("hut", -3.4, -4.6, 9, 9, 3, 0), ("patch", 5, 12, 6, 12, 0, "5c9a71"), ("units", -53, 14, 7, 90)]),
    "hywu": dict(deck="b7b9b2", items=[("patch", -7.4, -7, 11, 14, -18, "47604f"), ("patch", 0, 14, 17, 12, -18, "47604f"), ("hut", 1.2, -17.5, 6.5, 8.5, 3.2, -18), ("units", -13, -14, 4, 72)]),
}


def tint(color, value):
    return tuple(min(1, value * int(color[i:i+2], 16) / 255) for i in (0, 2, 4)) + (1,)


class Batch:
    """Use one material and one mesh per physical surface type, including signs."""
    def __init__(self, name, rough, metal, lit=False):
        self.name, self.rough, self.metal, self.lit = name, rough, metal, lit
        self.v, self.f, self.c = [], [], []

    def face(self, pts, color, gain=1):
        if len(pts) < 3:
            return
        start = len(self.v)
        self.v.extend((x, -z, y) for x, y, z in pts)
        self.f.append(tuple(range(start, len(self.v))))
        if isinstance(gain, tuple):
            self.c.extend(tint(color, g) for g in gain)
        else:
            self.c.extend([tint(color, gain)] * len(pts))

    def emit(self):
        if not self.f:
            return
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.v, [], self.f)
        mesh.update()
        attr = mesh.color_attributes.new(name="Tint", type="BYTE_COLOR", domain="POINT")
        for n, color in enumerate(self.c):
            attr.data[n].color_srgb = color
        mat = bpy.data.materials.new(self.name)
        mat.use_nodes = True
        mat.use_backface_culling = True
        tree = mat.node_tree
        bsdf = tree.nodes.get("Principled BSDF")
        vc = tree.nodes.new("ShaderNodeVertexColor")
        vc.layer_name = "Tint"
        tree.links.new(vc.outputs["Color"], bsdf.inputs["Base Color"])
        bsdf.inputs["Roughness"].default_value = self.rough
        bsdf.inputs["Metallic"].default_value = self.metal
        if self.lit:
            bsdf.inputs["Emission Color"].default_value = (0.65, 0.43, 0.225, 1)
            bsdf.inputs["Emission Strength"].default_value = 1
        mesh.materials.append(mat)
        bpy.context.collection.objects.link(bpy.data.objects.new(self.name, mesh))


class Wall:
    """Directed edge. Local X follows the wall, local Z is its outward normal."""
    def __init__(self, a=(0, 0), b=(1, 0)):
        self.x, self.z = a
        self.w = math.dist(a, b)
        self.u = (b[0] - self.x) / self.w
        self.v = (b[1] - self.z) / self.w
        self.e0 = self.e1 = 0       # mitre slopes at both ends

    def corner(self, before, after):
        """Half-angle mitres, so proud masonry closes at any survey corner."""
        def slope(sin, cos):
            return max(-1.5, min(1.5, math.tan(math.atan2(sin, cos)/2)))
        nx, nz = -self.v, self.u
        self.e0 = slope(before.u*nx+before.v*nz, before.u*self.u+before.v*self.v)
        self.e1 = slope(-(after.u*nx+after.v*nz), after.u*self.u+after.v*self.v)

    def shift(self, d):
        """The same wall moved outward."""
        w = Wall((self.x-self.v*d, self.z+self.u*d), (self.x-self.v*d+self.u, self.z+self.u*d+self.v))
        w.w, w.e0, w.e1 = self.w, self.e0, self.e1
        return w

    def ends(self, z):
        return -z*self.e0, self.w+z*self.e1

    def strip(self, y0, y1, z, color, batch=None, gain=1):
        a, b = self.ends(z)
        if b-a > .02:
            self.pane(a, b, y0, y1, z, color, batch, gain)

    def ledge(self, y, z0, z1, color, batch=None, gain=1, up=True):
        """Horizontal shelf between two depths: sills, heads, copings."""
        (a, b), (c, d) = self.ends(z0), self.ends(z1)
        if min(b-a, d-c) < .02:
            return
        pts = [(c, y, z1), (d, y, z1), (b, y, z0), (a, y, z0)]
        self.face(pts if up else pts[::-1], color, batch, gain)

    def aim(self, pts, color, batch=None, gain=1, up=True):
        """A face of the roof kit, turned to look up (or to its local +z)."""
        n = [0, 0, 0]
        for p, q in zip(pts, pts[1:]+pts[:1]):
            for i in range(3):
                n[i] += (p[(i+1)%3]-q[(i+1)%3])*(p[(i+2)%3]+q[(i+2)%3])
        self.face(pts if (n[1] if up else n[2]) > 0 else pts[::-1], color, batch, gain)

    def block(self, x0, x1, y0, y1, z0, z1, color, batch=None):
        """A box standing on something: no hidden underside."""
        a = [(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)]
        b = [(x, y1, z) for x, y, z in a]
        self.face(b[::-1], color, batch, 1.03)
        for i in range(4):
            self.face([a[i], a[i-1], b[i-1], b[i]], color, batch, (.9, .82, .9, .97)[i])

    def p(self, x, y, z):
        return (self.x + x*self.u - z*self.v, y, self.z + x*self.v + z*self.u)

    def face(self, pts, color, batch=None, gain=1):
        (batch or stone).face([self.p(*v) for v in pts], color, gain)

    def pane(self, x0, x1, y0, y1, z, color, batch=None, gain=1):
        self.face([(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], color, batch, gain)

    def box(self, x0, x1, y0, y1, z0, z1, color, batch=None):
        a = [(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)]
        b = [(x, y1, z) for x, y, z in a]
        self.face(a, color, batch, .68)
        self.face(b[::-1], color, batch)
        for i in range(4):
            self.face([a[i], a[i-1], b[i-1], b[i]], color, batch, (.98, .91, .98, 1)[i])

    def sign(self, text, x, y, z, width, color, batch=None):
        # Outlines are baked to the façade. No browser font or texture load.
        curve = bpy.data.curves.new("Lettering", "FONT")
        curve.font = bpy.data.fonts.load(FONT, check_existing=True)
        curve.body, curve.resolution_u = text, 1
        curve.space_character, curve.fill_mode = 1.11, "FRONT"
        obj = bpy.data.objects.new("Lettering", curve)
        bpy.context.collection.objects.link(obj)
        ev = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
        mesh = ev.to_mesh()
        xs, ys = zip(*[(v.co.x, v.co.y) for v in mesh.vertices])
        cx, cy = (max(xs)+min(xs))/2, (max(ys)+min(ys))/2
        size = width / (max(xs)-min(xs))
        points = [(x+(u-cx)*size, y+(v-cy)*size, z) for u, v in zip(xs, ys)]
        for tri in mesh.loop_triangles:
            self.face([points[j] for j in tri.vertices], color, batch)
        ev.to_mesh_clear()
        bpy.data.objects.remove(obj, do_unlink=True)
        bpy.data.curves.remove(curve)

    def curtain(self, x0, x1, y0, y1, z, rows, bays, color=GLASS, pitch=1, fins=False):
        """Transoms and spandrel glass sit on separate planes, with deep sunshades."""
        dx, dy = (x1-x0)/bays, (y1-y0)/rows
        self.pane(x0, x1, y0, y1, z, JOINT)
        for i in range(rows):
            y = y0 + i*dy
            for j in range(bays):
                x = x0 + j*dx
                occupied = rand.random() < .105
                self.pane(x+.042, x+dx-.042, y+.25*dy, y+.94*dy, z+.055, color,
                          lamps if occupied else glass, rand.uniform(.84, 1.1))
            self.pane(x0, x1, y, y+.21*dy, z+.045, color, glass, .74)
            self.pane(x0, x1, y+.69*dy, y+.69*dy+.067, z+.09, ALLOY, metal)
            if fins:
                self.box(x0, x1, y+.11*dy, y+.11*dy+.12, z-.05, z+.59, ALLOY, metal)
        for j in range(0, bays+1, pitch):
            x = x0 + j*dx
            if fins:
                self.box(x-.063, x+.063, y0, y1, z+.03, z+.28, ALLOY, metal)
            else:
                self.pane(x-.064, x+.064, y0, y1, z+.115, ALLOY, metal)


def hongik():
    """Hongmun Hall. Actual through-route runs diagonally across c_-10_3 #89.

    Wikimedia Commons exterior references:
    Hongik University Gateway from Boulevard.jpg
    Hongik University Gateway from inside campus.jpg
    Hongik University Gate.jpg
    """
    f = Wall()
    back = Wall((0, 0), (-1, 0))
    # X -6 to +14 includes both sidewalks, the road and the traffic island.
    # Cut back the theatre's lower return to keep the western walk continuous.
    solids = [
        [-55, -15, -22.8, 21.2, 59.7], [-30.2, -12.3, -33.1, -22.8, 64.8],
        [-15, -11.8, -26.1, 1, 52.5], [39.8, 44.1, 3.4, 24, 63],
    ]
    for x0, x1, z0, z1, h in solids:
        f.box(x0, x1, -1.5, h, z0, z1, SAND)
    f.box(-58.25, -55, -1.3, 25.4, -3, 18.1, "baa28c")
    solids.append([-58.25, -55, -3, 18.1, 25.4])
    # A continuous structural lintel above two soffit ribs. Recessed glazing
    # on both elevations, so the skyline reads correctly from inside campus.
    f.box(-55, 39.8, 24.6, 59.7, 1.85, 23.93, SAND)
    for z in (3.4, 13.1, 22.5):
        f.box(-15, 39.8, 23.5, 24.7, z-.91, z+.91, "bbae9a")
        for x, direction in ((-15, 1), (39.8, -1)):
            f.face([(x, 22.1, z+.92), (x+1.5*direction, 23.5, z+.92), (x, 23.5, z+.92)]
                   [::direction], "bbae9a")
    for x in range(-12, 37, 4):
        f.box(x-.055, x+.055, 24.46, 24.62, 2, 23.8, SLATE, metal)
    for x in range(-10, 37, 8):
        for z in (7, 18):
            f.box(x-1, x+1, 24.37, 24.61, z-.22, z+.22, "d2be96", lamps)
    # The glass bridge has deep metal fins and two clearly different rhythms.
    f.curtain(-54.7, 37.7, 28, 58.5, 24.21, 8, 48, "608784", 1, True)
    f.curtain(-53, 35.8, 25, 28.1, 24, 1, 36, "597276", 2)
    back.curtain(-38, 15.1, 26, 58.45, -1.7, 8, 27, "557a79", 3, True)
    for x in (-54.9, 37.9):
        f.box(x-.14, x+.14, 27.9, 58.65, 23.9, 24.99, "889899", metal)
    for z in (1.87, 23.68):
        f.box(-55, 39.85, 59.7, 60.19, z-.18, z+.18, ALLOY, metal)
    f.box(6, 16, 24.9, 27.9, 23.95, 24.49, "273938", metal)
    f.sign("홍문관", 11, 26.4, 24.57, 6.7, "ebe3d0", lamps)
    hongik_roof(f)
    # Red theatre wing below the bridge and a recessed bank of lobby doors.
    f.box(-55, -26, -1.2, 21.6, 21.15, 24.72, "d7c3aa")
    solids.append([-55, -26, 21.2, 24.72, 21.6])
    f.box(-26, -15, -1.2, 24.65, 21.15, 24, SAND)
    solids.append([-26, -15, 21.2, 24, 24.65])
    for j in range(5):
        y = 4.2 + 3.64*j
        f.box(-55, -26, y, y+.51, 24.61, 24.94, "a75f4b")
        f.box(-54.7, -26.3, y+.7, y+.82, 24.7, 24.92, COPING)
        for col in range(8):
            x = -54.45 + col*3.53
            f.pane(x, x+1.9, y+.84, y+3.12, 24.77, GLASS, glass)
            f.pane(x+.89, x+1, y+.84, y+3.12, 24.82, ALLOY, metal)
    f.curtain(-53.8, -26.7, -.7, 4.3, 24.78, 1, 14, "46545a")
    # Folding entrance canopy with a copper fascia folded along the line of doors.
    for i in range(6):
        x, y = -51.7+i*4, 4.75+(i%2)*.78
        y2 = 4.75+((i+1)%2)*.78
        a, b, c, d = (x, y, 28), (x+4, y2, 28), (x+4, y2, 24.5), (x, y, 24.5)
        f.face([a, b, c, d], "89503b", metal)
        f.face([d, c, b, a], "8b6d56", metal)
        f.face([(x, y-.3, 28), (x+4, y2-.3, 28), b, a], "b4563e", metal)
    # Tall joints in the pale stone cores, sill bands and stairs on the returns.
    for x0, x1, z, top in [(-26, -15, 24, 24.6), (39.8, 44.1, 24, 63)]:
        for y in range(2, int(top), 2):
            f.pane(x0, x1, y, y+.045, z+.04, "bba995")
        for i in range(1, 5):
            x = x0 + i*(x1-x0)/5
            f.pane(x, x+.045, .15, top, z+.05, "bba995")
    for j, c in enumerate("홍익대학교"):
        f.sign(c, -20.3, 19.7-j*2.67, 24.15, 1.55, "433e36", metal)
    # Side walls seen from uphill on the campus side.
    sides = [
        (Wall((-55, -22.8), (-55, 18.1)), 40.9, 58, 25.6),
        (Wall((-11.8, 1), (-11.8, -26.1)), 27.1, 51.5, 8.3),
        (Wall((-12.3, -33.1), (-30.2, -33.1)), 17.9, 62.3, 6.5),
        (Wall((-30.2, -22.8), (-55, -22.8)), 24.8, 58, 6.5),
    ]
    for wall, width, h, low in sides:
        for j in range(int((h-low)/3.86)):
            y = low+j*3.86
            wall.box(.6, width-.6, y-.17, y-.03, 0, .2, COPING)
            for k in range(int((width-1.5)/3.1)):
                x = 1.2+k*3.1
                wall.pane(x, x+2.39, y, y+1.93, .06, "50716e", glass if rand.random() > .08 else lamps)
                wall.pane(x+1.14, x+1.22, y, y+1.93, .11, ALLOY, metal)
            if j % 4 == 3:
                wall.box(.1, width-.1, y+2.91, y+3.08, -.04, .31, "b5a594")
    # Stone address plinth set clear of the vehicle lane and both footpaths.
    f.box(19.5, 28.1, -1.3, 2.25, 25, 26, "303a3a")
    f.box(19.18, 28.42, -.5, .25, 24.8, 26.24, "555e5f")
    f.sign("홍익대학교", 23.8, 1.55, 26.07, 5.82, "eee6d6", lamps)
    f.sign("HONGIK UNIVERSITY", 23.8, .65, 26.07, 5.3, "eee6d6", lamps)
    solids.append([19.18, 28.42, 24.8, 26.24, 2.25])
    return solids


def round_column(w, x, z, y0, y1, radius, color):
    """Fluted light on a half-round pilaster, joined to its backing wall."""
    for i in range(8):
        a, b = math.pi*(1-i/8), math.pi*(1-(i+1)/8)
        p, q = x+radius*math.cos(a), z+radius*math.sin(a)
        r, s = x+radius*math.cos(b), z+radius*math.sin(b)
        w.face([(p,y0,q), (r,y0,s), (r,y1,s), (p,y1,q)], color,
               gain=.85+.15*math.sin((a+b)/2))


def portico(w, h, color, pairs, ground):
    # Raised entablature and a paired order on the central span.
    c = w.w/2
    half = min(c*.88, 11.3)
    floor = ground+min((h-ground)*.49, 6.3)
    w.curtain(c-half, c+half, ground-.61, floor, .67 if pairs else .49, 2, 12, "526b74")
    for i in range(4):
        x = c-half+.6+i*(2*half-1.2)/3
        for k in ((-.34, .34) if pairs else (0,)):
            round_column(w, x+k, .77, ground-.85, floor, .27, color)
            w.box(x+k-.31, x+k+.31, floor-.27, floor, .46, 1.12, color)
    doors(w, c, ground, min(floor-.3, ground+3.6), 2.7, .72 if pairs else .69)
    landing(w, c, ground, half+.4, 1.5)
    w.box(c-half-.5, c+half+.5, floor, floor+.96, .19, 1.54, color)
    w.box(c-half-.8, c+half+.8, floor+.91, floor+1.13, .16, 1.76, color)


def attic(w, x, half, y, rise, z, depth, color, tile, deck):
    """Roof behind a pediment: two slopes running back over the deck."""
    for k in (-1, 1):
        w.aim([(x+k*half, y, z), (x, y+rise, z), (x, y+rise, z-depth), (x+k*half, y, z-depth)], tile)
        w.box(x+k*half-.05, x+k*half+.05, deck, y, z-depth, z, color)
    w.face([(x+half, deck, z-depth), (x-half, deck, z-depth), (x-half, y, z-depth), (x, y+rise, z-depth), (x+half, y, z-depth)], color, gain=.85)


def heritage(w, h, style, color):
    # Distinct parapets. The original collision polygon stays at the base.
    c = w.w/2
    if style == "myeongjin":
        w.box(.1, w.w-.1, -.5, h+5, .19, .81, color)
        for x in (.4, w.w-.4):
            w.box(x-.4, x+.4, -.5, h+5.38, .13, 1.05, "ae997d")
        for x in (c-.9,c+.9):
            w.pane(x-.66, x+.66, 1.5, h+3.7, .87, "302b25", glass)
            w.pane(x-.045, x+.045, 1.5, h+3.7, .94, "a78c67", metal)
        return
    # Chung-Ang main building, triple lancets in the taller central gable.
    for pos, rise in ((5, 1.7), (c, 3.1), (w.w-5, 1.7)):
        base = h-.26
        y = base+rise
        w.box(pos-4, pos+4, base-.8, y, .2, .53, color)
        w.face([(pos-4, y, .53), (pos+4, y, .53), (pos, y+1.21, .53)], color)
        attic(w, pos, 4, y, 1.21, .53, 6.2, color, "7d8078", h)
        w.box(pos-4, pos+4, base-.74, base-.5, .16, .67, "ac9e87")
        for x in (pos-1.35, pos, pos+1.35):
            v = y-.4
            w.pane(x-.44, x+.44, base-.34, v, .59, "31373a", glass)
            w.face([(x-.44, v, .59), (x+.44, v, .59), (x, v+.65, .59)], "303439", glass)
            w.pane(x-.044, x+.044, base-.34, v+.42, .64, "ac9779")



def arched_glass(w, x, lo, hi, width, z):
    """Recessed stone jambs with a glazed round head."""
    r = width/2
    y = hi-r
    w.pane(x-r,x+r,lo,y,z,GLASS,glass)
    for j in range(12):
        a, b = j*math.pi/12, (j+1)*math.pi/12
        w.face([(x,y,z), (x+r*math.cos(a), y+r*math.sin(a), z),
                (x+r*math.cos(b), y+r*math.sin(b), z)], GLASS, glass)
    for dx in (-r*.55,0,r*.55):
        w.pane(x+dx-.063,x+dx+.063,lo,y+math.sqrt(r*r-dx*dx),z+.05,JOINT,metal)
    for v in range(round(lo),int(y),2):
        w.pane(x-r,x+r,v,v+.135,z+.05,JOINT,metal)


def signature(w, s, color, h, c, ground):
    """Distinctive public-facing crowns and entrance bays. See references."""
    style = s["style"]
    if style == "sookmyung":
        for k in (-1,0,1):
            x = c+k*.397*w.w
            w.box(x-3.35,x+3.35,ground+5.8,h+1,.2,.59,color)
            if k:
                w.face([(x-3.35,h+1,.59),(x+3.35,h+1,.59),(x,h+4.15,.59)],color)
                attic(w, x, 3.35, h+1, 3.15, .59, 5, color, "76877a", h)
            else:
                w.box(x-2.45,x+2.45,h,h+5.1,-3.2,.59,color)
                w.box(x-2.6,x+2.6,h+5.1,h+5.3,-3.35,.72,COPING)
            arched_glass(w, x, ground+6.4, h+1, 3.42, .64)
        portico(w, h, color, False, ground)
        return True
    if style == "hufs":
        # Stepped colonnaded crown and pediment overlooking the main square.
        w.curtain(.34,w.w-.34,ground,h-.83,.41,12,12,"527373")
        for i in range(7):
            x = 1+(w.w-2)*i/6
            round_column(w, x, .73, ground, ground+10, .61, color)
            round_column(w, x, .73, h-10.3, h-2.55, .54, color)
        for z in (ground+10, h-10.6, h-2.55):
            w.box(.03,w.w-.03,z,z+1.25,.2,1.74,color)
            w.box(-.18,w.w+.18,z+1.25,z+1.57,.15,1.96,"b3ab9c")
        for n in range(4):
            round_column(w, c+(n-1.5)*3.01, .63, ground+11.4,h-10,.35,color)
        w.face([(0,ground+11.45,1.94),(w.w,ground+11.45,1.94),(c,ground+15.43,1.94)],color)
        w.box(-.18,w.w+.18,h-2.17,h+.33,.16,1.86,color)
        entrance(w, s, c, ground, h, 1.4, color)
        w.sign("한국외국어대학교",c,h-1.02,1.96,13.1,"246065",metal)
        return True
    if style == "sungshin":
        w.curtain(.45,w.w-.45,h*.42,h-1,.43,6,34,"80a3ad",3)
        for i in range(-10,11):
            x = c+i*2.1
            w.box(x-.061,x+.061,h,h+4.9,-.18,-.07,"757d81",metal)
        for t in (h+.3,h+4.7):
            w.box(c-21,c+21,t,t+.108,-.18,-.07,"767f84",metal)
        w.sign("성신여자대학교",c,h+2.59,.05,37.1,"f1ecdf",lamps)
    if style == "hanyang":
        w.curtain(.33,w.w-.33,ground+6.3,h-.51,.33,s["levels"],9,"66878e",3,True)
        w.box(.17,w.w-.17,h-1.44,h+.38,.21,.96,color)
        w.sign("한양대학교",c,h-.42,1.04,7.43,"33445a",metal)
    if style == "mjc":
        w.box(.14,c,h-3.8,h+.64,.26,.62,"5d6568")
        w.sign("MYONGJI COLLEGE",c*.5,h-1.28,.68,17.6,"dfd8bc",metal)
    if style == "knou":
        w.curtain(.3,w.w-.3,ground,h*.36,.36,2,21,"658390")
        for j in range(8):
            round_column(w, 1+j*(w.w-2)/7,.51,ground-1,h*.36,.31,color)
        w.box(0,w.w,h*.36,h*.36+.58,.13,1.04,color)
        w.box(0,w.w,h-2.1,h,.18,.74,color)
        w.sign("한국방송통신대학교",10,h-1.08,.8,14.7,"eee2d2",lamps)
    if style == "gothic":
        for n in range(9):
            x = (n+.5)*w.w/9
            w.pane(x-3,x+3,h*.67,h+.2,.21,color)
            arched_glass(w, x, h*.69,h-.21,4.7,.28)
        w.face([(c-5.3,h,.38),(c+5.3,h,.38),(c,h+3.74,.38)],color)
        attic(w, c, 5.3, h, 3.74, .38, 9, color, "5f6d66", h-.3)
    return False


def elevation(w, s):
    """Each entrance is tied to a particular directed edge in the survey."""
    style, h, color = s["style"], s["top"], s["color"]
    c, ground = w.w/2, s["grade"]
    if signature(w, s, color, h, c, ground):
        return
    if style == "hyungnam":
        # Six rounded piers and a saddle-shaped head at the west campus walk.
        w.curtain(.3, w.w-.3, 2.1, h-5.6, .34, 15, 12, "537977")
        for i in range(6):
            round_column(w, c+(i-2.5)*3, .66, 2.5, h-8.1, 1.14, "e6dfcb")
        for x in (1.8, w.w-1.8):
            round_column(w, x, .56, -2.1, h+.25, 1.92, color)
        w.box(2.1, w.w-2.1, h-5.8, h+.25, .24, .82, color)
        w.sign("숭 실 대 학 교", c, h-2.68, .87, 14.9, "2d4654", metal)
        w.curtain(4.1,w.w-4.1,ground-.51,.1,.34,1,11,"506970")
        w.box(4.05,w.w-4.05,.04,2.23,.26,1.27,color)
        w.sign("형남공학관",c,1.08,1.33,7.15,"393934",metal)
        return
    if style in ("myeongjin", "chungang"):
        heritage(w, h, style, color)
        entrance(w, s, c, ground, h, .95 if style == "myeongjin" else .4, color)
        return
    if style == "hwado":
        half = min(10, c-.6)
        w.curtain(c-half, c+half, 0, h*.72, .41, 5, 12, "567582")
        for i in range(5):
            x = c-half+i*half/2
            w.box(x-.3, x+.3, -.2, h*.72, .27, 1.24, color)
        for k in (-1, 1):
            x = c+k*(half+1.9)
            w.box(x-1.85, x+1.85, -.2, h+.08, .2, 1.37, color)
        w.box(c-half, c+half, h*.72, h+.08, .22, 1.4, color)
        w.face([(c-half-3.75,h,1.4), (c+half+3.75,h,1.4), (c,h+2.71,1.4)], color)
        attic(w, c, half+3.75, h, 2.71, 1.4, 6.6, color, "a9685a", h-.3)
        w.pane(c-1.83, c+1.83, h-4.3, h-1.4, 1.46, GLASS, glass)
        for j in range(12):
            a, b = j*math.pi/12, (j+1)*math.pi/12
            w.face([(c, h-1.4, 1.46), (c+1.83*math.cos(a), h-1.4+1.83*math.sin(a), 1.46),
                    (c+1.83*math.cos(b), h-1.4+1.83*math.sin(b), 1.46)], GLASS, glass)
        w.pane(c-.08,c+.08,h-4.3,h+.38,1.53,ALLOY,metal)
        entrance(w, s, c, ground, h, 1.32, color)
        return
    if style in ("sahmyook", "sanghuh", "skku"):
        if style != "sahmyook":
            entrance(w, s, c, ground, h, .5 if style == "sanghuh" else 1.25, color)
        w.curtain(.6, w.w-.6, s["base"], h-1.5, .32, s["levels"], round(w.w/2.4), "5e8086")
        step = {"sahmyook":4.6, "sanghuh":2.4, "skku":7.1}[style]
        n = max(2, round((w.w-2)/step))
        for j in range(n+1):
            x = 1+j*(w.w-2)/n
            if style == "sanghuh":
                w.box(x-.44, x+.44, 2.85, h-1.12, .33, 1.36, color)
            else:
                round_column(w, x, .6, s["base"], h-1, .56, color)
        w.box(-.3,w.w+.3,h-1.5,h,.09,2.8,color)
        w.box(-.38,w.w+.38,h-.17,h+.15,-.05,2.98,"847b72",metal)
        if style == "sahmyook":
            portico(w,h,color,True,ground)
            w.box(c-12.1,c+12.1,h,h+1.33,-.07,2.67,color)
        if style == "skku":
            w.box(c*.4,c*.4+6.3,.1,h+1.8,.32,1.45,color)
            w.sign("600주년기념관",c*.4+3.15,h-.45,1.54,5.86,"42474e",metal)
            for y in (8,11,14,17,20,23):
                for x in (c*.4+1.7,c*.4+4.6):
                    w.pane(x-.32,x+.32,y,y+.78,1.51,"3b4444",glass)
        return
    if style == "bukak":
        for x in (.13, w.w-2.74):
            w.box(x,x+2.6, s["base"], h+1, .05,.57,"ad826f")
        w.box(-.15,9,h,h+2,-.2,1.03,"c2b3a2")
        w.box(-.52,9.45,h+2,h+2.36,-.4,1.46,"c2b3a2")
        w.sign("북악관",4.45,h+1.1,1.12,4.56,"383837",metal)
        entrance(w, s, c, ground, h, .49, color)
        return
    if style in ("pillar", "hanyang"):
        portico(w,h,color,False,ground)
        return
    if style in ("river","gwanggaeto","glass","tower","plaza"):
        middle = c if style != "tower" else .62*w.w
        half = min(10.4,.21*w.w)
        w.box(middle-half-.5,middle+half+.5, s["base"],h+.6,.18,.42,JOINT)
        w.curtain(middle-half,middle+half, s["base"],h-.2,.47,s["levels"],round(half), "456876" if style == "glass" else "547980",2,True)
        if style in ("gwanggaeto","river"):
            w.box(middle-half-.46,middle+half+.46,h-2.93,h+.55,.59,1.31,"e5e0d7")
            w.sign(s["name"].split()[0],middle,h-1.21,1.39,min(half*1.83,10.6),"394651",metal)
        c=middle
    inset = 1.07 if style in ("river","gwanggaeto","glass","tower","plaza") else .49
    entrance(w, s, c, ground, h, .95 if style == "knou" else inset, color)


def doors(w, c, ground, door, hw, z):
    """Two double doors between side lights, with pulls and transom lights."""
    sill, head = ground+.3, ground+2.55
    w.pane(c-hw, c+hw, ground-.86, door, z, JOINT)
    leaf = 1.02
    parts = [(-hw, -2*leaf-.12), (-2*leaf, -leaf), (-leaf, 0), (0, leaf), (leaf, 2*leaf), (2*leaf+.12, hw)]
    if hw < 2.6:
        parts = parts[2:4]
    for a, b in parts:
        w.pane(c+a+.06, c+b-.06, sill+.12, head, z+.04, "3f5c66", glass, (.95, .95, .7, .7))
        if door-head > .7:
            w.pane(c+a+.06, c+b-.06, head+.14, door-.06, z+.04, "4b6872", glass, (.8, .8, .55, .55))
        w.pane(c+a, c+b, sill-.06, sill+.1, z+.05, "8d9290", metal)
    for a, _ in parts[1:]:
        w.pane(c+a-.05, c+a+.05, sill, door, z+.09, ALLOY, metal)
    w.pane(c-hw, c+hw, head, head+.12, z+.1, ALLOY, metal)
    for x in ((c-leaf-.1, c-leaf+.1, c+leaf-.1, c+leaf+.1) if hw >= 2.6 else (c-.1, c+.1)):
        w.box(x-.025, x+.025, sill+.7, sill+1.7, z+.12, z+.18, "d0d2cc", metal)


def landing(w, c, ground, hw, deep):
    """Granite landing and tread with the yellow warning strip for blind visitors."""
    sill = ground+.3
    for top, reach, more in ((sill, deep-.06, .5), (sill-.15, deep+.3, .85)):
        w.block(c-hw-more, c+hw+more, ground-.8, top, 0, reach, "a7a39a")
        w.pane(c-hw-more, c+hw+more, top-.05, top, reach+.012, "77736b")
    z = deep-.35
    w.face([(c-2, sill+.012, z), (c+2, sill+.012, z), (c+2, sill+.012, z-.3), (c-2, sill+.012, z-.3)], "b99a3c")


def entrance(w, s, c, ground, h, inset, color):
    """Lobby front: glazed side lights, a pair of double doors with pulls,
    transom lights, a deep canopy and two low treads."""
    hw = min(4.3, c-.71, w.w-c-.71)
    door = ground+min((h-ground)*.31, 4.1)
    sill = ground+.3
    z = inset
    doors(w, c, ground, door, hw, z)
    for x in (c-hw, c+hw):
        w.box(x-.24, x+.24, ground-1, door, .1, z+.26, color)
    deep = max(1.81, z+1.2)
    w.box(c-hw-.43, c+hw+.43, door+.1, door+.82, .08, deep, "474c4a", metal)
    w.box(c-hw-.51, c+hw+.51, door+.82, door+.93, .06, deep+.09, "b1ac9c", metal)
    w.pane(c-hw-.43, c+hw+.43, door+.1, door+.19, deep+.02, ALLOY, metal)
    for x in (c-hw*.74, c-hw*.25, c+hw*.25, c+hw*.74):
        w.box(x-.24, x+.24, door+.03, door+.11, deep-.6, deep-.32, "f1dcb4", lamps)
    landing(w, c, ground, hw, deep)
    last = s["name"].split()[-1]
    w.sign(last, c, door+.5, deep+.06, min(4.3, .49*len(last)), "ddd1b5", lamps)


def glazing(w, x0, x1, y0, y1, lites, transom, lit, blind):
    """Sashes on a continuous dark frame. The gaps between them are the frame."""
    shade = rand.uniform(.84, 1.08)
    color = "a9aaa1" if blind else rand.choice(("5b7a89", "61828e", "54717b"))
    batch = lamps if lit else glass
    top = y1-.06
    split = y0+(y1-y0)*.7 if transom else top
    dx = (x1-x0)/lites
    for i in range(lites):
        a, b = x0+i*dx+.055, x0+(i+1)*dx-.055
        w.pane(a, b, y0+.07, split, PANE+.05, color, batch, (shade*1.02, shade*1.02, shade*.78, shade*.78))
        if transom:
            w.pane(a, b, split+.09, top, PANE+.05, color, batch, (shade*.74, shade*.74, shade*.5, shade*.5))


FAMILY = {  # bay pitch, glazed share, window height share, sashes
    "lecture": (5.42, .9, .47, 4), "bukak": (5.42, .9, .47, 4), "plaza": (5.42, .9, .47, 4), "river": (5.42, .9, .47, 4),
    "myeongjin": (3.48, .5, .62, 2), "chungang": (3.48, .5, .62, 2), "gothic": (3.48, .5, .62, 2),
    "brick": (3.78, .66, .54, 2), "gwanggaeto": (3.78, .66, .5, 2), "hufs": (5.3, .88, .5, 2), "school": (3.78, .66, .54, 2),
}
STONE = ("myeongjin", "chungang", "gothic")


def blank_end(w, s, foot, crown):
    """Bugak Hall's narrow ends: two blank concrete slabs and a glazed slot."""
    h, color = s["top"], s["color"]
    c = w.w/2
    w.strip(foot, crown, SKIN, color)
    w.curtain(c-2.1, c+2.1, foot, h-1.4, SKIN+.02, s["levels"], 3, "3f5a62")
    for a, b in ((.1, c-2.1), (c+2.1, w.w-.1)):
        w.box(a, b, foot, h+.9, SKIN, SKIN+.42, color)
    for row in range(1, s["levels"]):
        y = row*(h-.7)/s["levels"]
        for a, b in ((.1, c-2.1), (c+2.1, w.w-.1)):
            w.pane(a, b, y-.02, y+.02, SKIN+.43, color, gain=.78)
        w.pane(1.1, 1.75, y+1.1, y+1.75, SKIN+.43, "394348", glass)


# Front rows that a curtain wall or arcade replaces: (from, to) as heights.
def covered(s):
    h, g = s["top"], s["grade"]
    return {"gothic": (h*.64, h), "sungshin": (h*.42, h), "hanyang": (g+6.3, h), "knou": (g-1, h*.36)}.get(s["style"], (h, h))


def shell(w, s, main, rich):
    """Masonry in front of the glass: spandrels, piers, sills, joints, plinth,
    parapet and coping. Every opening shows its own depth."""
    h, base, color, style = s["top"], s["base"], s["color"], s["style"]
    crown = h+1.02
    dark, pale = "8f897d", COPING
    whole = main and style in ("myeongjin", "hyungnam", "skku", "sahmyook", "sanghuh", "hufs")
    pitch, frac, share, lites = FAMILY.get(style, (4.48, .72, .54, 3))
    # Plinth of dressed granite with a sloped-looking lit top.
    foot = .62
    w.strip(base, foot, SKIN+.08, dark, gain=(.68, .68, .98, .98))
    w.ledge(foot, SKIN, SKIN+.08, dark, gain=1.12)
    for k in range(min(rich, 3, int((foot-base)/.6))):
        w.strip(foot-.6*(k+1), foot-.6*(k+1)+.03, SKIN+.09, "6a655c")
    # Coping over the parapet that the chunk draws behind this skin.
    w.strip(crown, crown+.13, SKIN+.1, pale)
    w.ledge(crown, SKIN, SKIN+.1, pale, gain=.5, up=False)
    w.ledge(crown+.13, -.3, SKIN+.1, pale, gain=1.08)
    a, b = w.ends(-.26)
    if b-a > (.1 if rich else 2.2):
        w.face([(b, h, -.26), (a, h, -.26), (a, crown+.13, -.26), (b, crown+.13, -.26)], color, gain=.86)
    if style == "bukak" and 12 < w.w < 30:
        blank_end(w, s, foot, crown)
        return
    if w.w < (3.3 if rich or style != "hufs" else 5) or whole:
        w.strip(foot, crown, SKIN, color, gain=(.86, .86, 1.04, 1.04))
        if whole:
            return
        for row in range(1, s["levels"]) if rich > 1 and w.w > 1 else ():
            w.strip(row*(h-.7)/s["levels"]-.02, row*(h-.7)/s["levels"]+.02, SKIN+.01, color, gain=.72)
        return
    dy = (h-.7)/s["levels"]
    bays = max(1, round((w.w-.81)/pitch))
    step = (w.w-.81)/bays
    r = step*frac/2
    if step < 2.4:
        lites = min(lites, 2)
    stone_wall, brick = style in STONE, style in ("brick", "knou")
    joint = "9a8b75" if stone_wall else None
    edge = "b9aa90" if stone_wall else "d2cbbd" if brick else pale
    prev = foot
    centres = [.405+step*(k+.5) for k in range(bays)]
    hide = covered(s) if main else (h, h)
    rows = [row for row in range(s["levels"]) if not (row*dy+(.23+share)*dy > hide[0]+.2 and row*dy+.23*dy < hide[1]-.2)]
    for row in rows:
        lo = max(row*dy+.23*dy, foot+.05)
        hi = row*dy+.23*dy+share*dy
        # Spandrel below this row, its shadowed soffit above the last row.
        w.strip(prev, lo, SKIN, color, gain=(.9, .9, 1.03, 1.03))
        if prev > foot:
            w.ledge(prev, PANE, SKIN, color, gain=.52, up=False)
        w.strip(lo, hi, PANE, FRAME, metal, gain=(.9, .9, .6, .6))
        w.ledge(lo, PANE, SKIN, color, gain=1.1)
        if rich > 0 and (main or row < 4 or row == rows[-1]):
            w.strip(lo-.13, lo, SKIN+.08, edge)
            w.ledge(lo, SKIN, SKIN+.08, edge, gain=1.1)
            w.ledge(lo-.13, SKIN, SKIN+.08, edge, gain=.55, up=False)
        if rich > 1:
            mid = (max(prev, lo-1.4)+lo)/2-.06
            w.strip(mid-.018, mid+.018, SKIN+.02, joint or color, gain=1 if joint else .74)
        if (brick or stone_wall) and rich > 0:
            # Soldier course or flat arch carried on the window heads.
            w.strip(hi, hi+.24, SKIN+.022, edge if stone_wall else color, gain=1 if stone_wall else .78)
        for k, x in enumerate(centres):
            glazing(w, x-r, x+r, lo, hi, lites, rich > 1 and (main or stone_wall or row < 2), rand.random() < .094, rand.random() < .13)
            if rich > 2 and (main or stone_wall):
                for q in ((-r*.33, r*.33) if stone_wall else (-r-.03, r+.03)):
                    y = lo-.13 if rich > 0 else lo
                    w.pane(x+q-.016, x+q+.016, max(prev, y-1.3), y, SKIN+.02, joint or color, gain=1 if joint else .74)
        prev = hi
    w.strip(prev, crown, SKIN, color, gain=(.92, .92, 1.05, 1.05))
    if rows:
        w.ledge(prev, PANE, SKIN, color, gain=.52, up=False)
    if rich > 0 and not (main and style in ("mjc", "hanyang")):
        w.strip(h-.3, h-.08, SKIN+.09, edge)
        w.ledge(h-.08, SKIN, SKIN+.09, edge, gain=1.1)
        w.ledge(h-.3, SKIN, SKIN+.09, edge, gain=.55, up=False)
    # Piers run the full height a finger in front of the spandrels.
    z = SKIN+.03
    lo, hi = foot, prev
    left = 0
    for x in centres+[None]:
        right = x-r if x is not None else None
        e0, e1 = w.ends(z)
        a = e0 if left == 0 else left
        b = right if right is not None else e1
        w.pane(a, b, lo, hi, z, color, gain=(.9, .9, 1.02, 1.02))
        if right is not None:
            w.face([(right, lo, z), (right, lo, PANE), (right, hi, PANE), (right, hi, z)], color, gain=.7)
        if left:
            w.face([(left, lo, PANE), (left, lo, z), (left, hi, z), (left, hi, PANE)], color, gain=.94)
        if stone_wall and rich > 0:
            for row in range(s["levels"]):
                for q in (.42, .6, .78):
                    y = (row+q)*dy
                    if y > lo and y < hi:
                        w.pane(a, b, y, y+.03, z+.02, joint)
        elif brick and rich > 0:
            for row in range(s["levels"]):
                w.pane(a, b, (row+.5)*dy, (row+.5)*dy+.13, z+.02, color, gain=.8)
        if x is not None:
            left = x+r
    # Rainwater goods near the ends of the plain elevations.
    if rich > 0 and not main and w.w > 9:
        for x in ((.62,) if w.w < 24 else (.62, w.w-.62)):
            w.box(x-.2, x+.2, h-.95, h-.42, SKIN+.03, SKIN+.36, "8b8f8e", metal)
            for y0, y1, u, v, zz, g in ((base, h-.9, x-.07, x+.07, SKIN+.2, 1),):
                w.pane(u, v, y0, y1, zz, "8b8f8e", metal, g)
                w.face([(v, y0, zz), (v, y0, SKIN), (v, y1, SKIN), (v, y1, zz)], "8b8f8e", metal, .8)
                w.face([(u, y0, SKIN), (u, y0, zz), (u, y1, zz), (u, y1, SKIN)], "8b8f8e", metal, .9)
    if main:
        front_order(w.shift(LIFT), s, bays, step)


def front_order(w, s, bays, step):
    """Shade fins, pilasters and cornice of the public front."""
    h, color, style = s["top"], s["color"], s["style"]
    if w.w < 8:
        return
    if style in ("school", "mjc", "lecture", "brick", "knou", "hanyang", "pillar", "tower"):
        w.box(-.16, w.w+.16, h-.34, h+.1, -.17, .6, color)
        for i in range(1, bays):
            x = .405+step*i
            if style in ("brick", "knou"):
                if i%3 == 0:
                    w.box(x-.24, x+.24, s["base"], h-.31, 0, .3, color)
            elif i%2 == 0:
                w.box(x-.13, x+.13, .62, h-.34, 0, .3, color)
    if style in ("myeongjin", "chungang"):
        w.box(0, w.w, h-.36, h+.12, -.13, .5, "b9aa90")
    if style == "gwanggaeto" and w.w > 14:
        for j in range(1, bays, 3):
            x = .405+step*j
            w.box(x-.24, x+.24, s["base"], h+.63, 0, .42, color)


def spot(x, z, turn):
    a = math.radians(turn)
    return Wall((x, z), (x+math.cos(a), z+math.sin(a)))


def ring(f, r, n):
    return [(r*math.cos(2*math.pi*i/n), r*math.sin(2*math.pi*i/n)) for i in range(n)]


def drum(f, r, y0, y1, n, color, batch=None, r1=None):
    """Open cylinder or cone frustum standing at the frame origin."""
    r1 = r if r1 is None else r1
    p, q = ring(f, r, n), ring(f, r1, n)
    for i in range(n):
        j = (i+1)%n
        a = [(p[i][0], y0, p[i][1]), (p[j][0], y0, p[j][1]), (q[j][0], y1, q[j][1]), (q[i][0], y1, q[i][1])]
        f.face(a[::-1], color, batch, .82+.2*math.cos(2*math.pi*(i+.5)/n-.9))


def disc(f, r, y, n, color, batch=None):
    f.aim([(x, y, z) for x, z in ring(f, r, n)], color, batch)


def roof_item(kind, args, h, color):
    """Small kit of the things that stand on Korean campus roofs."""
    y = h+.1
    f = spot(args[0], args[1], 0)
    if kind == "patch":
        w, d, turn, tone = args[2:]
        f = spot(args[0], args[1], turn)
        f.aim([(-w/2, y+.13, -d/2), (w/2, y+.13, -d/2), (w/2, y+.13, d/2), (-w/2, y+.13, d/2)], tone, gain=(.96, 1.03, 1, .93))
    elif kind == "hut":
        w, d, t, turn = args[2:]
        f = spot(args[0], args[1], turn)
        f.block(-w/2, w/2, h, y+t, -d/2, d/2, color)
        f.block(-w/2-.14, w/2+.14, y+t, y+t+.22, -d/2-.14, d/2+.14, COPING)
        f.aim([(-w/2+.25, y+t+.235, -d/2+.25), (w/2-.25, y+t+.235, -d/2+.25), (w/2-.25, y+t+.235, d/2-.25), (-w/2+.25, y+t+.235, d/2-.25)], "7f7d74")
        z = d/2+.02
        f.pane(-w/2+.5, -w/2+1.55, y, y+2.1, z, "5f6769", metal)
        f.pane(-w/2+.58, -w/2+1.47, y+.05, y+2.02, z+.02, "7d8586", metal)
        if w > 4:
            f.pane(-w/2+2.3, w/2-.6, y+1, y+t-.4, z, "3c4344", metal)
            for i in range(4):
                v = y+1.1+i*(t-1.5)/4
                f.pane(-w/2+2.3, w/2-.6, v, v+.12, z+.03, "8a9090", metal)
    elif kind == "tank":     # round cooling tower with its fan stack
        r = args[2]
        drum(f, r, h, y+.45, 10, "8b8d88", metal)
        drum(f, r*1.02, y+.45, y+r*1.15, 10, "d3d4ce", r1=r)
        drum(f, r, y+r*1.15, y+r*1.5, 10, "dedfd9", r1=r*.62)
        disc(f, r*.62, y+r*1.5-.03, 10, "343a3c", metal)
    elif kind == "ring":     # round stair well with a glazed or open head
        r = args[2]
        drum(f, r, h, y+1.9, 14, color)
        disc(f, r*1.05, y+1.9, 14, COPING)
        disc(f, r*.72, y+1.93, 14, "3b4a50", glass)
    elif kind == "units":    # a rack of air conditioner condensers
        n, turn = args[2:]
        f = spot(args[0], args[1], turn)
        f.block(-n*.62, n*.62, h, y+.12, -.55, .55, "77787a", metal)
        for i in range(n):
            x = (i-(n-1)/2)*1.2
            f.block(x-.5, x+.5, y+.12, y+1.55, -.4, .4, "cfd0ca", metal)
            f.aim([(x+a*.36, y+1.565, b*.32) for a, b in ((-1,-.4),(-.4,-1),(.4,-1),(1,-.4),(1,.4),(.4,1),(-.4,1),(-1,.4))], "3d4346", metal)
    elif kind == "vent":     # louvred air house
        w, d, turn = args[2:]
        f = spot(args[0], args[1], turn)
        f.block(-w/2, w/2, h, y+1.1, -d/2, d/2, "8f9088")
        f.block(-w/2-.1, w/2+.1, y+1.1, y+1.25, -d/2-.1, d/2+.1, "c3c1b7")
    elif kind == "rooflight":
        w, d, turn = args[2:]
        f = spot(args[0], args[1], turn)
        if w < d:
            f, w, d = spot(args[0], args[1], turn+90), d, w
        f.block(-w/2, w/2, h, y+.5, -d/2, d/2, COPING)
        n = max(3, round(w/2.6))
        rise = min(1.2, d*.28)
        for i in range(n):
            a, b = -w/2+.12+i*(w-.24)/n, -w/2+.12+(i+1)*(w-.24)/n-.1
            for k in (-1, 1):
                f.aim([(a, y+.52, k*(d/2-.12)), (b, y+.52, k*(d/2-.12)), (b, y+.52+rise, 0), (a, y+.52+rise, 0)], "47606a", glass, rand.uniform(.85, 1.1))
        for k in (-1, 1):
            x = k*(w/2-.12)
            f.face([(x, y+.5, k*(d/2-.12)), (x, y+.5, -k*(d/2-.12)), (x, y+.52+rise, 0)], "9aa0a0", metal)
        f.block(-w/2+.1, w/2-.1, y+.5+rise-.08, y+.58+rise, -.09, .09, ALLOY, metal)
    elif kind == "pergola":
        w, d, turn = args[2:]
        f = spot(args[0], args[1], turn)
        for i in range(5):
            z = -d/2+i*d/4
            f.block(-w/2, w/2, y+2.4, y+2.62, z-.1, z+.1, "d4d5d1", metal)
        for i in range(4):
            x = -w/2+.4+i*(w-.8)/3
            f.block(x-.09, x+.09, y+2.62, y+2.76, -d/2, d/2, "c4c6c2", metal)
            for z in (-d/2, d/2):
                f.block(x-.1, x+.1, h, y+2.4, z-.1, z+.1, "c4c6c2", metal)
    elif kind in ("gable", "pitched", "hip", "vault"):
        roof_form(kind, args, h, color)
    elif kind == "rotunda":  # round tower with a colonnaded lantern
        r, t = args[2:]
        n = 24
        drum(f, r, h, y+t, n, color)
        for k in range(n):
            a = 2*math.pi*(k+.5)/n
            q = spot(args[0]+math.sin(a)*r*.9914, args[1]+math.cos(a)*r*.9914, -math.degrees(a))
            q.pane(-.82, .82, y+1.4, y+t-1.3, .03, FRAME, metal)
            for m in (-.4, .4):
                q.pane(m-.34, m+.34, y+1.48, y+t-1.38, .05, "54717b", glass, (1, 1, .7, .7))
        for top, k in ((y+t, .55), (y+1.1, .3)):
            drum(f, r+k, top-.35, top+.2, n, COPING)
            disc(f, r+k, top+.2, n, COPING) if k > .5 else None
        drum(f, r*.72, y+t+.2, y+t+2.6, n, color)
        drum(f, r*.8, y+t+2.6, y+t+5.4, n, "cfc6ae", r1=.35)
        f.block(-.1, .1, y+t+5.2, y+t+7.2, -.1, .1, ALLOY, metal)
    elif kind == "fan":      # half-round auditorium under a dark low roof
        r, tone = args[2:]
        pts = [(r*math.cos(a), r*math.sin(a)) for a in (math.radians(186+168*i/14) for i in range(15))]
        f.aim([(x, y+.05, z) for x, z in pts], tone)
        for (a, b), (c, d) in zip(pts, pts[1:]):
            f.aim([(a, y+1.1, b), (c, y+1.1, d), (0, y+3, -2)], tone, gain=rand.uniform(.92, 1.08))
            f.face([(a, h, b), (c, h, d), (c, y+1.1, d), (a, y+1.1, b)], color, gain=.9)
        f.face([(pts[0][0], h, pts[0][1]), (pts[0][0], y+1.1, pts[0][1]), (0, y+3, -2), (pts[-1][0], y+1.1, pts[-1][1]), (pts[-1][0], h, pts[-1][1])], color, gain=.95)


def roof_form(kind, args, h, color):
    """Standing-seam roofs. gable, hip and vault stand inside the parapet on a
    low upstand; pitched is a whole roof whose eaves ride over the parapet."""
    length, wide, turn, rise, tone = args[2:]
    f = spot(args[0], args[1], turn)
    whole = kind == "pitched"
    y = h+(1.18 if whole else .75)
    a, b = length/2, wide/2
    over = .38
    top = y+rise
    in_ = b*.8 if kind == "hip" else 0
    section = [(-b-over, y-over*rise/b), (0, top), (b+over, y-over*rise/b)]
    if kind == "vault":
        section = [(-b*math.cos(math.pi*i/8), y+rise*math.sin(math.pi*i/8)) for i in range(9)]
    if not whole:
        for zz, k in ((b-.25, 1), (-b+.25, -1)):
            pts = [(-a+.25, h, zz), (a-.25, h, zz), (a-.25, y, zz), (-a+.25, y, zz)]
            f.face(pts if k > 0 else pts[::-1], color, gain=.8)
    ax = a+(over if kind in ("gable", "pitched") else 0)
    for (z0, y0), (z1, y1) in zip(section, section[1:]):
        e0 = ax-in_*(1 if z0 == 0 else 0)
        e1 = ax-in_*(1 if z1 == 0 else 0)
        f.aim([(-e0, y0, z0), (e0, y0, z0), (e1, y1, z1), (-e1, y1, z1)], tone, gain=1 if z1 <= .01 else .93)
        n = 0 if kind == "vault" else round(2*ax/1.5)
        for i in range(1, n):
            x = -ax+2*ax*i/n
            ya, za, yb, zb = y0, z0, y1, z1
            if kind == "hip" and abs(x) > ax-in_:       # stop the seam on the hip
                t = (ax-abs(x))/in_
                if z1 == 0:
                    yb, zb = y0+(y1-y0)*t, z0+(z1-z0)*t
                else:
                    ya, za = y1+(y0-y1)*t, z1+(z0-z1)*t
            f.aim([(x-.045, ya+.035, za), (x+.045, ya+.035, za), (x+.045, yb+.035, zb), (x-.045, yb+.035, zb)], tone, gain=1.17)
    for k in (-1, 1):
        x = k*ax
        if kind == "hip":
            f.aim([(x, section[0][1], -b-over), (x, section[0][1], b+over), (k*(ax-in_), top, 0)], tone, gain=.97)
            f.face([(k*(a-.25), h, k*(b-.25)), (k*(a-.25), h, -k*(b-.25)), (k*(a-.25), y, -k*(b-.25)), (k*(a-.25), y, k*(b-.25))], color, gain=.8)
            continue
        g = k*(a-.02)
        pts = [(g, v, z) for z, v in (section if kind == "vault" else [(-b, y), (0, top-.02), (b, y)])]
        pts = [(g, h if not whole else y-.3, -b)]+pts+[(g, h if not whole else y-.3, b)]
        f.face(pts if k < 0 else pts[::-1], color, gain=.93)
        if kind != "vault":                             # verge boards
            for (z0, y0), (z1, y1) in zip(section, section[1:]):
                q = [(x, y0-.24, z0), (x, y1-.24, z1), (x, y1+.03, z1), (x, y0+.03, z0)]
                f.face(q if k < 0 else q[::-1], COPING, gain=.95)
    if kind != "vault":
        ye = section[0][1]
        for k in (-1, 1):
            f.block(-ax, ax, ye-.17, ye+.02, k*(b+over)-.02 if k > 0 else -b-over-.14, b+over+.14 if k > 0 else -b-over+.02, "7f8584", metal)
        f.block(-ax+in_, ax-in_, top-.06, top+.1, -.17, .17, tone)
        if whole:
            for k in (-1, 1):                           # closed soffit over the parapet
                pts = [(-ax, ye-.03, k*(b+over)), (ax, ye-.03, k*(b+over)), (ax, ye-.03, k*(b-.4)), (-ax, ye-.03, k*(b-.4))]
                f.face(pts if k < 0 else pts[::-1], COPING, gain=.6)


def roof(s, pts):
    look = ROOFS[s["id"]]
    h, color = s["top"], s["color"]
    f = Wall()
    f.aim([(x, h+.1, z) for x, z in pts], look["deck"])
    core = plant_room(s)
    if core:
        x, z, size = core
        # Clad the plant room that the chunk already stands on the deck.
        k = size/2+.07
        f = spot(x, z, 0)
        f.block(-k, k, h, h+3.12, -k, k, color)
        f.block(-k-.15, k+.15, h+3.12, h+3.38, -k-.15, k+.15, COPING)
        f.aim([(-k+.2, h+3.395, -k+.2), (k-.2, h+3.395, -k+.2), (k-.2, h+3.395, k-.2), (-k+.2, h+3.395, k-.2)], look["deck"], gain=.92)
        for q in range(4):
            g = spot(x+k*math.sin(q*math.pi/2), z+k*math.cos(q*math.pi/2), -90*q)
            g.pane(-k+.8, -k+1.75, h+.1, h+2.2, .03, "6d7577", metal)
            g.pane(-k+2.6, k-.9, h+1.1, h+2.6, .03, "3c4344", metal)
            for i in range(4):
                g.pane(-k+2.6, k-.9, h+1.2+i*.36, h+1.33+i*.36, .06, "8a9090", metal)
    for kind, *args in look["items"]:
        fits(s["id"], kind, args, pts, core)
        roof_item(kind, args, h, color)


def inside(x, z, p):
    hit = False
    for (a, b), (c, d) in zip(p, p[1:]+p[:1]):
        if (b > z) != (d > z) and x < (c-a)*(z-b)/(d-b)+a:
            hit = not hit
    return hit


def fits(slug, kind, args, pts, core):
    """Refuse a roof item that hangs over the wall or cuts the plant room."""
    if kind in ("fan", "pitched"):
        return
    x, z = args[:2]
    if kind in ("tank", "ring", "rotunda"):
        w, d, turn = args[2]*1.42, args[2]*1.42, 0
    elif kind == "units":
        w, d, turn = args[2]*1.24, 1.1, args[3]
    else:
        w, d, turn = args[2], args[3], args[4] if kind in ("patch", "vent", "rooflight", "pergola", "gable", "hip", "vault") else args[5]
    f = spot(x, z, turn)
    grid = [f.p(w*(i/8-.5), 0, d*(j/4-.5)) for i in range(9) for j in range(5)]
    for a, _, b in grid:
        if not inside(a, b, pts):
            print("OUTSIDE", slug, kind, args, round(a, 1), round(b, 1))
            break
    if kind != "patch" and core and any(abs(a-core[0]) < core[2]/2+.1 and abs(b-core[1]) < core[2]/2+.1 for a, _, b in grid):
        print("PLANT ROOM", slug, kind, args, "core", [round(v, 1) for v in core])


def plant_room(s):
    """Where src/chunk-worker.js raises its 3 m core: mean of the corners."""
    p = s["pts"]
    x, z = (sum(v[i] for v in p)/len(p) for i in (0, 1))
    m = min(max(v[i] for v in p)-min(v[i] for v in p) for i in (0, 1))
    gap = 1e9
    for (a, b), (c, d) in zip(p, p[1:]+p[:1]):
        t = max(0, min(1, ((x-a)*(c-a)+(z-b)*(d-b))/((c-a)**2+(d-b)**2)))
        gap = min(gap, math.hypot(x-a-t*(c-a), z-b-t*(d-b)))
    return (x, z, .22*m) if inside(x, z, p) and gap >= .16*m and s["h"] >= 12 else None


def hongik_roof(f):
    """Bridge deck as the satellite shows it: parapets, a planted strip with
    timber squares, a dark court on the tall end block and plant."""
    y = 59.7
    f.pane(-55, 39.8, y+.02, y+.03, 1.8, SAND)
    f.aim([(-55, y+.05, 2.2), (39.6, y+.05, 2.2), (39.6, y+.05, 23.4), (-55, y+.05, 23.4)], "8d8778")
    for z in (2.05, 23.75):
        f.block(-55, 39.8, y, y+1.05, z-.14, z+.14, SAND)
    for i in range(6):
        x = -50+i*14.4
        f.block(x, x+9.6, y, y+.55, 10, 15.4, "a59c8a")
        f.aim([(x+.3, y+.57, 10.3), (x+9.3, y+.57, 10.3), (x+9.3, y+.57, 15.1), (x+.3, y+.57, 15.1)], ("6d7c55", "7f8a5e")[i%2])
        f.aim([(x+10, y+.08, 9.4), (x+14, y+.08, 9.4), (x+14, y+.08, 16), (x+10, y+.08, 16)], "8a6a4f")
        f.block(x+2, x+7.6, y, y+.45, 17.6, 18.1, "7c5a40")
    for args in ((-49, 7, 7, 0), (24, 6.4, 8, 0)):
        roof_item("units", args, y, SAND)
    roof_item("hut", (33.8, 16, 7, 9, 3.2, 0), y, SAND)
    roof_item("hut", (-21.2, -27.8, 11, 6, 2.6, 0), 64.8, SAND)
    roof_item("rooflight", (-36, -14, 22, 6, 0), y, SAND)
    f.aim([(39.9, 63.05, 3.5), (44, 63.05, 3.5), (44, 63.05, 23.9), (39.9, 63.05, 23.9)], "8d8778")


def facade(s, rich):
    """Dress the existing measured building in place. Keep its collision, body,
    shape, ID and HLOD. Only Hongmun Hall is a new solid with a clear opening.
    """
    pts = [tuple(p) for p in s["pts"]]
    n = len(pts)
    front = {pts[s["front"]], pts[(s["front"]+1)%n]}
    edges = list(zip(pts, pts[1:]+pts[:1]))
    if sum(x*v-z*u for (x,z),(u,v) in edges) > 0:
        pts.reverse()
    pts = [p for i, p in enumerate(pts) if p != pts[i-1]]
    walls = [Wall(a, b) for a, b in zip(pts, pts[1:]+pts[:1])]
    for i, w in enumerate(walls):
        w.corner(walls[i-1], walls[(i+1)%len(walls)])
    roof(s, pts)
    for a, b, w in zip(pts, pts[1:]+pts[:1], walls):
        main = {a, b} == front
        shell(w, s, main, rich)
        if main:
            elevation(w.shift(.08 if s["style"] == "sanghuh" else LIFT), s)   # the canopy stays inside radius r
    return []


def triangles():
    return sum(len(f)-2 for b in (stone, metal, glass, lamps) for f in b.f)


def main():
    global stone, metal, glass, lamps, rand
    metadata = []
    for site in SITES:
        slug = site["id"]
        site = {**site, **LOOK.get(slug, {})}
        # Optional work (sills, joints, transoms) steps down on wide plans, so
        # one building stays under its share of the street's triangle budget.
        coll = []
        for rich in (3, 2, 1, 0) if slug not in KEEP else ():
            bpy.ops.wm.read_factory_settings(use_empty=True)
            rand = random.Random(slug)
            stone = Batch("Cladding", .79, .025)
            metal = Batch("Mullions", .42, .41)
            glass = Batch("LowE", .23, .36)
            lamps = Batch("EveningGlow", .46, .14, True)
            coll = hongik() if slug == "hongik" else facade(site, rich)
            if triangles() <= LIMIT[slug] or slug == "hongik":
                break
        stem = "campus-city-" + slug
        if slug not in KEEP:
            print(stem, "detail", rich, "triangles", triangles(), "of", LIMIT[slug])
            for batch in (stone, metal, glass, lamps):
                batch.emit()
            bpy.ops.export_scene.gltf(
                filepath=str(DEST / (stem + ".glb")), export_format="GLB",
                export_yup=True, export_apply=True, export_normals=True,
                export_attributes=True, export_texcoords=False,
                export_lights=False, export_cameras=False, export_animations=False)
        kx = 111320 * math.cos(math.radians(37.5665))
        metadata.append(dict(
            id=stem, name=site["name"], en=site["en"], gu=site["gu"],
            lat=round(37.5665-site["z"]/110950, 9),
            lon=round(126.978+site["x"]/kx, 9), h=site["h"], r=site["r"],
            glb="models/heroes/"+stem+".glb", ry=site.get("ry", 0),
            coll=coll, demY=site["demY"], approxDims=True, approxFacade=True,
            source=f'{site["ck"]} #{site["bi"]}, OSM {site["source"]} (2026-12-14)'))
    if ARGS:
        Path(ARGS[0]).write_text(json.dumps(metadata, ensure_ascii=False, indent=2)+"\n")


if __name__ == "__main__":
    main()
