"""The parked motorbike of the game (public/models/parked-scooter-far.glb, CC BY-SA 4.0) without its delivery box, as numbers for the one mesh of the market: python bike.py ../../public/models/parked-scooter-far.glb ../../public/markets/dongdaemun-bike.js"""
import bpy, sys, base64, numpy as np
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=sys.argv[1])
o = next(o for o in bpy.data.objects if o.type == 'MESH'); m = o.data; m.calc_loop_triangles(); col = m.color_attributes[0].data; srgb = lambda v: np.where(v < .0031308, v * 12.92, 1.055 * np.power(np.maximum(v, 1e-6), 1 / 2.4) - .055)
P = {}; I = []; C = {}; K = []; n = 0
for t in m.loop_triangles:
    q = [o.matrix_world @ m.vertices[i].co for i in t.vertices]; q = [(p.x, p.z, -p.y) for p in q] # to y up, front to +z
    c = np.mean([list(col[l].color)[:3] for l in t.loops], 0); c = srgb(c); y = min(p[1] for p in q); z = max(p[2] for p in q)
    if y > .72 and z < -.3: continue # the box on its rack
    k = tuple(int(round(v * 15)) for v in c); k = C.setdefault(k, len(C)); a = [P.setdefault(tuple(int(round(v * 200)) + (128 if j == 0 else 0 if j == 1 else 250) for j, v in enumerate(p)), len(P)) for p in q]
    if len(set(a)) == 3: I += a; K.append(k)
print('OUT', len(K), len(P), list(C)[:20]); big = len(P) > 255
pts = np.array(list(P)).astype('<u2').tobytes(); b = lambda v: base64.b64encode(v).decode()
open(sys.argv[2], 'w').write('// The parked motorbike of the game without its box, for the one mesh of the market. Written by scripts/market-dongdaemun/bike.py\n// p: corners in half centimetres (x + 128, y, z + 250), i: three corners a face, k: its colour in c (fff: the paint)\nconst u = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), w = s => new Uint16Array(u(s).buffer);\n'
 f"export const BIKE = {{ p: w('{b(pts)}'), i: w('{b(np.array(I).astype('<u2').tobytes())}'), k: u('{b(np.array(K).astype('u1').tobytes())}'), c: {['#%x%x%x' % c for c in C]} }};\n")
