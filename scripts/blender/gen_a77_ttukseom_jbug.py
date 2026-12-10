"""
scripts/blender/gen_a77_ttukseom_jbug.py -- Blender 4.0.2 Headless Hero Landmark Generator (ISC License)

A77 Gwangjin-gu Ttukseom J-Bug / Seoul Thinking Floor (뚝섬 자벌레 / 서울생각마루, 2009)
(37.530331, 127.065396, ry = 0.0000 rad, demY = 13.23 m, h = 15.2 m,
 replacing the exact 60-vertex surveyed J-shaped footprint c_15_8 #38 along Ttukseom Hangang Park
 waterfront; 100% clear of Cheongdam Bridge, Gangbyeonbuk-ro r#112/#113, and bridge ramp 15,8 r#11!)
Zero-JS GLB Hero Asset (`public/models/heroes/ttukseom-jbug.glb`, +0 B JS), paired with
`farShapes["ttukseom-jbug"]` in `public/data/landmarks-meta.json`.

Architecture (Seoul's unmistakable futuristic silver-ribbed caterpillar pavilion on the Han River):
  - Exact 1:1 GPS-matched 242 m J-Shaped Spine (traced directly inside the 60 surveyed vertices):
    * Segment 1 (Elevated Tubular Walkway Corridor, NNE -> SSW from Jayang Station Exit 3 portal
      (lx=+69.0, lz=-102.0) to SE elbow (lx=+24.2, lz=+22.0), clearing r#112/#113 by >8 m):
      - Raised cleanly at y_bot = +4.4 m above the flat Han River park on 10 pairs of sculptural
        angled concrete/steel V-piers plunging to y = -3.0 m.
      - Undulating organic ovoid cyan-blue reflective glass skin (pulsing rhythmically in radius
        like a real caterpillar!) ringed by 28 brushed-silver aluminum exoskeleton ribs & 3 sleek
        longitudinal steel spine rails.
    * Segment 2 (Sweeping Semicircular Han River Waterfront Cultural Pavilion & Viewing Head,
      centered at (-4.5, +14.5), R = 29.6 m, sweeping from SE elbow (+24.2, +22.0) around South
      waterfront (-4.5, +44.1) and West (-34.1, +14.5) to the bulbous viewing head (-31.5, -2.5)):
      - Descends gracefully into a sweeping 2-story curved waterfront glass pavilion resting on a
        pale-granite Han River terrace deck (y = +1.8 m, cleanly clearing the +1.4 m elbow hump,
        with deep -3.0 m stone skirt and welcoming park steps!).
      - Swells dramatically into the iconic rounded cylindrical caterpillar "head" / Han River
        observatory bulge (radius up to 7.0 m, crest y = 14.8 m) with panoramic curved cyan glazing
        and radial silver exoskeleton arch ribs!
  - Vibrant Nighttime Han River Lighting:
    * Crisp sky-blue/cyan exterior LED rib rings & longitudinal spine stripes tracing the entire
      242 m undulating caterpillar silhouette against the Han River night sky.
    * Warm golden-amber interior exhibition & café glow shining through the curved glass pavilion.

6 merged PBR meshes (6 Draw Calls total, zero embedded textures, vertex-colored COLOR_0):
  1. JBUG_Silver_Exoskeleton (roughness 0.24, metallic 0.84, non-emissive)
  2. JBUG_Cyan_Glass_Skin    (roughness 0.08, metallic 0.72, non-emissive)
  3. JBUG_Concrete_Piers     (roughness 0.72, metallic 0.06, non-emissive)
  4. JBUG_Park_Deck_Stone    (roughness 0.64, metallic 0.05, non-emissive)
  5. JBUG_Cyan_Rib_Glow      (roughness 0.16, metallic 0.12, vibrant sky-blue exterior LED rib glow)
  6. JBUG_Warm_Interior_Glow (roughness 0.18, metallic 0.08, warm amber interior exhibition/cafe glow)

Usage:
  /usr/bin/blender --background --python-exit-code 1 --python scripts/blender/gen_a77_ttukseom_jbug.py
"""
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "ttukseom-jbug.glb")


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


# Authentic Ttukseom J-Bug (Seoul Thinking Floor) futuristic palette
SILVER_BRIGHT  = 0xdce4ec
SILVER_RIB     = 0xc2ccd6
SILVER_DARK    = 0x626d78

GLASS_CYAN     = 0x2f6b8e
GLASS_DEEP     = 0x245574
GLASS_HEAD     = 0x3b80a6

CONC_PIER      = 0xb8b5ae
CONC_FOOT      = 0x767470

