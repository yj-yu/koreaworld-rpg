"""
scripts/blender/gen_a52_bongeunsa.py -- Blender 4.0.2 Headless Hero Landmark Generator (ISC License)

A52 Gangnam-gu Samseong-dong Bongeunsa Temple: Daeungjeon Main Hall & 23 m Mireukdaebul (Great Maitreya Buddha)
(강남구 봉은사로 531 봉은사 대웅전 및 미륵대불, 37.51570, 127.05732, ry = +0.458 rad, demY = 39.86 m)
Zero-JS GLB Hero Asset (`public/models/heroes/bongeunsa.glb`) loaded via A25 GLTFLoader (`+0 B JS`),
paired with `farShapes["bongeunsa"]` in `public/data/landmarks-meta.json` (`far: true`, `+0` DC).

Layout (local Three.js frame rotated by ry = +0.458 rad matching exact Bongeunsa hillside axis, +Z faces SSE toward COEX):
  - Replaces generic boxes c_13_11 #100 (Daeungjeon) & c_14_11 #18 (Mireukdaebul) while staying strictly clear
    of surrounding temple halls (#96, #97, #105, #108, #3, #5, #11).
  - Daeungjeon Main Hall at (lx = -4.4, lz = +12.6): elevated granite Woldae terrace (-4.0 m hillside retaining
    skirt), ceremonial stone stairs, 5-bay x 3-bay crimson Baeheullim wooden colonnade, warm Changhoji lattice
    doors, golden Hyeonpan signboard, Dancheong Dapo brackets, and concave curved dark-charcoal Paljak giwa roof.
  - Front Courtyard 3-Story Granite Stone Pagoda (Samcheung Seoktap) & flanking stone lanterns at (lx = -4.4, lz = +29.0).
  - 23 m Mireukdaebul (Great Granite Maitreya Buddha) at (lx = +9.2, lz = -15.8): tiered granite prayer plaza
    (-4.0 m retaining skirt), double-ring sculpted Lotus Pedestal (Yeonhwadae), towering draped granite Buddha
    with hands in chest mudra and Bongeunsa's iconic flat square Bogwan canopy crown, twin stone lanterns,
    brass incense burner, and warm Buddhist lotus lantern strings + uplighting at night.

6 merged PBR meshes (6 Draw Calls total, zero embedded textures, vertex-colored COLOR_0):
  1. Granite_Terrace_Buddha     (roughness 0.78, metallic 0.04, non-emissive)
  2. Giwa_Curved_Roof           (roughness 0.68, metallic 0.08, non-emissive)
  3. Crimson_Timber_Columns     (roughness 0.62, metallic 0.04, non-emissive)
  4. Dancheong_Eaves_Brackets   (roughness 0.58, metallic 0.05, non-emissive)
  5. Gilt_Bronze_Accents        (roughness 0.30, metallic 0.85, non-emissive)
  6. Night_Glow_Temple_Lanterns (roughness 0.24, metallic 0.05, warm lantern, door & Buddha uplights)

Usage:
  /usr/bin/blender --background --python-exit-code 1 --python scripts/blender/gen_a52_bongeunsa.py
"""
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "bongeunsa.glb")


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


# Curated Joseon Temple & Korean Granite Palette
SKIRT_STONE     = 0x6b675f  # Deep -4.0 m hillside retaining stone skirt
GRANITE_MAIN    = 0xdad5ca  # Korean pale granite Buddha & Woldae masonry
GRANITE_LIGHT   = 0xe8e4da  # Sun-catching carved Buddha face, robe folds & pagoda eaves
GRANITE_SHADOW  = 0xb8b2a6  # Recessed drapery creases, stone stair risers & plinth shadow
GRANITE_DARK    = 0x8d887e  # Retaining wall mortar reveals

GIWA_MAIN       = 0x35393f  # Authentic Joseon dark-charcoal clay roof tiles
GIWA_RIDGE      = 0x4b515a  # Raised Yongmaru & hip ridges catching sky light
GIWA_SHADOW     = 0x24272c  # Deep underside of curved Paljak eave overhang

TIMBER_CRIMSON  = 0x8e3024  # Iconic Joseon temple crimson lacquered Baeheullim columns
TIMBER_DARK     = 0x5c231a  # Shaded inner timber framing, lintels & veranda deck
TIMBER_WALL     = 0xd6cab4  # Traditional white-ochre plastered temple wall panels
TIMBER_DOOR     = 0x7e4d2e  # Carved wooden Kkot-salmun door frame

