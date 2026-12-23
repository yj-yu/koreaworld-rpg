"""
scripts/blender/gen_a57_lotte_hotel_jamsil.py -- Blender 4.3.2 headless (MIT License)

A57 Olympic-ro 240, Lotte Department Store Jamsil & Lotte Hotel World
(잠실 롯데백화점 & 롯데호텔월드, 37.511836, 127.099660, ry = +0.312 rad, h = 129 m)
Local +x points out of the hotel lobby, +z along the guest-room elevation towards the lake.
Retain the two original plinth outlines except the road-facing vertex of the southeast tip.
The covered drive replaces the former solid worker lot 21_12 #2. Adventure and the southern
mall keep their original worker buildings. See scripts/open-lotte-portico.mjs.

Evidence for the upper volume, bay counts and roof silhouettes (reference only):
  * © OpenStreetMap contributors, https://www.openstreetmap.org/way/606461831
    129 m, 30 levels, narrow 74 m hotel footprint. Non-statutory estimates for the fit
    to the game block. Do not align a displaced aerial roof directly to the ground.
  * Esri Wayback releases 13851 & 51127, z19, x447244..447248 y203130..203134.
  * https://blog.naver.com/mirtorymart/224463800216 (east elevation, podium & arcade)
    https://blog.naver.com/pos03115/224037755737 and https://blog.naver.com/hbhb14/224319539269
    (paired bays, six dark panels and seven branching ribs).
  * https://blog.naver.com/cjw0081/222099297735 and https://blog.naver.com/ncmen/224291759626
    (department store, day/night). https://blog.naver.com/questione/220984866273
    (southeast hotel canopy, older view). Original geometry,
    colours and lettering. Details hidden from view, glazing depths, light pattern,
    the west face and intermediate elevations are approximations.

6 PBR meshes (2 draws with game merging, no embedded textures, vertex-colored COLOR_0):
  1. Cream_Granite_Facade     (roughness 0.72, metallic 0.04, non-emissive)
  2. Champagne_Stone_Tower    (roughness 0.68, metallic 0.06, non-emissive)
  3. Bronze_Curtainwall_Glass (roughness 0.14, metallic 0.70, non-emissive)
  4. Dark_Granite_Plinth_Roof (roughness 0.78, metallic 0.05, non-emissive)
  5. Trim_Bronze_Metal        (roughness 0.30, metallic 0.78, non-emissive)
  6. Night_Glow_Hotel_Arcade  (roughness 0.22, metallic 0.06, individual rooms, arcade & crown lights)

Usage:
  /usr/bin/blender --background --python-exit-code 1 --python scripts/blender/gen_a57_lotte_hotel_jamsil.py
"""
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "lotte-hotel-jamsil.glb")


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


STONE = 0xe4e1dd
ASHLAR = 0xd3d0cc
IVORY = 0xf8f4ea
CHAMPAGNE = 0xb89d79
SABLE = 0x625858
BRONZE = 0x795f4b
GLASS = 0x344053
OBSIDIAN = 0x28313d
DARK = 0x27272e
DECK = 0x547c6a
LIGHT = 0xffebc4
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

    def box(self, cx, y0, cz, w, h, d, hex_c, shade=1.0, cap_top=True, cap_bot=False, yaw=0.0):
        hx, hz = w * 0.5, d * 0.5
        y1 = y0 + h
        c0 = hex_rgb(hex_c, shade * 0.94)
        c1 = hex_rgb(hex_c, shade * 1.04)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        cs, sn = math.cos(yaw), math.sin(yaw)

        def rot(dx, dz):
            return (cx + dx * cs + dz * sn, cz - dx * sn + dz * cs)

        p00 = rot(-hx, -hz)
        p10 = rot(hx, -hz)
        p11 = rot(hx, hz)
        p01 = rot(-hx, hz)
        b00 = self._v((p00[0], y0, p00[1]), r0)
        b10 = self._v((p10[0], y0, p10[1]), r0)
        b11 = self._v((p11[0], y0, p11[1]), r0)
        b01 = self._v((p01[0], y0, p01[1]), r0)
        t00 = self._v((p00[0], y1, p00[1]), r1)
        t10 = self._v((p10[0], y1, p10[1]), r1)
        t11 = self._v((p11[0], y1, p11[1]), r1)
        t01 = self._v((p01[0], y1, p01[1]), r1)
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

    def poly_prism(self, pts_xz, y0, h, hex_c, shade=1.0, cap_top=True, cap_bot=False):
        """Extrude CCW-or-CW 2D polygon [(x, z), ...] vertically from y0 to y0 + h with guaranteed outward normals."""
        # Signed area in (x, z): if area < 0, reverse so walking i -> i+1 has outward normal to the right in (x, -z)
        area2 = 0.0
        n = len(pts_xz)
        for i in range(n):
            x0, z0 = pts_xz[i]
            x1, z1 = pts_xz[(i + 1) % n]
            area2 += x0 * z1 - x1 * z0
        # In Blender coords (x, -z), signed area = -area2. We want CCW in Blender XY (+Z up), i.e., -area2 > 0 => area2 < 0.
        pts = list(pts_xz) if area2 < 0 else list(reversed(pts_xz))
        y1 = y0 + h
        c0 = hex_rgb(hex_c, shade * 0.94)
        c1 = hex_rgb(hex_c, shade * 1.04)
        r0, r1 = (c0[0], c0[1], c0[2], 1.0), (c1[0], c1[1], c1[2], 1.0)
        bot = [self._v((x, y0, z), r0) for (x, z) in pts]
        top = [self._v((x, y1, z), r1) for (x, z) in pts]
        for i in range(n):
            j = (i + 1) % n
            try:
                self.bm.faces.new((bot[i], bot[j], top[j], top[i])).smooth = False
            except ValueError:
                pass
        if cap_top:
            try:
                self.bm.faces.new(top).smooth = False
            except ValueError:
                pass
        if cap_bot:
            try:
                self.bm.faces.new(list(reversed(bot))).smooth = False
            except ValueError:
                pass

    def face(self, points, color, shade=1.0):
        rgba = (*hex_rgb(color, shade), 1.0)
        self.bm.faces.new([self._v(point, rgba) for point in points]).smooth = False

    def to_object(self):
        # Resolve the plane normal first so the concave south corner is ear-clipped.
        self.bm.normal_update()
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


