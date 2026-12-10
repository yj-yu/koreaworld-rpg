"""
scripts/blender/gen_a54_national_folk_museum.py -- Blender 4.0.2 Headless Hero Landmark Generator (ISC License)

A54 Jongno-gu Samcheong-ro National Folk Museum of Korea (국립민속박물관)
(37.581500, 126.979000, ry = -0.073 rad, demY = 48.20 m, replacing c_0_-4 #15 & hlod #396)
Zero-JS GLB Hero Asset (`public/models/heroes/national-folk-museum.glb`) loaded via A25 GLTFLoader (`+0 B JS`),
paired with `farShapes["national-folk-museum"]` in `public/data/landmarks-meta.json` (`far: true`, `+0` DC).

Architecture (strictly within exact 20-vertex footprint of c_0_-4 #15; +Z faces South main entrance,
preserving Gyeongbokgung Palace, MMCA Seoul, and adjacent annexes #5, #6, #7 untouched):
  - Deep -4.00 m Korean white-granite foundation skirt absorbing the 45.86..50.36 m hillside grade cleanly.
  - Monumental white-granite multi-tiered exhibition hall podium with crimson-lacquered wooden gallery
    colonnades along East, West, and North-West wings, dark-charcoal concave Paljak giwa roofs, and
    jade-green Dancheong soffits.
  - Unmistakable 5-story wooden pagoda tower rising at the heart of the central pavilion (modeled on
    Beopjusa Palsangjeon): 5 diminishing square tiers with crimson Baeheullim columns, cream plaster bays,
    Dancheong Dapo brackets, concave curved dark-charcoal Paljak giwa eaves with upturned corners,
    and a gilded bronze Sangnyun finial spire reaching y = 38.8 m.
  - Twin ceremonial white-granite bridge-staircases protruding South (+Z, modeled on Bulguksa
    Cheongungyo / Baegungyo) over semicircular Hongye-mun stone arches, leading up to the grand terrace.
  - Warm museum gallery showcase glow and pagoda eave uplighting at night (A25 TOD modulated).

6 merged PBR meshes (6 Draw Calls total, zero embedded textures, vertex-colored COLOR_0):
  1. Granite_Podium_Stairs      (roughness 0.78, metallic 0.04, non-emissive)
  2. Giwa_Pagoda_Roofs          (roughness 0.66, metallic 0.08, non-emissive)
  3. Crimson_Gallery_Timber     (roughness 0.60, metallic 0.05, non-emissive)
  4. Dancheong_Bracket_Trim     (roughness 0.56, metallic 0.05, non-emissive)
  5. Gilt_Pagoda_Spire          (roughness 0.28, metallic 0.86, non-emissive)
  6. Night_Glow_Museum_Pagoda   (roughness 0.22, metallic 0.06, warm amber-gold gallery & pagoda uplights)

Usage:
  /usr/bin/blender --background --python-exit-code 1 --python scripts/blender/gen_a54_national_folk_museum.py
"""
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "national-folk-museum.glb")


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


SKIRT_GRANITE   = 0x7b7871
GRANITE_MAIN    = 0xd8d3c9
GRANITE_LIGHT   = 0xe8e4da
GRANITE_SHADOW  = 0xa7a298

GIWA_MAIN       = 0x32373e
GIWA_RIDGE      = 0x4c535d

TIMBER_CRIMSON  = 0x913025
TIMBER_DARK     = 0x562119
PLASTER_CREAM   = 0xe5dcc9
BRONZE_WINDOW   = 0x2b343d

DANCHEONG_JADE  = 0x2e7a64
DANCHEONG_TEAL  = 0x225c4e
DANCHEONG_RED   = 0xb54434

GILT_SPIRE      = 0xdca93e
GILT_DARK       = 0xa87d28

