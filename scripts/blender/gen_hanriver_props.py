"""
scripts/blender/gen_hanriver_props.py — Blender 4.0.2 Headless Han River Park Waterfront Props Pack (R14)

Generates 3 iconic Seoul Han River Park (한강공원) waterfront promenade GLB assets:
  1. public/models/hanriver-railing.glb       — Riverfront safety railing + cedar handrail + life-ring buoy (<=650 tris, <=32 KiB, 0 night glow)
  2. public/models/hanriver-shade-pergola.glb — Architectural timber/steel slatted shade pergola + cedar picnic table & benches (<=650 tris, <=32 KiB, 0 night glow)
  3. public/models/hanriver-ramen-kiosk.glb   — Iconic Han River Ramen & Convenience Booth + cantilevered awning + 2 outdoor ramen induction cookers (<=650 tris, <=32 KiB, intentional night-only uI/wG/uL glow)

Conventions:
  - Single merged mesh named 'Asset', 1:1 meters, Three.js Y-up via export_yup=True
    (Blender (x, y, z) -> Three.js (x, z, -y); front faces -Y in Blender -> +Z in Three.js)
  - Grounded at y = 0 with -0.35 m buried plinth skirt for riverbank slopes
  - Baked linear vertex colors (COLOR_0) strictly audited against src/props/rooftop-props.js GLSL emissive rules

Usage:
  blender --background --python scripts/blender/gen_hanriver_props.py
  blender --background --python-exit-code 1 --python scripts/blender/gen_hanriver_props.py -- --illustrative-louver-soffit
  blender --background --python scripts/blender/gen_hanriver_props.py -- --preview /tmp/seoulworld-audit/wave5-r14/00-r14-sheet.png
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


def step(edge, x):
    return 1.0 if x >= edge else 0.0


def eval_rooftop_emissive(r, g, b, vly):
    """Exact Python mirror of src/props/rooftop-props.js fragment shader emissive triggers.
    Returns (day_emissive_mag, night_emissive_mag, triggered_tags)."""
    tags = []
    # Always-on beacons (e = 0.15 + 1.65 * uN)
    red_b = step(0.6, r - max(g, b))
    grn_b = step(0.5, g - max(r, b))
    yel_b = step(0.9, min(r, g)) * step(b, 0.7)
    if red_b > 0:
        tags.append("redB")
    if grn_b > 0:
        tags.append("grnB")
    if yel_b > 0:
        tags.append("yelB")
    # Kiosk cyan (0.22 + 1.15 * uN)
    kM = step(0.74, vly) * step(vly, 1.8) * step(0.78, g) * step(0.6, b) * step(r, 0.48)
    if kM > 0:
        tags.append("kM")
    day_mag = (red_b + grn_b + yel_b) * 0.15 + kM * 0.22

    # Night-only (* uN)
    sg = step(6.2, vly)
    wS = step(0.75, min(r, min(g, b)))
    gS = step(0.08, g) * step(r, 0.03)
    bS = step(0.3, b) * step(r, 0.05)
    aS = step(0.45, r) * step(0.12, g) * step(b, 0.05)
    sM = sg * min(1.0, wS + gS + bS + aS)
    cM = step(0.8, vly) * step(vly, 2.2) * step(0.75, r) * step(0.38, g) * step(b, 0.025)
    dM = step(0.7, vly) * step(vly, 1.6) * step(0.75, r) * step(0.06, g) * step(g, 0.22) * step(b, 0.02)
    rM = step(0.45, vly) * step(vly, 0.95) * step(0.88, min(r, min(g, b)))
    hM = step(1.64, vly) * step(vly, 2.02) * (1.55 * step(0.3, g) * step(0.08, b) * step(r, 0.05) + 0.52 * step(0.85, min(r, min(g, b))))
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


def make_pbr_material(name, roughness=0.52, metallic=0.22):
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


def make_quad_xy(x0, x1, y0, y1, z, up=True):
    bm = bmesh.new()
    v0 = bm.verts.new((x0, y0, z))
    v1 = bm.verts.new((x1, y0, z))
    v2 = bm.verts.new((x1, y1, z))
    v3 = bm.verts.new((x0, y1, z))
    f = bm.faces.new((v0, v1, v2, v3) if up else (v0, v3, v2, v1))
    f.normal_update()
    if (f.normal.z < 0) == up:
        f.normal_flip()
    return bm


def make_quad_xz(x0, x1, z0, z1, y, face_s):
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


def make_quad_yz(y0, y1, z0, z1, x, face_s):
    bm = bmesh.new()
    v0 = bm.verts.new((x, y0, z0))
    v1 = bm.verts.new((x, y1, z0))
    v2 = bm.verts.new((x, y1, z1))
    v3 = bm.verts.new((x, y0, z1))
    f = bm.faces.new((v0, v1, v2, v3) if face_s > 0 else (v0, v3, v2, v1))
    f.normal_update()
    if f.normal.x * face_s < 0:
        f.normal_flip()
    return bm


def add_life_ring_torus(bm, cmap, center, major_r, tube_r, major_segs, minor_segs, orange_rgb, white_rgb):
    """Add a vertical life-ring buoy facing -Y (in XZ plane) with 4 cardinal white bands & 8 orange segments."""
    cx, cy, cz = center
    rings = []
    for i in range(major_segs):
        theta = 2.0 * math.pi * i / major_segs
        ct, st = math.cos(theta), math.sin(theta)
        ring = []
        for j in range(minor_segs):
            phi = 2.0 * math.pi * j / minor_segs
            cp, sp = math.cos(phi), math.sin(phi)
            rr = major_r + tube_r * cp
            px = cx + rr * ct
            py = cy + tube_r * sp
            pz = cz + rr * st
            ring.append((px, py, pz))
        rings.append(ring)

    # Create independent color segments so orange/white stripes have crisp hard color boundaries!
    for i in range(major_segs):
        ni = (i + 1) % major_segs
        # Cardinal indices (0, 3, 6, 9 for 12-seg) are white reflective-style stripes
        rgb = white_rgb if (i % 3 == 0) else orange_rgb
        v_cur = [bm.verts.new(p) for p in rings[i]]
        v_nxt = [bm.verts.new(p) for p in rings[ni]]
        for v in v_cur + v_nxt:
            cmap[v] = rgb
        for j in range(minor_segs):
            nj = (j + 1) % minor_segs
            f = bm.faces.new((v_cur[j], v_nxt[j], v_nxt[nj], v_cur[nj]))
            f.smooth = True
            f.normal_update()
            # Ensure outward radial normal away from torus tube center
            theta_m = 2.0 * math.pi * (i + 0.5) / major_segs
            tc = Vector((cx + major_r * math.cos(theta_m), cy, cz + major_r * math.sin(theta_m)))
            fc = f.calc_center_median()
            if f.normal.dot(fc - tc) < 0:
                f.normal_flip()


def finalize_and_export(
    filename, bm, cmap, allowed_night_tags=(), roughness=0.52, metallic=0.22,
    max_file_bytes=32 * 1024,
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
        f"[gen_hanriver_props] {filename:28s} -> {tris:4d} tris, {fsize / 1024:5.1f} KiB "
        f"| night_verts={night_hits} tags={tag_counts}"
    )
    if tris > 650:
        raise RuntimeError(f"Triangle budget exceeded for {filename}: {tris} > 650")
    if fsize > max_file_bytes:
        raise RuntimeError(f"File size budget exceeded for {filename}: {fsize} > {max_file_bytes}")
    return tris, fsize


# ── 1. Han River Promenade Safety Railing + Life-Ring Rescue Buoy (한강 수변 안전난간·구명환) ──
# 4.80m (X) x 0.48m (Y) x 1.08m tall (Z: -0.35 .. +1.08), front (buoy) facing -Y (Three.js +Z)
def build_hanriver_railing():
    clear_scene()
    bm, cmap = bmesh.new(), {}

    CONC_SKIRT = (0.44, 0.44, 0.43)  # Buried riverfront concrete curb base (-0.35..+0.09m)
    CONC_COPE  = (0.64, 0.64, 0.62)  # Pale honed concrete coping plinth (+0.09..+0.14m)
    STEEL_DK   = (0.19, 0.21, 0.24)  # Charcoal powder-coated steel railing posts & brackets
    STEEL_CABL = (0.58, 0.63, 0.68)  # Satin stainless horizontal cables (c.b>c.r -> metallic sheen)
    CEDAR_TOP  = (0.62, 0.41, 0.23)  # Warm oiled cedar wood top handrail
    CEDAR_EDGE = (0.50, 0.32, 0.17)  # Shadowed cedar handrail underside/trim
    BUOY_ORG   = (0.83, 0.38, 0.18)  # Vivid safety-orange life ring (lin r=0.651<0.75, b=0.027>0.025 -> 0 glow!)
    BUOY_WHT   = (0.86, 0.86, 0.85)  # Crisp off-white stripe bands (lin 0.708<0.85 -> 0 rM!)
    BOX_NAVY   = (0.12, 0.24, 0.44)  # Emergency rescue backing plate navy accent

    # 1) Continuous riverbank concrete curb plinth with -0.35m burial skirt
    add_part(bm, cmap, make_box(4.80, 0.28, 0.45, (0.0, 0.0, -0.125), omit="b"), CONC_SKIRT)
    add_part(bm, cmap, make_box(4.84, 0.31, 0.048, (0.0, 0.0, 0.124), omit="b"), CONC_COPE)

    # 2) 4 Charcoal-steel vertical posts + bolted base plates
    post_xs = (-2.20, -0.74, 0.74, 2.20)
    for px in post_xs:
        add_part(bm, cmap, make_box(0.14, 0.14, 0.024, (px, 0.0, 0.160), omit="b"), STEEL_DK)
        add_part(bm, cmap, make_box(0.068, 0.072, 0.84, (px, 0.0, 0.592), omit="bt"), STEEL_DK)

    # 3) Steel carrier rail + warm oiled cedar top handrail (Z = 1.00 .. 1.08m)
    add_part(bm, cmap, make_box(4.78, 0.056, 0.028, (0.0, 0.0, 1.006)), STEEL_DK)
    add_part(bm, cmap, make_box(4.82, 0.105, 0.022, (0.0, 0.0, 1.031)), CEDAR_EDGE)
    add_part(bm, cmap, make_box(4.82, 0.100, 0.038, (0.0, 0.0, 1.061), omit="b"), CEDAR_TOP)

    # 4) 3 Horizontal satin-stainless steel safety cables/bars (Z = 0.36, 0.58, 0.80m)
    for cz in (0.36, 0.58, 0.80):
        add_part(bm, cmap, make_box(4.46, 0.020, 0.022, (0.0, 0.0, cz), omit="x"), STEEL_CABL)

    # 5) Iconic Han River Rescue Buoy Mounting Station (인명구조함/구명환) on post X = +0.74 facing -Y
    bx = 0.74
    # Mounting backplate & safety-orange rescue header plaque
    add_part(bm, cmap, make_box(0.36, 0.042, 0.42, (bx, -0.058, 0.64)), BOX_NAVY)
    add_part(bm, cmap, make_box(0.36, 0.046, 0.072, (bx, -0.060, 0.885)), BUOY_ORG)
    add_part(bm, cmap, make_quad_xz(bx - 0.14, bx + 0.14, 0.862, 0.908, -0.084, -1.0), BUOY_WHT)
    # Hook peg holding life-ring
    add_part(bm, cmap, make_box(0.045, 0.14, 0.045, (bx, -0.14, 0.81)), STEEL_DK)
    # 12-segment x 6-ring beveled torus life-ring buoy (outer dia 0.53m, inner hole 0.30m)
    add_life_ring_torus(
        bm, cmap,
        center=(bx, -0.165, 0.58),
        major_r=0.205,
        tube_r=0.056,
        major_segs=12,
        minor_segs=6,
        orange_rgb=BUOY_ORG,
        white_rgb=BUOY_WHT,
    )

    return finalize_and_export("hanriver-railing.glb", bm, cmap, allowed_night_tags=(), roughness=0.50, metallic=0.26)


# ── 2. Han River Park Architectural Shade Pergola + Picnic Table & Benches (한강공원 그늘막 파고라) ──
# 4.20m (X) x 3.20m (Y) x 2.85m tall (Z: -0.35 .. +2.85)
def build_hanriver_shade_pergola(illustrative_louver_soffit=False):
    clear_scene()
    bm, cmap = bmesh.new(), {}

    CONC_CURB  = (0.58, 0.58, 0.56)  # Concrete perimeter deck frame & -0.35m burial skirt
    CONC_DARK  = (0.42, 0.42, 0.41)  # Shadowed concrete curb toe
    DECK_A     = (0.54, 0.38, 0.24)  # Seasoned cedar deck timber tone A
    DECK_B     = (0.48, 0.33, 0.20)  # Seasoned cedar deck timber tone B (plank rhythm)
    STEEL_FRM  = (0.18, 0.20, 0.23)  # Architectural dark charcoal-steel columns & fascia
    STEEL_CAP  = (0.26, 0.29, 0.33)  # Satin dark steel upper coping & purlins
    CEDAR_SLAT = (0.66, 0.45, 0.25)  # Warm golden-cedar overhead shade louvers & tabletop
    CEDAR_SEAT = (0.60, 0.40, 0.22)  # Warm oiled cedar picnic bench slats

    # 1) Buried concrete perimeter foundation curb (-0.35..+0.12m) + recessed slatted cedar deck
    add_part(bm, cmap, make_box(4.20, 3.20, 0.42, (0.0, 0.0, -0.14), omit="bt"), CONC_DARK)
    add_part(bm, cmap, make_box(4.22, 3.22, 0.06, (0.0, 0.0, 0.10), omit="b"), CONC_CURB)
    # 5 alternating timber deck strips seated slightly proud (+0.132m)
    for k in range(5):
        dy = -1.14 + k * 0.57
        add_part(bm, cmap, make_quad_xy(-1.94, 1.94, dy - 0.275, dy + 0.275, 0.134), DECK_A if k % 2 == 0 else DECK_B)

    # 2) 4 Architectural charcoal-steel corner columns + base shoes + diagonal knee braces
    for sx in (-1.0, 1.0):
        for sy in (-1.0, 1.0):
            cx, cy = sx * 1.88, sy * 1.38
            add_part(bm, cmap, make_box(0.22, 0.22, 0.048, (cx, cy, 0.156), omit="b"), STEEL_CAP)
            add_part(bm, cmap, make_box(0.13, 0.13, 2.54, (cx, cy, 1.44), omit="bt"), STEEL_FRM)
            # Diagonal architectural knee brace cleanly joining column to upper fascia beam
            brace_rot = Matrix.Rotation(math.radians(-sx * 45), 3, "Y")
            add_part(bm, cmap, make_box(0.065, 0.075, 0.46, (cx - sx * 0.19, cy, 2.51), rot=brace_rot), STEEL_FRM)

    # 3) Heavy dark charcoal-steel perimeter fascia frame (Z = 2.66 .. 2.85m) + 2 cross-purlins
    add_part(bm, cmap, make_box(4.24, 0.15, 0.19, (0.0, -1.44, 2.755)), STEEL_FRM)
    add_part(bm, cmap, make_box(4.24, 0.15, 0.19, (0.0,  1.44, 2.755)), STEEL_FRM)
    add_part(bm, cmap, make_box(0.15, 2.74, 0.19, (-1.94, 0.0, 2.755), omit="fr"), STEEL_FRM)
    add_part(bm, cmap, make_box(0.15, 2.74, 0.19, ( 1.94, 0.0, 2.755), omit="fr"), STEEL_FRM)
    # 2 longitudinal steel purlins carrying overhead louvers
    for py in (-0.52, 0.52):
        add_part(bm, cmap, make_box(3.74, 0.06, 0.07, (0.0, py, 2.715), omit="x"), STEEL_CAP)

    # 4) 9 Angled warm-cedar overhead architectural shade louvers (Z = 2.73 .. 2.84m)
    louver_rot = Matrix.Rotation(math.radians(14), 3, "Y")
    # The fascia hides the ends. The underside remains visible from the seating area.
    omitted_faces = "fr" if illustrative_louver_soffit else "bfr"
    for k in range(9):
        lx = -1.60 + k * 0.40
        add_part(bm, cmap, make_box(0.082, 2.74, 0.115, (lx, 0.0, 2.785), rot=louver_rot, omit=omitted_faces), CEDAR_SLAT)

    # 5) Integrated cedar picnic table (center) + twin flanking benches (Y = +/-0.82m)
    # Table legs & crossbar
    for tx in (-0.74, 0.74):
        add_part(bm, cmap, make_box(0.065, 0.68, 0.055, (tx, 0.0, 0.775), omit="t"), STEEL_FRM)
        for ly in (-0.28, 0.28):
            lrot = Matrix.Rotation(math.radians(12 if ly > 0 else -12), 3, "X")
            add_part(bm, cmap, make_box(0.055, 0.055, 0.67, (tx, ly * 1.15, 0.45), rot=lrot, omit="bt"), STEEL_FRM)
    add_part(bm, cmap, make_box(1.52, 0.045, 0.045, (0.0, 0.0, 0.36), omit="bx"), STEEL_FRM)
    # 3 cedar tabletop planks (Z = 0.805 .. 0.850m)
    for py in (-0.26, 0.0, 0.26):
        add_part(bm, cmap, make_box(2.14, 0.23, 0.046, (0.0, py, 0.826), omit="b"), CEDAR_SLAT)

    # Twin recessed cedar picnic benches (Y = -0.84, +0.84)
    for side in (-1.0, 1.0):
        by = side * 0.84
        for bx in (-0.74, 0.74):
            add_part(bm, cmap, make_box(0.055, 0.34, 0.36, (bx, by, 0.31), omit="bt"), STEEL_FRM)
        for dy in (-0.095, 0.095):
            add_part(bm, cmap, make_box(2.14, 0.165, 0.042, (0.0, by + dy, 0.512), omit="b"), CEDAR_SEAT)

    filename = (
        "hanriver-shade-pergola-illustrative-louver-soffit.glb"
        if illustrative_louver_soffit else "hanriver-shade-pergola.glb"
    )
    # The unplaced variant allows for Blender 5.3's float RGB vertex export.
    return finalize_and_export(
        filename, bm, cmap, roughness=0.56, metallic=0.22,
        max_file_bytes=(36 if illustrative_louver_soffit else 32) * 1024,
    )


# ── 3. Iconic Han River Ramen & Convenience Booth (한강공원 라면·편의점 수변 매점 부스) ──
# 4.80m (X) x 2.80m (Y) x 3.15m tall (Z: -0.35 .. +3.15), front facing -Y (Three.js +Z)
def build_hanriver_ramen_kiosk():
    clear_scene()
    bm, cmap = bmesh.new(), {}

    CONC_BASE  = (0.50, 0.50, 0.48)  # Precast concrete riverfront deck & -0.35m burial skirt
    CONC_TOP   = (0.64, 0.64, 0.62)  # Brushed pale-concrete customer apron top
    SLATE_WALL = (0.20, 0.22, 0.26)  # Modern dark-slate modular steel kiosk cladding
    SLATE_TRIM = (0.14, 0.16, 0.19)  # Deep anodized window mullions, roof rim & counter frame
    CEDAR_WOOD = (0.64, 0.43, 0.24)  # Warm architectural cedar cladding slats & standing counter
    CEDAR_SOFF = (0.58, 0.38, 0.21)  # Warm cedar under-canopy soffit ceiling
    STEEL_BRSH = (0.60, 0.65, 0.70)  # Brushed stainless ramen-cooker housing & backsplash
    HOB_DARK   = (0.09, 0.10, 0.12)  # Dark glass-ceramic induction hob plates
    BOWL_FOIL  = (0.76, 0.68, 0.46)  # Satin gold-foil paper ramen bowls (lin r=0.537 -> 0 glow!)
    PACK_RED   = (0.70, 0.18, 0.16)  # Interior ramen shelf accent pack (lin r=0.448, r-g=0.42 -> 0 glow!)
    PACK_GRN   = (0.22, 0.52, 0.28)  # Interior drink/snack shelf pack (0 glow!)
    PACK_YLW   = (0.78, 0.60, 0.22)  # Interior snack shelf pack (lin r=0.57, b=0.04 -> 0 glow!)

    # Intentional night-only (* uN) emissive vertex colors verified against rooftop-props.js:
    # 1) uI (vLY in [0.45, 2.55]): lin (0.933, 0.807, 0.604) -> warm cream interior convenience glow
    GLOW_INTERIOR = (0.97, 0.91, 0.80)
    # 2) wG (vLY in [2.20, 5.25]): lin (0.913, 0.728, 0.367)
    #    - at Z = 2.79..3.02 (>=2.75): warm-white backlit fascia signboard
    #    - at Z = 2.64 (<2.75): rich golden-amber under-awning soffit LED strip
    GLOW_FASCIA   = (0.96, 0.87, 0.64)
    # 3) uL amber accent (vLY in [1.55, 5.65]): lin (0.933, 0.539, 0.162) -> warm orange ramen logo bar
    GLOW_AMBER    = (0.97, 0.76, 0.44)

    # 1) Continuous concrete riverfront foundation deck (-0.35 .. +0.14m)
    add_part(bm, cmap, make_box(4.84, 2.84, 0.44, (0.0, 0.0, -0.13), omit="bt"), CONC_BASE)
    add_part(bm, cmap, make_box(4.86, 2.86, 0.06, (0.0, 0.0, 0.12), omit="b"), CONC_TOP)

    # 2) Enclosed dark-slate modular kiosk body (X: -2.28..+1.08, Y: -0.60..+1.22, Z: 0.15..2.68m)
    add_part(bm, cmap, make_box(3.36, 0.18, 2.53, (-0.60,  1.13, 1.415), omit="bt"), SLATE_WALL)
    add_part(bm, cmap, make_box(0.18, 1.66, 2.53, ( 0.99,  0.22, 1.415), omit="bt"), SLATE_WALL)
    add_part(bm, cmap, make_box(0.18, 1.66, 2.53, (-2.19,  0.22, 1.415), omit="bt"), SLATE_WALL)
    add_part(bm, cmap, make_box(3.18, 0.18, 0.83, (-0.60, -0.51, 0.565), omit="bxr"), SLATE_WALL)
    add_part(bm, cmap, make_box(3.18, 0.18, 0.30, (-0.60, -0.51, 2.530), omit="txr"), SLATE_WALL)

    # Warm vertical architectural cedar cladding fins on front corners & left wall
    for fx in (-2.22, -2.07, 0.92, 1.04):
        add_part(bm, cmap, make_box(0.085, 0.055, 2.48, (fx, -0.625, 1.40), omit="btr"), CEDAR_WOOD)
    for fy in (-0.25, 0.35, 0.95):
        add_part(bm, cmap, make_box(0.045, 0.14, 2.46, (-2.30, fy, 1.40), omit="btp"), CEDAR_WOOD)

    # 3) Recessed Warm Backlit Service Window & Convenience Showcase (X: -2.00..+0.84, Z: 1.00..2.38m)
    add_part(bm, cmap, make_quad_xz(-2.00, 0.84, 1.04, 2.36, -0.34, -1.0), GLOW_INTERIOR)
    add_part(bm, cmap, make_quad_xy(-2.00, 0.84, -0.60, -0.34, 2.36, up=False), CEDAR_SOFF)
    # 2 interior convenience store snack/ramen shelves + colorful non-emissive cup-ramen blocks
    for sz in (1.42, 1.82):
        add_part(bm, cmap, make_box(2.74, 0.18, 0.032, (-0.58, -0.44, sz), omit="rx"), SLATE_TRIM)
    shelf_items = [
        (-1.68, 1.54, 0.42, 0.20, PACK_RED),
        (-1.12, 1.53, 0.44, 0.18, PACK_YLW),
        (-0.56, 1.54, 0.42, 0.20, PACK_GRN),
        ( 0.18, 1.54, 0.54, 0.20, PACK_RED),
        (-1.60, 1.94, 0.46, 0.20, PACK_YLW),
        (-0.98, 1.94, 0.48, 0.20, PACK_RED),
        (-0.34, 1.94, 0.44, 0.20, PACK_GRN),
        ( 0.26, 1.94, 0.48, 0.20, PACK_YLW),
    ]
    for ix, iz, iw, ih, col in shelf_items:
        add_part(bm, cmap, make_box(iw, 0.11, ih, (ix, -0.44, iz), omit="rb"), col)

    # Dark anodized storefront window mullions + warm oiled-cedar service counter sill
    for mx in (-1.05, -0.10):
        add_part(bm, cmap, make_box(0.052, 0.065, 1.38, (mx, -0.585, 1.69), omit="btr"), SLATE_TRIM)
    add_part(bm, cmap, make_box(2.88, 0.065, 0.052, (-0.58, -0.585, 2.365), omit="tr"), SLATE_TRIM)
    add_part(bm, cmap, make_box(2.96, 0.38, 0.062, (-0.58, -0.71, 0.995), omit="r"), CEDAR_WOOD)

    # Side glass entrance door on -X wall (X = -2.285) with warm interior upper pane (uI)
    add_part(bm, cmap, make_box(0.05, 0.86, 2.08, (-2.285, 0.38, 1.19), omit="bp"), SLATE_TRIM)
    add_part(bm, cmap, make_quad_yz(0.04, 0.72, 1.06, 2.12, -2.312, -1.0), GLOW_INTERIOR)

    # 4) Cantilevered Modern Riverfront Roof Awning & Illuminated Fascia (Z = 2.66 .. 3.15m)
    add_part(bm, cmap, make_box(4.86, 2.74, 0.36, (0.0, -0.02, 2.91), omit="bt"), SLATE_WALL)
    add_part(bm, cmap, make_box(4.92, 2.80, 0.08, (0.0, -0.02, 3.11), omit="b"), SLATE_TRIM)
    add_part(bm, cmap, make_quad_xy(-2.42, 2.42, -1.38, 1.34, 2.73, up=False), CEDAR_SOFF)

    # Front Illuminated Signage Fascia (Y = -1.395, Z = 2.78 .. 3.04m)
    add_part(bm, cmap, make_box(4.46, 0.04, 0.28, (0.0, -1.392, 2.91), omit="r"), SLATE_TRIM)
    add_part(bm, cmap, make_quad_xz(-2.14, 2.14, 2.80, 3.02, -1.414, -1.0), GLOW_FASCIA)
    add_part(bm, cmap, make_quad_xz(-1.98, -0.68, 2.86, 2.96, -1.418, -1.0), GLOW_AMBER)
    add_part(bm, cmap, make_quad_xz( 0.68,  1.98, 2.86, 2.96, -1.418, -1.0), GLOW_AMBER)
    add_part(bm, cmap, make_quad_xz(-0.28,  0.28, 2.83, 2.99, -1.416, -1.0), SLATE_TRIM)
    add_part(bm, cmap, make_quad_xz(-0.20,  0.20, 2.86, 2.96, -1.420, -1.0), GLOW_AMBER)

    # Under-Awning Warm Soffit LED Strip (Z = 2.715m < 2.75m -> rich golden-amber wG night downlight!)
    add_part(bm, cmap, make_box(4.20, 0.12, 0.026, (0.0, -1.04, 2.715), omit="t"), GLOW_FASCIA)

    # Right-bay awning corner steel columns + rear cedar privacy slatted screen
    add_part(bm, cmap, make_box(0.11, 0.11, 2.58, (2.26, -1.22, 1.44), omit="bt"), SLATE_TRIM)
    add_part(bm, cmap, make_box(0.11, 0.11, 2.58, (2.26,  1.16, 1.44), omit="bt"), SLATE_TRIM)
    for sx in (1.34, 1.68, 2.02):
        add_part(bm, cmap, make_box(0.09, 0.06, 2.56, (sx, 1.16, 1.43), omit="bt"), CEDAR_WOOD)

    # 5) Iconic Outdoor Cedar Standing Ramen-Cooker Counter (한강 라면 즉석조리기 바)
    add_part(bm, cmap, make_box(1.06, 1.56, 0.78, (1.68, 0.20, 0.54), omit="bt"), SLATE_WALL)
    add_part(bm, cmap, make_box(1.14, 1.72, 0.072, (1.68, 0.14, 0.966), omit="b"), CEDAR_WOOD)
    add_part(bm, cmap, make_box(1.08, 0.045, 0.56, (1.68, 0.98, 1.28), omit="b"), STEEL_BRSH)
    add_part(bm, cmap, make_box(0.96, 0.07, 0.06, (1.68, 0.92, 1.54), omit="tr"), GLOW_INTERIOR)

    # 2 Instant-Ramen Induction Cooker Units (즉석 라면조리기) + 2 Foil Ramen Bowls (은박 라면용기)
    for rx in (1.44, 1.94):
        add_part(bm, cmap, make_box(0.36, 0.44, 0.085, (rx, 0.50, 1.045), omit="b"), STEEL_BRSH)
        add_part(bm, cmap, make_quad_xy(rx - 0.14, rx + 0.14, 0.30, 0.58, 1.092), HOB_DARK)
        add_part(bm, cmap, make_box(0.34, 0.12, 0.34, (rx, 0.68, 1.255), omit="b"), STEEL_BRSH)
        add_part(bm, cmap, make_box(0.06, 0.18, 0.045, (rx, 0.54, 1.38), omit="r"), STEEL_BRSH)
        add_part(bm, cmap, make_cyl(0.074, 0.096, 0.078, 8, (rx, 0.44, 1.132), cap_bot=False), BOWL_FOIL, smooth=True)

    return finalize_and_export(
        "hanriver-ramen-kiosk.glb",
        bm,
        cmap,
        allowed_night_tags=("uI", "wG", "uL"),
        roughness=0.46,
        metallic=0.28,
    )


def render_contact_sheet(preview_path):
    """Render all 3 exported Han River Park GLBs side-by-side in a bright Blender Cycles studio."""
    clear_scene()
    os.makedirs(os.path.dirname(preview_path), exist_ok=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = False
    scene.render.resolution_x = 1440
    scene.render.resolution_y = 640
    scene.render.film_transparent = False
    scene.view_settings.view_transform = "AgX"

    # Bright studio world
    world = bpy.data.worlds.new("Studio")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.78, 0.85, 0.92, 1.0)
        bg.inputs["Strength"].default_value = 0.85

    # Ground plane at Z = 0 (showing -0.35m burial skirts cleanly hidden below y=0!)
    bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, 0))
    ground = bpy.context.active_object
    gmat = bpy.data.materials.new("Ground")
    gmat.use_nodes = True
    gbsdf = gmat.node_tree.nodes.get("Principled BSDF")
    gbsdf.inputs["Base Color"].default_value = (0.58, 0.62, 0.56, 1.0)
    gbsdf.inputs["Roughness"].default_value = 0.88
    ground.data.materials.append(gmat)

    # Import all 3 GLBs arranged cleanly along X
    placements = [
        ("hanriver-railing.glb", (-5.4, 0.0, 0.0), math.radians(-16)),
        ("hanriver-shade-pergola.glb", (-0.1, 0.0, 0.0), math.radians(-18)),
        ("hanriver-ramen-kiosk.glb", (5.5, 0.0, 0.0), math.radians(-22)),
    ]
    for fname, loc, rotz in placements:
        bpy.ops.import_scene.gltf(filepath=os.path.join(OUT_DIR, fname))
        for obj in bpy.context.selected_objects:
            if obj.type == "MESH":
                obj.location = loc
                obj.rotation_euler = (0.0, 0.0, rotz)

    # Sun + fill lights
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

    # Studio camera framing all 3 props completely at eye-level 3/4 view
    cdata = bpy.data.cameras.new("Cam")
    cdata.lens = 38
    cobj = bpy.data.objects.new("Cam", cdata)
    cobj.location = (0.2, -18.5, 3.8)
    direction = Vector((0.2, 0.0, 1.35)) - cobj.location
    cobj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(cobj)
    scene.camera = cobj

    scene.render.filepath = preview_path
    bpy.ops.render.render(write_still=True)
    print(f"[gen_hanriver_props] Studio contact sheet rendered -> {preview_path}")


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    if "--illustrative-louver-soffit" in argv:
        build_hanriver_shade_pergola(illustrative_louver_soffit=True)
        return
    build_hanriver_railing()
    build_hanriver_shade_pergola()
    build_hanriver_ramen_kiosk()
    if "--preview" in argv:
        idx = argv.index("--preview")
        if idx + 1 < len(argv):
            render_contact_sheet(argv[idx + 1])


if __name__ == "__main__":
    main()
