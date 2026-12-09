"""
scripts/blender/gen_seoul_urban_details.py — Blender 4.0.2 Headless Seoul Iconic Urban & Building Details Pack (Track B)

Generates 4 pedestrian-eye-level (1.65m) photorealistic, single-mesh ('Asset'), vertex-colored (COLOR_0),
outward-normal, slope-skirted GLB assets (1:1 meters, Three.js Y-up via export_yup=True;
Blender (x, y, z) -> Three.js (x, z, -y)):
  1. public/models/seoul-convenience-front.glb — Korean 24h convenience store / corner cafe streetfront (<36 KB, <680 tris)
  2. public/models/seoul-rooftop-sign.glb      — Gangnam/Myeongdong/Jongno rooftop LED media billboard frame (<28 KB, <480 tris)
  3. public/models/seoul-subway-totem.glb      — Seoul Metro illuminated pole sign totem (<24 KB, <420 tris)
  4. public/models/seoul-crosswalk-shade.glb   — Seoul giant octagonal crosswalk sunshade canopy (그늘막, <26 KB, <460 tris)

Vertex-color night-glow calibration (100% isolated from existing 18 GLBs in src/props/rooftop-props.js):
  - FASCIA_WH  sRGB(0.95, 0.90, 0.70) at Z=2.75..3.35 -> existing wG warm-white dusk/night fascia glow
  - INTER_GLOW sRGB(0.96, 0.92, 0.80) at Z=0.45..2.55 -> uI warm convenience-store interior dusk/night glow
  - CONV_TEAL  sRGB(0.12, 0.88, 0.76) at Z=1.55..5.65 -> uL emerald-teal fascia stripe glow
  - METRO_TEAL sRGB(0.10, 0.78, 0.78) at Z=1.55..5.65 -> uL Seoul Metro blue-green transit ring glow
  - LED_CYAN   sRGB(0.14, 0.90, 0.95) at Z=1.55..5.65 -> uL rooftop LED cyan band glow
  - LED_CORAL  sRGB(0.90, 0.38, 0.60) at Z=1.55..5.65 -> uL rooftop LED coral band glow (r-b=0.47 < 0.60, 0 red beacon)
  - LED_AMBER  sRGB(0.98, 0.76, 0.44) at Z=1.55..5.65 -> uL rooftop LED amber band glow
  - BACKLIT_WH sRGB(0.93, 0.96, 0.99) at Z=1.55..5.65 -> uL backlit cool-white subway lightbox / LED headline glow
  - REFL_SILV  sRGB(0.96, 0.97, 0.99) at Z=0.82..0.90 -> existing rM retro-reflective mast safety band

Usage:
  /usr/bin/blender --background --python scripts/blender/gen_seoul_urban_details.py
"""
import math
import os
import sys
import bpy
import bmesh
from mathutils import Vector, Matrix

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "public", "models"))
os.makedirs(OUT_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def srgb_to_linear(c):
    if c <= 0.04045:
        return c / 12.92
    return ((c + 0.055) / 1.055) ** 2.4


def make_pbr_material(name, roughness=0.50, metallic=0.25):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Roughness"].default_value = roughness
        bsdf.inputs["Metallic"].default_value = metallic
        vc = nt.nodes.new("ShaderNodeVertexColor")
        vc.layer_name = "Color"
        nt.links.new(vc.outputs["Color"], bsdf.inputs["Base Color"])
    return mat


def add_part(bm, cmap, temp_bm, rgb, smooth=False):
    vmap = {}
    for v in temp_bm.verts:
        nv = bm.verts.new(v.co)
        vmap[v] = nv
        cmap[nv] = rgb
    for f in temp_bm.faces:
        try:
            nf = bm.faces.new([vmap[v] for v in f.verts])
            nf.smooth = smooth
        except ValueError:
            pass
    temp_bm.free()


def make_box(sx, sy, sz, pos, rot=None, omit=""):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co.x *= sx
        v.co.y *= sy
        v.co.z *= sz
    if omit:
        bm.faces.ensure_lookup_table()
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        rm = [
            f for f in bm.faces
            if ("b" in omit and f.normal.z < -0.9)
            or ("t" in omit and f.normal.z > 0.9)
            or ("r" in omit and f.normal.y > 0.9)
            or ("f" in omit and f.normal.y < -0.9)
            or ("x" in omit and abs(f.normal.x) > 0.9)
        ]
        if rm:
            bmesh.ops.delete(bm, geom=rm, context='FACES_ONLY')
    xf = Matrix.Translation(Vector(pos))
    if rot is not None:
        xf = xf @ rot.to_4x4()
    bmesh.ops.transform(bm, matrix=xf, verts=bm.verts)
    if not omit:
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def make_cyl(r_bot, r_top, depth, segs, pos, rot=None, cap=True, cap_bot=True):
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm, cap_ends=cap, cap_tris=False, segments=segs,
        radius1=r_bot, radius2=r_top, depth=depth,
    )
    if cap and not cap_bot:
        bm.faces.ensure_lookup_table()
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bot = [f for f in bm.faces if f.normal.z < -0.9]
        if bot:
            bmesh.ops.delete(bm, geom=bot, context='FACES_ONLY')
    xf = Matrix.Translation(Vector(pos))
    if rot is not None:
        xf = xf @ rot.to_4x4()
    bmesh.ops.transform(bm, matrix=xf, verts=bm.verts)
    if cap and cap_bot:
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def make_strut(p0, p1, radius, segs=4, cap=False):
    v0, v1 = Vector(p0), Vector(p1)
    dv = v1 - v0
    L = dv.length
    mid = (v0 + v1) * 0.5
    q = Vector((0, 0, 1)).rotation_difference(dv.normalized())
    return make_cyl(radius, radius, L, segs, mid, rot=q.to_matrix(), cap=cap)