def offset_poly(pts_xz, delta):
    """Simple miter offset of a 2D polygon in (x, z); delta > 0 expands outward."""
    n = len(pts_xz)
    area2 = sum(pts_xz[i][0] * pts_xz[(i + 1) % n][1] - pts_xz[(i + 1) % n][0] * pts_xz[i][1] for i in range(n))
    # Orient so area2 < 0 (CCW in Blender x,-z -> outward normal of edge (dx,dz) is (dz, -dx) normalized)
    pts = list(pts_xz) if area2 < 0 else list(reversed(pts_xz))
    out = []
    for i in range(n):
        p_prev = pts[(i - 1) % n]
        p_cur = pts[i]
        p_next = pts[(i + 1) % n]
        e1x, e1z = p_cur[0] - p_prev[0], p_cur[1] - p_prev[1]
        e2x, e2z = p_next[0] - p_cur[0], p_next[1] - p_cur[1]
        l1 = math.hypot(e1x, e1z) or 1.0
        l2 = math.hypot(e2x, e2z) or 1.0
        # Outward normals for area2 < 0 (CCW in Blender x,-z): (-dz, +dx) in (x, z)
        n1x, n1z = -e1z / l1, e1x / l1
        n2x, n2z = -e2z / l2, e2x / l2
        bx, bz = n1x + n2x, n1z + n2z
        bl = math.hypot(bx, bz)
        if bl < 1e-4:
            out.append((p_cur[0] + n1x * delta, p_cur[1] + n1z * delta))
        else:
            bx, bz = bx / bl, bz / bl
            denom = max(0.55, bx * n1x + bz * n1z)
            d = delta / denom
            out.append((p_cur[0] + bx * d, p_cur[1] + bz * d))
    return out


# Plinths in the original game coordinates. The raw chunk no longer contains either building.
DEPT_POLY = [
    (-58.6, -90.8),
    (-33.5, -90.8),
    (-16.0, -86.0),
    (1.0, -76.0),
    (15.5, -63.0),
    (27.0, -45.5),
    (34.2, -25.0),
    (34.2, 3.2),
    (-29.5, 3.0),
    (-58.4, -26.4),
]

# Keep the south corner outside the 5.2 m service road at the bend.
HOTEL_PODIUM_POLY = [
    (-28.4, 3.6),
    (25.2, 3.6),
    (55.8, 36.4),
    (55.8, 91.6),
    (37.5, 106.45),
    (7.2, 79.6),
    (3.2, 88.2),
    (-7.2, 82.8),
    (-9.2, 46.0),
    (-7.6, 24.5),
]


def edges(points):
    return zip(points, points[1:] + points[:1])


class Wall:
    """Distances along a clockwise (x,z) plan and out of its face, in metres."""

    def __init__(self, a, b):
        self.x, self.z = a
        dx, dz = b[0] - self.x, b[1] - self.z
        self.length = math.hypot(dx, dz)
        self.u, self.v = dx / self.length, dz / self.length
        self.angle = math.atan2(-dz, dx)

    def pt(self, s, y, depth=0):
        return self.x + self.u * s + self.v * depth, y, self.z + self.v * s - self.u * depth

    def panel(self, bucket, color, start, end, bottom, top, depth=0, shade=1.0):
        bucket.face([self.pt(s, y, depth) for s, y in
                     ((start, bottom), (start, top), (end, top), (end, bottom))], color, shade)

    def ledge(self, bucket, color, start, end, y, inner, outer, shade=1.0):
        bucket.face([self.pt(s, y, d) for s, d in
                     ((start, inner), (end, inner), (end, outer), (start, outer))], color, shade)

    def beam(self, bucket, color, mid, width, bottom, top, inner, outer, caps=True):
        a, b = mid - width / 2, mid + width / 2
        self.panel(bucket, color, a, b, bottom, top, outer)
        for s, d0, d1 in ((a, inner, outer), (b, outer, inner)):
            bucket.face([self.pt(s, y, d) for y, d in
                         ((bottom, d0), (top, d0), (top, d1), (bottom, d1))], color, .81)
        if inner > 0:
            self.panel(bucket, color, b, a, bottom, top, inner, .65)
        if caps:
            self.ledge(bucket, color, a, b, top, inner, outer, 1.05)
            self.ledge(bucket, color, a, b, bottom, outer, inner, .74)

    def strut(self, bucket, color, a, b, width, depth):
        x, y = a
        dx, dy = b[0] - x, b[1] - y
        k = width / (2 * math.hypot(dx, dy))
        p, q = k * dy, -k * dx
        bucket.face([self.pt(x + u, y + v, depth) for u, v in
                     ((-p, -q), (dx - p, dy - q), (dx + p, dy + q), (p, q))], color)


def rim(bucket, plan, y, height, thickness, color, overhang=0):
    """An actual parapet: open centre, with a narrow top and two reveals."""
    outer = offset_poly(plan, overhang)
    inner = offset_poly(plan, overhang - thickness)
    for (a, b), (p, q) in zip(edges(outer), edges(inner)):
        # offset_poly returns negative winding in (x,z).
        def v(point, up):
            return point[0], y + up, point[1]

        bucket.face([v(a, 0), v(b, 0), v(b, height), v(a, height)], color)
        bucket.face([v(p, 0), v(p, height), v(q, height), v(q, 0)], color, .72)
        bucket.face([v(a, height), v(b, height), v(q, height), v(p, height)], color, 1.06)
        if overhang:
            bucket.face([v(a, 0), v(p, 0), v(q, 0), v(b, 0)], color, .64)


def circular(cx, cz, radius, count=24):
    return [(cx + radius * math.cos(math.tau * i / count),
             cz + radius * math.sin(math.tau * i / count)) for i in range(count)]


def mark(bucket, color, x, z, y, width, depth):
    w, d = width / 2, depth / 2
    bucket.face([(x - w, y, z - d), (x - w, y, z + d),
                 (x + w, y, z + d), (x + w, y, z - d)], color)


def helipad(bucket, x, z, y, radius, sideways=False):
    outer = circular(x, z, radius, 32)
    inner = circular(x, z, radius * .917, 32)
    for (a, b), (c, d) in zip(edges(outer), edges(inner)):
        bucket.face([(u, y, v) for u, v in (b, a, c, d)], IVORY)
    for s in (-1, 1):
        side = radius * s * .346
        if sideways:
            mark(bucket, IVORY, x, z + side, y, 1.04 * radius, .20 * radius)
        else:
            mark(bucket, IVORY, x + side, z, y, .20 * radius, 1.04 * radius)
    w, d = (.18, .492) if sideways else (.492, .18)
    mark(bucket, IVORY, x, z, y, radius * w, radius * d)


def branch(wall, paint, centre, y, height, spread, depth):
    """One pale fan-shaped hotel spandrel, including the central blade."""
    for i in (-1, 0, 1):
        wall.strut(paint, IVORY, (centre + i * .275, y),
                   (centre + i * spread, y + height), .17, depth)


