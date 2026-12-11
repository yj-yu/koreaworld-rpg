"""
scripts/blender/gen_a44_changdong61.py -- Blender 4.0.2 Headless Hero Landmark Generator (MIT License)

A44 Dobong-gu Platform Changdong 61 (도봉구 플랫폼창동61, 37.654170, 127.048555)
Iconic 61-shipping-container music, performance & cultural complex at Changdong Station East Plaza.
Zero-JS GLB Hero Asset (`public/models/heroes/platform-changdong61.glb`) loaded via A25 GLTFLoader (`+0 B JS`).

Architecture (local Three.js frame rotated by ry = +0.22492 rad matching exact OSM cluster
c_12_-20 #138..#143; clears neighbor #21 by >= +1.5 m, #145/#146 by >= +5.8 m, and all roads by >= +46 m):
  - Concrete Festival Plaza & Retaining Skirt (y = -3.40..+1.35 m):
      Deep -3.40 m concrete retaining skirt absorbs the 25.62..29.80 m HDEM grade with zero floating
      edges and zero terrain bleed; open central festival courtyard with timber performance deck,
      stepped amphitheater seating bleachers, and broad concrete access stairs.
  - 61 Stacked Corrugated Shipping Containers in Cantilevered L/U Courtyard Composition (y = +1.35..+11.2 m):
      * West Anchor -- Red Box Live Performance Hall: stacked crimson-red 3-story corrugated shipping
        containers with bold cantilevered 2F/3F overhanging modules.
      * North Spine -- Music Gallery & Studio Wing: bold cobalt-blue, ochre-yellow, and matte-charcoal
        cantilevered container volumes with real outward-protruding corrugated steel ribs.
      * East Wing -- Rehearsal Studios & Cultural Cafe: rhythmic 2F/3F overhanging red, yellow, and
        charcoal containers framing the central courtyard and outdoor terrace.
  - Exterior Steel Staircases, Upper-Deck Railings & Rooftop Performance Stage Canopy:
      Matte-charcoal steel zig-zag external stairs ascending to 2F/3F decks, elevated courtyard
      catwalk bridge, sleek steel-and-glass upper-deck balustrades, and an architectural steel-truss
      rooftop stage canopy over the 3F performance terrace.
  - Evening Festival Illumination (A25 TOD: 0 noon, 0.55x sunset, 1.0x night):
      Warm glowing glass music studios, Red Box lobby glazing, cafe storefronts, and cantilevered
      soffit coves (`Night_Glow_Studio`), paired with crisscrossing overhead courtyard & rooftop
      festival catenary string lights (`Night_Glow_Festival`). Zero daytime leak.

5 merged PBR meshes (5 Draw Calls total, zero embedded textures, vertex-colored COLOR_0):
  1. Concrete_Plaza      (roughness 0.86, metallic 0.03, non-emissive)
  2. Containers_Color    (roughness 0.44, metallic 0.44, non-emissive)
  3. Steel_Stairs_Canopy (roughness 0.36, metallic 0.52, non-emissive)
  4. Night_Glow_Studio   (roughness 0.24, metallic 0.06, warm studio & lobby glow, TOD-modulated)
  5. Night_Glow_Festival (roughness 0.20, metallic 0.04, festive courtyard string lights, TOD-modulated)

Usage:
  /usr/bin/blender --background --python-exit-code 1 --python scripts/blender/gen_a44_changdong61.py
"""
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "platform-changdong61.glb")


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


# Curated Platform Changdong 61 Palette
CONC_SKIRT    = 0x62666c  # Deep -3.4 m concrete plaza foundation skirt
CONC_PLAZA    = 0xb9bec4  # Open festival courtyard architectural concrete paving
CONC_STEP     = 0x91969d  # Courtyard steps, bleacher risers & perimeter curb
WOOD_STAGE    = 0x9a7148  # Warm cedar timber courtyard stage & 2F/3F deck slats

CONT_CRIMSON  = 0xc9312b  # Signature Red Box crimson-red shipping containers
CONT_COBALT   = 0x1e5ab3  # Vivid cobalt-blue studio & gallery containers
CONT_OCHRE    = 0xe0a022  # Bold ochre-yellow cantilevered accent containers
CONT_CHARCOAL = 0x2f353e  # Matte charcoal industrial shipping containers

