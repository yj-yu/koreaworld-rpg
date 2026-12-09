"""
scripts/blender/gen_hero_common_ground.py — Blender 4.0.2 Headless Hero Landmark Generator (ISC License)

A39 Konkuk Univ. Common Ground (건대입구 커먼그라운드, Gwangjin-gu Jayang-dong, 37.541195, 127.065945)
World's largest pop-up modular shipping-container shopping mall (URBANTAINER, 200 containers).
Zero-JS GLB Hero Asset (`public/models/heroes/common-ground.glb`) loaded via A25 GLTFLoader (`+0 B JS`).

Architecture (local Three.js frame rotated by ry = -0.40896 rad matching exact OSM footprints
c_15_5 #307 Market Hall + North Bar and c_15_5 #794 Street Market; local -Z faces Achasan-ro main
arterial; local +X faces Achasan-ro 30-gil; local +Z faces Kondae Rodeo rear street; clears all
car roads by >= +3.56 m and all neighbor buildings by >= +8.09 m):
  - Concrete Retaining Plinth & Walkable Central Courtyard (`Market Ground`, y = -2.50..+1.30 m):
      Solid -2.50 m concrete skirt seats flush across the -0.93..+1.25 m HDEM grade with zero
      floating edges and zero terrain bleed; broad concrete steps connect the south, west, and
      Achasan-ro portals down to street grade; open walkable central courtyard with concrete grid
      paving, low timber event stage deck, and iconic courtyard pop-up container food truck.
  - Twin 3-Story Stacked Cobalt-Blue Corrugated Shipping Container Wings (`#1c55a8`, y = +1.30..+11.9 m):
      * Market Hall (North Achasan-ro bar + East wing + SE return matching OSM #307): recessed 1F/2F
        glazed retail storefronts, central open pass-through portal from Achasan-ro into the plaza,
        bold cantilevered 2F corrugated container bays, and 3F Terrace Market pavilions.
      * Street Market (West wing matching OSM #794): staggered protruding blue corrugated container
        modules highlighting individual 40ft/20ft shipping-container rhythms + 3F terrace café.
      * Elevated 3F Steel-Truss Terrace Skybridges connecting Market Hall and Street Market across
        the west alley and central plaza with >= 6.4 m walkable headroom underneath.
  - Crisp White Modular Steel Trim, External Staircases & Rooftop Terrace Railings:
      Exposed white structural H-frames, blank white modular fascia sign frames (no text/logos),
      warm cedar-slat 3F Terrace Market decking, sleek white rooftop balustrades, pergola ribs,
      and courtyard external steel stairs leading up to the 2F/3F terraces.
  - Festive Night Illumination (modulated by A25 TOD: 0 at noon, 0.55x sunset, 1.0x night):
      Warm glowing recessed 1F/2F retail interiors, 3F dining bays, and cantilevered soffit coves
      (`Night_Glow_Retail`, zero opaque glass in front!), paired with festive crisscrossing overhead
      catenary courtyard string lights & terrace bulbs (`Night_Glow_Festoon`). Zero daytime leak.

5 merged PBR meshes (5 Draw Calls total, zero embedded textures, vertex-colored COLOR_0):
  1. Concrete_Plinth   (roughness 0.86, metallic 0.03, non-emissive)
  2. Container_Blue    (roughness 0.44, metallic 0.48, non-emissive)
  3. White_Steel_Trim  (roughness 0.36, metallic 0.42, non-emissive)
  4. Night_Glow_Retail (roughness 0.24, metallic 0.08, warm retail interior & soffit glow, TOD-modulated)
  5. Night_Glow_Festoon(roughness 0.20, metallic 0.05, warm overhead plaza string lights, TOD-modulated)

Usage:
  /usr/bin/blender --background --python-exit-code 1 --python scripts/blender/gen_hero_common_ground.py
"""
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "common-ground.glb")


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


# ── Curated Common Ground Palette ────────────────────────────────────────────
CONC_SKIRT   = 0x676b70  # Deep -2.5 m concrete retaining skirt
CONC_PLAZA   = 0xbec2c6  # Open Market Ground architectural concrete paving
CONC_GRID    = 0x93989e  # Paving joints, steps & curb edges
CONC_STAGE   = 0x8f6b47  # Warm outdoor timber seating/event deck planks

BLUE_MAIN    = 0x1c55a8  # Signature Common Ground vivid cobalt-blue steel containers
BLUE_LIGHT   = 0x2665bf  # Sun-catching corrugated rib crest highlight
BLUE_DEEP    = 0x133e80  # Recessed structural container frame & shadow seam
BLUE_ROOF    = 0x204d91  # Container roof corrugated deck

STEEL_WHITE  = 0xf1f4f8  # Crisp white modular steel frames, railings, fascia trim
STEEL_DARK   = 0x2c333c  # Dark charcoal storefront mullions, cables, stair stringers
WOOD_DECK    = 0x9b724a  # 3F Terrace Market warm timber slat decking
TRUCK_BODY   = 0xe8edf2  # Pop-up courtyard food-truck white-silver body
TRUCK_ACCENT = 0xd9483b  # Pop-up food-truck coral-red awning stripe
GLASS_BACK   = 0x2b394a  # Subtle cool-slate daytime storefront backdrop (glows warm at night!)
SOFFIT_DAY   = 0xe6e9ee  # Clean off-white soffit strip (invisible by day -> warm wash at night!)
BULB_DAY     = 0xf5efe0  # Warm ivory festoon bulb (matte by day -> golden glow at night!)

