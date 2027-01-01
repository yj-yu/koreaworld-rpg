"""Bugak Palgakjeong (북악 팔각정), the octagonal lookout pavilion on Bugak Skyway, Jongno-gu.

Output: public/models/heroes/palace-bugak-palgakjeong.glb (origin 37.601706, 126.980727, ry 0).
Usage (repository root):
  python scripts/blender/gen_hero_bugak_palgakjeong.py                  build, compress and install
  python scripts/blender/gen_hero_bugak_palgakjeong.py -- /tmp/x.glb    raw file for inspection

Known facts
  - The Bugak Skyway road opened in 1968. The pavilion is an octagon in the Korean traditional
    style at 342 m. The open ground storey is a rest area, stairs lead to the upper storey, which
    has the telescopes and the view (Seoul media hub, mediahub.seoul.go.kr/archives/2009109).
  - Painted in dancheong, best view from the second level (thesoulofseoul.net/?p=41325).
  - A cafe is described in a basement level (thereshegoesagain.org/bugak-skyway-seoul).
  - Outline: Overture octagon, 16.2 m across the flats, as in the earlier model (ODbL).
  - Ground: the game height model falls 3.5 m from the north side to the level court on the south.

Estimates (no drawing or measured height was available): storey heights, two tiled roofs, one column at
each corner of the octagon with eight inner columns, the stair in the middle, the width of the
north steps, the windows of the basement on the south, colours and all profile sizes. The roof
top stays at the height of the earlier model so that the collider still fits. No name board is
modelled because its lettering could not be confirmed.

Textures: only the shared pictures tex/palace-atlas.jpg and tex/palace-giwa.jpg, by external uri.
"""
import json
import math
import os
import struct
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402
import gen_palaces as gp  # noqa: E402
from hero_output import export_hero  # noqa: E402

PITCH = .40                    # distance between the rows of convex tiles
STONE, STONE_D, STONE_T = 0xb7b3aa, 0x9b968d, 0xc2beb5
RED, RED_D, GREEN, GREEN_D = 0x7b3427, 0x5a261d, 0x44705c, 0x2c4c40
WOOD, BRONZE, RIDGE, RIDGE_T = 0x7d6148, 0x2c2a28, 0x8d8e8c, 0x474b4f


# ---------------------------------------------------------------- shared with the museum generator
def reset():
    gp.ATL, gp.GIWA, gp.GLOW = gp.Acc(), gp.Acc(), gp.Acc()
    gp.set_layout(False)


def sub(a, b): return (a[0] - b[0], a[1] - b[1], a[2] - b[2])
def lerp(a, b, t): return tuple(p + (q - p) * t for p, q in zip(a, b))


def rib(path, side, w, h):
    """Row of convex tiles along path (three points or more, eave first). side: unit vector along the eave."""
    L = [0.]
    for a, b in zip(path, path[1:]): L.append(L[-1] + math.dist(a, b))
    off = lambda p, k, up: (p[0] + side[0] * k, p[1] + up, p[2] + side[2] * k)
    for (a, b), (l0, l1) in zip(zip(path, path[1:]), zip(L, L[1:])):
        for s in (-1, 1):
            q = [off(a, s * w / 2, -.02), off(b, s * w / 2, -.02), off(b, 0, h), off(a, 0, h)]
            gp.GIWA.poly(q, 0xaeb3b8, [(.07, l0 / 1.35), (.07, l1 / 1.35), (.125, l1 / 1.35), (.125, l0 / 1.35)],
                         (side[0] * s, .6, side[2] * s))


def ridge(path, hw, h, col=RIDGE, cap=RIDGE_T, ends=(True, True)):
    """Stacked tile ridge with a dark cap following a curved path of world points."""
    n = len(path)
    side = []
    for i in range(n):
        a, b = path[max(0, i - 1)], path[min(n - 1, i + 1)]
        L = math.hypot(b[0] - a[0], b[2] - a[2]) or 1
        side.append((-(b[2] - a[2]) / L, (b[0] - a[0]) / L))
    P = lambda i, k, y: (path[i][0] + side[i][0] * k, path[i][1] + y, path[i][2] + side[i][1] * k)
    for i in range(n - 1):
        for s in (-1, 1):
            nm = (side[i][0] * s, .1, side[i][1] * s)
            gp._wpoly(gp.ATL, [P(i, s * hw, -.12), P(i + 1, s * hw, -.12), P(i + 1, s * hw * .8, h * .72), P(i, s * hw * .8, h * .72)], col, nm)
            gp._wpoly(gp.ATL, [P(i, s * hw * 1.12, h * .72), P(i + 1, s * hw * 1.12, h * .72), P(i + 1, 0, h), P(i, 0, h)], cap, (nm[0], 1, nm[2]))
    for i, on, d in ((0, ends[0], -1), (n - 1, ends[1], 1)):
        if not on: continue
        j = i - d
        nm = sub(path[i], path[j])
        gp._wpoly(gp.ATL, [P(i, -hw, -.12), P(i, hw, -.12), P(i, hw * .8, h * .72), P(i, 0, h), P(i, -hw * .8, h * .72)], cap, (nm[0], 0, nm[2]))


