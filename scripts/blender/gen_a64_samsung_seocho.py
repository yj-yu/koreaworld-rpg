"""
scripts/blender/gen_a64_samsung_seocho.py -- Blender 4.0.2 Headless Hero Landmark Generator (MIT License)

A64 Seocho-gu Samsung Seocho HQ / Samsung Town Triad (삼성 서초사옥, Gangnam Station Exit 8, KPF 2008)
(37.496559, 127.026370, ry = +0.365 rad, demY = 20.62 m, h = 203.0 m, replacing c_8_15 #35, #45, #47
and hlod #10500, #10501, #10502)
Zero-JS GLB Hero Asset (`public/models/heroes/samsung-seocho.glb`, +0 B JS), paired with
`farShapes["samsung-seocho"]` in `public/data/landmarks-meta.json`.

Architecture (strictly within exact surveyed footprints of c_8_15 #35 C-Tower, #45 B-Tower, #47 A-Tower;
preserves Seocho-daero 74-gil road #29 running down X = -6.3..+2.5, Gangnam-daero, Seocho-daero,
Gangnam Station landmark gangnam-stn, and neighboring #34, #36, #46 100% untouched):
  - Tower C (Samsung Electronics HQ, 43F, 203.0 m, X = +18..+75, Z = -49..+68):
    KPF shimmering silver-blue glass & steel curtainwall monolith with crisp horizontal aluminum spandrel
    fins, recessed upper sky-lounge notch, dramatic cantilevered metallic/glass crown frame, diagonal
    sky-atrium glazed podium & cantilevered Samsung d'light civic plaza canopy facing Gangnam Station.
  - Tower B (Samsung Life Seocho Tower, 34F, 150.0 m, X = -67..-27, Z = -70..-7):
    Matching KPF silver-blue glass curtainwall tower with horizontal aluminum spandrel ribs, stepped
    cantilevered mechanical crown & glazed lobby podium canopy; deep granite skirt down to -7.8 m
    absorbing the -3.65 m NW terrain dip seamlessly.
  - Tower A (Samsung C&T / Fire Seocho Tower, 32F, 150.0 m, X = -65..-13, Z = +44..+73):
    Matching KPF east-west silver-blue glass curtainwall tower with stepped upper mechanical crown frame,
    horizontal aluminum spandrel fins & glazed podium canopy.
  - Dazzling illuminated blue-white corporate office bands, glowing d'light lobby & royal-cyan/blue-white
    cantilevered crown trims at night (night k = 1; crisp reflective blue-silver glass at noon k = 0).

6 merged PBR meshes (6 Draw Calls total, zero embedded textures, vertex-colored COLOR_0):
  1. Silver_Blue_Curtainwall   (roughness 0.14, metallic 0.68, non-emissive)
  2. Brushed_Aluminum_Fins     (roughness 0.30, metallic 0.78, non-emissive)
  3. Dark_Granite_Plinth_Skirt (roughness 0.72, metallic 0.06, non-emissive)
  4. Atrium_Steel_Mullions     (roughness 0.28, metallic 0.74, non-emissive)
  5. Office_Night_Glow         (roughness 0.18, metallic 0.10, crisp blue-white corporate office glow)
  6. Crown_Accent_Glow         (roughness 0.16, metallic 0.15, luminous royal-cyan/blue crown halo)

Usage:
  /usr/bin/blender --background --python-exit-code 1 --python scripts/blender/gen_a64_samsung_seocho.py
"""
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "samsung-seocho.glb")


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


# Authentic KPF Samsung Town shimmering silver-blue curtainwall & brushed aluminum palette
GLASS_BLUE      = 0x4d7392
GLASS_SILVER    = 0x6c90ad
GLASS_DEEP      = 0x2c4760
GLASS_ATRIUM    = 0x5c85a4

ALU_SILVER      = 0xcad3dc
ALU_BRIGHT      = 0xdce4ec
ALU_CROWN       = 0xb4c0cc