def entrance(w, mid, sill, head, mats, marquee=True):
    """A recessed pair of doors, glazing, metal stile, pull bars and two soffit lights."""
    glass, trim, glow, stone = mats
    lintel = sill + 3.44
    for k in (-1, 1):
        m = mid + k * .79
        w.panel(glass, 0x334657, m - .759, m + .759, sill, lintel, -.13)
        w.panel(glass, 0x496277, m - .759, m + .759, sill + 1.96, lintel, -.088)
        w.beam(trim, CHAMPAGNE, mid + k * 1.63, .17, sill - .25, head, -.27, .03, caps=False)
        w.panel(trim, BRONZE, m - .76, m + .76, sill, sill + .245, -.07)
        # Pull bars project only into the recess.
        u = mid + k * .17
        w.beam(trim, CHAMPAGNE, u, .052, sill + .68, sill + 1.99, -.04, .047)
        for h in (.76, 1.84):
            w.panel(trim, BRONZE, u - .037, u + .037, sill + h, sill + h + .068, .052)
            w.ledge(trim, BRONZE, u - .037, u + .037, sill + h + .068, -.147, .044)
        w.panel(glow, LIGHT, m - .685, m + .685, lintel + .18, lintel + .42, -.114)
        w.ledge(glow, LIGHT, m - .485, m + .485, lintel + .495, .41, .14)
    w.beam(trim, BRONZE, mid, .112, sill, head, -.28, .023, caps=False)
    w.beam(trim, CHAMPAGNE, mid, 3.13, lintel - .10, lintel + .075, -.21, .076)
    w.beam(stone, ASHLAR, mid, 3.44, sill - .41, sill, -.26, .102)
    w.panel(glass, GLASS, mid - 1.53, mid + 1.53, lintel + .05, head, -.151)
    if not marquee:
        return
    w.beam(trim, SABLE, mid, 3.97, lintel + .56, lintel + .87, -.28, .57)
    w.panel(trim, CHAMPAGNE, mid - 1.97, mid + 1.97, lintel + .70, lintel + .82, .617)


def lobby_glass(w, a, b, start, end, head, panes, mats):
    glass, trim, glow, _ = mats
    pitch = (b - a) / panes
    # Pair transoms in a single continuous bronze rail. The panes step
    # gently with the slope and a reveal closes the gap at the floor.
    def ramp(mat, color, low, high, d):
        mat.face([w.pt(u, y + h, d) for u, y, h in
                  ((a, start, low), (a, start, high),
                   (b, end, high), (b, end, low))], color)

    ramp(trim, SABLE, -.28, .26, -.06)
    ramp(trim, CHAMPAGNE, 2.88, 3.02, -.044)
    for i in range(panes):
        x, z = a + i * pitch, a + (i + 1) * pitch
        y = start + (end - start) * (i + .5) / panes
        tint = [0x394950, 0x314557, 0x435567, 0x3b4958, 0x343e47][i % 5]
        w.panel(glass, tint, x + .025, z - .025, y - .045, head, -.14)
        w.panel(glass, 0x506477, x + .028, z - .028, y + 2.91, head - .09, -.087)
        if i % 3 == 1:
            w.panel(glow, LIGHT, x + .12, z - .12, y + 3.21, y + 3.48, -.039)
        if i:
            w.beam(trim, BRONZE, x, .136, y - .31, head, -.25, .01, caps=False)


def lintel(plan, bucket, y, h, color, projection=.085):
    bucket.poly_prism(offset_poly(plan, projection), y, h, color, cap_bot=True)


CENTRE = 50.43
HALF_RUN = 22.8
ROOM_Y = [25.65 + i * 3.215 for i in range(24)] + [103.96]


def hotel_plan():
    # The 12-bay elevations bow slightly. Two rooms share one facet, with
    # a narrow slot down the middle of each rounded end. Leave a clearance
    # from Adventure at the tighter western shoulder of the original block.
    walls = []
    for sign in (1, -1):
        side = []
        for j in range(-3, 4):
            t = j / 3
            side.append((-.08 + sign * (10.04 - 1.03 * t * t),
                         CENTRE + sign * HALF_RUN * t))
        walls.append(side)
    ends = []
    for sign in (1, -1):
        end = []
        for angle in (0, 19, 40, 61, 83, 97, 119, 140, 161, 180):
            r = math.radians(angle)
            end.append((-.08 + sign * 8.16 * math.cos(r),
                        CENTRE + sign * (28.55 + 8.28 * math.sin(r))))
        ends.append(end)
    return walls, ends


def room_pair(wall, bay, west, stone, glass, trim, glow):
    # A continuous dark reveal and raised horizontal returns give the glass
    # real depth without emitting a box per pane. All distances include the
    # margin for position quantisation in the compressed game mesh.
    L = wall.length
    last = 23.06
    for i, y in enumerate(ROOM_Y + [108.7, 115.08, 123.94]):
        half = .83 if i < 26 else (2.95 if i == 26 else 0)
        lo, hi = y - half, y + half
        wall.panel(stone, STONE, 0, L, last, lo, .191)
        wall.ledge(stone, ASHLAR, 0, L, last, .191, -.01, .69)
        wall.ledge(stone, IVORY, 0, L, lo, -.01, .191)
        last = hi
        if not half:
            break
        if i >= 25:
            wall.panel(glass, DARK if i == 26 else 0x354864, .48, L - .48, lo, hi, .058)
            if i == 26:
                for k in range(1, 3):
                    v = lo + k * 1.967
                    wall.panel(trim, 0x484752, .54, L - .54, v - .045, v + .045, .125)
        else:
            for k in (0, 1):
                # Different stable occupancy per floor, bay, room and side.
                seed = ((bay * 53 + 7 * i + 33 * k + 67 * west + 1) ** 3) % 101
                mat = glow if seed < 17 else glass
                color = (0x303746, 0x283545, 0x40546c, 0x323f51, 0x465469)[seed % 5]
                m = L * (.25 + k * .5)
                wall.panel(mat, color, m - 1.18, m + 1.18, lo, hi, .056)
    for m, width in ((.38, .706), (L / 2, 1.51), (L - .38, .706)):
        wall.beam(stone, STONE, m, width, 23.05, 105.98, -.012, .24, caps=False)
    wall.panel(stone, 0xb3b2b2, L / 2 - .047, L / 2 + .047, 23.05, 105.98, .29)
    for k in (0, 1):
        m = .25 if not k else L - .25
        wall.beam(stone, STONE, m, .432, 105.98, 123.96, -.01, .245, caps=False)
    middle = L / 2
    wall.panel(trim, 0x454851, middle - .046, middle + .046, 107.87, 109.53, .144)
    wall.panel(trim, 0x3a3b41, middle - .066, middle + .066, 112.13, 118.03, .144)
    for jamb in ([0, L] if bay == 5 else [0]):
        wall.beam(stone, IVORY, jamb, .26, 106.42, 119.12, .19, .37)
        branch(wall, stone, jamb, 119.12, 4.31, 1.89, .34)


def inscription(wall, ink, words, lo, height, depth):
    """Original polygon lettering, neither a font nor a sampled shop sign."""
    letters = {
        'L': ['00 30 31 11 15 05'],
        'T': ['10 20 24 34 35 05 04 14'],
        'H': ['00 10 12 22 20 30 35 25 23 13 15 05'],
        'E': ['00 30 31 11 12 22 23 13 14 34 35 05'],
        'O': ['00 30 31 11 14 34 35 05', '21 31 34 24'],
        'R': ['00 10 12 22 23 13 14 24 25 05', '22 32 35 25', '12 20 30 22'],
        'S': ['00 30 33 13 14 34 35 05 02 22 21 01'],
        '&': ['01 11 12 22 23 13 14 24 25 05', '22 32 35 25', '00 20 21 01',
              '20 30 21', '21 32 22'],
    }
    pitch = wall.length / (len(words) + .25)
    xaxis = (0, .70, 2.30, 3)
    yaxis = (0, .67, 2.19, 2.86, 4.33, 5)
    for i, letter in enumerate(words):
        for part in letters.get(letter, []):
            ink.face([wall.pt(wall.length - (i + .25 + xaxis[int(a)] * .24) * pitch,
                              lo + yaxis[int(b)] * height / 5, depth)
                      for a, b in part.split()], DARK)


