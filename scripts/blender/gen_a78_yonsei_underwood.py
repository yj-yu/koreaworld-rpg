"""Yonsei University Underwood Hall (Seoul), Blender 4, MIT.

    blender -b -t 1 --python-exit-code 1 -P scripts/blender/gen_a78_yonsei_underwood.py
    f=public/models/heroes/yonsei-underwood.glb
    npx --no-install gltf-transform quantize "$f" "$f" --quantize-position 16 --quantize-normal 8

Uses the existing survey footprint from chunk c_-7_0, building 99.
Proportions and summer ivy estimated from Wikimedia Commons photographs
File:20230624 연세대학교 언더우드홀.jpg and File:Yonsei University Underwood Hall.jpg.
All six meshes use vertex colours, without external images or animation.
"""
import random
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "yonsei-underwood.glb")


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


# Authentic Yonsei University Underwood Hall Collegiate Gothic palette
GRANITE_MAIN   = 0x8e8d88
GRANITE_ASHLAR = 0x7d7c77
GRANITE_BASE   = 0x62615d
GRANITE_BUTT   = 0x989690

LIME_TRIM      = 0xd6cfc0
LIME_TRACERY   = 0xe2dcd0
LIME_STEP      = 0xcbc5b8

SLATE_DARK     = 0x2f363e
SLATE_RIDGE    = 0x3f4750

IVY_DEEP       = 0x2d5128
IVY_RICH       = 0x3b6733
IVY_LIGHT      = 0x4b7a3f

GLASS_GOTHIC   = 0x233344
GLASS_TOWER    = 0x1e2c3c

DAY_LANTERN    = 0x3e5266
DAY_CLOCK      = 0xd8d0be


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
        c0 = hex_rgb(hex_c, shade * 0.93)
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

    def gable_prism_x(self, cx, cz, y0, ridge_h, length_x, width_z, hex_c, shade=1.0):
        """Pitched gabled roof prism with ridge running along X (length_x) and eaves span width_z."""
        hx, hz = length_x * 0.5, width_z * 0.5
        x0, x1 = cx - hx, cx + hx
        z0, z1 = cz - hz, cz + hz
        yr = y0 + ridge_h
        c0 = hex_rgb(hex_c, shade * 0.93)
        c1 = hex_rgb(hex_c, shade * 1.08)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        w_n = self._v((x0, y0, z0), r0); w_s = self._v((x0, y0, z1), r0); w_t = self._v((x0, yr, cz), r1)
        e_n = self._v((x1, y0, z0), r0); e_s = self._v((x1, y0, z1), r0); e_t = self._v((x1, yr, cz), r1)
        for vs in (
            (w_s, e_s, e_t, w_t),  # South roof slope (+Z)
            (e_n, w_n, w_t, e_t),  # North roof slope (-Z)
            (w_n, w_s, w_t),       # West gable triangle (-X)
            (e_s, e_n, e_t),       # East gable triangle (+X)
            (w_n, e_n, e_s, w_s),  # Underside soffit
        ):
            try:
                self.bm.faces.new(vs).smooth = False
            except ValueError:
                pass

    def face(self, points, color, shade=1.0):
        rgba = (*hex_rgb(color, shade), 1.0)
        self.bm.faces.new([self._v(pt, rgba) for pt in points]).smooth = False

    def disc_z(self, cx, cy, z_face, radius, segs, hex_c, shade=1.0, facing_pos_z=True):
        """Circular gothic clock dial or rose medallion on a Z-normal facade."""
        c = hex_rgb(hex_c, shade)
        rc = (c[0], c[1], c[2], 1.0)
        vc = self._v((cx, cy, z_face), rc)
        ring = []
        for i in range(segs):
            a = (2.0 * math.pi * i) / segs
            ring.append(self._v((cx + radius * math.cos(a), cy + radius * math.sin(a), z_face), rc))
        for i in range(segs):
            j = (i + 1) % segs
            vs = (vc, ring[i], ring[j]) if facing_pos_z else (vc, ring[j], ring[i])
            try:
                self.bm.faces.new(vs).smooth = False
            except ValueError:
                pass

    def quad_z(self, cx, y0, z_face, w, h, hex_c, shade=1.0, facing_pos_z=True):
        """Outward-facing flush architectural panel on a Z-normal wall (2 tris, 4 verts)."""
        hx = w * 0.5
        c0 = hex_rgb(hex_c, shade * 0.94)
        c1 = hex_rgb(hex_c, shade * 1.06)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        b0 = self._v((cx - hx, y0, z_face), r0)
        b1 = self._v((cx + hx, y0, z_face), r0)
        t1 = self._v((cx + hx, y0 + h, z_face), r1)
        t0 = self._v((cx - hx, y0 + h, z_face), r1)
        vs = (b0, b1, t1, t0) if facing_pos_z else (b1, b0, t0, t1)
        try:
            self.bm.faces.new(vs).smooth = False
        except ValueError:
            pass

    def quad_x(self, x_face, y0, cz, d, h, hex_c, shade=1.0, facing_pos_x=True):
        """Outward-facing flush architectural panel on an X-normal wall (2 tris, 4 verts)."""
        hz = d * 0.5
        c0 = hex_rgb(hex_c, shade * 0.94)
        c1 = hex_rgb(hex_c, shade * 1.06)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        b0 = self._v((x_face, y0, cz - hz), r0)
        b1 = self._v((x_face, y0, cz + hz), r0)
        t1 = self._v((x_face, y0 + h, cz + hz), r1)
        t0 = self._v((x_face, y0 + h, cz - hz), r1)
        vs = (b1, b0, t0, t1) if facing_pos_x else (b0, b1, t1, t0)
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