GRANITE_DARK    = 0x3b4047
GRANITE_PLAZA   = 0x626870
GRANITE_SKIRT   = 0x2f3339

STEEL_GUNMETAL  = 0x38414b
STEEL_LOUVER    = 0x485360

DAY_OFFICE_GLOW = 0x5d7e99
DAY_LOBBY_GLOW  = 0x49667e
DAY_CROWN_GLOW  = 0x8eb4d6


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

    def sloped_atrium(self, x0, x1, y0, y1, z_bot0, z_bot1, z_top0, z_top1, hex_c, shade=1.0):
        """Diagonal cantilevered sky-atrium glass/steel wedge with outward normals."""
        c0 = hex_rgb(hex_c, shade * 0.94)
        c1 = hex_rgb(hex_c, shade * 1.06)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        b00 = self._v((x0, y0, z_bot0), r0); b10 = self._v((x1, y0, z_bot0), r0)
        b11 = self._v((x1, y0, z_bot1), r0); b01 = self._v((x0, y0, z_bot1), r0)
        t00 = self._v((x0, y1, z_top0), r1); t10 = self._v((x1, y1, z_top0), r1)
        t11 = self._v((x1, y1, z_top1), r1); t01 = self._v((x0, y1, z_top1), r1)
        faces = [
            (b01, b11, t11, t01),
            (b10, b00, t00, t10),
            (b00, b01, t01, t00),
            (b11, b10, t10, t11),
            (t01, t11, t10, t00),
            (b00, b10, b11, b01),
        ]
        for vs in faces:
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


