"""
scripts/blender/gen_a55_kyobo_tower.py -- Blender 4.0.2 Headless Hero Landmark Generator (ISC License)

A55 Seocho-gu Gangnam-daero 465 Kyobo Tower (강남 교보타워, Mario Botta 2003)
(37.503785, 127.024128, ry = +0.365 rad, demY = 19.93 m, h = 117.9 m, replacing c_8_13 #15 & hlod #10488)
Directly resolves audit/streetview.md (SV-SEOCHO) Sinnonhyeon west tower generic brick box!
Zero-JS GLB Hero Asset (`public/models/heroes/kyobo-tower.glb`) loaded via A25 GLTFLoader (`+0 B JS`),
paired with `farShapes["kyobo-tower"]` in `public/data/landmarks-meta.json` (`far: true`, `+0` DC).

Architecture (strictly within exact 49.4 m x 63.0 m footprint of c_8_13 #15; +X faces Gangnam-daero East,
-Z faces Sapyeong-daero / Sinnonhyeon Station North, preserving neighbors #16 & #17 untouched):
  - Deep -4.00 m dark-basalt foundation skirt absorbing local terrain grade (19.35..19.96 m).
  - Grand double-height recessed portico entrance plaza along Gangnam-daero (+X) & Sapyeong-daero (-Z)
    with monumental striped stone/terracotta piers and warm Kyobo Bookstore & lobby vitrines.
  - Mario Botta's unmistakable twin symmetrical terracotta red-brick towers (North & South wings,
    each 48.4 m x 22.8 m, rising to 117.9 m) clad in signature alternating horizontal terracotta-brick
    and cream-limestone stone bands, deep punched office window slots, vertical center-axis shadow cuts,
    and sculpted semicircular recessed crown arches at the upper parapet!
  - Towering recessed central glazed steel-truss atrium spanning the 16.4 m gap between the twin towers,
    featuring exposed diagonal steel X-truss cross-bracing and warm interior elevator/atrium lighting.
  - Iconic top elevated skybridge (y = 94.0..114.6 m) uniting the North & South towers across the
    central void with structural steel Warren trusses, crisp roof canopy, and warm crown LED glow at night.

6 merged PBR meshes (6 Draw Calls total, zero embedded textures, vertex-colored COLOR_0):
  1. Terracotta_Brick_Towers    (roughness 0.78, metallic 0.04, non-emissive)
  2. Cream_Limestone_Bands      (roughness 0.74, metallic 0.04, non-emissive)
  3. Dark_Steel_Truss_Frame     (roughness 0.36, metallic 0.74, non-emissive)
  4. Atrium_Curtainwall_Glass   (roughness 0.14, metallic 0.68, non-emissive)
  5. Basalt_Plinth_Plaza        (roughness 0.80, metallic 0.04, non-emissive)
  6. Night_Glow_Atrium_Crown    (roughness 0.22, metallic 0.06, warm atrium, office band & skybridge glow)

Usage:
  /usr/bin/blender --background --python-exit-code 1 --python scripts/blender/gen_a55_kyobo_tower.py
"""
import math
import os
import bpy
import bmesh

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models", "heroes"))
os.makedirs(OUT_DIR, exist_ok=True)
OUT_GLB = os.path.join(OUT_DIR, "kyobo-tower.glb")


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


TERRA_MAIN      = 0x943d2c
TERRA_DARK      = 0x7a3022
TERRA_WARM      = 0xa84936

LIME_CREAM      = 0xe0d5be
LIME_LIGHT      = 0xede5d2

STEEL_DARK      = 0x262b33
STEEL_MID       = 0x454e59
STEEL_SILVER    = 0x7c8694

GLASS_ATRIUM    = 0x22384b
GLASS_OFFICE    = 0x1a2836
GLASS_SKYBRIDGE = 0x2c4860

BASALT_SKIRT    = 0x2d3036
BASALT_PLAZA    = 0x4b4f56
GRANITE_PAVE    = 0xb8b2a6