DAY_WARM_GLOW   = 0x2f3c48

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

    def tri(self, p0, p1, p2, hex_c, shade=1.0, smooth=False):
        c = hex_rgb(hex_c, shade)
        rgba = (c[0], c[1], c[2], 1.0)
        vs = [self._v(p, rgba) for p in (p0, p1, p2)]
        try:
            self.bm.faces.new(vs).smooth = smooth
        except ValueError:
            pass

    def grid_mesh(self, pts_grid, hex_c, shade_fn=None, flip=False, smooth=True):
        """Shared-vertex quad grid for ultra-compact smooth curved roofs."""
        rows = len(pts_grid)
        cols = len(pts_grid[0])
        vgrid = []
        for r in range(rows):
            sh = shade_fn(r, rows) if shade_fn else 1.0
            c = hex_rgb(hex_c, sh)
            rgba = (c[0], c[1], c[2], 1.0)
            vgrid.append([self._v(pts_grid[r][k], rgba) for k in range(cols)])
        for r in range(rows - 1):
            for k in range(cols - 1):
                a, b, c_v, d = vgrid[r][k], vgrid[r + 1][k], vgrid[r + 1][k + 1], vgrid[r][k + 1]
                vs = (a, d, c_v, b) if flip else (a, b, c_v, d)
                try:
                    self.bm.faces.new(vs).smooth = smooth
                except ValueError:
                    pass

    def ring_mesh(self, rings_pts, hex_c, shade_fn=None, flip=False, smooth=True):
        """Shared-vertex closed ring mesh for 4-sided concave pagoda roofs."""
        nr = len(rings_pts)
        m = len(rings_pts[0])
        vrings = []
        for i in range(nr):
            sh = shade_fn(i, nr) if shade_fn else 1.0
            c = hex_rgb(hex_c, sh)
            rgba = (c[0], c[1], c[2], 1.0)
            vrings.append([self._v(rings_pts[i][k], rgba) for k in range(m)])
        for i in range(nr - 1):
            for k in range(m):
                kn = (k + 1) % m
                a, b, c_v, d = vrings[i][k], vrings[i + 1][k], vrings[i + 1][kn], vrings[i][kn]
                vs = (a, d, c_v, b) if flip else (a, b, c_v, d)
                try:
                    self.bm.faces.new(vs).smooth = smooth
                except ValueError:
                    pass

    def box(self, cx, y0, cz, w, h, d, hex_c, shade=1.0, cap_top=True, cap_bot=False):
        hx, hz = w * 0.5, d * 0.5
        y1 = y0 + h
        x0, x1, z0, z1 = cx - hx, cx + hx, cz - hz, cz + hz
        c0 = hex_rgb(hex_c, shade * 0.93)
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

    def cyl(self, cx, y0, cz, rx0, rz0, rx1, rz1, h, segs, hex_c, shade=1.0, cap_top=True, cap_bot=False, smooth=True):
        y1 = y0 + h
        c0 = hex_rgb(hex_c, shade * 0.93)
        c1 = hex_rgb(hex_c, shade * 1.05)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        vb, vt = [], []
        for i in range(segs):
            a = (i / segs) * math.tau
            ca, sa = math.cos(a), math.sin(a)
            vb.append(self._v((cx + ca * rx0, y0, cz + sa * rz0), r0))
            vt.append(self._v((cx + ca * rx1, y1, cz + sa * rz1), r1))
        for i in range(segs):
            j = (i + 1) % segs
            try:
                self.bm.faces.new((vb[j], vb[i], vt[i], vt[j])).smooth = smooth
            except ValueError:
                pass
        if cap_top and rx1 > 1e-4:
            ct = self._v((cx, y1, cz), r1)
            for i in range(segs):
                j = (i + 1) % segs
                try:
                    self.bm.faces.new((ct, vt[j], vt[i])).smooth = False
                except ValueError:
                    pass
        if cap_bot and rx0 > 1e-4:
            cb = self._v((cx, y0, cz), r0)
            for i in range(segs):
                j = (i + 1) % segs
                try:
                    self.bm.faces.new((cb, vb[i], vb[j])).smooth = False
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