def make_quad_xz(x0, x1, z0, z1, y, face_s):
    """Outward quad on constant-Y plane facing +Y (face_s > 0) or -Y (face_s < 0)."""
    bm = bmesh.new()
    v0 = bm.verts.new((x0, y, z0))
    v1 = bm.verts.new((x1, y, z0))
    v2 = bm.verts.new((x1, y, z1))
    v3 = bm.verts.new((x0, y, z1))
    f = bm.faces.new((v0, v3, v2, v1) if face_s > 0 else (v0, v1, v2, v3))
    f.normal_update()
    if f.normal.y * face_s < 0:
        f.normal_flip()
    return bm


def make_disc_ring_xz(cx, cz, y, r_in, r_out, segs, face_s):
    """Flat annular ring in XZ plane at constant Y facing +Y (face_s > 0) or -Y (face_s < 0)."""
    bm = bmesh.new()
    v_in, v_out = [], []
    for k in range(segs):
        a = (2.0 * math.pi * k) / segs
        ca, sa = math.cos(a), math.sin(a)
        v_in.append(bm.verts.new((cx + ca * r_in, y, cz + sa * r_in)))
        v_out.append(bm.verts.new((cx + ca * r_out, y, cz + sa * r_out)))
    for k in range(segs):
        nk = (k + 1) % segs
        f = bm.faces.new((v_in[k], v_out[k], v_out[nk], v_in[nk]))
        f.normal_update()
        if f.normal.y * face_s < 0:
            f.normal_flip()
    return bm


def finalize_and_export(filename, bm, cmap, roughness=0.48, metallic=0.25, *, illustrative=False):
    mesh = bpy.data.meshes.new("Asset")
    bm.to_mesh(mesh)
    col_attr = mesh.color_attributes.new(name="Color", type='BYTE_COLOR', domain='POINT')
    bm.verts.ensure_lookup_table()
    idx_cols = [cmap.get(v, (0.5, 0.5, 0.5)) for v in bm.verts]
    bm.free()

    for vi, (r, g, b) in enumerate(idx_cols):
        col_attr.data[vi].color = (srgb_to_linear(r), srgb_to_linear(g), srgb_to_linear(b), 1.0)

    mat = make_pbr_material("AssetPBR", roughness=roughness, metallic=metallic)
    mesh.materials.append(mat)
    obj = bpy.data.objects.new("Asset", mesh)
    bpy.context.collection.objects.link(obj)
    if illustrative:
        obj["provenance"] = "illustrative"
        obj["placement"] = "unplaced"

    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj

    out_path = os.path.join(OUT_DIR, filename)
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format='GLB',
        use_selection=True,
        export_apply=True,
        export_yup=True,
        export_normals=True,
        export_texcoords=False,
        export_attributes=True,
        export_materials='EXPORT',
        export_lights=False,
        export_cameras=False,
        export_animations=False,
        export_extras=illustrative,
    )
    tris = sum(len(p.vertices) - 2 for p in mesh.polygons)
    fsize = os.path.getsize(out_path)
    print(f"[gen_seoul_urban_details] {filename:28s} -> {tris:4d} tris, {fsize / 1024:5.1f} KB")
    return tris, fsize