STEEL_DARK    = 0x262c34  # Exterior staircases, structural H-frames & stage canopy trusses
STEEL_GALV    = 0xadb5bf  # Galvanized stair treads, railing posts & canopy ribs
GLASS_RAIL    = 0x6c8094  # Tinted upper-deck glass railing panels
STUDIO_DAY    = 0x2a3747  # Recessed cool-slate studio glass by day (glows warm at night)
SOFFIT_DAY    = 0xe2e5ea  # Matte off-white soffit strip by day (warm cove wash at night)
BULB_DAY      = 0xf5efe0  # Warm ivory festival bulb by day (golden glow at night)

SKIRT_Y = -3.40
DECK_Y  = 1.35  # Clears max HDEM (+1.16 m rel. to 28.64 m origin)
H_CONT  = 3.05  # High-cube shipping container story height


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

    def slim_box(self, cx, y0, cz, w, h, d, hex_c, shade=1.0, cap_top=True, cap_bot=False):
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
        vx = ty * uz - tz * uy
        vy = tz * ux - tx * uz
        vz = tx * uy - ty * ux
        c = hex_rgb(hex_c, shade)
        rgba = (c[0], c[1], c[2], 1.0)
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

    def rib_fin(self, xc, y0, y1, zc, half_w, depth, face, hex_c, shade=1.0):
        cf = hex_rgb(hex_c, shade * 1.05)
        cs = hex_rgb(hex_c, shade * 0.84)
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
            v00 = self._v((xo, y0, z1), rf); v10 = self._v((xo, y0, z0), rf)
            v11 = self._v((xo, y1, z0), rf); v01 = self._v((xo, y1, z1), rf)
            i00 = self._v((xi, y0, z1), rs); i10 = self._v((xi, y0, z0), rs)
            i11 = self._v((xi, y1, z0), rs); i01 = self._v((xi, y1, z1), rs)
            for vs in ((v00, v10, v11, v01), (i00, v00, v01, i01), (v10, i10, i11, v11)):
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


def add_container_module(cont, steel, em_studio, cx, y0, cz, w, d, h, color_hex, rib_faces="", glass_faces="", cap_bot=False):
    """Build a crisp corrugated steel shipping container block with ribs and optional glazing."""
    cont.slim_box(cx, y0, cz, w, h, d, color_hex, 1.00, cap_top=True, cap_bot=cap_bot)
    # Corrugated vertical steel ribs on specified faces (compact 2.5 m stride for <155 KiB budget)
    for f in rib_faces:
        if f in ("N", "S"):
            zc = cz - d * 0.5 if f == "N" else cz + d * 0.5
            n_ribs = max(2, int(round(w / 2.65)))
            for i in range(1, n_ribs):
                rx = cx - w * 0.5 + w * i / n_ribs
                cont.rib_fin(rx, y0 + 0.25, y0 + h - 0.25, zc, 0.14, 0.13, f, color_hex, 1.02)
        elif f in ("E", "W"):
            xc = cx + w * 0.5 if f == "E" else cx - w * 0.5
            n_ribs = max(2, int(round(d / 2.65)))
            for i in range(1, n_ribs):
                rz = cz - d * 0.5 + d * i / n_ribs
                cont.rib_fin(xc, y0 + 0.25, y0 + h - 0.25, rz, 0.14, 0.13, f, color_hex, 1.00)
    # Recessed studio/storefront glazing with dark vertical mullions (zero opaque glass in front!)
    for f in glass_faces:
        wy0, wy1 = y0 + 0.30, y0 + h - 0.32
        if f == "S":
            zf = cz + d * 0.5 + 0.06
            em_studio.quad((cx - w * 0.42, wy0, zf), (cx + w * 0.42, wy0, zf),
                           (cx + w * 0.42, wy1, zf), (cx - w * 0.42, wy1, zf), STUDIO_DAY, 1.02)
            steel.rib_fin(cx, wy0, wy1, zf, 0.08, 0.14, "S", STEEL_DARK, 0.95)
        elif f == "N":
            zf = cz - d * 0.5 - 0.06
            em_studio.quad((cx + w * 0.42, wy0, zf), (cx - w * 0.42, wy0, zf),
                           (cx - w * 0.42, wy1, zf), (cx + w * 0.42, wy1, zf), STUDIO_DAY, 0.96)
            steel.rib_fin(cx, wy0, wy1, zf, 0.08, 0.14, "N", STEEL_DARK, 0.94)
        elif f == "E":
            xf = cx + w * 0.5 + 0.06
            em_studio.quad((xf, wy0, cz + d * 0.42), (xf, wy0, cz - d * 0.42),
                           (xf, wy1, cz - d * 0.42), (xf, wy1, cz + d * 0.42), STUDIO_DAY, 1.00)
            steel.rib_fin(xf, wy0, wy1, cz, 0.08, 0.14, "E", STEEL_DARK, 0.95)
        elif f == "W":
            xf = cx - w * 0.5 - 0.06
            em_studio.quad((xf, wy0, cz - d * 0.42), (xf, wy0, cz + d * 0.42),
                           (xf, wy1, cz + d * 0.42), (xf, wy1, cz - d * 0.42), STUDIO_DAY, 0.97)
            steel.rib_fin(xf, wy0, wy1, cz, 0.08, 0.14, "W", STEEL_DARK, 0.94)


