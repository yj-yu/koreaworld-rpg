"""Small kit over Blender (pip install bpy): flat colours, letters with thickness, simple solids, one picture from the front or from above.
Units are metres, x to the right, y up the picture, z towards the viewer. FONTS holds the SIL OFL 1.1 fonts of npm @expo-google-fonts/*."""
import bpy, math, os, random, glob
FONTS = os.environ.get('FONTS', '/tmp/fonts')
FACE = {'heavy': 'BlackHanSans', 'round': 'Jua', 'square': 'DoHyeon', 'fat': 'BagelFatOne', 'black': 'GothicA1_900', 'gothic': 'GothicA1_700', 'light': 'GothicA1_500', 'song': 'YeonSung', 'pen': 'NanumPenScript', 'brush': 'EastSeaDokdo', 'tech': 'Gugi'}
_mats, _fonts, _mesh = {}, {}, {}


def lin(h):
    if len(h) == 4: h = '#' + ''.join(c * 2 for c in h[1:])
    v = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [c / 12.92 if c < .04045 else ((c + .055) / 1.055) ** 2.4 for c in v]


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    _mats.clear(); _fonts.clear(); _mesh.clear()
    s = bpy.context.scene
    s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = 48; s.cycles.use_denoising = True; s.cycles.max_bounces = 5
    s.view_settings.view_transform = 'Standard'; s.render.image_settings.file_format = 'PNG'; s.render.film_transparent = False
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True
    return s