# ── 1. Korean 24h Convenience Store / Corner Cafe Streetfront (한국 편의점,카페 1층 전면) ──
# 5.40m wide (X: -2.70..+2.70) x 3.42m tall (Z: -0.40..+3.42), max overhang 1.22m (Blender -Y = Three.js +Z).
def build_seoul_convenience_front():
    clear_scene()
    bm, cmap = bmesh.new(), {}

    FRAME_DK   = (0.14, 0.16, 0.19)  # Sleek charcoal-anthracite anodized aluminum storefront frame
    GRANITE_DK = (0.24, 0.25, 0.27)  # Honed dark-granite foundation plinth (-0.40m skirt)
    SILV_BRUSH = (0.72, 0.75, 0.78)  # Brushed stainless door push-bar, threshold & shelf trim
    GLASS_TINT = (0.16, 0.34, 0.48)  # Reflective blue-teal sliding glass door & upper glass transom (c.b>c.r!)
    FASCIA_WH  = (0.95, 0.90, 0.70)  # Illuminated warm-white top fascia signboard (triggers wG at night ONLY!)
    CONV_TEAL  = (0.12, 0.88, 0.76)  # Sleek Korean convenience emerald-teal stripe (triggers uL at night ONLY!)
    INTER_GLOW = (0.96, 0.92, 0.80)  # Recessed bright interior wall & drink-cooler glow (triggers uI at night ONLY!)
    SHELF_MET  = (0.34, 0.36, 0.40)  # Interior metallic shelf trays & mullion shadows
    SNACK_ORG  = (0.80, 0.46, 0.20)  # Warm packaged snack blocks (ramen/chips)
    SNACK_MINT = (0.34, 0.68, 0.56)  # Chilled tea/beverage cans & bottles
    SNACK_BLUE = (0.30, 0.52, 0.76)  # Sports/water bottle packs
    SNACK_RED  = (0.72, 0.28, 0.30)  # Cup-noodle / cola packs (lin r-b < 0.40 -> 0 beacon!)
    WOOD_CAFE  = (0.60, 0.40, 0.22)  # Warm oiled-oak outdoor bistro table & cafe chair seats/backs
    WOOD_DK    = (0.36, 0.23, 0.13)  # Bistro edge trim & easel frame

    # 1) Ground Plinth Skirt (-0.40 .. +0.12m) & Stainless Entrance Threshold
    add_part(bm, cmap, make_box(5.40, 0.48, 0.52, (0.0, -0.06, -0.14), omit="br"), GRANITE_DK)
    add_part(bm, cmap, make_box(1.36, 0.38, 0.05, (0.84, -0.26, 0.025), omit="br"), SILV_BRUSH)

    # 2) Storefront Structural Backing & Dark Aluminum Pilasters (X = -2.70 .. +2.70m, Z = 0.12 .. 2.68m)
    add_part(bm, cmap, make_box(5.36, 0.16, 2.56, (0.0, 0.08, 1.40), omit="br"), FRAME_DK)
    for px in (-2.58, 0.10, 1.56, 2.58):
        w = 0.24 if abs(px) > 2.0 else 0.10
        add_part(bm, cmap, make_box(w, 0.34, 2.58, (px, -0.11, 1.40), omit="br"), FRAME_DK)
    # Continuous bottom kickplate sill under display windows (left display & right cafe nook)
    add_part(bm, cmap, make_box(2.58, 0.32, 0.34, (-1.24, -0.11, 0.28), omit="br"), FRAME_DK)
    add_part(bm, cmap, make_box(0.98, 0.32, 0.34, (2.07, -0.11, 0.28), omit="br"), FRAME_DK)

    # 3) Main Left Display Window (X = -2.46 .. +0.05m, Z = 0.45 .. 2.60m):
    # Recessed glowing interior backplane (uI) + 3-tier Korean snack/drink shelves + glossy upper glass reflection strip
    add_part(bm, cmap, make_quad_xz(-2.45, 0.04, 0.48, 2.54, -0.04, -1.0), INTER_GLOW)
    # 3 Horizontal metallic shelf decks + crisp colorful snack/drink packs + glowing under-shelf LED strips
    shelf_zs = (0.78, 1.30, 1.82)
    row_cols = (
        (SNACK_BLUE, SNACK_MINT, SNACK_RED, SNACK_ORG),
        (SNACK_MINT, SNACK_ORG, SNACK_BLUE, SNACK_RED),
        (SNACK_ORG, SNACK_RED, SNACK_MINT, SNACK_BLUE),
    )
    for si, sz in enumerate(shelf_zs):
        add_part(bm, cmap, make_box(2.44, 0.14, 0.040, (-1.20, -0.11, sz), omit="br"), SHELF_MET)
        add_part(bm, cmap, make_quad_xz(-2.42, 0.02, sz - 0.04, sz - 0.015, -0.185, -1.0), INTER_GLOW)
        for bi, col in enumerate(row_cols[si]):
            bx = -2.14 + bi * 0.62
            bh = 0.20 if (bi + si) % 2 == 0 else 0.25
            add_part(bm, cmap, make_box(0.42, 0.09, bh, (bx, -0.10, sz + 0.02 + bh * 0.5), omit="br"), col)
    # Upper glossy blue-teal glass transom band & thin vertical frameless mullion (gives crisp glass specular!)
    add_part(bm, cmap, make_quad_xz(-2.45, 0.04, 2.28, 2.58, -0.22, -1.0), GLASS_TINT)
    add_part(bm, cmap, make_box(2.52, 0.06, 0.055, (-1.20, -0.24, 2.26), omit="r"), FRAME_DK)
    add_part(bm, cmap, make_box(0.045, 0.06, 2.12, (-1.20, -0.24, 1.52), omit="r"), SILV_BRUSH)

    # 4) Sliding Automatic Glass Entrance Door (X = +0.15 .. +1.51m, Z = 0.05 .. 2.60m)
    # Warm glowing interior glass view in front of door backing + glossy blue-teal top/bottom glass bands + silver push bar!
    add_part(bm, cmap, make_quad_xz(0.18, 1.48, 0.14, 2.28, -0.17, -1.0), GLASS_TINT)
    add_part(bm, cmap, make_quad_xz(0.24, 0.78, 0.42, 2.08, -0.195, -1.0), INTER_GLOW)
    add_part(bm, cmap, make_quad_xz(0.88, 1.42, 0.42, 2.08, -0.195, -1.0), INTER_GLOW)
    # Door perimeter sash, center meeting stile, silver push-bar & overhead auto-door sensor box
    add_part(bm, cmap, make_box(1.36, 0.06, 0.12, (0.83, -0.21, 0.11), omit="br"), SILV_BRUSH)
    add_part(bm, cmap, make_box(0.055, 0.06, 2.18, (0.83, -0.21, 1.21), omit="r"), FRAME_DK)
    add_part(bm, cmap, make_box(1.18, 0.065, 0.06, (0.83, -0.26, 1.04), omit="r"), SILV_BRUSH)
    add_part(bm, cmap, make_box(1.42, 0.18, 0.24, (0.83, -0.22, 2.44), omit="r"), FRAME_DK)
    add_part(bm, cmap, make_box(0.28, 0.08, 0.06, (0.83, -0.32, 2.40), omit="r"), SILV_BRUSH)

    # 5) Right Cafe Corner Window behind Outdoor Bistro Set (X = +1.61 .. +2.48m)
    add_part(bm, cmap, make_quad_xz(1.62, 2.46, 0.48, 2.54, -0.05, -1.0), INTER_GLOW)
    add_part(bm, cmap, make_quad_xz(1.62, 2.46, 2.22, 2.56, -0.21, -1.0), GLASS_TINT)
    add_part(bm, cmap, make_box(0.86, 0.16, 0.065, (2.04, -0.18, 1.02), omit="r"), WOOD_CAFE)

    # 6) Crisp Modern Illuminated Top Fascia Signboard Band (Z = 2.66 .. 3.42m, Y = +0.10 .. -0.44m)
    add_part(bm, cmap, make_box(5.40, 0.52, 0.74, (0.0, -0.16, 3.03), omit="r"), FRAME_DK)
    add_part(bm, cmap, make_box(5.48, 0.58, 0.06, (0.0, -0.18, 3.40), omit="b"), SILV_BRUSH)
    # Glowing warm-white main signboard band (wG, Z=2.88..3.28m) + vibrant emerald-teal stripe (uL, Z=2.73..2.87m & 3.29..3.35m)
    add_part(bm, cmap, make_quad_xz(-2.60, 2.60, 2.88, 3.28, -0.426, -1.0), FASCIA_WH)
    add_part(bm, cmap, make_quad_xz(-2.62, 2.62, 2.73, 2.87, -0.428, -1.0), CONV_TEAL)
    add_part(bm, cmap, make_quad_xz(-2.62, 2.62, 3.29, 3.35, -0.428, -1.0), CONV_TEAL)
    # Side fascia returns (left/right ends) so fascia looks illuminated from sidewalk angles!
    for sx in (-1.0, 1.0):
        add_part(bm, cmap, make_box(0.03, 0.34, 0.14, (sx * 2.705, -0.22, 2.80)), CONV_TEAL)
    # Clean stylized geometric signboard blocks on fascia (no copyrighted text/logos)
    for bx, bw in ((-1.92, 0.42), (-1.36, 0.34), (-0.86, 0.44), (1.72, 0.62)):
        add_part(bm, cmap, make_quad_xz(bx - bw * 0.5, bx + bw * 0.5, 2.98, 3.18, -0.432, -1.0), FRAME_DK)
    # Recessed warm soffit downlight strip under fascia overhang (Z=2.65m, below 2.75m -> golden warm wash!)
    add_part(bm, cmap, make_box(4.80, 0.14, 0.04, (0.0, -0.32, 2.65), omit="t"), FASCIA_WH)

    # 7) Authentic Korean Convenience/Cafe Sidewalk Bistro Table + Twin Chairs (right recess, max Y = -1.21m <= 1.25m!)
    tx, ty = 2.04, -0.85
    add_part(bm, cmap, make_cyl(0.20, 0.18, 0.38, 6, (tx, ty, -0.17), cap_bot=False), FRAME_DK, smooth=True)
    add_part(bm, cmap, make_cyl(0.045, 0.040, 0.70, 6, (tx, ty, 0.36), cap=False), FRAME_DK, smooth=True)
    add_part(bm, cmap, make_cyl(0.36, 0.36, 0.055, 8, (tx, ty, 0.73)), WOOD_CAFE, smooth=True)

    for sx, yaw_deg in ((-1.0, 22.0), (1.0, -22.0)):
        cx = tx + sx * 0.48
        cy = -0.86
        rot_c = Matrix.Rotation(math.radians(yaw_deg), 3, 'Z')
        add_part(bm, cmap, make_cyl(0.034, 0.030, 0.80, 5, (cx, cy, 0.05), cap=False), FRAME_DK, smooth=True)
        add_part(bm, cmap, make_box(0.38, 0.36, 0.048, (cx, cy, 0.46), rot=rot_c), WOOD_CAFE)
        back_off = rot_c @ Vector((sx * 0.16, 0.0, 0.0))
        add_part(bm, cmap, make_strut((cx + back_off.x, cy + back_off.y, 0.46),
                                      (cx + back_off.x * 1.12, cy + back_off.y * 1.12, 0.86), 0.022, 4), FRAME_DK)
        add_part(bm, cmap, make_box(0.045, 0.36, 0.20,
                                    (cx + back_off.x * 1.12, cy + back_off.y * 1.12, 0.80), rot=rot_c), WOOD_CAFE)

    # Compact sidewalk cafe menu A-frame board at left corner (X = -2.28m, Y = -0.64m, -0.30m leg skirt)
    ex, ey = -2.28, -0.64
    add_part(bm, cmap, make_box(0.46, 0.04, 1.06, (ex, ey - 0.10, 0.22),
                                rot=Matrix.Rotation(math.radians(10.0), 3, 'X'), omit="b"), WOOD_DK)
    add_part(bm, cmap, make_box(0.46, 0.04, 1.06, (ex, ey + 0.10, 0.22),
                                rot=Matrix.Rotation(math.radians(-10.0), 3, 'X'), omit="b"), WOOD_DK)
    add_part(bm, cmap, make_quad_xz(ex - 0.18, ex + 0.18, 0.26, 0.68, ey - 0.14, -1.0), FRAME_DK)

    return finalize_and_export("seoul-convenience-front.glb", bm, cmap, roughness=0.45, metallic=0.28)