def build_plaza_and_courtyard(plaza):
    """Deep -3.4 m concrete foundation skirt, walkable festival plaza, timber stage & stepped bleachers."""
    # Main plaza pad (lx in [-31.0, +31.0], lz in [-13.6, +12.4] -- clears #21 at lz >= +14.1 by >= +1.7 m!)
    plaza.slim_box(0.0, SKIRT_Y, -0.6, 62.0, DECK_Y - SKIRT_Y, 26.0, CONC_SKIRT, 0.96, cap_top=True)
    plaza.slim_box(0.0, DECK_Y - 0.14, -0.6, 62.4, 0.16, 26.4, CONC_PLAZA, 1.03, cap_top=True)

    # Broad entrance steps on the open south festival plaza (+Z, east of #21: lx in [+2.0, +16.0]) and west station side (-X)
    for i in range(3):
        sy = DECK_Y - 0.48 * (i + 1)
        plaza.slim_box(8.5, SKIRT_Y, 12.6 + 0.60 * (i + 1), 16.0 + i * 0.8, sy - SKIRT_Y, 0.65, CONC_STEP if i % 2 else CONC_PLAZA, 1.00)
        plaza.slim_box(-31.2 - 0.60 * (i + 1), SKIRT_Y, 0.0, 0.65, sy - SKIRT_Y, 14.0 + i * 0.8, CONC_STEP if i % 2 else CONC_PLAZA, 0.98)

    # Central Open Courtyard Timber Performance Stage Deck & Stepped Bleachers (lx in [-6, +10], lz in [-1, +10])
    plaza.slim_box(2.0, DECK_Y, 1.5, 11.6, 0.48, 6.2, WOOD_STAGE, 1.04, cap_top=True)
    for si in range(3):
        plaza.slim_box(2.0, DECK_Y, 6.8 + si * 1.15, 11.0, 0.36 * (si + 1), 1.05, WOOD_STAGE if si % 2 == 0 else CONC_STEP, 1.00)