DANCHEONG_JADE  = 0x2e7560  # Traditional emerald-jade Dancheong eaves & brackets
DANCHEONG_TEAL  = 0x24584c  # Deep turquoise bracket soffit
DANCHEONG_RED   = 0xb34332  # Vermilion Dancheong fascia & rafter accents
DANCHEONG_OCHRE = 0xd4a448  # Golden ochre painted trim bands

GOLD_MAIN       = 0xd4a53d  # Gilt temple signboard frame, Urna jewel & roof ornaments
GOLD_BRONZE     = 0x9c7b38  # Burnished temple brass incense burner

DAY_LANTERN_GL  = 0xeed9b0  # Warm lotus lanterns & Changhoji lattice paper by day
DAY_UPLIGHT     = 0xdccaa4  # Recessed Buddha & eave uplight strips by day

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

    def quad(self, p0, p1, p2, p3, hex_c, shade=1.0, smooth=False):
        c = hex_rgb(hex_c, shade)
        rgba = (c[0], c[1], c[2], 1.0)
        vs = [self._v(p, rgba) for p in (p0, p1, p2, p3)]
        try:
            self.bm.faces.new(vs).smooth = smooth
        except ValueError:
            pass

    def tri(self, p0, p1, p2, hex_c, shade=1.0, smooth=False):
        c = hex_rgb(hex_c, shade)
        rgba = (c[0], c[1], c[2], 1.0)
        vs = [self._v(p, rgba) for p in (p0, p1, p2)]
        try:
            self.bm.faces.new(vs).smooth = smooth
        except ValueError:
            pass

    def box(self, cx, y0, cz, w, h, d, hex_c, shade=1.0, cap_top=True, cap_bot=False):
        hx, hz = w * 0.5, d * 0.5
        y1 = y0 + h
        x0, x1, z0, z1 = cx - hx, cx + hx, cz - hz, cz + hz
        c0 = hex_rgb(hex_c, shade * 0.92)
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

    def frustum_box(self, cx, y0, cz, w0, d0, w1, d1, h, hex_c, shade=1.0, cap_top=True, cap_bot=False):
        y1 = y0 + h
        hx0, hz0 = w0 * 0.5, d0 * 0.5
        hx1, hz1 = w1 * 0.5, d1 * 0.5
        c0 = hex_rgb(hex_c, shade * 0.92)
        c1 = hex_rgb(hex_c, shade * 1.05)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        b00 = self._v((cx - hx0, y0, cz - hz0), r0)
        b10 = self._v((cx + hx0, y0, cz - hz0), r0)
        b11 = self._v((cx + hx0, y0, cz + hz0), r0)
        b01 = self._v((cx - hx0, y0, cz + hz0), r0)
        t00 = self._v((cx - hx1, y1, cz - hz1), r1)
        t10 = self._v((cx + hx1, y1, cz - hz1), r1)
        t11 = self._v((cx + hx1, y1, cz + hz1), r1)
        t01 = self._v((cx - hx1, y1, cz + hz1), r1)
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

    def cyl(self, cx, y0, cz, rx0, rz0, rx1, rz1, h, segs, hex_c, shade=1.0, cap_top=True, cap_bot=False, smooth=True, rot=0.0):
        y1 = y0 + h
        c0 = hex_rgb(hex_c, shade * 0.93)
        c1 = hex_rgb(hex_c, shade * 1.05)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        vb, vt = [], []
        for i in range(segs):
            a = rot + (i / segs) * math.tau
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

    def ellipsoid(self, cx, cy, cz, rx, ry, rz, segs, rings, hex_c, shade=1.0, smooth=True):
        c_bot = hex_rgb(hex_c, shade * 0.86)
        c_top = hex_rgb(hex_c, shade * 1.08)
        v_bot = self._v((cx, cy - ry, cz), (*c_bot, 1.0))
        v_top = self._v((cx, cy + ry, cz), (*c_top, 1.0))
        grid = []
        for r in range(1, rings):
            phi = -math.pi * 0.5 + (r / rings) * math.pi
            cp, sp = math.cos(phi), math.sin(phi)
            sh = shade * (0.86 + 0.22 * (sp * 0.5 + 0.5))
            c = hex_rgb(hex_c, sh)
            rgba = (c[0], c[1], c[2], 1.0)
            row = []
            for s in range(segs):
                th = (s / segs) * math.tau
                row.append(self._v((cx + rx * cp * math.cos(th), cy + ry * sp, cz + rz * cp * math.sin(th)), rgba))
            grid.append(row)
        for s in range(segs):
            sn = (s + 1) % segs
            try:
                self.bm.faces.new((v_bot, grid[0][s], grid[0][sn])).smooth = smooth
                self.bm.faces.new((v_top, grid[-1][sn], grid[-1][s])).smooth = smooth
            except ValueError:
                pass
        for r in range(len(grid) - 1):
            for s in range(segs):
                sn = (s + 1) % segs
                try:
                    self.bm.faces.new((grid[r][sn], grid[r][s], grid[r + 1][s], grid[r + 1][sn])).smooth = smooth
                except ValueError:
                    pass

    def tube_path(self, pts, rad, segs, hex_c, shade=1.0, smooth=True):
        n = len(pts)
        if n < 2:
            return
        c = hex_rgb(hex_c, shade)
        rgba = (c[0], c[1], c[2], 1.0)
        rings_v = []
        for i in range(n):
            p = pts[i]
            if i == 0:
                tx, ty, tz = pts[1][0] - p[0], pts[1][1] - p[1], pts[1][2] - p[2]
            elif i == n - 1:
                tx, ty, tz = p[0] - pts[i - 1][0], p[1] - pts[i - 1][1], p[2] - pts[i - 1][2]
            else:
                tx, ty, tz = pts[i + 1][0] - pts[i - 1][0], pts[i + 1][1] - pts[i - 1][1], pts[i + 1][2] - pts[i - 1][2]
            tl = math.hypot(tx, ty, tz) or 1.0
            tx, ty, tz = tx / tl, ty / tl, tz / tl
            ux, uy, uz = (0.0, 1.0, 0.0) if abs(ty) < 0.92 else (1.0, 0.0, 0.0)
            sx = ty * uz - tz * uy
            sy = tz * ux - tx * uz
            sz = tx * uy - ty * ux
            sl = math.hypot(sx, sy, sz) or 1.0
            sx, sy, sz = sx / sl, sy / sl, sz / sl
            bx = sy * tz - sz * ty
            by = sz * tx - sx * tz
            bz = sx * ty - sy * tx
            r_here = rad[i] if isinstance(rad, (list, tuple)) else rad
            ring = []
            for k in range(segs):
                a = (k / segs) * math.tau
                ca, sa = math.cos(a), math.sin(a)
                ring.append(self._v((p[0] + (sx * ca + bx * sa) * r_here,
                                     p[1] + (sy * ca + by * sa) * r_here,
                                     p[2] + (sz * ca + bz * sa) * r_here), rgba))
            rings_v.append(ring)
        for i in range(n - 1):
            for k in range(segs):
                kn = (k + 1) % segs
                try:
                    self.bm.faces.new((rings_v[i][k], rings_v[i][kn], rings_v[i + 1][kn], rings_v[i + 1][k])).smooth = smooth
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


