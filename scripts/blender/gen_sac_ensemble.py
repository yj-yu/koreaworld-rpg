"""Seoul Arts Center, Seocho. Approximate facade geometry and materials.

OSM contributors, ODbL. Local frame relative to 37.478695, 127.011852,
rotated 0.34 rad. Opera House relation 8439129, fountain way 485885917,
Calligraphy Museum ways 321947902, 486208518 and 486208519.
References for the entrance, columns, low brim and tapered crown
https://mediahub.seoul.go.kr/archives/2000501
https://mediahub.seoul.go.kr/archives/2000504
https://www.sac.or.kr/site/main/content/musicSquare
Heights, service wing outline, paving and static water jets are estimates.

blender -b --python-exit-code 1 -P scripts/blender/gen_sac_ensemble.py -- out/sac-ensemble.glb
npx --no-install gltf-transform quantize out/sac-ensemble.glb out/sac-ensemble.glb --quantize-position 16 --quantize-normal 8
"""
import math
import os
import sys
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
# Retain the original single-model study as an offline export. Do not
# overwrite the two individually streamed game models with this assembly.
OUT_GLB = os.path.abspath(sys.argv[sys.argv.index("--") + 1])
os.makedirs(os.path.dirname(OUT_GLB), exist_ok=True)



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


# Authentic Seoul Arts Center palette: warm pale Korean granite + weathered copper-bronze gat dome
GRANITE_PALE    = 0xded8cc
GRANITE_WARM    = 0xd2cabd
GRANITE_TRIM    = 0xeae4d8
GRANITE_PLAZA   = 0xc4bdb0
GRANITE_SKIRT   = 0x736d64

BRONZE_GAT      = 0x9c7656
BRONZE_DARK     = 0x69503d
BRONZE_PATINA   = 0x7a8d7e
BRONZE_RIB      = 0xb89370

GLASS_LOBBY     = 0x35536c
GLASS_FOYER     = 0x466b88
WATER_POOL      = 0x1c4a66