def build_containers(cont, steel, em_studio):
    """61 stacked corrugated shipping containers arranged in the cantilevered L/U courtyard composition."""
    y1 = DECK_Y
    y2 = y1 + H_CONT
    y3 = y2 + H_CONT

    # WEST ANCHOR: Iconic Red Box Live Performance Hall (crimson red, 3-story + cantilever)
    add_container_module(cont, steel, em_studio, -20.6, y1, -0.5, 18.4, 20.6, H_CONT * 2.0, CONT_CRIMSON, rib_faces="WN", glass_faces="ES")
    add_container_module(cont, steel, em_studio, -10.8, y1, 6.2, 6.4, 7.6, H_CONT, CONT_CHARCOAL, rib_faces="S", glass_faces="E")
    add_container_module(cont, steel, em_studio, -10.2, y2, -4.6, 12.2, 6.2, H_CONT, CONT_OCHRE, rib_faces="NS", glass_faces="E", cap_bot=True)
    add_container_module(cont, steel, em_studio, -20.2, y3, 1.4, 16.8, 15.6, H_CONT, CONT_CRIMSON, rib_faces="WSE", glass_faces="S", cap_bot=True)
    add_container_module(cont, steel, em_studio, -22.8, y3, -8.8, 12.4, 5.4, H_CONT, CONT_COBALT, rib_faces="WN", glass_faces="E")

    # NORTH SPINE: Gallery & Studio Wing (cobalt blue, ochre yellow, matte charcoal)
    add_container_module(cont, steel, em_studio, -3.2, y1, -9.0, 12.4, 6.2, H_CONT, CONT_COBALT, rib_faces="N", glass_faces="S")
    add_container_module(cont, steel, em_studio, 9.8, y1, -9.0, 12.4, 6.2, H_CONT, CONT_CHARCOAL, rib_faces="N", glass_faces="S")
    add_container_module(cont, steel, em_studio, 1.8, y2, -8.0, 14.0, 6.8, H_CONT, CONT_COBALT, rib_faces="NS", glass_faces="S", cap_bot=True)
    add_container_module(cont, steel, em_studio, 13.8, y2, -7.2, 11.4, 7.4, H_CONT, CONT_OCHRE, rib_faces="NSE", glass_faces="S", cap_bot=True)
    add_container_module(cont, steel, em_studio, -1.5, y3, -8.8, 12.2, 5.8, H_CONT, CONT_CHARCOAL, rib_faces="N", glass_faces="S")
    add_container_module(cont, steel, em_studio, 11.2, y3, -8.4, 12.0, 6.2, H_CONT, CONT_CRIMSON, rib_faces="NS", glass_faces="S", cap_bot=True)

    # EAST WING: Music Rehearsal Studios & Cultural Cafe (crimson, ochre, cobalt, charcoal)
    add_container_module(cont, steel, em_studio, 23.2, y1, -6.4, 12.6, 10.2, H_CONT, CONT_OCHRE, rib_faces="EN", glass_faces="W")
    add_container_module(cont, steel, em_studio, 23.2, y1, 4.6, 12.6, 10.6, H_CONT, CONT_CRIMSON, rib_faces="ES", glass_faces="WS")
    add_container_module(cont, steel, em_studio, 22.0, y2, -4.8, 14.4, 9.4, H_CONT, CONT_CHARCOAL, rib_faces="E", glass_faces="W", cap_bot=True)
    add_container_module(cont, steel, em_studio, 23.8, y2, 6.2, 13.2, 10.4, H_CONT, CONT_COBALT, rib_faces="ES", glass_faces="WS", cap_bot=True)
    add_container_module(cont, steel, em_studio, 22.6, y3, 2.2, 13.6, 12.0, H_CONT, CONT_OCHRE, rib_faces="ESN", glass_faces="WS", cap_bot=True)

    # Crisp exterior structural corner steel framing columns on primary silhouette corners
    for px, pz, ph in (
        (-29.7, 9.8, H_CONT * 2), (-29.7, -10.8, H_CONT * 3), (-11.5, 9.8, H_CONT * 3),
        (29.5, 9.9, H_CONT * 2), (29.5, -11.5, H_CONT * 2), (16.9, 9.9, H_CONT * 3),
    ):
        steel.slim_box(px, y1, pz, 0.34, ph, 0.34, STEEL_DARK, 0.96, cap_top=False)

    # Warm soffit night cove strips tucked cleanly under cantilevered 2F/3F overhangs
    em_studio.quad((-15.0, y2 - 0.08, -2.5), (-5.4, y2 - 0.08, -2.5), (-5.4, y2 - 0.08, -6.7), (-15.0, y2 - 0.08, -6.7), SOFFIT_DAY, 1.04)
    em_studio.quad((9.2, y2 - 0.08, -3.5), (18.4, y2 - 0.08, -3.5), (18.4, y2 - 0.08, -5.7), (9.2, y2 - 0.08, -5.7), SOFFIT_DAY, 1.04)
    em_studio.quad((17.5, y3 - 0.08, 7.8), (27.7, y3 - 0.08, 7.8), (27.7, y3 - 0.08, 4.6), (17.5, y3 - 0.08, 4.6), SOFFIT_DAY, 1.04)