def build_paljak_roof(giwa, dancheong, gold, cx, y_eave, cz, hw, hd, ridge_hw, roof_h, lift_corner=1.15):
    """
    Authentic concave curved Korean Paljak (hip-and-gable) giwa roof with upturned corner eaves (Chunyeo),
    curved Yongmaru main ridge with golden Chimi finials, hip ridges, and jade-green Dancheong soffit!
    """
    nx, nz = 8, 5
    # Generate front (+Z) and back (-Z) concave curved roof slopes
    for sz in (-1.0, 1.0):
        grid = []
        for iz in range(nz + 1):
            v = iz / nz  # 0 at ridge, 1 at outer eave
            row = []
            # Width expands linearly from ridge_hw at v=0 to hw at v=1 (hipped corners!)
            cur_hw = ridge_hw + (hw - ridge_hw) * (v ** 0.85)
            # Concave catenary droop along slope
            y_base = y_eave + roof_h * ((1.0 - v) ** 1.48)
            z_pos = cz + sz * (hd * v)
            for ix in range(nx + 1):
                u = (ix / nx) * 2.0 - 1.0  # -1..+1
                x_pos = cx + u * cur_hw
                # Signature upturned Korean eave curl near corners (u -> +/-1, v -> 1)
                corner_lift = lift_corner * (abs(u) ** 3.2) * (v ** 1.8) + 0.35 * (u * u) * (1.0 - v)
                row.append((x_pos, y_base + corner_lift, z_pos))
            grid.append(row)
        for iz in range(nz):
            for ix in range(nx):
                p00 = grid[iz][ix]
                p10 = grid[iz][ix + 1]
                p11 = grid[iz + 1][ix + 1]
                p01 = grid[iz + 1][ix]
                col = GIWA_MAIN if (ix % 2 == 0) else 0x2c3036
                sh = 1.03 - 0.06 * (iz / max(1, nz - 1))
                if sz > 0:
                    giwa.quad(p00, p01, p11, p10, col, sh, smooth=True)
                    # Underside Dancheong eave soffit on outer 2 bands
                    if iz >= nz - 2:
                        dancheong.quad(
                            (p00[0], p00[1] - 0.24, p00[2]),
                            (p10[0], p10[1] - 0.24, p10[2]),
                            (p11[0], p11[1] - 0.24, p11[2]),
                            (p01[0], p01[1] - 0.24, p01[2]),
                            DANCHEONG_JADE, 0.94,
                        )
                else:
                    giwa.quad(p00, p10, p11, p01, col, sh, smooth=True)
                    if iz >= nz - 2:
                        dancheong.quad(
                            (p00[0], p00[1] - 0.24, p00[2]),
                            (p01[0], p01[1] - 0.24, p01[2]),
                            (p11[0], p11[1] - 0.24, p11[2]),
                            (p10[0], p10[1] - 0.24, p10[2]),
                            DANCHEONG_JADE, 0.94,
                        )
        # Sculpted thick front/back eave fascia lip
        for ix in range(nx):
            pa, pb = grid[nz][ix], grid[nz][ix + 1]
            pa_d = (pa[0], pa[1] - 0.30, pa[2])
            pb_d = (pb[0], pb[1] - 0.30, pb[2])
            if sz > 0:
                giwa.quad(pa_d, pb_d, pb, pa, GIWA_RIDGE, 1.04)
            else:
                giwa.quad(pb_d, pa_d, pa, pb, GIWA_RIDGE, 1.00)

    # Side hip slopes (+X and -X) + recessed Paljak triangular gable (Hapgak)
    for sx in (-1.0, 1.0):
        # Upper triangular Dancheong gable board (Hapgak) at x = cx + sx * ridge_hw
        gx = cx + sx * (ridge_hw - 0.15)
        y_top_g = y_eave + roof_h + 0.35
        y_mid_g = y_eave + roof_h * 0.42
        g_hd = hd * 0.48
        if sx > 0:
            dancheong.tri((gx, y_mid_g, cz + g_hd), (gx, y_mid_g, cz - g_hd), (gx, y_top_g, cz), DANCHEONG_RED, 1.02)
            # Lower hip skirt sweeping from gable base out to side eave x = cx + sx * hw
            giwa.quad((gx, y_mid_g, cz + g_hd), (cx + sx * hw, y_eave + lift_corner, cz + hd),
                      (cx + sx * hw, y_eave + lift_corner, cz - hd), (gx, y_mid_g, cz - g_hd), GIWA_MAIN, 0.98)
            # Side eave fascia
            giwa.quad((cx + sx * hw, y_eave + lift_corner - 0.30, cz + hd),
                      (cx + sx * hw, y_eave + lift_corner - 0.30, cz - hd),
                      (cx + sx * hw, y_eave + lift_corner, cz - hd),
                      (cx + sx * hw, y_eave + lift_corner, cz + hd), GIWA_RIDGE, 1.02)
        else:
            dancheong.tri((gx, y_mid_g, cz - g_hd), (gx, y_mid_g, cz + g_hd), (gx, y_top_g, cz), DANCHEONG_RED, 1.02)
            giwa.quad((gx, y_mid_g, cz - g_hd), (cx + sx * hw, y_eave + lift_corner, cz - hd),
                      (cx + sx * hw, y_eave + lift_corner, cz + hd), (gx, y_mid_g, cz + g_hd), GIWA_MAIN, 0.98)
            giwa.quad((cx + sx * hw, y_eave + lift_corner - 0.30, cz - hd),
                      (cx + sx * hw, y_eave + lift_corner - 0.30, cz + hd),
                      (cx + sx * hw, y_eave + lift_corner, cz + hd),
                      (cx + sx * hw, y_eave + lift_corner, cz - hd), GIWA_RIDGE, 1.02)

    # Raised curved main ridge (Yongmaru) + golden Chimi ridge finials
    ridge_pts = []
    for ix in range(nx + 1):
        u = (ix / nx) * 2.0 - 1.0
        ridge_pts.append((cx + u * ridge_hw, y_eave + roof_h + 0.35 * (u * u) + 0.24, cz))
    giwa.tube_path(ridge_pts, 0.32, 6, GIWA_RIDGE, 1.08, smooth=False)
    for sx in (-1.0, 1.0):
        gold.box(cx + sx * ridge_hw, y_eave + roof_h + 0.62, cz, 0.44, 0.68, 0.36, GOLD_MAIN, 1.08, cap_top=True)


