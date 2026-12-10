"""
scripts/blender/gen_a61_bank_of_korea.py -- Blender 4.0.2 Headless Hero Landmark Generator (ISC License)

A61 Jung-gu Namdaemun-ro 39 Bank of Korea Money Museum (한국은행 화폐박물관, Historic Site No. 280, Tatsuno Kingo 1912)
(37.562066, 126.980464, ry = +0.639 rad, demY = 46.81 m, h = 26.8 m, replacing c_0_0 #118 & wrong 60 m hlod #16876)
Zero-JS GLB Hero Asset (`public/models/heroes/bank-of-korea.glb`, +0 B JS), paired with
`farShapes["bank-of-korea"]` in `public/data/landmarks-meta.json`.

Architecture (strictly within exact surveyed footprint of c_0_0 #118; +Z faces SE directly across
the Bank of Korea Fountain Plaza toward A59 Shinsegae Main Store; east outer turret at X = +32.8 m
leaves 1.5 m clear sidewalk buffer before Namdaemun-ro r#37 curb at +34.3 m; preserves Shinsegae A59,
modern BOK main annex c_0_0 #117/#114, SC First Bank & surrounding roads 100% untouched):
  - Deep -4.00 m rusticated pale-grey granite foundation skirt absorbing 45.95..47.65 m terrain grade.
  - Symmetrical 1912 Tatsuno Kingo French Renaissance Revival granite masterpiece (front span 60.0 m):
    rusticated ground-floor arched arcade, piano nobile pale Korean granite ashlar facade with
    classical pilasters & bracketed dentil cornice, projecting central classical pediment portico
    with 6 paired Ionic granite columns, twin projecting front end pavilions, steep charcoal-slate
    mansard roofs with granite-framed dormer windows, matching rear courtyard granite wings,
    and the 3 iconic weathered verdigris copper-patina Baroque cupolas (tall central cupola dome
    with lantern & finial spire + twin flanking circular corner turret domes with finials).
  - Warm architectural heritage floodlighting + glowing arched museum windows & illuminated cupola
    drum oculi at night (night k = 1; dark bronze heritage glazing at noon k = 0).

6 merged PBR meshes (6 Draw Calls total, zero embedded textures, vertex-colored COLOR_0):
  1. Pale_Granite_Masonry       (roughness 0.74, metallic 0.04, non-emissive)
  2. Rusticated_Granite_Plinth  (roughness 0.82, metallic 0.04, non-emissive)
  3. Charcoal_Slate_Mansard     (roughness 0.62, metallic 0.14, non-emissive)
  4. Verdigris_Copper_Cupolas   (roughness 0.36, metallic 0.58, non-emissive)
  5. Dark_Bronze_Arched_Windows (roughness 0.18, metallic 0.64, non-emissive)
  6. Heritage_Floodlight_Glow   (roughness 0.24, metallic 0.08, warm heritage amber-gold night illumination)

Usage:
  /usr/bin/blender --background --python-exit-code 1 --python scripts/blender/gen_a61_bank_of_korea.py
"""
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "bank-of-korea.glb")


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


# Authentic 1912 Korean pale granite, charcoal slate & verdigris copper palette
GRANITE_PALE    = 0xd8d3c8
GRANITE_LIGHT   = 0xe5e0d4
GRANITE_CORNICE = 0xede8dc
GRANITE_SHADOW  = 0xbeb8ac

RUSTIC_SKIRT    = 0x56534e
RUSTIC_BASE     = 0xa8a296
RUSTIC_BAND     = 0x918b80

SLATE_ROOF      = 0x343a42
SLATE_RIDGE     = 0x474f59

COPPER_PATINA   = 0x5aa08c
COPPER_LIGHT    = 0x72b8a2
COPPER_DARK     = 0x3e7668
FINIAL_BRONZE   = 0x8e7c58

BRONZE_FRAME    = 0x262320
BRONZE_GLASS    = 0x1e2832

DAY_WIN_GLOW    = 0x2a323b
DAY_UPLIGHT     = 0xc9c2b4