def build_hipped_pagoda_roof(giwa, dancheong, glow, cx, y_eave, cz, hw, hd, top_hw, top_hd, roof_h, lift=0.72):
    """Shared-vertex concave curved Korean 4-sided hipped pagoda tier roof with upturned Chunyeo eaves."""
    n_seg = 3
    u_vals = (-1.0, 0.0, 1.0)

    def ring_pts(v, dy=0.0):
        chx = top_hw + (hw - top_hw) * (v ** 0.88)
        chz = top_hd + (hd - top_hd) * (v ** 0.88)
        yb = y_eave + roof_h * ((1.0 - v) ** 1.45) + dy
        pts = []
        sides = [
            [(cx + u * chx, cz + chz, abs(u)) for u in u_vals],
            [(cx + chx, cz - u * chz, abs(u)) for u in u_vals],
            [(cx - u * chx, cz - chz, abs(u)) for u in u_vals],
            [(cx - chx, cz + u * chz, abs(u)) for u in u_vals],
        ]
        for s in sides:
            for x, z, au in s[:-1]:
                pts.append((x, yb + lift * (au ** 2.6) * (v ** 1.7), z))
        return pts

    rings = [ring_pts(i / n_seg) for i in range(n_seg + 1)]
    giwa.ring_mesh(rings, GIWA_MAIN, shade_fn=lambda i, n: 1.06 - 0.08 * (i / max(1, n - 1)), flip=False, smooth=True)
    # Dancheong painted eave soffit under outer overhang
    dancheong.ring_mesh([ring_pts(0.65, -0.22), ring_pts(1.0, -0.22)], DANCHEONG_TEAL, flip=True, smooth=False)
    # Warm pagoda eave night uplight strips
    glow.box(cx, y_eave - 0.34, cz + hd * 0.84, hw * 1.44, 0.18, 0.24, DAY_WARM_GLOW, 1.02, cap_top=False)
    glow.box(cx, y_eave - 0.34, cz - hd * 0.84, hw * 1.44, 0.18, 0.24, DAY_WARM_GLOW, 1.02, cap_top=False)
    glow.box(cx + hw * 0.84, y_eave - 0.34, cz, 0.24, 0.18, hd * 1.44, DAY_WARM_GLOW, 1.02, cap_top=False)
    glow.box(cx - hw * 0.84, y_eave - 0.34, cz, 0.24, 0.18, hd * 1.44, DAY_WARM_GLOW, 1.02, cap_top=False)


def build_paljak_wing_roof(giwa, dancheong, gold, cx, y_eave, cz, hw, hd, ridge_hw, roof_h, lift=0.85, rotate_90=False):
    """Shared-vertex concave Korean Paljak hip-and-gable roof for gallery wings & grand hall."""
    nx, nz = 4, 3

    def tx(x, z):
        return (cx + z, cz - x) if rotate_90 else (cx + x, cz + z)

    for sz in (-1.0, 1.0):
        grid = []
        for iz in range(nz + 1):
            v = iz / nz
            cur_hw = ridge_hw + (hw - ridge_hw) * (v ** 0.85)
            yb = y_eave + roof_h * ((1.0 - v) ** 1.48)
            zl = sz * (hd * v)
            row = []
            for ix in range(nx + 1):
                u = (ix / nx) * 2.0 - 1.0
                up = lift * (abs(u) ** 2.8) * (v ** 1.8) + 0.22 * (u * u) * (1.0 - v)
                wx, wz = tx(u * cur_hw, zl)
                row.append((wx, yb + up, wz))
            grid.append(row)
        giwa.grid_mesh(grid, GIWA_MAIN, shade_fn=lambda r, n: 1.05 - 0.08 * (r / max(1, n - 1)), flip=(sz < 0), smooth=True)
        # Outer eave Dancheong soffit strip
        soff = [[(p[0], p[1] - 0.24, p[2]) for p in grid[-2]], [(p[0], p[1] - 0.24, p[2]) for p in grid[-1]]]
        dancheong.grid_mesh(soff, DANCHEONG_JADE, flip=(sz > 0), smooth=False)

    for sx in (-1.0, 1.0):
        p_r = tx(sx * ridge_hw, 0.0)
        p_f = tx(sx * hw, hd)
        p_b = tx(sx * hw, -hd)
        p_m = tx(sx * hw, 0.0)
        y_top = y_eave + roof_h + 0.22
        y_c = y_eave + lift
        if sx > 0:
            giwa.tri((p_r[0], y_top, p_r[1]), (p_f[0], y_c, p_f[1]), (p_m[0], y_eave, p_m[1]), GIWA_MAIN, 0.98)
            giwa.tri((p_r[0], y_top, p_r[1]), (p_m[0], y_eave, p_m[1]), (p_b[0], y_c, p_b[1]), GIWA_MAIN, 0.94)
        else:
            giwa.tri((p_r[0], y_top, p_r[1]), (p_m[0], y_eave, p_m[1]), (p_f[0], y_c, p_f[1]), GIWA_MAIN, 0.98)
            giwa.tri((p_r[0], y_top, p_r[1]), (p_b[0], y_c, p_b[1]), (p_m[0], y_eave, p_m[1]), GIWA_MAIN, 0.94)
        gold.box(p_r[0], y_top + 0.05, p_r[1], 0.55, 0.95, 0.55, GILT_SPIRE, 1.08, cap_top=True)
    if not rotate_90:
        giwa.box(cx, y_eave + roof_h, cz, ridge_hw * 2.04, 0.52, 0.68, GIWA_RIDGE, 1.08, cap_top=True)
    else:
        giwa.box(cx, y_eave + roof_h, cz, 0.68, 0.52, ridge_hw * 2.04, GIWA_RIDGE, 1.08, cap_top=True)