def mat(hex='#ffffff', rough=.6, metal=0, image=None, coat=0, alpha=1, trans=0, emit=0):
    k = (hex, rough, metal, image, coat, alpha, trans, emit)
    if k in _mats: return _mats[k]
    m = bpy.data.materials.new('m'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*lin(hex), 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = coat; b.inputs['Alpha'].default_value = alpha; b.inputs['Transmission Weight'].default_value = trans
    if emit: b.inputs['Emission Color'].default_value = (*lin(hex), 1); b.inputs['Emission Strength'].default_value = emit
    if image:
        t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(image, check_existing=True); m.node_tree.links.new(t.outputs['Color'], b.inputs['Base Color'])
    _mats[k] = m; return m


def put(o, m, at=(0, 0, 0), rot=(0, 0, 0), size=None):
    bpy.context.collection.objects.link(o); o.location = at; o.rotation_euler = rot
    if size: o.scale = size
    if o.data is not None and hasattr(o.data, 'materials') and m:
        if not o.data.materials: o.data.materials.append(m)
        o.material_slots[0].link = 'OBJECT'; o.material_slots[0].material = m
    return o


def _get(name, make):
    if name not in _mesh:
        import bmesh
        b = bmesh.new(); make(bmesh, b); me = bpy.data.meshes.new(name); b.to_mesh(me); b.free()
        if name not in ('cube',): 
            for p in me.polygons: p.use_smooth = True
        _mesh[name] = me
    return _mesh[name]


def cube(at, size, m, rot=(0, 0, 0), bevel=0):
    """the front (+z) face carries the whole picture of an image material"""
    def make(bm, b):
        bm.ops.create_cube(b, size=1); uv = b.loops.layers.uv.new()
        for f in b.faces:
            n = f.normal
            for l in f.loops:
                c = l.vert.co
                l[uv].uv = (c.x + .5, c.y + .5) if abs(n.z) > .5 else ((c.z + .5) * .1, c.y + .5) if abs(n.x) > .5 else (c.x + .5, (c.z + .5) * .1)
    o = put(bpy.data.objects.new('c', _get('cube', make)), m, at, rot, size)
    if bevel: d = o.modifiers.new('b', 'BEVEL'); d.width = bevel; d.segments = 3
    return o


def ball(at, r, m, rot=(0, 0, 0)):
    size = r if hasattr(r, '__len__') else (r, r, r)
    return put(bpy.data.objects.new('s', _get('ball', lambda bm, b: bm.ops.create_uvsphere(b, u_segments=32, v_segments=20, radius=1))), m, at, rot, size)


def tube(at, r, h, m, rot=(0, 0, 0), r2=None, name=None):
    """along z before it is turned"""
    k = f'tube{r2 / r if r2 is not None else 1:.2f}'
    o = put(bpy.data.objects.new('t', _get(k, lambda bm, b: bm.ops.create_cone(b, cap_ends=True, segments=28, radius1=1, radius2=r2 / r if r2 is not None else 1, depth=1))), m, at, rot, (r, r, h))
    for p in o.data.polygons: p.use_smooth = len(p.vertices) < 6
    return o


def poly(points, m, z=0, deep=.02, bevel=0):
    """a flat shape cut out of a board"""
    c = bpy.data.curves.new('p', 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = deep / 2; c.bevel_depth = bevel; c.bevel_resolution = 3
    s = c.splines.new('POLY'); s.points.add(len(points) - 1); s.use_cyclic_u = True
    for q, p in zip(s.points, points): q.co = (p[0], p[1], 0, 1)
    return put(bpy.data.objects.new('p', c), m, (0, 0, z + deep / 2))


def rounded(x, y, w, h, r, n=8):
    out = []
    for cx, cy, a in ((x + w / 2 - r, y + h / 2 - r, 0), (x - w / 2 + r, y + h / 2 - r, 90), (x - w / 2 + r, y - h / 2 + r, 180), (x + w / 2 - r, y - h / 2 + r, 270)):
        out += [(cx + r * math.cos(math.radians(a + 90 * k / n)), cy + r * math.sin(math.radians(a + 90 * k / n))) for k in range(n + 1)]
    return out


def clean(o, m):
    """letters as plain curves without points that lie on each other: those throw long spikes once the edge is rounded"""
    dg = bpy.context.evaluated_depsgraph_get(); f = o.data; d = bpy.data.curves.new('k', 'CURVE'); d.dimensions = '2D'; d.fill_mode = 'BOTH'; d.extrude = f.extrude; d.bevel_depth = f.bevel_depth; d.bevel_resolution = f.bevel_resolution
    src = o.to_curve(dg)
    for s in src.splines:
        pts = []; n = len(s.bezier_points)
        for i in range(n):
            a, b = s.bezier_points[i], s.bezier_points[(i + 1) % n]; line = (a.handle_right - a.co).length < 1e-5 and (b.handle_left - b.co).length < 1e-5
            for k in range(1 if line else 7): t = k / 7; u = 1 - t; pts.append(a.co * u ** 3 + a.handle_right * 3 * u * u * t + b.handle_left * 3 * u * t * t + b.co * t ** 3)
        out = []
        for p in pts:
            if not out or (p - out[-1]).length > .0035: out.append(p)
        while len(out) > 3 and (out[0] - out[-1]).length < .0035: out.pop()
        again = True
        while again and len(out) > 4: # needles: a point where the line turns back on itself
            again = False
            for i in range(len(out)):
                a, b, c = out[i - 1], out[i], out[(i + 1) % len(out)]
                if (b - a).normalized().dot((c - b).normalized()) < -.6: out.pop(i); again = True; break
        if len(out) < 3: continue
        q = d.splines.new('POLY'); q.points.add(len(out) - 1); q.use_cyclic_u = True
        for e, p in zip(q.points, out): e.co = (*p, 1)
    loc, rot = o.location.copy(), o.rotation_euler.copy(); o.to_curve_clear(); bpy.data.objects.remove(o); o = put(bpy.data.objects.new('k', d), m, loc, rot); bpy.context.view_layer.update(); return o


def text(t, x, y, h, m, face='black', z=0, deep=.004, wide=None, align='CENTER', bevel=0, grow=0, slant=0, space=1.0, tilt=0):
    """middle of the word at x, y; h is about the height of a letter; not wider than `wide`. grow: thicker outline, for the plate behind"""
    if face not in _fonts:
        _fonts[face] = bpy.data.fonts.load([f for f in glob.glob(FONTS + '/**/*.ttf', recursive=True) if FACE[face] in f][0])
    c = bpy.data.curves.new('w', 'FONT'); c.body = t; c.font = _fonts[face]; c.size = h * 1.12; c.align_x = align; c.align_y = 'CENTER'; c.extrude = deep / 2; c.bevel_depth = bevel; c.bevel_resolution = 3; c.offset = grow; c.shear = slant; c.space_character = space
    o = put(bpy.data.objects.new('w', c), m, (x, y, z + deep / 2 + bevel), (0, 0, tilt)); bpy.context.view_layer.update()
    if bevel > .003: o = clean(o, m)
    b = [v[1] for v in o.bound_box]; mid = (min(b) + max(b)) / 2; w = o.dimensions.x; k = min(1, wide / w) if wide else 1
    o.scale = (k, max(k, min(1, k * 1.25)), 1); o.location.y = y - mid * o.scale.y; return o


def light(ambient=.55, sun=2.6, frm=(-.35, .8, .9), soft=.35, tint=(1, 1, 1)):
    bpy.context.scene.world.node_tree.nodes['Background'].inputs[0].default_value = (*tint, 1); bpy.context.scene.world.node_tree.nodes['Background'].inputs[1].default_value = ambient
    d = bpy.data.lights.new('sun', 'SUN'); d.energy = sun; d.angle = soft; o = bpy.data.objects.new('sun', d); bpy.context.collection.objects.link(o)
    from mathutils import Vector
    o.rotation_euler = Vector(frm).to_track_quat('Z', 'Y').to_euler(); return o


def shoot(path, w, h, px, py, z=20, samples=None, depth=None):
    """the rectangle w x h round the origin, seen from +z, without perspective. depth: also save the height above z = 0 as 0 to 1 of this many metres"""
    s = bpy.context.scene; c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = max(w, h * px / py) if px >= py else max(h, w * py / px); c.clip_end = 60
    o = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(o); o.location = (0, 0, z); s.camera = o
    s.render.resolution_x, s.render.resolution_y = px, py; s.render.pixel_aspect_x = 1; s.render.pixel_aspect_y = (h / py) / (w / px)
    if px >= py: c.ortho_scale = w
    if samples: s.cycles.samples = samples
    s.render.filepath = path; bpy.ops.render.render(write_still=True)
    if depth:
        import numpy as np
        from mathutils import Vector
        dg = bpy.context.evaluated_depsgraph_get(); nx, ny = 24, max(4, round(24 * h / w)); out = np.zeros((ny, nx))
        for j in range(ny):
            for i in range(nx):
                hit, p, *_ = s.ray_cast(dg, Vector(((i / (nx - 1) - .5) * w * .995, (j / (ny - 1) - .5) * h * .995, z - 1)), Vector((0, 0, -1))); out[j, i] = p.z if hit else 0
        np.save(path.rsplit('.', 1)[0] + '.npy', out)