def bar(a, b, w, h, col, faces='tbse', reg=None):
    """Square timber from world point a to b, w wide, h deep below the line. faces: top bottom sides end."""
    L = math.hypot(b[0] - a[0], b[2] - a[2]) or 1
    n = (-(b[2] - a[2]) / L * w / 2, (b[0] - a[0]) / L * w / 2)
    q = lambda p, s, d: (p[0] + n[0] * s, p[1] - d, p[2] + n[1] * s)
    if 's' in faces:
        for s in (-1, 1): gp._wpoly(gp.ATL, [q(a, s, h), q(b, s, h), q(b, s, 0), q(a, s, 0)], col, (n[0] * s, 0, n[1] * s))
    if 'b' in faces: gp._wpoly(gp.ATL, [q(a, -1, h), q(a, 1, h), q(b, 1, h), q(b, -1, h)], col, (0, -1, 0))
    if 't' in faces: gp._wpoly(gp.ATL, [q(a, -1, 0), q(a, 1, 0), q(b, 1, 0), q(b, -1, 0)], col, (0, 1, 0))
    if 'e' in faces: gp._wpoly(gp.ATL, [q(b, -1, h), q(b, 1, h), q(b, 1, 0), q(b, -1, 0)], reg or col, sub(b, a))


def share_pictures(path):
    """Point the two house pictures at the shared files instead of storing another copy."""
    buf = open(path, 'rb').read()
    n = struct.unpack_from('<I', buf, 12)[0]
    js, off = json.loads(buf[20:20 + n]), 28 + n
    drop = set()
    for im in js.get('images', []):
        if im.get('name') in ('palace-atlas', 'palace-giwa') and 'bufferView' in im:
            drop.add(im.pop('bufferView'))
            im['uri'] = 'tex/' + im['name'] + '.jpg'
    views, move, out = [], {}, b''
    for i, v in enumerate(js['bufferViews']):
        if i in drop: continue
        o = off + v.get('byteOffset', 0)
        out += bytes(-len(out) % 4)
        move[i] = len(views)
        views.append({**v, 'byteOffset': len(out)})
        out += buf[o:o + v['byteLength']]
    out += bytes(-len(out) % 4)
    for a in js['accessors']:
        if 'bufferView' in a: a['bufferView'] = move[a['bufferView']]
    for im in js.get('images', []):
        if 'bufferView' in im: im['bufferView'] = move[im['bufferView']]
    js['bufferViews'], js['buffers'] = views, [{'byteLength': len(out)}]
    head = json.dumps(js, separators=(',', ':')).encode()
    head += b' ' * (-len(head) % 4)
    with open(path, 'wb') as f:
        f.write(struct.pack('<4sII', b'glTF', 2, 28 + len(head) + len(out)))
        f.write(struct.pack('<I4s', len(head), b'JSON') + head + struct.pack('<I4s', len(out), b'BIN\0') + out)


def write_glb(objects, path):
    bpy.ops.object.select_all(action='DESELECT')
    for ob in objects: ob.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(path), export_format='GLB', use_selection=True, export_yup=True,
                              export_normals=True, export_texcoords=True, export_materials='EXPORT',
                              export_image_format='AUTO', export_vertex_color='ACTIVE', export_all_vertex_colors=False)
    share_pictures(path)
    beside = os.path.join(os.path.dirname(os.path.abspath(path)), 'tex')    # the compressor opens the pictures too
    if not os.path.exists(beside): os.symlink(os.path.join(gp.OUT, 'tex'), beside)
    print('triangles', sum(sum(len(p.vertices) - 2 for p in ob.data.polygons) for ob in objects))


# ---------------------------------------------------------------- the pavilion
CX, CZ = -2.16, 8.695
FL1, HEAD1, FL2, HEAD2 = 1.84, 5.3, 7.5, 10.5
COL1, COL2 = 6.6, 5.9          # distance of the column lines from the centre, across the flats
T = math.tan(math.pi / 8)
NORTH = 6                      # side k faces the angle k * 45 degrees, measured from east to south


def dirs(k):
    a = math.pi / 4 * k
    return (math.cos(a), math.sin(a)), (-math.sin(a), math.cos(a))