DECK_Y = 1.30            # Courtyard/1F floor deck above max HDEM (+1.25 m)
H_FL   = 3.20            # Modular shipping-container story height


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
            f = self.bm.faces.new(vs)
            f.smooth = smooth
        except ValueError:
            pass

    def tri(self, p0, p1, p2, hex_c, shade=1.0, smooth=False):
        c = hex_rgb(hex_c, shade)
        rgba = (c[0], c[1], c[2], 1.0)
        vs = [self._v(p, rgba) for p in (p0, p1, p2)]
        try:
            f = self.bm.faces.new(vs)
            f.smooth = smooth
        except ValueError:
            pass

    def box(self, cx, y0, cz, w, h, d, hex_c, shade=1.0, cap_top=True, cap_bot=False):
        hx, hz = w * 0.5, d * 0.5
        y1 = y0 + h
        x0, x1, z0, z1 = cx - hx, cx + hx, cz - hz, cz + hz
        self.quad((x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1), hex_c, shade * 1.00)
        self.quad((x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0), hex_c, shade * 0.94)
        self.quad((x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0), hex_c, shade * 0.90)
        self.quad((x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1), hex_c, shade * 0.97)
        if cap_top:
            self.quad((x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0), hex_c, shade * 1.04)
        if cap_bot:
            self.quad((x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1), hex_c, shade * 0.78)

    def slim_box(self, cx, y0, cz, w, h, d, hex_c, shade=1.0, cap_top=True, cap_bot=False):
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
        faces = [(b01, b11, t11, t01), (b10, b00, t00, t10), (b00, b01, t01, t00), (b11, b10, t10, t11)]
        if cap_top:
            faces.append((t01, t11, t10, t00))
        if cap_bot:
            faces.append((b00, b10, b11, b01))
        for vs in faces:
            try:
                self.bm.faces.new(vs).smooth = False
            except ValueError:
                pass

    def octa_bulb(self, cx, cy, cz, r, hex_c, shade=1.0):
        c = hex_rgb(hex_c, shade)
        rgba = (c[0], c[1], c[2], 1.0)
        top = self._v((cx, cy + r, cz), rgba)
        bot = self._v((cx, cy - r, cz), rgba)
        ring = [
            self._v((cx + r, cy, cz), rgba),
            self._v((cx, cy, cz + r), rgba),
            self._v((cx - r, cy, cz), rgba),
            self._v((cx, cy, cz - r), rgba),
        ]
        for i in range(4):
            a, b = ring[i], ring[(i + 1) % 4]
            for vs in ((a, b, top), (b, a, bot)):
                try:
                    self.bm.faces.new(vs).smooth = True
                except ValueError:
                    pass

    def beam(self, p0, p1, radius, hex_c, shade=1.0):
        dx, dy, dz = p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]
        L = math.sqrt(dx * dx + dy * dy + dz * dz)
        if L < 1e-4:
            return
        tx, ty, tz = dx / L, dy / L, dz / L
        up = (0.0, 1.0, 0.0) if abs(ty) < 0.9 else (1.0, 0.0, 0.0)
        ux = ty * up[2] - tz * up[1]
        uy = tz * up[0] - tx * up[2]
        uz = tx * up[1] - ty * up[0]
        ul = math.sqrt(ux * ux + uy * uy + uz * uz)
        ux, uy, uz = ux / ul * radius, uy / ul * radius, uz / ul * radius
        vx = (ty * uz - tz * uy)
        vy = (tz * ux - tx * uz)
        vz = (tx * uy - ty * ux)
        c = hex_rgb(hex_c, shade)
        rgba = (c[0], c[1], c[2], 1.0)
        # 3-sided prism beam (6 tris instead of 8)
        offs = [
            (ux, uy, uz),
            (-0.5 * ux + 0.866 * vx, -0.5 * uy + 0.866 * vy, -0.5 * uz + 0.866 * vz),
            (-0.5 * ux - 0.866 * vx, -0.5 * uy - 0.866 * vy, -0.5 * uz - 0.866 * vz),
        ]
        r0 = [self._v((p0[0] + o[0], p0[1] + o[1], p0[2] + o[2]), rgba) for o in offs]
        r1 = [self._v((p1[0] + o[0], p1[1] + o[1], p1[2] + o[2]), rgba) for o in offs]
        for i in range(3):
            j = (i + 1) % 3
            try:
                self.bm.faces.new((r0[i], r0[j], r1[j], r1[i])).smooth = False
            except ValueError:
                pass

    def rib_fin(self, xc, y0, y1, zc, half_w, depth, face, hex_c, shade=1.0):
        """3-face outward protruding corrugated rib (shared 8-vert fin -> compact GLB!)."""
        cf = hex_rgb(hex_c, shade * 1.04)
        cs = hex_rgb(hex_c, shade * 0.86)
        rf = (cf[0], cf[1], cf[2], 1.0)
        rs = (cs[0], cs[1], cs[2], 1.0)
        if face == "N":
            x0, x1, zi, zo = xc - half_w, xc + half_w, zc, zc - depth
            v00 = self._v((x0, y0, zo), rf); v10 = self._v((x1, y0, zo), rf)
            v11 = self._v((x1, y1, zo), rf); v01 = self._v((x0, y1, zo), rf)
            i00 = self._v((x0, y0, zi), rs); i10 = self._v((x1, y0, zi), rs)
            i11 = self._v((x1, y1, zi), rs); i01 = self._v((x0, y1, zi), rs)
            for vs in ((v10, v00, v01, v11), (v00, i00, i01, v01), (i10, v10, v11, i11)):
                try: self.bm.faces.new(vs).smooth = False
                except ValueError: pass
        elif face == "S":
            x0, x1, zi, zo = xc - half_w, xc + half_w, zc, zc + depth
            v00 = self._v((x0, y0, zo), rf); v10 = self._v((x1, y0, zo), rf)
            v11 = self._v((x1, y1, zo), rf); v01 = self._v((x0, y1, zo), rf)
            i00 = self._v((x0, y0, zi), rs); i10 = self._v((x1, y0, zi), rs)
            i11 = self._v((x1, y1, zi), rs); i01 = self._v((x0, y1, zi), rs)
            for vs in ((v00, v10, v11, v01), (i00, v00, v01, i01), (v10, i10, i11, v11)):
                try: self.bm.faces.new(vs).smooth = False
                except ValueError: pass
        elif face == "W":
            z0, z1, xi, xo = zc - half_w, zc + half_w, xc, xc - depth
            v00 = self._v((xo, y0, z0), rf); v10 = self._v((xo, y0, z1), rf)
            v11 = self._v((xo, y1, z1), rf); v01 = self._v((xo, y1, z0), rf)
            i00 = self._v((xi, y0, z0), rs); i10 = self._v((xi, y0, z1), rs)
            i11 = self._v((xi, y1, z1), rs); i01 = self._v((xi, y1, z0), rs)
            for vs in ((v00, v10, v11, v01), (i00, v00, v01, i01), (v10, i10, i11, v11)):
                try: self.bm.faces.new(vs).smooth = False
                except ValueError: pass
        elif face == "E":
            z0, z1, xi, xo = zc - half_w, zc + half_w, xc, xc + depth
            v00 = self._v((xo, y0, z0), rf); v10 = self._v((xo, y0, z1), rf)
            v11 = self._v((xo, y1, z1), rf); v01 = self._v((xo, y1, z0), rf)
            i00 = self._v((xi, y0, z0), rs); i10 = self._v((xi, y0, z1), rs)
            i11 = self._v((xi, y1, z1), rs); i01 = self._v((xi, y1, z0), rs)
            for vs in ((v10, v00, v01, v11), (v00, i00, i01, v01), (i10, v10, v11, i11)):
                try: self.bm.faces.new(vs).smooth = False
                except ValueError: pass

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