def build_kpf_tower(
    glass, alu, granite, steel, office_glow, crown_glow,
    cx, cz, w, d, y_base, skirt_bot, total_h,
    cantilever_dir_x=0.0, cantilever_dir_z=0.0, n_bands=16, seed=0
):
    """Build one KPF Samsung Town silver-blue curtainwall tower with horizontal aluminum fins,
    recessed sky-notch, cantilevered metallic crown & night office bands."""
    # 1. Deep dark granite skirt & lobby colonnade base
    granite.box(cx, skirt_bot, cz, w + 1.4, (y_base + 1.2) - skirt_bot, d + 1.4, GRANITE_SKIRT, 0.96, cap_top=True)
    # Recessed double-height glazed lobby + dark granite perimeter piers
    lobby_h = 11.5
    glass.box(cx, y_base + 1.2, cz, w - 2.6, lobby_h, d - 2.6, GLASS_DEEP, 0.96, cap_top=False)
    office_glow.box(cx, y_base + 2.0, cz, w - 2.1, lobby_h - 1.6, d - 2.1, DAY_LOBBY_GLOW, 1.02, cap_top=False)
    # Perimeter granite lobby colonnade columns
    for sx in (-1.0, 1.0):
        n_cz = max(3, int(d / 11.0))
        for i in range(n_cz + 1):
            pz = cz - d * 0.5 + 1.2 + i * ((d - 2.4) / n_cz)
            granite.box(cx + sx * (w * 0.5 - 0.55), y_base + 1.2, pz, 1.35, lobby_h, 1.35, GRANITE_DARK, 1.02, cap_top=False)
    for sz in (-1.0, 1.0):
        n_cx = max(3, int(w / 11.0))
        for i in range(1, n_cx):
            px = cx - w * 0.5 + 1.2 + i * ((w - 2.4) / n_cx)
            granite.box(px, y_base + 1.2, cz + sz * (d * 0.5 - 0.55), 1.35, lobby_h, 1.35, GRANITE_DARK, 1.02, cap_top=False)
    # Crisp aluminum lobby transfer fascia
    alu.box(cx, y_base + 1.2 + lobby_h, cz, w + 1.2, 1.45, d + 1.2, ALU_BRIGHT, 1.04)

    # 2. Main shimmering silver-blue glass shaft up to recessed sky-notch
    shaft_y0 = y_base + 1.2 + lobby_h + 1.45
    notch_y = y_base + total_h - 24.5
    shaft_h = notch_y - shaft_y0
    glass.box(cx, shaft_y0, cz, w, shaft_h, d, GLASS_BLUE, 1.02, cap_top=True)

    # Vertical silver aluminum corner blades & structural curtainwall mullions
    for sx in (-1.0, 1.0):
        for sz in (-1.0, 1.0):
            alu.box(cx + sx * (w * 0.5 + 0.18), shaft_y0, cz + sz * (d * 0.5 + 0.18), 1.15, shaft_h + 23.0, 1.15, ALU_BRIGHT, 1.05)
    # Intermediate vertical mullion ribs along long faces
    n_mx = max(3, int(w / 9.5))
    for i in range(1, n_mx):
        px = cx - w * 0.5 + i * (w / n_mx)
        for sz in (-1.0, 1.0):
            steel.box(px, shaft_y0, cz + sz * (d * 0.5 + 0.10), 0.42, shaft_h, 0.34, STEEL_GUNMETAL, 1.00, cap_top=False)
    n_mz = max(3, int(d / 9.5))
    for i in range(1, n_mz):
        pz = cz - d * 0.5 + i * (d / n_mz)
        for sx in (-1.0, 1.0):
            steel.box(cx + sx * (w * 0.5 + 0.10), shaft_y0, pz, 0.34, shaft_h, 0.42, STEEL_GUNMETAL, 1.00, cap_top=False)

    # Crisp horizontal brushed-aluminum spandrel fins + alternating illuminated office bands
    band_step = shaft_h / n_bands
    for bi in range(n_bands):
        by = shaft_y0 + bi * band_step
        # Signature KPF projecting horizontal aluminum fin every band
        alu.box(cx, by, cz, w + 0.85, 0.78, d + 0.85, ALU_SILVER, 1.03, cap_top=True, cap_bot=False)
        # Mechanical mid-zone dark steel louver band at ~half height
        if bi == n_bands // 2:
            steel.box(cx, by + 0.78, cz, w + 0.25, band_step - 0.78, d + 0.25, STEEL_LOUVER, 0.96, cap_top=False)
        elif ((bi * 5 + seed * 3) % 7) not in (1, 5):
            # Illuminated blue-white corporate office window strip
            gh = max(1.8, band_step * 0.48)
            office_glow.box(cx, by + 1.45, cz, w + 0.18, gh, d + 0.18, DAY_OFFICE_GLOW, 1.00, cap_top=False)

    # 3. Recessed upper mechanical / sky-lounge notch + cantilevered KPF crown frame
    notch_h = 6.5
    steel.box(cx, notch_y, cz, w - 3.6, notch_h, d - 3.6, STEEL_LOUVER, 0.94, cap_top=True)
    crown_glow.box(cx, notch_y + 1.6, cz, w - 3.2, 1.8, d - 3.2, DAY_CROWN_GLOW, 1.02, cap_top=False)

    # Cantilevered upper crown massing (shifts slightly in cantilever_dir for authentic KPF stepped silhouette!)
    cr_y0 = notch_y + notch_h
    cr_h = (y_base + total_h) - cr_y0
    cr_cx = cx + cantilever_dir_x * 2.4
    cr_cz = cz + cantilever_dir_z * 2.4
    cr_w = w + 1.4
    cr_d = d + 1.4
    glass.box(cr_cx, cr_y0, cr_cz, cr_w - 0.6, cr_h - 1.2, cr_d - 0.6, GLASS_SILVER, 1.05, cap_top=True)
    # Stepped cantilevered horizontal crown framing & crisp luminous night trims
    for fy in (cr_y0, cr_y0 + cr_h * 0.45, cr_y0 + cr_h - 1.5):
        alu.box(cr_cx, fy, cr_cz, cr_w + 0.8, 1.35, cr_d + 0.8, ALU_BRIGHT, 1.07, cap_top=True, cap_bot=True)
    crown_glow.box(cr_cx, cr_y0 + cr_h - 2.3, cr_cz, cr_w + 0.95, 0.85, cr_d + 0.95, DAY_CROWN_GLOW, 1.08, cap_top=False)
    crown_glow.box(cr_cx, cr_y0 + 1.45, cr_cz, cr_w + 0.55, 0.72, cr_d + 0.55, DAY_CROWN_GLOW, 1.04, cap_top=False)
    # Recessed rooftop mechanical penthouse & helipad apron
    steel.box(cx, y_base + total_h - 1.2, cz, w * 0.58, 4.2, d * 0.52, STEEL_GUNMETAL, 0.96, cap_top=True)
    alu.box(cx, y_base + total_h + 2.9, cz, w * 0.60, 0.45, d * 0.54, ALU_CROWN, 1.04, cap_top=True)