# ── 2. Gangnam / Myeongdong / Jongno Rooftop LED Media Billboard Frame (옥상 대형 LED 전광판) ──
# 9.50m wide (X: -4.75..+4.75) x 5.75m tall (Z: -0.35..+5.75), front LED faces -Y (Three.js +Z).
def build_seoul_rooftop_sign():
    clear_scene()
    bm, cmap = bmesh.new(), {}

    STEEL_GALV = (0.58, 0.61, 0.64)  # Galvanized space-frame steel truss & catwalk rails
    STEEL_DK   = (0.22, 0.24, 0.28)  # Heavy base anchor plates & structural cross-girders
    BEZEL_BLK  = (0.11, 0.12, 0.14)  # Sleek recessed matte-black aluminum LED cabinet bezel
    SCREEN_BG  = (0.08, 0.12, 0.20)  # Glossy deep-navy LED panel off-pixel backdrop (c.b>c.r!)
    LED_CYAN   = (0.14, 0.90, 0.95)  # High-contrast cyan LED media wave (uL night glow!)
    LED_CORAL  = (0.90, 0.38, 0.60)  # Vibrant coral-magenta LED accent panel (uL night glow, 0 beacon!)
    LED_AMBER  = (0.98, 0.76, 0.44)  # Warm amber-gold LED ticker/graphic band (uL night glow!)
    BACKLIT_WH = (0.93, 0.96, 0.99)  # Crisp backlit white headline/graphic bars (uL night glow!)

    # 1) 4 Galvanized Steel Main Columns + Rear Diagonal Space-Frame Truss Braces (-0.35m footing skirt)
    col_xs = (-3.95, -1.35, 1.35, 3.95)
    for cx in col_xs:
        # Front & rear anchor plinth footings (-0.35 .. +0.16m)
        add_part(bm, cmap, make_box(0.46, 0.46, 0.51, (cx, -0.02, -0.095), omit="b"), STEEL_DK)
        add_part(bm, cmap, make_box(0.42, 0.42, 0.48, (cx,  1.52, -0.11), omit="b"), STEEL_DK)
        # Main vertical H-column + angled rear compression brace + horizontal tie strut
        add_part(bm, cmap, make_box(0.20, 0.22, 5.45, (cx, -0.02, 2.75), omit="bt"), STEEL_GALV)
        add_part(bm, cmap, make_strut((cx, 1.52, 0.08), (cx, 0.04, 4.90), 0.085, 3), STEEL_GALV, smooth=True)
        add_part(bm, cmap, make_strut((cx, 1.05, 1.25), (cx, 0.04, 1.25), 0.065, 3), STEEL_DK, smooth=True)
        add_part(bm, cmap, make_strut((cx, 0.58, 3.10), (cx, 0.04, 3.10), 0.060, 3), STEEL_DK, smooth=True)

    # Rear longitudinal space-frame horizontal girders + diagonal X-bracing across the 3 bays
    for gz in (1.28, 3.10, 4.88):
        gy = 0.06 if gz > 2.0 else 0.14
        add_part(bm, cmap, make_box(8.10, 0.14, 0.16, (0.0, gy, gz), omit="x"), STEEL_DK)
    for i in range(3):
        x0, x1 = col_xs[i], col_xs[i + 1]
        add_part(bm, cmap, make_strut((x0, 0.08, 1.32), (x1, 0.08, 3.06), 0.045, 3), STEEL_GALV, smooth=True)
        add_part(bm, cmap, make_strut((x1, 0.08, 3.14), (x0, 0.08, 4.84), 0.045, 3), STEEL_GALV, smooth=True)

    # 2) Maintenance Catwalk Deck & Safety Handrail (Z = 1.18m, Y = +0.18..+0.96m)
    add_part(bm, cmap, make_box(8.80, 0.78, 0.08, (0.0, 0.56, 1.18), omit="b"), STEEL_DK)
    add_part(bm, cmap, make_box(8.84, 0.06, 0.06, (0.0, 0.94, 2.14), omit="bx"), STEEL_GALV)
    add_part(bm, cmap, make_box(8.84, 0.05, 0.05, (0.0, 0.94, 1.66), omit="bx"), STEEL_GALV)
    for rx in (-4.36, -2.65, -0.90, 0.90, 2.65, 4.36):
        add_part(bm, cmap, make_box(0.05, 0.05, 0.98, (rx, 0.94, 1.67), omit="bt"), STEEL_GALV)

    # 3) Sleek Recessed Dark-Aluminum LED Media Cabinet & Bezel Frame (9.50m x 4.08m, Z = 1.62..5.70m)
    # Rear cabinet shell + projecting front perimeter bezel frame (creating recessed screen depth!)
    add_part(bm, cmap, make_box(9.50, 0.44, 4.06, (0.0, -0.26, 3.66)), BEZEL_BLK)
    # Recessed perimeter bezel lip projecting forward to y = -0.60m
    add_part(bm, cmap, make_box(9.56, 0.16, 0.22, (0.0, -0.52, 5.64), omit="r"), BEZEL_BLK)   # top hood
    add_part(bm, cmap, make_box(9.56, 0.14, 0.18, (0.0, -0.51, 1.68), omit="r"), BEZEL_BLK)   # bottom sill
    for sx in (-1.0, 1.0):
        add_part(bm, cmap, make_box(0.20, 0.14, 3.84, (sx * 4.68, -0.51, 3.66), omit="btr"), BEZEL_BLK)

    # 4) Vibrant Multi-Band High-Contrast Cyan / Coral / Amber Seoul Media LED Display (y = -0.49m, Z = 1.78..5.52m)
    add_part(bm, cmap, make_quad_xz(-4.56, 4.56, 1.78, 5.52, -0.490, -1.0), SCREEN_BG)

    # Bold Cyan-Blue architectural media wave / left hero block & upper sky band
    add_part(bm, cmap, make_quad_xz(-4.42, -0.75, 2.75, 5.36, -0.496, -1.0), LED_CYAN)
    add_part(bm, cmap, make_quad_xz(-0.62,  4.42, 4.62, 5.36, -0.496, -1.0), LED_CYAN)
    # Bold Coral-Magenta kinetic media panel (right-center hero block)
    add_part(bm, cmap, make_quad_xz(-0.62,  2.55, 2.75, 4.48, -0.496, -1.0), LED_CORAL)
    # Warm Amber-Gold dynamic highlight block & full-width lower LED ticker band
    add_part(bm, cmap, make_quad_xz( 2.68,  4.42, 2.75, 4.48, -0.496, -1.0), LED_AMBER)
    add_part(bm, cmap, make_quad_xz(-4.42,  4.42, 1.92, 2.58, -0.496, -1.0), LED_AMBER)
    # Crisp Backlit White abstract graphic bars / typography blocks inside the media display
    add_part(bm, cmap, make_quad_xz(-4.08, -1.15, 4.35, 4.78, -0.502, -1.0), BACKLIT_WH)
    add_part(bm, cmap, make_quad_xz(-4.08, -2.10, 3.72, 4.06, -0.502, -1.0), BACKLIT_WH)
    add_part(bm, cmap, make_quad_xz(-0.26,  2.18, 3.45, 3.86, -0.502, -1.0), BACKLIT_WH)
    add_part(bm, cmap, make_quad_xz(-4.05,  1.20, 2.12, 2.38, -0.502, -1.0), BACKLIT_WH)
    # Dark graphic cutout stripes over cyan/coral for crisp digital billboard rhythm
    add_part(bm, cmap, make_quad_xz(-4.08, -1.45, 3.12, 3.38, -0.502, -1.0), SCREEN_BG)
    add_part(bm, cmap, make_quad_xz( 2.98,  4.12, 3.25, 3.98, -0.502, -1.0), SCREEN_BG)

    return finalize_and_export("seoul-rooftop-sign.glb", bm, cmap, roughness=0.40, metallic=0.42)


