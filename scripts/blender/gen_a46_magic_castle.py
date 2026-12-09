"""
scripts/blender/gen_a46_magic_castle.py -- Blender 4.0.2 Headless Hero Landmark Generator (ISC License)

A46 Songpa-gu Jamsil Lotte World Magic Island Magic Castle
(송파구 잠실 롯데월드 매직아일랜드 매직캐슬, 37.508502, 127.100283)
Zero-JS GLB Hero Asset (`public/models/heroes/magic-castle.glb`) loaded via A25 GLTFLoader (`+0 B JS`),
paired with `farShapes["magic-castle"]` in `public/data/landmarks-meta.json` (`far: true`, `+0` DC).

Architecture (local Three.js frame rotated by ry = +0.5236 rad matching exact OSM footprint
c_21_12 #34 on Seokchon Lake West Lake artificial island; -Z faces NNW toward Lotte World Adventure
bridge and Lotte World Tower, +Z faces SSE overlooking Seokchon Lake):
  - Deep Rusticated Granite Seawall Foundation & Terrace Plinth (y = -6.20..+2.10 m):
      Extends down to y = -6.20 m (below Seokchon Lake water level) so zero floating on sloped island
      edges, rising to a fortified limestone terrace deck at +2.10 m (clearing max HDEM +1.88 m) with
      a grand stepped NNW entrance approach and lakeside chamfered bastion promenade.
  - Multi-Tiered Pale Limestone Castle Walls, Ramparts & Gothic Keep (y = +2.10..+28.0 m):
      Notched medieval battlements/merlons, corner cylindrical watchtowers, twin NNW gatehouse towers
      framing the pointed gothic entrance archway, arched lakeside loggia, stepped fairytale central
      palace hall, corbeled stone machicolation galleries, and soaring 10-sided central keep drum.
  - Iconic Royal-Blue Conical Fairytale Spires & Pitched Roofs (y = +9.2..+41.8 m):
      11 staggered royal-blue conical spires (#1E4D8C / #2864B0 / #367BD0) crowned with gilded
      brass orbs and star finials, plus pitched royal-blue hall roofs and miniature spire dormers.
  - Night-Only Fairytale Illumination (A25 TOD: 0 noon, 0.55x sunset, 1.0x night):
      Warm golden gothic lancet windows, portal glow, and battlement sconces (`Night_Glow_Warm`)
      paired with Lotte World's signature sapphire-blue spire eave uplight rings (`Night_Glow_Royal`).

5 merged PBR meshes (5 Draw Calls total, zero embedded textures, vertex-colored COLOR_0):
  1. Castle_Stone_Masonry   (roughness 0.80, metallic 0.04, non-emissive)
  2. Royal_Blue_Spire_Roofs (roughness 0.40, metallic 0.14, non-emissive)
  3. Gold_Trim_Ironwork     (roughness 0.28, metallic 0.80, non-emissive)
  4. Night_Glow_Warm        (roughness 0.24, metallic 0.06, warm golden windows & portal glow)
  5. Night_Glow_Royal       (roughness 0.22, metallic 0.10, royal-blue spire uplight rings)

Usage:
  /usr/bin/blender --background --python-exit-code 1 --python scripts/blender/gen_a46_magic_castle.py
"""
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "magic-castle.glb")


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


# Lotte World Magic Castle Palette
SEAWALL_DARK  = 0x625f5a  # Rusticated granite lake-edge foundation skirt
PLINTH_STONE  = 0xb8b0a1  # Fortress terrace stone & rampart paving
STEP_STONE    = 0xcdc6b8  # Approach steps & stone coping
WALL_IVORY    = 0xebe4d6  # Iconic pale warm limestone castle masonry
WALL_WARM     = 0xdfd6c4  # Subtle ashlar course variation
WALL_TRIM     = 0xf4efe4  # Corbel brackets, string courses & gothic archivolts
WALL_SHADOW   = 0xc3b9a6  # Recessed portal reveals & parapet inner walls