def hotel_tower(champ, glass, granite, trim, glow):
    sides, ends = hotel_plan()
    footprint = sides[0] + ends[0] + sides[1] + ends[1]
    champ.poly_prism(footprint, 21.98, 102.36, 0xb8b7b5, cap_bot=True)
    for west, side in enumerate(sides):
        for bay, (a, b) in enumerate(zip(side, side[1:])):
            room_pair(Wall(a, b), bay, west, champ, glass, trim, glow)
        cap = [side[-1], *ends[west], sides[1 - west][0]]
        for i, (a, b) in enumerate(zip(cap, cap[1:])):
            w = Wall(a, b)
            if i == 5:
                w.panel(glass, OBSIDIAN, .03, w.length - .03, 23, 122.13, .082)
                w.panel(trim, SABLE, .91, 1.08, 23, 122.24, .128)
                continue
            mid = w.length / 2
            for j in range(2):
                w.panel(champ, ASHLAR if i in (3, 7) else STONE, mid * j + .026,
                        mid * (j + 1) - .026, 22.2, 124.29, .072)
            for y in ROOM_Y[1::5] + [116.95]:
                w.panel(champ, 0xa5a6a6, 0, w.length, y + 1.25, y + 1.31, .128)
    rim(champ, footprint, 124.01, .87, .55, IVORY, .128)

    # Narrow central green terrace. The pad is south of centre and its H
    # runs across the building. Short screened service bays at both ends.
    granite.box(-.08, 124.25, 49.3, 13.65, .49, 33, DECK)
    mark(champ, 0x6a917f, -.08, 57, 124.81, 11.1, 11.1)
    helipad(champ, -.08, 57, 124.89, 5, sideways=True)
    for sign in (-1, 1):
        z = CENTRE + sign * 24.25
        granite.box(-.08, 124.18, z, 13.1, .64, 14.2, 0x77776e)
        for i in (-1, 1):
            x = -.08 + i * 3.04
            champ.box(x, 124.77, z, 5.6, 1.99, 11.5, ASHLAR)
            trim.box(x, 126.62, z - .43 * sign, 4.65, .41, 9.41, SABLE)
            for j in range(3):
                mark(trim, 0x353d3c, x, z - .43 * sign + (j - 1) * 2.91,
                     127.09, 4.04, 2.46)
        champ.box(-.08, 124.28, z + sign * 6.73, 11.4, 3.74, 2.1, STONE)
        champ.box(-.08, 124.29, z - sign * 6.46, 12.74, 3.32, 1.04, IVORY)
        champ.box(-.08, 124.28, z + sign * 8.13, 8.72, 2.89, 1.52, ASHLAR)
    champ.box(7.41, 124.31, CENTRE, .58, 4.69, 38.48, 0xe0dfdc)
    plaque = Wall((7.7, CENTRE - 18.2), (7.7, CENTRE + 18.2))
    inscription(plaque, glow, 'LOTTE HOTELS & RESORTS', 125.55, 2.315, .122)
    for i in range(4):
        z = CENTRE + (i - 1.5) * 8.99
        trim.box(7.84, 124.53, z, .42, .34, 1.2, SABLE, cap_bot=True)
        glow.box(8.02, 124.57, z, .18, .18, .84, LIGHT)


def porte_cochere(trim, champ, glow):
    # Replace the solid mass at 21_12 #2 with an open shelter. Its lower edge
    # is close to the previous roof at +5.726. Keep the drop-off lane clear.
    def vault(s):
        t = (s - 50.56) / 12.1
        return 6.31 + 2.67 * (1 - t * t)

    for i in range(12):
        a = 38.46 + 24.2 * i / 12
        b = 38.46 + 24.2 * (i + 1) / 12
        y, u = vault(a), vault(b)
        champ.face([(55.68, y, a), (55.68, u, b), (65.23, u, b),
                    (65.23, y, a)], 0xe5cda1, 1 if i % 2 else .97)
        champ.face([(55.68, y - .42, a), (65.23, y - .42, a),
                    (65.23, u - .42, b), (55.68, u - .42, b)], 0xd2c5ae, .68)
        trim.face([(65.23, y - .42, a), (65.23, y, a), (65.23, u, b),
                   (65.23, u - .42, b)], CHAMPAGNE)
        for x in (60.49, 64.71):
            trim.face([(x, y + .057, a), (x, u + .057, b),
                       (x + .14, u + .057, b), (x + .14, y + .057, a)], BRONZE)
        for x in (59.06, 63.52):
            trim.face([(x, y - .511, a), (x + .182, y - .511, a),
                       (x + .182, u - .511, b), (x, u - .511, b)], 0x7f725d)
        if i % 2 == 1:
            z = (a + b) / 2
            for x in (57.83, 62.12):
                glow.face([(x, y - .473, a), (x + .183, y - .473, a),
                           (x + .183, u - .473, b), (x, u - .473, b)], LIGHT)
            # A tapered cantilever with the deep end set into the wall,
            # not columns sticking into the vehicle path.
            y1, y2 = vault(z - .105) - .31, vault(z + .105) - .31
            left = [(55.72, 5.74, z - .105), (58.89, y1 - .36, z - .105),
                    (58.89, y1, z - .105), (55.72, y1, z - .105)]
            right = [(x, y if i == 0 else y + y2 - y1, z + .105)
                     for i, (x, y, _) in enumerate(left)]
            trim.face(list(reversed(left)), BRONZE)
            trim.face(right, BRONZE)
            for j in range(2):
                trim.face([left[j], left[j+1], right[j+1], right[j]], BRONZE, .86)
    for sign in (-1, 1):
        z = 50.56 + sign * 12.1
        trim.box(60.47, 5.82, z, 9.74, .62, .32, CHAMPAGNE, cap_bot=True)