def at(k, s, d, y):
    """Point on side k: s metres along it from its middle, d metres out from the centre."""
    n, t = dirs(k)
    return (CX + n[0] * d + t[0] * s, y, CZ + n[1] * d + t[1] * s)


def nrm(k, up=0.):
    n, _ = dirs(k)
    return (n[0], up, n[1])


def octagon(d, y): return [at(k, d * T, d, y) for k in range(8)]


def face(k, s0, s1, d, y0, y1, col, reg=None, u=None, d1=None, inward=False, v=(0, 1)):
    d1 = d if d1 is None else d1
    f = d1 / d if s0 == -s1 and abs(s1 - d * T) < .02 else 1
    q = [at(k, s0, d, y0), at(k, s1, d, y0), at(k, s1 * f, d1, y1), at(k, s0 * f, d1, y1)]
    n = nrm(k)
    if inward: n = (-n[0], 0, -n[2])
    gp.ATL.poly(q, col, [gp.uvr(reg, u[0], v[0]), gp.uvr(reg, u[1], v[0]), gp.uvr(reg, u[1], v[1]), gp.uvr(reg, u[0], v[1])] if reg else [gp.UV_W] * 4, n)


def ring(d0, d1, y, col, up=1):
    """Flat ring between two octagons."""
    a, b = octagon(d0, y), octagon(d1, y)
    for i in range(8): gp._wpoly(gp.ATL, [a[i - 1], a[i], b[i], b[i - 1]], col, (0, up, 0))


def stone_wall(k, d, y0, y1, rows, holes=()):
    """Ashlar in courses of .6 m, with rectangular openings (s0, s1, row0, row1)."""
    half = d * T
    for r in range(rows):
        a, b = y0 + (y1 - y0) * r / rows, y0 + (y1 - y0) * (r + 1) / rows
        cuts, s = [], -half
        for h in sorted(holes):
            if h[2] <= r < h[3]: cuts.append((s, h[0])); s = h[1]
        for s0, s1 in cuts + [(s, half)]:
            shift = .37 * r + k * .21
            face(k, s0, s1, d, a, b, 0xbfc3c8 if r % 2 else 0xb4b8bd, 'ashlar', (s0 / 4.6 + shift, s1 / 4.6 + shift), v=(.06, .97))


def base():
    low = -3.82
    top = FL1 - .2
    rows = 5
    row = (top - low) / rows
    for k in range(8):
        # windows and a door of the basement look over the level court on the south
        holes = {2: ((-2.75, -1.15, 2, 4), (-.85, .85, 1, 4), (1.15, 2.75, 2, 4)), 1: ((-1.95, -.25, 2, 4), (.25, 1.95, 2, 4)), 3: ((-1.95, -.25, 2, 4), (.25, 1.95, 2, 4))}.get(k, ())
        stone_wall(k, 8.0, low, top, rows, holes)
        for s0, s1, r0, r1 in holes:
            y0, y1, d = low + row * r0, low + row * r1, 7.72
            if r0 == 1: y0 = -2.35
            for s, inn in ((s0, 1), (s1, -1)):
                _, t = dirs(k)
                gp._wpoly(gp.ATL, [at(k, s, 8., y0), at(k, s, d, y0), at(k, s, d, y1), at(k, s, 8., y1)], STONE_D, (t[0] * inn, 0, t[1] * inn))
            gp._wpoly(gp.ATL, [at(k, s0, 8., y1), at(k, s1, 8., y1), at(k, s1, d, y1), at(k, s0, d, y1)], STONE_D, (0, -1, 0))
            gp._wpoly(gp.ATL, [at(k, s0, 8., y0), at(k, s1, 8., y0), at(k, s1, d, y0), at(k, s0, d, y0)], STONE_T, (0, 1, 0))
            # lit panes behind a bronze frame
            gp.GLOW.poly([at(k, s0, d, y0), at(k, s1, d, y0), at(k, s1, d, y1), at(k, s0, d, y1)], 0x4a5358, None, nrm(k))
            m = 2 if r0 == 1 else 3
            for i in range(m + 1):
                s = s0 + .04 + (s1 - s0 - .08) * i / m
                bar(at(k, s, d, y1), at(k, s, d + .07, y1), .08, y1 - y0, BRONZE, 'se')
            for y in (y0 + .08, y1 - .42, y1): panel(k, s0, s1, d, d + .06, y - .08, y, BRONZE)
        # coping of the platform
        face(k, -8.12 * T, 8.12 * T, 8.12, top, FL1, STONE_T)
    ring(8.0, 8.12, top, STONE_D, -1)
    # paving: a stone margin round a tiled floor
    ring(8.12, 6.9, FL1, STONE_T)
    ring(6.9, 6.8, FL1 + .02, STONE_D)
    for i in range(4):
        a, b = octagon(6.9 * (1 - i / 4), FL1 + .02), octagon(6.9 * (1 - (i + 1) / 4), FL1 + .02)
        for j in range(8):
            q = [a[j - 1], a[j], b[j], b[j - 1]] if i < 3 else [a[j - 1], a[j], b[j]]
            gp._wpoly(gp.ATL, q, (0xa29b8f, 0xaaa397)[i % 2], (0, 1, 0))