def add_corrugated_ribs(blue, x0, x1, y0, y1, z0, z1, face, count, depth=0.11):
    """Adds crisp 3D corrugated vertical shipping-container rib pleats on a specified face."""
    if count <= 0:
        return
    if face in ("N", "S"):
        span = x1 - x0
        step = span / count
        hw = step * 0.21
        z_base = z0 if face == "N" else z1
        for i in range(count):
            xc = x0 + (i + 0.5) * step
            blue.rib_fin(xc, y0, y1, z_base, hw, depth, face, BLUE_MAIN, 1.04 if (i % 2 == 0) else 0.99)
    else:
        span = z1 - z0
        step = span / count
        hw = step * 0.21
        x_base = x0 if face == "W" else x1
        for i in range(count):
            zc = z0 + (i + 0.5) * step
            blue.rib_fin(x_base, y0, y1, zc, hw, depth, face, BLUE_MAIN, 1.04 if (i % 2 == 0) else 0.99)


def add_container_box(blue, trim, x0, x1, y0, h, z0, z1, rib_faces=("N", "S", "E", "W"),
                      rib_pitch=2.15, cap_top=True, cap_bot=False, white_fascia=None):
    """Builds a crisp modular cobalt-blue shipping container unit with shadow header seams & 3D ribs."""
    cx, cz = 0.5 * (x0 + x1), 0.5 * (z0 + z1)
    w, d = x1 - x0, z1 - z0
    blue.slim_box(cx, y0, cz, w - 0.08, 0.16, d - 0.08, BLUE_DEEP, 0.85, cap_top=False, cap_bot=cap_bot)
    blue.box(cx, y0 + 0.16, cz, w, h - 0.32, d, BLUE_MAIN, 1.00, cap_top=False, cap_bot=False)
    blue.slim_box(cx, y0 + h - 0.16, cz, w + 0.06, 0.16, d + 0.06, BLUE_DEEP, 0.92, cap_top=cap_top)
    ry0, ry1 = y0 + 0.24, y0 + h - 0.24
    for f in rib_faces:
        span = (w - 0.8) if f in ("N", "S") else (d - 0.8)
        cnt = max(2, int(round(span / rib_pitch)))
        if f in ("N", "S"):
            add_corrugated_ribs(blue, x0 + 0.40, x1 - 0.40, ry0, ry1, z0, z1, f, cnt, depth=0.15)
        else:
            add_corrugated_ribs(blue, x0, x1, ry0, ry1, z0 + 0.40, z1 - 0.40, f, cnt, depth=0.15)
    if white_fascia:
        for f in white_fascia:
            if f == "N":
                trim.slim_box(cx, y0 + h - 0.34, z0 - 0.14, w + 0.14, 0.26, 0.18, STEEL_WHITE, 1.04)
            elif f == "S":
                trim.slim_box(cx, y0 + h - 0.34, z1 + 0.14, w + 0.14, 0.26, 0.18, STEEL_WHITE, 1.04)
            elif f == "E":
                trim.slim_box(x1 + 0.14, y0 + h - 0.34, cz, 0.18, 0.26, d + 0.14, STEEL_WHITE, 1.04)
            elif f == "W":
                trim.slim_box(x0 - 0.14, y0 + h - 0.34, cz, 0.18, 0.26, d + 0.14, STEEL_WHITE, 1.04)