def glazed_garden(champ, trim, glass):
    # The completed, arcaded garden in the ground photo. Three roof spans
    # across, seven along. Keep the greenhouse distinct from the oval light.
    x0, z0 = 31.62, 39.44
    W, D = 21.95, 43.05
    champ.box(x0 + W / 2, 22.47, z0 + D / 2, W + .65, .83, D + .65, ASHLAR)
    vents = [(x0, z0), (x0 + W, z0), (x0 + W, z0 + D), (x0, z0 + D)]
    glass.poly_prism(vents, 23.19, 5.16, 0x425751)
    for i, (a, b) in enumerate(edges(vents)):
        w = Wall(a, b)
        count = 7 if i % 2 else 3
        k = w.length / count
        w.panel(glass, 0x58684e, 0, w.length, 23.39, 25.89, .078)
        w.panel(trim, ASHLAR, 0, w.length, 23.63, 23.8, .15)
        for j in range(count):
            x = k * j
            w.panel(champ, IVORY, x, x + .134, 23.3, 28.88, .164)
            arch(w, trim, IVORY, x + k / 2, 25.53, k - .134, 1.36, .132, .117, 6)
            if i == 1:
                for sign in (1, -1):
                    w.strut(champ, ASHLAR, (x + k / 2 + sign * .09, 27.0),
                            (x + k * (.5 + sign * .457), 28.32), .112, .123)
    # White mullions over the bluish grid. The two directions cross at
    # different heights so the muted winter daylight stays stable at distance.
    mark(glass, 0x57727a, x0 + W / 2, z0 + D / 2, 28.412, W, D)
    for i in range(8):
        z = z0 + D * i / 7
        champ.box(x0 + W / 2, 28.29, z, W + .43, .37, .22, STONE)
    for i in range(7):
        mark(trim, ASHLAR, x0 + W * i / 6, z0 + D / 2, 28.52, .124, D)
    for i in range(7):
        z = z0 + D * (i + .5) / 7
        mark(trim, 0x89979a, x0 + W / 2, z, 28.464, W, .121)
        for j in range(3):
            x = x0 + W * j / 3
            a, b = z - D / 14 + .09, z + D / 14 - .09
            trim.face([(x, 28.72, a), (x + W/3 - .15, 28.72, b),
                       (x + W/3, 28.72, b), (x + .15, 28.72, a)], ASHLAR)


def oval_light(champ, glass, trim):
    # Asymmetric, round-ended roof well of the intermediate hall.
    x, z = 17.94, 56.94
    plan = [(x - 6.12, z - 14.45), (x - 5.38, z - 17.42), (x - 3.81, z - 19.1),
            (x - 1.42, z - 19.89), (x + .89, z - 19.5), (x + 3.44, z - 17.2),
            (x + 5.84, z - 10.9), (x + 7.01, z - 4.76), (x + 7.2, z + .81),
            (x + 6.39, z + 7.9), (x + 4.99, z + 13.79), (x + 3.5, z + 17.12),
            (x + 1.21, z + 19.32), (x - 1.27, z + 19.77), (x - 3.77, z + 18.97),
            (x - 5.48, z + 17.33), (x - 6.12, z + 14.66)]
    champ.poly_prism(plan, 22.38, 3.16, 0xafaead)
    glass.poly_prism(offset_poly(plan, -.08), 25.51, .86, 0x355260)
    rim(champ, plan, 26.25, .35, .29, IVORY)
    for i in range(-9, 10):
        z0 = z + 1.93 * i
        cuts = sorted(a + (u - a) * (z0 - b) / (v - b)
                      for (a, b), (u, v) in edges(plan) if min(b, v) <= z0 < max(b, v))
        left, right = cuts
        mark(trim, 0x849394, (left + right) / 2, z0, 26.449, right - left - .6, .135)
    mark(trim, 0x899694, x - 2.39, z, 26.524, .135, 37.27)


def south_fan(w, champ, trim):
    # Fluted fanlight and stepped brass fascia seen at the southeast door.
    # The service road rounds the turn immediately outside the arcade.
    m = w.length / 2
    for j in range(10):
        u, v = -1 + j / 5, -1 + (j + 1) / 5
        a, b = m + 6.24 * u, m + 6.24 * v
        y, z = 5.53 - 2.35 * u * u, 5.53 - 2.35 * v * v
        champ.face([w.pt(a, 3.02, .82), w.pt(a, y, .82),
                    w.pt(b, z, .82), w.pt(b, 3.02, .82)], 0xc0a480)
        champ.face([w.pt(a, y, .82), w.pt(a, y, -.22),
                    w.pt(b, z, -.22), w.pt(b, z, .82)], 0xe3cfae)
        w.strut(trim, IVORY, (a, y), (b, z), .11, .87)
        if j:
            w.strut(trim, BRONZE, (m + u * .44, 3.61), (a, y - .18), .063, .908)
    for j in range(3):
        y = 2.22 + .309 * j
        w.beam(trim, BRONZE, m, 14.24 - j * .46, y, y + .27, -.25, 1.04 - j * .06)
        w.panel(trim, CHAMPAGNE, m - 6.6, m + 6.6, y + .112, y + .192, 1.09 - j * .06)
    champ.face([w.pt(m + .56 * math.cos(i * math.tau / 14),
                     3.56 - .56 * math.sin(i * math.tau / 14), .984) for i in range(14)], IVORY)