DAY_GLOW_GLASS  = 0x314558
DAY_GLOW_WARM   = 0xded0b2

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

    def box(self, cx, y0, cz, w, h, d, hex_c, shade=1.0, cap_top=True, cap_bot=False):
        hx, hz = w * 0.5, d * 0.5
        y1 = y0 + h
        x0, x1, z0, z1 = cx - hx, cx + hx, cz - hz, cz + hz
        c0 = hex_rgb(hex_c, shade * 0.94)
        c1 = hex_rgb(hex_c, shade * 1.04)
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

    def beam(self, p0, p1, thick, hex_c, shade=1.0):
        dx, dy, dz = p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]
        ln = math.sqrt(dx * dx + dy * dy + dz * dz)
        if ln < 1e-4:
            return
        tx, ty, tz = dx / ln, dy / ln, dz / ln
        ux, uy, uz = (0.0, 1.0, 0.0) if abs(ty) < 0.9 else (1.0, 0.0, 0.0)
        sx = ty * uz - tz * uy
        sy = tz * ux - tx * uz
        sz = tx * uy - ty * ux
        sl = math.sqrt(sx * sx + sy * sy + sz * sz) or 1.0
        sx, sy, sz = sx / sl * thick, sy / sl * thick, sz / sl * thick
        bx = sy * tz - sz * ty
        by = sz * tx - sx * tz
        bz = sx * ty - sy * tx
        c = hex_rgb(hex_c, shade)
        rgba = (c[0], c[1], c[2], 1.0)
        offs = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
        v0 = [self._v((p0[0] + o[0] * sx + o[1] * bx, p0[1] + o[0] * sy + o[1] * by, p0[2] + o[0] * sz + o[1] * bz), rgba) for o in offs]
        v1 = [self._v((p1[0] + o[0] * sx + o[1] * bx, p1[1] + o[0] * sy + o[1] * by, p1[2] + o[0] * sz + o[1] * bz), rgba) for o in offs]
        for i in range(4):
            j = (i + 1) % 4
            try:
                self.bm.faces.new((v0[i], v0[j], v1[j], v1[i])).smooth = False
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


def build_semicircular_crown_arch(terra, lime, glass, glow, cx, cz, half_w, y_spring, y_top, arch_r, face_axis="X", face_sign=1.0):
    """Crisp Mario Botta semicircular recessed crown arch cut into top parapet wall."""
    n_seg = 5
    if face_axis == "X":
        xf = cx + face_sign * half_w
        xb = xf - face_sign * 1.45
        glass.box(xb, y_spring, cz, 0.35, y_top - y_spring - 0.8, arch_r * 2.15, GLASS_SKYBRIDGE, 1.02, cap_top=False)
        glow.box(xb + face_sign * 0.22, y_spring + 0.4, cz, 0.16, arch_r * 0.92, arch_r * 1.88, DAY_GLOW_GLASS, 1.04, cap_top=False)
        for i in range(n_seg):
            a0, a1 = math.pi * (i / n_seg), math.pi * ((i + 1) / n_seg)
            z0, y0 = cz - math.cos(a0) * arch_r, y_spring + math.sin(a0) * arch_r
            z1, y1 = cz - math.cos(a1) * arch_r, y_spring + math.sin(a1) * arch_r
            zm, ym = (z0 + z1) * 0.5, (y0 + y1) * 0.5
            dz = abs(z1 - z0) + 0.22
            terra.box(xf - face_sign * 0.55, ym, zm, 1.15, max(0.8, y_top - ym), dz, TERRA_MAIN, 1.00, cap_top=False)
            lime.box(xf - face_sign * 0.42, ym - 0.20, zm, 1.28, 0.52, dz + 0.08, LIME_CREAM, 1.06, cap_top=False)
    else:
        zf = cz + face_sign * half_w
        zb = zf - face_sign * 1.45
        glass.box(cx, y_spring, zb, arch_r * 2.15, y_top - y_spring - 0.8, 0.35, GLASS_SKYBRIDGE, 1.02, cap_top=False)
        glow.box(cx, y_spring + 0.4, zb + face_sign * 0.22, arch_r * 1.88, arch_r * 0.92, 0.16, DAY_GLOW_GLASS, 1.04, cap_top=False)
        for i in range(n_seg):
            a0, a1 = math.pi * (i / n_seg), math.pi * ((i + 1) / n_seg)
            x0, y0 = cx - math.cos(a0) * arch_r, y_spring + math.sin(a0) * arch_r
            x1, y1 = cx - math.cos(a1) * arch_r, y_spring + math.sin(a1) * arch_r
            xm, ym = (x0 + x1) * 0.5, (y0 + y1) * 0.5
            dx = abs(x1 - x0) + 0.22
            terra.box(xm, ym, zf - face_sign * 0.55, dx, max(0.8, y_top - ym), 1.15, TERRA_MAIN, 1.00, cap_top=False)
            lime.box(xm, ym - 0.20, zf - face_sign * 0.42, dx + 0.08, 0.52, 1.28, LIME_CREAM, 1.06, cap_top=False)


