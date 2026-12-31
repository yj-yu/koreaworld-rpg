"""The far walls of the shops, seen through their openings: eight small rooms built from simple shapes and rendered with Cycles.
python3 rooms.py OUT_DIR [number]   writes room0.png .. room7.png (244 x 192), order as ROOMS in mesh.py. Our own scenes, nothing from a photograph."""
import bpy, math, os, random, sys
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True); W, H = 3.4, 2.68; r = random.Random(3)
def mat(c, rough=.6, glow=0, metal=0):
    m = bpy.data.materials.new('m'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if glow: b.inputs['Emission Color'].default_value = (*c, 1); b.inputs['Emission Strength'].default_value = glow
    return m
def tiles(c, j, n):
    m = mat(c, .3); t = m.node_tree; k = t.nodes.new('ShaderNodeTexBrick'); k.offset = 0; k.inputs['Color1'].default_value = (*c, 1); k.inputs['Color2'].default_value = (*[v * .93 for v in c], 1); k.inputs['Mortar'].default_value = (*j, 1); k.inputs['Scale'].default_value = n; k.inputs['Mortar Size'].default_value = .015; k.inputs['Brick Width'].default_value = .5; k.inputs['Row Height'].default_value = .5
    o = t.nodes.new('ShaderNodeTexCoord'); q = t.nodes.new('ShaderNodeMapping'); q.inputs['Rotation'].default_value = (math.pi / 2, 0, 0); t.links.new(o.outputs['Object'], q.inputs['Vector']); t.links.new(q.outputs['Vector'], k.inputs['Vector']); t.links.new(k.outputs['Color'], t.nodes['Principled BSDF'].inputs['Base Color']); return m
def box(x, y, z, w, d, h, m, bevel=.006, rot=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z + h / 2), rotation=(0, 0, rot)); o = bpy.context.object; o.scale = (w, d, h); bpy.ops.object.transform_apply(location=False, rotation=False); o.data.materials.append(m)
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = min(bevel, w * .3, d * .3, h * .3); b.segments = 2
    return o
def cyl(x, y, z, q, h, m, top=None): bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=q, radius2=q if top is None else top, depth=h, location=(x, y, z + h / 2)); o = bpy.context.object; o.data.materials.append(m); [setattr(p, 'use_smooth', len(p.vertices) == 4) for p in o.data.polygons]; return o
def ball(x, y, z, a, b, c, m, bump=0):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=18, location=(x, y, z)); o = bpy.context.object; o.scale = (a, b, c); o.data.materials.append(m); [setattr(p, 'use_smooth', True) for p in o.data.polygons]
    if bump: t = bpy.data.textures.new('t', 'CLOUDS'); t.noise_scale = .5; d = o.modifiers.new('d', 'DISPLACE'); d.texture = t; d.strength = bump
    return o
STEEL, DARK, WOOD, WHITE, KRAFT, CREAM = (.55, .56, .57), (.03, .03, .035), (.32, .18, .08), (.8, .8, .77), (.45, .29, .15), (.72, .66, .52); BRIGHT = [(.55, .05, .04), (.05, .16, .42), (.05, .28, .12), (.75, .50, .04), (.72, .70, .62), (.55, .20, .04), (.32, .10, .28), (.08, .32, .36), (.70, .26, .26)]
def shelf(z, w=3.3, d=.36, m=None): box(0, -d / 2, z - .02, w, d, .022, m or mat(STEEL, .35, 0, .6))
def fill(z, f, room=.36, x0=-1.6, x1=1.6):
    x = x0
    while x < x1: x += f(x, z, room)
def pack(x, z, hh):          # a printed bag or box, with a pale label
    w = r.uniform(.12, .22); h = r.uniform(.55, .85) * hh; c = r.choice(BRIGHT); box(x + w / 2, -.16, z, w * .93, .16, h, mat(c, .45), .012); box(x + w / 2, -.243, z + h * .42, w * .66, .004, h * .26, mat(r.choice([WHITE, (.8, .7, .3)]), .6), 0); return w
def jar(x, z, hh): q = r.uniform(.05, .085); h = hh * r.uniform(.5, .75); cyl(x + q + .01, -.17, z, q, h, mat(r.choice([(.35, .12, .03), (.45, .28, .06), (.22, .26, .06), (.5, .06, .03), (.6, .5, .3), (.12, .05, .02)]), .12)); cyl(x + q + .01, -.17, z + h, q * .9, .035, mat(r.choice([(.7, .55, .1), (.6, .05, .04), WHITE]), .4)); return q * 2 + .02
def pot(x, z, hh): q = r.uniform(.11, .17); h = min(hh * .7, q * r.uniform(1., 1.5)); c = r.choice([STEEL, STEEL, (.62, .45, .10), (.5, .04, .03)]); m = mat(c, .22, 0, .8 if c != (.5, .04, .03) else 0); cyl(x + q + .02, -.18, z, q, h, m); cyl(x + q + .02, -.18, z + h, q * 1.03, .02, m, q * .7); return q * 2 + .05
def basin(x, z, hh):
    q = r.uniform(.13, .2); c = r.choice([(.65, .06, .05), (.05, .22, .55), (.05, .36, .20), (.80, .55, .06), (.75, .75, .72), (.75, .30, .45)]); m = mat(c, .35)
    for k in range(r.randint(2, 5)): cyl(x + q + .02, -.2, z + k * .045, q * .72, .11, m, q)
    return q * 2 + .05