def panel(k, s0, s1, d0, d1, y0, y1, col, sides=False):
    """Box on side k from d0 out to d1."""
    face(k, s0, s1, d1, y0, y1, col)
    face(k, s0, s1, d0, y0, y1, col, inward=True)
    for y, up in ((y0, -1), (y1, 1)):
        gp._wpoly(gp.ATL, [at(k, s0, d0, y), at(k, s1, d0, y), at(k, s1, d1, y), at(k, s0, d1, y)], col, (0, up, 0))
    if sides:
        _, t = dirs(k)
        for s, g in ((s0, -1), (s1, 1)):
            gp._wpoly(gp.ATL, [at(k, s, d0, y0), at(k, s, d1, y0), at(k, s, d1, y1), at(k, s, d0, y1)], col, (t[0] * g, 0, t[1] * g))


def stone_balustrade():
    d, y = 7.8, FL1
    def post(p):
        F = gp.Frame(p[0], p[2], 0)
        gp.taper(F, 0, 0, y, y + .84, .14, .14, .13, .13, STONE, top=False)
        gp._lathe(F, 0, 0, [(y + .84, .19), (y + .93, .19), (y + 1.1, .16), (y + 1.24, .06)], 6, STONE_T)

    for k in range(8):
        half = d * T
        post(at(k, half, d, y))
        runs = [(-half, -1.75), (1.75, half)] if k == NORTH else [(-half, -half / 3), (-half / 3, half / 3), (half / 3, half)]
        for i, (s0, s1) in enumerate(runs):
            if k == NORTH: post(at(k, (s1, s0)[i], d, y))
            elif i: post(at(k, s0, d, y))
            panel(k, s0 + .12, s1 - .12, d - .09, d + .09, y + .68, y + .82, STONE_T)
            panel(k, s0 + .12, s1 - .12, d - .06, d + .06, y + .04, y + .2, STONE_D)
            n = max(2, round((s1 - s0) / .76))
            for j in range(1, n):
                p = at(k, s0 + (s1 - s0) * j / n, d, y)
                gp._lathe(ORIGIN, p[0], p[2], [(y + .2, .05), (y + .44, .1), (y + .68, .05)], 4, STONE, cap_top=False)


def north_steps():
    k, n = NORTH, 9
    rise, d0, w = .155, 8.0, 1.6
    for i in range(n):
        y, d = FL1 - rise * (i + 1), d0 + .12 + .32 * i
        panel_y0 = y - rise if i < n - 1 else y - .8
        gp._wpoly(gp.ATL, [at(k, -w, d, y), at(k, w, d, y), at(k, w, d + .32, y), at(k, -w, d + .32, y)], STONE_T, (0, 1, 0))
        face(k, -w, w, d + .32, panel_y0, y, STONE_D)
    face(k, -w, w, d0 + .12, FL1 - rise, FL1, STONE_D)
    end = d0 + .12 + .32 * n
    for s in (-1, 1):                               # sloping cheek stones
        a, b = sorted((s * w, s * (w + .34)))
        prof = [(d0, FL1 + .12), (d0 + .3, FL1 + .12), (end + .1, .62), (end + .1, -.7), (d0, -1.6)]
        _, t = dirs(k)
        for q, g in ((a, -1), (b, 1)):
            gp._wpoly(gp.ATL, [at(k, q, d, y) for d, y in prof], STONE, (t[0] * g, 0, t[1] * g))
        for (da, ya), (db, yb), up in ((prof[0], prof[1], 1), (prof[1], prof[2], 1), (prof[2], prof[3], 0)):
            gp._wpoly(gp.ATL, [at(k, a, da, ya), at(k, b, da, ya), at(k, b, db, yb), at(k, a, db, yb)], STONE_T, nrm(k, 3. * up))


ORIGIN = gp.Frame(0, 0, 0)


def timber_column(p, y0, y1, r, stone=True, n=12):
    F = gp.Frame(p[0], p[2], 0)
    if stone:
        gp._lathe(F, 0, 0, [(y0, r * 1.8), (y0 + .14, r * 1.8), (y0 + .3, r * 1.25)], 8, STONE_T, smooth=False)
        y0 += .28
    gp._lathe(F, 0, 0, [(y0, r), (y1 - .55, r * .95)], n, RED, cap_top=False)
    for a, b, c in ((.55, .46, 0xd0c7b2), (.46, .16, GREEN), (.16, 0, 0x3a5c86)):
        gp._lathe(F, 0, 0, [(y1 - a, r * .95), (y1 - b, r * .95)], n, c, cap_top=False)