# ── 3. Seoul Metro Illuminated Pole Sign Totem (서울 지하철역 폴사인) ────────────
# 0.86m wide x 4.42m tall x 0.26m deep, double-sided (-Y & +Y), -0.35m granite base skirt.
def build_seoul_subway_totem():
    clear_scene()
    bm, cmap = bmesh.new(), {}

    GRANITE_DK = (0.24, 0.25, 0.27)  # Honed dark Korean granite anchor plinth (-0.35m skirt)
    ANTHRACITE = (0.16, 0.18, 0.21)  # Seoul Design anthracite-gray anodized aluminum trim & bezel
    SILV_BRUSH = (0.72, 0.75, 0.78)  # Sleek brushed-silver aluminum totem spine & caps
    SLATE_BAR  = (0.22, 0.26, 0.32)  # Wayfinding dark slate header & stylized rail bars
    METRO_TEAL = (0.10, 0.78, 0.78)  # Iconic Seoul Metro blue-green transit ring (triggers uL at night!)
    BACKLIT_WH = (0.93, 0.96, 0.99)  # Crisp cool-white backlit transit & wayfinding faces (triggers uL at night!)

    # 1) Granite Anchor Base Plinth (-0.35 .. +0.18m) + Chamfered Anthracite Boot (0.18 .. 0.50m)
    add_part(bm, cmap, make_box(0.46, 0.34, 0.53, (0.0, 0.0, -0.085), omit="b"), GRANITE_DK)
    add_part(bm, cmap, make_box(0.36, 0.26, 0.32, (0.0, 0.0, 0.34), omit="b"), ANTHRACITE)

    # 2) Sleek Brushed-Silver & Anthracite Rectangular Totem Column (Z = 0.50 .. 3.44m)
    add_part(bm, cmap, make_box(0.22, 0.16, 2.96, (0.0, 0.0, 1.97), omit="bt"), SILV_BRUSH)
    for sx in (-1.0, 1.0):
        add_part(bm, cmap, make_box(0.045, 0.20, 2.94, (sx * 0.125, 0.0, 1.97), omit="bt"), ANTHRACITE)

    # 3) Lower Double-Sided Directional Wayfinding Panel (Z = 1.62 .. 2.68m, width 0.56m)
    add_part(bm, cmap, make_box(0.56, 0.18, 1.06, (0.0, 0.0, 2.15)), ANTHRACITE)
    add_part(bm, cmap, make_box(0.58, 0.20, 0.04, (0.0, 0.0, 2.69)), SILV_BRUSH)
    add_part(bm, cmap, make_box(0.58, 0.20, 0.04, (0.0, 0.0, 1.61)), SILV_BRUSH)
    for face_s in (-1.0, 1.0):
        fy = face_s * 0.094
        add_part(bm, cmap, make_quad_xz(-0.24, 0.24, 1.68, 2.62, fy, face_s), BACKLIT_WH)
        add_part(bm, cmap, make_quad_xz(-0.24, 0.24, 2.46, 2.62, fy + face_s * 0.004, face_s), SLATE_BAR)
        add_part(bm, cmap, make_quad_xz(-0.24, 0.24, 2.40, 2.46, fy + face_s * 0.004, face_s), METRO_TEAL)
        # Clean minimal directional indicator bars (no unreadable text)
        for row_z, rw in ((2.20, 0.34), (2.02, 0.28), (1.84, 0.32)):
            add_part(bm, cmap, make_quad_xz(-0.18, -0.18 + rw, row_z - 0.028, row_z + 0.028, fy + face_s * 0.004, face_s), SLATE_BAR)

    # 4) Upper Illuminated Seoul Metro Pill / Octagonal-Circular Transit Header Box (Z = 3.44 .. 4.42m, width 0.86m)
    add_part(bm, cmap, make_box(0.86, 0.24, 0.94, (0.0, 0.0, 3.93)), ANTHRACITE)
    add_part(bm, cmap, make_box(0.90, 0.26, 0.05, (0.0, 0.0, 4.41)), SILV_BRUSH)
    add_part(bm, cmap, make_box(0.90, 0.26, 0.05, (0.0, 0.0, 3.45)), SILV_BRUSH)
    # Brushed-silver side accent fins on header
    for sx in (-1.0, 1.0):
        add_part(bm, cmap, make_box(0.035, 0.26, 0.90, (sx * 0.44, 0.0, 3.93), omit="bt"), SILV_BRUSH)

    # Front & Rear Glowing Backlit White Face + Bold Seoul Metro Blue-Green Circular Transit Ring
    for face_s in (-1.0, 1.0):
        fy = face_s * 0.124
        add_part(bm, cmap, make_quad_xz(-0.38, 0.38, 3.53, 4.33, fy, face_s), BACKLIT_WH)
        # Bold 12-sided Seoul Metro blue-green transit ring (r_in=0.22, r_out=0.33, center z=3.95m)
        add_part(bm, cmap, make_disc_ring_xz(0.0, 3.95, fy + face_s * 0.005, 0.22, 0.33, 12, face_s), METRO_TEAL)
        # Stylized minimalist subway-front emblem inside the ring (upper windshield + twin headlights)
        add_part(bm, cmap, make_quad_xz(-0.10, 0.10, 3.96, 4.08, fy + face_s * 0.006, face_s), SLATE_BAR)
        add_part(bm, cmap, make_quad_xz(-0.12, 0.12, 3.84, 3.94, fy + face_s * 0.006, face_s), ANTHRACITE)
        # Lower transit line color accent bar across header bottom
        add_part(bm, cmap, make_quad_xz(-0.34, 0.34, 3.55, 3.60, fy + face_s * 0.005, face_s), METRO_TEAL)

    return finalize_and_export("seoul-subway-totem.glb", bm, cmap, roughness=0.38, metallic=0.42)


