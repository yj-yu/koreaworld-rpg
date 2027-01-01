"""Blender half of scripts/nature/rock-skin.mjs (pip install bpy numpy): a rock skin over the painted ground of a mountain.
In: ground.f32 (the terrain of the game on a 2.5 m grid), smooth.f32 (the same surface before it was put on 10 m points), mask.f32 (rock 0 to 1), in.json.
Out for each group and level: points (int16, 2 cm, round the middle of the group), normals with shade (int8), green (uint8), triangles (uint16).
The skin lies on the higher of the two surfaces and goes under the ground at its rim. Ledges follow beds (style.bed metres apart), joints cut them
upright; hollows are shaded with Blender's dirty vertex colours; Decimate thins the skin to the two levels. All of that is an estimate."""
import json, math, os, sys
import numpy as np
import bpy, bmesh
from mathutils import Vector, noise

d = sys.argv[-1]
J = json.load(open(os.path.join(d, 'in.json')))
NX, NZ, ST = J['nx'], J['nz'], J['step']
SY = J['style']
read = lambda n: np.fromfile(os.path.join(d, n), 'f4').reshape(NZ, NX)
ground, smooth, mask = read('ground.f32'), read('smooth.f32'), read('mask.f32')
sm = lambda a, b, t: (lambda u: u * u * (3 - 2 * u))(np.clip((t - a) / (b - a), 0, 1))

# which points carry skin: rock and two rings round it, which go under the ground
near = mask > 0
for _ in range(2):
    n = near.copy(); n[1:] |= near[:-1]; n[:-1] |= near[1:]; n[:, 1:] |= near[:, :-1]; n[:, :-1] |= near[:, 1:]; near = n
top = np.maximum(smooth, ground + .9)
y = ground - 3.5 + (top - ground + 3.5) * sm(0, .22, mask)
gz, gx = np.gradient(y, ST)
nrm = np.stack([-gx, np.ones_like(y), -gz], -1); nrm /= np.linalg.norm(nrm, axis=-1, keepdims=True)
steep = 1 - nrm[..., 1]
X, Z = np.meshgrid(J['x0'] + np.arange(NX) * ST, J['z0'] + np.arange(NZ) * ST)
P = np.stack([X, y, Z], -1)
# ledges, joints and blocks: points move along the slope's normal, so walls get overhangs and steps
ids = np.argwhere(near)
push = np.zeros(y.shape)
for j, i in ids:
    x, h, z = P[j, i]; s = steep[j, i]; m = float(sm(.08, .45, mask[j, i]))
    if m <= 0: continue
    warp = noise.noise(Vector((x / 60, z / 60, h / 90)))
    bed = (h / SY['bed'] + 1.3 * warp) % 1  # one bed of lava, or one shell of granite
    ledge = (1 - bed) ** 2 * 2.4 - .5  # stands out under its upper edge, undercut below
    joint = max(0, 1 - abs(noise.noise(Vector((x / SY['wide'], z / SY['wide'], h / 40)))) * 7)  # upright clefts
    block = noise.ridged_multi_fractal(Vector((x / 22, h / 30, z / 22)), 1, 2, 3, 1, 2) - 1.2
    fine = noise.noise(Vector((x / 3.1, h / 3.1, z / 3.1)))
    push[j, i] = m * (min(1, s * 2.2) * (ledge * SY['ledge'] - joint * SY['joint'] + block * SY['block']) + fine * .7)
P += nrm * push[..., None]
P[..., 1] = np.maximum(P[..., 1], np.where(mask > .2, ground + .6, -1e9))  # never under the terrain where rock shows

mid = np.array([J['mid'][0], 0, J['mid'][1]])
me = bpy.data.meshes.new('skin'); bm = bmesh.new(); at = {}
for j, i in ids: at[(j, i)] = bm.verts.new((P[j, i, 0] - mid[0], -(P[j, i, 2] - mid[2]), P[j, i, 1]))  # Blender: z up, y north
for (j, i), v in at.items():
    q = [at.get((j, i)), at.get((j + 1, i)), at.get((j + 1, i + 1)), at.get((j, i + 1))]
    if None in q or max(mask[j, i], mask[j + 1, i], mask[j + 1, i + 1], mask[j, i + 1]) <= 0 and not (near[j, i] and near[j + 1, i + 1]): continue
    a, b, c, e = q
    for t in ([a, b, c], [a, c, e]) if (i + j) & 1 else ([a, b, e], [b, c, e]): bm.faces.new(t)
bm.verts.ensure_lookup_table(); bm.normal_update(); bm.to_mesh(me); bm.free()
ob = bpy.data.objects.new('skin', me); bpy.context.scene.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob; ob.select_set(True)
for p in me.polygons: p.use_smooth = True
# shade of hollows and clefts
col = me.color_attributes.new('shade', 'FLOAT_COLOR', 'POINT'); me.color_attributes.active_color = col
for c in col.data: c.color = (1, 1, 1, 1)
try:
    bpy.ops.object.mode_set(mode='VERTEX_PAINT'); bpy.ops.paint.vertex_color_dirt(blur_strength=1, blur_iterations=2, clean_angle=math.pi, dirt_angle=math.radians(40), dirt_only=True, normalize=True); bpy.ops.object.mode_set(mode='OBJECT'); print('dirty vertex colours')