SKIRT_Y = -4.00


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
        c1 = hex_rgb(hex_c, shade * 1.04)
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

    def frustum_box(self, cx, y0, cz, w0, d0, w1, d1, h, hex_c, shade=1.0, cap_top=True):
        """Outward-normal tapered rectangular mansard roof prism."""
        hx0, hz0 = w0 * 0.5, d0 * 0.5
        hx1, hz1 = w1 * 0.5, d1 * 0.5
        y1 = y0 + h
        c0 = hex_rgb(hex_c, shade * 0.92)
        c1 = hex_rgb(hex_c, shade * 1.06)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        b00 = self._v((cx - hx0, y0, cz - hz0), r0); b10 = self._v((cx + hx0, y0, cz - hz0), r0)
        b11 = self._v((cx + hx0, y0, cz + hz0), r0); b01 = self._v((cx - hx0, y0, cz + hz0), r0)
        t00 = self._v((cx - hx1, y1, cz - hz1), r1); t10 = self._v((cx + hx1, y1, cz - hz1), r1)
        t11 = self._v((cx + hx1, y1, cz + hz1), r1); t01 = self._v((cx - hx1, y1, cz + hz1), r1)
        faces = [
            (b01, b11, t11, t01),
            (b10, b00, t00, t10),
            (b00, b01, t01, t00),
            (b11, b10, t10, t11),
        ]
        if cap_top:
            faces.append((t01, t11, t10, t00))
        for vs in faces:
            try:
                self.bm.faces.new(vs).smooth = False
            except ValueError:
                pass

    def cylinder(self, cx, y0, cz, r_bot, r_top, h, n_seg, hex_c, shade=1.0, cap_top=True, cap_bot=False, smooth=False):
        """Verified outward-normal circular/polygonal frustum."""
        y1 = y0 + h
        c0 = hex_rgb(hex_c, shade * 0.94)
        c1 = hex_rgb(hex_c, shade * 1.04)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        bot, top = [], []
        for i in range(n_seg):
            a = 2.0 * math.pi * i / n_seg
            ca, sa = math.cos(a), math.sin(a)
            bot.append(self._v((cx + r_bot * ca, y0, cz + r_bot * sa), r0))
            top.append(self._v((cx + r_top * ca, y1, cz + r_top * sa), r1))
        for i in range(n_seg):
            j = (i + 1) % n_seg
            try:
                f = self.bm.faces.new((bot[j], bot[i], top[i], top[j]))
                f.smooth = smooth
            except ValueError:
                pass
        if cap_top and r_top > 0.01:
            try:
                self.bm.faces.new(list(reversed(top))).smooth = False
            except ValueError:
                pass
        if cap_bot and r_bot > 0.01:
            try:
                self.bm.faces.new(bot).smooth = False
            except ValueError:
                pass

    def cupola_bell(self, cx, y0, cz, r_base, h_dome, n_seg, hex_c, shade=1.0):
        """Baroque multi-profile ribbed verdigris-copper ogee/bell cupola dome with outward normals."""
        profile = [
            (0.00, 1.04),
            (0.24, 0.96),
            (0.55, 0.78),
            (0.82, 0.46),
            (1.00, 0.22),
        ]
        rings = []
        for hf, rf in profile:
            y = y0 + h_dome * hf
            r = r_base * rf
            c = hex_rgb(hex_c, shade * (0.90 + 0.16 * hf))
            rgba = (c[0], c[1], c[2], 1.0)
            ring = []
            for i in range(n_seg):
                a = 2.0 * math.pi * i / n_seg
                ring.append(self._v((cx + r * math.cos(a), y, cz + r * math.sin(a)), rgba))
            rings.append(ring)
        for ri in range(len(rings) - 1):
            r_lo, r_hi = rings[ri], rings[ri + 1]
            for i in range(n_seg):
                j = (i + 1) % n_seg
                try:
                    self.bm.faces.new((r_lo[j], r_lo[i], r_hi[i], r_hi[j])).smooth = True
                except ValueError:
                    pass
        try:
            self.bm.faces.new(list(reversed(rings[-1]))).smooth = False
        except ValueError:
            pass

    def pediment_z(self, cx, y0, z0, z1, width, peak_h, hex_c, shade=1.0):
        """Classical triangular gable pediment extruded from z0 to z1 (+Z front face)."""
        hw = width * 0.5
        c0 = hex_rgb(hex_c, shade * 0.95)
        c1 = hex_rgb(hex_c, shade * 1.05)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        fl = self._v((cx - hw, y0, z1), r0)
        fr = self._v((cx + hw, y0, z1), r0)
        fp = self._v((cx, y0 + peak_h, z1), r1)
        bl = self._v((cx - hw, y0, z0), r0)
        br = self._v((cx + hw, y0, z0), r0)
        bp = self._v((cx, y0 + peak_h, z0), r1)
        faces = [
            (fl, fr, fp),
            (br, bl, bp),
            (bl, fl, fp, bp),
            (fr, br, bp, fp),
            (bl, br, fr, fl),
        ]
        for vs in faces:
            try:
                self.bm.faces.new(vs).smooth = False
            except ValueError:
                pass

    def quad_face(self, face_dir, cx, y0, cz, span, h, hex_c, shade=1.0):
        hs = span * 0.5
        y1 = y0 + h
        c0 = hex_rgb(hex_c, shade * 0.96)
        c1 = hex_rgb(hex_c, shade * 1.04)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        if face_dir == "-X":
            pts = ((cx, y0, cz - hs), (cx, y0, cz + hs), (cx, y1, cz + hs), (cx, y1, cz - hs))
        elif face_dir == "+X":
            pts = ((cx, y0, cz + hs), (cx, y0, cz - hs), (cx, y1, cz - hs), (cx, y1, cz + hs))
        elif face_dir == "+Z":
            pts = ((cx - hs, y0, cz), (cx + hs, y0, cz), (cx + hs, y1, cz), (cx - hs, y1, cz))
        else:
            pts = ((cx + hs, y0, cz), (cx - hs, y0, cz), (cx - hs, y1, cz), (cx + hs, y1, cz))
        v0 = self._v(pts[0], r0); v1 = self._v(pts[1], r0)
        v2 = self._v(pts[2], r1); v3 = self._v(pts[3], r1)
        try:
            self.bm.faces.new((v0, v1, v2, v3)).smooth = False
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

        mat = bpy.data.materials.new(self.name)
        mat.use_nodes = True
        nt = mat.node_tree
        nt.nodes.clear()
        out = nt.nodes.new("ShaderNodeOutputMaterial")
        bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
        vcol = nt.nodes.new("ShaderNodeVertexColor")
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