def build_stone_lantern(granite, em_warm, cx, y0, cz, scale=1.0):
    """Traditional hexagonal Korean granite temple lantern (Seokdeung) with glowing firebox at night."""
    s = scale
    granite.cyl(cx, y0, cz, 0.62 * s, 0.62 * s, 0.56 * s, 0.56 * s, 0.32 * s, 6, GRANITE_SHADOW, 0.98, smooth=True)
    granite.cyl(cx, y0 + 0.32 * s, cz, 0.24 * s, 0.24 * s, 0.21 * s, 0.21 * s, 1.15 * s, 6, GRANITE_MAIN, 1.02, smooth=True)
    granite.cyl(cx, y0 + 1.47 * s, cz, 0.32 * s, 0.32 * s, 0.52 * s, 0.52 * s, 0.26 * s, 6, GRANITE_LIGHT, 1.05, smooth=True)
    em_warm.cyl(cx, y0 + 1.73 * s, cz, 0.36 * s, 0.36 * s, 0.36 * s, 0.36 * s, 0.54 * s, 6, DAY_LANTERN_GL, 1.04, smooth=True)
    granite.cyl(cx, y0 + 2.27 * s, cz, 0.72 * s, 0.72 * s, 0.18 * s, 0.18 * s, 0.42 * s, 6, GRANITE_LIGHT, 1.06, smooth=True)
    granite.ellipsoid(cx, y0 + 2.80 * s, cz, 0.16 * s, 0.20 * s, 0.16 * s, 6, 3, GRANITE_LIGHT, 1.08)