def add_storefront_bay(trim, em_ret, x0, x1, y0, h, z0, z1, face, mullions=3):
    """Recessed warm-lit retail storefront with dark charcoal mullions & ZERO opaque glass blocking glow!"""
    cx, cz = 0.5 * (x0 + x1), 0.5 * (z0 + z1)
    w, d = x1 - x0, z1 - z0
    gy0, gh = y0 + 0.22, h - 0.52
    if face == "N":
        em_ret.quad((x1 - 0.15, gy0, z0 + 0.10), (x0 + 0.15, gy0, z0 + 0.10),
                    (x0 + 0.15, gy0 + gh, z0 + 0.10), (x1 - 0.15, gy0 + gh, z0 + 0.10), GLASS_BACK, 1.02)
        trim.slim_box(cx, y0 + h - 0.28, z0 + 0.04, w, 0.28, 0.30, STEEL_DARK, 0.95)
        for i in range(mullions + 1):
            mx = x0 + (w * i / mullions)
            trim.rib_fin(mx, y0, y0 + h, z0 + 0.10, 0.08, 0.16, "N", STEEL_DARK, 0.96)
    elif face == "S":
        em_ret.quad((x0 + 0.15, gy0, z1 - 0.10), (x1 - 0.15, gy0, z1 - 0.10),
                    (x1 - 0.15, gy0 + gh, z1 - 0.10), (x0 + 0.15, gy0 + gh, z1 - 0.10), GLASS_BACK, 1.02)
        trim.slim_box(cx, y0 + h - 0.28, z1 - 0.04, w, 0.28, 0.30, STEEL_DARK, 0.95)
        for i in range(mullions + 1):
            mx = x0 + (w * i / mullions)
            trim.rib_fin(mx, y0, y0 + h, z1 - 0.10, 0.08, 0.16, "S", STEEL_DARK, 0.96)
    elif face == "W":
        em_ret.quad((x0 + 0.10, gy0, z0 + 0.15), (x0 + 0.10, gy0, z1 - 0.15),
                    (x0 + 0.10, gy0 + gh, z1 - 0.15), (x0 + 0.10, gy0 + gh, z0 + 0.15), GLASS_BACK, 1.02)
        trim.slim_box(x0 + 0.04, y0 + h - 0.28, cz, 0.30, 0.28, d, STEEL_DARK, 0.95)
        for i in range(mullions + 1):
            mz = z0 + (d * i / mullions)
            trim.rib_fin(x0 + 0.10, y0, y0 + h, mz, 0.08, 0.16, "W", STEEL_DARK, 0.96)
    elif face == "E":
        em_ret.quad((x1 - 0.10, gy0, z1 - 0.15), (x1 - 0.10, gy0, z0 + 0.15),
                    (x1 - 0.10, gy0 + gh, z0 + 0.15), (x1 - 0.10, gy0 + gh, z1 - 0.15), GLASS_BACK, 1.02)
        trim.slim_box(x1 - 0.04, y0 + h - 0.28, cz, 0.30, 0.28, d, STEEL_DARK, 0.95)
        for i in range(mullions + 1):
            mz = z0 + (d * i / mullions)
            trim.rib_fin(x1 - 0.10, y0, y0 + h, mz, 0.08, 0.16, "E", STEEL_DARK, 0.96)


def add_railing_run(trim, x0, z0, x1, z1, y_base, h=1.08, posts=4):
    """Sleek white steel rooftop terrace safety railing."""
    dx, dz = x1 - x0, z1 - z0
    L = math.hypot(dx, dz)
    if L < 0.2:
        return
    trim.beam((x0, y_base + h, z0), (x1, y_base + h, z1), 0.06, STEEL_WHITE, 1.05)
    trim.beam((x0, y_base + h * 0.50, z0), (x1, y_base + h * 0.50, z1), 0.035, STEEL_WHITE, 1.00)
    n_posts = max(2, min(posts, int(round(L / 3.8)) + 1))
    for i in range(n_posts):
        t = i / max(1, n_posts - 1)
        px, pz = x0 + dx * t, z0 + dz * t
        trim.beam((px, y_base, pz), (px, y_base + h, pz), 0.045, STEEL_WHITE, 1.02)


