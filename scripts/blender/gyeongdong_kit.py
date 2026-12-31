"""Shape kit of gen_gyeongdong_market.py: coloured shapes with a place on one picture sheet, shade in the corners (ambient occlusion),
letters cut from open fonts, and a small GLB writer that keeps the ranges of every shape. y is up, metres. MIT License."""
import json, math, random, struct
import numpy as np
import bpy, bmesh
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

lin = lambda h: np.array([(c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4) for c in (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))])
# how the game draws a face (public/markets/gyeongdong-draw.js reads the same numbers from the alpha of the colour)
PLAIN, PICK, LAMP, LIT, INSIDE, FLOOR, SKY = range(7)          # PICK: the picture of the instance (herb, tag). LAMP: burns at night. LIT: sign letters. INSIDE: a lit room. FLOOR: made in the game. SKY: a sheet that lets daylight through
TINT = 8                                             # takes the colour of the instance
ROUGH, SATIN, GLOSS = 0, 16, 32


class Shape:
    def __init__(self, name): self.name, self.V, self.N, self.C, self.U, self.K, self.F = name, [], [], [], [], [], []; self.M = Matrix.Identity(4); self.shade = True
    def at(self, x=0, y=0, z=0, rx=0, ry=0, rz=0, s=1):
        self.M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X') @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Scale(s, 4); return self
    def poly(self, pts, col, uv=None, kind=0, normals=None):
        """a flat face, corners anticlockwise from outside"""
        P = [self.M @ Vector(p) for p in pts]; o = len(self.V)
        n = Vector((0, 0, 0))
        for i in range(len(P)): n += (P[i] - P[0]).cross(P[(i + 1) % len(P)] - P[0])
        if n.length < 1e-12: return self
        n.normalize(); c = lin(col) if isinstance(col, str) else col
        for i, p in enumerate(P):
            self.V.append(tuple(p)); self.N.append(tuple((self.M.to_3x3() @ Vector(normals[i])).normalized()) if normals else tuple(n)); self.C.append(tuple(c)); self.U.append(tuple(uv[i]) if uv else (-1, -1)); self.K.append(kind)
        for i in range(1, len(P) - 1): self.F.append((o, o + i, o + i + 1))
        return self
    def box(self, col, x, y, z, w, h, d, uv=None, kind=0, skip='', top=None):
        """standing on y, middle at x, z. uv: rect for the four sides. skip: faces left out (n s e w t b = -z +z +x -x top bottom)"""
        a, b, c, e = x - w / 2, x + w / 2, z - d / 2, z + d / 2; t = y + h
        q = lambda r: [(r[0], r[1]), (r[2], r[1]), (r[2], r[3]), (r[0], r[3])] if r else None
        for k, p in {'s': [(a, y, e), (b, y, e), (b, t, e), (a, t, e)], 'n': [(b, y, c), (a, y, c), (a, t, c), (b, t, c)], 'e': [(b, y, e), (b, y, c), (b, t, c), (b, t, e)], 'w': [(a, y, c), (a, y, e), (a, t, e), (a, t, c)],
                     't': [(a, t, e), (b, t, e), (b, t, c), (a, t, c)], 'b': [(a, y, c), (b, y, c), (b, y, e), (a, y, e)]}.items():
            if k not in skip: self.poly(p, top or col if k == 't' else col, q(uv) if k != 'b' else None, kind)
        return self
    def tube(self, col, a, b, r0, r1=None, n=8, kind=0, caps=False, uv=None):
        a, b = Vector(a), Vector(b); r1 = r0 if r1 is None else r1; d = (b - a).normalized(); s = d.orthogonal().normalized(); t = d.cross(s)
        ring = lambda c, r: [c + (s * math.cos(2 * math.pi * i / n) + t * math.sin(2 * math.pi * i / n)) * r for i in range(n)]
        A, B = ring(a, r0), ring(b, r1); nn = [(s * math.cos(2 * math.pi * i / n) + t * math.sin(2 * math.pi * i / n)) for i in range(n)]
        for i in range(n):
            j = (i + 1) % n; u = [(uv[0] + (uv[2] - uv[0]) * i / n, uv[1]), (uv[0] + (uv[2] - uv[0]) * (i + 1) / n, uv[1]), (uv[0] + (uv[2] - uv[0]) * (i + 1) / n, uv[3]), (uv[0] + (uv[2] - uv[0]) * i / n, uv[3])] if uv else None
            self.poly([A[i], A[j], B[j], B[i]], col, u, kind, [nn[i], nn[j], nn[j], nn[i]])
        if caps: self.poly(B, col, None, kind); self.poly(A[::-1], col, None, kind)
        return self
    def path(self, col, pts, r, n=6, kind=0):
        for i in range(len(pts) - 1): self.tube(col, pts[i], pts[i + 1], r if not callable(r) else r(i), r if not callable(r) else r(i + 1), n, kind)
        return self
    def lathe(self, col, prof, n=16, kind=0, uv=None, x=0, z=0, wob=None):
        """profile [(r, y)...] from below to above on the outside. col may be a list, one for each ring"""
        R = []
        for r, y in prof: R.append([Vector((x + r * (wob(i / n, y) if wob else 1) * math.cos(-2 * math.pi * i / n), y, z + r * (wob(i / n, y) if wob else 1) * math.sin(-2 * math.pi * i / n))) for i in range(n)])
        grid = [[None] * n for _ in prof]
        for k in range(len(prof)):
            for i in range(n):
                a = R[max(0, k - 1)][i]; b = R[min(len(prof) - 1, k + 1)][i]; c = R[k][(i + 1) % n]; d = R[k][i - 1]; v = (c - d).cross(b - a) if (c - d).length > 1e-6 else Vector((0, 1 if prof[k][1] >= prof[max(0, k - 1)][1] else -1, 0)); grid[k][i] = v.normalized() if v.length > 1e-9 else Vector((0, 1, 0))
        for k in range(len(prof) - 1):
            for i in range(n):
                j = (i + 1) % n; c = col[k] if isinstance(col, (list, tuple)) else col
                pts = [R[k][i], R[k][j], R[k + 1][j], R[k + 1][i]]; ns = [grid[k][i], grid[k][j], grid[k + 1][j], grid[k + 1][i]]
                U = None
                if uv: U = [uv(p) for p in pts]
                if prof[k][0] < 1e-6: pts, ns, U = pts[1:], ns[1:], U and U[1:]
                elif prof[k + 1][0] < 1e-6: pts, ns, U = pts[:3], ns[:3], U and U[:3]
                self.poly(pts, c, U, kind, ns)
        return self
    def sheet(self, col, f, nu, nv, kind=0, uv=None, both=False, back=None):
        """a bent sheet: f(u, v) gives the point, u and v 0..1"""
        P = [[Vector(f(i / nu, j / nv)) for i in range(nu + 1)] for j in range(nv + 1)]
        def nor(i, j): return (P[j][min(nu, i + 1)] - P[j][max(0, i - 1)]).cross(P[min(nv, j + 1)][i] - P[max(0, j - 1)][i]).normalized()
        for j in range(nv):
            for i in range(nu):
                q = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]; c = col(i, j) if callable(col) else col
                U = [(uv[0] + (uv[2] - uv[0]) * a / nu, uv[1] + (uv[3] - uv[1]) * b / nv) for a, b in q] if uv else None
                self.poly([P[b][a] for a, b in q], c, U, kind, [nor(a, b) for a, b in q])
                if both: self.poly([P[b][a] for a, b in q[::-1]], back or c, U and U[::-1], kind, [-nor(a, b) for a, b in q[::-1]])
        return self
    def add(self, o, x=0, y=0, z=0, ry=0, s=1, rx=0, rz=0):
        M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X') @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Scale(s, 4); k = len(self.V); R = M.to_3x3()
        self.V += [tuple(M @ Vector(v)) for v in o.V]; self.N += [tuple((R @ Vector(v)).normalized()) for v in o.N]; self.C += o.C; self.U += o.U; self.K += o.K; self.F += [tuple(i + k for i in f) for f in o.F]; return self
    def text(self, t, font, size, col, depth=.03, x=0, y=0, z=0, kind=0, side=None, bevel=0, space=1, res=2, fit=None, vertical=False, ry=0):
        """letters standing out of a board, middle at x, y, front towards +z. fit: width not to pass"""
        cu = bpy.data.curves.new('t', 'FONT'); cu.body = '\n'.join(t) if vertical else t; cu.font = FONTS.setdefault(font, None) or FONTS.__setitem__(font, bpy.data.fonts.load(font)) or FONTS[font]
        cu.size = size; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.resolution_u = res; cu.extrude = depth / 2; cu.bevel_depth = bevel; cu.bevel_resolution = 0; cu.space_character = space; cu.space_line = .86
        ob = bpy.data.objects.new('t', cu); bpy.context.scene.collection.objects.link(ob); me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=size * .004); bmesh.ops.dissolve_limit(bm, angle_limit=.2 if res < 2 else .06, verts=bm.verts, edges=bm.edges); bmesh.ops.triangulate(bm, faces=bm.faces)
        xs = [v.co.x for v in bm.verts]; ys = [v.co.y for v in bm.verts]; w = max(xs) - min(xs); cx, cy = (max(xs) + min(xs)) / 2, (max(ys) + min(ys)) / 2; k = min(1, fit / w) if fit else 1
        c, s = math.cos(ry), math.sin(ry)
        for f in bm.faces:
            if f.normal.z < -.5: continue
            q = [((v.co.x - cx) * k, (v.co.y - cy) * min(1, k * 1.15), v.co.z + depth / 2) for v in f.verts]
            self.poly([(x + a * c + d * s, y + b, z - a * s + d * c) for a, b, d in q], col if f.normal.z > .5 or not side else side, None, kind)
        bm.free(); bpy.data.objects.remove(ob); return w * k
    # ---- finish
    def occlude(self, rays=40, reach=1.2, floor=True, dark=.62):
        if not self.shade or not self.F: return
        V = [Vector(v) for v in self.V]; F = list(self.F)
        if floor: b = len(V); lo = min(v.y for v in V); V += [Vector((-40, lo - .002, -40)), Vector((-40, lo - .002, 40)), Vector((40, lo - .002, 40)), Vector((40, lo - .002, -40))]; F += [(b, b + 1, b + 2), (b, b + 2, b + 3)]
        T = BVHTree.FromPolygons(V, F); R = random.Random(3); D = []
        while len(D) < rays:
            v = Vector((R.uniform(-1, 1), R.uniform(-1, 1), R.uniform(-1, 1)))
            if .1 < v.length < 1: D.append(v.normalized())
        seen = {}
        for i in range(len(self.V)):
            key = tuple(round(q, 3) for q in self.V[i]) + tuple(round(q, 1) for q in self.N[i])
            if key not in seen:
                n = Vector(self.N[i]); p = V[i] + n * .006; hit = tot = 0
                for d in D:
                    q = d if d.dot(n) > 0 else -d; w = q.dot(n); tot += w; h = T.ray_cast(p, q, reach)
                    if h[0] is not None: hit += w * (1 - h[3] / reach) ** .6
                seen[key] = 1 - dark * hit / tot
            self.C[i] = tuple(c * seen[key] for c in self.C[i])
    def data(self):
        key, idx, out = {}, [], []
        for f in self.F:
            for i in f:
                k = (tuple(round(q, 4) for q in self.V[i]), tuple(round(q, 2) for q in self.N[i]), tuple(round(q, 3) for q in self.C[i]), tuple(round(q, 4) for q in self.U[i]), self.K[i])
                if k not in key: key[k] = len(out); out.append(i)
                idx.append(key[k])
        return out, idx