def build_ceremonial_bridge_stair(granite, glow, cx, z_top, z_bot, width, y_top, y_bot):
    """Bulguksa Cheongungyo / Baegungyo inspired arched white-granite ceremonial staircase."""
    length = z_bot - z_top
    granite.box(cx, SKIRT_Y, z_top + 2.8, width + 0.4, (y_top - 0.1) - SKIRT_Y, 5.8, GRANITE_MAIN, 0.98)
    granite.box(cx, SKIRT_Y, z_bot - 2.3, width + 0.4, (y_bot + 1.5) - SKIRT_Y, 4.8, GRANITE_MAIN, 0.98)
    # Recessed dark granite shadow arch niche under bridge mid-span + stone voussoir spandrels
    z_mid = (z_top + z_bot) * 0.5 + 0.4
    granite.box(cx, SKIRT_Y, z_mid, width - 0.5, (y_bot + 2.6) - SKIRT_Y, 6.2, GRANITE_SHADOW, 0.72)
    # 6 crisp stepped granite flights grounded cleanly onto solid masonry backing
    n_steps = 6
    for s in range(n_steps):
        t0, t1 = s / n_steps, (s + 1) / n_steps
        zs = z_top + (t0 + t1) * 0.5 * length
        ys = y_top + (y_bot - y_top) * t1
        granite.box(cx, SKIRT_Y, zs, width - 0.85, (ys + 0.35) - SKIRT_Y, length / n_steps + 0.14,
                    GRANITE_LIGHT if s % 2 == 0 else GRANITE_SHADOW, 1.02)
    # Stepped carved granite balustrades & top/bottom stone newel posts
    for side in (-1.0, 1.0):
        xb = cx + side * (width * 0.5 - 0.24)
        for seg in range(3):
            ts = (seg + 0.5) / 3.0
            yb_s = y_top + (y_bot - y_top) * ts
            granite.box(xb, yb_s - 0.25, z_top + ts * length, 0.54, 1.45, length / 3.0 + 0.12, GRANITE_LIGHT, 1.05)
        granite.box(xb, y_bot, z_bot - 0.35, 0.82, 1.85, 0.82, GRANITE_LIGHT, 1.08)
        granite.box(xb, y_top, z_top + 0.35, 0.82, 1.85, 0.82, GRANITE_LIGHT, 1.08)
    # Flush warm architectural step-landing night uplights tucked neatly into top & bottom risers
    glow.box(cx, y_top - 0.05, z_top + 1.0, width - 1.2, 0.22, 0.32, DAY_WARM_GLOW, 1.02, cap_top=False)
    glow.box(cx, y_bot + 1.15, z_bot - 2.6, width - 1.2, 0.22, 0.32, DAY_WARM_GLOW, 1.00, cap_top=False)