def build_kyobo_tower(terra, lime, steel, glass, basalt, glow):
    # 1. -4.00 m Basalt Foundation Skirt & Grand Recessed Portico Plaza
    basalt.box(0.0, SKIRT_Y, 0.0, 48.8, 0.55 - SKIRT_Y, 62.4, BASALT_SKIRT, 0.99)
    basalt.box(2.0, 0.52, 0.0, 43.0, 0.18, 20.0, GRANITE_PAVE, 1.04)

    for sign_z in (-1.0, 1.0):
        tz = sign_z * 19.60
        glass.box(0.0, 0.55, tz, 43.6, 11.80, 18.4, GLASS_OFFICE, 1.02, cap_top=False)
        glow.box(0.0, 1.20, tz, 44.0, 9.80, 18.8, DAY_GLOW_GLASS, 1.00, cap_top=False)
        for px in (-22.8, -7.6, 7.6, 22.8):
            for sz_p in (-1.0, 1.0):
                terra.box(px, 0.55, tz + sz_p * 10.3, 2.75, 11.95, 2.05, TERRA_MAIN, 0.99, cap_top=False)
        for sx_p in (-1.0, 1.0):
            terra.box(sx_p * 22.8, 0.55, tz, 2.75, 11.95, 9.6, TERRA_MAIN, 1.00, cap_top=False)
        lime.box(0.0, 5.8, tz, 48.45, 0.72, 22.85, LIME_CREAM, 1.05, cap_top=False)
        lime.box(0.0, 11.80, tz, 48.6, 0.90, 23.0, LIME_LIGHT, 1.06)
        terra.box(0.0, 12.70, tz, 48.4, 0.90, 22.8, TERRA_DARK, 1.00, cap_top=False)

    steel.box(22.2, 11.40, 0.0, 4.6, 0.72, 17.6, STEEL_DARK, 1.02, cap_top=True, cap_bot=True)
    glow.box(22.0, 11.24, 0.0, 3.8, 0.18, 15.6, DAY_GLOW_WARM, 1.05, cap_top=False)

    # 2. Twin Symmetrical Terracotta & Cream-Limestone Banded Towers (y = 13.6..103.6 m)
    # 10 bold Mario Botta alternating terracotta/limestone architectural courses (step = 9.0 m)
    n_tiers = 10
    tier_h = 9.00
    for sign_z in (-1.0, 1.0):
        tz = sign_z * 19.60
        glass.box(0.0, 13.60, tz, 46.2, 90.0, 20.6, GLASS_OFFICE, 1.02, cap_top=False)

        for ti in range(n_tiers):
            y0 = 13.60 + ti * tier_h
            col_t = TERRA_MAIN if (ti % 2 == 0) else TERRA_WARM
            terra.box(0.0, y0, tz, 48.2, 4.45, 22.6, col_t, 1.00, cap_top=False)
            lime.box(0.0, y0 + 4.45, tz, 48.55, 1.30, 22.95, LIME_CREAM, 1.06, cap_top=False)
            if ti % 3 != 1:
                glow.box(0.0, y0 + 5.95, tz, 46.55, 2.40, 20.95, DAY_GLOW_GLASS, 0.96 + 0.06 * (ti % 2), cap_top=False)
            else:
                glow.box(10.5, y0 + 5.95, tz, 23.0, 2.40, 20.95, DAY_GLOW_GLASS, 0.94, cap_top=False)

        # Massive terracotta corner pylons & intermediate vertical piers framing deep punched window bays
        for sx in (-1.0, 1.0):
            for sz_c in (-1.0, 1.0):
                terra.box(sx * 21.6, 13.60, tz + sz_c * 9.0, 5.2, 90.0, 4.8, TERRA_MAIN, 1.01, cap_top=False)
        for px in (-11.0, 11.0):
            for sz_c in (-1.0, 1.0):
                terra.box(px, 13.60, tz + sz_c * 10.65, 3.8, 90.0, 1.65, TERRA_DARK, 0.99, cap_top=False)
        for sx in (-1.0, 1.0):
            steel.box(sx * 23.85, 13.60, tz, 0.95, 90.0, 3.8, STEEL_DARK, 0.96, cap_top=False)
            glass.box(sx * 23.55, 13.60, tz, 0.40, 90.0, 3.2, GLASS_ATRIUM, 1.04, cap_top=False)
            glow.box(sx * 23.72, 15.0, tz, 0.16, 86.0, 2.2, DAY_GLOW_GLASS, 1.02, cap_top=False)

        # 3. Signature Mario Botta Semicircular Recessed Crown Arches (y = 103.6..117.9 m)
        terra.box(0.0, 103.60, tz, 44.6, 13.60, 19.0, TERRA_DARK, 0.96)
        lime.box(0.0, 103.60, tz, 48.6, 1.10, 23.0, LIME_LIGHT, 1.08)
        for sx in (-1.0, 1.0):
            for sz_c in (-1.0, 1.0):
                terra.box(sx * 19.6, 104.70, tz + sz_c * 8.6, 9.2, 13.20, 5.6, TERRA_MAIN, 1.02, cap_top=False)
        build_semicircular_crown_arch(terra, lime, glass, glow, 0.0, tz, 24.15, 105.2, 117.85, 6.2, face_axis="X", face_sign=1.0)
        build_semicircular_crown_arch(terra, lime, glass, glow, 0.0, tz, 24.15, 105.2, 117.85, 6.2, face_axis="X", face_sign=-1.0)
        build_semicircular_crown_arch(terra, lime, glass, glow, 0.0, tz, 11.35, 105.2, 117.85, 10.6, face_axis="Z", face_sign=sign_z)
        terra.box(0.0, 104.70, tz - sign_z * 10.6, 48.2, 13.20, 1.6, TERRA_MAIN, 0.99, cap_top=False)
        lime.box(0.0, 117.15, tz, 48.7, 0.75, 23.1, LIME_LIGHT, 1.08)

    # 4. Towering Central Glazed Steel-Truss Atrium (lx = -20.8..+20.8, lz = -8.2..+8.2)
    glass.box(0.0, 0.55, 0.0, 41.4, 93.45, 16.4, GLASS_ATRIUM, 1.06, cap_top=False)
    glow.box(0.0, 1.40, 0.0, 39.8, 10.2, 14.8, DAY_GLOW_GLASS, 1.04, cap_top=False)
    for y_lb in (30.0, 54.0, 78.0):
        steel.box(0.0, y_lb, 0.0, 42.2, 0.95, 16.8, STEEL_DARK, 1.02, cap_top=False)
        glow.box(0.0, y_lb + 1.05, 0.0, 41.7, 2.40, 14.4, DAY_GLOW_GLASS, 1.02, cap_top=False)

    for sx in (-1.0, 1.0):
        ax = sx * 21.05
        for az in (-7.9, 7.9):
            steel.box(ax, 0.55, az, 0.72, 93.5, 0.72, STEEL_DARK, 1.02, cap_top=False)
        n_xb = 4
        dy_xb = (94.0 - 12.6) / n_xb
        for bi in range(n_xb):
            yb0, yb1 = 12.6 + bi * dy_xb, 12.6 + (bi + 1) * dy_xb
            steel.beam((ax, yb0, -7.8), (ax, yb1, 7.8), 0.38, STEEL_MID, 1.04)
            steel.beam((ax, yb0, 7.8), (ax, yb1, -7.8), 0.38, STEEL_MID, 1.04)
            steel.beam((ax, yb1, -7.9), (ax, yb1, 7.9), 0.38, STEEL_DARK, 1.02)

    # 5. Iconic Top Elevated Skybridge (y = 94.0 .. 114.8 m)
    steel.box(0.0, 93.60, 0.0, 44.8, 1.45, 17.6, STEEL_DARK, 1.04, cap_top=True, cap_bot=True)
    steel.box(0.0, 113.40, 0.0, 45.6, 1.35, 18.0, STEEL_DARK, 1.05, cap_top=True, cap_bot=True)
    glass.box(0.0, 95.05, 0.0, 43.2, 18.35, 16.6, GLASS_SKYBRIDGE, 1.08, cap_top=False)
    glow.box(0.0, 95.80, 0.0, 43.6, 16.80, 16.0, DAY_GLOW_GLASS, 1.10, cap_top=False)
    for sx in (-1.0, 1.0):
        bx = sx * 22.05
        for sy in (100.8, 107.2):
            steel.box(bx, sy, 0.0, 0.65, 0.52, 17.2, STEEL_MID, 1.04, cap_top=False)
        steel.beam((bx, 94.6, -8.2), (bx, 113.6, 0.0), 0.44, STEEL_SILVER, 1.08)
        steel.beam((bx, 113.6, 0.0), (bx, 94.6, 8.2), 0.44, STEEL_SILVER, 1.08)
        steel.beam((bx, 113.6, -8.2), (bx, 94.6, 0.0), 0.38, STEEL_MID, 1.04)
        steel.beam((bx, 94.6, 0.0), (bx, 113.6, 8.2), 0.38, STEEL_MID, 1.04)
        glow.box(bx + sx * 0.45, 113.75, 0.0, 0.24, 0.58, 17.4, DAY_GLOW_WARM, 1.12, cap_top=False)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    terra  = BucketBuilder("Terracotta_Brick_Towers",  roughness=0.78, metallic=0.04)
    lime   = BucketBuilder("Cream_Limestone_Bands",    roughness=0.74, metallic=0.04)
    steel  = BucketBuilder("Dark_Steel_Truss_Frame",   roughness=0.36, metallic=0.74)
    glass  = BucketBuilder("Atrium_Curtainwall_Glass", roughness=0.14, metallic=0.68)
    basalt = BucketBuilder("Basalt_Plinth_Plaza",      roughness=0.80, metallic=0.04)
    glow   = BucketBuilder("Night_Glow_Atrium_Crown",  roughness=0.22, metallic=0.06,
                           emissive_rgb=(1.00, 0.86, 0.58), emissive_strength=2.25)

    build_kyobo_tower(terra, lime, steel, glass, basalt, glow)

    objs = [b.to_object() for b in (terra, lime, steel, glass, basalt, glow)]
    total_tris = sum(len(o.data.polygons) for o in objs)
    print(f"[kyobo-tower] Built {len(objs)} meshes, {total_tris} tris:")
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
    print(f"[kyobo-tower] Exported {OUT_GLB} ({size:,} B / {size/1024:.1f} KiB)")


if __name__ == "__main__":
    main()