# ── 4. Seoul Giant Crosswalk Sunshade Canopy (횡단보도 대형 그늘막 쉼터) ────────
# 3.40m octagonal span (R = 1.70m) x 3.08m tall, -0.35m granite ballast skirt.
def build_seoul_crosswalk_shade(*, finished_hem=False):
    clear_scene()
    bm, cmap = bmesh.new(), {}

    GRANITE_DK = (0.22, 0.23, 0.25)  # Heavy charcoal granite octagonal ballast base (-0.35m skirt)
    GRANITE_LT = (0.34, 0.35, 0.37)  # Chamfered granite base top cap
    MAST_DK    = (0.16, 0.18, 0.20)  # Dark powder-coated central steel mast & hubs
    RIB_ALUM   = (0.72, 0.75, 0.78)  # Crisp radial brushed-aluminum canopy ribs & stretcher struts
    REFL_SILV  = (0.96, 0.97, 0.99)  # High-vis reflective pedestrian safety ring on mast (Z=0.84..0.90 -> rM!)
    NAVY_A     = (0.14, 0.22, 0.35)  # Iconic Seoul crosswalk sunshade deep navy-blue canopy fabric (gore A)
    NAVY_B     = (0.17, 0.25, 0.38)  # Subtle alternating panel shade (gore B, gives crisp octagonal ribs!)
    NAVY_UNDER = (0.22, 0.29, 0.40)  # Lighter sky-lit underside canopy lining (cleanly visible from 1.65m!)
    CREAM_TRIM = (0.86, 0.84, 0.78)  # Crisp warm-cream perimeter valance trim & wind-vent collar

    # 1) Heavy Charcoal Granite Octagonal Ballast Base (-0.35 .. +0.36m) + Bolted Flange Collar
    add_part(bm, cmap, make_cyl(0.45, 0.42, 0.65, 8, (0.0, 0.0, -0.025), cap_bot=False), GRANITE_DK)
    add_part(bm, cmap, make_cyl(0.42, 0.36, 0.06, 8, (0.0, 0.0, 0.33), cap_bot=False), GRANITE_LT)
    add_part(bm, cmap, make_cyl(0.16, 0.13, 0.09, 8, (0.0, 0.0, 0.405), cap_bot=False), MAST_DK, smooth=True)

    # 2) Dark Powder-Coated Central Steel Mast (Z = 0.44 .. 2.98m) + Safety Ring + Folding Hubs
    add_part(bm, cmap, make_cyl(0.068, 0.056, 2.54, 8, (0.0, 0.0, 1.71), cap=False), MAST_DK, smooth=True)
    # High-vis reflective silver pedestrian safety collar at waist/eye level (Z = 0.84 .. 0.90m -> rM night glint!)
    add_part(bm, cmap, make_cyl(0.072, 0.072, 0.06, 8, (0.0, 0.0, 0.87), cap=False), REFL_SILV, smooth=True)
    # Folding crank collar (Z = 1.68m) + lower stretcher runner hub (Z = 2.26m) + upper rib crown hub (Z = 2.92m)
    add_part(bm, cmap, make_cyl(0.095, 0.088, 0.10, 8, (0.0, 0.0, 1.68)), MAST_DK, smooth=True)
    add_part(bm, cmap, make_cyl(0.115, 0.110, 0.11, 8, (0.0, 0.0, 2.26)), RIB_ALUM, smooth=True)
    add_part(bm, cmap, make_cyl(0.110, 0.095, 0.10, 8, (0.0, 0.0, 2.92)), MAST_DK, smooth=True)

    # 3) 8 Crisp Radial Aluminum Canopy Ribs + 8 Diagonal Stretcher Support Struts (visible from 1.65m!)
    R_OUT = 1.70
    Z_EAVE = 2.34
    Z_TOP = 2.92
    for k in range(8):
        ang = (2.0 * math.pi * k) / 8.0
        ca, sa = math.cos(ang), math.sin(ang)
        # Main radial canopy rib tucked right beneath the fabric shell
        p_apex = (ca * 0.09, sa * 0.09, Z_TOP - 0.03)
        p_mid  = (ca * 0.96, sa * 0.96, 2.61)
        p_tip  = (ca * (R_OUT - 0.03), sa * (R_OUT - 0.03), Z_EAVE - 0.02)
        add_part(bm, cmap, make_strut(p_apex, p_tip, 0.022, 3), RIB_ALUM, smooth=True)
        # Diagonal aluminum stretcher strut from lower runner collar to mid-rib
        add_part(bm, cmap, make_strut((ca * 0.10, sa * 0.10, 2.26), p_mid, 0.017, 3), RIB_ALUM, smooth=True)

    # 4) Taut Octagonal Navy-Blue Canopy Shell (Upper Roof + Lighter Shaded Underside + Cream Valance Skirt)
    # Build main octagonal canopy with 2 rings (outer eave -> upper vent opening) so alternating gores pop crisply
    R_VENT_IN = 0.34
    Z_VENT_BASE = 2.84
    for k in range(8):
        a0 = (2.0 * math.pi * k) / 8.0
        a1 = (2.0 * math.pi * ((k + 1) % 8)) / 8.0
        c0, s0 = math.cos(a0), math.sin(a0)
        c1, s1 = math.cos(a1), math.sin(a1)
        gore_col = NAVY_A if (k & 1) == 0 else NAVY_B

        # Top outward panel
        g_top = bmesh.new()
        v0 = g_top.verts.new((c0 * R_OUT, s0 * R_OUT, Z_EAVE))
        v1 = g_top.verts.new((c1 * R_OUT, s1 * R_OUT, Z_EAVE))
        v2 = g_top.verts.new((c1 * R_VENT_IN, s1 * R_VENT_IN, Z_VENT_BASE))
        v3 = g_top.verts.new((c0 * R_VENT_IN, s0 * R_VENT_IN, Z_VENT_BASE))
        f = g_top.faces.new((v0, v1, v2, v3))
        f.normal_update()
        if f.normal.z < 0:
            f.normal_flip()
        add_part(bm, cmap, g_top, gore_col)

        # Downward underside lining (offset -0.015m so zero z-fighting and crisp view from 1.65m!)
        g_bot = bmesh.new()
        u0 = g_bot.verts.new((c0 * R_OUT, s0 * R_OUT, Z_EAVE - 0.014))
        u1 = g_bot.verts.new((c1 * R_OUT, s1 * R_OUT, Z_EAVE - 0.014))
        u2 = g_bot.verts.new((c1 * R_VENT_IN, s1 * R_VENT_IN, Z_VENT_BASE - 0.014))
        u3 = g_bot.verts.new((c0 * R_VENT_IN, s0 * R_VENT_IN, Z_VENT_BASE - 0.014))
        fb = g_bot.faces.new((u0, u3, u2, u1))
        fb.normal_update()
        if fb.normal.z > 0:
            fb.normal_flip()
        add_part(bm, cmap, g_bot, NAVY_UNDER)

        # Crisp Cream-Trimmed Perimeter Valance Drop (outer + inner faces, Z = 2.20 .. 2.34m)
        val_top_z = Z_EAVE
        val_mid_z = Z_EAVE - 0.085
        val_bot_z = Z_EAVE - 0.145
        for z_hi, z_lo, vcol in ((val_top_z, val_mid_z, gore_col), (val_mid_z, val_bot_z, CREAM_TRIM)):
            vb = bmesh.new()
            o0 = vb.verts.new((c0 * R_OUT, s0 * R_OUT, z_lo))
            o1 = vb.verts.new((c1 * R_OUT, s1 * R_OUT, z_lo))
            o2 = vb.verts.new((c1 * R_OUT, s1 * R_OUT, z_hi))
            o3 = vb.verts.new((c0 * R_OUT, s0 * R_OUT, z_hi))
            fo = vb.faces.new((o0, o1, o2, o3))
            fo.normal_update()
            mx, my = (c0 + c1) * 0.5, (s0 + s1) * 0.5
            if fo.normal.x * mx + fo.normal.y * my < 0:
                fo.normal_flip()
            # Inner face so valance looks finished from underneath
            ri = R_OUT - 0.016
            i0 = vb.verts.new((c0 * ri, s0 * ri, z_lo))
            i1 = vb.verts.new((c1 * ri, s1 * ri, z_lo))
            i2 = vb.verts.new((c1 * ri, s1 * ri, z_hi))
            i3 = vb.verts.new((c0 * ri, s0 * ri, z_hi))
            fi = vb.faces.new((i0, i3, i2, i1))
            fi.normal_update()
            if fi.normal.x * mx + fi.normal.y * my > 0:
                fi.normal_flip()
            if finished_hem and z_lo == val_bot_z:
                # Return the lower fabric edge across the gap between the two skins.
                vb.faces.new((o0, i0, i1, o1))
            add_part(bm, cmap, vb, vcol)

    # 5) Vented Double-Tier Upper Wind-Cap Crown + Brushed-Aluminum Top Finial (Z = 2.86 .. 3.08m)
    add_part(bm, cmap, make_cyl(0.50, 0.08, 0.15, 8, (0.0, 0.0, 2.955), cap_bot=True), NAVY_A)
    add_part(bm, cmap, make_cyl(0.51, 0.49, 0.032, 8, (0.0, 0.0, 2.885), cap=False), CREAM_TRIM)
    add_part(bm, cmap, make_cyl(0.052, 0.024, 0.08, 6, (0.0, 0.0, 3.05), cap_bot=False), RIB_ALUM, smooth=True)

    filename = "seoul-crosswalk-shade-illustrative-hem.glb" if finished_hem else "seoul-crosswalk-shade.glb"
    return finalize_and_export(filename, bm, cmap, roughness=0.58, metallic=0.18, illustrative=finished_hem)


def main():
    if "--" in sys.argv and sys.argv[sys.argv.index("--") + 1:] == ["--illustrative-shade-hem"]:
        build_seoul_crosswalk_shade(finished_hem=True)
        return
    build_seoul_convenience_front()
    build_seoul_rooftop_sign()
    build_seoul_subway_totem()
    build_seoul_crosswalk_shade()


if __name__ == "__main__":
    main()