def lintel_arm(k, s, half, d, y, col):
    # Bracket arm parallel to the wall: front, tapered underside
    face(k, s - half, s + half, d, y + .05, y + .13, col)
    gp._wpoly(gp.ATL, [at(k, s - half, d, y + .05), at(k, s + half, d, y + .05), at(k, s + half * .6, d - .14, y - .02), at(k, s - half * .6, d - .14, y - .02)], col, (0, -1, 0))


def storey(d, y0, yh, out):
    """Corner columns, painted lintel, bracket sets and rafters up to the eave of one storey."""
    half = d * T
    for k in range(8):
        p = at(k, half, d, 0)
        timber_column(p, y0, yh + .1, .25, stone=y0 == FL1)
        # lintel, painted once per side, with a lower tie beam and scroll boards at the columns
        panel(k, -half + .15, half - .15, d - .14, d + .14, yh - .02, yh + .45, GREEN_D)
        face(k, -half + .15, half - .15, d + .146, yh, yh + .43, gp.C_WHITE, 'band', (0, 1))
        face(k, -half + .15, half - .15, d - .146, yh, yh + .43, gp.C_WHITE, 'band', (0, 1), inward=True)
        panel(k, -half + .2, half - .2, d - .07, d + .07, yh - .3, yh - .18, RED_D)
        for s in (-1, 1):
            q = [(half - .2, yh - .02), (half - .2, yh - .62), (half - .45, yh - .5), (half - .6, yh - .3), (half - 1.05, yh - .18), (half - 1.15, yh - .02)]
            for off, inn in ((.05, 1), (-.05, -1)):
                n = nrm(k)
                gp._wpoly(gp.ATL, [at(k, s * a, d + off, y) for a, y in q], GREEN if inn > 0 else GREEN_D, (n[0] * inn, 0, n[2] * inn))
        # flat plate
        panel(k, -half - .1, half + .1, d - .2, d + .22, yh + .45, yh + .55, RED_D)
        # painted bracket frieze leaning out behind modelled tongues
        w = (d + .2) * T
        y1 = yh + 1.08
        face(k, -w, w, d + .2, yh + .55, y1, gp.C_WHITE, 'gongpo', (0, 1), d1=d + .55)
        face(k, -d * T, d * T, d - .2, yh + .55, y1, GREEN_D, inward=True)
        for i in range(4):
            s = half * (-.75 + .5 * i)
            for j, (reach, col) in enumerate(((.5, GREEN), (.78, 0x4a6a8c), (1.05, GREEN))):
                yb = yh + .57 + .17 * j
                bar(at(k, s, d + .1, yb + .15), at(k, s, d + reach, yb + .11), .13, .13, col, 'bse', 0xcfc3a4)
                if j < 2: lintel_arm(k, s, .3 - .06 * j, d + reach - .18, yb + .02, (0x3d5f86, GREEN)[j])
        a = at(k, half, d, yh + .75)
        for j in range(3):                          # corner set along the diagonal
            y = yh + .72 + .17 * j
            bar(lerp((CX, y, CZ), at(k, half, d, y), .99), lerp((CX, y - .03, CZ), at(k, (d + .5 + .3 * j) * T, d + .5 + .3 * j, y - .03), 1), .17, .15, (GREEN, 0x4a6a8c, GREEN)[j], 'bset', 0xcfc3a4)
    return yh + 1.08