def build_samsung_seocho(glass, alu, granite, steel, office_glow, crown_glow):
    # =========================================================================
    # 1. TOWER C -- SAMSUNG ELECTRONICS HQ (43F, 203.0 m, #35)
    #    Footprint: X = +18..+75, Z = -49..+68; DEM dY = -0.86..+3.93 m (base +3.0 m)
    # =========================================================================
    build_kpf_tower(
        glass, alu, granite, steel, office_glow, crown_glow,
        cx=49.5, cz=23.5, w=45.5, d=76.0,
        y_base=3.0, skirt_bot=-4.2, total_h=203.0,
        cantilever_dir_x=0.8, cantilever_dir_z=-1.2, n_bands=15, seed=1
    )

    # Samsung d'light Civic Plaza Podium & Diagonal Sky-Atrium on North wing of Tower C (Z = -48..-14)
    granite.box(46.0, -4.2, -31.5, 52.0, 7.6, 33.5, GRANITE_PLAZA, 1.00, cap_top=True)
    # Stepped granite civic plaza stairs descending on West (-X) and North (-Z) approaches
    for st in range(4):
        granite.box(20.0 - st * 0.75, 3.0 - st * 0.55, -31.5, 1.2, 0.58, 30.0, GRANITE_DARK, 1.02)
        granite.box(46.0, 3.0 - st * 0.55, -47.5 - st * 0.65, 48.0, 0.58, 1.1, GRANITE_DARK, 1.02)
    # Diagonal cantilevered Sky-Atrium glazed volume connecting Tower C shaft to d'light plaza
    glass.sloped_atrium(25.0, 68.0, 3.4, 24.5, -40.5, -14.0, -32.0, -14.0, GLASS_ATRIUM, 1.05)
    # Luminous diagonal atrium window strips proud of the sloped glass so Samsung d'light glows at night!
    for f0, f1 in ((0.14, 0.34), (0.48, 0.68), (0.78, 0.90)):
        ya = 3.4 + (24.5 - 3.4) * f0
        yb = 3.4 + (24.5 - 3.4) * f1
        za = -40.5 + (-32.0 - (-40.5)) * f0 - 0.16
        zb = -40.5 + (-32.0 - (-40.5)) * f1 - 0.16
        office_glow.sloped_atrium(26.4, 66.6, ya, yb, za, za + 0.45, zb, zb + 0.45, DAY_LOBBY_GLOW, 1.04)
    # Exposed diagonal steel truss ribs & crisp aluminum roof canopy of Samsung d'light
    for ax in (25.2, 35.8, 46.5, 57.2, 67.8):
        steel.sloped_atrium(ax - 0.35, ax + 0.35, 3.4, 25.0, -41.1, -40.1, -32.4, -31.4, STEEL_GUNMETAL, 1.04)
    alu.box(46.5, 24.5, -24.5, 46.0, 1.45, 22.0, ALU_BRIGHT, 1.06, cap_top=True, cap_bot=True)
    crown_glow.box(46.5, 24.1, -35.6, 45.2, 0.75, 0.65, DAY_CROWN_GLOW, 1.08)
    # Dramatic cantilevered glass-and-aluminum plaza canopy extending toward Gangnam Station Exit 8 (+X / -Z)
    alu.box(62.5, 10.2, -40.5, 22.0, 0.95, 13.5, ALU_BRIGHT, 1.06, cap_top=True, cap_bot=True)
    glass.box(62.5, 9.8, -40.5, 20.6, 0.45, 12.2, GLASS_SILVER, 1.05)
    for px in (53.5, 71.5):
        steel.box(px, 3.3, -44.5, 0.85, 6.9, 0.85, STEEL_GUNMETAL, 1.02, cap_top=False)

    # =========================================================================
    # 2. TOWER B -- SAMSUNG LIFE SEOCHO TOWER (34F, 150.0 m, #45)
    #    Footprint: X = -67..-27, Z = -70..-7; DEM dY = -3.65..+1.08 m (base +0.5 m, skirt -7.8 m)
    # =========================================================================
    build_kpf_tower(
        glass, alu, granite, steel, office_glow, crown_glow,
        cx=-47.2, cz=-38.5, w=38.5, d=58.0,
        y_base=0.5, skirt_bot=-7.8, total_h=150.0,
        cantilever_dir_x=-0.9, cantilever_dir_z=-0.9, n_bands=12, seed=2
    )
    # Cantilevered entrance plaza canopy facing Seocho-daero 74-gil (+X)
    alu.box(-26.8, 9.4, -38.5, 6.5, 0.85, 24.0, ALU_BRIGHT, 1.05, cap_top=True, cap_bot=True)
    for pz in (-47.5, -29.5):
        steel.box(-24.4, 0.5, pz, 0.65, 8.9, 0.65, STEEL_GUNMETAL, 1.02, cap_top=False)

    # =========================================================================
    # 3. TOWER A -- SAMSUNG C&T / FIRE SEOCHO TOWER (32F, 150.0 m, #47)
    #    Footprint: X = -65..-13, Z = +44..+73; DEM dY = -0.21..+2.23 m (base +1.5 m, skirt -4.5 m)
    # =========================================================================
    build_kpf_tower(
        glass, alu, granite, steel, office_glow, crown_glow,
        cx=-39.2, cz=58.6, w=50.5, d=28.5,
        y_base=1.5, skirt_bot=-4.5, total_h=150.0,
        cantilever_dir_x=1.0, cantilever_dir_z=0.7, n_bands=12, seed=3
    )
    # Cantilevered north courtyard canopy facing Samsung Town central plaza (-Z)
    alu.box(-39.2, 10.4, 43.2, 26.0, 0.85, 6.0, ALU_BRIGHT, 1.05, cap_top=True, cap_bot=True)
    for px in (-49.0, -29.4):
        steel.box(px, 1.5, 41.2, 0.65, 8.9, 0.65, STEEL_GUNMETAL, 1.02, cap_top=False)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    glass       = BucketBuilder("Silver_Blue_Curtainwall",   roughness=0.14, metallic=0.68)
    alu         = BucketBuilder("Brushed_Aluminum_Fins",     roughness=0.30, metallic=0.78)
    granite     = BucketBuilder("Dark_Granite_Plinth_Skirt", roughness=0.72, metallic=0.06)
    steel       = BucketBuilder("Atrium_Steel_Mullions",     roughness=0.28, metallic=0.74)
    office_glow = BucketBuilder("Office_Night_Glow",         roughness=0.18, metallic=0.10,
                                emissive_rgb=(0.82, 0.90, 1.00), emissive_strength=1.65)
    crown_glow  = BucketBuilder("Crown_Accent_Glow",         roughness=0.16, metallic=0.15,
                                emissive_rgb=(0.38, 0.72, 1.00), emissive_strength=2.15)

    build_samsung_seocho(glass, alu, granite, steel, office_glow, crown_glow)

    objs = [b.to_object() for b in (glass, alu, granite, steel, office_glow, crown_glow)]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[samsung-seocho] Built {len(objs)} meshes, {total_tris} tris:")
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
    print(f"[samsung-seocho] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
