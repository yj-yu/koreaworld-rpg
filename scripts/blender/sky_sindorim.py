"""Sindorim from the rail platforms and the street. See sky_sindorim.md.

From repo root:
blender -b -t 1 --python-exit-code 1 -P scripts/blender/sky_sindorim.py
Pass -- /path/to/output to preview without replacing the shipped files.
"""
import json
import math
from pathlib import Path
import random
import struct
import subprocess
import sys

import bpy

ROOT = Path(__file__).resolve().parents[2]
OUTPUT = Path(sys.argv[sys.argv.index("--")+1]) if "--" in sys.argv else ROOT / "public/models/heroes"
FONT = "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc"
SCALE = 160
GLASS, FRAME, LIGHT = range(3)
IVORY = "ede9df"
BRASS = "b48a68"
TRIM = "bac6c9"
JOINT = "1c3142"
SHADE = "475460"


def survey(site, key, number, count):
    """Use the same binary decoder as the game and the same hero origin."""
    js = """
    import {readFileSync} from "node:fs";
    import {decodeChunk} from "./src/chunk-decode.js";
    const [file, index] = process.argv.slice(1);
    const {pts} = decodeChunk(readFileSync(file)).buildings[+index];
    console.log(JSON.stringify(Array.from(pts)));
    """
    points = json.loads(subprocess.check_output(
        ["node", "--input-type=module", "-e", js, "public/chunks/c_"+key+".bin", str(number)], cwd=ROOT))
    origin = json.loads((ROOT/"public/chunks/manifest.json").read_text())["origin"]
    x = (site["lon"]-origin["lon"])*origin["kx"]
    z = (origin["lat"]-site["lat"])*origin["kz"]
    assert len(points) == count*2, "Survey changed, recheck podium and tower seams"
    return [(round(u-x, 1), round(v-z, 1)) for u, v in zip(points[::2], points[1::2])]


def linear(color):
    return tuple(round(255*(int(color[i:i+2], 16)/255)**2.2) for i in (0, 2, 4))


class Batch:
    """One Blender mesh per surface. Blender tessellates caps and lettering."""
    def __init__(self, name, rough, metallic, glow=None):
        self.name, self.rough, self.metallic, self.glow = name, rough, metallic, glow
        self.vertices, self.faces, self.colors = [], [], []

    def face(self, vertices, color):
        start = len(self.vertices)
        self.vertices.extend((x, -z, y) for x, y, z in vertices)
        self.faces.append(tuple(range(start, len(self.vertices))))
        if isinstance(color, str):
            self.colors.extend([linear(color)]*len(vertices))
        else:
            self.colors.extend(map(linear, color))

    def bake(self):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.update()
        mesh.calc_loop_triangles()
        obj = bpy.data.objects.new(self.name, mesh)
        bpy.context.collection.objects.link(obj)
        # Position, normal and RGB need 8, 4 and 4 bytes with glTF alignment.
        # Preserve the perimeter edge pairs at +4.8 for the legacy seam check.
        positions, normals, colors = bytearray(), bytearray(), bytearray()
        unique, xyz, indices = {}, [], []
        for face in mesh.polygons:
            n = face.normal
            normal = tuple(round(v*127) for v in (n.x, n.z, -n.y))
            if not any(normal):
                continue
            for i in face.vertices:
                x, z, y = mesh.vertices[i].co
                p = tuple(round(v*SCALE) for v in (x, y, -z))
                key = (p, normal, self.colors[i])
                if key not in unique:
                    unique[key] = len(xyz)
                    xyz.append(p)
                    positions.extend(struct.pack("<hhhxx", *p))
                    normals.extend(struct.pack("<bbbx", *normal))
                    colors.extend(struct.pack("<BBBx", *self.colors[i]))
                indices.append(unique[key])
        # Input is intentionally unshared so each Blender corner has a fixed
        # material, tint and face normal before the quantized vertices are welded.
        assert len(indices) == len(self.vertices), "Degenerate input face"
        triangles = bytearray()
        for tri in mesh.loop_triangles:
            a, b, c = (indices[i] for i in tri.vertices)
            if len({a, b, c}) == 3:
                triangles.extend(struct.pack("<HHH", a, b, c))
        return positions, normals, colors, xyz, triangles