BLUE_DEEP     = 0x1a447d  # Deep royal-blue spire eave shade
BLUE_ROYAL    = 0x255da8  # Classic Lotte World royal-blue conical roof
BLUE_BRIGHT   = 0x3574c4  # Sunlit upper royal-blue spire crest

GOLD_BRIGHT   = 0xe5bf52  # Gilded spire finials, orbs & portal crest
GOLD_DEEP     = 0xb58d2e  # Antique brass bands & pennants
IRON_DARK     = 0x2b323b  # Wrought-iron gothic tracery & portcullis

DAY_WINDOW    = 0x293b52  # Cool slate gothic glass by day (glows golden at night)
DAY_PORTAL    = 0x3a4350  # Entrance portal recess by day (glows warm gold at night)
DAY_BLUE_RING = 0x6c9bd2  # Subtle pale-blue cornice accent by day (glows royal blue at night)

SKIRT_Y = -6.20
DECK_Y  = 2.10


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
        c0 = hex_rgb(hex_c, shade * 0.91)
        c1 = hex_rgb(hex_c, shade * 1.06)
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

    def frustum(self, cx, y0, cz, r0, r1, h, hex_bot, hex_top=None, segs=10,
                shade_bot=0.92, shade_top=1.06, cap_top=True, cap_bot=False, smooth=True, phase=0.0):
        if hex_top is None:
            hex_top = hex_bot
        cb = hex_rgb(hex_bot, shade_bot)
        ct = hex_rgb(hex_top, shade_top)
        rb = (cb[0], cb[1], cb[2], 1.0)
        rt = (ct[0], ct[1], ct[2], 1.0)
        y1 = y0 + h
        bot, top = [], []
        for i in range(segs):
            a = phase + 2.0 * math.pi * i / segs
            ca, sa = math.cos(a), math.sin(a)
            bot.append(self._v((cx + ca * r0, y0, cz + sa * r0), rb))
            if r1 > 0.01:
                top.append(self._v((cx + ca * r1, y1, cz + sa * r1), rt))
        if r1 <= 0.01:
            apex = self._v((cx, y1, cz), rt)
            for i in range(segs):
                j = (i + 1) % segs
                try:
                    self.bm.faces.new((bot[j], bot[i], apex)).smooth = smooth
                except ValueError:
                    pass
        else:
            for i in range(segs):
                j = (i + 1) % segs
                try:
                    self.bm.faces.new((bot[j], bot[i], top[i], top[j])).smooth = smooth
                except ValueError:
                    pass
            if cap_top:
                tc = self._v((cx, y1, cz), rt)
                for i in range(segs):
                    j = (i + 1) % segs
                    try:
                        self.bm.faces.new((top[j], top[i], tc)).smooth = False
                    except ValueError:
                        pass
        if cap_bot:
            bc = self._v((cx, y0, cz), rb)
            for i in range(segs):
                j = (i + 1) % segs
                try:
                    self.bm.faces.new((bot[i], bot[j], bc)).smooth = False
                except ValueError:
                    pass

    def pitched_roof(self, cx, y0, cz, w, d, ridge_h, axis, hex_eave, hex_ridge):
        hx, hz = w * 0.5, d * 0.5
        y1 = y0 + ridge_h
        ce = hex_rgb(hex_eave, 0.90)
        cr = hex_rgb(hex_ridge, 1.08)
        re = (ce[0], ce[1], ce[2], 1.0)
        rr = (cr[0], cr[1], cr[2], 1.0)
        if axis == "X":
            v00 = self._v((cx - hx, y0, cz - hz), re)
            v10 = self._v((cx + hx, y0, cz - hz), re)
            v11 = self._v((cx + hx, y0, cz + hz), re)
            v01 = self._v((cx - hx, y0, cz + hz), re)
            r0 = self._v((cx - hx, y1, cz), rr)
            r1 = self._v((cx + hx, y1, cz), rr)
            for vs in ((v01, v11, r1, r0), (v10, v00, r0, r1), (v00, v01, r0), (v11, v10, r1)):
                try: self.bm.faces.new(vs).smooth = False
                except ValueError: pass
        else:
            v00 = self._v((cx - hx, y0, cz - hz), re)
            v10 = self._v((cx + hx, y0, cz - hz), re)
            v11 = self._v((cx + hx, y0, cz + hz), re)
            v01 = self._v((cx - hx, y0, cz + hz), re)
            r0 = self._v((cx, y1, cz - hz), rr)
            r1 = self._v((cx, y1, cz + hz), rr)
            for vs in ((v00, v01, r1, r0), (v11, v10, r0, r1), (v10, v00, r0), (v01, v11, r1)):
                try: self.bm.faces.new(vs).smooth = False
                except ValueError: pass

    def gable_wall(self, cx, y0, cz, span, h, axis, facing, hex_c, shade=1.0):
        hs = span * 0.5
        if axis == "X":
            if facing > 0:
                self.tri((cx - hs, y0, cz), (cx + hs, y0, cz), (cx, y0 + h, cz), hex_c, shade)
            else:
                self.tri((cx + hs, y0, cz), (cx - hs, y0, cz), (cx, y0 + h, cz), hex_c, shade)
        else:
            if facing > 0:
                self.tri((cx, y0, cz + hs), (cx, y0, cz - hs), (cx, y0 + h, cz), hex_c, shade)
            else:
                self.tri((cx, y0, cz - hs), (cx, y0, cz + hs), (cx, y0 + h, cz), hex_c, shade)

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