def ballroom(champ, glass, granite, trim, glow):
    plan = HOTEL_PODIUM_POLY
    mats = (glass, trim, glow, champ)
    granite.poly_prism(offset_poly(plan, -.213), SKIRT_Y, 5.56 - SKIRT_Y, 0x70574e, cap_top=False)
    lintel(plan, champ, 5.48, 1.48, 0xc5b5a6)
    champ.poly_prism(plan, 6.88, 15.55, STONE)
    granite.poly_prism(offset_poly(plan, -.42), 22.31, .23, DECK)
    rim(champ, plan, 22.28, .73, .49, STONE, .073)
    for j, (a, b) in enumerate(edges(plan)):
        if j not in (1, 2, 3, 4):
            continue
        w = Wall(a, b)
        L = w.length
        panels = {1: 4, 2: 6, 3: 2, 4: 4}[j]
        step = L / panels
        for i in range(panels):
            m = step * (i + .5)
            w.panel(glass, DARK, m - .42, m + .42, 7.16, 18.07, .089)
            w.panel(trim, 0x91837e, m - .077, m + .077, 7.23, 18.12, .14)
            if j not in (1, 3):
                branch(w, champ, m, 18.13, 3.88, 1.52, .095)
            if i:
                w.panel(champ, 0xb2b3b2, i * step - .049, i * step + .049, 6.99, 22.21, .08)
        for y in (10.52, 14.49, 18.46):
            w.panel(champ, 0xb8b9b9, 0, L, y, y + .063, .048)
        if j == 1:
            lobby_glass(w, .35, L / 2 - 1.71, .13, -.27, 5.51, 8, mats)
            lobby_glass(w, L / 2 + 1.71, L - .35, -.34, -.89, 5.51, 8, mats)
            entrance(w, L / 2, -.197, 5.51, mats)
        if j == 2:
            lobby_glass(w, .29, 12.41, -.89, -1.17, 5.5, 5, mats)
            lobby_glass(w, 15.83, 28.54, -1.23, -1.43, 5.5, 5, mats)
            lobby_glass(w, 31.96, L - .29, -1.46, -1.82, 5.5, 9, mats)
            entrance(w, 14.12, -1.083, 5.51, mats)
            entrance(w, 30.25, -1.335, 5.51, mats)
        if j == 3:
            lobby_glass(w, .33, L / 2 - 1.71, -1.84, -1.87, 5.51, 4, mats)
            lobby_glass(w, L / 2 + 1.71, L - .33, -1.89, -1.91, 5.51, 4, mats)
            entrance(w, L / 2, -1.788, 5.51, mats, marquee=False)
            south_fan(w, champ, trim)
        if j == 4:
            lobby_glass(w, .33, L - .33, -1.84, -.8, 5.51, panels * 3, mats)
        for i in range(panels):
            if j in (1, 3) and 2 * i == panels:
                continue
            x = i * step
            w.beam(champ, 0xac8772, x + .36, .58, -2.31, 5.65, -.246, .077, caps=False)
            w.panel(granite, 0x624c43, x + .22, x + .5, -.68, 5.06, .12)
        w.panel(champ, 0xd8c5ad, 0, L, 5.61, 5.86, .155)
    porte_cochere(trim, champ, glow)

    # Stepped corner of the ballroom by the department store.
    upper = [(10.64, 6.95), (24.9, 6.95), (51.56, 35.62), (28.17, 35.62),
             (28.17, 31.38), (12.22, 30.59)]
    for i in (0, 1):
        y = 22.44 + i * 5.84
        outline = offset_poly(upper, -.42 - i * 1.22)
        glass.poly_prism(outline, y, 4.52, GLASS, cap_top=False)
        champ.poly_prism(offset_poly(outline, .35), y + 2.85, 3.11, ASHLAR, cap_bot=True)
        for a, b in edges(outline):
            w = Wall(b, a)
            n = round(w.length / 3.4)
            for j in range(1, n):
                w.panel(trim, 0x6e6661, w.length * j/n - .069, w.length * j/n + .069,
                        y + .13, y + 2.88, .083)
    granite.poly_prism(offset_poly(upper, -1.85), 34.15, .34, 0xa6a06c)
    rim(champ, outline, 33.99, .81, .36, IVORY)
    oval_light(champ, glass, trim)
    glazed_garden(champ, trim, glass)
    champ.box(36.58, 22.36, 92.04, 11.7, 1.06, 7.55, ASHLAR)
    for x in (33.53, 36.58, 39.63):
        trim.box(x, 23.33, 92.1, 2.33, .78, 5.91, SABLE)


def arch(w, ink, color, centre, y, width, rise, thickness, depth, steps=7):
    """A continuous strip on the cladding, without overlapping line segments."""
    points = []
    for i in range(steps + 1):
        a = i * math.pi / steps
        points.append([w.pt(centre - (width / 2 - d) * math.cos(a),
                            y + (rise - d) * math.sin(a), depth) for d in (0, thickness)])
    for (a, b), (c, d) in zip(points, points[1:]):
        ink.face([b, a, c, d], color)


def stone_grid(w, cream):
    L = w.length
    n = round(L / 3.69)
    for i in range(1, n):
        x = L * i / n
        w.panel(cream, 0xb4b5b4, x - .063, x + .063, 13.01, 49.91, .043)
    for i in range(1, 10):
        y = 12.96 + i * 3.634
        w.panel(cream, 0xb3b3b2, 0, L, y, y + .082, .078)


def outline_lights(w, light, color, start, end):
    """Arch outlines wrapping around the flanks of the department store."""
    width = end - start
    m = (start + end) / 2
    arch(w, light, color, m, 43.84, width - .36, 5.48, .13, .113)
    for y in (13.39, 20.1, 31.32, 42.54):
        w.panel(light, color, start, end, y, y + .116, .124)
    for y in (21.94, 33.13):
        step = (width - 3.85) / 3
        for j in range(3):
            x = start + 1.925 + (j + .5) * step
            span = step * .414
            arch(w, light, color, x, y + 5.31, span * 2, 2.04, .125, .129, 5)
            for u in (x - span, x + span - .125):
                w.panel(light, color, u, u + .125, y, y + 5.31, .129)


def wing_relief(w, right, cream, glass, trim, glow):
    L = w.length
    m = 6.61 if right else L - 6.61
    w.panel(cream, ASHLAR, m - 5.21, m + 5.21, 13.19, 44.21, .139)
    for j in (-1, 0, 1):
        x = m + j * 4.035
        w.beam(trim, BRONZE, x, 1.81, 13.28, 44.53, -.052, .265, caps=False)
        w.panel(glass, DARK, x - .76, x + .76, 13.34, 44.53, .322)
        w.panel(trim, SABLE, x - .074, x + .074, 13.34, 44.53, .38)
    # The front and underside of the curved cornices are both visible.
    for j in range(8):
        a, b = (j - 4) / 4, (j - 3) / 4
        x, z = m + a * 5.78, m + b * 5.78
        p, q = 1.89 - a * a, 1.89 - b * b
        for y, h, d, material, color in [(42.94, .68, 0, trim, SABLE), (43.62, .62, .1, cream, IVORY),
                                          (44.24, .38, .2, trim, BRONZE)]:
            material.face([w.pt(x, y, p + d), w.pt(x, y + h, p + d),
                           w.pt(z, y + h, q + d), w.pt(z, y, q + d)], color)
        cream.face([w.pt(x, 44.62, -.03), w.pt(z, 44.62, -.03),
                    w.pt(z, 44.62, q + .2), w.pt(x, 44.62, p + .2)], IVORY)
        trim.face([w.pt(x, 42.94, p), w.pt(z, 42.94, q),
                   w.pt(z, 42.94, -.03), w.pt(x, 42.94, -.03)], BRONZE)
    arch(w, glow, LIGHT, m, 38.54, 9.17, 3.69, .152, .488)
    w.beam(cream, STONE, m, 12.58, 11.81, 12.37, -.11, 2.29)
    for y in (13.63, 42.63, 44.81, 49.58):
        w.panel(glow, LIGHT, .045, L - .045, y, y + .132, .483)
    for x in (m - 5.42, m + 5.42):
        w.panel(glow, LIGHT, x - .065, x + .065, 13.82, 42.58, .422)
    w.panel(trim, BRONZE, m - 6.23, m + 6.23, 11.921, 12.036, 2.37)