def tiled_roof(eave, crest, y0, y1, up, segs, wall, soffit):
    """Eight curved tile faces from the eave (distance from the centre) to the crest."""
    prof = lambda t: .55 * t + .45 * t * t
    half0 = eave * T
    G = gp.C_GIWA

    def pt(k, s, d):
        t = (eave - d) / (eave - crest)
        f = min(1, abs(s) / (d * T)) if d > .01 else 0
        return at(k, s, d, y0 + (y1 - y0) * prof(t) + up * f ** 2.6 * (1 - t) ** 2)

    cols = [-1, -.72, 0, .72, 1]
    for k in range(8):
        for j in range(segs):
            d0, d1 = eave + (crest - eave) * j / segs, eave + (crest - eave) * (j + 1) / segs
            for a, b in zip(cols, cols[1:]):
                q = [(a * d0 * T, d0), (b * d0 * T, d0), (b * d1 * T, d1), (a * d1 * T, d1)]
                gp.GIWA.poly([pt(k, *p) for p in q], G, [(s / (4 * PITCH), (eave - d) * 1.12 / 1.35) for s, d in q], nrm(k, 1), smooth=True)
        # eave: tile ends, boards and rafters
        w = .30
        for a, b in zip(cols, cols[1:]):
            A, B = pt(k, a * half0, eave), pt(k, b * half0, eave)
            dn = lambda p, h: (p[0], p[1] - h, p[2])
            u = [(s * half0 / PITCH - .5) / 16 for s in (a, b)]
            gp.ATL.poly([dn(A, .2), dn(B, .2), dn(B, -.04), dn(A, -.04)], gp.C_WHITE,
                        [gp.uvr('tileend', u[0], 0), gp.uvr('tileend', u[1], 0), gp.uvr('tileend', u[1], 1), gp.uvr('tileend', u[0], 1)], nrm(k))
            ins = lambda s, e: at(k, s * (eave - e) * T, eave - e, 0)
            low = lambda s, e, h: (ins(s, e)[0], pt(k, s * half0, eave)[1] - h, ins(s, e)[2])
            gp._wpoly(gp.ATL, [dn(A, .2), dn(B, .2), low(b, .12, .2), low(a, .12, .2)], RED_D, (0, -1, 0))
            gp._wpoly(gp.ATL, [low(a, .12, .3), low(b, .12, .3), low(b, .12, .2), low(a, .12, .2)], RED, nrm(k))
            C, D = at(k, b * wall * T, wall, soffit), at(k, a * wall * T, wall, soffit)
            gp._wpoly(gp.ATL, [low(a, .12, .27), low(b, .12, .27), C, D], 0xb9ab8f, (0, -1, 0))
        n = round(2 * half0 / .62)
        for i in range(n):
            f = -1 + 2 * (i + .5) / n
            e = pt(k, f * half0, eave)
            o = at(k, f * (eave - .2) * T, eave - .2, 0)
            inner = at(k, f * wall * T, wall, soffit + .01)
            bar(inner, (o[0], e[1] - .27, o[2]), .13, .13, GREEN, 'bse', 0xd5cbb2)
        # rows of convex tiles, cut at the hips
        m = int(half0 / PITCH)
        for i in range(-m, m):
            s = (i + .5) * PITCH
            stop = max(crest, abs(s) / T + .12)
            if eave - stop < .3: continue
            c = max(1, round(segs * (eave - stop) / (eave - crest)))
            rib([pt(k, s, eave + (stop - eave) * j / c) for j in range(c + 1)], (dirs(k)[1][0], 0, dirs(k)[1][1]), .19, .085)
    for k in range(8):                              # hip ridges with an upturned end
        path = [pt(k, d * T, d) for d in (eave + (crest - eave) * j / segs for j in range(segs + 1))]
        ridge(path, .15, .3)
        a, b = path[0], path[1]
        tip = lerp(a, b, -.06)
        gp._lathe(ORIGIN, lerp(a, b, .05)[0], lerp(a, b, .05)[2], [(a[1] + .2, .16), (a[1] + .42, .13), (a[1] + .5, .05)], 6, RIDGE_T, smooth=False)
        inn = at(k, wall * T, wall, soffit)          # hip rafter
        bar(inn, (tip[0], a[1] - .2, tip[2]), .2, .22, GREEN_D, 'bse', 0xd5cbb2)


HOLE = (-2.9, 2.5, -1.55, 1.55)                      # stair well: u0, u1, v0, v1 from the centre


def slab_with_well(d, y, col, up, reg=False):
    """Octagon with the rectangular stair well left open."""
    u0, u1, v0, v1 = HOLE
    outer = [(p[0] - CX, p[2] - CZ) for p in octagon(d, 0)]

    def clip(poly, i, lim, keep):
        out = []
        for a, b in zip(poly, poly[1:] + poly[:1]):
            ia, ib = (a[i] - lim) * keep >= 0, (b[i] - lim) * keep >= 0
            if ia: out.append(a)
            if ia != ib:
                t = (lim - a[i]) / (b[i] - a[i])
                out.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
        return out
    parts = [clip(outer, 1, v0, -1), clip(outer, 1, v1, 1)]
    mid = clip(clip(outer, 1, v0, 1), 1, v1, -1)
    parts += [clip(mid, 0, u0, -1), clip(mid, 0, u1, 1)]
    for q in parts:
        uv = [gp.uvr('floorwood', p[0] / 3.2, (p[1] + 7) / 14) for p in q] if reg else None
        if uv: gp.ATL.poly([(CX + a, y, CZ + b) for a, b in q], col, uv, (0, up, 0))
        else: gp._wpoly(gp.ATL, [(CX + a, y, CZ + b) for a, b in q], col, (0, up, 0))


