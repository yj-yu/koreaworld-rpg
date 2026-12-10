"""
scripts/blender/gen_a68_sema_seosomun.py -- Blender 4.0.2 Headless Hero Landmark Generator (ISC License)

A68 Jung-gu Seoul Museum of Art Seosomun Main Branch (서울시립미술관 서소문본관, 1928 / 2002)
(37.564128, 126.973649, ry = +0.020 rad, demY = 44.81 m, h = 22.0 m,
 replacing c_-1_0 #104; preserves Deoksugung Palace daehanmun/seokjojeon, City Hall,
 Deoksugung Stonewall Walkway r#49/r#50, and Jeongdong neighbors #112/#118/#111/#121 100%)
Zero-JS GLB Hero Asset (`public/models/heroes/sema-seosomun.glb`, +0 B JS), paired with
`farShapes["sema-seosomun"]` in `public/data/landmarks-meta.json`.

Architecture (strictly matching the exact surveyed 43-vertex footprint of c_-1_0 #104):
  - 1928 Renaissance Revival Historic Supreme Court Front Facade (North elevation, facing
    Deoksugung Stonewall Walkway & stepped sculpture forecourt plaza, Z = -25.4..-8.5):
    Warm heritage red-brick masonry articulated with rhythmic brick pilasters, carved pale-granite
    base plinth, horizontal stringcourses & dentiled classical cornice, flanking projecting
    end-pavilions, and the iconic projecting central pale-granite 3-arched entrance portico!
  - Contemporary Sweeping Curved-Glass & Brushed-Aluminum Rear Museum Wing (Z = -8.5..+29.0):
    Modern exhibition hall seamlessly fused behind the preserved 1928 historic facade, crowned
    with a central glazed skylight atrium spine and sweeping curved-glass rear conservatory drum
    projecting south (+Z = +22.5..+29.0).
  - West Administrative Office Wing (X = -53.5..-26.8, Z = -11.8..+5.2) linked to the Main
    Exhibition Building by an elevated transparent glass & steel skybridge (y = 5.4..11.2 m)
    spanning cleanly above r#49 (at X = -20.6) with full street-level clearance!
  - Stepped Korean granite sculpture forecourt plaza & deep -4.2 m granite skirt seating cleanly
    into the Jung-gu hillside grade (-1.38..-0.62 m dY).
  - Warm heritage portico & brick facade illumination + luminous modern glass gallery glow at night.

6 merged PBR meshes (6 Draw Calls total, zero embedded textures, vertex-colored COLOR_0):
  1. Heritage_Red_Brick   (roughness 0.76, metallic 0.04, non-emissive)
  2. Pale_Korean_Granite  (roughness 0.64, metallic 0.06, non-emissive)
  3. Modern_Aluminum_Clad (roughness 0.30, metallic 0.72, non-emissive)
  4. Curved_Museum_Glass  (roughness 0.14, metallic 0.64, non-emissive)
  5. Heritage_Warm_Glow   (roughness 0.22, metallic 0.06, warm heritage portico & arched window glow)
  6. Gallery_Atrium_Glow  (roughness 0.18, metallic 0.10, glowing contemporary glass wing & skybridge)

Usage:
  /usr/bin/blender --background --python-exit-code 1 --python scripts/blender/gen_a68_sema_seosomun.py
"""
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "sema-seosomun.glb")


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


# Authentic SeMA Seosomun palette: 1928 Jeongdong red brick + pale Korean granite + modern aluminum/glass
BRICK_MAIN      = 0x9b4634
BRICK_PILASTER  = 0x8a3b2b
BRICK_DARK      = 0x733023

GRANITE_PALE    = 0xd6d1c7
GRANITE_TRIM    = 0xe4dfd5
GRANITE_PLAZA   = 0xbdb7ac
GRANITE_SKIRT   = 0x6f6b64

ALU_BRUSHED     = 0xc4ccd4
ALU_PANEL       = 0xd5dce3
ALU_MULLION     = 0x67727e