def fold(x, z, hh):
    w = r.uniform(.24, .34); n = int(hh / .065 * r.uniform(.6, .9)); [box(x + w / 2, -.18, z + k * .062, w * r.uniform(.88, .96), .28, .056, mat(r.choice(BRIGHT + [WHITE, (.1, .1, .12), (.4, .4, .42), (.12, .15, .25)]), .95), .022) for k in range(n)]; return w + .01
def tube(z, w=1.1): box(0, -.6, z, w, .05, .03, mat((1, .95, .85), .5, 14), 0)
def notes(n, z0=1.6, z1=2.3):
    for _ in range(n): w = r.uniform(.14, .3); h = w * r.uniform(1., 1.5); x, z = r.uniform(-1.5, 1.3), r.uniform(z0, z1 - .2); box(x, -.012, z, w, .004, h, mat(r.choice([WHITE, (.85, .72, .15), WHITE, (.7, .1, .08), CREAM]), .7), 0); [box(x, -.016, z + h * (.2 + k * .2), w * .7, .002, h * .06, mat((.12, .1, .1)), 0) for k in range(3)]
def kitchen():
    wall(tiles((.74, .76, .73), (.45, .45, .43), 4.6)); s = mat(STEEL, .28, 0, .85); box(0, -.33, 0, 3.4, .62, .84, s); box(-.7, -.4, 1.75, 1.5, .8, .35, s, .02); box(-.7, -.76, 1.72, 1.5, .02, .1, mat((.35, .36, .37), .3, 0, .8)); shelf(1.42, 3.2, .3); fill(1.42, jar, .3, .15, 1.55); fill(1.42, pot, .32, -1.6, -.0)
    for x in (-1.2, -.72, -.25): box(x, -.36, .84, .4, .4, .06, mat(DARK, .5)); cyl(x, -.36, .91, .17, .22, mat(STEEL, .2, 0, .9)) if x != -.72 else cyl(x, -.36, .91, .15, .07, mat(DARK, .4), .2)
    fill(.86, pack, .34, .35, 1.0); box(1.32, -.42, .84, .55, .5, .5, mat(WHITE, .3)); box(1.32, -.68, .92, .4, .01, .3, mat(DARK, .1)); notes(5, 1.75, 2.5); fill(2.12, pot, .34, .2, 1.6); shelf(2.12, 1.5, .3)
    for k in range(9): cyl(.2 + k * .09, -.08, 1.12 + (k % 3) * .02, .006, .24, s)
def jars(): wall(mat(CREAM, .8)); [(shelf(z), fill(z, f, .36)) for z, f in ((.12, pack), (.56, jar), (1.0, pack), (1.44, jar), (1.88, pack), (2.28, pack))]
def clothes():
    wall(mat((.55, .50, .44), .9))
    for z, long in ((2.28, .82), (1.22, .80)):
        bpy.ops.mesh.primitive_cylinder_add(radius=.013, depth=3.4, location=(0, -.24, z), rotation=(0, math.pi / 2, 0)); bpy.context.object.data.materials.append(mat(STEEL, .3, 0, .8)); x = -1.62
        while x < 1.6: w = r.uniform(.045, .09); c = r.choice(BRIGHT + [(.05, .05, .07), (.35, .34, .33), (.62, .58, .5), (.12, .14, .22), (.3, .12, .14)]); h = long * r.uniform(.78, 1.); o = box(x, -.24, z - h - .03, w, .40, h, mat(c, .95), .02, r.uniform(-.12, .12)); x += w * 1.02
    fill(.0, fold, .22)
def soft():
    wall(mat((.6, .52, .42), .9))
    for z in (.05, .66, 1.27, 1.88):
        shelf(z, 3.36, .5, mat(WOOD, .6)); x = -1.62
        while x < 1.5:
            w = r.uniform(.42, .6); n = r.randint(3, 4)
            for k in range(n): ball(x + w / 2, -.28, z + .07 + k * .125, w * .5, .28, .085, mat(r.choice([(.72, .42, .50), (.80, .76, .70), (.45, .55, .72), (.62, .50, .70), (.78, .68, .45), (.30, .42, .36), (.62, .12, .16), (.82, .80, .78)]), .9), .025)
            x += w