def add_arched_window(granite, bronze, glow, face_dir, cx, y0, cz, w, h, lit=True):
    """Renaissance arched window with granite lintel/keystone surround, dark-bronze frame & warm glow."""
    sign = -1.0 if face_dir in ("-X", "-Z") else 1.0
    if face_dir in ("+Z", "-Z"):
        granite.quad_face(face_dir, cx, y0 - 0.16, cz + sign * 0.04, w + 0.56, h + 0.56, GRANITE_CORNICE, 1.05)
        granite.quad_face(face_dir, cx, y0 + h + 0.14, cz + sign * 0.12, w + 0.66, 0.34, GRANITE_LIGHT, 1.09)
        bronze.quad_face(face_dir, cx, y0, cz + sign * 0.08, w, h, BRONZE_GLASS, 1.00)
        if lit:
            glow.quad_face(face_dir, cx, y0 + 0.16, cz + sign * 0.12, w - 0.24, h - 0.30, DAY_WIN_GLOW, 1.02)
    else:
        granite.quad_face(face_dir, cx + sign * 0.04, y0 - 0.16, cz, w + 0.56, h + 0.56, GRANITE_CORNICE, 1.05)
        granite.quad_face(face_dir, cx + sign * 0.12, y0 + h + 0.14, cz, w + 0.66, 0.34, GRANITE_LIGHT, 1.09)
        bronze.quad_face(face_dir, cx + sign * 0.08, y0, cz, w, h, BRONZE_GLASS, 1.00)
        if lit:
            glow.quad_face(face_dir, cx + sign * 0.12, y0 + 0.16, cz, w - 0.24, h - 0.30, DAY_WIN_GLOW, 1.02)


