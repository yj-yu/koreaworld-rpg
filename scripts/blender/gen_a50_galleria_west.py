"""
scripts/blender/gen_a50_galleria_west.py -- Blender 4.0.2 Headless Hero Landmark Generator (MIT License)

A50 Gangnam-gu Apgujeong-ro 343 Galleria Department Store Luxury Hall WEST
(강남구 압구정로 343 압구정 갤러리아 명품관 WEST, 37.528459, 127.040106)
Zero-JS GLB Hero Asset (`public/models/heroes/galleria-west.glb`) loaded via A25 GLTFLoader (`+0 B JS`),
paired with `farShapes["galleria-west"]` in `public/data/landmarks-meta.json` (`far: true`, `+0` DC).

Architecture (local Three.js frame rotated by ry = -0.309 rad matching exact OSM footprint
c_10_8 #275 along Apgujeong-ro +Z and Seolleung-ro +X at Apgujeong Rodeo Station):
  - Deep Perimeter Foundation Skirt & Dark Granite Luxury Plinth (y = -3.60..+1.70 m):
      Continuous -3.60 m retaining skirt absorbing the 27.21..30.08 m Apgujeong-ro slope,
      with sleek dark granite sidewalk apron and stepped luxury entrance platforms along
      both Apgujeong-ro (+Z) and Seolleung-ro (+X).
  - Double-Height Golden-Champagne Luxury Boutique Display Windows & Entrance Canopies (y = +1.70..+6.85 m):
      Glowing recessed luxury storefront vitrines wrapping the entire south Apgujeong-ro front,
      rounded SE corner, and east Seolleung-ro facade, punctuated by anodized champagne-bronze
      mullions and sculpted cantilevered gold-soffit entrance canopies.
  - UNStudio Iconic Iridescent Pearl-White & Champagne-Silver Glass Disc Scale Facade (y = +6.85..+25.60 m):
      Sleek rounded-corner luxury cube (73 m x 31 m, matching exact chamfered SE/NE/SW OSM corners!)
      clad in shimmering metallic pearl-white/champagne-silver sculpted faceted glass disc scales
      arranged in staggered horizontal courses over a dark bronze structural matrix, joined with
      the attached west luxury annex wing (lx = -49.6..-22.0) and north service block (lz = -25.4..-11.8).
  - Crisp Rooftop Parapet Crown & Skylight Penthouse (y = +25.60..+27.20 m):
      Overhanging anodized champagne-bronze parapet frame wrapping the rounded cube crown,
      dark gravel roof deck, and recessed central mechanical/skylight penthouse.
  - Signature Vibrant Multi-Tone Iridescent LED Media-Facade Shimmer at Night (A25 TOD):
      Three independent night-only emissive PBR channels (0 noon -> calm iridescent pearl/silver-blue
      daytime discs, 0.55x sunset, 1.0x night):
        1) Warm golden-champagne luxury ground-floor display windows, canopy soffits & gold disc wave bands
        2) Electric rose-magenta / violet UNStudio media-facade disc shimmer bands
        3) Iridescent aqua-cyan / ice-blue UNStudio media-facade disc shimmer bands

6 merged PBR meshes (6 Draw Calls total, zero embedded textures, vertex-colored COLOR_0):
  1. Granite_Plinth_Base          (roughness 0.72, metallic 0.08, non-emissive)
  2. Pearl_Disc_Shell             (roughness 0.24, metallic 0.58, non-emissive)
  3. Champagne_Metal_Glass        (roughness 0.22, metallic 0.76, non-emissive)
  4. Night_Glow_Gold              (roughness 0.18, metallic 0.24, warm golden-champagne glow)
  5. Night_Glow_Iridescent_Pink   (roughness 0.18, metallic 0.30, vibrant magenta-rose LED wave)
  6. Night_Glow_Iridescent_Cyan   (roughness 0.18, metallic 0.30, vibrant aqua-cyan LED wave)

Usage:
  /usr/bin/blender --background --python-exit-code 1 --python scripts/blender/gen_a50_galleria_west.py
"""
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "galleria-west.glb")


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


# Galleria Luxury Hall WEST Curated UNStudio Iridescent Pearl & Champagne Palette
SKIRT_GRANITE   = 0x3b3d42  # Dark polished granite foundation skirt
PLINTH_STONE    = 0x5c5e63  # Sleek Apgujeong dark-gray granite curb & luxury steps
PLINTH_LIGHT    = 0x8f8c85  # Warm champagne-stone entrance threshold