def add_battlements_x(stone, x0, x1, y, z, depth=0.68, merlon_w=1.85, merlon_h=1.05, gap=1.65):
    x = x0 + merlon_w * 0.5
    while x <= x1 - merlon_w * 0.35:
        stone.box(x, y, z, merlon_w, merlon_h, depth, WALL_TRIM, 1.04)
        x += merlon_w + gap


def add_battlements_z(stone, z0, z1, y, x, depth=0.68, merlon_w=1.85, merlon_h=1.05, gap=1.65):
    z = z0 + merlon_w * 0.5
    while z <= z1 - merlon_w * 0.35:
        stone.box(x, y, z, depth, merlon_h, merlon_w, WALL_TRIM, 1.02)
        z += merlon_w + gap


def add_gothic_window(stone, metal, em_warm, cx, y0, cz, w, h, face):
    hw = w * 0.5
    arch_h = h * 0.28
    rect_h = h - arch_h
    out_off = 0.09
    if face == "N":
        z_gl = cz - out_off
        em_warm.quad((cx + hw, y0, z_gl), (cx - hw, y0, z_gl),
                     (cx - hw, y0 + rect_h, z_gl), (cx + hw, y0 + rect_h, z_gl), DAY_WINDOW, 1.00)
        em_warm.tri((cx + hw, y0 + rect_h, z_gl), (cx - hw, y0 + rect_h, z_gl),
                    (cx, y0 + h, z_gl), DAY_WINDOW, 1.05)
        stone.box(cx, y0 - 0.16, cz - 0.14, w + 0.44, 0.18, 0.28, WALL_TRIM, 1.04)
        metal.quad((cx + 0.06, y0 + 0.04, z_gl - 0.04), (cx - 0.06, y0 + 0.04, z_gl - 0.04),
                   (cx - 0.06, y0 + h - 0.20, z_gl - 0.04), (cx + 0.06, y0 + h - 0.20, z_gl - 0.04), IRON_DARK, 0.96)
    elif face == "S":
        z_gl = cz + out_off
        em_warm.quad((cx - hw, y0, z_gl), (cx + hw, y0, z_gl),
                     (cx + hw, y0 + rect_h, z_gl), (cx - hw, y0 + rect_h, z_gl), DAY_WINDOW, 1.02)
        em_warm.tri((cx - hw, y0 + rect_h, z_gl), (cx + hw, y0 + rect_h, z_gl),
                    (cx, y0 + h, z_gl), DAY_WINDOW, 1.06)
        stone.box(cx, y0 - 0.16, cz + 0.14, w + 0.44, 0.18, 0.28, WALL_TRIM, 1.05)
        metal.quad((cx - 0.06, y0 + 0.04, z_gl + 0.04), (cx + 0.06, y0 + 0.04, z_gl + 0.04),
                   (cx + 0.06, y0 + h - 0.20, z_gl + 0.04), (cx - 0.06, y0 + h - 0.20, z_gl + 0.04), IRON_DARK, 0.96)
    elif face == "E":
        x_gl = cx + out_off
        em_warm.quad((x_gl, y0, cz + hw), (x_gl, y0, cz - hw),
                     (x_gl, y0 + rect_h, cz - hw), (x_gl, y0 + rect_h, cz + hw), DAY_WINDOW, 1.01)
        em_warm.tri((x_gl, y0 + rect_h, cz + hw), (x_gl, y0 + rect_h, cz - hw),
                    (x_gl, y0 + h, cz), DAY_WINDOW, 1.05)
        stone.box(cx + 0.14, y0 - 0.16, cz, 0.28, 0.18, w + 0.44, WALL_TRIM, 1.04)
        metal.quad((x_gl + 0.04, y0 + 0.04, cz + 0.06), (x_gl + 0.04, y0 + 0.04, cz - 0.06),
                   (x_gl + 0.04, y0 + h - 0.20, cz - 0.06), (x_gl + 0.04, y0 + h - 0.20, cz + 0.06), IRON_DARK, 0.96)
    elif face == "W":
        x_gl = cx - out_off
        em_warm.quad((x_gl, y0, cz - hw), (x_gl, y0, cz + hw),
                     (x_gl, y0 + rect_h, cz + hw), (x_gl, y0 + rect_h, cz - hw), DAY_WINDOW, 0.98)
        em_warm.tri((x_gl, y0 + rect_h, cz - hw), (x_gl, y0 + rect_h, cz + hw),
                    (x_gl, y0 + h, cz), DAY_WINDOW, 1.02)
        stone.box(cx - 0.14, y0 - 0.16, cz, 0.28, 0.18, w + 0.44, WALL_TRIM, 1.02)
        metal.quad((x_gl - 0.04, y0 + 0.04, cz - 0.06), (x_gl - 0.04, y0 + 0.04, cz + 0.06),
                   (x_gl - 0.04, y0 + h - 0.20, cz + 0.06), (x_gl - 0.04, y0 + h - 0.20, cz - 0.06), IRON_DARK, 0.96)