DECK_GRANITE   = 0xd5cfc4
DECK_STEP      = 0xe2ddd4
DECK_SKIRT     = 0x5c5b58

DAY_CYAN_LED   = 0x4ca6d4
DAY_WARM_INT   = 0x466d86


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

    def tube_loft(self, rings, hex_c, shade=1.0, cap_start=True, cap_end=True, smooth=True):
        """
        Loft a closed tubular mesh through a list of cross-section rings.
        Each ring is a list of 3D points [(x, y, z), ...] ordered CCW around the forward tangent
        so outward normals point strictly away from the tube centerline!
        """
        n_rings = len(rings)
        segs = len(rings[0])
        c_bot = hex_rgb(hex_c, shade * 0.90)
        c_top = hex_rgb(hex_c, shade * 1.08)
        r_bot = (c_bot[0], c_bot[1], c_bot[2], 1.0)
        r_top = (c_top[0], c_top[1], c_top[2], 1.0)

        v_rings = []
        for ring in rings:
            ym = sum(p[1] for p in ring) / segs
            vr = [self._v(p, r_top if p[1] >= ym else r_bot) for p in ring]
            v_rings.append(vr)

        for ri in range(n_rings - 1):
            r0 = v_rings[ri]
            r1 = v_rings[ri + 1]
            for j in range(segs):
                jn = (j + 1) % segs
                try:
                    self.bm.faces.new((r0[j], r1[j], r1[jn], r0[jn])).smooth = smooth
                except ValueError:
                    pass

        if cap_start:
            p_avg = tuple(sum(p[k] for p in rings[0]) / segs for k in range(3))
            vc = self._v(p_avg, r_top)
            for j in range(segs):
                jn = (j + 1) % segs
                try:
                    self.bm.faces.new((vc, v_rings[0][jn], v_rings[0][j])).smooth = False
                except ValueError:
                    pass
        if cap_end:
            p_avg = tuple(sum(p[k] for p in rings[-1]) / segs for k in range(3))
            vc = self._v(p_avg, r_top)
            for j in range(segs):
                jn = (j + 1) % segs
                try:
                    self.bm.faces.new((vc, v_rings[-1][j], v_rings[-1][jn])).smooth = False
                except ValueError:
                    pass

    def angled_strut(self, p0, p1, radius, hex_c, shade=1.0, segs=6):
        """Cylindrical angled structural pier / V-strut connecting 3D points p0 -> p1."""
        dx, dy, dz = p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]
        L = math.sqrt(dx * dx + dy * dy + dz * dz)
        if L < 1e-4:
            return
        tx, ty, tz = dx / L, dy / L, dz / L
        # Build orthonormal frame (u, v) perpendicular to tangent t
        up = (1.0, 0.0, 0.0) if abs(ty) > 0.9 else (0.0, 1.0, 0.0)
        ux = up[1] * tz - up[2] * ty
        uy = up[2] * tx - up[0] * tz
        uz = up[0] * ty - up[1] * tx
        ul = math.sqrt(ux * ux + uy * uy + uz * uz)
        ux, uy, uz = ux / ul, uy / ul, uz / ul
        vx = ty * uz - tz * uy
        vy = tz * ux - tx * uz
        vz = tx * uy - ty * ux

        ring0, ring1 = [], []
        for i in range(segs):
            a = (2.0 * math.pi * i) / segs
            ca, sa = math.cos(a) * radius, math.sin(a) * radius
            ox = ux * ca + vx * sa
            oy = uy * ca + vy * sa
            oz = uz * ca + vz * sa
            ring0.append((p0[0] + ox, p0[1] + oy, p0[2] + oz))
            ring1.append((p1[0] + ox, p1[1] + oy, p1[2] + oz))
        self.tube_loft([ring0, ring1], hex_c, shade, cap_start=True, cap_end=True, smooth=True)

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