PEARL_WHITE     = 0xf3f0ea  # Signature iridescent pearl-white disc plates
PEARL_CHAMPAGNE = 0xe7dcc8  # Warm champagne-silver specular disc plates
PEARL_LILAC     = 0xdcdbe8  # Cool mother-of-pearl silver-lilac sheen
PEARL_ICE       = 0xd4e3ea  # Subtle iridescent ice-blue sheen
WEST_CLAD       = 0xd6d1c9  # Attached west luxury annex champagne-stone facade
ROOF_DECK       = 0x45484f  # Recessed dark roof deck

BRONZE_FRAME    = 0x342f2a  # Dark bronze-charcoal substructure behind glass discs
CHAMPAGNE_METAL = 0xb8a07c  # Brushed champagne-gold canopy fascia & crown trim
MULLION_DARK    = 0x24262b  # Crisp boutique storefront mullions
GLASS_DARK      = 0x1b232e  # Deep luxury storefront glass backing

# Daytime vertex colors for the 3 night-emissive channels (look natural & iridescent at noon!)
DAY_VITRINE     = 0x4b4236  # Warm tinted luxury display glass by day -> golden glow at night
DAY_DISC_GOLD   = 0xebe1ce  # Warm champagne-pearl disc by day -> golden LED shimmer at night
DAY_DISC_PINK   = 0xe5dae4  # Soft pearl-rose iridescent disc by day -> magenta LED shimmer at night
DAY_DISC_CYAN   = 0xd8e6ec  # Soft pearl-aqua iridescent disc by day -> cyan LED shimmer at night
DAY_CANOPY_LED  = 0xf0e4cc  # Champagne canopy soffit light by day

SKIRT_Y = -3.60
DECK_Y  = 1.70
SHOP_Y1 = 6.85
CUBE_Y1 = 25.60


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

    def poly_extrude(self, pts_2d, y0, y1, hex_side, hex_top=None, shade=1.0, cap_top=True, cap_bot=False):
        """Extrude a CCW (in x,z -> wait: let's ensure outward normals in Three.js!) 2D polygon from y0 to y1."""
        # Check signed area in (x, z): in to_b(x, y, z) = (x, -z, y),
        # a loop going CCW in (x, -z) (i.e. CW in (x, z): sum (x_i * z_{i+1} - x_{i+1} * z_i) < 0)
        # has outward-facing side quads (b_i, b_{i+1}, t_{i+1}, t_i) and upward top face.
        n = len(pts_2d)
        area = 0.0
        for i in range(n):
            x0, z0 = pts_2d[i]
            x1, z1 = pts_2d[(i + 1) % n]
            area += x0 * (-z1) - x1 * (-z0)
        pts = list(pts_2d) if area > 0 else list(reversed(pts_2d))

        c0 = hex_rgb(hex_side, shade * 0.92)
        c1 = hex_rgb(hex_side, shade * 1.05)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)

        for i in range(n):
            xa, za = pts[i]
            xb, zb = pts[(i + 1) % n]
            v0 = self._v((xa, y0, za), r0)
            v1 = self._v((xb, y0, zb), r0)
            v2 = self._v((xb, y1, zb), r1)
            v3 = self._v((xa, y1, za), r1)
            try:
                self.bm.faces.new((v0, v1, v2, v3)).smooth = False
            except ValueError:
                pass

        if cap_top:
            ct = hex_rgb(hex_top if hex_top is not None else hex_side, shade * 1.04)
            rt = (ct[0], ct[1], ct[2], 1.0)
            vs = [self._v((x, y1, z), rt) for x, z in pts]
            try:
                self.bm.faces.new(vs).smooth = False
            except ValueError:
                pass
        if cap_bot:
            cb = hex_rgb(hex_side, shade * 0.85)
            rb = (cb[0], cb[1], cb[2], 1.0)
            vs = [self._v((x, y0, z), rb) for x, z in reversed(pts)]
            try:
                self.bm.faces.new(vs).smooth = False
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

    def faceted_disc(self, cx, cy, cz, nx, nz, rad_u, rad_v, proj, tilt, hex_c, shade=1.0):
        """
        Sculpted 3D tilted folded-diamond glass disc scale projecting outward along (nx, 0, nz).
        2 crisp triangles folded along the horizontal axis catch distinct sky/ground specular light
        at half the vertex budget of a 4-tri pyramid!
        """
        ux, uz = nz, -nx
        c_top = hex_rgb(hex_c, shade * 1.10)
        c_bot = hex_rgb(hex_c, shade * 0.90)
        rt = (c_top[0], c_top[1], c_top[2], 1.0)
        rb = (c_bot[0], c_bot[1], c_bot[2], 1.0)

        p_r = (cx + ux * rad_u + nx * proj, cy, cz + uz * rad_u + nz * proj)
        p_l = (cx - ux * rad_u + nx * proj, cy, cz - uz * rad_u + nz * proj)
        p_t = (cx + nx * (proj - tilt), cy + rad_v, cz + nz * (proj - tilt))
        p_b = (cx + nx * (proj + tilt), cy - rad_v, cz + nz * (proj + tilt))

        vr1 = self._v(p_r, rt); vt = self._v(p_t, rt); vl1 = self._v(p_l, rt)
        vl2 = self._v(p_l, rb); vb = self._v(p_b, rb); vr2 = self._v(p_r, rb)
        for tri_vs in ((vr1, vt, vl1), (vl2, vb, vr2)):
            try:
                self.bm.faces.new(tri_vs).smooth = False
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


