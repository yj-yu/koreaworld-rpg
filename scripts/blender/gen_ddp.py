"""Build the Dongdaemun Design Plaza at the game's 37.5665, 127.0092 anchor.

/path/to/python scripts/blender/gen_ddp.py [out.glb]
Needs numpy, Pillow, shapely and Blender's Python module (bpy, for its constrained
triangulation), plus the repository's Node dependencies.

Local X east, Y up, Z south, metres. The plan comes from the building outline in
data/gwanghwamun/overture-ddp.json (Overture 2026-11-18.0, OSM contributors, ODbL):
185 m by 274 m, 22,600 m2. It is
modelled whole, at its true position and scale.

Published facts: 29 m high, 45,133 aluminium panels on about 33,000 m2 of facade
(so 0.86 m2 on average, drawn here as a 1.3 m module), perforated panels lit from
behind, exposed concrete below, planted roof. Overhangs, section, panel layout,
openings and light positions are estimates. Photographs, for
reference only, nothing copied from them:
https://commons.wikimedia.org/wiki/File:Dongdaemun_Design_Plaza_-_DDP2376.jpg
https://commons.wikimedia.org/wiki/File:Dongdaemun,_Seoul_(1).jpg
https://commons.wikimedia.org/wiki/File:Dongdaemun_Design_Plaza_grass.jpg
"""
import io
import json
import math
import struct
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
import shapely
import bpy  # noqa: F401  registers mathutils
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt
from PIL import Image, ImageDraw, ImageFilter
from shapely.geometry import Polygon

ROOT = Path(__file__).resolve().parents[2]
OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / 'public/models/heroes/ddp.glb'
LAT, LON, KX, KZ = 37.5665, 127.0092, 88237.38, 110950
PANEL = 1.3
TOP = 29.0
RNG = np.random.default_rng(2014)
# The four lawns of the roof, read by eye off a satellite picture (metres, about 2 m right).
# Everything between them, and the whole southern bend, is bare metal.
LAWNS = [
    [(67, -199), (74, -197), (78, -187), (83, -171), (85, -157), (85, -147), (77, -145), (67, -139), (58, -125),
     (45, -109), (34, -93), (30, -83), (26, -81), (23, -84), (24, -93), (30, -116), (37, -143), (45, -171), (54,
     -190), (61, -198)],
    [(85, -143), (85, -123), (85, -83), (80, -70), (73, -63), (66, -62), (54, -66), (40, -74), (33, -83), (33,
     -87), (43, -102), (57, -121), (67, -136), (76, -141)],
    [(5, -53), (24, -55), (43, -53), (57, -49), (64, -42), (64, -34), (58, -26), (40, -15), (17, -4), (-7, 3),
     (-15, 3), (-19, -1), (-18, -12), (-12, -28), (-4, -44)],
    [(1, 22), (9, 17), (28, 14), (59, 11), (95, 6), (118, 4), (126, 5), (132, 13), (133, 20), (125, 24), (106,
     25), (83, 24), (61, 26), (35, 30), (17, 31), (7, 27)],
]


# ---------------------------------------------------------------- textures

def webp(rgb, q):
    b = io.BytesIO()
    Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8)).save(b, 'WEBP', quality=q, method=6)
    return b.getvalue()