def build_daeungjeon_and_courtyard(granite, giwa, timber, dancheong, gold, em_warm):
    """
    Daeungjeon Main Temple Hall centered at (lx = -4.4, lz = +12.6), facing South-Southeast (+Z),
    plus 3-Story Granite Stone Pagoda & flanking stone lanterns in the front courtyard (lz = +29.0).
    """
    cx = -4.4
    cz = 12.6
    y_deck = 1.55

    # 1. Deep -4.0 m Hillside Stone Retaining Skirt & Elevated Granite Woldae Platform (24.4 m x 19.6 m)
    granite.box(cx, SKIRT_Y, cz, 24.4, y_deck - SKIRT_Y - 0.18, 19.6, SKIRT_STONE, 0.94, cap_top=True)
    granite.box(cx, y_deck - 0.18, cz, 24.8, 0.20, 20.0, GRANITE_MAIN, 1.02, cap_top=True)

    # Ceremonial Central & Side Front Granite Staircases descending from Woldae (+Z) to courtyard
    for sx_st in (-6.2, 0.0, 6.2):
        sw = 4.6 if sx_st == 0.0 else 2.6
        n_steps = 4
        for i in range(n_steps):
            sy = y_deck - (i + 1) * (2.2 / n_steps)
            sz_s = cz + 10.0 + (i + 1) * 0.70
            granite.box(cx + sx_st, sy - 0.55, sz_s, sw, 0.55, 0.78, GRANITE_LIGHT if i % 2 == 0 else GRANITE_MAIN, 1.02, cap_top=True)
        for side in (-1.0, 1.0):
            granite.box(cx + sx_st + side * (sw * 0.5 + 0.22), -0.65, cz + 11.4, 0.42, 2.45, 3.0, GRANITE_SHADOW, 0.98, cap_top=True)

    # 2. 5-Bay x 3-Bay Joseon Timber Hall Core (18.6 m x 12.4 m, y = y_deck .. y_deck + 5.6 m)
    hall_w, hall_d = 18.6, 12.4
    col_h = 5.45
    timber.box(cx, y_deck + 0.02, cz, hall_w + 1.2, 0.34, hall_d + 1.2, TIMBER_DARK, 0.98, cap_top=True)
    timber.box(cx, y_deck + 0.36, cz, hall_w - 0.9, col_h - 0.4, hall_d - 0.9, TIMBER_WALL, 1.00, cap_top=True)

    # 16 stout crimson Baeheullim cylindrical columns along perimeter
    col_xs = [cx - 9.0 + i * 3.6 for i in range(6)]
    col_zs = [cz - 6.0, cz - 2.0, cz + 2.0, cz + 6.0]
    for x_c in col_xs:
        for z_c in (col_zs[0], col_zs[-1]):
            granite.cyl(x_c, y_deck + 0.02, z_c, 0.46, 0.46, 0.42, 0.42, 0.36, 6, GRANITE_LIGHT, 1.04, cap_top=False)
            timber.cyl(x_c, y_deck + 0.38, z_c, 0.34, 0.34, 0.30, 0.30, col_h - 0.38, 8, TIMBER_CRIMSON, 1.04, cap_top=False)
    for z_c in (col_zs[1], col_zs[2]):
        for x_c in (col_xs[0], col_xs[-1]):
            granite.cyl(x_c, y_deck + 0.02, z_c, 0.46, 0.46, 0.42, 0.42, 0.36, 6, GRANITE_LIGHT, 1.04, cap_top=False)
            timber.cyl(x_c, y_deck + 0.38, z_c, 0.34, 0.34, 0.30, 0.30, col_h - 0.38, 8, TIMBER_CRIMSON, 1.04, cap_top=False)

    # Front Kkot-salmun wooden lattice doors with warm sanctuary Changhoji glow at night!
    for i in range(5):
        bx = cx - 7.2 + i * 3.6
        timber.box(bx, y_deck + 0.36, cz + 5.72, 2.75, 3.65, 0.22, TIMBER_DOOR, 1.02, cap_top=True)
        em_warm.box(bx, y_deck + 0.88, cz + 5.84, 2.25, 2.85, 0.08, DAY_LANTERN_GL, 1.04, cap_top=True)

    # Iconic Daeungjeon Signboard Plaque (Hyeonpan) centered under front eaves
    timber.box(cx, y_deck + 4.35, cz + 6.18, 3.2, 1.05, 0.18, TIMBER_DARK, 0.96, cap_top=True)
    gold.box(cx, y_deck + 4.42, cz + 6.26, 2.95, 0.90, 0.08, GOLD_MAIN, 1.08, cap_top=True)

    # 3. Richly Painted Dancheong Dapo Bracket Frieze & Eave Beams (y = y_deck+5.2 .. y_deck+6.4 m)
    dancheong.box(cx, y_deck + 5.20, cz, hall_w + 1.0, 0.52, hall_d + 1.0, DANCHEONG_JADE, 1.04, cap_top=True, cap_bot=True)
    dancheong.box(cx, y_deck + 5.72, cz, hall_w + 1.8, 0.42, hall_d + 1.8, DANCHEONG_RED, 1.02, cap_top=True, cap_bot=True)
    dancheong.box(cx, y_deck + 6.14, cz, hall_w + 2.4, 0.32, hall_d + 2.4, DANCHEONG_OCHRE, 1.04, cap_top=True, cap_bot=True)
    for i in range(9):
        bx = cx - 8.4 + i * 2.1
        for sz in (-1.0, 1.0):
            dancheong.box(bx, y_deck + 5.55, cz + sz * 6.45, 0.58, 0.72, 0.85, DANCHEONG_TEAL, 1.05, cap_top=True)

    em_warm.box(cx, y_deck + 5.28, cz + 6.32, hall_w - 1.5, 0.10, 0.14, DAY_UPLIGHT, 1.05, cap_top=True)

    # 4. Sweeping Concave Curved Paljak Giwa Roof (hw = 12.6 m -> 25.2 m wide, hd = 9.4 m -> 18.8 m deep, peak = 13.9 m!)
    build_paljak_roof(giwa, dancheong, gold, cx, y_deck + 6.30, cz, hw=12.6, hd=9.4, ridge_hw=7.8, roof_h=5.65, lift_corner=1.25)

    # 5. Front Courtyard 3-Story Granite Stone Pagoda (Samcheung Seoktap) & Lanterns at (lx = -4.4, lz = +29.0)
    pz = 29.0
    yp = -0.35
    granite.box(cx, SKIRT_Y, pz, 5.2, yp - SKIRT_Y + 0.55, 5.2, SKIRT_STONE, 0.95, cap_top=True)
    granite.box(cx, yp + 0.55, pz, 4.4, 0.52, 4.4, GRANITE_MAIN, 1.02, cap_top=True)
    granite.box(cx, yp + 1.07, pz, 3.2, 0.85, 3.2, GRANITE_LIGHT, 1.04, cap_top=True)
    cur_y = yp + 1.92
    for bw, ew, bh in [(2.15, 3.30, 0.92), (1.75, 2.75, 0.78), (1.38, 2.22, 0.66)]:
        granite.box(cx, cur_y, pz, bw, bh, bw, GRANITE_MAIN, 1.01, cap_top=True)
        cur_y += bh
        granite.frustum_box(cx, cur_y, pz, bw + 0.25, bw + 0.25, ew, ew, 0.22, GRANITE_SHADOW, 0.98, cap_top=True)
        cur_y += 0.22
        granite.frustum_box(cx, cur_y, pz, ew, ew, bw - 0.15, bw - 0.15, 0.28, GRANITE_LIGHT, 1.06, cap_top=True)
        cur_y += 0.28
    gold.cyl(cx, cur_y, pz, 0.22, 0.22, 0.06, 0.06, 0.95, 6, GOLD_MAIN, 1.08)

    build_stone_lantern(granite, em_warm, cx - 5.2, yp + 0.40, pz - 2.6, scale=1.05)
    build_stone_lantern(granite, em_warm, cx + 5.2, yp + 0.40, pz - 2.6, scale=1.05)
    for ix in range(-3, 4):
        lx_l = cx + ix * 2.4
        em_warm.ellipsoid(lx_l, y_deck + 3.85, cz + 8.6, 0.24, 0.28, 0.24, 6, 3, DAY_LANTERN_GL, 1.06)