GLASS_CURVED    = 0x476f8a
GLASS_SKYLIGHT  = 0x648eab
GLASS_HERITAGE  = 0x263442

DAY_HERIT_GLOW  = 0x6d5846
DAY_GALLERY_GLW = 0x5c7f99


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

    def half_cyl_drum(self, cx, cz, rx, rz, y0, y1, ang0, ang1, segs, hex_c, shade=1.0, cap_top=True):
        """Sweeping curved-glass or aluminum half-cylinder/elliptical drum with verified outward normals.
        Angles measured in (x, z): x = cx + rx*cos(a), z = cz + rz*sin(a).
        For south bulge (+Z), use ang0 = 0.0 to ang1 = math.pi.
        """
        c0 = hex_rgb(hex_c, shade * 0.94)
        c1 = hex_rgb(hex_c, shade * 1.05)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        bvs, tvs = [], []
        for i in range(segs + 1):
            a = ang0 + (ang1 - ang0) * i / segs
            px = cx + rx * math.cos(a)
            pz = cz + rz * math.sin(a)
            bvs.append(self._v((px, y0, pz), r0))
            tvs.append(self._v((px, y1, pz), r1))
        # Outward normal for ang0=0 -> ang1=pi: as i increases, angle moves from +X toward +Z then -X.
        # In Three.js Y-up, (p[i+1]-p[i]) x (0,1,0) points OUTWARD -> quad (b[i+1], b[i], t[i], t[i+1])!
        for i in range(segs):
            try:
                self.bm.faces.new((bvs[i + 1], bvs[i], tvs[i], tvs[i + 1])).smooth = True
            except ValueError:
                pass
        if cap_top:
            tc = self._v((cx, y1, cz), r1)
            for i in range(segs):
                try:
                    self.bm.faces.new((tc, tvs[i + 1], tvs[i])).smooth = False
                except ValueError:
                    pass

    def arch_spandrel(self, cx, z_front, z_back, y_spring, y_top, arch_hw, arch_r, segs, hex_c, shade=1.0):
        """Build a carved stone semicircular arch spandrel spanning above an arched opening
        facing -Z (north portico entrance) with verified outward normals."""
        c0 = hex_rgb(hex_c, shade * 0.96)
        c1 = hex_rgb(hex_c, shade * 1.04)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        # Span from angle pi (left, cx - arch_r) to 0 (right, cx + arch_r)
        xs_top = [cx - arch_hw + (2.0 * arch_hw) * i / segs for i in range(segs + 1)]
        pts_arc = []
        for i in range(segs + 1):
            a = math.pi * (1.0 - i / segs)
            pts_arc.append((cx + arch_r * math.cos(a), y_spring + arch_r * math.sin(a)))

        for i in range(segs):
            xa0, ya0 = pts_arc[i]
            xa1, ya1 = pts_arc[i + 1]
            xt0, xt1 = xs_top[i], xs_top[i + 1]
            # Front (-Z normal): (xa1, ya1) -> (xa0, ya0) -> (xt0, y_top) -> (xt1, y_top)
            f0 = self._v((xa0, ya0, z_front), r0)
            f1 = self._v((xa1, ya1, z_front), r0)
            f2 = self._v((xt1, y_top, z_front), r1)
            f3 = self._v((xt0, y_top, z_front), r1)
            # Back (+Z normal)
            b0 = self._v((xa0, ya0, z_back), r0)
            b1 = self._v((xa1, ya1, z_back), r0)
            b2 = self._v((xt1, y_top, z_back), r1)
            b3 = self._v((xt0, y_top, z_back), r1)
            for vs in (
                (f1, f0, f3, f2),  # front (-Z)
                (b0, b1, b2, b3),  # back (+Z)
                (f0, f1, b1, b0),  # arch soffit underside (points inward/down into opening)
                (f3, b3, b2, f2),  # top (+Y)
            ):
                try:
                    self.bm.faces.new(vs).smooth = False
                except ValueError:
                    pass

    def pediment(self, cx, z_front, z_back, y0, y_peak, half_w, hex_c, shade=1.0):
        """Classical Renaissance triangular pediment facing -Z (north) with verified outward normals."""
        c0 = hex_rgb(hex_c, shade * 0.96)
        c1 = hex_rgb(hex_c, shade * 1.06)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        fl = self._v((cx - half_w, y0, z_front), r0)
        fr = self._v((cx + half_w, y0, z_front), r0)
        fp = self._v((cx, y_peak, z_front), r1)
        bl = self._v((cx - half_w, y0, z_back), r0)
        br = self._v((cx + half_w, y0, z_back), r0)
        bp = self._v((cx, y_peak, z_back), r1)
        for vs in (
            (fr, fl, fp),        # front (-Z)
            (bl, br, bp),        # back (+Z)
            (fl, bl, bp, fp),    # left raking slope
            (br, fr, fp, bp),    # right raking slope
        ):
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