def stair():
    F = gp.Frame(CX, CZ, 0)
    n, go = 16, .28
    rise = (FL2 - FL1) / (2 * n)
    for flight, (v0, v1, y0, sg, x0) in enumerate(((-1.45, -.1, FL1, -1, 2.5), (.1, 1.45, FL1 + rise * n, 1, -1.7))):
        for i in range(n if flight else n):
            a, b = x0 + sg * go * i, x0 + sg * go * (i + 1)
            if i == n - 1: break
            u0, u1 = sorted((a, b)); y = y0 + rise * (i + 1)
            gp.box(F, u0, u1, v0, v1, y - rise, y, 0x9a948a, sides=(0, 0, sg < 0, sg > 0), topcol=0xaaa499)
        x1, y1 = x0 + sg * go * (n - 1), y0 + rise * (n - 1)
        for v, g in ((v0, -1), (v1, 1)):            # sloping strings, open below
            q = [(x0, y0), (x0, y0 + rise), (x1, y1 + rise), (x1, y1 - .25), (x0 + sg * .4, y0)] if not flight else [(x0, y0 - .25), (x0, y0 + rise), (x1, y1 + rise), (x1, y1 - .2)]
            gp._wpoly(gp.ATL, [F.p(a, y, v) for a, y in q], 0x8d877d, (0, 0, g))
        under = [(x0 + sg * .4, y0 if not flight else y0 - .1), (x1, y1 - .25)]
        gp._wpoly(gp.ATL, [F.p(a, y, v) for (a, y), v in ((under[0], v0), (under[0], v1), (under[1], v1), (under[1], v0))], 0x7f7a71, (0, -1, 0))
        for v in (v0 + .06, v1 - .06):              # hand rails
            bar(F.p(x0, y0 + rise + .95, v), F.p(x1, y1 + rise + .95, v), .07, .07, WOOD)
            for j in range(0, n, 3):
                x, y = x0 + sg * go * (j + .3), y0 + rise * (j + 1)
                gp.box(F, x - .025, x + .025, v - .025, v + .025, y, y + .9, BRONZE, top=False)
    y = FL1 + rise * n
    gp.box(F, -2.9, -1.7, -1.45, 1.45, y - .22, y, 0x9a948a, topcol=0xaaa499, bottom=True)
    for u in (-2.75,):
        for v in (-1.3, 1.3): gp.box(F, u - .1, u + .1, v - .1, v + .1, FL1, y - .22, 0x9a948a, top=False)
    # lining of the well and its guard rail
    u0, u1, v0, v1 = HOLE
    y0, y1 = HEAD1 + .5, FL2
    for a, b, nm in (((u0, v0), (u1, v0), (0, 0, 1)), ((u0, v1), (u1, v1), (0, 0, -1)), ((u0, v0), (u0, v1), (1, 0, 0)), ((u1, v0), (u1, v1), (-1, 0, 0))):
        gp._wpoly(gp.ATL, [F.p(a[0], y0, a[1]), F.p(b[0], y0, b[1]), F.p(b[0], y1, b[1]), F.p(a[0], y1, a[1])], 0xb9b09c, nm)
    for a, b in (((u0, v0), (u1, v0)), ((u0, v1), (u1, v1)), ((u0, v0), (u0, v1)), ((u1, v0), (u1, 0))):
        for h in (.55, .98): bar(F.p(a[0], FL2 + h, a[1]), F.p(b[0], FL2 + h, b[1]), .07, .07, RED)
        L = math.dist(a, b); m = max(2, round(L / 1.1))
        for j in range(m + 1):
            p = (a[0] + (b[0] - a[0]) * j / m, a[1] + (b[1] - a[1]) * j / m)
            gp.box(F, p[0] - .04, p[0] + .04, p[1] - .04, p[1] + .04, FL2, FL2 + .95, RED, top=False)


def upper_railing():
    """Slender painted railing with curved supports, one run on each side of the upper floor."""
    d = 6.22
    for k in range(8):
        half, y = d * T, FL2
        for h, w, t, c in ((.12, .1, .1, RED_D), (.5, .08, .07, RED), (.98, .13, .1, RED_D)):
            panel(k, -half, half, d - w / 2 + h * .06, d + w / 2 + h * .06, y + h, y + h + t, c)
        n = 7
        for i in range(n):
            s = half * (-1 + 2 * i / n)
            bar(at(k, s, d - .05, y + .98), at(k, s, d + .1, y + .98), .07, .96, RED, 'se')
            m = s + half / n
            panel(k, m - half / n + .08, m + half / n - .08, d - .02, d + .01, y + .22, y + .5, GREEN)