def rounded_cube_outline(x0, x1, z0, z1, r=3.2):
    """Build Galleria WEST's iconic rounded-corner rectangular footprint (4 smooth chamfered corner arcs)."""
    pts = []
    corners = [
        (x1 - r, z1 - r, 0.0, math.pi * 0.5),
        (x0 + r, z1 - r, math.pi * 0.5, math.pi),
        (x0 + r, z0 + r, math.pi, math.pi * 1.5),
        (x1 - r, z0 + r, math.pi * 1.5, math.pi * 2.0),
    ]
    for cx, cz, a0, a1 in corners:
        for k in range(3):
            a = a0 + (a1 - a0) * (k / 2.0)
            pts.append((cx + math.cos(a) * r, cz + math.sin(a) * r))
    return pts


def build_plinth_and_storefront(plinth, metal, em_gold):
    """
    Dark granite retaining skirt + sidewalk plinth + double-height golden-champagne luxury
    boutique vitrines & sculpted cantilevered entrance canopies facing Apgujeong-ro (+Z) and Seolleung-ro (+X).
    """
    cube_plinth = rounded_cube_outline(-22.4, 51.6, -12.0, 19.4, r=3.6)
    plinth.poly_extrude(cube_plinth, SKIRT_Y, DECK_Y, SKIRT_GRANITE, PLINTH_STONE, shade=1.0, cap_top=True)

    plinth.box(15.0, SKIRT_Y, 20.6, 56.0, DECK_Y - SKIRT_Y - 0.12, 3.0, PLINTH_STONE, 1.02, cap_top=True)
    plinth.box(15.0, SKIRT_Y, 22.0, 44.0, DECK_Y - SKIRT_Y - 0.48, 1.8, PLINTH_LIGHT, 1.04, cap_top=True)

    plinth.box(-6.5, SKIRT_Y, -18.5, 42.0, DECK_Y - SKIRT_Y, 13.8, SKIRT_GRANITE, 0.94, cap_top=True)
    plinth.box(-35.8, SKIRT_Y, -0.6, 28.0, DECK_Y - SKIRT_Y, 29.2, SKIRT_GRANITE, 0.95, cap_top=True)
    plinth.box(-35.8, SKIRT_Y, 15.1, 24.0, DECK_Y - SKIRT_Y - 0.25, 2.6, PLINTH_STONE, 1.00, cap_top=True)

    shop_core = rounded_cube_outline(-21.2, 50.4, -11.2, 18.2, r=3.0)
    metal.poly_extrude(shop_core, DECK_Y, SHOP_Y1, GLASS_DARK, BRONZE_FRAME, shade=1.0, cap_top=True)

    vit_y0 = DECK_Y + 0.35
    vit_y1 = SHOP_Y1 - 0.45
    for vx in (-11.0, -1.0, 9.0, 26.0, 36.0, 44.0):
        vw = 7.4 if vx != 44.0 else 4.8
        em_gold.quad(
            (vx - vw * 0.5, vit_y0, 18.34),
            (vx + vw * 0.5, vit_y0, 18.34),
            (vx + vw * 0.5, vit_y1, 18.34),
            (vx - vw * 0.5, vit_y1, 18.34),
            DAY_VITRINE, 1.04,
        )
        metal.box(vx, vit_y1, 18.42, vw + 0.5, 0.26, 0.36, CHAMPAGNE_METAL, 1.04, cap_top=True, cap_bot=True)
        metal.box(vx - vw * 0.5 - 0.2, DECK_Y, 18.42, 0.36, SHOP_Y1 - DECK_Y, 0.38, MULLION_DARK, 0.96, cap_top=False)

    em_gold.quad((14.2, DECK_Y + 0.15, 18.36), (21.2, DECK_Y + 0.15, 18.36),
                 (21.2, SHOP_Y1 - 0.35, 18.36), (14.2, SHOP_Y1 - 0.35, 18.36), DAY_VITRINE, 1.08)

    for vz in (-4.5, 3.0, 10.5):
        vw = 5.8
        em_gold.quad(
            (50.52, vit_y0, vz + vw * 0.5),
            (50.52, vit_y0, vz - vw * 0.5),
            (50.52, vit_y1, vz - vw * 0.5),
            (50.52, vit_y1, vz + vw * 0.5),
            DAY_VITRINE, 1.04,
        )
        metal.box(50.60, vit_y1, vz, 0.36, 0.26, vw + 0.5, CHAMPAGNE_METAL, 1.04, cap_top=True, cap_bot=True)
        metal.box(50.60, DECK_Y, vz - vw * 0.5 - 0.2, 0.38, SHOP_Y1 - DECK_Y, 0.36, MULLION_DARK, 0.96, cap_top=False)

    em_gold.quad((47.4, vit_y0, 18.28), (50.45, vit_y0, 15.25),
                 (50.45, vit_y1, 15.25), (47.4, vit_y1, 18.28), DAY_VITRINE, 1.06)

    metal.box(17.75, SHOP_Y1 - 0.55, 20.3, 11.4, 0.62, 4.4, CHAMPAGNE_METAL, 1.06, cap_top=True, cap_bot=True)
    em_gold.box(17.75, SHOP_Y1 - 0.62, 20.3, 9.6, 0.10, 3.2, DAY_CANOPY_LED, 1.06, cap_bot=True)

    metal.box(52.0, SHOP_Y1 - 0.55, 4.0, 3.4, 0.58, 7.6, CHAMPAGNE_METAL, 1.06, cap_top=True, cap_bot=True)
    em_gold.box(52.0, SHOP_Y1 - 0.62, 4.0, 2.4, 0.10, 6.2, DAY_CANOPY_LED, 1.06, cap_bot=True)

    cornice_pts = rounded_cube_outline(-22.2, 51.4, -12.0, 19.2, r=3.5)
    metal.poly_extrude(cornice_pts, SHOP_Y1 - 0.15, SHOP_Y1 + 0.45, CHAMPAGNE_METAL, BRONZE_FRAME, shade=1.04, cap_top=True, cap_bot=True)