def plastics(): wall(mat(WHITE, .8)); [(shelf(z), fill(z, f, .36)) for z, f in ((.05, basin), (.52, basin), (.98, pot), (1.42, basin), (1.86, pot), (2.26, basin))]
def table():
    wall(mat((.70, .62, .46), .85)); box(0, -.01, 0, 3.4, .03, .95, mat(WOOD, .5)); [box(-1.7 + k * .17, -.03, 0, .012, .01, .95, mat((.18, .10, .05))) for k in range(21)]; w = mat((.42, .24, .10), .4)
    for x in (-.95, .85):
        box(x, -.75, .70, .95, .6, .035, w); [box(x + a * .4, -.75 + b * .24, 0, .045, .045, .7, w) for a in (-1, 1) for b in (-1, 1)]
        for e in (-1, 1): box(x + e * .68, -.75, .42, .38, .38, .03, w); box(x + e * .85, -.75, .45, .03, .36, .42, w); [box(x + e * .68 + a * .15, -.75 + b * .15, 0, .03, .03, .42, w) for a in (-1, 1) for b in (-1, 1)]
        cyl(x - .2, -.8, .735, .035, .14, mat(STEEL, .2, 0, .8)); box(x + .1, -.82, .735, .14, .09, .07, mat(WHITE)); cyl(x + .28, -.8, .735, .03, .13, mat((.5, .05, .03), .3))
    for k, x in enumerate((-1.35, -.55, .25)): box(x, -.02, 1.35, .6, .02, .78, mat([WHITE, (.8, .62, .1), WHITE][k])); [box(x, -.034, 1.45 + i * .1, .42 - (i * 7 + k) % 3 * .06, .004, .035, mat([(.5, .05, .04), (.08, .08, .1)][(i + k) % 2])) for i in range(6)]
    box(1.15, -.05, 1.72, .72, .08, .44, mat(DARK, .15)); box(1.15, -.10, 1.75, .66, .01, .38, mat((.10, .22, .36), .3, .6), 0); cyl(.65, -.03, 2.2, .14, .03, mat(WHITE)).rotation_euler = (math.pi / 2, 0, 0)
def herbs():
    wall(mat((.42, .28, .15), .7)); d = mat((.34, .19, .08), .5)
    for i in range(9):
        for k in range(3): x, z = -1.5 + i * .375, .04 + k * .26; box(x, -.2, z, .35, .4, .24, d, .01); box(x, -.41, z + .10, .15, .006, .07, mat(CREAM), 0); cyl(x, -.42, z + .05, .012, .02, mat((.6, .42, .1), .3, 0, .8))
    [(shelf(z, 3.3, .36, mat(WOOD)), fill(z, f, .36)) for z, f in ((.88, jar), (1.28, pack), (1.68, jar), (2.1, pack))]
def fridge():
    wall(tiles((.78, .80, .78), (.5, .5, .5), 4.)); s = mat(STEEL, .25, 0, .85)
    for x in (-1.05, .0): box(x, -.34, .05, 1.0, .62, 1.95, s, .02); [(box(x + e * .245, -.655, .12, .46, .02, 1.8, mat((.62, .64, .66), .25, 0, .7), .01), box(x + e * .03, -.68, .85, .02, .03, .4, mat(DARK, .3), 0)) for e in (-1, 1)]
    box(1.12, -.35, 0, 1.0, .6, .82, s); box(1.0, -.38, .82, .5, .4, .06, mat((.75, .72, .66), .7)); box(1.42, -.35, .82, .3, .3, .3, mat(WHITE, .3)); [box(.8 + k * .1, -.04, 1.45, .03, .01, .24, s, 0) for k in range(5)]; notes(3, 1.65, 2.4); box(-1.05, -.5, 2.0, .7, .4, .3, mat((.78, .77, .72), .8)); box(.0, -.5, 2.0, .5, .4, .24, mat(KRAFT, .8))
def wall(m): box(0, .05, -.05, 3.6, .1, 2.9, m, 0)
NAMES = [kitchen, jars, clothes, soft, plastics, table, herbs, fridge]
for i in ([int(sys.argv[2])] if len(sys.argv) > 2 else range(8)):
    r.seed(i + 20); bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 40; s.cycles.use_denoising = True; s.render.resolution_x, s.render.resolution_y = 640, 368; s.view_settings.view_transform = 'Standard'
    NAMES[i](); box(0, -.6, -.06, 3.6, 1.4, .05, mat((.28, .26, .24), .8), 0)
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, .95, .87, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .38
    for x in (-.9, .9): bpy.ops.object.light_add(type='AREA', location=(x, -1.5, 2.62)); l = bpy.context.object; l.data.energy = 26; l.data.size = .9; l.data.color = (1, .93, .82); l.rotation_euler = (.35, 0, 0)
    bpy.ops.object.camera_add(location=(0, -7, H / 2), rotation=(math.pi / 2, 0, 0)); c = bpy.context.object; c.data.type = 'ORTHO'; c.data.ortho_scale = W; s.camera = c; s.render.pixel_aspect_y = 1; s.render.resolution_y = round(640 * H / W); s.render.filepath = os.path.join(OUT, f'room{i}.png'); bpy.ops.render.render(write_still=True)
from PIL import Image
for f in os.listdir(OUT):
    if f.startswith('room') and f.endswith('.png'): im = Image.open(os.path.join(OUT, f)).convert('RGB'); im.width > 320 and im.resize((244, 192), Image.LANCZOS).save(os.path.join(OUT, f))