def ceilings():
    slab_with_well(COL1 + .1, HEAD1 + .5, 0x9fae98, -1)
    slab_with_well(6.4, FL2, gp.C_WHITE, 1, True)
    for k in range(8): face(k, -6.4 * T, 6.4 * T, 6.4, FL2 - .5, FL2, RED_D)
    c = octagon(COL2 + .1, HEAD2 + .55)
    gp._wpoly(gp.ATL, c, 0x567a66, (0, -1, 0))
    for y0, d, r in ((HEAD1 + .5, COL1, 4.0), (HEAD2 + .55, COL2, 3.7)):
        for k in range(8):                          # radial beams and a ring beam over the inner columns
            bar(at(k, r * T, r, y0), at(k, d * T, d, y0), .24, .34, GREEN, 'bs')
            bar(at(k, -r * T, r, y0), at(k, r * T, r, y0), .24, .4, GREEN_D, 'bs')
            for j in (1, 2):
                q = r + (d - r) * j / 3
                bar(at(k, -q * T, q, y0), at(k, q * T, q, y0), .12, .14, RED_D, 'bs')
    for k in range(8):
        p = at(k, 4.0 * T, 4.0, 0)
        timber_column(p, FL1, HEAD1 + .12, .2, n=8)
        p = at(k, 3.7 * T, 3.7, 0)
        timber_column(p, FL2, HEAD2 + .17, .18, stone=False, n=8)


def benches_and_lamps():
    for k in (0, 1, 3, 4):
        panel(k, -1.3, 1.3, 5.6, 6.0, FL1 + .4, FL1 + .47, WOOD, True)
        for s in (-1., 1.): panel(k, s - .06, s + .06, 5.64, 5.96, FL1 + .02, FL1 + .4, BRONZE, True)
    for k in range(8):
        for d, y in ((5.3, HEAD1 + .5), (4.9, HEAD2 + .55))[:1 + k % 2]:
            p = at(k, 0, d, 0)
            gp.box(ORIGIN, p[0] - .015, p[0] + .015, p[2] - .015, p[2] + .015, y - .4, y, BRONZE, top=False)
            gp._lathe(ORIGIN, p[0], p[2], [(y - .46, .22), (y - .36, .1)], 6, BRONZE, smooth=False)
            gp._lathe(ORIGIN, p[0], p[2], [(y - .82, .11), (y - .78, .15)], 6, BRONZE, smooth=False, cap_top=False)
            r = [[(p[0] + .14 * math.cos(i * math.pi / 3), h, p[2] + .14 * math.sin(i * math.pi / 3)) for i in range(6)] for h in (y - .78, y - .46)]
            for i in range(6):
                j = (i + 1) % 6; a = (i + .5) * math.pi / 3
                gp.GLOW.poly([r[0][i], r[0][j], r[1][j], r[1][i]], 0xe8d8b4, None, (math.cos(a), 0, math.sin(a)))
            gp.GLOW.poly(r[0], 0xe8d8b4, None, (0, -1, 0))
    for k in (1, 3):                                # telescopes at the railing of the lookout
        p = at(k, 0, 5.6, 0)
        gp._lathe(ORIGIN, p[0], p[2], [(FL2, .2), (FL2 + .05, .2), (FL2 + .08, .06), (FL2 + 1.05, .05)], 8, 0x59605f)
        bar(at(k, 0, 5.35, FL2 + 1.25), at(k, 0, 5.95, FL2 + 1.3), .17, .2, 0x59605f, 'tbse')


def build(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    reset()
    gp.C_FINIAL_GOLD = 0x6d6552
    base()
    stone_balustrade()
    north_steps()
    s1 = storey(COL1, FL1, HEAD1, 0)
    tiled_roof(8.75, 6.3, 6.42, 7.72, .3, 2, COL1 + .1, s1 + .06)
    s2 = storey(COL2, FL2, HEAD2, 0)
    tiled_roof(8.6, .28, 11.62, 16.7, .5, 5, COL2 + .1, s2 + .06)
    gp.finial_jeolbyeongtong(gp.Frame(CX, CZ, 0), 0, 0, 16.62, 1.18)
    ceilings()
    stair()
    upper_railing()
    benches_and_lamps()
    tex = lambda n: gp.load_canonical_tex(n, None)[0]
    write_glb([gp.make_obj('palace_atlas', gp.ATL, gp.material('Palace_Atlas', tex('palace-atlas'), .78)),
               gp.make_obj('palace_giwa', gp.GIWA, gp.material('Palace_Giwa', tex('palace-giwa'), .72)),
               gp.make_obj('palace_glow', gp.GLOW, gp.material('Night_Emissive', None, .3, emissive=None if os.environ.get('DAY') else gp.C_GLOW))], out)


if __name__ == '__main__':
    export_hero(build, 'palace-bugak-palgakjeong')