def export(site):
    """Small static GLB using the existing 1/160 m decoder contract.

    Unlike a general-purpose exporter this keeps both the precise collision
    elevations and the paired skirt samples, without requiring Meshopt at load.
    """
    doc = dict(asset={"version": "2.0", "generator": "Blender Sindorim"},
               extensionsUsed=["KHR_mesh_quantization"], extensionsRequired=["KHR_mesh_quantization"],
               scenes=[{"nodes": [0, 1, 2]}], scene=0, nodes=[], meshes=[], materials=[],
               accessors=[], bufferViews=[])
    binary = bytearray()

    def view(data, target, **extra):
        doc["bufferViews"].append(dict(buffer=0, byteOffset=len(binary), byteLength=len(data),
                                       target=target, **extra))
        binary.extend(data)
        binary.extend(bytes(-len(binary) % 4))
        return len(doc["bufferViews"])-1

    def attr(buf, offset, dtype, n, kind="VEC3", **extra):
        doc["accessors"].append(dict(bufferView=buf, byteOffset=offset,
                                     componentType=dtype, count=n, type=kind, **extra))
        return len(doc["accessors"])-1

    for i, batch in enumerate(batches):
        pos, normal, rgb, coords, idx = batch.bake()
        n = len(coords)
        print(site["id"], batch.name, n, "vertices", len(idx)//6, "triangles")
        # Separate attribute streams so repeated facade normals and colours
        # compress independently of the vertex positions on the wire.
        attributes = dict(POSITION=attr(view(pos, 34962, byteStride=8), 0, 5122, n,
                                        min=list(map(min, zip(*coords))), max=list(map(max, zip(*coords)))),
                          NORMAL=attr(view(normal, 34962, byteStride=4), 0, 5120, n, normalized=True),
                          COLOR_0=attr(view(rgb, 34962, byteStride=4), 0, 5121, n, normalized=True))
        ix = attr(view(idx, 34963), 0, 5123, len(idx)//2, "SCALAR")
        doc["meshes"].append(dict(primitives=[dict(attributes=attributes, indices=ix, material=i)]))
        mat = dict(name=batch.name,
                   pbrMetallicRoughness=dict(metallicFactor=batch.metallic, roughnessFactor=batch.rough))
        if batch.glow:
            mat["emissiveFactor"] = batch.glow
        doc["materials"].append(mat)
        doc["nodes"].append(dict(name=site["id"]+"-"+batch.name, mesh=i, scale=[1/SCALE]*3))
    doc["buffers"] = [dict(byteLength=len(binary))]
    metadata = json.dumps(doc, separators=(",", ":")).encode()
    metadata += b" "*(-len(metadata) % 4)
    header = struct.pack("<4sIII4s", b"glTF", 2, 28+len(metadata)+len(binary), len(metadata), b"JSON")
    blob = header+metadata+struct.pack("<I4s", len(binary), b"BIN\0")+binary
    (OUTPUT/site["id"]).with_suffix(".glb").write_bytes(blob)


class Facade:
    """A clockwise survey edge. Shared mitres keep curves and reveals joined."""
    def __init__(self, a, b):
        self.a, self.b = a, b
        self.w = math.dist(a, b)
        self.n = ((b[1]-a[1])/self.w, (a[0]-b[0])/self.w)
        self.nl = self.nr = self.n

    def p(self, x, y, d):
        k = x/self.w
        u = (1-k)*(self.a[0]+self.nl[0]*d)+k*(self.b[0]+self.nr[0]*d)
        v = (1-k)*(self.a[1]+self.nl[1]*d)+k*(self.b[1]+self.nr[1]*d)
        return u, y, v

    def face(self, vertices, color, mat=FRAME):
        batches[mat].face([self.p(*q) for q in vertices], color)

    def pane(self, l, r, b, t, d, color, mat=FRAME, top=None):
        self.face([(l, b, d), (l, t, d), (r, t, d), (r, b, d)],
                  (color, top, top, color) if top else color, mat)

    def band(self, y, t, d, color, mat=FRAME, top=None):
        self.pane(0, self.w, y, t, d, color, mat, top)

    def ledge(self, l, r, b, t, inner, outer, color, ends=False, light=False):
        self.pane(l, r, b, t, outer, color)
        self.face([(l, t, inner), (r, t, inner), (r, t, outer), (l, t, outer)], TRIM)
        self.face([(l, b, outer), (r, b, outer), (r, b, inner), (l, b, inner)], "8c7162")
        if ends:
            self.face([(l, b, inner), (l, t, inner), (l, t, outer), (l, b, outer)], SHADE)
            self.face([(r, b, outer), (r, t, outer), (r, t, inner), (r, b, inner)], SHADE)
        if light:
            self.pane(l, r, b+.04, b+.22, outer+.03, "d3b98e", LIGHT)

    def fins(self, b, t, pitch, d, color, half=.054):
        n = max(1, round(self.w/pitch))
        for j in range(n):
            u = (j+.5)*self.w/n
            self.pane(u-half, u+half, b, t, d, color)

    def letters(self, text, center, height, depth, width, tone=IVORY, mat=LIGHT):
        # Bake plain place names with no shop logos or runtime fonts.
        curve = bpy.data.curves.new("Letters", "FONT")
        curve.font = bpy.data.fonts.load(FONT, check_existing=True)
        curve.body, curve.resolution_u = text, 1
        curve.space_character, curve.fill_mode = 1.13, "FRONT"
        obj = bpy.data.objects.new("Letters", curve)
        bpy.context.collection.objects.link(obj)
        ev = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
        mesh = ev.to_mesh()
        xs, ys = zip(*[(v.co.x, v.co.y) for v in mesh.vertices])
        cx, cy = (min(xs)+max(xs))/2, (min(ys)+max(ys))/2
        scale = width/(max(xs)-min(xs))
        pts = [(center+(cx-x)*scale, height+(y-cy)*scale, depth) for x, y in zip(xs, ys)]
        for tri in mesh.loop_triangles:
            self.face([pts[j] for j in tri.vertices], tone, mat)
        ev.to_mesh_clear()
        bpy.data.objects.remove(obj, do_unlink=True)
        bpy.data.curves.remove(curve)


def perimeter(points):
    walls = [Facade(a, points[(i+1) % len(points)]) for i, a in enumerate(points)]
    for i, f in enumerate(walls):
        prev = walls[i-1]
        k = max(.6, 1+sum(a*b for a, b in zip(f.n, prev.n)))
        prev.nr = f.nl = tuple((a+b)/k for a, b in zip(f.n, prev.n))
    return walls


def roof(points, h):
    """A continuous, flat walkable roof with a perimeter flashing."""
    walls = perimeter(points)
    for f in walls:
        f.face([(0, h, -.26), (f.w, h, -.26), (f.w, h, 0), (0, h, 0)], TRIM)
    if len(points) != 4:
        batches[FRAME].face([f.p(0, h, -.26) for f in reversed(walls)], "859096")
        return
    # Flush plant deck and drainage channels on the rectangular tower.
    a, b = walls[0].p(0, h, -.26), walls[0].p(walls[0].w, h, -.26)
    deck = Facade((a[0], a[2]), (b[0], b[2]))
    w = deck.w
    depth = walls[1].w-.52
    xcuts = [0, 3.7, 4, 16, w-16, w-4, w-3.7, w]
    zcuts = [0, 4, 7, 9.8, 13.8, 16.6, 20.6, 23.4, 27.4, 30.2, depth-4, depth]
    for i, (l, r) in enumerate(zip(xcuts, xcuts[1:])):
        for j, (v, u) in enumerate(zip(zcuts, zcuts[1:])):
            tone = "697982" if i in (1,5) else "9ea7a8"
            if i in (2,4) and j in (2,4,6,8):
                tone = "566b78"
            if i == 3 and j in (1, 9):
                tone = "86a4ae"
            deck.face([(l,h,-u), (r,h,-u), (r,h,-v), (l,h,-v)], tone)


def entrance(f, x, span, title=None):
    """Overhead suspended canopy, soffit strips and an upper vestibule.

    The actual door is part of the live streamed shop, below the 4.8 m seam.
    """
    l, r = x-span/2, x+span/2
    f.pane(l, r, 4.84, 14.7, .54, "2e5467", GLASS, "93b8bf")
    for j in range(7):
        v = l+j*span/6
        f.pane(v-.074, v+.074, 4.86, 14.7, .61, TRIM)
    for y in (6.6, 9.3, 12.1):
        f.pane(l, r, y, y+.135, .64, SHADE)
    f.ledge(l-.28, r+.28, 4.88, 5.55, .16, 2.97, JOINT, True, True)
    for j in (-1, 1):
        v = x+j*span*.37
        f.face([(v-.055,5.55,2.79), (v+.055,5.55,2.79), (v+.055,8.1,.66), (v-.055,8.1,.66)], TRIM)
        f.face([(v-.1,4.85,2.8), (v+.1,4.85,2.8), (v+.1,4.85,.7), (v-.1,4.85,.7)], IVORY, LIGHT)
    if title:
        f.pane(l, r, 9.6, 12.1, .75, JOINT)
        f.letters(title, x, 10.88, .81, min(span*.86, len(title)*1.76))


def office_tower(points):
    # Dark mechanical belt between the office and upper hotel zones. In the
    # hotel zone paired horizontal lines replace the larger office spandrels.
    pitch = (182-40)/32
    occupancy = [rand.uniform(.11, .44) for _ in range(32)]
    for i, f in enumerate(perimeter(points)):
        w = f.w
        reveal = i in (4, 5, 6, 18, 19, 21)
        f.band(40, 188.86, 0, JOINT, GLASS)
        for j in range(32):
            y = 40+j*pitch
            if j == 16:
                f.band(y+.15, y+pitch-.14, .062, "193445", GLASS, "2c4e62")
                f.band(y+.43, y+.58, .18, SHADE)
                continue
            if reveal:
                f.band(y+.03, y+.53, .29, TRIM)
                continue
            top = j > 16
            # A continuous reflected sky over the dark podium. Vary it by
            # height and the direction of each facet, never by the camera.
            blue = i < 8 or 15 < i < 23
            a, b = ("357687", "70a6b6") if blue else ("4b888d", "8fbeb9")
            if top:
                a, b = ("416f8f", "8faec3") if blue else ("497887", "85acc2")
            f.band(y+.18, y+pitch-.08, .07, a, GLASS, b)
            f.band(y+1.13, y+1.29, .19, "162f41")
            if top:
                f.band(y+1.83, y+1.96, .17, "2c4d61")
            if rand.random() < occupancy[j]:
                l, r = rand.choice([(0, .53), (.52, 1), (0, 1)])
                f.pane(l*w+.04, r*w-.04, y+(2.09 if top else 1.39), y+pitch-.19, .15,
                       "4f7b84", LIGHT, "90afba")
        # Exposed floor ends and the mechanical ring step out in relief.
        for y in (40.1, 40+pitch*16, 40+pitch*17, 181.98):
            f.ledge(0, w, y, y+.23, .05, .47, "233b4c")
        f.fins(40.26, 181.98, 1.57, .21, "263f4b", .057)
        f.pane(0, .115, 40.3, 181.98, .245, "829eab")
        # Crown screen tapers within the mapped 189 m roof.
        def line(v):
            x, _, z = f.p(v, 0, 0)
            return 187.7+(x-z-32)*.025
        lo, hi = line(0), line(w)
        f.face([(0,182.3,.095),(0,lo,.095),(w,hi,.095),(w,182.3,.095)], "7f9bad", GLASS)
        f.face([(0,lo-.4,.22),(0,lo,.22),(w,hi,.22),(w,hi-.4,.22)], TRIM)
        f.fins(182.45, 188.64, 1.27, .28, SHADE, .13)
        f.ledge(0, w, 188.73, 188.99, 0, .32, TRIM)
        if i in (0, 7, 17, 23):
            f.pane(.1, .6, 188.12, 188.67, .355, "d0a490", LIGHT)
    roof(points, 189)


def theatre(points):
    for i, f in enumerate(perimeter(points)):
        w = f.w
        f.band(40, 56, 0, "263847", GLASS)
        for j, (base, top) in enumerate([(40, 43.48), (44.19, 47.55), (48.53, 55.92)]):
            # Warm, finely ribbed lantern skin. A dark bevel below each
            # ribbon creates separation from the two long backlit slots.
            f.band(base, top, .25, "978476", FRAME, "e1d0be")
            f.band(base+.06, base+.22, .28, "776258")
            for k in range(1, round((top-base)/.66)):
                y = base+.66*k
                f.band(y, y+.072, .302, "877869")
            if j:
                f.band(base-.6, base-.21, .046, "d0b081", LIGHT)
                f.ledge(0, w, base, base+.15, .1, .47, "91735d")
        f.fins(40, 55.91, 2.3, .32, "9f8979")
        if i in (3, 13):
            f.pane(.18, w-.18, 49.9, 53.92, .42, "968273")
            f.letters("아트센터", w*.5, 51.9, .49, min(w*.83, 11.4))
    roof(points, 56)


def dcube(site):
    q = survey(site, "-16_12", 42, 119)
    tower, hall = [s["pts"] for s in site["coll"]]
    # The curved glass follows the surveyed arc at the same control points
    # as the collider. The streamed street entrance remains visible beneath it.
    arc = [13,18,22,26,29,30,31,32,36,40,44,49,54,59,64,69,74,78,82,83,85]
    ids = list(range(13)) + arc + list(range(86, 119))
    for i, f in zip(ids, perimeter([q[k] for k in ids])):
        w = f.w
        glass = 13 <= i < 93
        d = .27 if glass else .15
        f.band(4.8, 40, d, JOINT, GLASS)
        if w < .55:
            continue
        if glass:
            # A secondary glazed wing is raised on white stone facing the platforms.
            start = 4.85 if i < 85 else 15.0
            if start > 10:
                f.band(4.88, start, .41, "c2bfb8", FRAME, IVORY)
                for j in range(round(w/4)):
                    x = (j+.5)*w/round(w/4)
                    f.pane(x-.79, x+.79, 8.36, 12.18, .48, "447184", GLASS)
            for j in range(7):
                y = 4.88+j*5
                if y < start-.18:
                    continue
                f.band(y+.15, y+4.92, d+.045, "376b74", GLASS, "82afa2")
                f.band(y+.22, y+1.35, d+.13, "254451" if j in (2, 6) else "426567", GLASS)
                if w > 2.1 and rand.random() < .38:
                    f.pane(.12, w*.78, y+1.55, y+4.64, d+.14, "637e81", LIGHT)
            f.fins(start, 39.98, 1.58, d+.18, "1c4146")
            if i in (86, 88):
                entrance(f, w*.5, w*.79)
            continue
        south = 93 <= i < 109
        strips = [(4.87,10.2),(12.9,16.1),(18.72,22.8),(25.6,29.1),(32.16,39.93)] if south else [
            (4.88,14.5), (17.63,21), (24.22,27.96), (31.26,39.9)]
        for j, (base, top) in enumerate(strips):
            color = "b2a193" if south and j == 4 else IVORY
            f.band(base, top, .31, "bcb7ac", FRAME, color)
            if j:
                y = strips[j-1][1]
                f.band(y+.04, base-.16, .21, "305263", GLASS, "729093")
                if w > 4 and rand.random() < .44:
                    f.pane(w*.15, w*.75, y+.33, base-.38, .25, "4e6e79", LIGHT)
                f.fins(y, base, 1.89, .28, "233a44")
                f.ledge(0, w, base, base+.24, .17, .63, color)
            if w > 6:
                f.band(top-.59, top-.52, .355, "b7b5ad")
        if i in (4, 12, 96, 101, 107):
            entrance(f, w*.5, min(15,w*.81), "디큐브시티" if i in (12, 96) else None)
        if i in (5, 12, 101):
            # Unbranded performance display panels, inset bronze frames.
            l, r = w*.14, w*.86
            f.pane(l, r, 31.7, 39.1, .4, "968e82")
            f.pane(l+.26, r-.26, 32, 38.8, .45, "305071", GLASS, "193247")
            f.letters("ARTS" if i == 101 else "D-CUBE", w/2, 35.3, .52, min(w*.58, 14))
    office_tower(tower)
    theatre(hall)


def railway_tower(points):
    # The cut-back retail outline exposes parts of all four lower walls.
    # Split the surfaces at the walkable retail terrace, exactly 56 m high.
    for i, f in enumerate(perimeter(points)):
        w = f.w
        b = 4.87
        f.band(b, 56, 0, "234169", GLASS)
        f.band(56, 182, 0, "234169", GLASS)
        for row in range(-12, 27):
            pitch = (56-5)/12 if row < 0 else (174-56)/27
            y = 56 + pitch*row
            # Reflection darkens around the station and opens onto blue sky.
            tones = [("1b3d58", "3b5971"), ("21476e", "3d729c"),
                     ("235983", "4b83b0"), ("2e618a", "648fb0")]
            tint, top = tones[min(3, int(y/45))]
            f.band(y+.16, y+pitch-.14, .098, tint, GLASS, top)
            f.band(y+.25, y+1.14, .141, "183655", GLASS, tint)
            f.band(y+.29, y+.41, .178, "668697")
            light = rand.uniform(.04, .38)
            x = 0
            while x < 12:
                end = min(12, x+rand.choice((1,1,2,3)))
                occupied = rand.random() < light
                if occupied or rand.random() < .26:
                    f.pane(x*w/12+.12, end*w/12-.12, y+1.33, y+pitch-.49, .16,
                           "356187", LIGHT if occupied else GLASS, "407ca6")
                    if occupied:
                        for k in range(1,end-x):
                            u = (x+k)*w/12
                            f.pane(u-.13,u+.13,y+1.3,y+pitch-.41,.222,JOINT)
                x = end
        for j in range(1, 25):
            u = j*w/24
            f.pane(u-.066, u+.024, b+.12, 174, .24, "617e9c" if j%3 else "9eacbb")
        # The brass cross joints break the elevation into large glazed panels.
        for u in (.34, w/2, w-.34):
            f.pane(u-.55, u+.55, b+.04, 181.93, .33, "352b32")
            f.pane(u-.31, u+.31, b+.04, 181.93, .46, BRASS, FRAME, "d6b287")
            f.pane(u-.29, u-.17, b+.04, 181.93, .48, IVORY)
        for y in (50.5, 94.2, 137.3, 173.6):
            f.ledge(0, w, y, y+1.47, 0, .5, "332e34")
            f.band(y+.46, y+.99, .55, BRASS)
            f.band(y+1, y+1.13, .565, "e6d1ae")
        # Perforated roof screen and narrow edge lighting beneath the rim.
        f.band(175.15, 181.73, .22, "2b506b", GLASS, "567e99")
        for j in range(6):
            f.band(175.56+j*.83, 175.83+j*.83, .34, "263e54")
        f.fins(175.15, 181.29, 3.7, .39, TRIM, .103)
        f.ledge(0, w, 181.31, 181.97, 0, .55, TRIM, light=True)
        if i == 0:
            # The station side has a large rectangular information screen.
            f.pane(w*.55, w*.94, 29.35, 40.8, .53, JOINT)
            f.pane(w*.56, w*.93, 29.8, 40.35, .56, "34516d", GLASS, "192940")
            f.letters("신도림", w*.745, 35.5, .605, 10.5)
            f.ledge(w*.54, w*.95, 28.89, 29.35, .13, .78, SHADE, True, True)
            for v in (.58, .91):
                f.pane(w*v-.06, w*v+.06, 30.65, 39.36, .6, BRASS)
    roof(points, 182)


def atrium(f, x, width):
    l, r = x-width/2, x+width/2
    f.pane(l, r, 5.91, 54, .36, "1b3e60", GLASS)
    for i in range(11):
        y = 6.29+i*4.3
        f.pane(l, r, y+.37, y+4.25, .39, "245379", GLASS, "608db2")
        if i in (1, 4, 7):
            f.pane(x+.23, r-.27, y+.47, y+3.77, .416, "627e8c", LIGHT)
        f.pane(l, r, y, y+.28, .43, TRIM)
    for j in (-1, 0, 1):
        v = x+j*width/2
        f.ledge(v-.32, v+.32, 6.12, 53.92, .17, .84, IVORY, True)
    f.ledge(l-.32, r+.32, 53.92, 54.45, .17, .84, IVORY)
    for v in (x-width/4, x+width/4):
        f.pane(v-.072, v+.072, 6.2, 53.9, .48, TRIM)


def technomart(site):
    q = survey(site, "-16_13", 16, 28)
    for i, f in enumerate(perimeter(q)):
        w = f.w
        # Tower corner covers edges 0 and 25 to 27 from just above the shops.
        if i == 0 or i > 24:
            f.band(4.8, 4.95, .16, JOINT)
            if i == 26:
                entrance(f, w*.67, 12.86, "입구")
            continue
        f.band(4.8, 56, .175, "bbaea0", FRAME, "e6e0d8")
        f.band(4.87, 6, .26, "3d424d")
        f.band(54.8, 55.94, .31, IVORY)
        for y in (14.45, 25.12, 35.93):
            f.band(y, y+.88, .34, "b6333c")
            f.band(y-.17, y-.02, .37, "784745")
        if w < 4.9:
            continue
        f.fins(6.06, 54.8, 3.75, .23, "a89e95", .045)
        for j in range(11):
            y = 9.29+j*4.22
            f.band(y, y+.093, .25, "a69f98")
        if i == 1:
            atrium(f, 22.6, 14.2)
            atrium(f, w-17, 13.4)
            # Station elevation: twin glazing strips, a broad shuttered
            # upper wall and recessed bays between the lower stone piers.
            for j in range(6):
                x = 34.7+10.2*j
                f.ledge(x-.52, x+.52, 6.12, 43.76, .17, .89, "b19f8c", True)
                f.pane(x-.36, x+.36, 35.98, 43.47, .93, "d9ae64")
                f.pane(x-.29, x+.29, 6.18, 35.91, .94, IVORY)
                if j == 5:
                    break
                for k in range(3):
                    y = 7.29+k*10.72
                    f.pane(x+.97, x+9.23, y, y+5.72, .47, "334452")
                    for l in range(3):
                        u = x+1.26+l*2.62
                        f.pane(u, u+2.49, y+.34, y+5.42, .505, "4f768c",
                               LIGHT if (l+j+k)%5 == 0 else GLASS, "7594a7")
            f.ledge(34, 86.1, 43.74, 44.42, .18, .97, IVORY)
            f.pane(36, 84.1, 45.73, 53.16, .49, "e1d9cf")
            f.ledge(35.76, 84.34, 52.97, 53.57, .2, .91, "a08b7d", True, True)
            f.letters("신도림 테크노마트", 60.05, 49.42, .62, 34.2, "963439", LIGHT)
            entrance(f, 60.17, 18.4, "입구")
            for center in (42, 78):
                f.ledge(center-7.5, center+7.5, 5.1, 5.57, .15, 2.59, "7398a5", True)
                for n in range(7):
                    u = center-6+2*n
                    f.face([(u-.086, 5.05, 2.47), (u+.086, 5.05, 2.47),
                            (u+.086, 5.05, .55), (u-.086, 5.05, .55)], IVORY, LIGHT)
        elif i in (4, 14, 20):
            atrium(f, w*.5, min(w*.41, 13))
            for k in range(2, 5):
                y = 6.2+k*9.6
                for u in (.14*w,.86*w):
                    f.pane(u-1.95,u+1.95,y,y+5,.46,"446883",GLASS,"7897ad")
            entrance(f, w*.5, 10.8, "테크노마트" if i == 20 else "입구")
        elif w > 8:
            for j in range(5):
                y = 8.17+j*8.3
                f.pane(w*.27, w*.73, y, y+3.5, .39, "355271", GLASS, "7e97a6")
    railway_tower(site["coll"][0]["pts"])


def main():
    global rand, batches
    registry = json.loads((ROOT/"public/data/landmarks-meta.json").read_text())
    for name, build in [("dcube-city", dcube), ("sindorim-techno-mart", technomart)]:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        site = next(s for s in registry["meta"] if s["id"] == name)
        rand = random.Random(name)
        batches = [Batch("LowE", .224, .31), Batch("Cladding", .55, .14),
                   Batch("InteriorGlow", .28, .235, (.49, .361, .221))]
        build(site)
        export(site)


if __name__ == "__main__":
    main()