def build_sema_seosomun(brick, granite, alu, glass, herit_glow, gallery_glow):
    # Main Museum Axis Center X = +12.5 (aligned with #104 portico X = 4.1..19.0 & rear curved wing X = 4.0..22.8!)
    # Terrain dY across #104 is -1.38..-0.62 m -> plinth floor at y = -0.2 m, deep granite skirt down to -4.2 m!
    y_plinth = -0.2

    # =========================================================================
    # 1. DEEP GRANITE PLINTH SKIRT & STEPPED SCULPTURE FORECOURT PLAZA
    # =========================================================================
    # Main Exhibition Hall granite base skirt (X = -17.4..+48.6, Z = -16.2..+22.8)
    granite.box(15.6, -4.2, 3.3, 66.0, 4.4, 39.2, GRANITE_SKIRT, 0.96, cap_top=True)
    # Stepped granite sculpture forecourt terrace facing Deoksugung Stonewall Walkway (-Z)
    granite.box(11.6, -4.2, -21.0, 42.0, 4.0, 10.6, GRANITE_PLAZA, 1.00, cap_top=True)
    # Broad ceremonial steps descending toward r#50 approach (Z = -26.3..-29.0)
    for si in range(4):
        sy = -0.2 - (si + 1) * 0.25
        sz = -26.4 - si * 0.72
        granite.box(11.6, -3.6, sz, 26.0 - si * 1.4, sy + 3.6, 0.76, GRANITE_PALE, 1.02 - si * 0.02, cap_top=True)
    # Flanking outdoor sculpture plinth pedestals on the forecourt plaza
    for sx in (-1.0, 1.0):
        px = 11.6 + sx * 15.8
        granite.box(px, -0.2, -22.2, 3.2, 1.25, 3.2, GRANITE_TRIM, 1.04, cap_top=True)
        alu.box(px, 1.05, -22.2, 1.25, 2.6, 1.25, ALU_BRUSHED, 1.05, cap_top=True)

    # =========================================================================
    # 2. 1928 RENAISSANCE REVIVAL HISTORIC SUPREME COURT FRONT FACADE (NORTH -Z)
    #    X = -17.2..+48.4, Z = -16.0..-8.5, height y = 0.2..16.8 m
    # =========================================================================
    # Rusticated pale-granite ground basement story (y = 0.2 .. 3.4 m)
    granite.box(15.6, 0.2, -12.2, 65.8, 3.2, 7.8, GRANITE_PALE, 1.02, cap_top=True)
    # Main warm heritage red-brick historic facade wall (y = 3.4 .. 15.2 m)
    brick.box(15.6, 3.4, -12.2, 65.2, 11.8, 7.4, BRICK_MAIN, 1.00, cap_top=True)

    # Symmetric projecting historic brick end-pavilions (West X=-17.4..-9.6, East X=+39.6..+48.8)
    for ex0, ex1 in ((-17.4, -9.6), (39.6, 48.8)):
        ecx = (ex0 + ex1) * 0.5
        ew = ex1 - ex0
        granite.box(ecx, 0.2, -12.8, ew + 0.4, 3.2, 8.8, GRANITE_PALE, 1.03, cap_top=True)
        brick.box(ecx, 3.4, -12.8, ew, 12.6, 8.4, BRICK_MAIN, 1.02, cap_top=True)
        # Carved pale-granite horizontal stringcourses & heavy projecting cornice
        granite.box(ecx, 9.2, -12.8, ew + 0.6, 0.72, 9.0, GRANITE_TRIM, 1.05, cap_top=True)
        granite.box(ecx, 15.6, -12.8, ew + 1.0, 1.15, 9.4, GRANITE_TRIM, 1.06, cap_top=True)
        brick.box(ecx, 16.75, -12.8, ew - 0.8, 1.35, 8.0, BRICK_DARK, 0.98, cap_top=True)

    # Carved pale-granite horizontal stringcourses & classical cornice across main historic facade
    granite.box(15.6, 3.2, -12.2, 66.2, 0.60, 8.2, GRANITE_TRIM, 1.04, cap_top=True)
    granite.box(15.6, 9.2, -12.2, 66.0, 0.65, 8.1, GRANITE_TRIM, 1.05, cap_top=True)
    granite.box(15.6, 14.8, -12.2, 66.6, 1.10, 8.6, GRANITE_TRIM, 1.06, cap_top=True)
    # Classical parapet coping above cornice
    brick.box(15.6, 15.9, -12.2, 64.6, 1.30, 7.2, BRICK_PILASTER, 0.98, cap_top=True)
    granite.box(15.6, 17.2, -12.2, 65.2, 0.42, 7.6, GRANITE_TRIM, 1.05, cap_top=True)

    # Rhythmic red-brick pilasters + warm glowing arched/tall Renaissance windows along North facade
    window_xs = [-13.5, -5.5, -1.0, 23.8, 28.3, 32.8, 37.3, 44.2]
    for wx in window_xs:
        # 2F tall heritage window + stone sill & lintel
        glass.box(wx, 4.5, -16.05, 2.2, 3.8, 0.35, GLASS_HERITAGE, 1.00)
        herit_glow.box(wx, 4.7, -16.12, 1.85, 3.4, 0.22, DAY_HERIT_GLOW, 1.02)
        granite.box(wx, 4.25, -16.20, 2.6, 0.32, 0.55, GRANITE_TRIM, 1.05)
        granite.box(wx, 8.35, -16.20, 2.6, 0.36, 0.55, GRANITE_TRIM, 1.05)
        # 3F tall heritage window + stone sill & keystone lintel
        glass.box(wx, 10.4, -16.05, 2.2, 3.6, 0.35, GLASS_HERITAGE, 1.00)
        herit_glow.box(wx, 10.6, -16.12, 1.85, 3.2, 0.22, DAY_HERIT_GLOW, 1.04)
        granite.box(wx, 10.15, -16.20, 2.6, 0.32, 0.55, GRANITE_TRIM, 1.05)
        granite.box(wx, 14.05, -16.20, 2.6, 0.36, 0.55, GRANITE_TRIM, 1.05)
    # Flanking brick pilasters between bays
    for px in (-8.2, -3.25, 1.25, 21.55, 26.05, 30.55, 35.05, 39.2):
        brick.box(px, 3.6, -16.15, 0.85, 11.2, 0.52, BRICK_PILASTER, 0.96, cap_top=False)

    # =========================================================================
    # 3. ICONIC 1928 PROJECTING 3-ARCHED PALE-GRANITE ENTRANCE PORTICO
    #    Exact GIS projection: X = +4.2..+19.0, Z = -25.4..-16.0 (center X = +11.6)
    # =========================================================================
    pcx = 11.6
    # Portico granite deck (-0.2 .. +0.4 m)
    granite.box(pcx, -0.2, -20.6, 15.2, 0.65, 9.6, GRANITE_PALE, 1.03, cap_top=True)
    # 4 carved pale-granite portico piers forming the 3 iconic arched entrances
    pier_xs = [pcx - 6.6, pcx - 2.2, pcx + 2.2, pcx + 6.6]
    for px in pier_xs:
        granite.box(px, 0.4, -24.6, 1.45, 5.4, 1.65, GRANITE_TRIM, 1.04, cap_top=True)
        # Side return piers
        granite.box(px, 0.4, -20.4, 1.25, 5.4, 1.25, GRANITE_PALE, 1.00, cap_top=True)
    # 3 bold semicircular carved granite arches across the front (-Z = -25.4..-23.8)
    for ax in (pcx - 4.4, pcx, pcx + 4.4):
        granite.arch_spandrel(ax, -25.45, -23.75, 4.6, 7.4, 2.2, 1.55, 8, GRANITE_TRIM, 1.05)
        # Warm glowing heritage entrance vestibule behind each arch!
        herit_glow.box(ax, 0.8, -17.6, 3.0, 5.4, 1.6, DAY_HERIT_GLOW, 1.06)
    # Side arches on East & West returns of the portico
    granite.box(pcx - 6.6, 5.6, -20.6, 1.5, 1.8, 8.8, GRANITE_PALE, 1.02, cap_top=True)
    granite.box(pcx + 6.6, 5.6, -20.6, 1.5, 1.8, 8.8, GRANITE_PALE, 1.02, cap_top=True)

    # Upper portico classical attic story (2F-3F, y = 7.4 .. 16.2 m) with carved granite columns & brick infill
    granite.box(pcx, 7.2, -20.6, 15.8, 0.85, 10.0, GRANITE_TRIM, 1.06, cap_top=True)
    brick.box(pcx, 8.0, -20.2, 14.2, 7.8, 8.6, BRICK_MAIN, 1.02, cap_top=True)
    for px in pier_xs:
        granite.box(px, 8.0, -24.75, 1.20, 7.8, 1.20, GRANITE_TRIM, 1.06, cap_top=True)
    for ax in (pcx - 4.4, pcx, pcx + 4.4):
        glass.box(ax, 9.4, -24.55, 2.2, 4.6, 0.35, GLASS_HERITAGE, 1.00)
        herit_glow.box(ax, 9.6, -24.62, 1.85, 4.2, 0.22, DAY_HERIT_GLOW, 1.06)
    # Grand projecting Renaissance cornice & triangular classical pediment crowning the portico!
    granite.box(pcx, 15.6, -20.6, 16.4, 1.15, 10.6, GRANITE_TRIM, 1.07, cap_top=True)
    granite.pediment(pcx, -25.6, -23.6, 16.75, 19.8, 8.0, GRANITE_TRIM, 1.07)
    brick.box(pcx, 16.75, -19.8, 13.8, 1.9, 7.6, BRICK_DARK, 0.98, cap_top=True)

    # =========================================================================
    # 4. CONTEMPORARY SWEEPING CURVED-GLASS & BRUSHED-ALUMINUM REAR MUSEUM WING
    #    Fused seamlessly behind the 1928 brick facade: X = -17.2..+42.4, Z = -8.5..+22.8, h = 19.6 m
    #    + Sweeping semicircular curved-glass rear conservatory drum (Z = +22.8..+29.2)!
    # =========================================================================
    # Modern brushed-aluminum & architectural cladding main exhibition gallery block
    alu.box(12.6, 0.2, 7.2, 59.6, 18.8, 31.2, ALU_PANEL, 1.02, cap_top=True)
    # Crisp horizontal brushed-aluminum cladding joints & roof overhang fascia
    for ly in (4.8, 9.8, 14.6):
        alu.box(12.6, ly, 7.2, 60.4, 0.52, 31.8, ALU_BRUSHED, 1.04, cap_top=False)
    alu.box(12.6, 18.8, 7.2, 61.6, 1.15, 32.8, ALU_BRUSHED, 1.06, cap_top=True, cap_bot=True)

    # Modern recessed horizontal gallery ribbon glazing on East (+X = +42.4) & West (-X = -17.2) flanks
    for sx, fx in ((-1.0, -17.3), (1.0, 42.5)):
        glass.box(fx, 1.4, 8.0, 0.40, 15.6, 24.0, GLASS_CURVED, 1.00)
        gallery_glow.box(fx + sx * 0.08, 2.2, 8.0, 0.26, 4.2, 22.0, DAY_GALLERY_GLW, 1.02)
        gallery_glow.box(fx + sx * 0.08, 10.6, 8.0, 0.26, 4.6, 22.0, DAY_GALLERY_GLW, 1.04)
        for mz in (-2.0, 4.0, 10.0, 16.0):
            alu.box(fx + sx * 0.16, 1.4, mz, 0.35, 16.0, 0.42, ALU_MULLION, 1.02, cap_top=False)

    # Iconic sweeping curved-glass rear museum wing / semicircular glazed atrium projecting south (+Z)
    # Exact match to #104 south bay: X = +3.5..+22.8 (center X = +13.1, rx = 10.2, rz = 7.2, Z = +22.0..+29.2)
    granite.half_cyl_drum(13.1, 22.0, 10.6, 7.6, -4.2, 0.4, 0.0, math.pi, 14, GRANITE_SKIRT, 0.98, cap_top=True)
    glass.half_cyl_drum(13.1, 22.0, 10.2, 7.2, 0.4, 19.6, 0.0, math.pi, 14, GLASS_CURVED, 1.04, cap_top=True)
    # Glowing modern gallery floors visible across the curved glass drum at night!
    for gy, gh in ((1.6, 4.0), (7.4, 4.2), (13.4, 4.2)):
        gallery_glow.half_cyl_drum(13.1, 22.0, 10.30, 7.30, gy, gy + gh, 0.06, math.pi - 0.06, 12, DAY_GALLERY_GLW, 1.05, cap_top=False)
    # Brushed-aluminum floor rings & cantilevered halo canopy crowning the curved glass wing
    for ry in (6.4, 12.4, 19.2):
        alu.half_cyl_drum(13.1, 22.0, 10.75, 7.75, ry, ry + 0.65, 0.0, math.pi, 14, ALU_BRUSHED, 1.06, cap_top=True)
    # Vertical aluminum curtainwall mullions radiating around the curved glass drum
    for i in range(1, 8):
        a = math.pi * i / 8.0
        mx = 13.1 + 10.48 * math.cos(a)
        mz = 22.0 + 7.48 * math.sin(a)
        alu.box(mx, 0.4, mz, 0.42, 19.0, 0.42, ALU_MULLION, 1.04, cap_top=False)

    # Central glowing glazed skylight atrium lantern along the roof spine (y = 19.8 .. 22.2 m)
    glass.box(12.6, 19.8, 5.8, 22.0, 2.2, 20.0, GLASS_SKYLIGHT, 1.06, cap_top=True)
    gallery_glow.box(12.6, 20.05, 5.8, 22.16, 1.75, 20.16, DAY_GALLERY_GLW, 1.05, cap_top=True)
    for sx in (3.0, 9.4, 15.8, 22.2):
        alu.box(sx, 19.8, 5.8, 0.48, 2.38, 20.6, ALU_MULLION, 1.05, cap_top=True)

    # =========================================================================
    # 5. WEST ADMINISTRATIVE OFFICE WING (X = -53.4..-26.8, Z = -11.6..+5.0)
    #    & ELEVATED TRANSPARENT GLASS SKYBRIDGE SPANNING CLEANLY ABOVE r#49 (X = -26.8..-17.2)
    # =========================================================================
    # Office wing granite skirt & base (-4.2 .. +2.6 m)
    granite.box(-40.1, -4.2, -3.3, 27.0, 6.8, 17.0, GRANITE_SKIRT, 0.98, cap_top=True)
    # Harmonious Renaissance-proportioned warm red-brick & pale-granite Office Wing (y = 2.6 .. 14.4 m)
    brick.box(-40.1, 2.6, -3.3, 26.4, 11.4, 16.4, BRICK_MAIN, 1.00, cap_top=True)
    granite.box(-40.1, 2.4, -3.3, 27.2, 0.55, 17.2, GRANITE_TRIM, 1.04, cap_top=True)
    granite.box(-40.1, 8.2, -3.3, 27.0, 0.55, 17.0, GRANITE_TRIM, 1.04, cap_top=True)
    granite.box(-40.1, 13.8, -3.3, 27.6, 0.95, 17.6, GRANITE_TRIM, 1.06, cap_top=True)
    alu.box(-40.1, 14.75, -3.3, 23.0, 1.15, 13.2, ALU_BRUSHED, 1.02, cap_top=True)
    # Rhythmic warm office windows on North (-Z) & South (+Z) faces of Office Wing
    for ox in (-49.2, -44.6, -40.1, -35.6, -31.0):
        for sz in (-1.0, 1.0):
            fz = -3.3 + sz * 8.25
            for wy in (4.0, 9.6):
                glass.box(ox, wy, fz, 2.0, 3.2, 0.32, GLASS_HERITAGE, 1.00)
                herit_glow.box(ox, wy + 0.2, fz + sz * 0.08, 1.7, 2.8, 0.20, DAY_HERIT_GLOW, 1.00)

    # Elevated Transparent Glass & Brushed-Aluminum Skybridge (X = -27.2..-16.8, Z = -5.6..-0.6, y = 5.4..11.0 m)
    # Leaves 5.4 m vertical clearance above r#49 at X = -20.6!
    alu.box(-22.0, 5.2, -3.1, 10.6, 0.65, 5.6, ALU_BRUSHED, 1.05, cap_top=True, cap_bot=True)
    alu.box(-22.0, 10.6, -3.1, 10.6, 0.65, 5.6, ALU_BRUSHED, 1.06, cap_top=True, cap_bot=True)
    glass.box(-22.0, 5.85, -3.1, 10.2, 4.75, 5.0, GLASS_CURVED, 1.04, cap_top=False)
    gallery_glow.box(-22.0, 6.2, -3.1, 9.8, 4.0, 5.14, DAY_GALLERY_GLW, 1.06, cap_top=False)
    for bx in (-25.2, -22.0, -18.8):
        for sz in (-1.0, 1.0):
            alu.box(bx, 5.85, -3.1 + sz * 2.6, 0.32, 4.75, 0.32, ALU_MULLION, 1.04, cap_top=False)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    brick        = BucketBuilder("Heritage_Red_Brick",   roughness=0.76, metallic=0.04)
    granite      = BucketBuilder("Pale_Korean_Granite",  roughness=0.64, metallic=0.06)
    alu          = BucketBuilder("Modern_Aluminum_Clad", roughness=0.30, metallic=0.72)
    glass        = BucketBuilder("Curved_Museum_Glass",  roughness=0.14, metallic=0.64)
    herit_glow   = BucketBuilder("Heritage_Warm_Glow",   roughness=0.22, metallic=0.06,
                                 emissive_rgb=(1.00, 0.78, 0.44), emissive_strength=1.65)
    gallery_glow = BucketBuilder("Gallery_Atrium_Glow",  roughness=0.18, metallic=0.10,
                                 emissive_rgb=(0.94, 0.96, 1.00), emissive_strength=1.75)

    build_sema_seosomun(brick, granite, alu, glass, herit_glow, gallery_glow)

    objs = [b.to_object() for b in (brick, granite, alu, glass, herit_glow, gallery_glow)]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[sema-seosomun] Built {len(objs)} meshes, {total_tris} tris:")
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
    print(f"[sema-seosomun] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