def build_mireukdaebul(granite, gold, em_warm):
    """
    23 m Mireukdaebul (Great Granite Maitreya Buddha Statue) at (lx = +9.2, lz = -15.8), facing SSE (+Z),
    rising majestically from its tiered granite prayer plaza & sculpted double-ring Lotus Pedestal!
    Total height above terrace = 23.0 m (y = +1.75 .. +24.75 m).
    """
    cx = 9.2
    cz = -15.8
    y_plaza = 1.65

    # 1. Tiered Granite Prayer Courtyard & -4.0 m Hillside Stone Retaining Skirt
    granite.box(cx, SKIRT_Y, cz + 3.0, 16.0, y_plaza - SKIRT_Y - 0.15, 16.0, SKIRT_STONE, 0.94, cap_top=True)
    granite.box(cx, y_plaza - 0.15, cz + 3.0, 16.4, 0.20, 16.4, GRANITE_MAIN, 1.02, cap_top=True)
    for sx in (-1.0, 1.0):
        granite.box(cx + sx * 7.8, y_plaza + 0.05, cz + 3.0, 0.55, 0.82, 15.6, GRANITE_LIGHT, 1.03, cap_top=True)
    granite.box(cx, y_plaza + 0.05, cz - 4.8, 16.0, 1.10, 0.72, GRANITE_SHADOW, 0.98, cap_top=True)
    for i in range(4):
        sy = y_plaza - (i + 1) * 0.42
        granite.box(cx, sy - 0.42, cz + 11.2 + i * 0.65, 6.4, 0.42, 0.72, GRANITE_LIGHT if i % 2 == 0 else GRANITE_MAIN, 1.02, cap_top=True)

    # 2. Carved Octagonal Altar & Double-Ring Sculpted Lotus Pedestal (Yeonhwadae, y = y_plaza .. y_plaza + 4.3 m)
    granite.box(cx, y_plaza + 0.05, cz, 9.2, 1.15, 8.2, GRANITE_MAIN, 1.00, cap_top=True)
    granite.box(cx, y_plaza + 1.20, cz, 7.6, 0.75, 6.8, GRANITE_LIGHT, 1.04, cap_top=True)
    granite.cyl(cx, y_plaza + 1.95, cz, 3.65, 3.35, 3.10, 2.85, 1.05, 10, GRANITE_SHADOW, 0.98, smooth=True)
    granite.cyl(cx, y_plaza + 3.00, cz, 3.05, 2.80, 3.85, 3.55, 1.25, 10, GRANITE_LIGHT, 1.06, smooth=True)
    for k in range(8):
        a = (k / 8.0) * math.tau
        granite.ellipsoid(cx + math.cos(a) * 3.42, y_plaza + 3.55, cz + math.sin(a) * 3.15,
                          0.82, 0.72, 0.60, 6, 3, GRANITE_LIGHT, 1.07)

    em_warm.cyl(cx, y_plaza + 1.96, cz, 3.92, 3.62, 3.92, 3.62, 0.14, 10, DAY_UPLIGHT, 1.06, cap_top=False)
    em_warm.box(cx, y_plaza + 0.06, cz + 4.25, 7.8, 0.10, 0.22, DAY_UPLIGHT, 1.05, cap_top=True)

    # 3. Towering 23 m Standing Granite Maitreya Buddha (y = y_plaza+4.25 .. y_plaza+23.10 m, peak = 24.75 m!)
    yb = y_plaza + 4.25
    granite.cyl(cx, yb, cz, 2.75, 2.30, 2.52, 2.08, 4.40, 10, GRANITE_MAIN, 1.01)
    granite.cyl(cx, yb + 4.40, cz, 2.52, 2.08, 2.38, 1.94, 4.10, 10, GRANITE_MAIN, 1.03)
    for ry_f, rw_f in [(yb + 2.0, 2.15), (yb + 4.6, 2.02), (yb + 7.2, 1.90)]:
        arc = []
        for s in range(6):
            t = (s / 5.0) * 2.0 - 1.0
            px = cx + t * rw_f
            py = ry_f - 0.58 * (1.0 - t * t)
            pz = cz + 1.96 + 0.26 * (1.0 - t * t)
            arc.append((px, py, pz))
        granite.tube_path(arc, 0.17, 4, GRANITE_LIGHT, 1.06)

    granite.cyl(cx, yb + 8.50, cz, 2.40, 1.92, 2.78, 2.02, 4.45, 10, GRANITE_MAIN, 1.04)
    for sx in (-1.0, 1.0):
        granite.ellipsoid(cx + sx * 2.42, yb + 12.45, cz - 0.05, 1.05, 0.92, 1.25, 6, 4, GRANITE_LIGHT, 1.06)

    for sx in (-1.0, 1.0):
        granite.tube_path([
            (cx + sx * 2.45, yb + 12.10, cz + 0.10),
            (cx + sx * 2.55, yb + 9.45, cz + 0.95),
            (cx + sx * 0.95, yb + 9.65, cz + 2.15),
        ], [0.85, 0.78, 0.52], 5, GRANITE_LIGHT, 1.05)
    granite.ellipsoid(cx, yb + 9.72, cz + 2.30, 0.95, 0.58, 0.52, 6, 4, GRANITE_LIGHT, 1.08)
    gold.ellipsoid(cx, yb + 10.12, cz + 2.52, 0.36, 0.42, 0.32, 6, 3, GOLD_MAIN, 1.10)

    granite.cyl(cx, yb + 12.85, cz + 0.12, 1.08, 1.02, 0.98, 0.95, 0.88, 8, GRANITE_SHADOW, 1.00)
    granite.ellipsoid(cx, yb + 15.10, cz + 0.25, 1.48, 1.72, 1.56, 8, 5, GRANITE_LIGHT, 1.08)
    for sx in (-1.0, 1.0):
        granite.ellipsoid(cx + sx * 1.50, yb + 14.75, cz + 0.15, 0.28, 0.85, 0.38, 6, 3, GRANITE_MAIN, 1.03)
    gold.ellipsoid(cx, yb + 15.55, cz + 1.78, 0.18, 0.18, 0.12, 5, 3, GOLD_MAIN, 1.12)

    granite.cyl(cx, yb + 16.45, cz + 0.20, 1.46, 1.48, 1.56, 1.56, 0.85, 8, GRANITE_MAIN, 1.04)
    gold.box(cx, yb + 16.72, cz + 1.72, 0.95, 0.62, 0.16, GOLD_MAIN, 1.08, cap_top=True)
    granite.frustum_box(cx, yb + 17.28, cz + 0.20, 3.85, 3.55, 4.35, 4.00, 0.52, GRANITE_LIGHT, 1.08, cap_top=True, cap_bot=True)
    granite.frustum_box(cx, yb + 17.80, cz + 0.20, 3.40, 3.10, 2.20, 2.00, 0.45, GRANITE_MAIN, 1.04, cap_top=True)
    granite.cyl(cx, yb + 18.25, cz + 0.20, 0.85, 0.85, 0.35, 0.35, 0.60, 8, GRANITE_LIGHT, 1.08)

    gold.cyl(cx, y_plaza + 0.05, cz + 6.4, 0.72, 0.72, 0.82, 0.82, 1.15, 8, GOLD_BRONZE, 1.02)
    gold.cyl(cx, y_plaza + 1.20, cz + 6.4, 0.92, 0.92, 0.78, 0.78, 0.32, 8, GOLD_MAIN, 1.06)
    build_stone_lantern(granite, em_warm, cx - 5.2, y_plaza + 0.05, cz + 7.2, scale=1.18)
    build_stone_lantern(granite, em_warm, cx + 5.2, y_plaza + 0.05, cz + 7.2, scale=1.18)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    granite   = BucketBuilder("Granite_Terrace_Buddha",     roughness=0.78, metallic=0.04,
                              emissive_rgb=(0.58, 0.48, 0.34), emissive_strength=0.38)
    giwa      = BucketBuilder("Giwa_Curved_Roof",           roughness=0.68, metallic=0.08)
    timber    = BucketBuilder("Crimson_Timber_Columns",     roughness=0.62, metallic=0.04)
    dancheong = BucketBuilder("Dancheong_Eaves_Brackets",   roughness=0.58, metallic=0.05,
                              emissive_rgb=(0.45, 0.38, 0.24), emissive_strength=0.25)
    gold      = BucketBuilder("Gilt_Bronze_Accents",        roughness=0.30, metallic=0.85,
                              emissive_rgb=(0.88, 0.70, 0.30), emissive_strength=0.35)
    em_warm   = BucketBuilder("Night_Glow_Temple_Lanterns", roughness=0.24, metallic=0.05,
                              emissive_rgb=(1.00, 0.78, 0.40), emissive_strength=2.15)

    build_daeungjeon_and_courtyard(granite, giwa, timber, dancheong, gold, em_warm)
    build_mireukdaebul(granite, gold, em_warm)

    objs = [b.to_object() for b in (granite, giwa, timber, dancheong, gold, em_warm)]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[bongeunsa] Built {len(objs)} meshes, {total_tris} tris:")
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
    print(f"[bongeunsa] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