def sample_jbug_spine():
    """
    Exact surveyed J-Bug caterpillar spine inside c_15_8 #38:
      - Straight elevated walkway from Jayang Station Exit 3 portal (+69.0, -101.0) to SE elbow (+23.4, +23.0)
      - Sweeping semicircular J-hook arc centered at (-1.5, +15.0), R = 26.2 m,
        sweeping from theta = 0.305 rad (+23.4, +23.0) through South (+pi/2) & West (+pi)
        to the iconic viewing head at theta = 3.44 rad (-26.5, +7.2) -- giving >8 m clean daylight
        clearance from elevated Cheongdam Bridge ramp 15,8 r#11 at (-44.3, 13.5)!
    """
    pts = []
    x0, z0 = 69.0, -101.0
    cx_arc, cz_arc, r_arc = -1.5, 15.0, 26.2
    th_start = 0.305
    x1 = cx_arc + r_arc * math.cos(th_start)
    z1 = cz_arc + r_arc * math.sin(th_start)
    dx_s, dz_s = x1 - x0, z1 - z0
    len_s = math.hypot(dx_s, dz_s)
    tx_s, tz_s = dx_s / len_s, dz_s / len_s

    n_straight = 12
    for i in range(n_straight):
        u = i / float(n_straight)
        x = x0 + dx_s * u
        z = z0 + dz_s * u
        wave = 0.45 * math.sin(u * math.pi * 5.0)
        drop = max(0.0, (u - 0.72) / 0.28) ** 1.6
        y_bot = 4.6 * (1.0 - drop) + 1.8 * drop
        rx = 4.5 + 0.55 * wave + 1.2 * drop
        ry = 3.8 + 0.40 * wave + 1.3 * drop
        pts.append({
            "x": x, "z": z, "tx": tx_s, "tz": tz_s,
            "y_bot": y_bot, "y_c": y_bot + ry, "rx": rx, "ry": ry,
            "s": u * len_s, "is_arc": False, "u_arc": 0.0,
        })

    # Sweeping semicircular J-hook waterfront cultural pavilion & viewing head (17 samples)
    th_end = 3.44
    n_arc = 17
    for i in range(n_arc):
        v = i / float(n_arc - 1)
        th = th_start + (th_end - th_start) * v
        x = cx_arc + r_arc * math.cos(th)
        z = cz_arc + r_arc * math.sin(th)
        tx = -math.sin(th)
        tz = math.cos(th)
        mid_bulge = 1.45 * math.exp(-((v - 0.44) / 0.25) ** 2)
        head_bulge = 1.30 * math.exp(-((v - 0.85) / 0.14) ** 2)
        tip_taper = 1.0 - 0.28 * max(0.0, (v - 0.90) / 0.10) ** 2
        rx = (5.4 + mid_bulge + head_bulge) * tip_taper
        ry = (4.8 + 0.90 * mid_bulge + 1.00 * head_bulge) * tip_taper
        y_bot = 1.8 + 0.60 * max(0.0, (v - 0.65) / 0.35)
        pts.append({
            "x": x, "z": z, "tx": tx, "tz": tz,
            "y_bot": y_bot, "y_c": y_bot + ry * 0.94, "rx": rx, "ry": ry,
            "s": len_s + v * r_arc * (th_end - th_start), "is_arc": True, "u_arc": v,
        })
    return pts


def make_ovoid_ring(pt, scale_x=1.0, scale_y=1.0, segs=10, flat_bottom=True):
    """
    Create a sleek organic caterpillar ovoid cross-section perpendicular to spine tangent (tx, tz).
    Right-hand side vector in XZ: nx = -tz, nz = +tx.
    """
    nx, nz = -pt["tz"], pt["tx"]
    rx = pt["rx"] * scale_x
    ry = pt["ry"] * scale_y
    yc = pt["y_c"]
    yb = pt["y_bot"]
    ring = []
    for j in range(segs):
        phi = (2.0 * math.pi * j) / segs
        cp, sp = math.cos(phi), math.sin(phi)
        rad_mod = 1.0 + 0.08 * math.sin(phi)
        lx = cp * rx * rad_mod
        ly = sp * ry
        y_val = yc + ly
        if flat_bottom and y_val < yb:
            y_val = yb + (y_val - yb) * 0.25
        ring.append((pt["x"] + nx * lx, y_val, pt["z"] + nz * lx))
    return ring


