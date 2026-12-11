"""
scripts/blender/gen_a75_national_theater_korea.py -- Blender 4.0.2 Headless Hero Landmark Generator (MIT License)

A75 Jung-gu National Theater of Korea - Haeoreum Grand Theater (국립극장 해오름극장, Lee Hee-tae 1973 / 2021)
(37.552788, 126.999747, ry = +0.7854 rad, demY = 106.24 m, h = 36.0 m,
 replacing c_3_3 #24 on the Namsan foothills; strictly preserves neighbor Daloreum/Haneul #21
 at lx=[21.7..58.9], lz=[17.2..55.0], south annex #22, and access road r#46 100%)
Zero-JS GLB Hero Asset (`public/models/heroes/national-theater-korea.glb`, +0 B JS), paired with
`farShapes["national-theater-korea"]` in `public/data/landmarks-meta.json`.

Architecture (Lee Hee-tae's Korean modern-classical grand theater beneath Namsan):
  - Deep Namsan hillside retaining podium & cascading Cultural Plaza (y = -11.5..+2.8 m):
    * Upper theater deck at y = +2.8 m (cleanly clearing the +2.1 m Namsan hillside ridge on SW)
      with deep dark-granite retaining skirt plunging to -11.5 m on the steep NE/SE drops.
    * Grand sweeping ceremonial entry staircases (lx = +6..+24, lz = -26..+10) stepping gracefully
      down from the colonnade portico (+2.8 m) through an intermediate civic landing (-1.6 m)
      to the lower National Theater Cultural Plaza (lx = +24..+44, lz = -40..+11, y = -5.8 m,
      strictly clearing neighbor #21 at lz >= +17.2), accented by a bronze cultural plaza sculpture
      and warm plaza bollard uplighting.
  - Monumental Fluted Pale-Granite Colonnade & Warm Glazed Lobby Foyer (lx = -52..+8, lz = -34..+18):
    * 10 towering tapered fluted pale-granite vertical columns along the grand NE front elevation
      plus flanking NW/SE colonnade returns rising 18.2 m from the upper terrace to the roof soffit.
    * Deeply recessed double-height bronze-mullioned curtain-wall lobby behind the colonnade
      with grand bronze entry portals and warm amber-gold theater foyer illumination at night.
  - Iconic Outward-Flaring Trapezoidal Curved Grand Roof Cornice (y = 20.6..26.8 m):
    * Monumental Korean modernist reinterpretation of traditional upturned cheoma eaves:
      multi-tiered outward-flaring trapezoidal roof slabs curving gracefully upward toward the
      corners, articulated with rhythmic recessed coffered soffit beams and dignified evening uplighting.
  - Sculpted Rear Stage Flytower (lx = -51..-24, lz = -24..+8, y = 26.8..36.0 m):
    * Clad in fluted pale Korean granite ribs with bronze louver crown and soft uplight band.

6 merged PBR meshes (6 Draw Calls total, zero embedded textures, vertex-colored COLOR_0):
  1. NTK_Pale_Granite      (roughness 0.56, metallic 0.06, non-emissive)
  2. NTK_Flared_Roof_Stone (roughness 0.50, metallic 0.10, non-emissive)
  3. NTK_Dark_Skirt_Plaza  (roughness 0.72, metallic 0.06, non-emissive)
  4. NTK_Lobby_Glass       (roughness 0.12, metallic 0.70, non-emissive)
  5. NTK_Bronze_Trim       (roughness 0.34, metallic 0.64, non-emissive)
  6. NTK_Theater_Warm_Glow (roughness 0.20, metallic 0.08, warm foyer, colonnade & eave uplighting)

Usage:
  /usr/bin/blender --background --python-exit-code 1 --python scripts/blender/gen_a75_national_theater_korea.py
"""
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "national-theater-korea.glb")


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


# Authentic National Theater of Korea Haeoreum palette
GRANITE_PALE   = 0xe5dfd3
GRANITE_FLUTE  = 0xd7cfc0
GRANITE_STEP   = 0xddd6c9
GRANITE_PLAZA  = 0xc9c1b2

ROOF_IVORY     = 0xede7db
ROOF_FASCIA    = 0xd4cbb9
ROOF_SLAB_DARK = 0x565a60

SKIRT_DARK     = 0x52514e
SKIRT_MID      = 0x696763

GLASS_FOYER    = 0x2a3f54
GLASS_UPPER    = 0x223446

BRONZE_DARK    = 0x4b3f33
BRONZE_GOLD    = 0x8b6f47