DAY_WARM_GLOW   = 0x8e7454
DAY_EAVE_GLOW   = 0x9c7c50
DAY_FOUNT_GLOW  = 0x489eb8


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

    def box(self, cx, y0, cz, w, h, d, hex_c, shade=1.0, cap_top=True, cap_bot=False):
        hx, hz = w * 0.5, d * 0.5
        y1 = y0 + h
        x0, x1, z0, z1 = cx - hx, cx + hx, cz - hz, cz + hz
        c0 = hex_rgb(hex_c, shade * 0.94)
        c1 = hex_rgb(hex_c, shade * 1.05)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        b00 = self._v((x0, y0, z0), r0); b10 = self._v((x1, y0, z0), r0)
        b11 = self._v((x1, y0, z1), r0); b01 = self._v((x0, y0, z1), r0)
        t00 = self._v((x0, y1, z0), r1); t10 = self._v((x1, y1, z0), r1)
        t11 = self._v((x1, y1, z1), r1); t01 = self._v((x0, y1, z1), r1)
        faces = [
            (b01, b11, t11, t01),
            (b10, b00, t00, t10),
            (b00, b01, t01, t00),
            (b11, b10, t10, t11),
        ]
        if cap_top:
            faces.append((t01, t11, t10, t00))
        if cap_bot:
            faces.append((b00, b10, b11, b01))
        for vs in faces:
            try:
                self.bm.faces.new(vs).smooth = False
            except ValueError:
                pass

    def frustum(self, cx, cz, r_bot, r_top, y0, y1, segs, hex_c, shade=1.0, cap_top=True, cap_bot=False, smooth=True):
        """Circular cylinder/frustum with verified outward normals."""
        c0 = hex_rgb(hex_c, shade * 0.93)
        c1 = hex_rgb(hex_c, shade * 1.06)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        bvs, tvs = [], []
        for i in range(segs):
            a = (2.0 * math.pi * i) / segs
            ca, sa = math.cos(a), math.sin(a)
            bvs.append(self._v((cx + r_bot * ca, y0, cz + r_bot * sa), r0))
            tvs.append(self._v((cx + r_top * ca, y1, cz + r_top * sa), r1))
        for i in range(segs):
            j = (i + 1) % segs
            try:
                self.bm.faces.new((bvs[j], bvs[i], tvs[i], tvs[j])).smooth = smooth
            except ValueError:
                pass
        if cap_top and r_top > 0.05:
            tc = self._v((cx, y1, cz), r1)
            for i in range(segs):
                j = (i + 1) % segs
                try:
                    self.bm.faces.new((tc, tvs[j], tvs[i])).smooth = False
                except ValueError:
                    pass
        if cap_bot and r_bot > 0.05:
            bc = self._v((cx, y0, cz), r0)
            for i in range(segs):
                j = (i + 1) % segs
                try:
                    self.bm.faces.new((bc, bvs[i], bvs[j])).smooth = False
                except ValueError:
                    pass

    def flared_ring(self, cx, cz, r_in_bot, r_out_bot, r_in_top, r_out_top, y0, y1, segs, hex_c, shade=1.0, smooth=True):
        """Annular flared Korean gat brim/ring shell with outer slope, soffit underside, and top surface."""
        c0 = hex_rgb(hex_c, shade * 0.92)
        c1 = hex_rgb(hex_c, shade * 1.07)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        ob, ot, ib, it = [], [], [], []
        for i in range(segs):
            a = (2.0 * math.pi * i) / segs
            ca, sa = math.cos(a), math.sin(a)
            ob.append(self._v((cx + r_out_bot * ca, y0, cz + r_out_bot * sa), r0))
            ot.append(self._v((cx + r_out_top * ca, y1, cz + r_out_top * sa), r1))
            ib.append(self._v((cx + r_in_bot * ca, y0, cz + r_in_bot * sa), r0))
            it.append(self._v((cx + r_in_top * ca, y1, cz + r_in_top * sa), r1))
        for i in range(segs):
            j = (i + 1) % segs
            for vs, sm in (
                ((ob[j], ob[i], ot[i], ot[j]), smooth),  # outer edge/slope
                ((ot[j], ot[i], it[i], it[j]), smooth),  # top deck (+Y)
                ((ob[i], ob[j], ib[j], ib[i]), False),   # bottom soffit (-Y)
            ):
                try:
                    self.bm.faces.new(vs).smooth = sm
                except ValueError:
                    pass

    def arc_drum(self, cx, cz, rx, rz, y0, y1, ang0, ang1, segs, hex_c, shade=1.0, cap_top=True):
        """Curved glazed foyer arc with guaranteed outward normals."""
        c0 = hex_rgb(hex_c, shade * 0.95)
        c1 = hex_rgb(hex_c, shade * 1.05)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        bvs, tvs = [], []
        for i in range(segs + 1):
            a = ang0 + (ang1 - ang0) * i / segs
            px = cx + rx * math.cos(a)
            pz = cz + rz * math.sin(a)
            bvs.append(self._v((px, y0, pz), r0))
            tvs.append(self._v((px, y1, pz), r1))
        # For increasing angle (ang1 > ang0), (b[i+1], b[i], t[i], t[i+1]) points radially outward
        step_pos = ang1 > ang0
        for i in range(segs):
            vs = (bvs[i + 1], bvs[i], tvs[i], tvs[i + 1]) if step_pos else (bvs[i], bvs[i + 1], tvs[i + 1], tvs[i])
            try:
                self.bm.faces.new(vs).smooth = True
            except ValueError:
                pass
        if cap_top:
            tc = self._v((cx, y1, cz), r1)
            for i in range(segs):
                vs = (tc, tvs[i + 1], tvs[i]) if step_pos else (tc, tvs[i], tvs[i + 1])
                try:
                    self.bm.faces.new(vs).smooth = False
                except ValueError:
                    pass

    def to_object(self):
        bmesh.ops.triangulate(self.bm, faces=self.bm.faces[:])
        mesh = bpy.data.meshes.new(self.name)
        self.bm.to_mesh(mesh)
        color_attr = mesh.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
        vert_cols = [None] * len(self.bm.verts)
        self.bm.verts.ensure_lookup_table()
        for idx, v in enumerate(self.bm.verts):
            vert_cols[idx] = self.vcols.get(v, (1.0, 1.0, 1.0, 1.0))
        for poly in mesh.polygons:
            for li in poly.loop_indices:
                vi = mesh.loops[li].vertex_index
                color_attr.data[li].color = vert_cols[vi]
        self.bm.free()

        mat = bpy.data.materials.new(name=self.name)
        mat.use_nodes = True
        nt = mat.node_tree
        nt.nodes.clear()
        out = nt.nodes.new("ShaderNodeOutputMaterial")
        bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
        vcol = nt.nodes.new("ShaderNodeVertexColor")
        vcol.layer_name = "Color"
        bsdf.inputs["Roughness"].default_value = self.roughness
        bsdf.inputs["Metallic"].default_value = self.metallic
        if self.emissive_rgb is not None and self.emissive_strength > 0.0:
            bsdf.inputs["Emission Color"].default_value = (
                self.emissive_rgb[0], self.emissive_rgb[1], self.emissive_rgb[2], 1.0
            )
            bsdf.inputs["Emission Strength"].default_value = self.emissive_strength
        nt.links.new(vcol.outputs["Color"], bsdf.inputs["Base Color"])
        nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
        mesh.materials.append(mat)

        obj = bpy.data.objects.new(self.name, mesh)
        bpy.context.collection.objects.link(obj)
        return obj