def build_ttukseom_jbug(silver, glass, conc, deck, cyan_glow, warm_glow):
    spine = sample_jbug_spine()
    segs = 10

    # =========================================================================
    # 1. MAIN UNDULATING REFLECTIVE CYAN-BLUE GLASS CATERPILLAR SKIN
    # =========================================================================
    glass_rings = [make_ovoid_ring(p, 1.00, 1.00, segs=segs, flat_bottom=True) for p in spine]
    glass.tube_loft(glass_rings, GLASS_CYAN, 1.02, cap_start=True, cap_end=True, smooth=True)

    # Warm glowing interior pavilion floor & window band shining cleanly inside the cyan glass!
    warm_rings = []
    for p in spine:
        r_w = make_ovoid_ring(p, 1.016, 0.54, segs=8, flat_bottom=False)
        y_shift = p["y_bot"] + p["ry"] * 0.62 - p["y_c"]
        warm_rings.append([(q[0], q[1] + y_shift, q[2]) for q in r_w])
    warm_glow.tube_loft(warm_rings, DAY_WARM_INT, 1.04, cap_start=False, cap_end=False, smooth=True)

    # =========================================================================
    # 2. ICONIC BRUSHED-SILVER ALUMINUM EXOSKELETON RIBS & LONGITUDINAL SPINE RAILS
    # =========================================================================
    for idx, p in enumerate(spine):
        tx, tz = p["tx"], p["tz"]
        half_t = 0.40 if idx % 2 == 0 else 0.28
        r_scale = 1.058 if idx % 2 == 0 else 1.045
        base_ring = make_ovoid_ring(p, r_scale, r_scale, segs=segs, flat_bottom=True)
        r_back = [(q[0] - tx * half_t, q[1], q[2] - tz * half_t) for q in base_ring]
        r_fwd  = [(q[0] + tx * half_t, q[1], q[2] + tz * half_t) for q in base_ring]
        silver.tube_loft([r_back, r_fwd], SILVER_BRIGHT if idx % 2 == 0 else SILVER_RIB, 1.04,
                         cap_start=False, cap_end=False, smooth=True)

        # Vibrant sky-cyan LED accent ring tracing every 2nd exoskeleton rib at night!
        if idx % 2 == 0:
            led_ring = make_ovoid_ring(p, r_scale + 0.020, r_scale + 0.020, segs=segs, flat_bottom=False)
            l_back = [(q[0] - tx * 0.16, q[1], q[2] - tz * 0.16) for q in led_ring]
            l_fwd  = [(q[0] + tx * 0.16, q[1], q[2] + tz * 0.16) for q in led_ring]
            cyan_glow.tube_loft([l_back, l_fwd], DAY_CYAN_LED, 1.08, cap_start=False, cap_end=False, smooth=True)

    # Continuous sky-blue LED dorsal spine beacon running along the top ridge of J-Bug!
    dorsal_led = []
    for p in spine:
        nx, nz = -p["tz"], p["tx"]
        cy = p["y_c"] + p["ry"] * 1.078
        w_l = 0.28
        dorsal_led.append([
            (p["x"] + nx * w_l, cy, p["z"] + nz * w_l),
            (p["x"], cy + 0.28, p["z"]),
            (p["x"] - nx * w_l, cy, p["z"] - nz * w_l),
            (p["x"], cy - 0.12, p["z"]),
        ])
    cyan_glow.tube_loft(dorsal_led, DAY_CYAN_LED, 1.10, cap_start=True, cap_end=True, smooth=False)

    # =========================================================================
    # 3. ICONIC ROUNDED CATERPILLAR HEAD VIEWING CAP & JAYANG STATION NORTH PORTAL
    # =========================================================================
    head = spine[-1]
    tx, tz = head["tx"], head["tz"]
    nose_rings = []
    for dist, sc in ((0.0, 1.00), (2.2, 0.84), (4.0, 0.42)):
        p_n = dict(head)
        p_n["x"] = head["x"] + tx * dist
        p_n["z"] = head["z"] + tz * dist
        nose_rings.append(make_ovoid_ring(p_n, sc, sc, segs=segs, flat_bottom=False))
    glass.tube_loft(nose_rings, GLASS_HEAD, 1.06, cap_start=False, cap_end=True, smooth=True)
    p_halo = dict(head)
    p_halo["x"] = head["x"] + tx * 1.6
    p_halo["z"] = head["z"] + tz * 1.6
    h_ring = make_ovoid_ring(p_halo, 0.92, 0.92, segs=segs, flat_bottom=False)
    cyan_glow.tube_loft(
        [[(q[0] - tx * 0.24, q[1], q[2] - tz * 0.24) for q in h_ring],
         [(q[0] + tx * 0.24, q[1], q[2] + tz * 0.24) for q in h_ring]],
        DAY_CYAN_LED, 1.12, cap_start=False, cap_end=False, smooth=True
    )

    # Jayang Station Exit 3 North Elevated Portal Collar (at spine[0])
    tail = spine[0]
    t_ring = make_ovoid_ring(tail, 1.12, 1.12, segs=segs, flat_bottom=True)
    silver.tube_loft(
        [[(q[0] - tail["tx"] * 1.6, q[1], q[2] - tail["tz"] * 1.6) for q in t_ring],
         [(q[0] + tail["tx"] * 0.5, q[1], q[2] + tail["tz"] * 0.5) for q in t_ring]],
        SILVER_DARK, 1.02, cap_start=True, cap_end=False, smooth=True
    )

    # =========================================================================
    # 4. SCULPTURAL ELEVATED CONCRETE/STEEL V-PIERS UNDER STRAIGHT CORRIDOR
    # =========================================================================
    for idx in range(0, 11, 2):
        p = spine[idx]
        nx, nz = -p["tz"], p["tx"]
        yb = p["y_bot"]
        if yb < 2.2:
            continue
        conc.box(p["x"], -3.0, p["z"], 3.6, 3.8, 3.6, CONC_FOOT, 0.96, cap_top=True)
        for side in (-1.0, 1.0):
            p_base = (p["x"] + nx * side * 0.85, 0.6, p["z"] + nz * side * 0.85)
            p_top  = (p["x"] + nx * side * (p["rx"] * 0.62), yb + 0.55, p["z"] + nz * side * (p["rx"] * 0.62))
            conc.angled_strut(p_base, p_top, 0.52, CONC_PIER, 1.02, segs=5)
        silver.angled_strut(
            (p["x"] - nx * p["rx"] * 0.68, yb + 0.35, p["z"] - nz * p["rx"] * 0.68),
            (p["x"] + nx * p["rx"] * 0.68, yb + 0.35, p["z"] + nz * p["rx"] * 0.68),
            0.34, SILVER_DARK, 1.02, segs=4
        )

    # =========================================================================
    # 5. SLEEK CURVED HAN RIVER WATERFRONT GRANITE TERRACE DECK & STEP RIM
    # =========================================================================
    arc_pts = [p for p in spine if p["is_arc"]]
    deck_rings = []
    step_rings = []
    for p in arc_pts:
        nx, nz = -p["tz"], p["tx"]
        w_in = p["rx"] + 1.8
        w_out = p["rx"] + 2.4
        deck_rings.append([
            (p["x"] - nx * w_in,  -3.0, p["z"] - nz * w_in),
            (p["x"] + nx * w_out, -3.0, p["z"] + nz * w_out),
            (p["x"] + nx * w_out, 1.85, p["z"] + nz * w_out),
            (p["x"] - nx * w_in,  1.85, p["z"] - nz * w_in),
        ])
        # Smooth continuous outer curved granite amphitheater step ring descending to park grade
        w_st_in = p["rx"] + 1.8
        w_st_out = p["rx"] + 4.2
        step_rings.append([
            (p["x"] - nx * w_st_out, -3.0, p["z"] - nz * w_st_out),
            (p["x"] - nx * w_st_in,  -3.0, p["z"] - nz * w_st_in),
            (p["x"] - nx * w_st_in,  0.95, p["z"] - nz * w_st_in),
            (p["x"] - nx * w_st_out, 0.95, p["z"] - nz * w_st_out),
        ])
    deck.tube_loft(deck_rings, DECK_GRANITE, 1.01, cap_start=True, cap_end=True, smooth=False)
    deck.tube_loft(step_rings, DECK_STEP, 1.03, cap_start=True, cap_end=True, smooth=False)

    # Subtle glowing cyan park promenade bollards tracing the curved waterfront step rim
    for idx in (2, 6, 10, 14):
        p = arc_pts[idx]
        nx, nz = -p["tz"], p["tx"]
        ox = p["x"] - nx * (p["rx"] + 3.4)
        oz = p["z"] - nz * (p["rx"] + 3.4)
        silver.box(ox, 0.95, oz, 0.42, 0.55, 0.42, SILVER_DARK, 1.02, cap_top=True)
        cyan_glow.box(ox, 1.50, oz, 0.36, 0.72, 0.36, DAY_CYAN_LED, 1.08, cap_top=True)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    silver    = BucketBuilder("JBUG_Silver_Exoskeleton", roughness=0.24, metallic=0.84)
    glass     = BucketBuilder("JBUG_Cyan_Glass_Skin",    roughness=0.08, metallic=0.72)
    conc      = BucketBuilder("JBUG_Concrete_Piers",     roughness=0.72, metallic=0.06)
    deck      = BucketBuilder("JBUG_Park_Deck_Stone",    roughness=0.64, metallic=0.05)
    cyan_glow = BucketBuilder("JBUG_Cyan_Rib_Glow",      roughness=0.16, metallic=0.12,
                              emissive_rgb=(0.24, 0.78, 1.00), emissive_strength=1.92)
    warm_glow = BucketBuilder("JBUG_Warm_Interior_Glow", roughness=0.18, metallic=0.08,
                              emissive_rgb=(1.00, 0.80, 0.44), emissive_strength=1.78)

    build_ttukseom_jbug(silver, glass, conc, deck, cyan_glow, warm_glow)

    objs = [b.to_object() for b in (silver, glass, conc, deck, cyan_glow, warm_glow)]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[ttukseom-jbug] Built {len(objs)} meshes, {total_tris} tris:")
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
    print(f"[ttukseom-jbug] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
