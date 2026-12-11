"""
scripts/blender/gen_a79_magic_island.py -- Blender headless Zero-JS GLB hero generator (MIT License)

A79 Songpa-gu Jamsil Lotte World Magic Island theme park + Magic Island connecting bridge
(송파구 잠실 롯데월드 매직아일랜드 놀이시설, 건물, 연결다리)
Output: public/models/heroes/magic-island.glb, loaded through the A25 GLTFLoader path (+0 B JS).
The A46 Magic Castle (public/models/heroes/magic-castle.glb) is a separate hero and is NOT rebuilt here.

Evidence (scripts/blender/data/a79-magic-island-osm.json, OpenStreetMap contributors, ODbL 1.0):
  - 18 island building footprints (OSM ways), exact outlines in the island-centre local frame
  - 11 ride positions (OSM attraction=amusement_ride nodes: Gyro Drop, Atlantis, Gyro Swing, Gyro Spin x2,
    Bungee Drop x2, swing carousel, Fantasy Dream x2, kids ride)
  - Connecting bridge deck outline (w714737993 man_made=bridge) and centre line (w72098102)
  - World Monorail viaduct path (w351408690 bridge=yes layer=2)
Estimated (not in OSM, flagged approxDims in landmarks-meta): building heights from footprint area,
ride heights and frame shapes, Atlantis track path, bridge deck height, monorail beam height.

Local frame = Three.js (x east, y up, z south), origin = island centre (37.5091780, 127.0998863).
Materials (5 merged meshes, vertex colours, no textures):
  1. Park_Facade_Pastel   2. Park_Roof_Trim   3. Ride_Steel   4. Night_Glow_Warm   5. Night_Glow_Color

Usage:
  blender --background --factory-startup --python-exit-code 1 --python scripts/blender/gen_a79_magic_island.py
"""
import json
import math
import os
import bpy
import bmesh

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, "data", "a79-magic-island-osm.json")
OUT_DIR = os.path.abspath(os.path.join(HERE, "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "magic-island.glb")

# ── Estimated dimensions (visual estimates, not surveyed) ──────────────────────
GROUND_SKIRT = -3.0        # bases extend below grade so nothing floats on the island slope
BRIDGE_DECK_Y = 6.0        # connecting bridge walking surface (road clearance estimate)
BRIDGE_DECK_T = 1.1
MONORAIL_Y = 7.2           # monorail beam top (layer=2 above the bridge)
GYRO_DROP_H = 70.0         # drop tower height (commonly reported figure; estimate)
GYRO_SWING_H = 22.0
GYRO_SPIN_H = 14.0
BUNGEE_H = 18.0
CAROUSEL_H = 11.0


def srgb_to_linear(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def hex_rgb(h, shade=1.0):
    r, g, b = ((h >> 16) & 255) / 255.0, ((h >> 8) & 255) / 255.0, (h & 255) / 255.0
    return tuple(min(1.0, srgb_to_linear(v) * shade) for v in (r, g, b))


def to_b(lx, ly, lz):
    return (lx, -lz, ly)


# Palette: pastel theme-park facades around the A46 castle's ivory and royal blue
PASTELS = [0xf3d9c4, 0xf6e7b5, 0xd6e8d0, 0xcfe0ef, 0xf1cfd8, 0xe9dcf2, 0xf7f1e6]
ROOF_COLS = [0x255da8, 0xc8553d, 0x2f8f83, 0x7a4fa0, 0xd9a13b]
TRIM = 0xf8f4ec
SKIRT = 0x8b8478
STEEL = 0xd8dde3
STEEL_DARK = 0x59636e
RAIL_RED = 0xc8323c
DECK = 0xc9c2b4
GLASS_RAIL = 0x9fb6c4
DAY_WINDOW = 0x2e3f55
DAY_LAMP = 0xe8e2d0


class BucketBuilder:
    def __init__(self, name, roughness, metallic, emissive_rgb=None, emissive_strength=0.0):
        self.name, self.roughness, self.metallic = name, roughness, metallic
        self.emissive_rgb, self.emissive_strength = emissive_rgb, emissive_strength
        self.bm = bmesh.new()
        self.vcols = {}

    def _v(self, pt, rgba):
        v = self.bm.verts.new(to_b(*pt))
        self.vcols[v] = rgba
        return v

    def _face(self, vs, smooth=False):
        try:
            self.bm.faces.new(vs).smooth = smooth
        except ValueError:
            pass

    def quad(self, p0, p1, p2, p3, hex_c, shade=1.0):
        c = hex_rgb(hex_c, shade)
        self._face([self._v(p, (*c, 1.0)) for p in (p0, p1, p2, p3)])

    def box(self, cx, y0, cz, w, h, d, hex_c, shade=1.0, cap_top=True):
        hx, hz, y1 = w * 0.5, d * 0.5, y0 + h
        x0, x1, z0, z1 = cx - hx, cx + hx, cz - hz, cz + hz
        r0 = (*hex_rgb(hex_c, shade * 0.91), 1.0)
        r1 = (*hex_rgb(hex_c, shade * 1.06), 1.0)
        b = [self._v(p, r0) for p in ((x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1))]
        t = [self._v(p, r1) for p in ((x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1))]
        for i in range(4):
            j = (i + 1) % 4
            self._face([b[i], b[j], t[j], t[i]])
        if cap_top:
            self._face([t[3], t[2], t[1], t[0]])

    def frustum(self, cx, y0, cz, r0, r1, h, hex_c, segs=12, cap_top=True, shade=1.0):
        rb = (*hex_rgb(hex_c, shade * 0.92), 1.0)
        rt = (*hex_rgb(hex_c, shade * 1.06), 1.0)
        y1 = y0 + h
        bot = [self._v((cx + math.cos(2 * math.pi * i / segs) * r0, y0, cz + math.sin(2 * math.pi * i / segs) * r0), rb) for i in range(segs)]
        if r1 <= 0.01:
            apex = self._v((cx, y1, cz), rt)
            for i in range(segs):
                self._face([bot[(i + 1) % segs], bot[i], apex])
            return
        top = [self._v((cx + math.cos(2 * math.pi * i / segs) * r1, y1, cz + math.sin(2 * math.pi * i / segs) * r1), rt) for i in range(segs)]
        for i in range(segs):
            j = (i + 1) % segs
            self._face([bot[j], bot[i], top[i], top[j]])
        if cap_top:
            c = self._v((cx, y1, cz), rt)
            for i in range(segs):
                self._face([top[(i + 1) % segs], top[i], c])

    def beam(self, p0, p1, w, h, hex_c, shade=1.0):
        """Box swept from p0 to p1 (3D points), cross-section w x h centred on the segment."""
        dx, dy, dz = p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]
        L = math.hypot(dx, dz)
        if L < 1e-4 and abs(dy) < 1e-4:
            return
        sx, sz = (-dz / L * w * 0.5, dx / L * w * 0.5) if L > 1e-4 else (w * 0.5, 0.0)
        hh = h * 0.5
        c0, c1 = (*hex_rgb(hex_c, shade * 0.92), 1.0), (*hex_rgb(hex_c, shade * 1.05), 1.0)
        ring = lambda p, c: [self._v((p[0] + a * sx, p[1] + b * hh, p[2] + a * sz), c) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        r0, r1 = ring(p0, c0), ring(p1, c1)
        for i in range(4):
            j = (i + 1) % 4
            self._face([r0[i], r0[j], r1[j], r1[i]])

    def extrude(self, pts, y0, y1, hex_side, hex_top, shade=1.0, cap_top=True):
        """Extrude an XZ polygon (list of [x, z]) from y0 to y1. Concave outlines are fine (bmesh triangulate)."""
        n = len(pts)
        cs, ct = (*hex_rgb(hex_side, shade * 0.95), 1.0), (*hex_rgb(hex_top, shade * 1.04), 1.0)
        bot = [self._v((p[0], y0, p[1]), cs) for p in pts]
        top_s = [self._v((p[0], y1, p[1]), cs) for p in pts]
        area = sum(pts[i][0] * pts[(i + 1) % n][1] - pts[(i + 1) % n][0] * pts[i][1] for i in range(n))
        for i in range(n):
            j = (i + 1) % n
            self._face([bot[i], bot[j], top_s[j], top_s[i]] if area < 0 else [bot[j], bot[i], top_s[i], top_s[j]])
        if cap_top:
            cap = [self._v((p[0], y1, p[1]), ct) for p in pts]
            self._face(cap if area > 0 else cap[::-1])

    def to_object(self):
        bmesh.ops.triangulate(self.bm, faces=self.bm.faces[:])
        bmesh.ops.recalc_face_normals(self.bm, faces=self.bm.faces[:])
        mesh = bpy.data.meshes.new(self.name)
        self.bm.to_mesh(mesh)
        attr = mesh.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
        self.bm.verts.ensure_lookup_table()
        cols = [self.vcols.get(v, (1.0, 1.0, 1.0, 1.0)) for v in self.bm.verts]
        for poly in mesh.polygons:
            for li in poly.loop_indices:
                attr.data[li].color = cols[mesh.loops[li].vertex_index]
        self.bm.free()
        mat = bpy.data.materials.new(self.name)
        mat.use_nodes = True
        nt = mat.node_tree
        nt.nodes.clear()
        out, bsdf, vcol = nt.nodes.new("ShaderNodeOutputMaterial"), nt.nodes.new("ShaderNodeBsdfPrincipled"), nt.nodes.new("ShaderNodeVertexColor")
        vcol.layer_name = "Color"
        bsdf.inputs["Roughness"].default_value = self.roughness
        bsdf.inputs["Metallic"].default_value = self.metallic
        if self.emissive_rgb and self.emissive_strength > 0.0:
            bsdf.inputs["Emission Color"].default_value = (*self.emissive_rgb, 1.0)
            bsdf.inputs["Emission Strength"].default_value = self.emissive_strength
        nt.links.new(vcol.outputs["Color"], bsdf.inputs["Base Color"])
        nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
        mesh.materials.append(mat)
        obj = bpy.data.objects.new(self.name, mesh)
        bpy.context.collection.objects.link(obj)
        return obj


def poly_area(pts):
    n = len(pts)
    return abs(sum(pts[i][0] * pts[(i + 1) % n][1] - pts[(i + 1) % n][0] * pts[i][1] for i in range(n))) * 0.5


def centroid(pts):
    return sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts)


def inset(pts, d):
    cx, cz = centroid(pts)
    out = []
    for x, z in pts:
        vx, vz = x - cx, z - cz
        L = math.hypot(vx, vz) or 1.0
        k = max(0.0, (L - d) / L)
        out.append([cx + vx * k, cz + vz * k])
    return out


# ── Island buildings: real OSM footprints, estimated heights ─────────────────
def build_buildings(data, facade, roof, glow):
    for i, b in enumerate(data["buildings"]):
        pts = b["pts"]
        a = poly_area(pts)
        h = 4.5 if a < 40 else 7.0 if a < 200 else 9.0 if a < 600 else 11.0  # estimate by footprint
        col, rc = PASTELS[i % len(PASTELS)], ROOF_COLS[i % len(ROOF_COLS)]
        facade.extrude(pts, GROUND_SKIRT, 0.0, SKIRT, SKIRT, cap_top=False)
        facade.extrude(pts, 0.0, h, col, TRIM)
        roof.extrude(inset(pts, 0.25), h, h + 0.9, rc, rc)            # coloured parapet / roof band
        roof.extrude(inset(pts, 0.05), 3.0, 3.35, TRIM, TRIM)          # string course at shopfront height
        if a >= 40:  # warm shopfront glass band (glows at night)
            glow.extrude(inset(pts, -0.06), 0.6, 2.6, 0xffd9a0, 0xffd9a0, cap_top=False)


# ── Rides (positions from OSM nodes; frames and heights estimated) ───────────
def ride_gyro_drop(x, z, steel, roof, glow, color):
    steel.box(x, GROUND_SKIRT, z, 8.0, 3.0 - GROUND_SKIRT, 8.0, STEEL_DARK)          # base plinth
    steel.box(x, 0.0, z, 3.2, GYRO_DROP_H, 3.2, STEEL)                               # tower shaft
    for k in range(1, int(GYRO_DROP_H // 6)):
        steel.box(x, k * 6.0, z, 3.6, 0.35, 3.6, STEEL_DARK)                         # lattice rings
    roof.frustum(x, GYRO_DROP_H, z, 2.6, 0.6, 3.5, 0x255da8, segs=8)                # crown cap
    steel.frustum(x, 2.0, z, 5.2, 5.2, 1.4, RAIL_RED, segs=16)                       # gondola ring at load height
    color.frustum(x, GYRO_DROP_H - 2.0, z, 2.0, 2.0, 0.6, 0x7fd0ff, segs=8)        # crown light ring


def ride_gyro_swing(x, z, steel, roof, glow, color):
    for sx in (-6.0, 6.0):  # A-frame legs
        steel.beam((x + sx, 0.0, z - 5.0), (x + sx * 0.25, GYRO_SWING_H, z), 1.2, 1.2, STEEL)
        steel.beam((x + sx, 0.0, z + 5.0), (x + sx * 0.25, GYRO_SWING_H, z), 1.2, 1.2, STEEL)
    steel.beam((x - 2.0, GYRO_SWING_H, z), (x + 2.0, GYRO_SWING_H, z), 1.6, 1.6, STEEL_DARK)
    steel.beam((x, GYRO_SWING_H, z), (x, 4.0, z), 1.0, 1.0, STEEL)                    # pendulum arm (rest)
    steel.frustum(x, 2.2, z, 4.0, 4.0, 1.2, RAIL_RED, segs=16)                         # gondola disc
    color.frustum(x, GYRO_SWING_H + 0.8, z, 1.1, 1.1, 0.5, 0xff9de0, segs=8)


def ride_gyro_spin(x, z, steel, roof, glow, color):
    steel.frustum(x, 0.0, z, 3.0, 1.6, 3.0, STEEL_DARK, segs=12)
    steel.box(x, 3.0, z, 1.6, GYRO_SPIN_H - 3.0, 1.6, STEEL)
    steel.beam((x - 5.0, GYRO_SPIN_H - 2.0, z), (x + 5.0, GYRO_SPIN_H - 2.0, z), 1.0, 1.0, STEEL)
    steel.frustum(x + 5.0, GYRO_SPIN_H - 5.0, z, 3.0, 3.0, 1.0, RAIL_RED, segs=12)
    color.frustum(x, GYRO_SPIN_H, z, 1.2, 0.0, 1.2, 0xffd36e, segs=8)


def ride_bungee(x, z, steel, roof, glow, color):
    steel.box(x, 0.0, z, 4.5, 1.2, 4.5, STEEL_DARK)
    steel.box(x, 1.2, z, 1.4, BUNGEE_H, 1.4, STEEL)
    roof.frustum(x, BUNGEE_H + 1.2, z, 1.6, 0.0, 2.2, 0xc8553d, segs=8)
    steel.frustum(x, 2.0, z, 2.8, 2.8, 0.8, RAIL_RED, segs=12)
    color.frustum(x, BUNGEE_H, z, 0.9, 0.9, 0.4, 0x9dffb0, segs=8)


def ride_carousel(x, z, steel, roof, glow, color, r=7.0, h=CAROUSEL_H):
    steel.frustum(x, 0.0, z, r, r, 0.8, STEEL_DARK, segs=20)                           # platform
    steel.frustum(x, 0.8, z, 0.8, 0.8, h - 3.0, STEEL, segs=10)                        # centre column
    roof.frustum(x, h - 2.2, z, r + 0.6, 0.0, 3.6, 0xd9a13b, segs=20)                  # conical canopy
    for k in range(12):                                                                # hanging seats / horses
        a = 2 * math.pi * k / 12
        sx, sz = x + math.cos(a) * (r - 1.2), z + math.sin(a) * (r - 1.2)
        steel.beam((sx, 1.4, sz), (sx, h - 2.4, sz), 0.12, 0.12, STEEL)
        steel.box(sx, 1.0, sz, 0.8, 0.9, 0.8, PASTELS[k % len(PASTELS)])
    color.frustum(x, h - 2.3, z, r + 0.7, r + 0.7, 0.35, 0xffe28a, segs=20, cap_top=False)


def ride_kids(x, z, steel, roof, glow, color):
    ride_carousel(x, z, steel, roof, glow, color, r=4.0, h=6.0)


def ride_atlantis(x, z, steel, roof, glow, color):
    # Station building at the OSM node; track circuit is an ESTIMATED loop (OSM has no track geometry)
    steel.box(x, GROUND_SKIRT, z, 22.0, 8.0 - GROUND_SKIRT, 9.0, 0xe7d8bd)
    roof.box(x, 8.0, z, 23.0, 1.0, 10.0, 0x2f8f83)
    pts = []
    for k in range(48):
        t = 2 * math.pi * k / 48
        px = x - 18.0 + 22.0 * math.cos(t)
        pz = z + 13.0 * math.sin(t)
        py = 3.0 + 9.0 * max(0.0, math.sin(t * 2.0)) + 6.0 * max(0.0, math.cos(t + 0.6))
        pts.append((px, py, pz))
    for k in range(len(pts)):
        p0, p1 = pts[k], pts[(k + 1) % len(pts)]
        for off in (-0.55, 0.55):
            dx, dz = p1[0] - p0[0], p1[2] - p0[2]
            L = math.hypot(dx, dz) or 1.0
            ox, oz = -dz / L * off, dx / L * off
            steel.beam((p0[0] + ox, p0[1], p0[2] + oz), (p1[0] + ox, p1[1], p1[2] + oz), 0.22, 0.22, RAIL_RED)
        if k % 3 == 0:
            steel.beam((p0[0], 0.0, p0[2]), (p0[0], p0[1] - 0.2, p0[2]), 0.45, 0.45, STEEL)
    glow.box(x, 1.0, z - 4.6, 18.0, 2.0, 0.15, 0xffd9a0)


RIDES = {
    "gyro-drop": ride_gyro_drop, "gyro-swing": ride_gyro_swing, "gyro-spin": ride_gyro_spin,
    "bungee-drop": ride_bungee, "swing-carousel": ride_carousel, "fantasy-dream": ride_carousel,
    "kids-ride": ride_kids, "atlantis": ride_atlantis,
}


# ── Connecting bridge (OSM deck outline) and monorail viaduct (OSM path) ─────
def build_bridge(data, facade, roof, steel, glow):
    deck = data["bridgeDeck"]
    facade.extrude(deck, BRIDGE_DECK_Y - BRIDGE_DECK_T, BRIDGE_DECK_Y, DECK, DECK)
    line = data["bridgeLine"]
    # piers and lamp posts along the centre line, every ~16 m
    acc = 0.0
    for i in range(len(line) - 1):
        (x0, z0), (x1, z1) = line[i], line[i + 1]
        L = math.hypot(x1 - x0, z1 - z0)
        n = max(1, int(L // 16))
        for k in range(n + 1):
            t = k / n
            x, z = x0 + (x1 - x0) * t, z0 + (z1 - z0) * t
            steel.frustum(x, GROUND_SKIRT, z, 0.9, 0.8, BRIDGE_DECK_Y - BRIDGE_DECK_T - GROUND_SKIRT, STEEL_DARK, segs=10)
            sx, sz = -(z1 - z0) / L * 3.6, (x1 - x0) / L * 3.6
            for s in (-1, 1):
                steel.box(x + sx * s, BRIDGE_DECK_Y, z + sz * s, 0.18, 4.0, 0.18, STEEL_DARK)
                glow.box(x + sx * s, BRIDGE_DECK_Y + 4.0, z + sz * s, 0.5, 0.35, 0.5, 0xfff0c8)
        acc += L
    # railings on the deck edge
    n = len(deck)
    for i in range(n):
        x0, z0 = deck[i]
        x1, z1 = deck[(i + 1) % n]
        roof.beam((x0, BRIDGE_DECK_Y + 1.05, z0), (x1, BRIDGE_DECK_Y + 1.05, z1), 0.12, 0.12, TRIM)
        steel.beam((x0, BRIDGE_DECK_Y + 0.5, z0), (x1, BRIDGE_DECK_Y + 0.5, z1), 0.05, 1.0, GLASS_RAIL)


def build_monorail(data, steel, color):
    path = data["monorail"]
    for i in range(len(path) - 1):
        (x0, z0), (x1, z1) = path[i], path[i + 1]
        steel.beam((x0, MONORAIL_Y - 0.6, z0), (x1, MONORAIL_Y - 0.6, z1), 0.9, 1.2, STEEL)
        if i % 3 == 0:
            steel.box(x0, GROUND_SKIRT, z0, 0.9, MONORAIL_Y - 1.2 - GROUND_SKIRT, 0.9, STEEL_DARK)
        if i % 4 == 0:
            color.beam((x0, MONORAIL_Y - 1.25, z0), (x1, MONORAIL_Y - 1.25, z1), 0.95, 0.08, 0x7fd0ff)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    with open(DATA, encoding="utf-8") as f:
        data = json.load(f)
    facade = BucketBuilder("Park_Facade_Pastel", roughness=0.78, metallic=0.02)
    roof = BucketBuilder("Park_Roof_Trim", roughness=0.55, metallic=0.06)
    steel = BucketBuilder("Ride_Steel", roughness=0.38, metallic=0.70)
    glow = BucketBuilder("Night_Glow_Warm", roughness=0.30, metallic=0.0, emissive_rgb=(1.0, 0.80, 0.48), emissive_strength=1.7)
    color = BucketBuilder("Night_Glow_Color", roughness=0.25, metallic=0.0, emissive_rgb=(0.55, 0.85, 1.0), emissive_strength=2.0)

    build_buildings(data, facade, roof, glow)
    for r in data["rides"]:
        RIDES[r["kind"]](r["pos"][0], r["pos"][1], steel, roof, glow, color)
    build_bridge(data, facade, roof, steel, glow)
    build_monorail(data, steel, color)

    objs = [b.to_object() for b in (facade, roof, steel, glow, color)]
    tris = sum(len(o.data.polygons) for o in objs)
    print(f"[magic-island] {len(objs)} meshes, {tris} tris")
    for o in objs:
        print(f"  - {o.name}: {len(o.data.polygons)} tris")
    bpy.ops.export_scene.gltf(
        filepath=OUT_GLB, export_format="GLB", export_yup=True, export_apply=True, export_normals=True,
        export_attributes=True, export_materials="EXPORT", export_texcoords=False, export_tangents=False,
        export_lights=False, export_cameras=False, export_animations=False,
    )
    size = os.path.getsize(OUT_GLB)
    print(f"[magic-island] exported {OUT_GLB} ({size:,} B)")


if __name__ == "__main__":
    main()