def build_stairs_railings_and_canopy(plaza, steel, em_fest):
    """Exterior steel staircases, elevated catwalk, upper-deck glass railings, rooftop stage canopy & festival lights."""
    y1 = DECK_Y
    y2 = y1 + H_CONT
    y3 = y2 + H_CONT
    y4 = y3 + H_CONT

    # Elevated 2F Timber Terrace Deck & Catwalk Bridge along Courtyard Perimeter
    plaza.slim_box(2.8, y2 - 0.16, -3.0, 27.6, 0.22, 3.4, WOOD_STAGE, 1.02, cap_top=True, cap_bot=True)
    plaza.slim_box(14.8, y2 - 0.16, 4.2, 3.4, 0.22, 11.4, WOOD_STAGE, 1.02, cap_top=True, cap_bot=True)
    for cx in (-8.0, 0.0, 8.0, 14.8):
        steel.slim_box(cx, y1, -1.6, 0.28, H_CONT, 0.28, STEEL_DARK, 0.96, cap_top=False)
    for cz in (2.0, 8.5):
        steel.slim_box(13.4, y1, cz, 0.28, H_CONT, 0.28, STEEL_DARK, 0.96, cap_top=False)

    # Exterior Steel Zig-Zag Staircases (Courtyard West: 1F->2F, Courtyard East: 2F->3F)
    steel.beam((-7.5, y1, 4.8), (-7.5, y2, -1.6), 0.16, STEEL_DARK, 0.96)
    steel.beam((-5.9, y1, 4.8), (-5.9, y2, -1.6), 0.16, STEEL_DARK, 0.96)
    steel.beam((-7.5, y1 + 1.05, 4.8), (-7.5, y2 + 1.05, -1.6), 0.06, STEEL_GALV, 1.04)
    steel.beam((-5.9, y1 + 1.05, 4.8), (-5.9, y2 + 1.05, -1.6), 0.06, STEEL_GALV, 1.04)
    for si in range(7):
        t = (si + 0.5) / 7.0
        steel.slim_box(-6.7, y1 + t * H_CONT, 4.8 - t * 6.4, 1.55, 0.10, 0.70, STEEL_GALV, 1.02)

    steel.beam((14.0, y2, 8.8), (14.0, y3, 1.8), 0.16, STEEL_DARK, 0.96)
    steel.beam((15.6, y2, 8.8), (15.6, y3, 1.8), 0.16, STEEL_DARK, 0.96)
    steel.beam((14.0, y2 + 1.05, 8.8), (14.0, y3 + 1.05, 1.8), 0.06, STEEL_GALV, 1.04)
    steel.beam((15.6, y2 + 1.05, 8.8), (15.6, y3 + 1.05, 1.8), 0.06, STEEL_GALV, 1.04)
    for si in range(7):
        t = (si + 0.5) / 7.0
        steel.slim_box(14.8, y2 + t * H_CONT, 8.8 - t * 7.0, 1.55, 0.10, 0.76, STEEL_GALV, 1.02)

    # Upper-Deck Glass & Steel Railings (2F catwalk & 3F rooftop terrace)
    def railing(p0, p1, y_base):
        dx, dz = p1[0] - p0[0], p1[1] - p0[1]
        L = math.hypot(dx, dz)
        n_posts = max(2, int(round(L / 4.8)))
        steel.beam((p0[0], y_base + 1.12, p0[1]), (p1[0], y_base + 1.12, p1[1]), 0.06, STEEL_GALV, 1.06)
        steel.quad((p0[0], y_base + 0.18, p0[1]), (p1[0], y_base + 0.18, p1[1]),
                   (p1[0], y_base + 1.04, p1[1]), (p0[0], y_base + 1.04, p0[1]), GLASS_RAIL, 1.02)
        for i in range(n_posts + 1):
            t = i / n_posts
            px, pz = p0[0] + dx * t, p0[1] + dz * t
            steel.slim_box(px, y_base, pz, 0.10, 1.14, 0.10, STEEL_DARK, 0.96, cap_top=False)

    railing((-5.4, -1.35), (13.2, -1.35), y2)
    railing((13.2, -1.35), (13.2, 9.6), y2)
    plaza.slim_box(-20.2, y4 - 0.10, 1.4, 15.6, 0.14, 14.4, WOOD_STAGE, 1.04, cap_top=True)
    railing((-28.0, 8.8), (-12.4, 8.8), y4)
    railing((-12.4, 8.8), (-12.4, -5.8), y4)
    railing((16.0, 8.0), (29.0, 8.0), y4)

    # Rooftop Open-Air Performance Stage Steel-Truss Canopy (crowning Red Box 3F terrace)
    can_y = y4 + 3.05
    for sx in (-27.4, -13.0):
        for sz in (-4.8, 7.6):
            steel.slim_box(sx, y4, sz, 0.34, 3.15, 0.34, STEEL_DARK, 0.98, cap_top=False)
    steel.slim_box(-20.2, can_y, 7.6, 15.2, 0.42, 0.36, STEEL_DARK, 1.02)
    steel.slim_box(-20.2, can_y, -4.8, 15.2, 0.42, 0.36, STEEL_DARK, 0.98)
    steel.slim_box(-27.4, can_y, 1.4, 0.36, 0.42, 12.8, STEEL_DARK, 1.00)
    steel.slim_box(-13.0, can_y, 1.4, 0.36, 0.42, 12.8, STEEL_DARK, 1.02)
    steel.slim_box(-20.2, can_y + 0.38, -0.8, 15.6, 0.24, 8.6, STEEL_DARK, 1.04, cap_bot=True)
    for rx in (-24.6, -20.2, -15.8):
        steel.slim_box(rx, can_y + 0.14, 5.4, 0.18, 0.26, 4.4, STEEL_GALV, 1.04)
    em_fest.slim_box(-20.2, can_y - 0.10, 7.4, 13.2, 0.22, 0.22, BULB_DAY, 1.08)

    # Crisscrossing Courtyard Evening Festival Catenary String Lights (zero day leak!)
    strands = [
        ((-12.0, y3 + 0.4, -3.5), (15.6, y3 + 0.4, 4.5)),
        ((-12.0, y3 + 0.4, 5.2),  (15.6, y3 + 0.4, -3.2)),
        ((-12.0, y3 + 0.4, 0.8),  (15.6, y3 + 0.4, 0.8)),
        ((-5.0,  y3 + 0.5, -5.8), (15.4, y3 + 0.5, 7.2)),
        ((9.5,   y3 + 0.5, -5.8), (-11.6, y3 + 0.5, 7.4)),
    ]
    for p0, p1 in strands:
        steel.beam(p0, p1, 0.03, STEEL_DARK, 0.90)
        n_bulbs = 6
        for bi in range(1, n_bulbs):
            t = bi / n_bulbs
            sag = 0.55 * 4.0 * t * (1.0 - t)
            bx = p0[0] + (p1[0] - p0[0]) * t
            by = p0[1] + (p1[1] - p0[1]) * t - sag
            bz = p0[2] + (p1[2] - p0[2]) * t
            em_fest.octa_bulb(bx, by, bz, 0.22, BULB_DAY, 1.08)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    plaza     = BucketBuilder("Concrete_Plaza",      roughness=0.86, metallic=0.03)
    cont      = BucketBuilder("Containers_Color",    roughness=0.44, metallic=0.44)
    steel     = BucketBuilder("Steel_Stairs_Canopy", roughness=0.36, metallic=0.52)
    em_studio = BucketBuilder("Night_Glow_Studio",   roughness=0.24, metallic=0.06,
                              emissive_rgb=(1.00, 0.78, 0.42), emissive_strength=1.75)
    em_fest   = BucketBuilder("Night_Glow_Festival", roughness=0.20, metallic=0.04,
                              emissive_rgb=(1.00, 0.86, 0.54), emissive_strength=2.10)

    build_plaza_and_courtyard(plaza)
    build_containers(cont, steel, em_studio)
    build_stairs_railings_and_canopy(plaza, steel, em_fest)

    objs = [b.to_object() for b in (plaza, cont, steel, em_studio, em_fest)]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[platform-changdong61] Built {len(objs)} meshes, {total_tris} tris:")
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
    print(f"[platform-changdong61] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