def build_unstudio_disc_facade(pearl, metal, em_gold, em_pink, em_cyan):
    """
    UNStudio's iconic shimmering iridescent glass-disc skin wrapping the rounded-corner main cube
    (lx = -21.8..+51.0, lz = -11.6..+18.8, y = +7.30..+25.60 m).
    """
    core_pts = rounded_cube_outline(-21.5, 50.7, -11.3, 18.5, r=3.1)
    metal.poly_extrude(core_pts, SHOP_Y1 + 0.35, CUBE_Y1, BRONZE_FRAME, ROOF_DECK, shade=0.95, cap_top=True)

    rail_pts = rounded_cube_outline(-21.75, 50.95, -11.55, 18.75, r=3.3)
    for ry in (11.8, 16.4, 21.0):
        metal.poly_extrude(rail_pts, ry - 0.10, ry + 0.10, CHAMPAGNE_METAL, CHAMPAGNE_METAL, shade=1.00, cap_top=False, cap_bot=False)

    perim = rounded_cube_outline(-21.65, 50.85, -11.45, 18.65, r=3.25)
    area = sum(perim[i][0] * (-perim[(i + 1) % len(perim)][1]) - perim[(i + 1) % len(perim)][0] * (-perim[i][1])
               for i in range(len(perim)))
    if area < 0:
        perim = list(reversed(perim))

    stations = []
    step_s = 3.05
    acc_s = 0.0
    n_p = len(perim)
    for i in range(n_p):
        x0, z0 = perim[i]
        x1, z1 = perim[(i + 1) % n_p]
        dx, dz = x1 - x0, z1 - z0
        seg_len = math.hypot(dx, dz)
        if seg_len < 0.2:
            continue
        nx, nz = -dz / seg_len, dx / seg_len
        n_sub = max(1, int(round(seg_len / step_s)))
        for k in range(n_sub):
            t = (k + 0.5) / n_sub
            sx = x0 + dx * t
            sz = z0 + dz * t
            stations.append((sx, sz, nx, nz, acc_s + t * seg_len))
        acc_s += seg_len

    y_skin0 = SHOP_Y1 + 0.45
    y_skin1 = CUBE_Y1 - 0.15
    n_rows = 7
    row_h = (y_skin1 - y_skin0) / n_rows
    pearl_cycle = (PEARL_WHITE, PEARL_CHAMPAGNE, PEARL_LILAC, PEARL_ICE)

    # Continuous iridescent pearl-white base skin behind the projecting 3D disc scales
    for i in range(n_p):
        x0, z0 = perim[i]
        x1, z1 = perim[(i + 1) % n_p]
        dx, dz = x1 - x0, z1 - z0
        seg_len = math.hypot(dx, dz)
        if seg_len < 0.2:
            continue
        nx, nz = -dz / seg_len, dx / seg_len
        ox, oz = nx * 0.10, nz * 0.10
        y_mid = (y_skin0 + y_skin1) * 0.5
        c_low = PEARL_CHAMPAGNE if (i % 2 == 0) else PEARL_WHITE
        c_hi = PEARL_ICE if (i % 3 == 0) else PEARL_LILAC
        pearl.quad((x0 + ox, y_skin0, z0 + oz), (x1 + ox, y_skin0, z1 + oz),
                   (x1 + ox, y_mid, z1 + oz), (x0 + ox, y_mid, z0 + oz), c_low, 0.98)
        pearl.quad((x0 + ox, y_mid, z0 + oz), (x1 + ox, y_mid, z1 + oz),
                   (x1 + ox, y_skin1, z1 + oz), (x0 + ox, y_skin1, z0 + oz), c_hi, 1.03)

    # Sculpted 3D Staggered Iridescent Glass Disc Scales across South, East, Rounded Corners & North!
    for row in range(n_rows):
        yc = y_skin0 + (row + 0.5) * row_h
        for idx_s, (sx, sz, nx, nz, s_pos) in enumerate(stations):
            if sx < -20.5 and -10.5 < sz < 13.5:
                continue
            if row % 2 == 1:
                ux, uz = nz, -nx
                sx = sx + ux * 0.72
                sz = sz + uz * 0.72

            wave = math.sin(s_pos * 0.115 + row * 0.74)
            wave2 = math.cos(s_pos * 0.088 - row * 0.58)
            is_hero_face = (nz > 0.20) or (nx > 0.20)

            rad_u = 1.38
            rad_v = row_h * 0.48
            proj = 0.44 + 0.10 * ((idx_s + row) % 2)
            tilt = 0.24 if (row % 2 == 0) else -0.18

            if is_hero_face and wave > 0.40:
                em_pink.faceted_disc(sx, yc, sz, nx, nz, rad_u, rad_v, proj + 0.06, tilt, DAY_DISC_PINK, 1.05)
            elif is_hero_face and wave < -0.40:
                em_cyan.faceted_disc(sx, yc, sz, nx, nz, rad_u, rad_v, proj + 0.06, tilt, DAY_DISC_CYAN, 1.05)
            elif is_hero_face and wave2 > 0.62:
                em_gold.faceted_disc(sx, yc, sz, nx, nz, rad_u, rad_v, proj + 0.05, tilt, DAY_DISC_GOLD, 1.06)
            else:
                col_hex = pearl_cycle[(idx_s + row * 2) % len(pearl_cycle)]
                shade = 0.96 + 0.08 * math.sin(s_pos * 0.18 + row * 0.9)
                pearl.faceted_disc(sx, yc, sz, nx, nz, rad_u, rad_v, proj, tilt, col_hex, shade)

    crown_pts = rounded_cube_outline(-22.2, 51.4, -12.0, 19.2, r=3.55)
    metal.poly_extrude(crown_pts, CUBE_Y1 - 0.10, CUBE_Y1 + 0.95, CHAMPAGNE_METAL, BRONZE_FRAME, shade=1.04, cap_top=True, cap_bot=True)
    inner_roof = rounded_cube_outline(-20.4, 49.6, -10.2, 17.4, r=2.6)
    pearl.poly_extrude(inner_roof, CUBE_Y1 + 0.30, CUBE_Y1 + 0.55, ROOF_DECK, ROOF_DECK, shade=0.92, cap_top=True)
    metal.box(14.0, CUBE_Y1 + 0.50, 3.0, 26.0, 1.45, 11.0, BRONZE_FRAME, 0.96, cap_top=True)
    pearl.box(14.0, CUBE_Y1 + 1.90, 3.0, 26.4, 0.24, 11.4, PEARL_CHAMPAGNE, 1.04, cap_top=True)
    halo_pts = rounded_cube_outline(-21.9, 51.1, -11.7, 18.9, r=3.4)
    em_gold.poly_extrude(halo_pts, CUBE_Y1 - 0.24, CUBE_Y1 - 0.06, DAY_CANOPY_LED, DAY_CANOPY_LED, shade=1.04, cap_top=False, cap_bot=False)


