"""
scripts/blender/gen_stream_props.py — Blender 4.0.2 Headless Seoul 5 Tributary Streams Waterfront Props (R18)
SPDX-License-Identifier: ISC

Generates 2 iconic Seoul urban tributary stream (청계천·중랑천·안양천·홍제천·양재천) GLB assets:
  1. public/models/stream-stepping-stones.glb — Authentic Korean cut-granite stepping-stone crossing row
     (징검다리: 6 beveled granite blocks + 2 bank cobble anchors, -0.45 m submerged base skirt,
      subtle chamfer & waterline lichen shading, <=600 tris, <=45 KiB, 0 daytime & 0 night glow)
  2. public/models/stream-promenade-lamp.glb  — Seoul streamside promenade bollard/pedestrian light
     + timber-and-steel safety handrail bay (하천 산책로 볼라드등 + 친수 난간, -0.35 m slope skirt,
      warm-amber night-only LED diffuser strips via rooftop-props.js uI/wG night mask, <=600 tris, <=45 KiB, 0 daytime glow)

Conventions:
  - Single merged mesh named 'Asset', 1:1 meters, Three.js Y-up via export_yup=True
    (Blender (x, y, z) -> Three.js (x, z, -y); front faces -Y in Blender -> +Z in Three.js)
  - Baked linear vertex colors (COLOR_0) strictly audited against public/data/rooftop-props-meta.json GLSL rules

Usage:
  blender --background --python-exit-code 1 --python scripts/blender/gen_stream_props.py
  blender --background --python-exit-code 1 --python scripts/blender/gen_stream_props.py -- --preview /tmp/r18-studio.png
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
    """Exact Python mirror of public/data/rooftop-props-meta.json fragment shader emissive triggers.
    Returns (day_emissive_mag, night_emissive_mag, triggered_tags)."""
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
        f"[gen_stream_props] {filename:30s} -> {tris:4d} tris, {fsize / 1024:5.1f} KiB "
        f"| night_verts={night_hits} tags={tag_counts}"
    )
    if tris > max_tris:
        raise RuntimeError(f"Triangle budget exceeded for {filename}: {tris} > {max_tris}")
    if fsize > max_file_bytes:
        raise RuntimeError(f"File size budget exceeded for {filename}: {fsize} > {max_file_bytes}")
    return tris, fsize


# ── 1. Korean Cut-Granite Stream Stepping-Stone Row (징검다리) ──
# 6 beveled granite blocks spanning X = -2.74 .. +2.74 m + 2 flank river-cobble anchors,
# buried skirt Z = -0.45 m, dressed flat treads at Z = +0.28..+0.31 m, 0 night glow.
def add_granite_block(bm, cmap, cx, cy, sx, sy, top_z, yaw_rad, shade_bias=0.0, skirt_z=-0.45):
    # Counterclockwise chipped-corner octagonal perimeter (normalized to +/-0.5)
    outline = (
        (-0.36, -0.47), ( 0.34, -0.48), ( 0.49, -0.31), ( 0.48,  0.30),
        ( 0.35,  0.48), (-0.34,  0.47), (-0.49,  0.32), (-0.48, -0.29),
    )
    ca, sa = math.cos(yaw_rad), math.sin(yaw_rad)
    # 4 vertical tiers: submerged silt base -> waterline lichen -> damp shoulder -> beveled dry tread
    tiers = (
        (skirt_z,        1.05, (0.25, 0.27, 0.24)),
        (-0.02,          1.01, (0.34, 0.37, 0.30)),
        (top_z - 0.055,  0.98, (0.55, 0.54, 0.51)),
        (top_z,          0.87, (0.71, 0.69, 0.65)),
    )
    rings = []
    for z_val, sc, (cr, cg, cb) in tiers:
        ring = []
        for idx, (ox, oy) in enumerate(outline):
            lx = ox * sx * sc
            ly = oy * sy * sc
            wx = cx + lx * ca - ly * sa
            wy = cy + lx * sa + ly * ca
            v = bm.verts.new((wx, wy, z_val))
            # Subtle chiseled-stone corner tonal breakup (strictly < 0.82 sRGB -> 0 glow!)
            jitter = (0.018, -0.016, 0.010, -0.012)[idx % 4] + shade_bias
            cmap[v] = (
                max(0.16, min(0.80, cr + jitter)),
                max(0.16, min(0.79, cg + jitter * 0.95)),
                max(0.15, min(0.76, cb + jitter * 0.85)),
            )
            ring.append(v)
        rings.append(ring)

    n = len(outline)
    for lo, hi in zip(rings, rings[1:]):
        for i in range(n):
            ni = (i + 1) % n
            f = bm.faces.new((lo[i], lo[ni], hi[ni], hi[i]))
            f.smooth = False
    top_face = bm.faces.new(rings[-1])
    top_face.smooth = False


def build_stream_stepping_stones():
    clear_scene()
    bm, cmap = bmesh.new(), {}

    # 6 primary dressed Korean granite stepping stones (징검다리) across ~5.48m stream crossing
    stones = [
        # (cx,    cy,    sx,   sy,   top_z, yaw_deg, bias)
        (-2.34,  0.03, 0.76, 0.62, 0.285,  -2.5, -0.012),
        (-1.40, -0.04, 0.72, 0.60, 0.300,   3.0,  0.015),
        (-0.47,  0.05, 0.78, 0.64, 0.295,  -1.8,  0.005),
        ( 0.47, -0.03, 0.74, 0.60, 0.305,   2.2, -0.010),
        ( 1.40,  0.04, 0.76, 0.62, 0.290,  -3.2,  0.018),
        ( 2.34, -0.02, 0.74, 0.61, 0.285,   1.8, -0.006),
    ]
    for cx, cy, sx, sy, top_z, yaw_deg, bias in stones:
        add_granite_block(bm, cmap, cx, cy, sx, sy, top_z, math.radians(yaw_deg), shade_bias=bias)

    # 2 low half-submerged riverbank cobble anchor stones flanking the crossing ends
    anchors = [
        (-2.90,  0.22, 0.50, 0.42, 0.165,  14.0, -0.040),
        ( 2.90, -0.20, 0.48, 0.40, 0.155, -18.0, -0.035),
    ]
    for cx, cy, sx, sy, top_z, yaw_deg, bias in anchors:
        add_granite_block(bm, cmap, cx, cy, sx, sy, top_z, math.radians(yaw_deg), shade_bias=bias)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return finalize_and_export(
        "stream-stepping-stones.glb",
        bm,
        cmap,
        allowed_night_tags=(),
        roughness=0.86,
        metallic=0.04,
        max_tris=600,
        max_file_bytes=45 * 1024,
    )


# ── 2. Seoul Stream Promenade Bollard/Pedestrian Lamp + Timber-and-Steel Handrail Bay ──
# 3.20 m (X) x 0.58 m (Y) x 2.52 m (Z: -0.35 .. +2.52), front facing -Y (Three.js +Z).
# Warm-amber night-only LED diffuser strip (uI) + bollard lantern (uI) + overhead luminaire lens (wG).
def build_stream_promenade_lamp():
    clear_scene()
    bm, cmap = bmesh.new(), {}

    GRANITE_SKIRT = (0.43, 0.43, 0.41)  # Buried embankment curb base (-0.35 .. +0.09 m)
    GRANITE_COPE  = (0.64, 0.63, 0.60)  # Beveled honed Korean granite coping cap (+0.09 .. +0.14 m)
    STEEL_CHAR    = (0.18, 0.20, 0.23)  # Charcoal powder-coated architectural steel posts & lamp mast
    STEEL_BRUSH   = (0.58, 0.64, 0.70)  # Satin stainless rails (c.b > c.r -> crisp metallic response)
    CEDAR_TOP     = (0.62, 0.40, 0.22)  # Warm oiled cedar handrail & lamp accent sleeve
    CEDAR_DARK    = (0.48, 0.30, 0.16)  # Shadowed cedar underside trim
    BRONZE_CAP    = (0.24, 0.22, 0.20)  # Dark bronze anodized lamp head & bollard louver hood

    # Exact calibrated night-only emissive linear colors converted to sRGB for BYTE_COLOR export:
    # uI: vLY in [0.45, 2.55], lin=(0.91, 0.80, 0.58) -> warm golden-amber night glow, matte cream at noon
    LED_UI = tuple(linear_to_srgb(v) for v in (0.91, 0.80, 0.58))
    # wG: vLY in [2.20, 2.75], lin=(0.95, 0.76, 0.36) -> rich golden-amber 360° promenade lantern glow, matte sand at noon
    LED_WG = tuple(linear_to_srgb(v) for v in (0.95, 0.76, 0.36))

    # 1) Continuous embankment granite curb plinth with -0.35 m buried slope skirt
    add_part(bm, cmap, make_box(3.16, 0.26, 0.44, (0.0, 0.02, -0.13), omit="b"), GRANITE_SKIRT)
    add_part(bm, cmap, make_box(3.20, 0.30, 0.052, (0.0, 0.02, 0.116), omit="b"), GRANITE_COPE)

    # 2) 3 Charcoal-steel vertical handrail stanchions + bolted base flange plates
    for px in (-1.42, 0.0, 1.42):
        add_part(bm, cmap, make_box(0.13, 0.13, 0.022, (px, 0.02, 0.153), omit="b"), STEEL_CHAR)
        add_part(bm, cmap, make_box(0.064, 0.064, 0.80, (px, 0.02, 0.564), omit="bt"), STEEL_CHAR)

    # 3) 2 Brushed stainless horizontal safety rails (Z = 0.42, 0.68 m)
    for rz in (0.42, 0.68):
        add_part(bm, cmap, make_box(2.90, 0.022, 0.024, (0.0, 0.02, rz), omit="x"), STEEL_BRUSH)

    # 4) Steel carrier + warm oiled-cedar top handrail (Z = 0.95 .. 1.025 m)
    add_part(bm, cmap, make_box(3.12, 0.054, 0.024, (0.0, 0.02, 0.958)), STEEL_CHAR)
    add_part(bm, cmap, make_box(3.18, 0.104, 0.020, (0.0, 0.02, 0.980)), CEDAR_DARK)
    add_part(bm, cmap, make_box(3.18, 0.098, 0.036, (0.0, 0.02, 1.008), omit="b"), CEDAR_TOP)

    # 5) Dual-sided warm-amber under-handrail LED diffuser strip (Z = 0.912..0.954 m -> uI night-only!)
    add_part(bm, cmap, make_box(2.76, 0.062, 0.042, (0.0, 0.02, 0.933), omit="t"), LED_UI)

    # 6) Streamside Architectural Bollard Lamp (X = -1.14, Y = -0.17, Z = -0.35 .. +0.92 m)
    bx, by = -1.14, -0.17
    # Buried footing & chamfered collar
    add_part(bm, cmap, make_box(0.20, 0.20, 0.42, (bx, by, -0.14), omit="b"), GRANITE_SKIRT)
    add_part(bm, cmap, make_box(0.18, 0.18, 0.032, (bx, by, 0.086), omit="b"), STEEL_CHAR)
    # Bollard lower shaft
    add_part(bm, cmap, make_box(0.145, 0.145, 0.49, (bx, by, 0.347), omit="bt"), STEEL_CHAR)
    # 4-sided frosted warm-amber LED diffuser core (Z = 0.592 .. 0.832 m -> uI night-only!)
    add_part(bm, cmap, make_box(0.130, 0.130, 0.24, (bx, by, 0.712), omit="bt"), LED_UI)
    # Overhanging louvered dark-bronze rain-hood cap (Z = 0.832 .. 0.922 m)
    add_part(bm, cmap, make_box(0.195, 0.195, 0.064, (bx, by, 0.864)), BRONZE_CAP)
    add_part(bm, cmap, make_box(0.155, 0.155, 0.026, (bx, by, 0.909), omit="b"), STEEL_CHAR)

    # 7) Slim Seoul Streamside Pedestrian Promenade Lantern Post (X = +1.14, Y = -0.16, Z = -0.35 .. +2.58 m)
    lx, ly = 1.14, -0.16
    # Buried concrete footing & tapered octagonal base collar
    add_part(bm, cmap, make_box(0.22, 0.22, 0.42, (lx, ly, -0.14), omit="b"), GRANITE_SKIRT)
    add_part(bm, cmap, make_cyl(0.082, 0.068, 0.38, 8, (lx, ly, 0.26), cap_bot=False), STEEL_CHAR, smooth=True)
    # Slim charcoal steel mast (Z = 0.45 .. 2.18 m)
    add_part(bm, cmap, make_cyl(0.052, 0.042, 1.74, 8, (lx, ly, 1.32), cap_bot=False), STEEL_CHAR, smooth=True)
    # Warm oiled-cedar architectural accent sleeve mid-mast
    add_part(bm, cmap, make_cyl(0.058, 0.055, 0.24, 8, (lx, ly, 1.24)), CEDAR_TOP, smooth=True)
    # Lantern base collar & 2 slim architectural frame struts
    add_part(bm, cmap, make_box(0.20, 0.20, 0.045, (lx, ly, 2.202)), BRONZE_CAP)
    for sx in (-0.095, 0.095):
        add_part(bm, cmap, make_box(0.022, 0.022, 0.26, (lx + sx, ly, 2.355), omit="bt"), STEEL_CHAR)
    # 360° warm golden-amber frosted glass promenade lantern (Z = 2.225 .. 2.485 m -> rich wG golden night glow!)
    add_part(bm, cmap, make_box(0.165, 0.165, 0.26, (lx, ly, 2.355), omit="bt"), LED_WG)
    # Architectural overhanging dark-bronze rain cap (Z = 2.485 .. 2.575 m)
    add_part(bm, cmap, make_box(0.27, 0.27, 0.058, (lx, ly, 2.514)), BRONZE_CAP)
    add_part(bm, cmap, make_box(0.18, 0.18, 0.032, (lx, ly, 2.559), omit="b"), STEEL_CHAR)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return finalize_and_export(
        "stream-promenade-lamp.glb",
        bm,
        cmap,
        allowed_night_tags=("uI", "wG"),
        roughness=0.52,
        metallic=0.22,
        max_tris=600,
        max_file_bytes=45 * 1024,
    )


def render_contact_sheet(preview_path):
    """Render both stream GLBs side-by-side in a bright Blender Cycles studio."""
    clear_scene()
    os.makedirs(os.path.dirname(preview_path), exist_ok=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = False
    scene.render.resolution_x = 1280
    scene.render.resolution_y = 600
    scene.render.film_transparent = False
    scene.view_settings.view_transform = "AgX"

    world = bpy.data.worlds.new("Studio")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.78, 0.85, 0.92, 1.0)
        bg.inputs["Strength"].default_value = 0.85

    # Ground plane at Z = 0 (hiding buried skirts naturally!)
    bpy.ops.mesh.primitive_plane_add(size=30, location=(0, 0, 0))
    ground = bpy.context.active_object
    gmat = bpy.data.materials.new("Ground")
    gmat.use_nodes = True
    gbsdf = gmat.node_tree.nodes.get("Principled BSDF")
    gbsdf.inputs["Base Color"].default_value = (0.36, 0.48, 0.52, 1.0)
    gbsdf.inputs["Roughness"].default_value = 0.42
    ground.data.materials.append(gmat)

    placements = [
        ("stream-stepping-stones.glb", (-2.9, 0.0, 0.0), math.radians(-14)),
        ("stream-promenade-lamp.glb",  ( 2.6, 0.0, 0.0), math.radians(-20)),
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
    cdata.lens = 40
    cobj = bpy.data.objects.new("Cam", cdata)
    cobj.location = (0.0, -10.8, 2.9)
    direction = Vector((0.0, 0.0, 0.85)) - cobj.location
    cobj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(cobj)
    scene.camera = cobj

    scene.render.filepath = preview_path
    bpy.ops.render.render(write_still=True)
    print(f"[gen_stream_props] Studio contact sheet rendered -> {preview_path}")


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    build_stream_stepping_stones()
    build_stream_promenade_lamp()
    if "--preview" in argv:
        idx = argv.index("--preview")
        if idx + 1 < len(argv):
            render_contact_sheet(argv[idx + 1])


if __name__ == "__main__":
    main()