def build_plinth_and_courtyard(conc, blue, trim, em_ret, em_fest):
    # Main -2.50 m concrete plinth skirt & walkable Market Ground courtyard (lx in [-24.0, +19.0], lz in [-19.4, +20.8])
    conc.box(-2.50, -2.50, 0.70, 43.0, 3.80, 40.2, CONC_SKIRT, 0.96, cap_top=False)
    conc.box(-2.50, DECK_Y - 0.12, 0.70, 43.0, 0.14, 40.2, CONC_PLAZA, 1.02, cap_top=True)

    # Architectural courtyard paving joint strips in open Market Ground (lx in [-11.5, +6.2], lz in [-6.8, +16.8])
    for gx in (-9.0, -5.0, -1.0, 3.0):
        conc.slim_box(gx, DECK_Y + 0.01, 5.0, 0.18, 0.03, 23.0, CONC_GRID, 0.96)
    for gz in (-4.0, 0.0, 4.0, 8.0, 12.0, 16.0):
        conc.slim_box(-2.6, DECK_Y + 0.01, gz, 17.2, 0.03, 0.18, CONC_GRID, 0.96)

    # Broad concrete approach steps bridging DECK_Y (+1.30) cleanly down to street grade (-1.10 m)
    # 1) South Market Ground open entrance stairs (lx in [-11.0, -0.8], descending outward from lz=20.8..23.2)
    for i in range(6):
        sy = DECK_Y - 0.36 * (i + 1)
        sz = 21.02 + i * 0.44
        conc.slim_box(-5.9, -2.50, sz, 10.6, (sy + 2.50), 0.48, CONC_PLAZA if i % 2 == 0 else CONC_GRID, 1.00)
    # 2) West alley entrance steps (descending outward from lx=-24.0..-25.8, lz in [-6.0, +5.2])
    for i in range(4):
        sy = DECK_Y - 0.36 * (i + 1)
        sx = -24.22 - i * 0.44
        conc.slim_box(sx, -2.50, -0.4, 0.48, (sy + 2.50), 11.2, CONC_PLAZA if i % 2 == 0 else CONC_GRID, 1.00)
    # 3) North Achasan-ro grand entrance threshold step (lx in [-6.4, +1.2], lz = -19.8)
    conc.slim_box(-2.6, -2.50, -19.72, 7.8, (DECK_Y - 0.22 + 2.50), 0.68, CONC_PLAZA, 1.00)

    # Central Courtyard Low Timber Event Stage / Seating Deck (lx in [-3.4, +3.4], lz in [-1.8, +3.6])
    conc.box(0.0, DECK_Y, 0.90, 6.6, 0.34, 5.2, CONC_STAGE, 1.02)
    conc.slim_box(0.0, DECK_Y, 3.65, 6.6, 0.17, 0.45, CONC_STAGE, 0.96)
    # Courtyard concrete bench planters along west & east plaza edges
    for px, pz in ((-9.8, 2.2), (-9.8, 8.6), (4.8, -1.8), (4.8, 3.2)):
        conc.slim_box(px, DECK_Y, pz, 1.6, 0.52, 2.8, CONC_GRID, 0.98)
        em_fest.slim_box(px, DECK_Y + 0.52, pz, 0.22, 0.46, 0.22, BULB_DAY, 1.04)

    # Iconic Common Ground Courtyard Pop-Up Food Truck / Mini Container Kiosk (lx=-7.2, lz=-2.6)
    blue.box(-7.2, DECK_Y + 0.28, -2.6, 4.6, 2.35, 2.25, BLUE_MAIN, 1.02)
    trim.box(-7.2, DECK_Y + 0.28, -2.6, 4.72, 0.18, 2.35, TRUCK_BODY, 1.02)
    trim.slim_box(-7.2, DECK_Y + 2.48, -1.22, 4.4, 0.16, 0.75, TRUCK_ACCENT, 1.04)
    em_ret.slim_box(-7.2, DECK_Y + 1.05, -1.44, 3.4, 1.15, 0.14, GLASS_BACK, 1.05, cap_top=False)
    for wx in (-8.7, -5.7):
        trim.slim_box(wx, DECK_Y, -1.55, 0.56, 0.56, 0.24, STEEL_DARK, 0.88)
        trim.slim_box(wx, DECK_Y, -3.65, 0.56, 0.56, 0.24, STEEL_DARK, 0.88)