def build_annex_wings(pearl, metal, em_gold, em_cyan):
    wx_c, wz_c = -35.6, -0.6
    pearl.box(wx_c, DECK_Y, wz_c, 27.6, 20.1, 28.6, WEST_CLAD, 0.98, cap_top=True)
    metal.box(wx_c, 21.5, wz_c, 28.2, 0.72, 29.2, CHAMPAGNE_METAL, 1.02, cap_top=True, cap_bot=True)
    pearl.box(wx_c, 22.15, wz_c, 26.0, 0.25, 27.0, ROOF_DECK, 0.90, cap_top=True)

    metal.box(wx_c, DECK_Y, 13.78, 25.0, SHOP_Y1 - DECK_Y, 0.24, GLASS_DARK, 1.00, cap_top=False)
    for vx in (-44.0, -35.6, -27.2):
        em_gold.quad((vx - 3.2, DECK_Y + 0.4, 13.94), (vx + 3.2, DECK_Y + 0.4, 13.94),
                     (vx + 3.2, SHOP_Y1 - 0.5, 13.94), (vx - 3.2, SHOP_Y1 - 0.5, 13.94), DAY_VITRINE, 1.03)
    metal.box(wx_c, SHOP_Y1 - 0.25, 15.2, 26.4, 0.48, 3.0, CHAMPAGNE_METAL, 1.04, cap_top=True, cap_bot=True)

    for lx in (-46.0, -40.0, -34.0, -28.0):
        pearl.box(lx, SHOP_Y1 + 0.3, 13.92, 0.42, 14.4, 0.48, PEARL_WHITE, 1.05, cap_top=False)
    for lz in (-10.0, -2.0, 6.0):
        pearl.box(-49.55, SHOP_Y1 + 0.3, lz, 0.48, 14.4, 0.42, PEARL_CHAMPAGNE, 1.03, cap_top=False)
    em_cyan.quad((-48.0, 14.0, 13.96), (-23.0, 14.0, 13.96),
                 (-23.0, 14.48, 13.96), (-48.0, 14.48, 13.96), DAY_DISC_CYAN, 1.04)

    nx_c, nz_c = -6.5, -18.4
    pearl.box(nx_c, DECK_Y, nz_c, 41.2, 21.1, 13.6, WEST_CLAD, 0.95, cap_top=True)
    metal.box(nx_c, 22.4, nz_c, 41.6, 0.65, 14.0, BRONZE_FRAME, 0.96, cap_top=True, cap_bot=True)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    plinth  = BucketBuilder("Granite_Plinth_Base",         roughness=0.72, metallic=0.08)
    pearl   = BucketBuilder("Pearl_Disc_Shell",            roughness=0.24, metallic=0.58)
    metal   = BucketBuilder("Champagne_Metal_Glass",       roughness=0.22, metallic=0.76)
    em_gold = BucketBuilder("Night_Glow_Gold",             roughness=0.18, metallic=0.24,
                            emissive_rgb=(1.00, 0.80, 0.36), emissive_strength=2.00)
    em_pink = BucketBuilder("Night_Glow_Iridescent_Pink",  roughness=0.18, metallic=0.30,
                            emissive_rgb=(0.98, 0.28, 0.76), emissive_strength=1.95)
    em_cyan = BucketBuilder("Night_Glow_Iridescent_Cyan",  roughness=0.18, metallic=0.30,
                            emissive_rgb=(0.24, 0.88, 1.00), emissive_strength=1.95)

    build_plinth_and_storefront(plinth, metal, em_gold)
    build_unstudio_disc_facade(pearl, metal, em_gold, em_pink, em_cyan)
    build_annex_wings(pearl, metal, em_gold, em_cyan)

    objs = [b.to_object() for b in (plinth, pearl, metal, em_gold, em_pink, em_cyan)]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[galleria-west] Built {len(objs)} meshes, {total_tris} tris:")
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
    print(f"[galleria-west] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