def corner_crown(w, cream, trim, glow):
    m = w.length / 2
    # Stepped stone screen over the black centre bay. The round relief
    # remains a blank medallion. No advertisement or graphic mark.
    for y, h, width in [(43.57, 1.17, 11.12), (44.74, 11.75, 13.43),
                        (56.49, 1.31, 10.36), (57.8, 1.16, 6.55),
                        (58.96, 1.19, 4.03), (60.15, 1.41, 1.93)]:
        w.beam(cream, STONE, m, width, y, y + h, -1.24, 1.22, caps=False)
        w.ledge(cream, IVORY, m - width / 2, m + width / 2, y + h, -1.24, 1.22)
        w.panel(cream, ASHLAR, m + width / 2, m - width / 2, y, y + h, -1.24)
    w.ledge(trim, SABLE, m - 5.56, m + 5.56, 43.57, 1.22, -.03)
    for radius, depth, ink, color in ((2.49, 1.301, trim, BRONZE), (2.23, 1.38, cream, 0x708093)):
        ink.face([w.pt(m + radius * math.cos(i * math.pi / 10),
                       54.73 - radius * math.sin(i * math.pi / 10), depth) for i in range(20)], color)
    a, _, b = w.pt(m - 5.46, 0, 1.35)
    x, _, z = w.pt(m + 5.46, 0, 1.35)
    inscription(Wall((a, b), (x, z)), glow, 'LOTTE', 49.14, 1.96, .038)
    for i in (-1, 1):
        w.strut(cream, 0xaa9e8e, (m + i * 1.3, 45.09), (m + i * 4.89, 47.76), .152, 1.39)
    for i, r in ((2, -1), (4, 1)):
        side = Wall(DEPT_POLY[i], DEPT_POLY[i+1])
        for j in range(3):
            # Curved ribs run from the roof to the central raised screen.
            d = (.16 + j * 4.64) if i == 2 else (side.length - .16 - j * 4.64)
            x, _, z = side.pt(d, 50.24, -.27)
            u, _, v = w.pt(m + r * 3.37, 56.77, -.07)
            line = Wall((x, z), (u, v))
            last = None
            for k in range(8):
                a = math.pi * k / 14
                s = line.length * (1 - math.cos(a))
                h = 50.15 + 7.57 * math.sin(a)
                row = [line.pt(s, h, -.096), line.pt(s, h, .096),
                       line.pt(s, h - .215, .096), line.pt(s, h - .215, -.096)]
                if last:
                    for n in (0, 1, 2, 3):
                        trim.face([last[n - 1], row[n - 1], row[n], last[n]], 0xa7a095)
                last = row


def department_upper(mats):
    glass, trim, glow, cream = mats
    for j, (a, b) in enumerate(edges(DEPT_POLY)):
        if j > 7:
            break
        w = Wall(a, b)
        L = w.length
        stone_grid(w, cream)
        if j == 3:
            m = L / 2
            w.panel(glass, 0x1f2839, m - 5.45, m + 5.45, 11.63, 44.57, .162)
            for x in (m - 5.67, m + 5.67):
                w.panel(glow, IVORY, x - .076, x + .076, 13.18, 43.51, .219)
            for i in range(-3, 4):
                width = .45 if i % 2 else .28
                w.beam(trim, DARK, m + i * 1.724, width, 11.73, 43.71, -.06, .51, caps=False)
            corner_crown(w, cream, trim, glow)
        elif j in (2, 4):
            wing_relief(w, j == 4, cream, glass, trim, glow)
        elif j in (1, 5):
            m = L * (.66 if j == 1 else .34)
            for i in range(7):
                y = 21.32 + i * 3.17
                w.panel(glass, [0x344758, 0x273541, 0x4d6573][i % 3], m - 4.11, m + 4.11, y, y + 2.29, .143)
                w.ledge(cream, ASHLAR, m - 4.26, m + 4.26, y, -.03, .271)
            for y in (13.63, 42.63, 49.58):
                w.panel(glow, LIGHT, .045, L - .045, y, y + .132, .233)
            arch(w, glow, LIGHT, m, 43.32, 10.02, 5.64, .152, .18)
            arch(w, glow, LIGHT, m, 14.06, 10.02, 5.64, .152, .18)
            for u in (-2.07, 0, 2.07):
                w.panel(trim, 0x777270, m + u - .067, m + u + .067, 21.51, 42.74, .21)
        elif j == 7:
            # The second bay is concealed by the podium.
            outline_lights(w, glow, LIGHT, .1, 15.86)
        else:
            for s in (.22, .435, .65):
                x = L * s if j == 6 else L * (1 - s)
                w.beam(trim, BRONZE, x, 2.08, 14.66, 44.29, -.05, .125)
                w.panel(glass, DARK, x - .84, x + .84, 14.92, 44.05, .179)
            for k in range(2):
                m = (.25 + k * .5) * L
                for y in (13.33, 43.08):
                    arch(w, glow, LIGHT, m, y, L / 2 - .43, 5.82, .165, .269)
            for y in (13.14, 42.5, 49.67):
                w.panel(glow, LIGHT, .12, L - .12, y, y + .134, .295)


def roof_grille(plan, trim, cream):
    # The pale open slats follow the junction frontage in both Wayback
    # views. Leave the helipad side and the high centre screen clear.
    # Approximate section and pitch. Each slat sits between the parapet and
    # a folded metal curb. The inboard edge stays outside the east roof room.
    def curb(d):
        points = list(reversed(offset_poly(plan, -d)))
        # Finish the east run with a square end. A full mitre into the
        # south return would cut the curb short of the last crosspiece.
        east = Wall(plan[6], plan[7])
        x, _, z = east.pt(east.length - .8, 0, -d)
        points[7] = (x, z)
        return points

    toe, lip = curb(2.94), curb(2.55)
    for first, last in ((1, 2), (4, 6)):
        for i in range(first, last + 1):
            a, b = toe[i], toe[i + 1]
            p, q = lip[i], lip[i + 1]

            def at(v, y=50.23):
                return v[0], y, v[1]

            trim.face([at(a), at(b), at(q, 50.84), at(p, 50.84)], ASHLAR)
            trim.face([at(p), at(p, 50.84), at(q, 50.84), at(q)], 0x999188)
            if i == first:
                trim.face([at(a), at(p, 50.84), at(p)], ASHLAR)
            if i == last:
                trim.face([at(b), at(q), at(q, 50.84)], ASHLAR)
            w = Wall(plan[i], plan[i + 1])
            count = round(w.length / 3)
            for k in range(count):
                m = (k + .5) * w.length / count
                cream.face([w.pt(m - .17, 50.69, -2.61), w.pt(m + .17, 50.69, -2.61),
                            w.pt(m + .17, 50.86, -.34), w.pt(m - .17, 50.86, -.34)], IVORY)


def garden_cover(granite, x, z, y, w, d, height, color):
    # Low, grouped planting on the existing beds. The exact shape and
    # height of the foliage in the shaded centre are not surveyed.
    outline = [(-1, -.1), (-.62, .83), (.45, .95), (.94, .12), (.62, -.76), (-.36, -.98)]
    points = [(x + a * w, y - .16, z + b * d) for a, b in outline]
    points += [(x - w * .36, y + height, z + d * .15), (x + w * .29, y + height * .78, z - d * .1)]
    for tri in [(0, 1, 6), (1, 2, 6), (2, 7, 6), (2, 3, 7),
                (3, 4, 7), (4, 5, 7), (5, 6, 7), (5, 0, 6)]:
        granite.face([points[i] for i in tri], color)