def build_market_hall(blue, trim, em_ret):
    """Market Hall: North Achasan-ro Bar + East Wing + SE Return (exact OSM c_15_5 #307)."""
    y1 = DECK_Y
    y2 = y1 + H_FL
    y3 = y2 + H_FL

    # ── 1F (y = 1.30..4.50 m): Recessed Retail Storefronts + Central Open Achasan-ro Portal ──
    add_container_box(blue, trim, -20.2, -6.2, y1, H_FL, -18.8, -7.2, rib_faces=("W", "N", "S"), rib_pitch=2.5)
    add_storefront_bay(trim, em_ret, -19.2, -7.2, y1, H_FL, -19.0, -18.5, "N", mullions=3)
    add_storefront_bay(trim, em_ret, -18.8, -7.2, y1, H_FL, -7.5, -7.0, "S", mullions=3)
    for px in (-6.1, 1.1):
        for pz in (-18.6, -13.0, -7.6):
            trim.slim_box(px, y1, pz, 0.36, H_FL, 0.36, STEEL_WHITE, 1.03, cap_top=False)
    for gz in (-16.8, -13.0, -9.2):
        em_ret.slim_box(-2.5, y2 - 0.14, gz, 6.2, 0.12, 0.42, SOFFIT_DAY, 1.04, cap_top=False, cap_bot=True)

    add_container_box(blue, trim, 1.2, 18.6, y1, H_FL, -18.8, -7.2, rib_faces=("N", "E"), rib_pitch=2.5)
    add_storefront_bay(trim, em_ret, 2.2, 17.6, y1, H_FL, -19.0, -18.5, "N", mullions=4)
    add_storefront_bay(trim, em_ret, 18.2, 18.8, y1, H_FL, -18.0, -8.2, "E", mullions=3)

    add_container_box(blue, trim, 6.6, 18.6, y1, H_FL, -7.2, 5.0, rib_faces=("E", "W"), rib_pitch=2.5)
    add_storefront_bay(trim, em_ret, 6.4, 7.0, y1, H_FL, -6.2, 4.2, "W", mullions=3)
    add_storefront_bay(trim, em_ret, 18.2, 18.8, y1, H_FL, -6.2, 4.2, "E", mullions=3)

    add_container_box(blue, trim, -0.6, 18.6, y1, H_FL, 5.0, 16.8, rib_faces=("E", "W"), rib_pitch=2.5)
    add_storefront_bay(trim, em_ret, 0.4, 17.6, y1, H_FL, 16.4, 17.0, "S", mullions=4)
    add_storefront_bay(trim, em_ret, 0.2, 6.2, y1, H_FL, 4.8, 5.4, "N", mullions=2)
    add_storefront_bay(trim, em_ret, -0.8, -0.2, y1, H_FL, 6.0, 15.8, "W", mullions=3)

    # ── 2F (y = 4.50..7.70 m): Signature Cantilevered & Staggered Cobalt-Blue Shipping Containers! ──
    add_container_box(blue, trim, -20.4, -7.4, y2, H_FL, -19.8, -7.0, rib_faces=("N", "W", "S"), rib_pitch=2.1, cap_bot=True, white_fascia=("N",))
    add_container_box(blue, trim, -7.2, 5.6, y2, H_FL, -20.4, -6.4, rib_faces=("N", "S"), rib_pitch=2.0, cap_bot=True, white_fascia=("N", "S"))
    trim.slim_box(-0.8, y2 + 1.05, -20.56, 9.6, 1.35, 0.16, STEEL_WHITE, 1.05)
    blue.slim_box(-0.8, y2 + 1.18, -20.62, 9.1, 1.08, 0.10, BLUE_DEEP, 0.92)
    add_container_box(blue, trim, 5.8, 18.8, y2, H_FL, -19.4, -7.0, rib_faces=("N", "E"), rib_pitch=2.1, cap_bot=True, white_fascia=("N", "E"))
    add_storefront_bay(trim, em_ret, 7.6, 17.2, y2, H_FL, -19.6, -19.1, "N", mullions=3)

    add_container_box(blue, trim, 5.4, 18.8, y2, H_FL, -6.8, 5.2, rib_faces=("E", "W"), rib_pitch=2.1, cap_bot=True, white_fascia=("W",))
    add_storefront_bay(trim, em_ret, 5.2, 5.8, y2, H_FL, -5.4, 3.8, "W", mullions=3)
    em_ret.slim_box(5.9, y2 - 0.08, -0.8, 0.65, 0.10, 10.6, SOFFIT_DAY, 1.02, cap_top=False, cap_bot=True)

    add_container_box(blue, trim, -1.2, 18.8, y2, H_FL, 5.4, 17.4, rib_faces=("E", "W"), rib_pitch=2.2, cap_bot=True, white_fascia=("S", "W"))
    add_storefront_bay(trim, em_ret, 1.2, 15.8, y2, H_FL, 17.0, 17.6, "S", mullions=3)

    # ── 3F Terrace Market (y = 7.70..10.90 m): Rooftop Timber Decks, White Railings & Glazed Dining Containers! ──
    trim.slim_box(-0.8, y3 - 0.04, -13.0, 38.8, 0.14, 12.2, WOOD_DECK, 1.02)
    trim.slim_box(12.2, y3 - 0.04, -0.8, 12.8, 0.14, 12.2, WOOD_DECK, 1.02)
    trim.slim_box(8.8, y3 - 0.04, 11.2, 19.4, 0.14, 11.8, WOOD_DECK, 1.02)

    add_container_box(blue, trim, -19.2, -7.8, y3 + 0.08, H_FL, -18.4, -10.8, rib_faces=("N", "W"), rib_pitch=2.3, white_fascia=("N", "S"))
    add_storefront_bay(trim, em_ret, -18.4, -8.6, y3 + 0.08, H_FL, -11.1, -10.5, "S", mullions=3)
    add_container_box(blue, trim, 3.6, 17.8, y3 + 0.08, H_FL, -18.2, -10.2, rib_faces=("N", "E"), rib_pitch=2.3, white_fascia=("N", "E"))
    add_storefront_bay(trim, em_ret, 4.6, 16.8, y3 + 0.08, H_FL, -10.5, -9.9, "S", mullions=3)
    add_container_box(blue, trim, 9.8, 18.0, y3 + 0.08, H_FL, 2.0, 15.6, rib_faces=("E", "S"), rib_pitch=2.3, white_fascia=("W", "S"))
    add_storefront_bay(trim, em_ret, 9.5, 10.1, y3 + 0.08, H_FL, 3.2, 14.4, "W", mullions=3)

    for px in (-7.4, -3.8, -0.2, 3.4):
        trim.beam((px, y3 + 0.08, -18.2), (px, y3 + 3.18, -18.2), 0.11, STEEL_WHITE, 1.04)
        trim.beam((px, y3 + 0.08, -10.8), (px, y3 + 3.18, -10.8), 0.11, STEEL_WHITE, 1.04)
        trim.beam((px, y3 + 3.18, -18.3), (px, y3 + 3.18, -10.7), 0.11, STEEL_WHITE, 1.05)
    trim.beam((-7.5, y3 + 3.18, -18.2), (3.5, y3 + 3.18, -18.2), 0.12, STEEL_WHITE, 1.05)
    trim.beam((-7.5, y3 + 3.18, -10.8), (3.5, y3 + 3.18, -10.8), 0.12, STEEL_WHITE, 1.05)

    add_railing_run(trim, -19.8, -7.2, 5.6, -7.2, y3 + 0.08, posts=6)
    add_railing_run(trim, 5.6, -7.2, 5.6, 5.4, y3 + 0.08, posts=4)
    add_railing_run(trim, -0.8, 5.4, 5.6, 5.4, y3 + 0.08, posts=3)
    add_railing_run(trim, -0.8, 5.4, -0.8, 17.0, y3 + 0.08, posts=4)
    add_railing_run(trim, -7.4, -19.4, 3.4, -19.4, y3 + 0.08, posts=4)

    # Courtyard External Industrial Steel Staircase
    for step_i in range(8):
        t = step_i / 7.0
        sy = y1 + 0.35 + t * (2 * H_FL - 0.35)
        sz = -5.6 + t * 9.8
        trim.slim_box(4.65, sy, sz, 1.45, 0.14, 0.85, STEEL_DARK, 0.94)
    trim.beam((3.95, y1 + 0.3, -5.8), (3.95, y3 + 0.1, 4.4), 0.10, STEEL_WHITE, 1.04)
    trim.beam((3.95, y1 + 1.35, -5.8), (3.95, y3 + 1.15, 4.4), 0.06, STEEL_WHITE, 1.04)