FONTS = {}


def write(path, shapes, white, meta, png=None, mime='image/webp'):
    """shapes: { name: [near, middle, far] }. One mesh, ranges in extras.shapes: name -> [[first, count] per step, box]"""
    P, N, C, U, I, R = [], [], [], [], [], {}
    for name, steps in shapes.items():
        row, was = [], None
        for s in steps:
            v, idx = s.data(); o = len(P); now = (len(v), len(idx), repr([s.V[i] for i in v[:40]]))
            if now == was: row.append(row[-1]); continue                          # the same as the step before: kept once
            was = now; row.append([len(I), len(idx)])
            for i in v:
                P.append(s.V[i]); N.append(s.N[i]); C.append([*s.C[i], s.K[i]]); U.append(s.U[i] if s.U[i][0] >= 0 else white)
            I += [i + o for i in idx]
        A = np.array(steps[0].V); R[name] = [row, [round(float(q), 3) for q in (*A.min(0), *A.max(0))]]
    P, N, C, U = np.array(P), np.array(N), np.array(C), np.array(U); m = np.abs(P).max(); sc = float(m)
    p = np.zeros((len(P), 4), np.int16); p[:, :3] = np.round(P / m * 32767); n = np.zeros((len(P), 4), np.int8); n[:, :3] = np.round(N * 127)
    c = np.zeros((len(P), 4), np.uint8); c[:, :3] = np.clip(np.round(np.clip(C[:, :3], 0, 1) ** .5 * 255), 0, 255); c[:, 3] = C[:, 3]           # square root of the linear colour: dark tones keep their steps
    u = np.clip(np.round(U * 65535), 0, 65535).astype(np.uint16); wide = len(P) > 65535; i = np.array(I, np.uint32 if wide else np.uint16)
    blob, views = b'', []
    def put(b, target=None, stride=None):
        nonlocal blob
        while len(blob) % 4: blob += b'\0'
        v = {'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(b)}
        if target: v['target'] = target
        if stride: v['byteStride'] = stride
        views.append(v); blob += b; return len(views) - 1
    vs = [put(p.tobytes(), 34962, 8), put(n.tobytes(), 34962, 4), put(c.tobytes(), 34962, 4), put(u.tobytes(), 34962, 4), put(i.tobytes(), 34963)]
    k = len(P); acc = [{'bufferView': vs[0], 'componentType': 5122, 'normalized': True, 'count': k, 'type': 'VEC3', 'min': [float(q) / 32767 for q in p[:, :3].min(0)], 'max': [float(q) / 32767 for q in p[:, :3].max(0)]}, {'bufferView': vs[1], 'componentType': 5120, 'normalized': True, 'count': k, 'type': 'VEC3'},
                       {'bufferView': vs[2], 'componentType': 5121, 'normalized': True, 'count': k, 'type': 'VEC4'}, {'bufferView': vs[3], 'componentType': 5123, 'normalized': True, 'count': k, 'type': 'VEC2'}, {'bufferView': vs[4], 'componentType': 5125 if wide else 5123, 'count': len(I), 'type': 'SCALAR'}]
    J = {'asset': {'version': '2.0', 'generator': 'scripts/blender/gen_gyeongdong_market.py', 'copyright': 'KO-OP contributors, CC-BY-SA-4.0'}, 'extensionsUsed': ['KHR_mesh_quantization', 'EXT_texture_webp'], 'extensionsRequired': ['KHR_mesh_quantization', 'EXT_texture_webp'], 'scene': 0, 'scenes': [{'nodes': [0]}],
         'nodes': [{'mesh': 0, 'name': meta['name'], 'scale': [sc] * 3, 'extras': {'shapes': R, 'scale': sc, **meta}}], 'meshes': [{'name': meta['name'], 'primitives': [{'attributes': {'POSITION': 0, 'NORMAL': 1, 'COLOR_0': 2, 'TEXCOORD_0': 3}, 'indices': 4, 'material': 0}]}],
         'materials': [{'name': meta['name'], 'pbrMetallicRoughness': {'metallicFactor': 0, 'roughnessFactor': .85, 'baseColorTexture': {'index': 0}}}], 'accessors': acc, 'bufferViews': views,
         'textures': [{'extensions': {'EXT_texture_webp': {'source': 0}}, 'sampler': 0}], 'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 33071, 'wrapT': 33071}], 'images': [{'mimeType': mime, 'bufferView': put(open(png, 'rb').read())}]}
    while len(blob) % 4: blob += b'\0'
    J['buffers'] = [{'byteLength': len(blob)}]; js = json.dumps(J, separators=(',', ':'), ensure_ascii=False).encode(); js += b' ' * (-len(js) % 4)
    open(path, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(js) + len(blob)) + struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(blob), b'BIN\0') + blob)
    return {'vertices': k, 'triangles': {n: [q[1] // 3 for q in r[0]] for n, r in R.items()}, 'bytes': 28 + len(js) + len(blob), 'gpu': k * 20 + len(I) * i.itemsize}