def build_turret(stone, roof, metal, em_warm, em_royal, cx, cz, y_base, shaft_h, r_shaft,
                 spire_h, segs=10, windows=4, finial_h=1.45, has_dormers=False, corbel_only=False):
    if corbel_only:
        stone.frustum(cx, y_base - 2.4, cz, r_shaft * 0.28, r_shaft * 1.02, 2.4,
                      WALL_SHADOW, WALL_TRIM, segs=segs, cap_top=False)
    # Main cylindrical pale limestone shaft
    stone.frustum(cx, y_base, cz, r_shaft * 1.03, r_shaft * 0.97,
                  shaft_h, WALL_WARM, WALL_IVORY, segs=segs, cap_top=False)

    # Corbeled machicolation gallery crown below spire eave
    y_crown = y_base + shaft_h
    r_crown = r_shaft * 1.16
    stone.frustum(cx, y_crown - 0.95, cz, r_shaft * 0.97, r_crown, 0.95, WALL_SHADOW, WALL_TRIM, segs=segs, cap_top=False)
    stone.frustum(cx, y_crown, cz, r_crown, r_crown, 0.72, WALL_IVORY, WALL_TRIM, segs=segs, cap_top=True)
    # Night royal-blue spire uplight ring tucked visibly beneath spire overhang
    em_royal.frustum(cx, y_crown + 0.28, cz, r_crown * 1.08, r_crown * 1.15, 0.44,
                     DAY_BLUE_RING, DAY_BLUE_RING, segs=segs, cap_top=False)

    # Tall iconic royal-blue conical spire (flared eave + soaring needle cone!)
    y_eave = y_crown + 0.70
    r_eave = r_crown * 1.12
    flare_h = spire_h * 0.22
    r_mid = r_eave * 0.68
    roof.frustum(cx, y_eave - 0.15, cz, r_eave, r_mid, flare_h + 0.15,
                 BLUE_DEEP, BLUE_ROYAL, segs=segs, cap_top=False, cap_bot=True)
    roof.frustum(cx, y_eave + flare_h, cz, r_mid, 0.04, spire_h - flare_h,
                 BLUE_ROYAL, BLUE_BRIGHT, segs=segs, cap_top=False)

    # Gilded spire finial rod + diamond orb
    y_tip = y_eave + spire_h
    metal.frustum(cx, y_tip - 0.30, cz, 0.14, 0.02, finial_h + 0.30, GOLD_DEEP, GOLD_BRIGHT, segs=4, smooth=False, cap_top=False)
    metal.frustum(cx, y_tip + finial_h * 0.22, cz, 0.26, 0.26, 0.30, GOLD_BRIGHT, GOLD_BRIGHT, segs=4, smooth=False, cap_top=True, cap_bot=False)

    # Lancet windows around upper shaft
    if windows > 0:
        w_y = y_base + shaft_h * 0.62
        w_h = min(2.6, shaft_h * 0.28)
        w_w = min(0.92, r_shaft * 0.48)
        for i in range(windows):
            ang = 2.0 * math.pi * i / windows + math.pi * 0.25
            ca, sa = math.cos(ang), math.sin(ang)
            r_out = r_shaft * 1.02
            wx, wz = cx + ca * r_out, cz + sa * r_out
            tx, tz = -sa * (w_w * 0.5), ca * (w_w * 0.5)
            em_warm.quad(
                (wx - tx, w_y, wz - tz), (wx + tx, w_y, wz + tz),
                (wx + tx, w_y + w_h * 0.72, wz + tz), (wx - tx, w_y + w_h * 0.72, wz - tz),
                DAY_WINDOW, 1.02,
            )
            em_warm.tri(
                (wx - tx, w_y + w_h * 0.72, wz - tz), (wx + tx, w_y + w_h * 0.72, wz + tz),
                (wx, w_y + w_h, wz), DAY_WINDOW, 1.06,
            )

    # Miniature gothic spire dormers on primary towers
    if has_dormers:
        for i in range(4):
            ang = math.pi * 0.5 * i
            ca, sa = math.cos(ang), math.sin(ang)
            dr = r_eave * 0.72
            dx, dz = cx + ca * dr, cz + sa * dr
            dy = y_eave + flare_h * 0.45
            stone.box(dx, dy, dz, 1.15, 1.75, 1.15, WALL_IVORY, 1.03, cap_top=False)
            roof.frustum(dx, dy + 1.70, dz, 0.92, 0.04, 1.95, BLUE_ROYAL, BLUE_BRIGHT, segs=4, smooth=False, phase=math.pi * 0.25)