def skin_day():
    """16 by 16 panels: base colour, and a normal map with a slight set per panel.

    Hand-fitted sheets never lie in one plane, so every panel mirrors a slightly
    different piece of sky. That, not paint, is what makes the facade read as metal.
    """
    n, c = 1024, 64
    y, x = np.mgrid[0:n, 0:n]
    px, py = x % c, y % c
    ix, iy = x//c, y//c
    tone = RNG.normal(0, .010, (16, 16)) + np.where(RNG.random((16, 16)) < .10, -.018, 0)
    kind = RNG.random((16, 16))              # share of perforated sheets, clustered
    kind = (kind + np.roll(kind, 1, 0) + np.roll(kind, 1, 1))/3
    holes = kind < .40
    streak = np.repeat(RNG.normal(0, .012, (1, n)), n, 0)
    lum = .82*(1 + tone[iy, ix] + streak)
    dot = ((px % 5 - 2)**2 + ((py + 2*((px//5) % 2)) % 5 - 2)**2) < 2.6
    inside = (px > 5) & (px < c-5) & (py > 5) & (py < c-5)
    lum = np.where(holes[iy, ix] & inside & dot, lum*.76, lum)
    joint = (px < 2) | (py < 2)
    lum = np.where(joint, .10, lum)
    lum = np.where((py == 2) | (px == 2), lum*1.08, lum)
    warm = RNG.normal(0, .012, (16, 16))[iy, ix]
    rgb = np.stack([lum*(1+warm), lum*1.006, lum*(1.018-warm)], -1)*255
    # Each sheet is set by up to about 0.8 degrees and dished by a hair.
    sx, sy = RNG.normal(0, .008, (2, 16, 16))
    nx = sx[iy, ix] + .010*(px/c-.5)
    ny = sy[iy, ix] + .010*(py/c-.5)
    for p, sgn in ((px, 1), (py, 1)):
        g = np.where(p < 2, -.5, np.where(p == c-1, .5, 0))*sgn
        if p is px:
            nx = nx + g
        else:
            ny = ny + g
    nz = np.ones_like(nx)
    l = np.sqrt(nx*nx+ny*ny+1)
    # Image rows run down while V runs up in the mesh here, handled in the UVs.
    nm = np.stack([nx/l, ny/l, nz/l], -1)*127.5+127.5
    return webp(rgb, 80), webp(nm, 88)


def skin_night():
    """32 by 32 panels, V from the soffit up. Row 31 stays dark for the roof.

    Lamps sit behind the lower edge of scattered groups of perforated panels and
    fade upwards through the holes. The rest of the skin is a dull bronze grey
    from the street, with a warm wash under the belly.
    """
    n, c = 2048, 64
    im = np.zeros((n, n, 3), np.float32)
    y, x = np.mgrid[0:c, 0:c].astype(np.float32)
    up = (c-1-y)/c                                   # 0 at the lower edge
    hole = ((x % 4 - 1.5)**2 + ((y + 2*((x//4) % 2)) % 4 - 1.5)**2) < 1.9
    hole &= (x > 3) & (x < c-3) & (y > 3) & (y < c-3)
    field = RNG.random((8, 8))
    field = np.asarray(Image.fromarray((np.tile(field, (3, 3))*255).astype(np.uint8)).resize((96, 96), Image.BICUBIC))[32:64, 32:64]/255
    for r in range(32):
        # r counts panel courses upwards from the ground wall.
        wash = .85*math.exp(-((r-5)/4.6)**2) + .26
        if r > 26:
            wash *= max(0, (31-r)/5)**1.5
        for k in range(32):
            t = wash*RNG.uniform(.78, 1.14)
            base = np.array([70, 58, 45])*t
            cell = np.repeat(np.repeat(base[None, None], c, 0), c, 1)
            chance = np.clip((field[r, k]-.44)*2.6, 0, .95)*math.exp(-((r-14.5)/6.0)**2)*1.35
            if 6 < r < 26 and RNG.random() < chance:
                cx, p = c*RNG.uniform(.35, .65), RNG.uniform(.55, 1.15)
                cone = np.exp(-((x-cx)/(9+20*up))**2 - (up/.52)**2)
                hot = np.exp(-((x-cx)/5)**2 - ((up-.05)/.07)**2)
                lamp = np.array([255, 224, 184]) if RNG.random() < .86 else np.array([232, 238, 255])
                cell = cell + lamp[None, None]*(p*(cone*np.where(hole, 1.0, .20) + .85*hot))[..., None]
            cell[(x < 2) | (y < 2)] *= .22
            oy = n-(r+1)*c
            im[oy:oy+c, k*c:(k+1)*c] = cell
    im[:c+2] = 0
    glow = np.asarray(Image.fromarray(np.clip(im, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(10)), np.float32)
    return webp(im + .30*glow, 74)


# Site atlas, 1024 square, V bands counted from the top: storefront, concrete, turf, lamp.
BANDS = {'glass': (0, 480), 'concrete': (488, 736), 'turf': (744, 992), 'lamp': (1000, 1024)}


def band(name, v):
    a, b = BANDS[name]
    return (b-2-(b-a-4)*v)/1024


def site_maps():
    day = np.zeros((1024, 1024, 3), np.float32)
    night = np.zeros_like(day)
    # Storefront: 16 bays. Lobby floors, ceiling lines and people-scale dark forms.
    for i in range(16):
        w, h = 64, 480
        yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
        v = 1-yy/h
        k = RNG.uniform(.8, 1.08)
        d = np.array([58, 72, 78])[None, None]*(.55+.9*v[..., None])*k
        ceil = np.exp(-((v-.86)/.05)**2)
        d = d + np.array([88, 86, 78])*ceil[..., None] + np.array([62, 78, 88])*np.exp(-((v-.42)/.17)**2)[..., None]*.6
        lamp = np.array([[255, 214, 160], [255, 226, 186], [226, 232, 240]][RNG.integers(3)])
        lit = RNG.uniform(.35, .95)
        e = lamp[None, None]*(lit*(.22+.36*v+.55*ceil))[..., None]
        for _ in range(4):
            a, b = RNG.integers(0, 52), RNG.integers(5, 14)
            top = RNG.uniform(.10, .34)
            m = (xx > a) & (xx < a+b) & (v < top)
            e[m] *= .30
            d[m] *= .55
        for q in (.18, .5, .82):                         # downlights
            e += lamp[None, None]*(.9*np.exp(-((xx/w-q)/.045)**2-((v-.875)/.012)**2))[..., None]
        for line in (.005, .34, .67, .995):
            m = abs(v-line) < .008
            d[m] = (30, 34, 37)
            e[m] *= .1
        m = (xx < 3) | (xx > 61)
        d[m] = (34, 38, 41)
        e[m] *= .1
        day[0:h, i*w:(i+1)*w] = d
        night[0:h, i*w:(i+1)*w] = e
    # Fair-faced concrete: 8 boards, tie holes, bloom and drips.
    a, b = BANDS['concrete']
    h = b-a
    yy, xx = np.mgrid[0:h, 0:1024].astype(np.float32)
    cloud = np.asarray(Image.fromarray((RNG.random((8, 32))*255).astype(np.uint8)).resize((1024, h), Image.BICUBIC), np.float32)/255-.5
    grain = RNG.normal(0, .02, (h, 1024))
    lum = .56*(1+.16*cloud+grain-.08*np.exp(-(h-yy)/18)-.05*np.exp(-yy/9))
    lum *= 1+np.repeat(RNG.normal(0, .035, 8), 128)[None, :]
    lum[(xx % 128) < 2] *= .55
    lum[:, :][abs(yy-h/2) < 1] *= .6
    for i in range(8):
        for fx in (24, 104):
            for fy in (40, 86, 164, 210):
                m = (xx-128*i-fx)**2+(yy-fy)**2 < 9
                lum[m] = .27
    day[a:b] = np.stack([lum*1.0, lum*.985, lum*.95], -1)*255
    up = np.exp(-(h-yy)/90)*(.45+.55*np.cos((xx-64)*math.pi/128)**2)
    night[a:b] = np.array([255, 206, 148])*(up*.42*lum/.56)[..., None]
    # Sedum and lawn in summer green. The vertex colours halve it, which leaves the winter tint of
    # public/props-ext/plaza-season.js room above them: stored colours cannot go beyond one.
    a, b = BANDS['turf']
    h = b-a
    fine = RNG.normal(0, .13, (h, 1024))
    big = np.asarray(Image.fromarray((RNG.random((12, 48))*255).astype(np.uint8)).resize((1024, h), Image.BICUBIC), np.float32)/255-.5
    l = np.clip(1+fine+.16*big, .3, 2)
    day[a:b] = np.stack([117*l*(1+.16*big), 129*l, 73*l], -1)
    a, b = BANDS['lamp']
    day[a:b] = (214, 206, 190)
    night[a:b] = (255, 222, 176)
    return webp(day, 80), webp(night, 74)


# ------------------------------------------------------------------- mesh

class Batch:
    def __init__(self, name, rough, metal, maps, strength):
        self.name, self.rough, self.metal, self.maps, self.strength = name, rough, metal, maps, strength
        self.p, self.c, self.u, self.w, self.n, self.f = [], [], [], [], [], []
        self.count = 0

    def add(self, pts, faces, colors, uv, uv1=None, normals=None):
        pts = np.asarray(pts, float).reshape(-1, 3)
        faces = np.asarray(faces, int).reshape(-1, 3)
        k = len(pts)
        if normals is None:
            normals = np.zeros_like(pts)
            a, b, c = pts[faces[:, 0]], pts[faces[:, 1]], pts[faces[:, 2]]
            fn = np.cross(b-a, c-a)
            for i in range(3):
                np.add.at(normals, faces[:, i], fn)
        l = np.linalg.norm(normals, axis=1, keepdims=True)
        self.p.append(pts)
        self.n.append(normals/np.maximum(l, 1e-9))
        self.c.append(np.broadcast_to(np.asarray(colors, float), (k, 3)))
        self.u.append(np.asarray(uv, float).reshape(-1, 2))
        self.w.append(np.asarray(uv if uv1 is None else uv1, float).reshape(-1, 2))
        self.f.append(faces+self.count)
        self.count += k

    def quad(self, q, uv, color=(1, 1, 1)):
        self.add(q, [(0, 1, 2), (0, 2, 3)], color, uv)

    def beam(self, a, b, w, d, color, name='concrete', caps=False):
        a, b = np.asarray(a, float), np.asarray(b, float)
        v = (b-a)/np.linalg.norm(b-a)
        ref = np.array([0, 1, 0]) if abs(v[1]) < .95 else np.array([0, 0, 1])
        s = np.cross(v, ref)
        s /= np.linalg.norm(s)
        o = np.cross(v, s)
        ring = [s*w/2+o*d/2, -s*w/2+o*d/2, -s*w/2-o*d/2, s*w/2-o*d/2]
        uv = [(.01, band(name, .06)), (.06, band(name, .06)), (.06, band(name, .4)), (.01, band(name, .4))]
        for i in range(4):
            c, e = ring[i-1], ring[i]
            self.quad([a+c, a+e, b+e, b+c], uv, color)
        if caps:
            self.quad([a+q for q in reversed(ring)], uv, color)
            self.quad([b+q for q in ring], uv, color)


def write_glb(path, batches):
    blob, views, acc, images, textures, mats, prims = bytearray(), [], [], [], [], [], []

    def view(data, target=None):
        blob.extend(b'\0'*(-len(blob) % 4))
        views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(data), **({'target': target} if target else {})})
        blob.extend(data)
        return len(views)-1

    def accessor(a, ct, ty, target, norm=False, bounds=False):
        o = {'bufferView': view(a.tobytes(), target), 'componentType': ct, 'count': len(a), 'type': ty}
        if norm:
            o['normalized'] = True
        if bounds:
            o['min'], o['max'] = a.min(0).tolist(), a.max(0).tolist()
        acc.append(o)
        return len(acc)-1

    cache = {}

    def texture(data):
        if id(data) not in cache:
            images.append({'bufferView': view(data), 'mimeType': 'image/webp'})
            textures.append({'sampler': 0, 'extensions': {'EXT_texture_webp': {'source': len(images)-1}}})
            cache[id(data)] = len(textures)-1
        return cache[id(data)]

    tris = 0
    for b in batches:
        p, n, c, u, w, f = (np.concatenate(v) for v in (b.p, b.n, b.c, b.u, b.w, b.f))
        area = np.linalg.norm(np.cross(p[f[:, 1]]-p[f[:, 0]], p[f[:, 2]]-p[f[:, 0]]), axis=1)
        f = f[area > 1e-4]
        tris += len(f)
        at = {'POSITION': accessor(p.astype('<f4'), 5126, 'VEC3', 34962, bounds=True),
              'NORMAL': accessor(n.astype('<f4'), 5126, 'VEC3', 34962),
              'COLOR_0': accessor(np.c_[np.clip(c, 0, 1)*255, np.full(len(c), 255)].round().astype('u1'), 5121, 'VEC4', 34962, True),
              'TEXCOORD_0': accessor(u.astype('<f4'), 5126, 'VEC2', 34962)}
        second = b.maps[1] is not None
        if second:
            at['TEXCOORD_1'] = accessor(w.astype('<f4'), 5126, 'VEC2', 34962)
        idx = accessor(f.ravel().astype('<u4'), 5125, 'SCALAR', 34963)
        base, normal, night = b.maps
        m = {'name': b.name, 'pbrMetallicRoughness': {'baseColorTexture': {'index': texture(base)}, 'roughnessFactor': b.rough, 'metallicFactor': b.metal},
             'emissiveFactor': [1, 1, 1], 'emissiveTexture': {'index': texture(night), **({'texCoord': 1} if second else {})},
             'extensions': {'KHR_materials_emissive_strength': {'emissiveStrength': b.strength}}}
        if b.name != 'DDP_Skin':
            m['doubleSided'] = True           # thin fins, reveals and coping
        if normal is not None:
            m['normalTexture'] = {'index': texture(normal)}
        mats.append(m)
        prims.append((b.name, {'attributes': at, 'indices': idx, 'material': len(mats)-1}))
    j = {'asset': {'version': '2.0', 'generator': 'gen_ddp.py'}, 'scene': 0, 'scenes': [{'nodes': list(range(len(prims)))}],
         'nodes': [{'mesh': i, 'name': n} for i, (n, _) in enumerate(prims)], 'meshes': [{'name': n, 'primitives': [q]} for n, q in prims],
         'materials': mats, 'textures': textures, 'images': images, 'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 10497, 'wrapT': 10497}],
         'accessors': acc, 'bufferViews': views, 'extensionsUsed': ['EXT_texture_webp', 'KHR_materials_emissive_strength'], 'extensionsRequired': ['EXT_texture_webp']}
    blob.extend(b'\0'*(-len(blob) % 4))
    j['buffers'] = [{'byteLength': len(blob)}]
    t = json.dumps(j, separators=(',', ':')).encode()
    t += b' '*(-len(t) % 4)
    path.write_bytes(struct.pack('<III', 0x46546c67, 2, 28+len(t)+len(blob)) + struct.pack('<II', len(t), 0x4e4f534a) + t
                     + struct.pack('<II', len(blob), 0x004e4942) + bytes(blob))
    return tris


# ------------------------------------------------------------------- plan

def outline():
    d = json.loads((ROOT/'data/gwanghwamun/overture-ddp.json').read_text())
    ring = next(b['g']['c'] for b in d['buildings'] if b['name'] == '동대문디자인플라자')
    p = Polygon([((lon-LON)*KX, -(lat-LAT)*KZ) for lat, lon in ring])
    p = p.buffer(3, 32).buffer(-15, 32).buffer(12, 32)
    p = max(getattr(p, 'geoms', [p]), key=lambda g: g.area)
    e = shapely.geometry.polygon.orient(p, 1).exterior
    n = int(e.length/1.62)//16*16
    q = np.array([e.interpolate(i/n, normalized=True).coords[0] for i in range(n)])
    for _ in range(3):
        q = (np.roll(q, 1, 0)+2*q+np.roll(q, -1, 0))/4
    return Polygon(q), q


def ground(points):
    """Height of the shipped terrain below the anchor's level."""
    code = '''import {readFileSync as r} from 'fs';import {decodeTerrainTile} from './src/chunk-format.js';import {sampleTri} from './src/streamer.js';
const {origin:o}=JSON.parse(r('public/chunks/manifest.json')),X=(127.0092-o.lon)*o.kx,Z=(o.lat-37.5665)*o.kz,T={};
const H=(x,z)=>{const k=Math.floor((x+X)/1000)+'_'+Math.floor((z+Z)/1000),t=T[k]??=decodeTerrainTile(r('public/chunks/height_'+k+'.bin'),1);return sampleTri(t.heights,t.n,t.n,t.x0,t.z0,t.cell,x+X,z+Z,t.cover)};
const y=H(0,0);process.stdout.write(JSON.stringify(JSON.parse(r(0,'utf8')).map(p=>H(...p)-y)))'''
    q = np.asarray(points, float)
    r = subprocess.run(['node', '--input-type=module', '-e', code], cwd=ROOT, input=json.dumps(q.reshape(-1, 2).tolist()), capture_output=True, text=True, check=True)
    return np.array(json.loads(r.stdout)).reshape(q.shape[:-1])


def smooth(a, k):
    for _ in range(k):
        a = (np.roll(a, 1, 0)+2*a+np.roll(a, -1, 0))/4
    return a


def bump(s, centre, width):
    d = (s-centre+.5) % 1-.5
    return np.exp(-(d/width)**2)


def ridge(x, z):
    """Roof level: two long swells with a saddle between, lower towards the tips (estimate)."""
    a = 22+7*np.exp(-((x-55)/60)**2-((z+95)/70)**2) + 6.6*np.exp(-((x+8)/55)**2-((z-22)/34)**2) - 4.6*np.exp(-((z+38)/20)**2)
    return np.minimum(a - 5*np.clip((x-85)/50, 0, 1) - 4*np.clip((-z-150)/50, 0, 1), TOP)


def main():
    shape, lip = outline()
    n = len(lip)
    s = np.arange(n)/n
    bound = shape.exterior

    def dist(q):
        return shapely.distance(shapely.points(q), bound)*np.where(shapely.contains_xy(shape, q[..., 0], q[..., 1]), 1, -1)

    # Walk inwards along the softened distance field. Lines bunch up at a tip but never cross.
    depth = 14.0
    trail, q = [lip.copy()], lip.copy()
    step, h = .5, 2.5
    for _ in range(int(depth/step)):
        gx = dist(q+[h, 0])-dist(q-[h, 0])
        gz = dist(q+[0, h])-dist(q-[0, h])
        g = np.stack([gx, gz], -1)/(2*h)
        l = np.linalg.norm(g, axis=1, keepdims=True)
        q = q + step*g/np.maximum(l, .35)
        q = q*.6 + smooth(q, 1)*.4
        trail.append(q.copy())
    trail = np.array(trail)

    def inset(d):
        d = np.clip(np.broadcast_to(np.asarray(d, float), (n,)), 0, depth)/step
        i = np.minimum(d.astype(int), len(trail)-2)
        f = (d-i)[:, None]
        k = np.arange(n)
        return trail[i, k]*(1-f)+trail[i+1, k]*f

    # Solid metal legs alternate with glazed openings. Positions are estimates.
    legs = max(5, round(n*1.62/62))
    core = np.max([bump(s, (i+.35+.13*math.sin(2.4*i))/legs, .30/legs) for i in range(legs)], 0)
    core = np.clip((core-.30)/.5, 0, 1)
    core = smooth(core*core*(3-2*core), 6)
    over = smooth(6.4 + 3.6*np.sin(2*math.pi*3*s+.6)**2 - 1.2*core, 6)
    base = smooth(inset(over), 4)
    terr = np.max([ground(lip), ground(inset(over*.5)), ground(base)], 0)
    foot = ground(base)
    soffit = smooth(np.maximum(terr+4.3, 0), 10) + 1.0 + 1.5*np.sin(2*math.pi*2*s+1.1)**2
    soffit = np.maximum(soffit, terr+3.9)
    # The edge rolls over tightly beside a lawn and slowly where the roof is all metal.
    beds = shapely.union_all([Polygon(g) for g in LAWNS])
    roll = smooth(np.clip(shapely.distance(shapely.points(lip), beds)-.6, 4.6, depth), 12)
    crest_xz = inset(roll)
    roof = ridge(crest_xz[:, 0], crest_xz[:, 1])
    belly = soffit + (roof-soffit)*(.32+.15*np.sin(2*math.pi*2*s+2.2)+.05*np.sin(2*math.pi*5*s))
    belly = smooth(belly, 6)

    rows = []                                        # (positions, daylight factor)

    def row(xz, y, ao):
        rows.append((np.c_[xz[:, 0], y, xz[:, 1]], np.broadcast_to(ao, (n,))))
    # Below the widest line: a Bezier from the vertical tangent at the lip to the wall.
    low = []
    for t in np.linspace(0, 1, 13):
        a, b, c, e = (1-t)**3, 3*t*(1-t)**2, 3*t*t*(1-t), t**3
        end = soffit - 2.6*core
        p1y = belly-.62*(belly-soffit)
        p2in = over*(.42+.58*core)
        p2y = soffit+.9*core*(belly-soffit)*.5
        low.append((c*p2in+e*over, a*belly+b*p1y+c*p2y+e*end, t))
    wall = low[-1][1]
    for f in (0, .35, .7, 1):                        # the metal leg down to the ground
        flare = core*.5*(1-f)**2
        row(inset(np.maximum(over-flare, 0)), foot-1.6+(wall-foot+1.6)*f, .62+.13*(1-f)-.12*f)
    for d, y, t in reversed(low[:-1]):
        row(inset(d), y, 1-.42*t**1.4*(1-.25*core))
    for a in np.linspace(0, 1, 13)[1:]:              # quarter roll over the edge to the roof
        k = a*math.pi/2
        d = roll*(1-math.cos(k))
        xz = inset(d)
        t = math.sin(k)
        local = ridge(xz[:, 0], xz[:, 1])*a + roof*(1-a)
        row(xz, belly+(local-belly)*t, 1)
    P = np.array([r[0] for r in rows])
    AO = np.array([r[1] for r in rows])
    m = len(P)

    # Panel courses follow the average length of the section.
    seg = np.linalg.norm(np.diff(P, axis=0), axis=2).mean(1)
    v = np.r_[0, np.cumsum(seg)]/PANEL
    v *= round(v[-1])/v[-1]
    cols = round(bound.length/PANEL/32)*32
    u = np.arange(n+1)/n*cols
    X = lambda a: np.concatenate([a, a[:, :1]], 1)
    pts, ao = X(P), X(AO)
    tint = 1+.05*np.sin(u/9.1)+.035*np.sin(u/3.7+1)
    col = np.clip(ao*tint[None], 0, 1)
    nrm = np.zeros_like(P)
    dv = np.gradient(P, axis=0)
    du = (np.roll(P, -1, 1)-np.roll(P, 1, 1))
    nrm = np.cross(du, dv)
    nrm /= np.maximum(np.linalg.norm(nrm, axis=2, keepdims=True), 1e-9)
    mid = P[len(P)//2]
    out = lip-inset(3)
    if ((nrm[16][:, [0, 2]]*out).sum(1)).mean() < 0:
        nrm = -nrm
        flip = True
    else:
        flip = False
    NN = X(nrm)
    U, V = np.meshgrid(u, v)
    uv = np.stack([U/16, V/16], -1)
    # Lamps: 32 panels per repeat. Stretch the courses so the roof always lands on the dark one.
    turn = np.linspace(0, 31.4, m)
    turn[:] = np.interp(v, [0, v[15], v[-1]], [0, 13.5, 31.4])
    uv1 = np.stack([U/32, 1-np.repeat(turn[:, None], n+1, 1)/32], -1)

    def grid(batch, r0, r1, c0, c1, keep=None):
        idx = lambda r, c: r*(n+1)+c
        f = []
        for r in range(r0, r1):
            for c in range(c0, c1):
                if keep is not None and not keep(r, c):
                    continue
                q = [idx(r, c), idx(r, c+1), idx(r+1, c+1), idx(r+1, c)]
                if flip:
                    q = q[::-1]
                f += [(q[0], q[1], q[2]), (q[0], q[2], q[3])]
        used, inv = np.unique(np.array(f), return_inverse=True)
        batch.add(pts.reshape(-1, 3)[used], inv.reshape(-1, 3), np.repeat(col.reshape(-1, 1)[used], 3, 1),
                  uv.reshape(-1, 2)[used], uv1.reshape(-1, 2)[used], NN.reshape(-1, 3)[used])

    day, normal = skin_day()
    night = skin_night()
    sday, snight = site_maps()
    skin = Batch('DDP_Skin', .38, .74, (day, normal, night), 1.35)
    glass = Batch('DDP_Glass', .13, .30, (sday, None, snight), 1.25)
    site = Batch('DDP_Structure', .82, .0, (sday, None, snight), 1.0)
    solid = core > .22
    leg = lambda r, c: r >= 3 or solid[c % n] or solid[(c+1) % n]
    grid(skin, 0, m-1, 0, n, leg)

    # Glazed openings: a recessed curtain wall with fins, a lit cove and raking concrete columns.
    openings, c = [], 0
    is_open = [not (solid[i] or solid[(i+1) % n]) for i in range(n)]
    start = next(i for i in range(n) if not is_open[i])
    run = []
    for k in range(start, start+n+1):
        if k < start+n and is_open[k % n]:
            run.append(k)
        elif run:
            openings.append(run)
            run = []
    norm2 = np.c_[lip-inset(3)]
    norm2 /= np.linalg.norm(norm2, axis=1, keepdims=True)

    def at(k, f, push=0):
        k %= n
        a = foot[k]-1.6
        xz = base[k]+norm2[k]*push
        return np.array([xz[0], a+(wall[k]-a)*f, xz[1]])
    for run in openings:
        r0, r1 = run[0], run[-1]+1
        for k in range(r0, r1):
            i = (k-r0) % 16
            fa = 1.6/(wall[k % n]-foot[k % n]+1.6)
            for f0, f1, v0, v1 in ((0, fa, 0, .01), (fa, 1, .01, .99)):
                glass.quad([at(k+1, f0, -.35), at(k, f0, -.35), at(k, f1, -.35), at(k+1, f1, -.35)],
                           [((i+1)/16, band('glass', v0)), (i/16, band('glass', v0)), (i/16, band('glass', v1)), ((i+1)/16, band('glass', v1))])
            site.quad([at(k+1, .985, -.1), at(k, .985, -.1), at(k, .995, -.1), at(k+1, .995, -.1)], [(.2, band('lamp', .5))]*4)
            q = [at(k+1, 1, -.4), at(k, 1, -.4), at(k, 1, .02), at(k+1, 1, .02)]
            site.quad(q, [(.2, band('concrete', .1)), (.25, band('concrete', .1)), (.25, band('concrete', .2)), (.2, band('concrete', .2))], (.25, .26, .27))
        for k in range(r0, r1+1):
            site.beam(at(k, .1, -.2), at(k, 1, -.2), .07, .30, (.20, .22, .24))
        for side in (r0, r1):                        # reveal at the metal edge
            q = [at(side, 0, .02), at(side, 0, -.4), at(side, 1, -.4), at(side, 1, .02)]
            for w in (q, q[::-1]):
                site.quad(w, [(.3, band('concrete', .1))]*4, (.3, .31, .32))
        for k in range(r0+4, r1-3, 9):
            fa = 1.0/(wall[k % n]-foot[k % n]+1.6)
            for side in (-1, 1):
                site.beam(at(k, fa, 1.7), at(k+side*2, 1.09, 2.2), .55, .55, (.80, .79, .76))

    # Roof: one triangulated sheet, lawns cut into it with raised metal borders.
    ring = P[-1][:, [0, 2]]
    cap = Polygon(ring).buffer(0)
    cap = max(getattr(cap, 'geoms', [cap]), key=lambda g: g.area)
    cap = cap.simplify(.02)
    inner = cap.buffer(-1.1, 16)
    x0, z0, x1, z1 = cap.bounds
    lawns = [Polygon(g).buffer(2, 12).buffer(-4, 12).buffer(2, 12).intersection(inner).buffer(-1.5, 12).buffer(1.5, 12) for g in LAWNS]
    lawns = [max(getattr(g, 'geoms', [g]), key=lambda q: q.area).simplify(.08) for g in lawns]

    def loop(poly, gap):
        e = poly.exterior
        k = max(8, int(e.length/gap))
        return [e.interpolate(i/k, normalized=True).coords[0] for i in range(k)]
    verts, edges = [], []
    outer = [tuple(p) for p in ring]
    loops = [outer]+[loop(g, 1.6) for g in lawns]
    lawns = [Polygon(l) for l in loops[1:]]
    for l in loops:
        a = len(verts)
        verts += l
        edges += [(a+i, a+(i+1) % len(l)) for i in range(len(l))]
    gx, gz = np.meshgrid(np.arange(x0, x1, 3.2), np.arange(z0, z1, 3.2))
    g = np.c_[gx.ravel(), gz.ravel()]
    lines = shapely.union_all([p.exterior for p in lawns]+[cap.exterior])
    ok = shapely.contains_xy(cap, g[:, 0], g[:, 1]) & (shapely.distance(shapely.points(g), lines) > 1.3)
    verts += [tuple(p) for p in g[ok]]
    V2, _, F2, *_ = delaunay_2d_cdt([Vector(p) for p in verts], edges, [], 0, 1e-5)
    V2, F2 = np.array([tuple(p) for p in V2]), np.array([tuple(f) for f in F2])
    mid = V2[F2].mean(1)
    keep = shapely.contains_xy(cap, mid[:, 0], mid[:, 1])
    F2, mid = F2[keep], mid[keep]
    a, b, c = (V2[F2[:, i]] for i in range(3))
    cr = (b[:, 0]-a[:, 0])*(c[:, 1]-a[:, 1])-(b[:, 1]-a[:, 1])*(c[:, 0]-a[:, 0])
    F2[cr > 0] = F2[cr > 0][:, ::-1]                 # face up with z pointing south

    def roof_at(p):
        e = .6
        y = ridge(p[:, 0], p[:, 1])
        nn = np.c_[ridge(p[:, 0]-e, p[:, 1])-ridge(p[:, 0]+e, p[:, 1]), np.full(len(p), 2*e), ridge(p[:, 0], p[:, 1]-e)-ridge(p[:, 0], p[:, 1]+e)]
        return np.c_[p[:, 0], y, p[:, 1]], nn
    R, RN = roof_at(V2)
    green = np.zeros(len(F2), bool)
    for g in lawns:
        green |= shapely.contains_xy(g, mid[:, 0], mid[:, 1])
    for batch, sel in ((skin, F2[~green]), (site, F2[green])):
        used, inv = np.unique(sel, return_inverse=True)
        p, nn = R[used].copy(), RN[used]
        if batch is skin:
            batch.add(p, inv.reshape(-1, 3), (1, 1, 1), p[:, [0, 2]]/PANEL/16, np.full((len(p), 2), .01), nn)
        else:
            p[:, 1] += .28
            lone = .55*(.82+.18*np.sin(p[:, 0]/11)*np.sin(p[:, 2]/7))
            tv = (p[:, 2]/8.4) % 2
            tv = np.where(tv > 1, 2-tv, tv)
            batch.add(p, inv.reshape(-1, 3), np.c_[lone, lone, lone], np.c_[p[:, 0]/34, band('turf', np.clip(tv, .02, .98))], None, nn)
    for g in lawns:
        l = np.array(g.exterior.coords)[:-1]
        if g.exterior.is_ccw:
            l = l[::-1]
        o = (np.roll(l, -1, 0)-np.roll(l, 1, 0))
        o = np.c_[-o[:, 1], o[:, 0]]
        o /= np.linalg.norm(o, axis=1, keepdims=True)
        if shapely.contains_xy(g, *(l[0]+o[0]*.2)):
            o = -o
        y = ridge(l[:, 0], l[:, 1])
        k = len(l)
        for i in range(k):
            j = (i+1) % k
            A = lambda t, d, up: (l[t][0]+o[t][0]*d, y[t]+up, l[t][1]+o[t][1]*d)
            grey = [(.4, band('concrete', .88)), (.45, band('concrete', .88)), (.45, band('concrete', .97)), (.4, band('concrete', .97))]
            for q in ([A(i, .30, .02), A(j, .30, .02), A(j, .22, .46), A(i, .22, .46)], [A(i, .22, .46), A(j, .22, .46), A(j, -.05, .46), A(i, -.05, .46)]):
                a3 = np.array(q)
                nv = np.cross(a3[1]-a3[0], a3[2]-a3[0])
                want = np.array([o[i][0], .8, o[i][1]])
                site.quad(q if nv@want > 0 else q[::-1], grey, (.95, .97, 1))

    # Low board-marked retaining walls in front of two legs, one with the plain name.
    centres = [i for i in range(n) if core[i] >= core[i-1] and core[i] > core[(i+1) % n] and core[i] > .6]
    centres.sort(key=lambda i: abs(math.atan2(lip[i][0]+30, lip[i][1]-28)))
    wall_line = Polygon(base)
    for w, ci in enumerate(centres[:4]):
        span = range(ci-7, ci+8)
        height = 3.4
        pts2 = [base[k % n]+norm2[k % n]*(1.1+1.4*math.cos((k-ci)/7*1.35)) for k in span]
        wall_line = wall_line.union(Polygon(pts2+[base[k % n] for k in reversed(span)]).buffer(0)).buffer(.3, 2).buffer(-.3, 2)
        tops = max(ground(np.array(pts2)))+height
        low = min(ground(np.array(pts2)))-1.2
        for i in range(len(pts2)-1):
            a, b = pts2[i], pts2[i+1]
            A, B = i/16, (i+1)/16
            t0, t1 = tops-.05*(i), tops-.05*(i+1)
            site.quad([(b[0], low, b[1]), (a[0], low, a[1]), (a[0], t0, a[1]), (b[0], t1, b[1])][::1 if not flip else 1],
                      [(B, band('concrete', .02)), (A, band('concrete', .02)), (A, band('concrete', .98)), (B, band('concrete', .98))])
            na, nb = norm2[span[i] % n], norm2[span[i+1] % n]
            ia, ib = a-na*.5, b-nb*.5
            site.quad([(b[0], t1, b[1]), (a[0], t0, a[1]), (ia[0], t0, ia[1]), (ib[0], t1, ib[1])],
                      [(B, band('concrete', .4)), (A, band('concrete', .4)), (A, band('concrete', .45)), (B, band('concrete', .45))])
        if w == 0:
            a, b = pts2[5], pts2[10]
            ax = (b-a)/np.linalg.norm(b-a)
            face = norm2[ci % n]
            if ax@np.array([face[1], -face[0]]) < 0:
                ax = -ax
            o = np.array([pts2[7][0], tops-1.95, pts2[7][1]])+np.array([face[0], 0, face[1]])*.05
            e1, e3 = np.array([ax[0], 0, ax[1]]), np.array([face[0], 0, face[1]])
            W = lambda x, y, d: o+e1*x+np.array([0, y, 0])+e3*d
            grey = [(.42, band('turf', .5))]*4
            for i in range(3):
                cx = (i-1)*1.42
                for j in range(24):
                    a0, a1 = j*math.tau/24, (j+1)*math.tau/24
                    C = lambda t, r, d: W(cx+r*math.cos(t), r*math.sin(t), d)
                    site.quad([C(a0, .60, .16), C(a1, .60, .16), C(a1, .42, .16), C(a0, .42, .16)][::-1], grey, (.20, .19, .30))
                    site.quad([C(a0, .60, 0), C(a1, .60, 0), C(a1, .60, .16), C(a0, .60, .16)], grey, (.26, .25, .40))
                sg = -1 if i == 2 else 1
                site.beam(W(cx+.51*sg, 0, .09), W(cx+.51*sg, sg*1.18, .09), .17, .16, (.20, .19, .30), 'turf', caps=True)

    batches = [skin, glass, site]
    with tempfile.TemporaryDirectory() as t:
        raw = Path(t)/'ddp.glb'
        tris = write_glb(raw, batches)
        subprocess.run(['node', 'scripts/compress-heroes.mjs', raw], cwd=ROOT, check=True)
        OUT.parent.mkdir(parents=True, exist_ok=True)
        OUT.write_bytes(raw.read_bytes())
    # Wall line for collision, matching the legs and the curtain wall.
    wall_line = wall_line.simplify(.25)
    print('DDP', OUT.stat().st_size, 'bytes', tris, 'triangles', [round(b.count) for b in batches], 'top', round(max(P[..., 1].max(), R[:, 1].max()), 2),
          'legs', legs, 'cols', n)
    print('coll', json.dumps([[round(x, 1), round(z, 1)] for x, z in wall_line.exterior.coords[:-1]]))
    print('lip bounds', [round(q, 1) for q in shape.bounds])


if __name__ == '__main__':
    main()