except Exception as e:
    print('no dirty vertex colours:', e)
# green on shoulders and ledges, kept as a second colour so that it thins with the mesh
green = me.color_attributes.new('green', 'FLOAT_COLOR', 'POINT')
for v, g in zip(me.vertices, green.data):
    w = float(sm(SY['green'], .97, v.normal.z)) * (.35 + .65 * (.5 + .5 * noise.noise(Vector((v.co.x / 13, v.co.y / 13, v.co.z / 13)))))
    g.color = (w, w, w, 1)

# groups by bearing round the middle, or along the axis of a ridge: equal shares of the faces
cen = np.array([(p.center.x, p.center.y) for p in me.polygons])
ang = cen[:, 0] * J['axis'][0] - cen[:, 1] * J['axis'][1] if J['axis'] else (np.degrees(np.arctan2(-cen[:, 0], -cen[:, 1])) + 360) % 360  # metres along the ridge; or degrees: 0 south, 90 west
cut = np.quantile(ang, np.linspace(0, 1, len(J['groups']) + 1)); cut[0] -= 1; cut[-1] += 1
out = []
for g, (name, fine, far) in enumerate(J['groups']):
    res = {'k': name}
    for lv, want in (('fine', fine), ('far', far)):
        c = ob.copy(); c.data = me.copy(); bpy.context.scene.collection.objects.link(c)
        b = bmesh.new(); b.from_mesh(c.data); b.faces.ensure_lookup_table()
        more = (1.2 if lv == 'far' else .5) * (5 if J['axis'] else 1)  # degrees or metres of overlap, so that no gap opens between a fine and a far group
        bmesh.ops.delete(b, geom=[f for f in b.faces if not cut[g] - more < ang[f.index] <= cut[g + 1] + more], context='FACES'); bmesh.ops.delete(b, geom=[v for v in b.verts if not v.link_faces], context='VERTS'); b.to_mesh(c.data); n = len(b.faces); b.free()
        m = c.modifiers.new('thin', 'DECIMATE'); m.ratio = min(1, want / n)
        bpy.context.view_layer.objects.active = c
        ev = c.evaluated_get(bpy.context.evaluated_depsgraph_get()); t = ev.to_mesh(); t.calc_loop_triangles()
        V = np.array([(v.co.x + mid[0], v.co.z, -v.co.y + mid[2]) for v in t.vertices]);
        gi, gj = np.clip((V[:, 0] - J['x0']) / ST, 0, NX - 1.001), np.clip((V[:, 2] - J['z0']) / ST, 0, NZ - 1.001); i0, j0 = gi.astype(int), gj.astype(int); fa, fb = gi - i0, gj - j0
        at2 = lambda A: (A[j0, i0] * (1 - fa) + A[j0, i0 + 1] * fa) * (1 - fb) + (A[j0 + 1, i0] * (1 - fa) + A[j0 + 1, i0 + 1] * fa) * fb
        V[:, 1] = np.maximum(V[:, 1], np.where(at2(mask) > .25, at2(ground) + (2 if lv == 'fine' else 5), -1e9))  # thinned points stay above the terrain
        if lv == 'far': V[:, 1] -= 70 * (1 - sm(.02, .2, at2(mask)))  # far terrain lies lower and smoother: the rim of the skin goes deep
        N = np.array([(v.normal.x, v.normal.z, -v.normal.y) for v in t.vertices])
        S = np.array([x.color[0] for x in t.color_attributes['shade'].data]); G = np.array([x.color[0] for x in t.color_attributes['green'].data])
        I = np.array([tr.vertices[:] for tr in t.loop_triangles], 'u4')
        if lv == 'fine':
            res['o'] = [round(float((V[:, k].min() + V[:, k].max()) / 2), 1) for k in range(3)]
            res['r'] = int(np.ceil(np.hypot(V[:, 0] - res['o'][0], V[:, 2] - res['o'][2]).max()))
        print(name, lv, 'extent', np.ptp(V, 0).round())
        q = np.round((V - res['o']) * 50); assert np.abs(q).max() < 32767 and len(V) < 65536, name
        q.astype('<i2').tofile(os.path.join(d, f'{name}-{lv}-p.bin'))
        np.concatenate([np.round(N * 127), np.round(np.clip(.3 + .7 * S, 0, 1) * 127)[:, None]], 1).astype('i1').tofile(os.path.join(d, f'{name}-{lv}-a.bin'))
        np.round(np.clip(G, 0, 1) * 255).astype('u1').tofile(os.path.join(d, f'{name}-{lv}-w.bin'))
        I.astype('<u2').tofile(os.path.join(d, f'{name}-{lv}-i.bin'))
        res[lv] = {'n': len(V), 'tris': len(I)}; print(name, lv, 'faces', n, '->', len(I), 'points', len(V), 'shade', S.min().round(2), S.mean().round(2))
        ev.to_mesh_clear(); bpy.data.objects.remove(c)
    out.append(res)
json.dump({'groups': out}, open(os.path.join(d, 'out.json'), 'w'))