def add_verdigris_cupola(granite, copper, bronze, glow, cx, cz, y_base, r_drum, h_drum, h_dome, h_lantern, n_seg=12):
    """Complete Tatsuno Kingo Baroque verdigris copper-patina cupola with granite drum, lantern & finial."""
    granite.cylinder(cx, y_base, cz, r_drum * 1.02, r_drum * 0.98, h_drum, n_seg, GRANITE_PALE, 1.02, cap_top=False)
    granite.cylinder(cx, y_base + h_drum - 0.35, cz, r_drum * 1.08, r_drum * 1.12, 0.48, n_seg, GRANITE_CORNICE, 1.06, cap_top=True, cap_bot=False)
    # Illuminated clerestory band around cupola drum (lightweight cylinder band!)
    glow.cylinder(cx, y_base + h_drum * 0.28, cz, r_drum * 1.01, r_drum * 1.01, h_drum * 0.42, n_seg, DAY_WIN_GLOW, 1.04, cap_top=False, smooth=False)
    for k in range(6):
        a = k * (math.pi / 3.0)
        granite.box(cx + math.cos(a) * (r_drum * 1.02), y_base + 0.1, cz + math.sin(a) * (r_drum * 1.02),
                    0.46, h_drum - 0.3, 0.46, GRANITE_LIGHT, 1.05, cap_top=False)

    dome_y0 = y_base + h_drum + 0.08
    copper.cupola_bell(cx, dome_y0, cz, r_drum * 0.96, h_dome, n_seg, COPPER_PATINA, 1.03)
    lan_y0 = dome_y0 + h_dome - 0.12
    r_lan = r_drum * 0.28
    copper.cylinder(cx, lan_y0, cz, r_lan * 1.15, r_lan * 1.05, 0.45, 8, COPPER_LIGHT, 1.06, cap_top=True)
    glow.cylinder(cx, lan_y0 + 0.42, cz, r_lan * 0.78, r_lan * 0.78, h_lantern * 0.75, 8, DAY_WIN_GLOW, 1.04, cap_top=False)
    cap_y0 = lan_y0 + 0.40 + h_lantern * 0.75
    copper.cylinder(cx, cap_y0, cz, r_lan * 1.12, 0.12, h_lantern * 0.55, 8, COPPER_LIGHT, 1.08, cap_top=True)
    copper.cylinder(cx, cap_y0 + h_lantern * 0.50, cz, 0.14, 0.04, 1.45, 6, FINIAL_BRONZE, 1.08, cap_top=True)