def build_yonsei_underwood(granite, lime, slate, ivy, glass, glow):
    # Keep the survey centre, hill skirt and the existing courtyard approach.
    cx, cz = -.95, 3.50
    base, eave = 3.4, 14.6
    rng = random.Random(1925)
    granite.box(cx, -3.5, cz, 52.8, base+3.5, 15.6, GRANITE_BASE)
    lime.box(cx, 3.05, cz, 53.3, .42, 16.1, LIME_TRIM)
    granite.box(cx, base, cz, 51.20, eave-base, 13.6, GRANITE_MAIN)
    slate.gable_prism_x(cx, cz, eave-.05, 3.25, 52.40, 14.72, SLATE_DARK)
    slate.box(cx, 17.71, cz, 52.48, .25, .32, SLATE_RIDGE)
    for side in (-1, 1):
        slate.box(cx, 14.36, cz+side*7.12, 52.4, .23, .49, SLATE_RIDGE)
        for i in range(1, 9):
            slate.box(cx, 14.54+i*.35, cz+side*(7.36-i*.79), 52.3, .075, .09, 0x51565B)
        # Gable infill at the two short ends.
        edge = cx+25.62*side
        granite.face([(edge, 14.59, cz+6.8*side), (edge, 14.59, cz-6.8*side),
                      (edge, 17.65, cz)], GRANITE_ASHLAR)
        for z in (cz-4.25, cz, cz+4.25):
            for y in (4.72, 9.47):
                lime.quad_x(edge+.04*side, y, z, 2.58, 3.72, LIME_TRIM, facing_pos_x=side>0)
                glass.quad_x(edge+.08*side, y+.13, z, 2.29, 3.43, GLASS_GOTHIC, facing_pos_x=side>0)
                lime.quad_x(edge+.11*side, y+.13, z, .15, 3.43, LIME_TRIM, facing_pos_x=side>0)
                lime.quad_x(edge+.11*side, y+2.29, z, 2.29, .15, LIME_TRIM, facing_pos_x=side>0)

    def foliage(x, y, z, width, height, count):
        # A broken, faceted skyline and lower edge. Leaves are part of
        # the existing ivy batch, with no alpha cards or per-frame wind.
        for i in range(count):
            px = x+rng.uniform(-.5, .5)*width
            py = y+rng.random()*height
            r = rng.uniform(.12, .36)
            pz = z+rng.uniform(.04, .27)
            leaf = [(px-.91*r, py+.40*r, pz), (px+.1*r, py-1.25*r, pz+.1),
                    (px+r, py+.27*r, pz), (px, py+.91*r, pz-.04)]
            ivy.face(leaf, rng.choice([IVY_DEEP, IVY_RICH, IVY_LIGHT]), rng.uniform(.7, 1.18))

    def bay(x, y, z, width, height, count, lit, front=True):
        # A deep shadow reveal around joined casements, stained transoms
        # over tall clear lights, pale stone lintels and projecting sills.
        sign = 1 if front else -1
        def pane(batch, py, dz, w, h, col, dx=0):
            batch.quad_z(x+dx, py, z+sign*dz, w, h, col, facing_pos_z=front)
        pane(granite, y-.16, .02, width+.32, height+.36, 0x54524D)
        pane(lime, y-.09, .048, width+.15, height+.18, LIME_TRACERY)
        pane(glass, y, .07, width, height, GLASS_TOWER)
        for i in range(count):
            px = width*((i+.5)/count-.5)
            pane(glow if lit else glass, y+.09, .10, width/count-.16, height*.61,
                 DAY_LANTERN if lit else GLASS_GOTHIC, px)
            pane(glass, y+height*.69, .10, width/count-.15, height*.275, 0x506369, px)
            pane(lime, y+height*.69, .13, .052, height*.28, LIME_TRACERY, px)
            if i:
                pane(lime, y, .154, .113, height, LIME_TRIM, px-width/(2*count))
        pane(lime, y+height*.635, .162, width+.12, .115, LIME_TRIM)
        lime.box(x, y-.24, z+sign*.10, width+.50, .18, .38 if front else .20, LIME_STEP)
        lime.box(x, y+height+.07, z+sign*.09, width+.39, .16, .28 if front else .20, LIME_TRIM)

    # Photograph-facing elevation has two rows of continuous casements
    # above the partly exposed cellar. The courtyard side carries thick ivy.
    bays = [(8.57, 4.55, 4), (15.47, 4.76, 4), (22.30, 2.55, 2)]
    for front, face_z in [(True, 10.30), (False, -3.30)]:
        for side in (-1, 1):
            for j, (dist, w, lights) in enumerate(bays):
                x = cx+side*dist
                for k, y in enumerate([4.70, 9.47]):
                    lit = (j+k+(side>0)+front) % 3 == 1
                    bay(x, y, face_z+.14 if front else face_z, w, 3.49, lights, lit, front)
                bay(x, 1.32, 11.34 if front else -4.34, w-.42, 1.26, lights, False, front)
            if front:
                for off, width in [(5.67, .97), (11.93, 1.90), (19.46, 2.74), (24.69, 1.61)]:
                    px = cx + side*off
                    ivy.box(px, 3.48, 10.24, width, 10.94, .68, IVY_DEEP)
                    foliage(px, 3.55, 10.48, width, 10.83, 52)
                for y, h in [(3.45, 1.02), (8.42, .83), (13.23, 1.08)]:
                    ivy.box(cx+side*15.28, y, 10.32, 20.05, h, .36, IVY_DEEP)
                    foliage(cx+side*15.28, y, 10.45, 19.8, h, 94)

    # Compact central tower with a flat parapet and a projecting three-light
    # bay. Its rear sits in the main roof. No dormers or corner pinnacles.
    granite.box(cx, base, 4.55, 10.35, 19.58, 11.86, GRANITE_ASHLAR)
    ivy.box(cx, 3.48, 10.55, 10.31, 19.48, .30, IVY_DEEP)
    slate.box(cx, 22.94, 4.55, 10.54, .22, 12.14, SLATE_RIDGE)
    for side in (-1, 1):
        px = cx+side*3.86
        ivy.box(px, 3.47, 11.3, 1.98, 19.51, 1.78, IVY_DEEP)
        ivy.box(px, 3.5, 12.13, 1.32, 14.82, .61, IVY_RICH)
        foliage(px, 3.54, 12.36, 1.72, 14.51, 133)
        foliage(px, 18.08, 12.14, 1.98, 4.94, 48)
        slate.box(px, 22.98, 11.30, 2.03, .15, 1.89, SLATE_RIDGE)
        for story in (8.52, 13.22, 18.18):
            bay(cx+side*2.37, story, -1.41, 2.86, 3.11, 3, story == 13.22, False)
    granite.box(cx, 7.67, 11.16, 5.94, 12.53, 1.86, GRANITE_ASHLAR)
    for y in (8.53, 13.18):
        bay(cx, y, 12.22, 4.60, 3.42, 3, y > 10)
        for side in (-1, 1):
            lime.box(cx+side*2.51, y-.28, 12.19, .31, 3.96, .54, LIME_TRIM)
        lime.box(cx, y-.50, 12.19, 5.48, .26, .70, LIME_TRIM)
        ivy.box(cx, y+3.70, 12.17, 5.67, .39, .48, IVY_DEEP)
        foliage(cx, y+3.76, 12.39, 5.58, .42, 34)
    for side in (-1, 1):
        for z in (4.42, 8.04):
            glass.quad_x(cx+5.21*side, 18.05, z, 1.47, 3.26, GLASS_GOTHIC, facing_pos_x=side>0)
            lime.quad_x(cx+5.25*side, 18.05, z, .15, 3.26, LIME_TRIM, facing_pos_x=side>0)
    # Dressed stone clock surround immediately below the mastheads.
    lime.box(cx, 17.52, 12.02, 5.66, .29, .70, LIME_TRIM)
    granite.box(cx, 17.81, 11.31, 5.40, 5.53, 1.72, GRANITE_BUTT)
    for i in range(5):
        for j in range(7):
            granite.quad_z(cx+(i-2)*1.06, 17.85+j*.77, 12.18, 1.035, .745,
                           rng.choice([0x9C9892, 0x8C8882, 0xA39E98]))
    for i in range(-2, 3):
        slate.quad_z(cx+i*.87, 18.21, 12.25, .64, 1.01, SLATE_DARK)
        lime.quad_z(cx+i*.87, 18.65, 12.29, .66, .08, LIME_TRIM)
    lime.box(cx, 19.48, 12.10, 5.48, .21, .60, LIME_TRIM)
    lime.box(cx, 23.23, 11.49, 5.64, .25, 1.82, LIME_TRIM)
    for batch, z, radius, color in [(lime, 12.31, 1.49, LIME_STEP), (slate, 12.34, 1.28, 0x514C41),
                                    (glow, 12.38, 1.09, DAY_CLOCK)]:
        batch.disc_z(cx, 21.40, z, radius, 32, color)
    for hour in range(12):
        angle = hour*math.pi/6
        slate.disc_z(cx+.90*math.cos(angle), 21.40+.90*math.sin(angle), 12.43, .055, 6, SLATE_DARK)
    slate.box(cx, 21.33, 12.44, .105, .80, .064, SLATE_DARK)
    slate.box(cx-.29, 21.35, 12.44, .57, .108, .065, SLATE_DARK)
    for side in (-1, 1):
        lime.box(cx+side*1.73, 23.33, 9.18, .12, 5.26, .12, LIME_TRIM)
        lime.box(cx+side*1.73, 23.39, 9.18, .30, .54, .30, LIME_STEP)

    # Draped flags use a few opaque strips, with the folds and the geometry
    # of the Taegeukgi baked into the same batches as the masonry.
    def flag(pole_x, national):
        def point(u, v, layer=0):
            return (pole_x+u, 27.77+v-.166*u, 9.18+.085*math.sin(4.15*u)+layer)
        for i in range(12):
            a, b = i*.14, (i+1)*.14
            lime.face([point(a, -.56), point(b, -.56), point(b, .56), point(a, .56)],
                      0xF2F0E9 if national else 0x193C76)
        if not national:
            # Plain school-blue field. Leave the university seal off at this scale.
            return
        tilt = math.atan2(2, 3)
        def polar(r, a, layer=.021):
            return point(.84+r*math.cos(a), r*math.sin(a), layer)
        for i in range(24):
            a = i*math.pi/12-tilt
            lime.face([point(.84, 0, .021), polar(.28, a), polar(.28, a+math.pi/12)],
                      0xCD2E3A if i < 12 else 0x0A4787)
        for sign in (-1, 1):
            u, v = .84+sign*.14*math.cos(tilt), -sign*.14*math.sin(tilt)
            for i in range(10):
                a = i*math.pi/10-tilt+(math.pi if sign < 0 else 0)
                def edge(t):
                    return point(u+.14*math.cos(t), v+.14*math.sin(t), .043)
                lime.face([point(u, v, .043), edge(a), edge(a+math.pi/10)],
                          0xCD2E3A if sign < 0 else 0x0A4787)
        for angle, broken in [(math.pi-tilt, ()), (tilt, (0, 2)), (math.pi+tilt, (1,)), (-tilt, (0, 1, 2))]:
            def mark(radius, offset):
                return point(.84+radius*math.cos(angle)-offset*math.sin(angle),
                             radius*math.sin(angle)+offset*math.cos(angle), .028)
            for i in range(3):
                r = .421+.070*i
                bars = [(-.14, -.013), (.013, .14)] if i in broken else [(-.14, .14)]
                for lo, hi in bars:
                    slate.face([mark(r, lo), mark(r+.046, lo), mark(r+.046, hi), mark(r, hi)], 0x171719)

    flag(cx-1.73, True)
    flag(cx+1.73, False)

    # Recessed entry with individual arch stones and glass double doors.
    granite.box(cx, 3.36, 11.62, 5.73, 4.32, 2.08, GRANITE_MAIN)
    slate.quad_z(cx, 3.42, 12.72, 3.45, 2.47, SLATE_DARK)
    def archpt(i, radius, z):
        a = math.pi*i/16
        return (cx+radius*math.cos(a), 5.72+radius*.78*math.sin(a), z)
    for i in range(16):
        slate.face([(cx, 5.72, 12.74), archpt(i, 1.75, 12.74), archpt(i+1, 1.75, 12.74)], SLATE_DARK)
        for low, high, z, col in [(1.76, 2.15, 12.84, LIME_STEP), (2.17, 2.30, 12.89, LIME_TRIM)]:
            lime.face([archpt(i, low, z), archpt(i, high, z),
                       archpt(i+.98, high, z), archpt(i+.98, low, z)], col, .98 if i%2 else 1.06)
    for side in (-1, 1):
        lime.box(cx+side*2.02, 3.40, 12.71, .56, 2.35, .37, LIME_STEP)
        lime.box(cx+side*2.02, 5.66, 12.78, .70, .21, .42, LIME_TRIM)
        slate.box(cx+side*2.50, 5.04, 12.81, .31, .89, .31, SLATE_DARK)
        glow.box(cx+side*2.50, 5.14, 12.87, .26, .63, .36, 0xE3D3AD)
        for i in range(3):
            glass.quad_z(cx+side*.74, 3.75+i*.73, 12.77, 1.31, .64, 0x405164)
        lime.box(cx+side*.13, 4.32, 12.79, .05, .54, .065, LIME_TRIM)
    for i in range(-2, 3):
        glow.quad_z(cx+i*.48, 5.99, 12.76, .40, .74-.10*i*i, DAY_LANTERN)
    # More, lower treads within the original approach footprint.
    lime.box(cx, -3., 12.35, 7.86, 6.44, 1.87, LIME_STEP)
    for i in range(15):
        top, z = 3.43-.219*(i+1), 13.39+.22*i
        lime.box(cx, -3., z, 7.84, top+3, .226, LIME_STEP)
        for side in (-1, 1):
            granite.box(cx+side*4.19, -3., z, .56, top+3.74, .226, GRANITE_ASHLAR)
            lime.box(cx+side*4.19, top+.74, z, .67, .14, .229, LIME_TRIM)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    granite = BucketBuilder("YONSEI_Grey_Granite",     roughness=0.72, metallic=0.04)
    lime    = BucketBuilder("YONSEI_Limestone_Trim",   roughness=0.58, metallic=0.06)
    slate   = BucketBuilder("YONSEI_Dark_Slate_Roof",  roughness=0.52, metallic=0.16)
    ivy     = BucketBuilder("YONSEI_Ivy_Foliage",      roughness=0.86, metallic=0.02)
    glass   = BucketBuilder("YONSEI_Gothic_Glass",     roughness=0.12, metallic=0.66)
    glow    = BucketBuilder("YONSEI_Warm_Campus_Glow", roughness=0.20, metallic=0.08,
                            emissive_rgb=(1.00, 0.80, 0.44), emissive_strength=1.90)

    build_yonsei_underwood(granite, lime, slate, ivy, glass, glow)

    import sys
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from yonsei_quad import build_quad
    build_quad(granite, lime, slate, ivy, glass, glow)

    objs = [b.to_object() for b in (granite, lime, slate, ivy, glass, glow)]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[yonsei-underwood] Built {len(objs)} meshes, {total_tris} tris:")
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
    print(f"[yonsei-underwood] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
