"""
scripts/blender/gen_market_alley_props.py — Blender 4.0.2 Headless Seoul Traditional Markets & Alley Street Props (R19)
SPDX-License-Identifier: ISC

Generates 3 iconic Seoul traditional market & alley GLB assets (광장·남대문·통인·망원·경동시장):
  1. public/models/market-stall-awning.glb — Traditional Korean market stall with crimson-cream striped
     tarpaulin awning, brushed galvanized steel pipe frame, wooden counter & colorful stacked produce crates,
     -0.35 m buried skirt, warm tungsten under-awning hanging bulbs (wG) & backlit menu board (uI)
     (night-only glow, 0 daytime glow leak, <=600 tris, <=45 KiB).
  2. public/models/alley-convex-mirror.glb — Iconic Korean alley orange-hooded convex traffic mirror
     (도로 반사경) on galvanized steel pole + yellow/black safety stripe collar + concrete footing (-0.35 m skirt),
     domed metallic mirror lens (0 daytime & 0 night glow leak, <=600 tris, <=45 KiB).
  3. public/models/market-standing-sign.glb — Classic Korean street/market standing A-frame signboard
     + stacked cobalt-blue & terracotta-red plastic market crates (입간판 + 시장 플라스틱 상자),
     -0.35 m buried skirt, warm night-only illuminated menu panel (uI, 0 daytime leak, <=600 tris, <=45 KiB).

Conventions:
  - Single merged mesh named 'Asset', 1:1 meters, Three.js Y-up via export_yup=True
    (Blender (x, y, z) -> Three.js (x, z, -y); front faces -Y in Blender -> +Z in Three.js)
  - Baked linear vertex colors (COLOR_0) strictly audited against public/data/rooftop-props-meta.json GLSL rules
  - Post-process with `npx gltfpack -noq -kn -km -ke` so `src/glb-lite.js` Float32 POSITION/NORMAL/COLOR_0 works cleanly.

Usage:
  blender --background --python-exit-code 1 --python scripts/blender/gen_market_alley_props.py
  blender --background --python-exit-code 1 --python scripts/blender/gen_market_alley_props.py -- --preview /tmp/r19-studio.png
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


def linear_to_srgb(c):
    c = max(0.0, min(1.0, c))
    if c <= 0.0031308:
        return c * 12.92
    return 1.055 * (c ** (1.0 / 2.4)) - 0.055


def step(edge, x):
    return 1.0 if x >= edge else 0.0


def eval_rooftop_emissive(r, g, b, vly):
    """Exact Python mirror of public/data/rooftop-props-meta.json fragment shader emissive triggers."""
    tags = []
    red_b = step(0.6, r - max(g, b))
    grn_b = step(0.5, g - max(r, b))
    yel_b = step(0.9, min(r, g)) * step(b, 0.7)
    if red_b > 0:
        tags.append("redB")
    if grn_b > 0:
        tags.append("grnB")
    if yel_b > 0:
        tags.append("yelB")
    kM = step(0.74, vly) * step(vly, 1.8) * step(0.78, g) * step(0.6, b) * step(r, 0.48)
    if kM > 0:
        tags.append("kM")
    day_mag = (red_b + grn_b + yel_b) * 0.15 + kM * 0.22

    sg = step(6.2, vly)
    wS = step(0.75, min(r, min(g, b)))
    gS = step(0.08, g) * step(r, 0.03)
    bS = step(0.3, b) * step(r, 0.05)
    aS = step(0.45, r) * step(0.12, g) * step(b, 0.05)
    sM = sg * min(1.0, wS + gS + bS + aS)
    cM = step(0.8, vly) * step(vly, 2.2) * step(0.75, r) * step(0.38, g) * step(b, 0.025)
    dM = step(0.7, vly) * step(vly, 1.6) * step(0.75, r) * step(0.06, g) * step(g, 0.22) * step(b, 0.02)
    rM = step(0.45, vly) * step(vly, 0.95) * step(0.88, min(r, min(g, b)))
    hM = step(1.64, vly) * step(vly, 2.02) * (
        1.55 * step(0.3, g) * step(0.08, b) * step(r, 0.05)
        + 0.52 * step(0.85, min(r, min(g, b)))
    )
    wG = step(2.2, vly) * step(vly, 5.25) * step(0.86, r) * step(0.68, g) * step(0.26, b) * step(b, 0.48)
    uL = step(1.55, vly) * step(vly, 5.65) * (
        step(0.48, b) * step(0.48, g) * step(r, 0.15)
        + step(0.7, r) * step(0.22, b) * step(g, 0.25)
        + step(0.88, r) * step(0.44, g) * step(g, 0.65) * step(0.1, b) * step(b, 0.24)
        + step(0.94, b) * step(0.8, r)
    )
    uI = step(0.45, vly) * step(vly, 2.55) * step(0.86, r) * step(0.74, g) * step(g, 0.86) * step(0.52, b) * step(b, 0.68)
    for name, val in [("sM", sM), ("cM", cM), ("dM", dM), ("rM", rM), ("hM", hM), ("wG", wG), ("uL", uL), ("uI", uI)]:
        if val > 0:
            tags.append(name)
    night_mag = day_mag + sM + cM + dM + rM + hM + wG + uL + uI
    return day_mag, night_mag, tags


def make_pbr_material(name, roughness=0.68, metallic=0.14):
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
            or ("l" in omit and f.normal.x < -0.9)
            or ("p" in omit and f.normal.x > 0.9)
        ]
        if rm:
            bmesh.ops.delete(bm, geom=rm, context="FACES_ONLY")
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
            bmesh.ops.delete(bm, geom=bot, context="FACES_ONLY")
    xf = Matrix.Translation(Vector(pos))
    if rot is not None:
        xf = xf @ rot.to_4x4()
    bmesh.ops.transform(bm, matrix=xf, verts=bm.verts)
    if cap and cap_bot:
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def finalize_and_export(
    filename, bm, cmap, allowed_night_tags=(), roughness=0.68, metallic=0.14,
    max_tris=600, max_file_bytes=45 * 1024,
):
    mesh = bpy.data.meshes.new("Asset")
    bm.to_mesh(mesh)
    col_attr = mesh.color_attributes.new(name="Color", type="BYTE_COLOR", domain="POINT")
    bm.verts.ensure_lookup_table()
    verts_info = [(v.co.z, cmap.get(v, (0.5, 0.5, 0.5))) for v in bm.verts]
    bm.free()

    day_hits = 0
    night_hits = 0
    bad_tags = set()
    tag_counts = {}
    for vi, (vz, (sr, sg, sb)) in enumerate(verts_info):
        lr, lg, lb = srgb_to_linear(sr), srgb_to_linear(sg), srgb_to_linear(sb)
        col_attr.data[vi].color = (lr, lg, lb, 1.0)
        d_mag, n_mag, tags = eval_rooftop_emissive(lr, lg, lb, vz)
        if d_mag > 0:
            day_hits += 1
        if n_mag > 0:
            night_hits += 1
        for t in tags:
            tag_counts[t] = tag_counts.get(t, 0) + 1
            if t not in allowed_night_tags:
                bad_tags.add(t)

    if day_hits > 0 or bad_tags:
        raise RuntimeError(
            f"[SHADER LEAK] {filename}: day_hits={day_hits}, bad_tags={sorted(bad_tags)}, tag_counts={tag_counts}"
        )

    mat = make_pbr_material("AssetPBR", roughness=roughness, metallic=metallic)
    mesh.materials.append(mat)
    obj = bpy.data.objects.new("Asset", mesh)
    bpy.context.collection.objects.link(obj)

    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj

    out_path = os.path.join(OUT_DIR, filename)
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_yup=True,
        export_normals=True,
        export_texcoords=False,
        export_attributes=True,
        export_materials="EXPORT",
        export_lights=False,
        export_cameras=False,
        export_animations=False,
    )
    tris = sum(len(p.vertices) - 2 for p in mesh.polygons)
    fsize = os.path.getsize(out_path)
    print(
        f"[gen_market_alley_props] {filename:28s} -> {tris:4d} tris, {fsize / 1024:5.1f} KiB "
        f"| night_verts={night_hits} tags={tag_counts}"
    )
    if tris > max_tris:
        raise RuntimeError(f"Triangle budget exceeded for {filename}: {tris} > {max_tris}")
    if fsize > max_file_bytes:
        raise RuntimeError(f"File size budget exceeded for {filename}: {fsize} > {max_file_bytes}")
    return tris, fsize


# Exact calibrated night-only emissive linear colors converted to sRGB for BYTE_COLOR export:
# uI: vLY in [0.45, 2.55], lin=(0.91, 0.80, 0.58) -> warm cozy backlit menu glow at night, matte cream at noon
LED_UI = tuple(linear_to_srgb(v) for v in (0.91, 0.80, 0.58))
# wG: vLY in [2.20, 2.75], lin=(0.95, 0.76, 0.36) -> golden tungsten hanging market bulb at night, matte glass at noon
LED_WG = tuple(linear_to_srgb(v) for v in (0.95, 0.76, 0.36))


# ── 1. Korean Traditional Market Stall with Striped Awning (전통시장 천막 가판대) ──
# 3.04 m (W) x 1.72 m (D) x 2.58 m (H, Z = -0.35..+2.58 m), front facing -Y (Three.js +Z).
def build_market_stall_awning():
    clear_scene()
    bm, cmap = bmesh.new(), {}

    # Carefully audited sRGB palette (0 daytime glow leak, 0 accidental night triggers)
    SKIRT_CONC  = (0.36, 0.36, 0.35)   # Buried concrete/granite skirt (-0.35..+0.04 m)
    STEEL_GALV  = (0.58, 0.64, 0.71)   # Brushed galvanized steel frame (c.b > c.r -> crisp metallic sheen)
    STEEL_DARK  = (0.20, 0.22, 0.25)   # Lamp sockets, cords, menu frame trim
    AWN_RED     = (0.73, 0.21, 0.19)   # Traditional Korean market crimson stripe (lin r-max=0.46 < 0.6)
    AWN_CREAM   = (0.85, 0.80, 0.72)   # Warm weatherproof tarpaulin cream stripe (lin < 0.70)
    AWN_UNDER   = (0.64, 0.58, 0.50)   # Shaded awning underside backing
    WOOD_COUNTER = (0.58, 0.39, 0.22)  # Warm pine/oak timber counter deck
    WOOD_APRON  = (0.44, 0.29, 0.17)   # Shaded slatted front apron
    CRATE_BLUE  = (0.18, 0.40, 0.72)   # Classic Korean cobalt-blue plastic market crate
    CRATE_RED   = (0.70, 0.23, 0.18)   # Classic Korean terracotta-red plastic crate
    CRATE_GRN   = (0.22, 0.50, 0.28)   # Green plastic produce basket
    PROD_TANG   = (0.82, 0.48, 0.14)   # Jeju tangerines / persimmons (lin r=0.64 < 0.75)
    PROD_VEG    = (0.30, 0.56, 0.24)   # Napa cabbage / scallions
    PROD_JEON   = (0.78, 0.60, 0.24)   # Golden bindaetteok / jeon platter
    PROD_APPLE  = (0.68, 0.20, 0.17)   # Red apples / red chili pile
    PROD_RICE   = (0.82, 0.77, 0.68)   # Tteok / garlic / sesame goods

    # 1) Buried -0.35 m footing skirt under the counter & frame legs (top flush at Z=0.00..0.02 m)
    add_part(bm, cmap, make_box(2.68, 0.74, 0.36, (0.0, -0.06, -0.17), omit="bt"), SKIRT_CONC)
    for rx in (-1.34, 1.34):
        add_part(bm, cmap, make_box(0.14, 0.14, 0.37, (rx,  0.62, -0.165), omit="b"), SKIRT_CONC)
        add_part(bm, cmap, make_box(0.14, 0.14, 0.37, (rx, -0.58, -0.165), omit="b"), SKIRT_CONC)

    # 2) Brushed galvanized steel pipe frame (4 upright corner posts + rear/side crossbars + eaves rails)
    # Front posts (Y=-0.58, Z=0.02..2.28), Back posts (Y=+0.62, Z=0.02..2.62)
    for px in (-1.34, 1.34):
        add_part(bm, cmap, make_box(0.056, 0.056, 2.26, (px, -0.58, 1.15), omit="bt"), STEEL_GALV)
        add_part(bm, cmap, make_box(0.056, 0.056, 2.60, (px,  0.62, 1.32), omit="bt"), STEEL_GALV)
        # Side upper & lower tie bars
        add_part(bm, cmap, make_box(0.042, 1.20, 0.042, (px, 0.02, 0.80), omit="f"), STEEL_GALV)
        # Sloped side rafters connecting back top (0.62, 2.62) to front eave (-0.78, 2.24)
        pitch = math.atan2(2.62 - 2.24, 0.62 - (-0.78))
        add_part(
            bm, cmap,
            make_box(0.046, 1.50, 0.048, (px, -0.08, 2.43), rot=Matrix.Rotation(pitch, 3, "X")),
            STEEL_GALV,
        )
    # Horizontal crossbars (back ridge, front eave beam, mid-back support)
    add_part(bm, cmap, make_box(2.74, 0.048, 0.048, (0.0,  0.62, 2.60), omit="x"), STEEL_GALV)
    add_part(bm, cmap, make_box(2.74, 0.044, 0.044, (0.0, -0.58, 2.28), omit="x"), STEEL_GALV)
    add_part(bm, cmap, make_box(2.74, 0.038, 0.038, (0.0,  0.62, 1.66), omit="x"), STEEL_GALV)

    # 3) Striped tarpaulin pitched awning (7 alternating crimson & warm-cream fabric stripes)
    # Slopes from rear ridge (Y=+0.74, Z=2.70) down to front eave (Y=-0.82, Z=2.26)
    slope_len = math.hypot(1.56, 0.44)
    pitch_rad = math.atan2(0.44, 1.56)
    rot_awn = Matrix.Rotation(pitch_rad, 3, "X")
    stripe_w = 3.04 / 7.0
    for si in range(7):
        sx = -1.52 + (si + 0.5) * stripe_w
        col = AWN_RED if (si % 2 == 0) else AWN_CREAM
        # Pitched roof stripe panel (omit bottom + interior side seams except outer edges)
        om = "b" if (si == 0 or si == 6) else "bx"
        add_part(
            bm, cmap,
            make_box(stripe_w - 0.002, slope_len, 0.026, (sx, -0.04, 2.48), rot=rot_awn, omit=om),
            col,
        )
        # Hanging front valance flap (Z=2.12..2.26 m, stepped slightly on alternating stripes for scalloped feel)
        vh = 0.14 if (si % 2 == 0) else 0.115
        add_part(
            bm, cmap,
            make_box(stripe_w - 0.002, 0.022, vh, (sx, -0.81, 2.26 - vh * 0.5), omit="t" if (si == 0 or si == 6) else "tx"),
            col,
        )
    # Warm shaded tarpaulin underside backing panel (sits at Z ~ 2.41 at Y=-0.16)
    add_part(
        bm, cmap,
        make_box(2.96, slope_len - 0.08, 0.014, (0.0, -0.04, 2.455), rot=rot_awn, omit="t"),
        AWN_UNDER,
    )

    # 4) Wooden Market Counter + Slatted Front Apron + Brushed Stainless Front Tray Rim
    add_part(bm, cmap, make_box(2.64, 0.74, 0.76, (0.0, -0.06, 0.39), omit="bt"), WOOD_APRON)
    add_part(bm, cmap, make_box(2.74, 0.84, 0.065, (0.0, -0.08, 0.812)), WOOD_COUNTER)
    # Stainless front edge lip & rear display shelf riser
    add_part(bm, cmap, make_box(2.76, 0.045, 0.045, (0.0, -0.49, 0.848)), STEEL_GALV)
    add_part(bm, cmap, make_box(2.58, 0.24, 0.12, (0.0,  0.18, 0.905), omit="b"), WOOD_COUNTER)

    # 5) 5 Colorful Produce Crates & Display Trays on Counter + 2 Stacked Floor Crates at Left Corner
    counter_items = [
        # (cx,    cy,    w,    d,    ch,   crate_col,  prod_col,   prod_h)
        (-1.00, -0.14, 0.48, 0.36, 0.16, CRATE_BLUE, PROD_TANG,  0.11),
        (-0.46, -0.14, 0.46, 0.36, 0.15, CRATE_RED,  PROD_VEG,   0.13),
        ( 0.06, -0.14, 0.50, 0.38, 0.09, STEEL_GALV, PROD_JEON,  0.08),
        ( 0.58, -0.14, 0.44, 0.34, 0.15, CRATE_GRN,  PROD_APPLE, 0.10),
        ( 1.06, -0.14, 0.44, 0.34, 0.14, WOOD_APRON, PROD_RICE,  0.11),
    ]
    for cx, cy, cw, cd, ch, ccol, pcol, ph in counter_items:
        add_part(bm, cmap, make_box(cw, cd, ch, (cx, cy, 0.845 + ch * 0.5), omit="b"), ccol)
        # Beveled/mounded produce heap inside crate
        add_part(bm, cmap, make_box(cw * 0.86, cd * 0.84, ph, (cx, cy, 0.845 + ch + ph * 0.42), omit="b"), pcol)

    # Stacked floor crates tucked cleanly in front-left recess (within counter width footprint!)
    add_part(bm, cmap, make_box(0.46, 0.32, 0.28, (-1.04, -0.58, 0.14), omit="b"), CRATE_BLUE)
    add_part(bm, cmap, make_box(0.44, 0.30, 0.26, (-1.02, -0.57, 0.41), rot=Matrix.Rotation(math.radians(8), 3, "Z"), omit="b"), CRATE_RED)

    # 6) Backlit Korean Market Menu / Price Board under Rear Frame (Z = 1.72..2.12 m -> uI night-only!)
    add_part(bm, cmap, make_box(2.26, 0.055, 0.42, (0.0, 0.58, 1.92)), STEEL_DARK)
    add_part(bm, cmap, make_box(2.14, 0.024, 0.34, (0.0, 0.545, 1.92), omit="r"), LED_UI)
    # Crimson accent header band at top of menu board (flush inside dark frame)
    add_part(bm, cmap, make_box(2.14, 0.028, 0.068, (0.0, 0.540, 2.06), omit="r"), AWN_RED)

    # 7) 3 Warm Tungsten Under-Awning Hanging Market Bulbs (Z = 2.205..2.33 m -> wG golden night glow!)
    # Awning underside at Y=-0.30 is Z=2.39 m, so sockets & bulbs hang clearly visible below the valance!
    for bx in (-0.86, 0.0, 0.86):
        add_part(bm, cmap, make_box(0.018, 0.018, 0.06, (bx, -0.30, 2.365), omit="bt"), STEEL_DARK)
        add_part(bm, cmap, make_box(0.062, 0.062, 0.036, (bx, -0.30, 2.332)), STEEL_DARK)
        add_part(bm, cmap, make_cyl(0.052, 0.068, 0.112, 6, (bx, -0.30, 2.262)), LED_WG, smooth=True)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return finalize_and_export(
        "market-stall-awning.glb",
        bm,
        cmap,
        allowed_night_tags=("uI", "wG"),
        roughness=0.64,
        metallic=0.16,
        max_tris=600,
        max_file_bytes=45 * 1024,
    )


# ── 2. Korean Alley Orange-Hooded Convex Traffic Mirror (도로 반사경) ──
# 0.80 m (W) x 0.56 m (D) x 2.76 m (H, Z = -0.35..+2.76 m), front mirror faces -Y (Three.js +Z).
def build_alley_convex_mirror():
    clear_scene()
    bm, cmap = bmesh.new(), {}

    CONC_FOOT   = (0.44, 0.44, 0.42)   # Buried concrete footing plinth (-0.35..+0.12 m)
    STEEL_POLE  = (0.60, 0.66, 0.72)   # Galvanized steel pole (c.b > c.r -> brushed metallic look)
    STEEL_CLAMP = (0.28, 0.30, 0.33)   # Dark mounting clamp & neck bracket
    STRIPE_BLK  = (0.14, 0.15, 0.17)   # Black hazard collar bands
    STRIPE_YEL  = (0.83, 0.65, 0.14)   # Safety yellow hazard bands (lin r=0.66 < 0.75, min=0.38 < 0.9 -> 0 glow!)
    HOOD_ORANGE = (0.83, 0.37, 0.11)   # Iconic Korean vivid safety orange hood (lin r=0.66 < 0.75, r-g=0.55 < 0.6 -> 0 glow!)
    HOOD_DARK   = (0.64, 0.25, 0.08)   # Shaded orange inner visor rim
    MIRROR_LENS = (0.70, 0.78, 0.86)   # Silvery-blue convex mirror glass (c.b > c.r -> specular low roughness, 0 glow!)

    # 1) Concrete footing with -0.35 m buried ground skirt + base flange
    add_part(bm, cmap, make_box(0.28, 0.28, 0.47, (0.0, 0.08, -0.115), omit="b"), CONC_FOOT)
    add_part(bm, cmap, make_cyl(0.085, 0.072, 0.045, 8, (0.0, 0.08, 0.142), cap_bot=False), STEEL_CLAMP)

    # 2) Galvanized steel cylindrical pole (Z = 0.14..2.58 m) + top weather cap
    add_part(bm, cmap, make_cyl(0.044, 0.042, 2.44, 10, (0.0, 0.08, 1.36), cap_bot=False), STEEL_POLE, smooth=True)
    add_part(bm, cmap, make_cyl(0.048, 0.036, 0.04, 10, (0.0, 0.08, 2.59), cap_bot=False), STEEL_CLAMP)

    # 3) Yellow/Black reflective safety stripe collar around mid-pole (Z = 0.72..1.44 m, 6 alternating bands)
    for bi in range(6):
        bz = 0.78 + bi * 0.12
        bcol = STRIPE_YEL if (bi % 2 == 0) else STRIPE_BLK
        add_part(bm, cmap, make_cyl(0.050, 0.050, 0.118, 10, (0.0, 0.08, bz), cap=False), bcol, smooth=True)

    # 4) Rear mounting clamp collar & horizontal bracket arm to mirror housing (Z = 2.30 m)
    add_part(bm, cmap, make_cyl(0.062, 0.062, 0.14, 8, (0.0, 0.08, 2.30)), STEEL_CLAMP)
    add_part(bm, cmap, make_box(0.068, 0.22, 0.068, (0.0, -0.02, 2.30)), STEEL_CLAMP)

    # 5) Iconic Korean safety-orange circular mirror housing + projecting upper sun/rain visor hood
    # Center of mirror disk at (0.0, -0.14, 2.32), facing -Y (rotated +90 deg around X so cylinder axis aligns with Y)
    cx, cy, cz = 0.0, -0.14, 2.32
    rot_y = Matrix.Rotation(math.radians(90), 3, "X")
    # Rounded rear orange housing shell
    add_part(bm, cmap, make_cyl(0.37, 0.24, 0.11, 14, (cx, cy + 0.055, cz), rot=rot_y), HOOD_ORANGE, smooth=True)
    # Front circular orange bezel ring (14-sided torus-like lip around the mirror glass)
    segs = 14
    r_out, r_in = 0.39, 0.335
    y_back, y_front = cy, cy - 0.045
    ring_bm = bmesh.new()
    v_ob, v_of, v_if = [], [], []
    for i in range(segs):
        a = (i / segs) * math.tau
        ca, sa = math.cos(a), math.sin(a)
        # Upper half (sin(a) > 0) projects forward into the iconic Korean curved rain/glare hood visor!
        visor = 0.135 * max(0.0, sa) ** 1.15
        v_ob.append(ring_bm.verts.new((cx + ca * r_out, y_back, cz + sa * r_out)))
        v_of.append(ring_bm.verts.new((cx + ca * r_out, y_front - visor, cz + sa * r_out)))
        v_if.append(ring_bm.verts.new((cx + ca * r_in,  y_front - visor * 0.72, cz + sa * r_in)))
    for i in range(segs):
        ni = (i + 1) % segs
        ring_bm.faces.new((v_ob[i], v_ob[ni], v_of[ni], v_of[i]))
        ring_bm.faces.new((v_of[i], v_of[ni], v_if[ni], v_if[i]))
    bmesh.ops.recalc_face_normals(ring_bm, faces=ring_bm.faces)
    add_part(bm, cmap, ring_bm, HOOD_ORANGE, smooth=True)

    # Shaded inner rim lining behind visor lip
    add_part(bm, cmap, make_cyl(0.34, 0.34, 0.03, 14, (cx, cy - 0.015, cz), rot=rot_y, cap=False), HOOD_DARK, smooth=True)

    # 6) Domed convex mirror lens facing -Y (2 concentric rings + center apex bulging outward by 0.075 m)
    dome_bm = bmesh.new()
    r_edge, r_mid = 0.335, 0.185
    y_edge, y_mid, y_apex = cy - 0.020, cy - 0.068, cy - 0.092
    v_edge, v_mid = [], []
    for i in range(segs):
        a = (i / segs) * math.tau
        ca, sa = math.cos(a), math.sin(a)
        v_edge.append(dome_bm.verts.new((cx + ca * r_edge, y_edge, cz + sa * r_edge)))
        v_mid.append(dome_bm.verts.new((cx + ca * r_mid,  y_mid,  cz + sa * r_mid)))
    v_apex = dome_bm.verts.new((cx, y_apex, cz))
    for i in range(segs):
        ni = (i + 1) % segs
        dome_bm.faces.new((v_edge[i], v_edge[ni], v_mid[ni], v_mid[i]))
        dome_bm.faces.new((v_mid[i], v_mid[ni], v_apex))
    bmesh.ops.recalc_face_normals(dome_bm, faces=dome_bm.faces)
    add_part(bm, cmap, dome_bm, MIRROR_LENS, smooth=True)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return finalize_and_export(
        "alley-convex-mirror.glb",
        bm,
        cmap,
        allowed_night_tags=(),
        roughness=0.46,
        metallic=0.28,
        max_tris=600,
        max_file_bytes=45 * 1024,
    )


# ── 3. Korean Market Standing A-Frame Signboard + Stacked Plastic Crates (입간판 + 시장 상자) ──
# 1.46 m (W) x 0.78 m (D) x 1.40 m (H, Z = -0.35..+1.40 m), front faces -Y (Three.js +Z).
def build_market_standing_sign():
    clear_scene()
    bm, cmap = bmesh.new(), {}

    SKIRT_CONC  = (0.36, 0.36, 0.35)   # Buried concrete base skirt (-0.35..+0.02 m)
    FRAME_CHAR  = (0.18, 0.20, 0.23)   # Charcoal steel A-frame legs & dark menu lines
    ALUM_TRIM   = (0.62, 0.67, 0.73)   # Brushed aluminum signboard frame bezel
    SIGN_RED    = (0.72, 0.21, 0.19)   # Traditional market crimson header bar
    SIGN_NAVY   = (0.16, 0.25, 0.44)   # Accent navy footer/stripe
    CRATE_BLUE  = (0.18, 0.40, 0.72)   # Classic Korean cobalt-blue plastic market crate
    CRATE_BLUE2 = (0.13, 0.30, 0.56)   # Shaded crate inner wall / recessed grid
    CRATE_RED   = (0.70, 0.23, 0.18)   # Classic Korean terracotta-red plastic market crate
    CRATE_RED2  = (0.54, 0.17, 0.14)   # Shaded red crate recess
    TUB_GREEN   = (0.20, 0.48, 0.28)   # Classic Korean market green plastic basin (다라이)
    PROD_TANG   = (0.82, 0.48, 0.14)   # Tangerines inside top crate
    PROD_VEG    = (0.30, 0.56, 0.24)   # Fresh greens inside basket

    # 1) Buried -0.35 m ground skirt pads under A-frame legs & crate stack (strictly below Z=0 so flat ground stays clean)
    for lx in (-0.34, 0.34):
        add_part(bm, cmap, make_box(0.08, 0.42, 0.34, (-0.30 + lx, 0.0, -0.18), omit="bt"), SKIRT_CONC)
    add_part(bm, cmap, make_box(0.50, 0.34, 0.34, ( 0.42, 0.05, -0.18), omit="bt"), SKIRT_CONC)

    # 2) Standing A-Frame Signboard (입간판) at X = -0.30 m
    sx = -0.30
    tilt = math.radians(10.5)
    # 4 tilted dark steel A-frame legs + top cap hinge + bottom spreader tie bars
    for side in (-1, 1):
        rot_leg = Matrix.Rotation(side * tilt, 3, "X")
        for lx in (-0.34, 0.34):
            add_part(bm, cmap, make_box(0.036, 0.036, 1.40, (sx + lx, side * 0.14, 0.68), rot=rot_leg), FRAME_CHAR)
        # Tilted signboard frame casing (front & back panels)
        add_part(bm, cmap, make_box(0.66, 0.032, 0.98, (sx, side * 0.14, 0.85), rot=rot_leg), ALUM_TRIM)
        # Warm night-only illuminated menu panel (Z ~ 0.48..1.14 m -> uI night-only, 0 daytime leak!)
        add_part(bm, cmap, make_box(0.58, 0.016, 0.64, (sx, side * 0.162, 0.80), rot=rot_leg), LED_UI)
        # Crimson Korean market header bar above menu panel
        add_part(bm, cmap, make_box(0.58, 0.020, 0.15, (sx, side * 0.145, 1.21), rot=rot_leg), SIGN_RED)
        # Navy footer accent strip & 2 subtle horizontal menu text bars
        add_part(bm, cmap, make_box(0.58, 0.020, 0.06, (sx, side * 0.180, 0.45), rot=rot_leg), SIGN_NAVY)
        for mz in (0.95, 0.77, 0.62):
            y_off = side * (0.175 + (0.80 - mz) * math.tan(tilt))
            add_part(bm, cmap, make_box(0.44, 0.010, 0.028, (sx, y_off, mz), rot=rot_leg), FRAME_CHAR)
    # Top ridge hinge bar & side spreader struts
    add_part(bm, cmap, make_box(0.73, 0.065, 0.045, (sx, 0.0, 1.375)), FRAME_CHAR)
    for lx in (-0.34, 0.34):
        add_part(bm, cmap, make_box(0.022, 0.38, 0.024, (sx + lx, 0.0, 0.36)), FRAME_CHAR)

    # 3) Stacked Ribbed Korean Plastic Market Crates (시장 플라스틱 상자) at X = +0.42 m
    def add_plastic_crate(cx, cy, z0, w, d, h, col_main, col_inner, yaw_deg=0.0):
        r = Matrix.Rotation(math.radians(yaw_deg), 3, "Z")
        # Inner recessed body
        add_part(bm, cmap, make_box(w * 0.94, d * 0.94, h * 0.86, (cx, cy, z0 + h * 0.43), rot=r, omit="b"), col_inner)
        # Thick molded top rim collar & bottom base flange
        add_part(bm, cmap, make_box(w, d, h * 0.18, (cx, cy, z0 + h * 0.91), rot=r), col_main)
        add_part(bm, cmap, make_box(w * 0.98, d * 0.98, h * 0.14, (cx, cy, z0 + h * 0.07), rot=r, omit="b"), col_main)
        # 4 vertical corner reinforcement ribs
        for ox in (-0.46, 0.46):
            for oy in (-0.46, 0.46):
                ca, sa = math.cos(math.radians(yaw_deg)), math.sin(math.radians(yaw_deg))
                rx = cx + (ox * w) * ca - (oy * d) * sa
                ry = cy + (ox * w) * sa + (oy * d) * ca
                add_part(bm, cmap, make_box(0.045, 0.045, h * 0.82, (rx, ry, z0 + h * 0.48), rot=r, omit="bt"), col_main)

    # Bottom cobalt-blue market crate (Z = 0.00..0.33 m)
    add_plastic_crate(0.42, 0.05, 0.00, 0.54, 0.38, 0.33, CRATE_BLUE, CRATE_BLUE2, yaw_deg=-4.0)
    # Top terracotta-red market crate slightly rotated (Z = 0.33..0.64 m) + mounded produce
    add_plastic_crate(0.43, 0.04, 0.33, 0.52, 0.36, 0.31, CRATE_RED, CRATE_RED2, yaw_deg=11.0)
    add_part(
        bm, cmap,
        make_box(0.42, 0.28, 0.10, (0.43, 0.04, 0.65), rot=Matrix.Rotation(math.radians(11.0), 3, "Z"), omit="b"),
        PROD_TANG,
    )

    # Small round green market basin (시장 다라이) nestled in front of the crates
    add_part(bm, cmap, make_cyl(0.14, 0.19, 0.17, 10, (0.34, -0.24, 0.085), cap_bot=False), TUB_GREEN, smooth=True)
    add_part(bm, cmap, make_cyl(0.16, 0.13, 0.08, 8, (0.34, -0.24, 0.19), cap_bot=False), PROD_VEG, smooth=True)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return finalize_and_export(
        "market-standing-sign.glb",
        bm,
        cmap,
        allowed_night_tags=("uI",),
        roughness=0.58,
        metallic=0.18,
        max_tris=600,
        max_file_bytes=45 * 1024,
    )


def render_contact_sheet(preview_path):
    """Render all 3 market/alley GLBs side-by-side in a bright Blender Cycles studio."""
    clear_scene()
    os.makedirs(os.path.dirname(preview_path), exist_ok=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = False
    scene.render.resolution_x = 1360
    scene.render.resolution_y = 620
    scene.render.film_transparent = False
    scene.view_settings.view_transform = "AgX"

    world = bpy.data.worlds.new("Studio")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.80, 0.86, 0.92, 1.0)
        bg.inputs["Strength"].default_value = 0.85

    # Ground plane at Z = 0 (hiding -0.35 m buried skirts naturally!)
    bpy.ops.mesh.primitive_plane_add(size=30, location=(0, 0, 0))
    ground = bpy.context.active_object
    gmat = bpy.data.materials.new("Ground")
    gmat.use_nodes = True
    gbsdf = gmat.node_tree.nodes.get("Principled BSDF")
    gbsdf.inputs["Base Color"].default_value = (0.42, 0.43, 0.45, 1.0)
    gbsdf.inputs["Roughness"].default_value = 0.65
    ground.data.materials.append(gmat)

    placements = [
        ("market-stall-awning.glb",  (-2.0, 0.0, 0.0), math.radians(-16)),
        ("market-standing-sign.glb", ( 0.9, 0.0, 0.0), math.radians(-18)),
        ("alley-convex-mirror.glb",  ( 2.6, 0.0, 0.0), math.radians(-22)),
    ]
    for fname, loc, rotz in placements:
        bpy.ops.import_scene.gltf(filepath=os.path.join(OUT_DIR, fname))
        for obj in bpy.context.selected_objects:
            if obj.type == "MESH":
                obj.location = loc
                obj.rotation_euler = (0.0, 0.0, rotz)

    for name, loc, rot, energy, color in [
        ("KeySun", (6, -8, 10), (math.radians(52), 0, math.radians(32)), 3.2, (1.0, 0.96, 0.88)),
        ("FillSun", (-8, -6, 6), (math.radians(60), 0, math.radians(-48)), 1.2, (0.78, 0.88, 1.0)),
    ]:
        ldata = bpy.data.lights.new(name=name, type="SUN")
        ldata.energy = energy
        ldata.color = color
        lobj = bpy.data.objects.new(name=name, object_data=ldata)
        lobj.location = loc
        lobj.rotation_euler = rot
        bpy.context.collection.objects.link(lobj)

    cdata = bpy.data.cameras.new("Cam")
    cdata.lens = 42
    cobj = bpy.data.objects.new("Cam", cdata)
    cobj.location = (0.2, -9.2, 2.3)
    direction = Vector((0.1, 0.0, 1.15)) - cobj.location
    cobj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(cobj)
    scene.camera = cobj

    scene.render.filepath = preview_path
    bpy.ops.render.render(write_still=True)
    print(f"[gen_market_alley_props] Studio contact sheet rendered -> {preview_path}")


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    build_market_stall_awning()
    build_alley_convex_mirror()
    build_market_standing_sign()
    if "--preview" in argv:
        idx = argv.index("--preview")
        if idx + 1 < len(argv):
            render_contact_sheet(argv[idx + 1])


if __name__ == "__main__":
    main()