def build_bank_of_korea(granite, rustic, slate, copper, bronze, glow):
    # Symmetry center XC = +3.0 m (places East turret outer edge at +32.75 m, cleanly 1.55 m clear of Namdaemun-ro r#37!)
    XC = 3.0

    # 1. Deep -4.00 m Rusticated Granite Foundation Skirt (covering historic main hall + rear wings strictly inside c_0_0 #118)
    rustic.box(XC, SKIRT_Y, 2.8, 51.6, 0.50 - SKIRT_Y, 35.6, RUSTIC_SKIRT, 0.98)
    # Twin front corner pavilion skirts
    rustic.box(XC - 16.6, SKIRT_Y, 23.2, 10.6, 0.50 - SKIRT_Y, 7.2, RUSTIC_SKIRT, 0.98)
    rustic.box(XC + 16.6, SKIRT_Y, 23.2, 10.6, 0.50 - SKIRT_Y, 7.2, RUSTIC_SKIRT, 0.98)
    # Central portico plinth & grand steps
    rustic.box(XC, SKIRT_Y, 23.0, 18.8, 0.50 - SKIRT_Y, 6.2, RUSTIC_SKIRT, 0.99)
    rustic.box(XC, 0.25, 25.8, 14.2, 0.45, 2.2, GRANITE_SHADOW, 1.02)
    # Rear courtyard & SW heritage wing skirts (inside surveyed c_0_0 #118 polygon)
    rustic.box(-29.8, SKIRT_Y, -19.2, 23.6, 0.50 - SKIRT_Y, 18.8, RUSTIC_SKIRT, 0.97)
    rustic.box(XC + 2.0, SKIRT_Y, -17.6, 48.0, 0.50 - SKIRT_Y, 7.4, RUSTIC_SKIRT, 0.97)

    # 2. Rusticated Ground-Floor Story (y = 0.50..5.80 m)
    rustic.box(XC, 0.50, 2.8, 51.4, 5.30, 35.4, RUSTIC_BASE, 1.01, cap_top=False)
    rustic.box(XC - 16.6, 0.50, 23.2, 10.4, 5.30, 6.8, RUSTIC_BASE, 1.02, cap_top=False)
    rustic.box(XC + 16.6, 0.50, 23.2, 10.4, 5.30, 6.8, RUSTIC_BASE, 1.02, cap_top=False)
    # Horizontal rustication stringcourses (signature Tatsuno Kingo banded stonework)
    for ry in (1.9, 3.3, 4.7):
        rustic.box(XC, ry, 2.8, 51.7, 0.26, 35.7, RUSTIC_BAND, 1.00, cap_top=False)
        rustic.box(XC - 16.6, ry, 23.2, 10.7, 0.26, 7.1, RUSTIC_BAND, 1.00, cap_top=False)
        rustic.box(XC + 16.6, ry, 23.2, 10.7, 0.26, 7.1, RUSTIC_BAND, 1.00, cap_top=False)
    # Molded belt course dividing ground & piano nobile
    granite.box(XC, 5.75, 2.8, 52.0, 0.62, 36.0, GRANITE_CORNICE, 1.04)
    granite.box(XC - 16.6, 5.75, 23.2, 11.0, 0.62, 7.4, GRANITE_CORNICE, 1.04)
    granite.box(XC + 16.6, 5.75, 23.2, 11.0, 0.62, 7.4, GRANITE_CORNICE, 1.04)

    # 3. Upper Piano Nobile Pale Korean Granite Ashlar Story (y = 6.35..13.50 m)
    granite.box(XC, 6.35, 2.8, 51.2, 7.15, 35.2, GRANITE_PALE, 1.01, cap_top=False)
    granite.box(XC - 16.6, 6.35, 23.2, 10.2, 7.15, 6.6, GRANITE_PALE, 1.02, cap_top=False)
    granite.box(XC + 16.6, 6.35, 23.2, 10.2, 7.15, 6.6, GRANITE_PALE, 1.02, cap_top=False)

    # Rhythmic Renaissance fluted pilasters along front pavilions & side walls
    for side in (-1.0, 1.0):
        px_pav = XC + side * 16.6
        for dx in (-4.6, -1.6, 1.6, 4.6):
            granite.box(px_pav + dx, 6.35, 26.55, 0.85, 7.15, 0.42, GRANITE_LIGHT, 1.05, cap_top=False)
        # Side facade pilasters along West (-X) & East (+X) elevations
        wall_x = XC + side * 25.65
        for pz in (-12.0, -6.5, -1.0, 4.5, 10.0, 15.5):
            granite.box(wall_x, 6.35, pz, 0.42, 7.15, 0.85, GRANITE_LIGHT, 1.04, cap_top=False)
            # Ground & upper arched windows between pilasters
            if pz < 15.0:
                wz = pz + 2.75
                fdir = "+X" if side > 0 else "-X"
                wx = XC + side * 25.65
                add_arched_window(granite, bronze, glow, fdir, wx, 1.60, wz, 2.1, 3.2, lit=True)
                add_arched_window(granite, bronze, glow, fdir, wx, 7.55, wz, 2.1, 4.1, lit=True)

    # Front pavilion arched windows (ground + piano nobile) facing SE (+Z)
    for side in (-1.0, 1.0):
        px_pav = XC + side * 16.6
        for dx in (-3.1, 0.0, 3.1):
            add_arched_window(granite, bronze, glow, "+Z", px_pav + dx, 1.60, 26.55, 1.9, 3.2, lit=True)
            add_arched_window(granite, bronze, glow, "+Z", px_pav + dx, 7.55, 26.55, 1.9, 4.1, lit=True)
        # Recessed front link wall between central portico & corner pavilions
        link_x = XC + side * 10.4
        add_arched_window(granite, bronze, glow, "+Z", link_x, 1.60, 20.45, 2.2, 3.2, lit=True)
        add_arched_window(granite, bronze, glow, "+Z", link_x, 7.55, 20.45, 2.2, 4.1, lit=True)

    # 4. Grand Projecting Central Classical Pediment Portico (centered at XC = +3.0, Z = +20.5..+25.8 m)
    # Rusticated ground-floor 3-arch carriage arcade piers
    for dx in (-8.2, -3.0, 3.0, 8.2):
        rustic.box(XC + dx, 0.50, 23.0, 2.20, 5.30, 5.40, RUSTIC_BASE, 1.04, cap_top=False)
    # Recessed dark-bronze grand entry portals & warm heritage arch uplight glow
    bronze.box(XC, 0.70, 21.1, 13.8, 4.90, 1.2, BRONZE_GLASS, 1.00, cap_top=False)
    for dx in (-5.6, 0.0, 5.6):
        glow.quad_face("+Z", XC + dx, 1.20, 21.85, 3.1, 3.9, DAY_WIN_GLOW, 1.06)
        # Keystone arch lintel over each carriage bay
        granite.box(XC + dx, 5.10, 25.65, 3.6, 0.65, 0.45, GRANITE_CORNICE, 1.06)

    # Portico piano nobile balcony deck & balustrade (y = 5.75..6.85 m)
    granite.box(XC, 5.75, 23.1, 19.2, 0.72, 5.80, GRANITE_CORNICE, 1.05)
    granite.box(XC, 6.45, 25.65, 18.0, 0.85, 0.42, GRANITE_LIGHT, 1.04)

    # 6 Paired Classical Ionic Granite Columns (3 pairs across the grand portico!)
    col_xs = (-7.6, -6.0, -2.6, 2.6, 6.0, 7.6)
    for dx in col_xs:
        cx_c = XC + dx
        granite.box(cx_c, 6.45, 25.10, 1.08, 0.55, 1.08, GRANITE_LIGHT, 1.04)
        granite.cylinder(cx_c, 7.00, 25.10, 0.42, 0.37, 5.65, 8, GRANITE_LIGHT, 1.05, cap_top=False, smooth=True)
        granite.box(cx_c, 12.65, 25.10, 1.18, 0.48, 1.08, GRANITE_CORNICE, 1.08)

    # Warm portico rear colonnade windows (3 tall arched museum windows behind the Ionic columns)
    for dx in (-4.4, 0.0, 4.4):
        add_arched_window(granite, bronze, glow, "+Z", XC + dx, 7.45, 20.50, 2.4, 4.4, lit=True)

    # Portico Classical Entablature & Sculpted Triangular Pediment (y = 13.10..17.30 m)
    granite.box(XC, 13.10, 23.1, 19.8, 1.15, 6.10, GRANITE_CORNICE, 1.07)
    granite.pediment_z(XC, 14.25, 20.20, 25.95, 19.6, 3.10, GRANITE_LIGHT, 1.06)
    granite.pediment_z(XC, 14.55, 25.96, 26.18, 15.8, 2.25, GRANITE_SHADOW, 1.02)
    glow.quad_face("+Z", XC, 13.30, 26.20, 18.2, 0.34, DAY_UPLIGHT, 1.05)

    # 5. Main Bracketed Dentil Cornice & Parapet Balustrade (y = 13.45..14.55 m)
    granite.box(XC, 13.45, 2.8, 52.6, 0.85, 36.6, GRANITE_CORNICE, 1.06, cap_top=True, cap_bot=True)
    granite.box(XC - 16.6, 13.45, 23.2, 11.4, 0.85, 7.8, GRANITE_CORNICE, 1.06, cap_top=True, cap_bot=True)
    granite.box(XC + 16.6, 13.45, 23.2, 11.4, 0.85, 7.8, GRANITE_CORNICE, 1.06, cap_top=True, cap_bot=True)
    glow.quad_face("+Z", XC - 16.6, 13.62, 27.14, 10.2, 0.28, DAY_UPLIGHT, 1.04)
    glow.quad_face("+Z", XC + 16.6, 13.62, 27.14, 10.2, 0.28, DAY_UPLIGHT, 1.04)
    glow.quad_face("+X", XC + 26.34, 13.62, 2.8, 33.0, 0.28, DAY_UPLIGHT, 1.04)
    glow.quad_face("-X", XC - 26.34, 13.62, 2.8, 33.0, 0.28, DAY_UPLIGHT, 1.04)

    # 6. Steep Charcoal-Slate French Renaissance Mansard Roofs & Dormer Windows (y = 14.30..18.50 m)
    slate.frustum_box(XC, 14.30, 2.8, 51.4, 35.4, 42.6, 26.6, 4.10, SLATE_ROOF, 1.02)
    slate.frustum_box(XC - 16.6, 14.30, 23.2, 10.6, 7.0, 6.2, 3.6, 4.30, SLATE_ROOF, 1.04)
    slate.frustum_box(XC + 16.6, 14.30, 23.2, 10.6, 7.0, 6.2, 3.6, 4.30, SLATE_ROOF, 1.04)
    copper.box(XC, 18.35, 2.8, 42.8, 0.35, 26.8, COPPER_DARK, 1.04)
    copper.box(XC - 16.6, 18.55, 23.2, 6.4, 0.38, 3.8, COPPER_LIGHT, 1.06)
    copper.box(XC + 16.6, 18.55, 23.2, 6.4, 0.38, 3.8, COPPER_LIGHT, 1.06)
    for side in (-1.0, 1.0):
        px_pav = XC + side * 16.6
        for dx in (-2.4, 2.4):
            granite.box(px_pav + dx, 14.60, 25.55, 1.65, 2.25, 1.35, GRANITE_LIGHT, 1.04)
            copper.box(px_pav + dx, 16.82, 25.55, 1.85, 0.42, 1.55, COPPER_PATINA, 1.04)
            glow.quad_face("+Z", px_pav + dx, 14.95, 26.26, 0.95, 1.45, DAY_WIN_GLOW, 1.04)
        wall_x = XC + side * 24.45
        fdir = "+X" if side > 0 else "-X"
        for pz in (-7.5, 2.5, 12.5):
            granite.box(wall_x, 14.60, pz, 1.35, 2.20, 1.65, GRANITE_LIGHT, 1.04)
            copper.box(wall_x, 16.78, pz, 1.55, 0.40, 1.85, COPPER_PATINA, 1.04)
            glow.quad_face(fdir, wall_x + side * 0.72, 14.95, pz, 0.95, 1.40, DAY_WIN_GLOW, 1.04)

    # 7. THE 3 ICONIC VERDIGRIS COPPER-PATINA BAROQUE CUPOLAS!
    add_verdigris_cupola(
        granite, copper, bronze, glow,
        cx=XC, cz=17.6, y_base=14.30,
        r_drum=5.20, h_drum=3.50, h_dome=5.40, h_lantern=2.25, n_seg=12
    )
    for tx in (XC - 25.8, XC + 25.8):
        tz = 20.8
        rustic.cylinder(tx, SKIRT_Y, tz, 4.00, 4.00, 0.50 - SKIRT_Y, 10, RUSTIC_SKIRT, 0.98, cap_top=False, smooth=True)
        rustic.cylinder(tx, 0.50, tz, 3.95, 3.95, 5.30, 10, RUSTIC_BASE, 1.02, cap_top=False, smooth=True)
        granite.cylinder(tx, 5.75, tz, 4.15, 4.15, 0.62, 10, GRANITE_CORNICE, 1.05, cap_top=False, smooth=True)
        granite.cylinder(tx, 6.35, tz, 3.90, 3.90, 7.15, 10, GRANITE_PALE, 1.03, cap_top=False, smooth=True)
        granite.cylinder(tx, 13.45, tz, 4.22, 4.30, 0.85, 10, GRANITE_CORNICE, 1.06, cap_top=True, cap_bot=False, smooth=True)
        glow.cylinder(tx, 7.90, tz, 3.96, 3.96, 3.00, 10, DAY_WIN_GLOW, 1.04, cap_top=False, smooth=False)
        for k in range(5):
            a = k * (2.0 * math.pi / 5.0)
            granite.box(tx + math.cos(a) * 3.96, 7.40, tz + math.sin(a) * 3.96, 0.72, 4.20, 0.72, GRANITE_LIGHT, 1.04, cap_top=False)
        add_verdigris_cupola(
            granite, copper, bronze, glow,
            cx=tx, cz=tz, y_base=14.30,
            r_drum=3.55, h_drum=1.65, h_dome=4.20, h_lantern=1.65, n_seg=10
        )

    # 8. Rear Historic Courtyard Wings & SW Heritage Wing (strictly within c_0_0 #118 surveyed footprint)
    # SW rear granite wing (X = -41.6..-18.0, Z = -28.4..-9.8)
    rustic.box(-29.8, 0.50, -19.2, 23.4, 5.20, 18.4, RUSTIC_BASE, 0.99, cap_top=False)
    granite.box(-29.8, 5.70, -19.2, 23.2, 6.70, 18.2, GRANITE_PALE, 1.00, cap_top=False)
    granite.box(-29.8, 12.40, -19.2, 24.0, 0.72, 19.0, GRANITE_CORNICE, 1.04)
    slate.frustum_box(-29.8, 13.10, -19.2, 23.0, 18.0, 17.5, 12.8, 3.20, SLATE_ROOF, 1.00)
    # Rear North courtyard link wings (X = -18..+28, Z = -21.0..-14.6)
    rustic.box(XC + 2.0, 0.50, -17.6, 47.6, 5.20, 7.0, RUSTIC_BASE, 0.99, cap_top=False)
    granite.box(XC + 2.0, 5.70, -17.6, 47.4, 6.70, 6.8, GRANITE_PALE, 1.00, cap_top=False)
    granite.box(XC + 2.0, 12.40, -17.6, 48.2, 0.72, 7.6, GRANITE_CORNICE, 1.04)
    slate.frustum_box(XC + 2.0, 13.10, -17.6, 47.0, 6.8, 43.0, 3.4, 3.10, SLATE_ROOF, 1.00)
    # Rear wing subtle windows
    for rx in (-36.0, -29.8, -23.6):
        add_arched_window(granite, bronze, glow, "-Z", rx, 7.35, -28.35, 2.0, 3.6, lit=True)
    for rx in (-10.0, 0.0, 10.0, 20.0):
        add_arched_window(granite, bronze, glow, "-Z", rx, 7.35, -21.05, 2.0, 3.6, lit=True)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    granite = BucketBuilder("Pale_Granite_Masonry",       roughness=0.74, metallic=0.04)
    rustic  = BucketBuilder("Rusticated_Granite_Plinth",  roughness=0.82, metallic=0.04)
    slate   = BucketBuilder("Charcoal_Slate_Mansard",     roughness=0.62, metallic=0.14)
    copper  = BucketBuilder("Verdigris_Copper_Cupolas",   roughness=0.36, metallic=0.58)
    bronze  = BucketBuilder("Dark_Bronze_Arched_Windows", roughness=0.18, metallic=0.64)
    glow    = BucketBuilder("Heritage_Floodlight_Glow",   roughness=0.24, metallic=0.08,
                            emissive_rgb=(1.00, 0.76, 0.36), emissive_strength=1.75)

    build_bank_of_korea(granite, rustic, slate, copper, bronze, glow)

    objs = [b.to_object() for b in (granite, rustic, slate, copper, bronze, glow)]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[bank-of-korea] Built {len(objs)} meshes, {total_tris} tris:")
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
    print(f"[bank-of-korea] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