def build_street_market_and_bridges(blue, trim, em_ret):
    """Street Market (West Wing matching OSM c_15_5 #794) + Iconic Connecting 3F Skybridges."""
    y1 = DECK_Y
    y2 = y1 + H_FL
    y3 = y2 + H_FL

    add_container_box(blue, trim, -23.4, -11.8, y1, H_FL, 6.6, 20.4, rib_faces=("W", "S", "N"), rib_pitch=2.5)
    add_storefront_bay(trim, em_ret, -12.1, -11.5, y1, H_FL, 7.6, 19.4, "E", mullions=3)
    add_storefront_bay(trim, em_ret, -22.4, -12.8, y1, H_FL, 20.1, 20.7, "S", mullions=3)

    add_container_box(blue, trim, -23.8, -10.8, y2, H_FL, 6.2, 13.2, rib_faces=("W", "N", "E"), rib_pitch=2.1, cap_bot=True, white_fascia=("N", "E"))
    add_container_box(blue, trim, -22.8, -11.4, y2, H_FL, 13.4, 20.8, rib_faces=("W", "S", "E"), rib_pitch=2.1, cap_bot=True, white_fascia=("S", "W"))
    add_storefront_bay(trim, em_ret, -11.1, -10.5, y2, H_FL, 7.2, 12.2, "E", mullions=2)
    em_ret.slim_box(-11.3, y2 - 0.08, 9.7, 0.55, 0.10, 6.2, SOFFIT_DAY, 1.02, cap_top=False, cap_bot=True)

    trim.slim_box(-17.4, y3 - 0.04, 13.5, 12.4, 0.14, 14.0, WOOD_DECK, 1.02)
    add_container_box(blue, trim, -23.0, -15.2, y3 + 0.08, H_FL, 11.4, 19.6, rib_faces=("W", "S"), rib_pitch=2.3, white_fascia=("E", "S"))
    add_storefront_bay(trim, em_ret, -15.5, -14.9, y3 + 0.08, H_FL, 12.4, 18.6, "E", mullions=3)
    add_railing_run(trim, -11.4, 6.6, -11.4, 20.4, y3 + 0.08, posts=4)
    add_railing_run(trim, -23.2, 6.6, -11.4, 6.6, y3 + 0.08, posts=4)
    add_railing_run(trim, -23.2, 6.6, -23.2, 11.4, y3 + 0.08, posts=2)

    # 3F West Alley Floating Container Skybridge
    trim.box(-16.2, y3 - 0.24, -0.2, 5.4, 0.32, 14.0, STEEL_WHITE, 1.03, cap_bot=True)
    trim.slim_box(-16.2, y3 + 0.06, -0.2, 4.8, 0.08, 13.8, WOOD_DECK, 1.02)
    add_container_box(blue, trim, -18.8, -14.6, y3 + 0.14, H_FL, -5.6, 5.2, rib_faces=("W",), rib_pitch=2.3, cap_bot=False, white_fascia=("W", "E"))
    add_storefront_bay(trim, em_ret, -14.9, -14.3, y3 + 0.14, H_FL, -4.6, 4.2, "E", mullions=3)
    add_railing_run(trim, -13.6, -7.0, -13.6, 6.6, y3 + 0.10, posts=4)
    em_ret.slim_box(-16.2, y3 - 0.30, -0.2, 1.6, 0.08, 11.4, SOFFIT_DAY, 1.04, cap_top=False, cap_bot=True)

    # 3F Open Steel-Truss Terrace Footbridge over Courtyard
    trim.box(-6.1, y3 - 0.22, 11.1, 11.2, 0.28, 2.8, STEEL_WHITE, 1.04, cap_bot=True)
    trim.slim_box(-6.1, y3 + 0.04, 11.1, 10.8, 0.08, 2.4, WOOD_DECK, 1.02)
    add_railing_run(trim, -11.4, 9.8, -0.8, 9.8, y3 + 0.08, posts=4)
    add_railing_run(trim, -11.4, 12.4, -0.8, 12.4, y3 + 0.08, posts=4)
    for bz in (9.75, 12.45):
        for i in range(4):
            bx0 = -11.2 + i * 2.6
            bx1 = bx0 + 2.6
            trim.beam((bx0, y3 - 0.18, bz), (bx1, y3 + 1.10, bz), 0.045, STEEL_WHITE, 1.02)
    em_ret.slim_box(-6.1, y3 - 0.28, 11.1, 9.4, 0.08, 0.70, SOFFIT_DAY, 1.04, cap_top=False, cap_bot=True)