def build_national_folk_museum(granite, giwa, timber, dancheong, gold, glow):
    cx_main = -6.70

    # 1. Monumental Granite Foundation Skirt & Multi-Tiered Podium (exact c_0_-4#15)
    granite.box(cx_main, SKIRT_Y, -1.4, 37.8, 4.45 - SKIRT_Y, 94.6, GRANITE_MAIN, 0.99)
    granite.box(34.4, SKIRT_Y, -29.2, 44.6, 3.85 - SKIRT_Y, 39.0, GRANITE_MAIN, 0.99)
    granite.box(-38.5, SKIRT_Y, -32.25, 26.4, 4.05 - SKIRT_Y, 65.3, GRANITE_MAIN, 0.99)
    granite.box(-15.8, SKIRT_Y, -56.7, 19.4, 3.85 - SKIRT_Y, 16.4, GRANITE_MAIN, 0.98)

    # 2. Twin Ceremonial Bulguksa Cheongungyo / Baegungyo Granite Bridge-Staircases (+Z South)
    build_ceremonial_bridge_stair(granite, glow, -1.95, 45.8, 63.8, 4.7, 4.30, -1.60)
    build_ceremonial_bridge_stair(granite, glow, -11.65, 45.8, 63.8, 4.7, 4.30, -1.60)
    granite.box(cx_main, SKIRT_Y, 48.1, 6.2, 4.25 - SKIRT_Y, 4.6, GRANITE_SHADOW, 0.96)
    granite.box(cx_main, 4.25, 47.6, 15.2, 0.40, 3.6, GRANITE_LIGHT, 1.06)
    for bx in (-20.0, 6.4):
        granite.box(bx, 4.55, 45.6, 11.0, 1.05, 0.55, GRANITE_LIGHT, 1.05)

    # 3. Central Grand Pavilion Hall (y = 4.40 .. 15.80 m)
    granite.box(cx_main, 4.40, -2.0, 34.4, 7.60, 88.0, GRANITE_MAIN, 1.00)
    granite.box(cx_main, 11.75, -2.0, 35.4, 0.65, 89.0, GRANITE_LIGHT, 1.06)
    dancheong.box(cx_main, 12.35, -2.0, 35.8, 0.52, 89.4, DANCHEONG_JADE, 1.00, cap_top=False)

    # Grand South Ceremonial Entrance Portico
    timber.box(cx_main, 4.45, 42.1, 21.0, 7.20, 0.65, BRONZE_WINDOW, 0.96, cap_top=False)
    glow.box(cx_main, 4.65, 42.45, 19.6, 6.60, 0.25, DAY_WARM_GLOW, 1.04, cap_top=False)
    for k in range(5):
        px = cx_main - 12.8 + k * 6.4
        timber.box(px, 4.45, 43.4, 0.78, 7.50, 0.78, TIMBER_CRIMSON, 1.04, cap_top=False)
        granite.box(px, 4.40, 43.4, 1.12, 0.55, 1.12, GRANITE_LIGHT, 1.06)
    timber.box(cx_main, 10.1, 43.65, 6.4, 1.45, 0.28, TIMBER_DARK, 1.00)
    gold.box(cx_main, 10.22, 43.78, 5.9, 1.18, 0.14, GILT_SPIRE, 1.08)

    # Perimeter crimson gallery colonnade pillars & continuous recessed gallery showcase bands
    for z_col in (-30, -10, 10, 30):
        for side in (-1.0, 1.0):
            timber.box(cx_main + side * 17.5, 4.45, z_col, 0.72, 7.40, 0.72, TIMBER_CRIMSON, 1.00, cap_top=False)
    for side in (-1.0, 1.0):
        timber.box(cx_main + side * 17.28, 5.2, 4.0, 0.24, 5.4, 68.0, BRONZE_WINDOW, 0.95, cap_top=False)
        glow.box(cx_main + side * 17.42, 5.5, 4.0, 0.14, 4.6, 64.0, DAY_WARM_GLOW, 0.95, cap_top=False)

    build_paljak_wing_roof(giwa, dancheong, gold, cx_main, 12.60, 31.0, 19.6, 13.8, 12.4, 4.4, lift=0.95, rotate_90=False)
    build_paljak_wing_roof(giwa, dancheong, gold, cx_main, 12.60, -25.5, 19.6, 23.0, 11.5, 4.8, lift=0.95, rotate_90=True)

    # 4. Unmistakable 5-Story Wooden Pagoda Tower (Beopjusa Palsangjeon synthesis, y = 12.0..38.8 m!)
    cz_pag = 6.00
    granite.box(cx_main, 11.80, cz_pag, 22.8, 2.90, 22.8, GRANITE_LIGHT, 1.04)

    tiers = [
        (14.70, 3.80, 17.8, 12.4, 7.6, 2.65, 0.92),
        (19.90, 3.20, 14.2, 10.2, 6.2, 2.35, 0.80),
        (24.30, 2.70, 11.2,  8.3, 4.9, 2.05, 0.68),
        (28.05, 2.30,  8.6,  6.6, 3.7, 1.80, 0.58),
        (31.20, 1.95,  6.2,  5.1, 0.55, 2.45, 0.52),
    ]
    for ti, (y0, sh, ww, ehw, thw, rh, lf) in enumerate(tiers):
        timber.box(cx_main, y0, cz_pag, ww, sh, ww, PLASTER_CREAM, 1.02 - 0.02 * ti, cap_top=False)
        hw_w = ww * 0.5 + 0.06
        cw = 0.54 - 0.05 * ti
        # 4 corner crimson columns + 4 mid-face columns on lower 2 tiers
        for sx in (-1.0, 1.0):
            for sz in (-1.0, 1.0):
                timber.box(cx_main + sx * hw_w, y0, cz_pag + sz * hw_w, cw, sh, cw, TIMBER_CRIMSON, 1.04, cap_top=False)
        if ti < 2:
            for s in (-1.0, 1.0):
                timber.box(cx_main, y0, cz_pag + s * hw_w, cw, sh, cw, TIMBER_CRIMSON, 1.04, cap_top=False)
                timber.box(cx_main + s * hw_w, y0, cz_pag, cw, sh, cw, TIMBER_CRIMSON, 1.04, cap_top=False)
        timber.box(cx_main, y0 + sh * 0.25, cz_pag, ww + 0.16, sh * 0.44, ww * 0.62, TIMBER_DARK, 0.96, cap_top=False)
        timber.box(cx_main, y0 + sh * 0.25, cz_pag, ww * 0.62, sh * 0.44, ww + 0.16, TIMBER_DARK, 0.96, cap_top=False)
        dancheong.box(cx_main, y0 + sh - 0.52, cz_pag, ww + 0.95, 0.56, ww + 0.95, DANCHEONG_JADE, 1.02, cap_top=False)
        build_hipped_pagoda_roof(giwa, dancheong, glow, cx_main, y0 + sh, cz_pag, ehw, ehw, thw, thw, rh, lift=lf)

    # Gilded Bronze Sangnyun Finial Spire (y = 33.45..38.8 m)
    gold.box(cx_main, 33.45, cz_pag, 1.35, 0.55, 1.35, GILT_DARK, 1.02)
    gold.cyl(cx_main, 34.00, cz_pag, 0.58, 0.58, 0.34, 0.34, 0.65, 5, GILT_SPIRE, 1.08)
    gold.cyl(cx_main, 34.60, cz_pag, 0.14, 0.14, 0.08, 0.08, 4.10, 5, GILT_SPIRE, 1.10)
    for ri in range(3):
        rr = 0.44 - ri * 0.08
        gold.cyl(cx_main, 35.00 + ri * 0.85, cz_pag, rr, rr, rr, rr, 0.20, 5, GILT_SPIRE, 1.08)
    gold.cyl(cx_main, 37.85, cz_pag, 0.28, 0.28, 0.02, 0.02, 0.95, 5, GILT_SPIRE, 1.12)
    glow.cyl(cx_main, 34.05, cz_pag, 0.64, 0.64, 0.64, 0.64, 0.26, 5, DAY_WARM_GLOW, 1.05, cap_top=False)

    # 5. Flanking East, West & North-West Gallery Wing Colonnades (exact OSM wings)
    granite.box(34.4, 3.80, -29.2, 42.4, 7.60, 36.4, GRANITE_MAIN, 0.99)
    dancheong.box(34.4, 11.40, -29.2, 43.6, 0.48, 37.6, DANCHEONG_JADE, 1.00, cap_top=False)
    for gx in (18, 30, 42, 54):
        timber.box(gx, 3.85, -10.5, 0.68, 7.10, 0.68, TIMBER_CRIMSON, 1.02, cap_top=False)
    timber.box(34.4, 4.8, -10.85, 38.0, 5.2, 0.26, BRONZE_WINDOW, 0.96, cap_top=False)
    glow.box(34.4, 5.1, -10.70, 36.0, 4.5, 0.14, DAY_WARM_GLOW, 0.95, cap_top=False)
    build_paljak_wing_roof(giwa, dancheong, gold, 34.4, 11.75, -29.2, 22.8, 19.6, 13.5, 4.2, lift=0.80, rotate_90=False)

    granite.box(-38.5, 4.00, -32.25, 24.4, 7.65, 62.6, GRANITE_MAIN, 0.99)
    dancheong.box(-38.5, 11.68, -32.25, 25.6, 0.48, 63.8, DANCHEONG_JADE, 1.00, cap_top=False)
    for gz in (-54, -36, -18, -2):
        timber.box(-50.9, 4.05, gz, 0.68, 7.20, 0.68, TIMBER_CRIMSON, 1.00, cap_top=False)
    timber.box(-50.75, 5.0, -30.0, 0.26, 5.2, 54.0, BRONZE_WINDOW, 0.95, cap_top=False)
    glow.box(-50.92, 5.3, -30.0, 0.14, 4.5, 50.0, DAY_WARM_GLOW, 0.95, cap_top=False)
    build_paljak_wing_roof(giwa, dancheong, gold, -38.5, 12.05, -32.25, 32.8, 13.6, 22.0, 4.3, lift=0.80, rotate_90=True)

    granite.box(-15.8, 4.00, -56.7, 18.2, 7.00, 14.8, GRANITE_MAIN, 0.97)
    build_paljak_wing_roof(giwa, dancheong, gold, -15.8, 11.00, -56.7, 10.2, 8.6, 5.6, 3.0, lift=0.60, rotate_90=False)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    granite   = BucketBuilder("Granite_Podium_Stairs",    roughness=0.78, metallic=0.04)
    giwa      = BucketBuilder("Giwa_Pagoda_Roofs",        roughness=0.66, metallic=0.08)
    timber    = BucketBuilder("Crimson_Gallery_Timber",   roughness=0.60, metallic=0.05)
    dancheong = BucketBuilder("Dancheong_Bracket_Trim",   roughness=0.56, metallic=0.05)
    gold      = BucketBuilder("Gilt_Pagoda_Spire",        roughness=0.28, metallic=0.86)
    glow      = BucketBuilder("Night_Glow_Museum_Pagoda", roughness=0.22, metallic=0.06,
                              emissive_rgb=(1.00, 0.80, 0.44), emissive_strength=2.15)

    build_national_folk_museum(granite, giwa, timber, dancheong, gold, glow)

    objs = [b.to_object() for b in (granite, giwa, timber, dancheong, gold, glow)]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[national-folk-museum] Built {len(objs)} meshes, {total_tris} tris:")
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
    print(f"[national-folk-museum] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