DAY_FOYER_GLOW = 0x384d60
DAY_EAVE_GLOW  = 0x9c8664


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

    def tapered_box(self, cx, cz, y0, y1, w0, d0, w1, d1, hex_c, shade=1.0, cap_top=True, cap_bot=True):
        """Outward-flaring trapezoidal prism (ideal for Haeoreum curved upturned cornice)."""
        c0 = hex_rgb(hex_c, shade * 0.92)
        c1 = hex_rgb(hex_c, shade * 1.06)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        hx0, hz0 = w0 * 0.5, d0 * 0.5
        hx1, hz1 = w1 * 0.5, d1 * 0.5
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
        if cap_bot:
            faces.append((b00, b10, b11, b01))
        for vs in faces:
            try:
                self.bm.faces.new(vs).smooth = False
            except ValueError:
                pass

    def frustum(self, cx, cz, r_bot, r_top, y0, y1, segs, hex_c, shade=1.0, cap_top=True, smooth=True):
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


def build_national_theater(granite, roof, skirt, glass, bronze, glow):
    # Main Haeoreum Grand Theater center in local coords (ry = +0.7854 -> +X faces NE plaza!)
    # Strictly clears neighbor #21 (lx=[21.7..58.9], lz=[17.2..55.0]) and road r#46!
    hc_x, hc_z = -22.5, -8.0
    h_w, h_d = 56.0, 52.0  # lx = -50.5..+5.5, lz = -34.0..+18.0
    y_deck = 2.8           # Cleanly above the +2.1 m Namsan hillside ridge on SW!

    # =========================================================================
    # 1. DEEP NAMSAN RETAINING PODIUM, SIDE TERRACES & CULTURAL PLAZA
    # =========================================================================
    # Main theater granite podium & deep -11.5 m retaining skirt absorbing the steep Namsan slope
    skirt.box(hc_x + 2.0, -11.5, hc_z, h_w + 10.0, y_deck + 11.5, h_d + 8.0, SKIRT_DARK, 0.96, cap_top=True)
    granite.box(hc_x + 2.2, y_deck - 0.55, hc_z, h_w + 10.4, 0.60, h_d + 8.4, GRANITE_STEP, 1.04, cap_top=True)

    # South-west garden terrace wing (lx = -46..-4, lz = +18..+42, staying well west of #21 at lx >= 21.7!)
    skirt.box(-25.0, -11.5, 30.0, 42.0, 9.8, 24.0, SKIRT_MID, 0.95, cap_top=True)
    granite.box(-25.0, -1.7, 30.0, 42.6, 0.55, 24.6, GRANITE_PLAZA, 1.00, cap_top=True)

    # Grand Sweeping Ceremonial Entry Staircase descending from upper portico (lx=+8.5, y=+2.8)
    # to the lower Cultural Plaza (lx=+26, y=-5.8), staying strictly at lz = -28..+10!
    n_steps = 12
    st_x0, st_x1 = 8.5, 25.3
    st_y0, st_y1 = y_deck, -5.6
    step_dx = (st_x1 - st_x0) / n_steps
    step_dy = (st_y0 - st_y1) / n_steps
    for si in range(n_steps):
        sx = st_x0 + (si + 0.5) * step_dx
        sy_top = st_y0 - (si + 1) * step_dy
        is_landing = (si == 5)
        w_span = 36.0 + si * 0.45
        granite.box(sx, -11.5, -8.0, step_dx + 0.16, sy_top + 11.5, w_span,
                    GRANITE_STEP if not is_landing else GRANITE_PALE, 1.03 - si * 0.012, cap_top=True)
        # Warm architectural stair-riser glow strip on every 3rd step
        if si in (2, 5, 8, 11):
            glow.box(sx + step_dx * 0.52, sy_top - 0.22, -8.0, 0.16, 0.18, w_span - 3.6, DAY_EAVE_GLOW, 1.06)

    # Flanking monumental granite staircase cheek walls & architectural lamp pedestals
    for side in (-1.0, 1.0):
        cz_wall = -8.0 + side * 20.5
        granite.box(16.8, -11.5, cz_wall, 17.8, 15.2, 2.6, GRANITE_FLUTE, 1.00, cap_top=True)
        granite.box(16.8, 3.7, cz_wall, 18.2, 0.45, 3.0, GRANITE_PALE, 1.05, cap_top=True)
        for lx_lamp in (10.5, 17.0, 23.5):
            bronze.box(lx_lamp, 4.15, cz_wall, 0.55, 1.25, 0.55, BRONZE_DARK, 1.04, cap_top=True)
            glow.box(lx_lamp, 5.40, cz_wall, 0.46, 0.75, 0.46, DAY_EAVE_GLOW, 1.10, cap_top=True)

    # Lower National Theater Cultural Plaza (lx = +25..+45, lz = -40..+12, strictly clearing #21 at lz>=+17.2!)
    y_plaza = -5.8
    skirt.box(34.5, -11.8, -14.0, 21.0, y_plaza + 11.8, 52.0, SKIRT_DARK, 0.96, cap_top=True)
    granite.box(34.5, y_plaza - 0.35, -14.0, 21.4, 0.42, 52.4, GRANITE_PLAZA, 1.02, cap_top=True)
    # Ornamental dark-granite paving inlay band leading visitors up to Haeoreum Grand Theater
    skirt.box(34.5, y_plaza + 0.05, -8.0, 18.5, 0.08, 14.0, SKIRT_MID, 1.04, cap_top=True)

    # Sculptural Bronze Cultural Plaza Monument & Warm Uplight Pedestal (lx = +35.5, lz = -8.0)
    granite.frustum(35.5, -8.0, 4.4, 3.8, y_plaza, y_plaza + 0.95, 12, GRANITE_PALE, 1.04)
    bronze.frustum(35.5, -8.0, 1.5, 0.55, y_plaza + 0.95, y_plaza + 5.8, 10, BRONZE_GOLD, 1.06)
    bronze.frustum(35.5, -8.0, 2.3, 1.8, y_plaza + 3.2, y_plaza + 4.1, 10, BRONZE_DARK, 1.04)
    glow.frustum(35.5, -8.0, 3.88, 3.88, y_plaza + 0.65, y_plaza + 0.92, 12, DAY_EAVE_GLOW, 1.08, cap_top=False)

    # Plaza perimeter light bollards along NE cultural forecourt edge
    for bz in (-34.0, -24.0, -14.0, -2.0, 8.0):
        granite.box(43.6, y_plaza, bz, 0.85, 0.90, 0.85, GRANITE_FLUTE, 1.00, cap_top=True)
        glow.box(43.6, y_plaza + 0.90, bz, 0.48, 0.85, 0.48, DAY_EAVE_GLOW, 1.08, cap_top=True)

    # =========================================================================
    # 2. MAIN HAEOREUM AUDITORIUM VOLUME, RECESSED GLAZED LOBBY & FLUTED COLONNADE
    # =========================================================================
    y_col_top = 20.6
    col_h = y_col_top - y_deck

    # Main solid granite auditorium core (lx = -50.0..+0.5, lz = -30.5..+14.5)
    granite.box(-24.75, y_deck, hc_z, 50.5, col_h, 45.0, GRANITE_PALE, 1.00, cap_top=True)

    # Deeply recessed double-height lobby curtain-wall glazing behind the NE colonnade (lx = +0.5..+2.8)
    glass.box(1.6, y_deck + 0.2, hc_z, 2.2, col_h - 0.6, 42.0, GLASS_FOYER, 1.02, cap_top=True)
    # Warm glowing double-height lobby foyer glazing bays + grand bronze entrance portals
    glow.box(2.74, y_deck + 0.8, hc_z, 0.24, 6.4, 38.0, DAY_FOYER_GLOW, 1.08)
    glow.box(2.74, y_deck + 9.2, hc_z, 0.24, 7.6, 38.0, DAY_FOYER_GLOW, 1.06)
    # Horizontal bronze mezzanine floor spandrel beam & vertical glass mullions
    bronze.box(2.85, y_deck + 7.4, hc_z, 0.55, 1.35, 42.4, BRONZE_DARK, 1.04, cap_top=True)
    bronze.box(2.85, y_deck + 16.9, hc_z, 0.55, 0.90, 42.4, BRONZE_DARK, 1.04, cap_top=True)
    for mi in range(11):
        mz = -27.5 + mi * 3.9
        bronze.box(2.86, y_deck + 0.2, mz, 0.26, col_h - 0.5, 0.24, BRONZE_DARK, 1.03, cap_top=False)
    # Grand projecting bronze entrance vestibule canopies at the center lobby doors
    bronze.box(4.2, y_deck + 4.4, hc_z, 3.2, 0.55, 16.5, BRONZE_DARK, 1.05, cap_top=True, cap_bot=True)
    glow.box(4.2, y_deck + 4.22, hc_z, 2.6, 0.20, 15.2, DAY_EAVE_GLOW, 1.10, cap_top=False, cap_bot=True)

    # Recessed NW & SE flanking auditorium glass gallery bays behind side colonnades
    for side in (-1.0, 1.0):
        sz_wall = hc_z + side * 22.65
        glass.box(-14.0, y_deck + 1.0, sz_wall, 32.0, col_h - 2.0, 0.35, GLASS_UPPER, 1.00)
        glow.box(-14.0, y_deck + 2.0, sz_wall + side * 0.20, 28.0, 5.4, 0.20, DAY_FOYER_GLOW, 1.03)
        glow.box(-14.0, y_deck + 10.2, sz_wall + side * 0.20, 28.0, 5.8, 0.20, DAY_FOYER_GLOW, 1.02)

    # ICONIC LEE HEE-TAE MONUMENTAL DEEPLY FLUTED VERTICAL PALE-GRANITE COLUMNS
    # 10 towering colonnade piers across the NE front portico (lx = +6.4), tapered & fluted!
    def add_fluted_column(cx, cz, is_front=True):
        # Plinth base + tapered fluted shaft + flared capital bracket
        granite.box(cx, y_deck, cz, 2.35, 1.35, 2.35, GRANITE_STEP, 1.02, cap_top=True)
        granite.tapered_box(cx, cz, y_deck + 1.35, y_col_top - 1.4, 1.90, 2.00, 1.48, 1.58,
                            GRANITE_PALE, 1.04, cap_top=False, cap_bot=False)
        # Signature central vertical sculptural flute rib creating crisp classical shadow lines
        if is_front:
            granite.box(cx + 0.88, y_deck + 1.35, cz, 0.44, col_h - 2.75, 0.56, GRANITE_FLUTE, 0.96, cap_top=False)
            glow.box(cx - 0.84, y_deck + 1.5, cz, 0.18, 2.8, 0.55, DAY_EAVE_GLOW, 1.06)
        else:
            granite.box(cx, y_deck + 1.35, cz, 0.56, col_h - 2.75, 2.08, GRANITE_FLUTE, 0.96, cap_top=False)
        # Flared modernist capital meeting the grand roof cornice
        granite.tapered_box(cx, cz, y_col_top - 1.4, y_col_top + 0.1, 1.52, 1.62, 2.48, 2.58,
                            GRANITE_PALE, 1.06, cap_top=True, cap_bot=False)

    # 10 monumental front columns spanning lz = -31.8..+15.8 (47.6 m grand portico!)
    for i in range(10):
        cz = -31.8 + i * (47.6 / 9.0)
        add_fluted_column(6.4, cz, is_front=True)

    # 5 monumental fluted columns along NW (lz = -32.2) & SE (lz = +16.2) flanking colonnades
    for i in range(5):
        cx = -46.0 + i * 11.2
        add_fluted_column(cx, -32.2, is_front=False)
        add_fluted_column(cx, 16.2, is_front=False)

    # Rhythmic rear fluted stone pilasters along the Namsan-facing SW auditorium facade (lx = -50.2)
    for i in range(6):
        cz = -27.5 + i * 7.8
        granite.box(-50.4, y_deck, cz, 1.35, col_h, 1.95, GRANITE_FLUTE, 0.97, cap_top=False)

    # =========================================================================
    # 3. ICONIC OUTWARD-FLARING TRAPEZOIDAL CURVED GRAND ROOF CORNICE (y = 20.6..26.8 m)
    #    Signature Korean modern-classical silhouette of Lee Hee-tae's Haeoreum Theater!
    # =========================================================================
    rc_x, rc_z = -21.2, -8.0

    # Deep recessed coffered architrave entablature & warm soffit uplight cove
    roof.box(rc_x, y_col_top, rc_z, 59.5, 1.15, 51.5, ROOF_FASCIA, 0.98, cap_top=True, cap_bot=True)
    # Warm evening architectural cornice uplight washing the grand overhanging eaves!
    glow.box(8.35, y_col_top + 0.15, rc_z, 0.34, 0.42, 49.5, DAY_EAVE_GLOW, 1.10)
    glow.box(10.8, 21.70, rc_z, 1.6, 0.24, 52.0, DAY_EAVE_GLOW, 1.08, cap_top=False, cap_bot=True)
    glow.box(rc_x + 2.0, y_col_top + 0.15, -33.65, 55.0, 0.42, 0.34, DAY_EAVE_GLOW, 1.07)
    glow.box(rc_x + 2.0, y_col_top + 0.15, 17.65, 55.0, 0.42, 0.34, DAY_EAVE_GLOW, 1.07)

    # 3-step smoothly curved outward-flaring trapezoidal roof cornice (cheoma curvature!)
    # Tier 1: gentle lower flare (y = 21.75..23.55 m)
    roof.tapered_box(rc_x, rc_z, 21.75, 23.55, 60.4, 52.4, 63.8, 55.4, ROOF_FASCIA, 1.01, cap_top=True, cap_bot=True)
    # Tier 2: dramatic sweeping middle flare (y = 23.55..25.35 m)
    roof.tapered_box(rc_x, rc_z, 23.55, 25.35, 63.8, 55.4, 68.0, 59.4, ROOF_IVORY, 1.04, cap_top=True, cap_bot=False)
    # Tier 3: crisp upturned upper crown lip & recessed dark-slate roof terrace (y = 25.35..26.65 m)
    roof.tapered_box(rc_x, rc_z, 25.35, 26.65, 68.0, 59.4, 70.4, 61.8, ROOF_IVORY, 1.07, cap_top=True, cap_bot=False)
    # Subtle dark bronze shadow-line fascia band accentuating the dramatic flared curve
    bronze.tapered_box(rc_x, rc_z, 23.38, 23.72, 63.65, 55.25, 64.35, 55.95, BRONZE_DARK, 1.04, cap_top=False, cap_bot=False)
    # Recessed dark auditorium rooftop deck inside the parapet
    roof.box(rc_x, 26.55, rc_z, 62.0, 0.35, 53.0, ROOF_SLAB_DARK, 0.96, cap_top=True)

    # Rhythmic sculpted cornice fin ribs under the deep overhanging NE front eave
    for i in range(13):
        rz = -31.5 + i * (47.0 / 12.0)
        roof.box(9.8, 21.65, rz, 4.2, 0.52, 0.45, ROOF_IVORY, 1.03, cap_top=True, cap_bot=True)

    # =========================================================================
    # 4. REAR STAGE FLYTOWER & ACOUSTIC CROWN (lx = -50..-24, lz = -24..+8, y = 26.6..36.0 m)
    # =========================================================================
    ft_x, ft_z = -37.2, -8.0
    granite.box(ft_x, 26.6, ft_z, 24.5, 8.2, 31.0, GRANITE_PALE, 1.02, cap_top=True)
    # Fluted vertical stone ribs wrapping the stage flytower
    for i in range(6):
        fz = -21.5 + i * 5.4
        granite.box(ft_x + 12.4, 26.6, fz, 0.65, 8.2, 1.25, GRANITE_FLUTE, 1.03, cap_top=False)
        granite.box(ft_x - 12.4, 26.6, fz, 0.65, 8.2, 1.25, GRANITE_FLUTE, 0.98, cap_top=False)
    # Flared cornice cap & subtle warm evening stage-tower crown uplight
    bronze.box(ft_x, 34.4, ft_z, 25.0, 0.65, 31.5, BRONZE_DARK, 1.04, cap_top=True)
    glow.box(ft_x, 34.05, ft_z, 24.9, 0.32, 31.4, DAY_EAVE_GLOW, 1.06, cap_top=False)
    roof.tapered_box(ft_x, ft_z, 35.0, 36.1, 25.2, 31.8, 26.8, 33.4, ROOF_IVORY, 1.06, cap_top=True, cap_bot=True)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    granite = BucketBuilder("NTK_Pale_Granite",      roughness=0.56, metallic=0.06)
    roof    = BucketBuilder("NTK_Flared_Roof_Stone", roughness=0.50, metallic=0.10)
    skirt   = BucketBuilder("NTK_Dark_Skirt_Plaza",  roughness=0.72, metallic=0.06)
    glass   = BucketBuilder("NTK_Lobby_Glass",       roughness=0.12, metallic=0.70)
    bronze  = BucketBuilder("NTK_Bronze_Trim",       roughness=0.34, metallic=0.64)
    glow    = BucketBuilder("NTK_Theater_Warm_Glow", roughness=0.20, metallic=0.08,
                            emissive_rgb=(1.00, 0.82, 0.48), emissive_strength=1.88)

    build_national_theater(granite, roof, skirt, glass, bronze, glow)

    objs = [b.to_object() for b in (granite, roof, skirt, glass, bronze, glow)]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[national-theater-korea] Built {len(objs)} meshes, {total_tris} tris:")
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
    print(f"[national-theater-korea] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