def build_foundation_and_ramparts(stone, roof, metal, em_warm):
    # Deep battered lake-edge seawall foundation skirt down to y = -6.20 m
    stone.box(0.0, SKIRT_Y, 2.2, 35.6, DECK_Y - SKIRT_Y, 28.2, SEAWALL_DARK, 0.94, cap_top=True)
    # Chamfered octagonal lakeside bastion terrace extending toward +Z (Seokchon Lake!)
    stone.frustum(0.0, SKIRT_Y, 10.6, 13.8, 13.2, DECK_Y - SKIRT_Y, SEAWALL_DARK, PLINTH_STONE, segs=8, smooth=False, phase=math.pi / 8)
    stone.box(0.0, DECK_Y - 0.22, 2.2, 36.2, 0.26, 28.8, PLINTH_STONE, 1.04, cap_top=True)

    # Grand NNW (-Z) Drawbridge Approach Terrace & Monumental Entry Stairs
    stone.box(0.0, SKIRT_Y, -10.8, 12.4, DECK_Y - SKIRT_Y, 4.4, PLINTH_STONE, 1.00, cap_top=True)
    for i in range(4):
        sy = DECK_Y - 0.62 * (i + 1)
        stone.box(0.0, SKIRT_Y, -13.0 - 0.65 * i, 10.4 + i * 0.7, sy - SKIRT_Y, 0.72,
                  STEP_STONE if i % 2 == 0 else PLINTH_STONE, 1.02)
    for sx in (-5.6, 5.6):
        stone.box(sx, DECK_Y, -12.6, 1.35, 2.45, 1.35, WALL_IVORY, 1.02)
        em_warm.box(sx, DECK_Y + 2.45, -12.6, 0.66, 0.72, 0.66, DAY_PORTAL, 1.06)
        metal.frustum(sx, DECK_Y + 3.17, -12.6, 0.48, 0.04, 0.65, GOLD_BRIGHT, GOLD_BRIGHT, segs=4, smooth=False, phase=math.pi * 0.25)

    # Lower Fortress Curtain Walls & Courtyard Enclosure (y = 2.10..9.30 m)
    wall_h = 7.2
    stone.box(0.0, DECK_Y, 1.8, 28.8, wall_h, 21.6, WALL_IVORY, 0.99, cap_top=True)
    stone.box(0.0, DECK_Y, 1.8, 29.4, 2.1, 22.2, PLINTH_STONE, 0.96, cap_top=False)
    stone.box(0.0, DECK_Y + wall_h - 0.35, 1.8, 29.6, 0.42, 22.4, WALL_TRIM, 1.05, cap_top=True)

    y_bat = DECK_Y + wall_h
    add_battlements_x(stone, -14.0, -5.8, y_bat, -8.8)
    add_battlements_x(stone, 5.8, 14.0, y_bat, -8.8)
    add_battlements_x(stone, -13.8, 13.8, y_bat, 12.4)
    add_battlements_z(stone, -8.4, 12.0, y_bat, -14.2)
    add_battlements_z(stone, -8.4, 12.0, y_bat, 14.2)

    # Grand NNW (-Z) Gatehouse Block & Pointed Gothic Entrance Portal
    stone.box(0.0, DECK_Y, -9.2, 10.6, 11.4, 4.4, WALL_IVORY, 1.02, cap_top=True)
    stone.box(0.0, DECK_Y + 11.4, -9.2, 11.0, 0.40, 4.8, WALL_TRIM, 1.06, cap_top=True)
    add_battlements_x(stone, -4.6, 4.6, DECK_Y + 11.8, -11.1, depth=0.60, merlon_w=1.45, merlon_h=0.90, gap=1.05)
    roof.pitched_roof(0.0, DECK_Y + 11.6, -9.0, 9.2, 3.8, 4.2, "X", BLUE_DEEP, BLUE_BRIGHT)

    # Iconic Gothic Pointed Entrance Archway on -Z
    em_warm.quad((2.4, DECK_Y + 0.1, -11.44), (-2.4, DECK_Y + 0.1, -11.44),
                 (-2.4, DECK_Y + 4.4, -11.44), (2.4, DECK_Y + 4.4, -11.44), DAY_PORTAL, 1.02)
    em_warm.tri((2.4, DECK_Y + 4.4, -11.44), (-2.4, DECK_Y + 4.4, -11.44),
                (0.0, DECK_Y + 6.5, -11.44), DAY_PORTAL, 1.06)
    for sx in (-2.75, 2.75):
        stone.box(sx, DECK_Y, -11.52, 0.72, 4.9, 0.62, WALL_TRIM, 1.04)
    stone.box(0.0, DECK_Y + 6.4, -11.54, 6.4, 0.45, 0.65, WALL_TRIM, 1.06)
    metal.frustum(0.0, DECK_Y + 7.2, -11.58, 0.95, 0.95, 0.22, GOLD_DEEP, GOLD_BRIGHT, segs=8, smooth=False, phase=math.pi / 8)
    for px in (-1.5, 0.0, 1.5):
        metal.box(px, DECK_Y + 0.2, -11.52, 0.12, 4.6, 0.10, IRON_DARK, 0.95, cap_top=False)
    for py in (DECK_Y + 1.8, DECK_Y + 3.6):
        metal.box(0.0, py, -11.52, 4.7, 0.12, 0.10, IRON_DARK, 0.95, cap_top=False)
    add_gothic_window(stone, metal, em_warm, 0.0, DECK_Y + 8.0, -11.40, 1.85, 2.85, "N")

    # Lower curtain wall Gothic windows
    for gx in (-9.6, 9.6):
        add_gothic_window(stone, metal, em_warm, gx, DECK_Y + 2.8, -9.00, 1.45, 3.2, "N")
    for gx in (-9.4, -3.2, 3.2, 9.4):
        add_gothic_window(stone, metal, em_warm, gx, DECK_Y + 2.6, 12.60, 1.60, 3.6, "S")
    for gz in (-4.4, 1.8, 7.8):
        add_gothic_window(stone, metal, em_warm, 14.40, DECK_Y + 2.8, gz, 1.45, 3.3, "E")
        add_gothic_window(stone, metal, em_warm, -14.40, DECK_Y + 2.8, gz, 1.45, 3.3, "W")

    # Lakeside (+Z) Belvedere Terrace Balustrade overlooking Seokchon Lake
    for bx in (-10.0, -5.0, 0.0, 5.0, 10.0):
        stone.box(bx, DECK_Y, 15.6, 0.58, 1.15, 0.58, WALL_TRIM, 1.03)
    metal.box(0.0, DECK_Y + 0.95, 15.6, 20.6, 0.14, 0.14, IRON_DARK, 0.96)
    for wz in (-8.92, 12.52):
        em_warm.box(0.0, DECK_Y + wall_h - 0.18, wz, 24.0, 0.16, 0.14, DAY_PORTAL, 1.00)