def build_seoul_arts_center(granite, bronze, skirt, glass, warm_glow, fount_glow):
    import sys
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from sac_frontage import build_frontage

    build_frontage(granite, bronze, skirt, glass, warm_glow, fount_glow)
    # Opera House. The recessed lobby faces Music Square along local -X.
    # The edge of the brim extends over the pedestrian arc, clear at ground level.
    x, z = 180, -2
    stone, trim, roof, frame = 0xD7C9BD, 0xEEE5DC, 0x687A74, 0x39454C
    n = 64

    def drum(bucket, low, high, r, top, color, cap=False):
        bucket.frustum(x, z, r, top, low, high, n, color, cap_top=cap)

    def ring(bucket, low, high, inner, r, top, color):
        bucket.flared_ring(x, z, inner, r, inner, top, low, high, n, color)

    def radial(bucket, angle, radius, low, high, width, depth, color):
        # True radial alignment, including the undersides visible from the plaza.
        ca, sa = math.cos(angle), math.sin(angle)
        verts = []
        for y in (low, high):
            for dr, dt in ((0, -1), (1, -1), (1, 1), (0, 1)):
                r, t = radius + dr * depth, dt * width / 2
                point = x + r * ca - t * sa, y, z + r * sa + t * ca
                verts.append(bucket._v(point, (*hex_rgb(color), 1)))
        for face in ((0,1,2,3), (7,6,5,4), (0,4,5,1), (1,5,6,2), (2,6,7,3), (3,7,4,0)):
            bucket.bm.faces.new([verts[k] for k in face])

    drum(skirt, -14, -2.5, 39.7, 39.7, GRANITE_SKIRT, True)
    drum(glass, -2.5, 4.3, 37.3, 37.3, 0x344957)
    # Leave a recessed glazed entrance between two ends of the cladding.
    granite.arc_drum(x, z, 39.5, 39.5, -2.5, 4.3, math.pi+.34, 3*math.pi-.34, 58, stone, cap_top=False)
    ring(granite, 4.25, 4.6, 36.9, 39.8, 39.8, trim)
    drum(glass, 4.6, 7.35, 39.8, 37.5, 0x6B888E)
    drum(granite, 7.35, 11.9, 37.6, 37.6, stone, True)
    ring(granite, 11.84, 12.1, 32, 37.85, 37.85, trim)
    drum(glass, 11.9, 19.4, 33.45, 33.45, 0x597280)
    for y in (12.28, 14.1, 17.5, 18.9):
        ring(bronze, y, y+.11, 33.25, 33.58, 33.58, frame)
    for y in (8.82, 10.32):
        drum(skirt, y, y+.048, 37.64, 37.64, 0x94877B)
    for i in range(n):
        a = math.tau*i/n
        radial(bronze, a, 33.3, 12, 19.4, .13, .34, frame)
        radial(skirt, a, 37.51, 7.4, 11.8, .052, .13, 0xA79A90)
        # Sloped glazing mullions track the radius of the skylight.
        points = []
        for radius, y in ((39.86,4.6),(37.56,7.35)):
            for delta in (-.002,.002):
                point = x+radius*math.cos(a+delta), y, z+radius*math.sin(a+delta)
                points.append(bronze._v(point, (*hex_rgb(0xA4ACAA),1)))
        bronze.bm.faces.new([points[k] for k in (1,0,2,3)])
        if math.pi < a < 1.72*math.pi:
            radial(granite,a,39.55,-12,-2.54,.38,.39,0xAC9E92)
        if i % 2 == 0:
            u, v = x+36.25*math.cos(a), z+36.25*math.sin(a)
            granite.frustum(u,v,.81,.76,12,19.45,10,trim,cap_top=False)
            granite.frustum(u,v,.93,.93,18.96,19.43,10,stone)
            radial(warm_glow,a,33.48,18.38,18.8,2.95,.1,DAY_WARM_GLOW)
        for da in (0, .5):
            radial(bronze,a+da*math.tau/n,37.5,19.23,19.7,.26,11.7,0x796E60)

    # Retaining wall courses on the downhill approach and the entrance landing.
    for height in (-9.5, -6.2, -2.8):
        ring(granite,height,height+.23,39.55,39.92,39.92,0xB9A796)
    granite.box(139,-7,-2,8.6,4.54,23,stone)
    for lane, count in ((-10,18),(-5,13),(0,7),(5,3)):
        for i in range(count):
            granite.box(134.51-i*.38,-7,lane,.38,4.54-i*.16,5,trim if i%2 else stone)
    # Rounded vestibule canopy, doors, handles and crossbars.
    granite.frustum(142.2,z,8.6,8.6,3.7,4.8,32,trim,cap_bot=True)
    for dz in (-7,7):
        granite.frustum(136.4,z+dz,.48,.48,-3,3.8,10,stone)
    for j in range(-7,8):
        a = math.pi+j*.043
        radial(bronze,a,37.18,-2.5,4.22,.12,.29,frame)
        if abs(j)<5 and j%2:
            radial(bronze,a+.005,37.4,-1.45,-.54,.06,.18,0xC4A479)
    ring(bronze, .93, 1.08, 37.15, 37.46, 37.46, frame)
    # Low rolled brim and narrow crown, as seen from the square.
    ring(granite,19.34,19.75,32.8,49.8,50,0xB6A18A)
    ring(bronze,19.75,20.15,31,50.55,50.6,0x3B4948)
    for low, high, r, end in ((20.15,21.5,50.6,48.6),(21.5,22.8,48.6,44.5),
                              (22.8,23.7,44.5,37),(23.7,24.25,37,10)):
        drum(bronze,low,high,r,end,roof)
    for low,high,r,end in ((24.25,25.2,10,8),(25.2,35.5,8,6.7),
                           (35.5,36.1,6.7,5.8),(36.1,36.5,5.8,3.8)):
        drum(bronze,low,high,r,end,0x475D5B,high==36.5)

    # Backstage and service wing, stepped back from the curved vehicle approach.
    for cx,cz,w,d,top in ((218,-11,51,76,17),(251,-16,29,33,12),(207,38,35,28,15),(188,51,31,24,12)):
        skirt.box(cx,-18,cz,w,20,d,0x91877B)
        granite.box(cx,2,cz,w,top-2,d,stone)
        bronze.box(cx,top,cz,w+.4,.48,d+.4,roof)
        for y in (5.1,9.4):
            glass.box(cx,y,cz,w+.11,1.32,d+.11,GLASS_FOYER)

        for j in range(1, int(w/3)):
            for end in (-1,1):
                bronze.box(cx-w/2+3*j,4.98,cz+end*d/2,.14,5.9,.19,frame)
        for j in range(1, int(d/3)):
            for end in (-1,1):
                bronze.box(cx+end*w/2,4.98,cz-d/2+3*j,.19,5.9,.14,frame)
        for y in (-10,-6,-2,1.9):
            granite.box(cx,y,cz,w+.19,.19,d+.19,stone)
    # Calligraphy museum on the opposite side of the promenade.
    skirt.box(-20,-8,44.5,81,10,29,GRANITE_SKIRT)
    granite.box(-20,2,44.5,81,12.7,29,stone)
    glass.box(-20,2,29.9,74,10.5,.45,GLASS_LOBBY)
    for i in range(19):
        granite.box(-56+4*i,2,29.38,.56,11.6,1.04,trim)
    bronze.box(-20,14.7,44.5,82,1.3,30,roof,cap_bot=True)
    granite.box(-25,16,46,52,7,21,stone)
    bronze.box(-25,23,46,53,.6,22,roof)

    # World Music Fountain, two curtains of thin arcing streams and clustered jets.
    skirt.box(94,-3,35,41,5.4,16,GRANITE_SKIRT)
    glass.box(94,2.4,35,40.5,.08,15.5,WATER_POOL)
    for side in (-1,1):
        granite.box(94,2.4,35+side*7.8,41,.26,.48,trim)
        granite.box(94+side*20.25,2.4,35,.5,.26,15.15,trim)
        for i in range(18):
            cx=77+2*i
            for segment in range(6):
                points=[]
                for t in (segment/6,(segment+1)/6):
                    for dx in (-.05,.05):
                        point=(cx+dx,2.48+11*t*(1-t),35+side*(6.9-5.4*t))
                        points.append(fount_glow._v(point,(*hex_rgb(0xB9E1E5),1)))
                fount_glow.bm.faces.new([points[k] for k in (0,1,3,2)])
    for i in range(7):
        cx=79+5*i
        peak=4.8+5.6*(1-abs(i-3)/3)
        for j in range(9):
            a=math.tau*j/8
            r=0 if j==8 else .81
            fount_glow.frustum(cx+r*math.cos(a),35+r*math.sin(a),.14,.045,2.48,
                               peak-r*(1+.55*math.sin(3*a)),5,0xBCE2EB,cap_top=False)


    # Bake local paving onto the same 10 m height tiles as the pedestrian camera.
    import struct
    from functools import lru_cache
    from sac_frontage import _lantern, MUSIC_SQUARE, SQUARE_LIGHTS

    @lru_cache(None)
    def terrain_tile(tx, tz):
        path = os.path.join(OUT_DIR, '..', '..', 'chunks', f'height_{tx}_{tz}.bin')
        with open(path, 'rb') as stream:
            return stream.read()

    def grade(x, z):
        u = (2987.012 + math.cos(.34)*x + math.sin(.34)*z)/10
        v = (9741.965 - math.sin(.34)*x + math.cos(.34)*z)/10
        data = terrain_tile(int(u//100), int(v//100))
        _, _, _, cell, count, halo = struct.unpack_from('<HhhHHH', data, 4)
        assert cell == 10
        y = 0
        for i in (0, 1):
            for j in (0, 1):
                index = (int(v)%100+halo+j)*count+int(u)%100+halo+i
                height = struct.unpack_from('<h', data, 16+2*index)[0]/10
                y += height * abs(1-i-u%1) * abs(1-j-v%1)
        return y - 76.88

    def pave(left, right, back, front):
        for x in range(left, right, 3):
            for z in range(back, front, 3):
                shade = 0xB1A294 if (x-left)%15==0 else (0xC6BEB4 if z%2 else 0xC2B9AE)
                if 27 <= x < 63 and 15 <= z < 24:
                    shade = 0x779357
                if 36 <= x < 66 and -6 <= z < 3:
                    shade = 0x788F55
                verts = [granite._v((u, grade(u,v)+(.23 if 72 <= u <= 141 and -15 <= v <= 27 else .085), v), (*hex_rgb(shade),1))
                         for u,v in ((x,z),(x,z+3),(x+3,z+3),(x+3,z))]
                granite.bm.faces.new(verts)

    for rect in MUSIC_SQUARE:
        pave(*rect)
    for x,z in SQUARE_LIGHTS:
        _lantern(granite,bronze,warm_glow,x,grade(x,z)+.08,z)


    # North approach from Banpo-daero. The entrance node is close to (177,-53).
    # The terraced landing and canopy are estimates over the sloping DEM.
    for x in (162,192):
        for z in (-108,-87,-69):
            y = grade(x,z)
            granite.box(x,y-1,z,2.5,1.4,2.5,stone)
            _lantern(granite,bronze,warm_glow,x,y+.4,z)
    for i in range(17):
        granite.box(177,-12,-51.2-i*.42,20,3.64-i*.16,.42,
                    0xC2BAAC if i%2 else 0xC9C0B1)
    granite.box(177,-12,-44.9,20,3.64,12.2,stone)
    glass.box(177,-8.35,-44.8,18,6.6,9.4,0x406069)
    granite.box(177,-1.77,-45.7,21,.65,12.9,trim,cap_bot=True)
    for i in range(13):
        u = 168+1.5*i
        bronze.box(u,-8.36,-49.57,.13,6.6,.23,frame)
        if i%4==0:
            granite.frustum(u,-51,.32,.32,-8.36,-1.75,10,trim)
    for y in (-5.23,-2.25):
        bronze.box(177,y,-49.6,18,.15,.24,frame)
    for side in (-1,1):
        for i in range(0,17,4):
            bronze.box(177+side*9.1,-8.36-.16*i,-51.2-.42*i,.09,1.04,.09,frame)
        for i in range(16):
            bronze.box(177+side*9.1,-7.43-.16*i,-51.41-.42*i,.11,.17,.44,frame)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    granite    = BucketBuilder("SAC_Pale_Granite",         roughness=0.62, metallic=0.06)
    bronze     = BucketBuilder("SAC_Gat_Bronze_Roof",      roughness=0.42, metallic=0.48)
    skirt      = BucketBuilder("SAC_Granite_Skirt",        roughness=0.74, metallic=0.05)
    glass      = BucketBuilder("SAC_Curved_Glass",         roughness=0.14, metallic=0.66)
    warm_glow  = BucketBuilder("SAC_Lobby_Warm_Glow",      roughness=0.20, metallic=0.08,
                               emissive_rgb=(1.00, 0.80, 0.44), emissive_strength=1.85)
    fount_glow = BucketBuilder("SAC_Fountain_Accent_Glow", roughness=0.18, metallic=0.12,
                               emissive_rgb=(0.40, 0.88, 1.00), emissive_strength=1.95)

    build_seoul_arts_center(granite, bronze, skirt, glass, warm_glow, fount_glow)

    objs = [b.to_object() for b in (granite, bronze, skirt, glass, warm_glow, fount_glow)]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[seoul-arts-center] Built {len(objs)} meshes, {total_tris} tris:")
    for o in objs:
        print(f"  - {o.name}: {len(o.data.polygons)} tris, {len(o.data.vertices)} verts")

    bpy.ops.export_scene.gltf(
        filepath=OUT_GLB,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_normals=True,
        export_attributes=True,
        export_materials="EXPORT",
        export_texcoords=False,
        export_tangents=False,
        export_lights=False,
        export_cameras=False,
        export_animations=False,
    )
    size = os.path.getsize(OUT_GLB)
    print(f"[seoul-arts-center] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
