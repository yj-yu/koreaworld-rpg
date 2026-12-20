"""
scripts/blender/gen_a79_magic_island.py -- Blender headless Zero-JS GLB hero generator (MIT License)

A79 Songpa-gu Jamsil Lotte World Magic Island theme park + Magic Island connecting bridge
(송파구 잠실 롯데월드 매직아일랜드 놀이시설, 건물, 연결다리)
Output: public/models/heroes/magic-island.glb, loaded through the A25 GLTFLoader path (+0 B JS).
The A46 Magic Castle (public/models/heroes/magic-castle.glb) is a separate hero and is NOT rebuilt here.

Aerial photo and map sources: contributions/assets/magic-island.json.
The connected walkway is an exterior structure. The game continues to
provide ground, shops and ride plinths from the existing c_21_12 chunk.
Heights and decorative elements are estimates in metres above the 11.6 m DEM origin.

Build: blender --background --factory-startup --python-exit-code 1 --python scripts/blender/gen_a79_magic_island.py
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

def srgb_to_linear(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def hex_rgb(h, shade=1.0):
    r, g, b = ((h >> 16) & 255) / 255.0, ((h >> 8) & 255) / 255.0, (h & 255) / 255.0
    return tuple(min(1.0, srgb_to_linear(v) * shade) for v in (r, g, b))


def to_b(lx, ly, lz):
    return (lx, -lz, ly)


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
            self._face([b[j], b[i], t[i], t[j]])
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
        if L < 1e-4:
            self.box(p0[0], min(p0[1],p1[1]), p0[2], w, abs(dy), h, hex_c, shade)
            return
        sx, sz = (-dz / L * w * 0.5, dx / L * w * 0.5)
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


# The streamed chunk provides individual park shells and ride plinths.
# Anchor each mechanism at its own grade, not the very low bridge DEM cell.
def seats(x, z, y, radius, count, steel, glow):
    for k in range(count):
        a = 2*math.pi*k/count
        u, v = math.cos(a), math.sin(a)
        px, pz = x+u*radius, z+v*radius
        steel.beam((px-.4*v, y, pz+.4*u), (px+.4*v, y, pz-.4*u), .82, .34, 0xd28b32)
        steel.beam((px-.35*u-.4*v, y+.62, pz-.35*v+.4*u),
                   (px-.35*u+.4*v, y+.62, pz-.35*v-.4*u), .28, 1.15, 0x354658)
        if k % 2 == 0:
            glow.box(px, y-.28, pz, .3, .13, .3, DAY_LAMP)


def rides(data, facade, roof, steel, glow, color):
    # The names occur multiple times in OSM, often once at the queue and
    # once at the mechanism. Use one mapped position per visible machine.
    pos = {r["osm"]: r["pos"] for r in data["rides"]}
    x, z = pos["n2676374361"]
    steel.frustum(x, 5, z, 5.8, 5.4, 4.3, STEEL_DARK, segs=20)
    steel.frustum(x, 9, z, 1.65, 1.42, 62, TRIM, segs=12)
    for k in range(6):
        a = math.pi*k/3
        u, v = math.cos(a), math.sin(a)
        steel.beam((x+1.65*u, 9.1, z+1.65*v), (x+1.46*u, 71, z+1.46*v), .21, .20, STEEL_DARK)
    for k in range(11):
        steel.frustum(x, 10+k*5.5, z, 1.75, 1.74, .23, STEEL_DARK, cap_top=False)
    roof.frustum(x, 9.2, z, 5.4, 5.4, .72, 0xe4a12f, segs=24)
    seats(x, z, 10.02, 4.89, 28, steel, glow)
    steel.frustum(x, 70.2, z, 1.7, 3.3, .86, STEEL_DARK, segs=16)
    roof.frustum(x, 71, z, 3.3, 3.3, 3.6, TRIM, segs=16)
    color.frustum(x, 74.6, z, 3.35, 3.35, .28, 0xb3ddff, segs=16)
    steel.frustum(x, 74.88, z, 3.33, 2.5, .32, STEEL_DARK, segs=16)
    steel.box(x, 75.2, z, .15, 2.54, .15, RAIL_RED)
    glow.box(x, 77.74, z, .25, .26, .25, RAIL_RED)

    x, z = pos["n6002107497"]
    for side in (-1, 1):
        for end in (-1, 1):
            steel.beam((x+side*7, -.5, z+end*6), (x+side*2.1, 25.7, z), 1.10, 1.3, TRIM)
        steel.beam((x+side*7, 4, z-6), (x+side*7, 4, z+6), .75, .75, STEEL_DARK)
        roof.frustum(x+side*2, 24.2, z, 1.5, 1.5, 2.3, 0xb89463, segs=12)
    steel.beam((x-3, 25.6, z), (x+3, 25.6, z), 1.6, 1.5, STEEL_DARK)
    steel.frustum(x, 7, z, 1.8, .77, 18.6, STEEL)
    steel.frustum(x, 4.8, z, 5.5, 5.5, 1.3, STEEL_DARK, segs=24)
    roof.frustum(x, 6.1, z, 4.5, 1.32, 2.6, TRIM, segs=24)
    seats(x, z, 6.36, 5.3, 30, steel, glow)

    x, z = pos["n11266772128"]
    steel.box(x, .1, z, 2, 31, 2, TRIM)
    for u in (-1, 1):
        for v in (-1, 1):
            steel.box(x+u, .1, z+v, .21, 31, .21, 0x745e52)
    steel.box(x, 30.8, z, 2.72, .7, 2.72, STEEL_DARK)
    roof.frustum(x, 5.7, z, 3.36, 3.36, 1, 0x965434)
    seats(x, z, 6.7, 3, 16, steel, glow)

    x, z = pos["n11266772108"]
    steel.frustum(x, 0, z, 1.2, .82, 15.2, STEEL_DARK)
    roof.frustum(x, 14, z, 5.78, 5.78, 1.32, 0x3d7353, segs=20)
    roof.frustum(x, 15.32, z, 5.78, 1.07, 2.28, 0x6f9d6c, segs=20)
    for k in range(16):
        a = math.pi*k/8
        px, pz = x+4.92*math.cos(a), z+4.92*math.sin(a)
        steel.box(px, 8.5, pz, .09, 5.5, .09, STEEL)
        roof.box(px, 8.4, pz, .89, .45, .79, 0xb96342)
        glow.box(px, 14, pz, .5, .21, .5, DAY_LAMP)

    # The eastern spinning platform moves on a pair of curved golden rails.
    x, z = pos["n13686835405"]
    for lane in (-1.6, 1.6):
        prev = None
        for k in range(-12, 13):
            t = k*1.47
            p = (x+lane-.29*t, 8.8+.022*t*t, z+t)
            if prev:
                roof.beam(prev, p, .5, .56, 0xe7a428)
            prev = p
            if k % 4 == 0:
                steel.box(p[0], -1, p[2], .52, p[1]+1, .52, 0xbe822c)
                steel.beam((p[0], 2, p[2]+(3 if k < 0 else -3)), p, .25, .27, 0xc98320)
    roof.frustum(x, 9, z, 5, 5, .93, 0xbc563e, segs=24)
    steel.frustum(x, 9.93, z, 3.6, 1.9, 1.27, 0xffc353)
    seats(x, z, 10, 4.65, 24, steel, glow)

    # The western station shell is already streamed. Add its ribbed dome
    # and four lantern turrets, without inventing a circular coaster track.
    x, z = pos["n4681289893"]
    # The streamed 12 m station sits on an average DEM of 13.29 m,
    # relative to this model's 11.6 m origin. Seat the drum on its roof.
    # The footprint narrows at the lake. A stepped soffit closes the overhang.
    seat = 13.62
    facade.frustum(x, seat, z, 8.6, 10, .48, 0x8b7560, segs=24, cap_top=False)
    roof.frustum(x, 14.10, z, 10, 10, .23, TRIM, segs=24)
    facade.frustum(x, 14.33, z, 9.5, 9.5, 2.27, 0xb6a07b, segs=24, cap_top=False)
    for i in range(24):
        if i % 6 in (0, 5):
            continue  # behind the lantern turrets
        def bay(t, h):
            a = (i + t) * math.pi / 12
            return x + 9.49 * math.cos(a), h, z + 9.49 * math.sin(a)
        facade.quad(bay(.9, 14.6), bay(.1, 14.6), bay(.1, 16.32), bay(.9, 16.32), DAY_WINDOW)
        steel.beam(bay(.5, 14.6), bay(.5, 16.32), .085, .085, TRIM)
    roof.frustum(x, 16.6, z, 9.8, 9.8, .73, TRIM, segs=24)
    roof.frustum(x, 17.33, z, 9.45, 8, 3.57, 0x778783, segs=24)
    roof.frustum(x, 20.9, z, 8, 4.1, 3.8, 0x8b9f98, segs=24)
    roof.frustum(x, 24.7, z, 4.1, 1.7, .63, 0x8b9f98, segs=24)
    glow.frustum(x, 25.33, z, 1.69, .65, 1.07, 0xffd681)
    for k in range(16):
        u, v = math.cos(k*math.pi/8), math.sin(k*math.pi/8)
        a, b, c = [(x+u*r, h, z+v*r) for r,h in [(9.49,17.3), (8.05,20.9), (4.12,24.73)]]
        roof.beam(a, b, .23, .25, 0xc5b389)
        roof.beam(b, c, .23, .25, 0xc5b389)
        if k%4 == 0:
            px, pz = x+9.3*u,z+9.3*v
            facade.frustum(px, seat, pz, 1.45, 2.1, .71, 0x99836b)
            facade.frustum(px, 14.33, pz, 2.1, 2.1, 4.67, TRIM)
            roof.frustum(px, 19, pz, 2.45, .46, 3, 0x617c7d)


def village(data, facade, roof, glow):
    pts = data['southVillage']
    facade.extrude(pts, -3.0, 11.2, 0xeac9a7, 0x918a82)
    for (x,z),(u,v) in zip(pts,pts[1:]+pts[:1]):
        L=math.hypot(u-x,v-z)
        dx,dz=(u-x)/L,(v-z)/L
        pt=lambda t,h,d: (x+dx*t-dz*d,h,z+dz*t+dx*d)
        n=max(1,round(L/5))
        for j in range(n):
            l,r=j*L/n,(j+1)*L/n
            facade.beam(pt(l,7,.07),pt(r,7,.07),.26,.26,0x73513e)
            facade.box(*pt(l,1,.08),.25,10,.25,0x77594a)
            for y in (4.5,8.2):
                glow.beam(pt(l+.77,y,.08),pt(r-.77,y,.08),.1,1.68,DAY_WINDOW)
            if L > 6:
                a,b,c=pt(l,11.15,.27),pt(r,11.15,.27),pt((l+r)/2,14.5,.27)
                roof.quad(a,c,pt((l+r)/2,14.5,-3),pt(l,11.15,-3),0x549dcc)
                roof.quad(c,b,pt(r,11.15,-3),pt((l+r)/2,14.5,-3),0x427da9)
                facade._face([facade._v(p,(*hex_rgb(0xf6ddc9),1)) for p in (a,c,b)])


def bridge(data, facade, roof, steel, glow, color):
    # Hold 10.9 local metres under the deck over the road, then descend
    # towards the castle terrace. Keep both ends free of transverse rails.
    deck=data['bridgeDeck']
    grade=lambda z: 12-min(1,max(0,(z+68)/82))*6.0
    for ring in (deck,):
        top=[facade._v((x,grade(z),z),(*hex_rgb(DECK),1)) for x,z in ring]
        facade._face(top)
        for i,((x,z),(u,v)) in enumerate(zip(ring,ring[1:]+ring[:1])):
            h,H=grade(z),grade(v)
            facade.quad((x,h,z),(x,h-1.1,z),(u,H-1.1,v),(u,H,v),TRIM)
            if i in (17,18,35,36):
                continue
            steel.beam((x,h+.48,z),(u,H+.48,v),.13,.96,GLASS_RAIL)
            roof.beam((x,h+1.02,z),(u,H+1.02,v),.23,.17,TRIM)
    for k in [6,13,23,29]:
        x,z=deck[k]
        h=grade(z)
        facade.frustum(x,-5,z,1.32,1.29,h+10.3,TRIM)
        glow.frustum(x,h+3.56,z,1.45,1.45,1.7,DAY_LAMP)
        roof.frustum(x,h+5.26,z,2.02,.12,4.1,0x397cb6)
        roof.frustum(x,h+9.36,z,.25,.1,.96,0xe7bb68)
    path=data['monorail']
    for j,((x,z),(u,v)) in enumerate(zip(path,path[1:])):
        steel.beam((x,16.79,z),(u,16.79,v),.91,1.11,0xa3b6bc)
        roof.beam((x,17.39,z),(u,17.39,v),1.02,.16,0x77c9d6)
        if j%3==0 and z > -65:
            steel.box(x,-5,z,1.04,21.4,1.04,STEEL)
            steel.box(x,15.41,z,1.52,.86,1.52,TRIM)
        if j%5==0:
            color.box(x,16.09,z,.54,.24,.54,0xa7e5ff)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    with open(DATA, encoding="utf-8") as f:
        data = json.load(f)
    facade = BucketBuilder("Park_Facade_Pastel", roughness=0.78, metallic=0.02)
    roof = BucketBuilder("Park_Roof_Trim", roughness=0.55, metallic=0.06)
    steel = BucketBuilder("Ride_Steel", roughness=0.38, metallic=0.23)
    glow = BucketBuilder("Night_Glow_Warm", roughness=0.30, metallic=0.0, emissive_rgb=(1.0, 0.80, 0.48), emissive_strength=1.7)
    color = BucketBuilder("Night_Glow_Color", roughness=0.25, metallic=0.0, emissive_rgb=(0.55, 0.85, 1.0), emissive_strength=2.0)

    village(data, facade, roof, glow)
    rides(data, facade, roof, steel, glow, color)
    bridge(data, facade, roof, steel, glow, color)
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