def build_upper_keep_and_spires(stone, roof, metal, em_warm, em_royal):
    y1 = DECK_Y + 7.2
    y2 = y1 + 9.2

    # Mid Castle Palace Keep
    stone.box(0.0, y1, 1.4, 18.4, 9.2, 14.0, WALL_IVORY, 1.02, cap_top=True)
    stone.box(0.0, y2 - 0.30, 1.4, 19.2, 0.42, 14.8, WALL_TRIM, 1.06, cap_top=True)

    # Cruciform Steep Royal-Blue Pitched Hall Roofs & Gables
    roof.pitched_roof(0.0, y2, 1.4, 18.8, 12.8, 5.6, "X", BLUE_DEEP, BLUE_BRIGHT)
    roof.pitched_roof(0.0, y2, 1.4, 11.4, 15.2, 5.4, "Z", BLUE_DEEP, BLUE_ROYAL)
    stone.gable_wall(0.0, y2, -5.65, 11.2, 5.2, "X", -1, WALL_IVORY, 1.04)
    stone.gable_wall(0.0, y2, 8.45, 11.2, 5.2, "X", 1, WALL_IVORY, 1.04)
    stone.gable_wall(9.25, y2, 1.4, 12.6, 5.4, "Z", 1, WALL_IVORY, 1.02)
    stone.gable_wall(-9.25, y2, 1.4, 12.6, 5.4, "Z", -1, WALL_IVORY, 1.00)

    for gx in (-4.4, 0.0, 4.4):
        add_gothic_window(stone, metal, em_warm, gx, y1 + 1.6, -5.60, 1.55, 4.8, "N")
        add_gothic_window(stone, metal, em_warm, gx, y1 + 1.6, 8.40, 1.55, 4.8, "S")
    for gz in (-1.8, 4.6):
        add_gothic_window(stone, metal, em_warm, 9.20, y1 + 1.6, gz, 1.50, 4.6, "E")
        add_gothic_window(stone, metal, em_warm, -9.20, y1 + 1.6, gz, 1.50, 4.6, "W")

    # 1. GRAND CENTRAL FAIRYTALE KEEP TOWER & SOARING MAIN SPIRE (-> 41.8 m!)
    build_turret(
        stone, roof, metal, em_warm, em_royal,
        cx=0.0, cz=0.8, y_base=y2 - 0.5, shaft_h=9.6, r_shaft=3.35,
        spire_h=12.6, segs=10, windows=6, finial_h=1.85, has_dormers=True,
    )
    # 2. SECONDARY TALL EAST-FRONT SPIRE TOWER (-> 35.6 m)
    build_turret(
        stone, roof, metal, em_warm, em_royal,
        cx=7.2, cz=-3.6, y_base=y1, shaft_h=14.4, r_shaft=2.45,
        spire_h=10.6, segs=8, windows=4, finial_h=1.45, has_dormers=False,
    )
    # 3. SECONDARY WEST-REAR KEEP TOWER (-> 32.8 m)
    build_turret(
        stone, roof, metal, em_warm, em_royal,
        cx=-7.6, cz=5.2, y_base=y1, shaft_h=12.4, r_shaft=2.55,
        spire_h=9.8, segs=8, windows=4, finial_h=1.35, has_dormers=False,
    )
    # 4 & 5. TWIN NNW GATEHOUSE ENTRANCE TURRETS (-> 25.8 m)
    for sx in (-5.2, 5.2):
        build_turret(
            stone, roof, metal, em_warm, em_royal,
            cx=sx, cz=-10.2, y_base=DECK_Y, shaft_h=14.8, r_shaft=1.95,
            spire_h=7.8, segs=8, windows=3, finial_h=1.15,
        )
    # 6-9. FOUR OUTER CORNER BASTION TURRETS (-> 23..25 m)
    for cx, cz, sh, r, sph in (
        (-14.6, -8.6, 12.6, 2.25, 8.2),
        (14.6, -8.6, 13.4, 2.25, 8.6),
        (-14.4, 12.2, 13.8, 2.35, 8.8),
        (14.4, 12.2, 12.8, 2.35, 8.4),
    ):
        build_turret(
            stone, roof, metal, em_warm, em_royal,
            cx=cx, cz=cz, y_base=DECK_Y, shaft_h=sh, r_shaft=r,
            spire_h=sph, segs=8, windows=3, finial_h=1.10,
        )
    # 10 & 11. TWO CANTILEVERED FAIRYTALE BARTIZAN TURRETS (-> 27.6 m)
    for cx, cz in ((-9.8, -2.6), (9.6, 6.2)):
        build_turret(
            stone, roof, metal, em_warm, em_royal,
            cx=cx, cz=cz, y_base=y1 + 2.8, shaft_h=7.6, r_shaft=1.60,
            spire_h=6.8, segs=8, windows=3, finial_h=1.00, corbel_only=True,
        )


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    stone    = BucketBuilder("Castle_Stone_Masonry",   roughness=0.80, metallic=0.04)
    roof     = BucketBuilder("Royal_Blue_Spire_Roofs", roughness=0.40, metallic=0.14)
    metal    = BucketBuilder("Gold_Trim_Ironwork",     roughness=0.28, metallic=0.80)
    em_warm  = BucketBuilder("Night_Glow_Warm",        roughness=0.24, metallic=0.06,
                             emissive_rgb=(1.00, 0.78, 0.40), emissive_strength=1.90)
    em_royal = BucketBuilder("Night_Glow_Royal",       roughness=0.22, metallic=0.10,
                             emissive_rgb=(0.36, 0.70, 1.00), emissive_strength=2.05)

    build_foundation_and_ramparts(stone, roof, metal, em_warm)
    build_upper_keep_and_spires(stone, roof, metal, em_warm, em_royal)

    objs = [b.to_object() for b in (stone, roof, metal, em_warm, em_royal)]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[magic-castle] Built {len(objs)} meshes, {total_tris} tris:")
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
    print(f"[magic-castle] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