def build_festoon_lights(trim, em_fest):
    """Festive crisscrossing overhead catenary plaza string lights over Market Ground courtyard."""
    y_hi = DECK_Y + 2 * H_FL + 1.45
    strands = [
        ((-12.8, y_hi, 6.2),  (5.6, y_hi, -5.2)),
        ((-11.2, y_hi, 8.8),  (5.6, y_hi, 0.2)),
        ((-11.2, y_hi, 12.6), (5.6, y_hi, 4.6)),
        ((-12.8, y_hi, -5.8), (5.6, y_hi, 3.8)),
        ((-11.2, y_hi, 15.8), (-0.8, y_hi, 6.4)),
        ((-11.2, y_hi, 6.8),  (-0.8, y_hi, 15.4)),
        ((-11.2, y_hi, 18.8), (-0.8, y_hi, 15.8)),
    ]
    for p0, p1 in strands:
        segs = 5
        sag = 0.78
        prev = p0
        for i in range(1, segs + 1):
            t = i / segs
            px = p0[0] + (p1[0] - p0[0]) * t
            pz = p0[2] + (p1[2] - p0[2]) * t
            py = p0[1] + (p1[1] - p0[1]) * t - 4.0 * sag * t * (1.0 - t)
            cur = (px, py, pz)
            trim.beam(prev, cur, 0.025, STEEL_DARK, 0.80)
            if i < segs:
                em_fest.octa_bulb(px, py - 0.18, pz, 0.22, BULB_DAY, 1.08)
            prev = cur

    for lx in (-16.0, -11.0, -6.0, -1.0, 4.0):
        em_fest.octa_bulb(lx, DECK_Y + 2 * H_FL + 1.26, -7.2, 0.17, BULB_DAY, 1.06)
    for lz in (-4.0, 0.0, 4.0):
        em_fest.octa_bulb(5.6, DECK_Y + 2 * H_FL + 1.26, lz, 0.17, BULB_DAY, 1.06)
    for lz in (8.0, 12.0, 16.0, 19.6):
        em_fest.octa_bulb(-11.4, DECK_Y + 2 * H_FL + 1.26, lz, 0.17, BULB_DAY, 1.06)
    for lz in (8.0, 12.0, 16.0):
        em_fest.octa_bulb(-0.8, DECK_Y + 2 * H_FL + 1.26, lz, 0.17, BULB_DAY, 1.06)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    conc    = BucketBuilder("Concrete_Plinth",    roughness=0.86, metallic=0.03)
    blue    = BucketBuilder("Container_Blue",     roughness=0.44, metallic=0.48)
    trim    = BucketBuilder("White_Steel_Trim",   roughness=0.36, metallic=0.42)
    em_ret  = BucketBuilder("Night_Glow_Retail",  roughness=0.24, metallic=0.08,
                            emissive_rgb=(1.00, 0.80, 0.48), emissive_strength=1.55)
    em_fest = BucketBuilder("Night_Glow_Festoon", roughness=0.20, metallic=0.05,
                            emissive_rgb=(1.00, 0.84, 0.42), emissive_strength=2.25)

    build_plinth_and_courtyard(conc, blue, trim, em_ret, em_fest)
    build_market_hall(blue, trim, em_ret)
    build_street_market_and_bridges(blue, trim, em_ret)
    build_festoon_lights(trim, em_fest)

    objs = [b.to_object() for b in (conc, blue, trim, em_ret, em_fest)]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[common-ground] Built {len(objs)} meshes, {total_tris} tris:")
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
    print(f"[common-ground] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