def department_roof(cream, granite, trim):
    d = DEPT_POLY
    # The old solid cap hid every sampled part of this 50.30 m deck.
    granite.poly_prism(offset_poly(d, -.06), 49.71, .59, 0x8d8982)
    rim(cream, d, 49.91, 1.02, .56, IVORY, .11)
    roof_grille(d, trim, cream)
    pad = [(-57.34, -89.42), (-38.11, -89.42), (-36.78, -65.58),
           (-41.43, -65.58), (-41.43, -47.02), (-57.34, -47.02)]
    granite.poly_prism(pad, 50.14, .44, DECK)
    cx, cz = -43.72, -74.48
    for k in (-1, 1):
        mark(cream, IVORY, cx, cz + k * 5.04, 50.69, 9.81, .28)
        mark(cream, IVORY, cx + k * 5.045, cz, 50.69, .27, 10.37)
    helipad(cream, cx, cz, 50.69, 4.35)

    # Low planters around the central court; inner partitions deliberately
    # simplified. No invented skylight or walkable rooftop access.
    garden = [(-29.28, -65), (-10.59, -65), (4.08, -57), (10.83, -46),
              (10.83, -28.47), (-29.28, -28.47)]
    granite.poly_prism(garden, 50.17, .42, 0x486354)
    rim(cream, garden, 50.24, .71, .44, 0x999188)
    for x, z, w, d, h in [(-24, -46, 7, 33, .95), (-10, -60.9, 13, 4, .64),
                          (-9, -33.5, 22, 6, .93), (5.32, -42.69, 6, 12, 1.15)]:
        granite.box(x, 50.43, z, w, h, d, 0x385140)

    garden_cover(granite, -24, -55.1, 51.38, 3.38, 4.62, 1.38, 0x55704a)
    garden_cover(granite, -24, -46.7, 51.38, 3.12, 3.55, 1.11, 0x415c45)
    garden_cover(granite, -15.2, -33.5, 51.36, 3.81, 2.93, 1.2, 0x445b3b)
    garden_cover(granite, 5.32, -40.7, 51.58, 2.92, 3.71, 1.03, 0x596c45)

    def stand(x, z, rows, columns, step):
        width = columns * step + 1
        depth = rows * step + 1
        cream.box(x, 50.21, z, width, 1.31, depth, ASHLAR)
        for row in range(rows):
            for col in range(columns):
                a = x + (col - (columns - 1) / 2) * step
                b = z + (row - (rows - 1) / 2) * step
                plan = circular(a, b, step * .45, 8)
                trim.poly_prism(plan, 51.44, .79, 0x91887e)
                granite.face([(u, 52.3, v) for u, v in reversed(circular(a, b, step * .36, 8))], SABLE)
    stand(-34.78, -40.53, 8, 1, 5.03)
    stand(-6.47, -21.8, 1, 6, 5.24)
    stand(-16.44, -71.18, 2, 2, 4.34)
    stand(6.87, -52.36, 1, 2, 4.21)
    stand(15.18, -42.37, 1, 2, 4.21)
    for x, z, w, d in [(-49.5, -35, 7.4, 15.7), (-34.38, -73.89, 4.11, 12.5),
                        (24.1, -7.91, 14.03, 17.61)]:
        cream.box(x, 50.21, z, w, 2.14, d, ASHLAR)
        granite.box(x, 52.21, z, w - .5, .32, d - .5, DECK)


def department_store(cream, glass, granite, trim, glow):
    plan = DEPT_POLY
    mats = (glass, trim, glow, cream)
    granite.poly_prism(offset_poly(plan, -.218), SKIRT_Y, 11.89 - SKIRT_Y, SABLE, cap_top=False)
    lintel(plan, cream, 11.82, 1.19, ASHLAR)
    cream.poly_prism(plan, 12.96, 37.02, STONE, cap_top=False)
    # Local terrain samples at the two jambs and central portal of each bay.
    # Olympic-ro runs over three metres higher than the hotel drive.
    levels = [(3.09, 3.32, 3.22), (3.22, 3.47, 3.37), (3.37, 2.77, 2.93),
              (2.93, 2.77, 2.73), (2.73, 2.45, 2.11), (2.11, 1.84, 1.72),
              (1.72, 1, .36)]
    for j, ((a, b), (lo, mid, hi)) in enumerate(zip(edges(plan), levels)):
        w = Wall(a, b)
        L = w.length
        sections = round((L - 4.25) / 4.1)
        if j in (0, 3, 6):
            lobby_glass(w, .48, L / 2 - 1.71, lo, mid, 11.84, sections, mats)
            lobby_glass(w, L / 2 + 1.71, L - .48, mid, hi, 11.84, sections, mats)
            entrance(w, L / 2, mid + .098, 11.84, mats)
        else:
            lobby_glass(w, .48, L - .48, lo, hi, 11.84, sections * 2, mats)
        for u in (.27, L - .27):
            w.beam(cream, ASHLAR, u, .38, -.17, 11.86, -.29, .078, caps=False)
        if j not in (2, 4):
            width = 10.56 if j == 3 else L - .27
            depth = .89 if j == 3 else 2.71
            if j == 3:
                w.panel(glass, OBSIDIAN, L / 2 - 5.41, L / 2 + 5.41, 8.98, 11.84, .16)
                for index in range(-3, 4):
                    m = L / 2 + 1.724 * index
                    w.panel(trim, DARK, m - .16, m + .16, 9.01, 11.82, .287)
            w.beam(trim, BRONZE, L / 2, width, 8.43, 9.04, -.274, depth)
            w.panel(trim, CHAMPAGNE, (L - width) / 2, (L + width) / 2, 8.51, 8.69, depth + .055)
            for i in range(4):
                m = (L - width) / 2 + width * (i + .5) / 4
                w.ledge(glow, LIGHT, m - .76, m + .76, 8.364, depth - .17, depth - .4)
    department_upper(mats)
    department_roof(cream, granite, trim)


def build_lotte_hotel_jamsil(cream, champ, glass, granite, trim, glow):
    department_store(cream, glass, granite, trim, glow)
    ballroom(champ, glass, granite, trim, glow)
    hotel_tower(champ, glass, granite, trim, glow)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    cream   = BucketBuilder("Cream_Granite_Facade",     roughness=0.72, metallic=0.04)
    champ   = BucketBuilder("Champagne_Stone_Tower",    roughness=0.68, metallic=0.06)
    glass   = BucketBuilder("Bronze_Curtainwall_Glass", roughness=0.14, metallic=0.70)
    granite = BucketBuilder("Dark_Granite_Plinth_Roof", roughness=0.78, metallic=0.05)
    trim    = BucketBuilder("Trim_Bronze_Metal",        roughness=0.30, metallic=0.78)
    glow    = BucketBuilder("Night_Glow_Hotel_Arcade",  roughness=0.22, metallic=0.06,
                            emissive_rgb=(1.00, 0.85, 0.56), emissive_strength=2.30)

    build_lotte_hotel_jamsil(cream, champ, glass, granite, trim, glow)

    objs = [b.to_object() for b in (cream, champ, glass, granite, trim, glow)]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[lotte-hotel-jamsil] Built {len(objs)} meshes, {total_tris} tris:")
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
    print(f"[lotte-hotel-jamsil] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
