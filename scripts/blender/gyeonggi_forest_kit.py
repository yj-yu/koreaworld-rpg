"""Parts shared by the arboretum, forest lodge, viewing deck and observatory
models of Gyeonggi: hipped and gabled roofs, framed windows, railings, stairs.

Metres, Blender X east or along the front, -Y the front, Z up.
"""
from math import hypot
from pathlib import Path
from random import Random
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Bay, Finish, rect, solid
from gen_hero_tomb_namyangju_hongyureung import Kit, at, bar, blob, finish, tube

rng = Random(1987)


def tint(color, spread=.06):
    k = 1+rng.uniform(-spread, spread)
    return bytes(min(255, round(c*k)) for c in bytes.fromhex(color)).hex()


def finishes(light, walls='Walls and roof', panes='Glazing', lamp='Window and lamp glow'):
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = 'METRIC'
    return Kit(walls, .82, .02), Kit(panes, .28, .2), Kit(lamp, .45, .03, light)


def sides(x0, x1, y0, y1):
    """Front, right, back and left faces of a box."""
    p = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
    return [Bay(a, b) for a, b in zip(p, p[1:]+p[:1])]


def block(mat, color, x0, x1, y0, y1, lo, hi, bottom=False):
    solid(mat, color, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], lo, hi, bottom=bottom)


def courses(mat, color, bay, x0, x1, lo, hi, row=.9, length=1.8, depth=.02, spread=.05):
    """Stone or block facing with a slightly different tone for each piece."""
    rows = max(1, round((hi-lo)/row))
    for r in range(rows):
        n = max(1, round((x1-x0)/length))
        w = (x1-x0)/n
        cuts = [x0]+[x0+w*(i+(.5 if r % 2 else 1)) for i in range(n-(0 if r % 2 else 1))]+[x1]
        for a, b in zip(cuts, cuts[1:]):
            bay.panel(mat, tint(color, spread), a, b-a, lo+(hi-lo)*r/rows, lo+(hi-lo)*(r+1)/rows, depth)


def window(wall, pane, bay, x, w, lo, hi, tone='4f626b', frame='4a4a47', parts=2, rail=None,
           trim=.1, out=.09, sill=None):
    """Pane with a raised frame, upright bars and an optional cross bar and sill."""
    bay.panel(pane, [tone]*2+['2f3b42']*2, x, w, lo, hi, max(.03, out-.065))
    for a, b, c, d in [(x-trim, trim, lo-trim, hi+trim), (x+w, trim, lo-trim, hi+trim)]:
        bay.panel(wall, frame, a, b, c, d, out)
    for z in (lo-trim, hi):
        bay.panel(wall, frame, x, w, z, z+trim, out)
    for i in range(1, parts):
        bay.panel(wall, frame, x+w*i/parts-.03, .06, lo, hi, out-.02)
    if rail:
        bay.panel(wall, frame, x, w, rail-.03, rail+.03, out-.02)
    if sill:
        bay.ledge(wall, sill, x-.15, w+.3, lo-trim-.1, lo-trim, .22)


def hip(mat, color, x0, x1, y0, y1, eave, rise, over=1, seam=1.2, fascia='4b4a48', soffit='8d877c',
        thick=.32):
    """Hipped roof with standing seams. The ridge follows the longer side."""
    x0, x1, y0, y1 = x0-over, x1+over, y0-over, y1+over
    run = min(x1-x0, y1-y0)/2
    long_x = x1-x0 >= y1-y0
    cx, cy = (x0+x1)/2, (y0+y1)/2
    r0, r1 = ((x0+run, cy), (x1-run, cy)) if long_x else ((cx, y0+run), (cx, y1-run))
    top = eave+rise
    p = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
    ends = [(r0, r1), (r1, r1), (r1, r0), (r0, r0)] if long_x else [(r0, r0), (r0, r1), (r1, r1), (r1, r0)]
    for (a, b), (c, d) in zip(zip(p, p[1:]+p[:1]), ends):
        bay = Bay(a, b)
        pts = [(*a, eave), (*b, eave), (*d, top), (*c, top)]
        mat.face(tint(color, .04), pts if c != d else pts[:3])
        bay.panel(mat, fascia, 0, bay.width, eave-thick, eave, .01)
        n = max(2, round(bay.width/seam))
        for i in range(1, n):
            u = bay.width*i/n
            t = min(u, bay.width-u, run)/run
            foot, head = bay.at(u, eave+.05), bay.at(u, eave+.05+rise*t, -run*t)
            w = .06
            left = lambda q: (q[0]-bay.u.x*w, q[1]-bay.u.y*w, q[2])
            right = lambda q: (q[0]+bay.u.x*w, q[1]+bay.u.y*w, q[2])
            mat.face(tint('6a6864' if color < '7' else color, .05), [left(foot), right(foot), right(head), left(head)])
    mat.face(soffit, [(*q, eave-thick) for q in reversed(p)])
    if r0 != r1:
        bar(mat, fascia, [(*r0, top-.05), (*r1, top-.05)], .4, .22)
    return top


def gable(mat, color, x0, x1, y0, y1, eave, rise, over=.7, ends=.6, axis='x', seam=.9, thick=.25,
          fascia='5a4a3b', soffit='8a6f50', rib=True):
    """Two slopes with real thickness. axis names the ridge direction."""
    if axis == 'x':
        put = lambda u, v, z: (u, v, z)
        u0, u1, v0, v1 = x0-ends, x1+ends, y0, y1
    else:
        put = lambda u, v, z: (-v, u, z)
        u0, u1, v0, v1 = y0-ends, y1+ends, -x1, -x0
    mid, half = (v0+v1)/2, (v1-v0)/2
    drop = rise*over/half
    for s in (-1, 1):
        e, top, low = mid+s*(half+over), eave+rise, eave-drop
        quad = [(u0, e, low), (u1, e, low), (u1, mid, top), (u0, mid, top)]
        flip = 1 if s < 0 else -1
        mat.face(tint(color, .03), [put(*q) for q in quad][::flip])
        under = [(u, v, z-thick) for u, v, z in quad]
        mat.face(soffit, [put(*q) for q in under][::-flip])
        mat.face(fascia, [put(*q) for q in (under[0], under[1], quad[1], quad[0])][::flip])
        for k, u in ((1, u1), (-1, u0)):
            cap = [(u, e, low-thick), (u, mid, top-thick), (u, mid, top), (u, e, low)]
            mat.face(fascia, [put(*q) for q in cap][::-flip*k])
        n = round((u1-u0)/seam) if rib else 0
        for i in range(1, n):
            u = u0+(u1-u0)*i/n
            line = [(u-.035, e, low+.04), (u+.035, e, low+.04), (u+.035, mid, top+.04), (u-.035, mid, top+.04)]
            mat.face(tint(color, .1), [put(*q) for q in line][::flip])
    bar(mat, fascia, [put(u0, mid, eave+rise-.02), put(u1, mid, eave+rise-.02)], .3, .14)


def gable_end(mat, color, bay, eave, rise, depth=0):
    mat.face(color, [bay.at(0, eave, depth), bay.at(bay.width, eave, depth), bay.at(bay.width/2, eave+rise, depth)])


def fence(mat, path, height=1.1, gap=1.8, color='7d6348', top=None, rails=(.45, .8), size=.1):
    """Posts, a handrail and thinner rails along a line of x, y, z points."""
    for p, q in zip(path, path[1:]):
        d = hypot(q[0]-p[0], q[1]-p[1])
        n = max(1, round(d/gap))
        spot = [tuple(a+(b-a)*i/n for a, b in zip(p, q)) for i in range(n+1)]
        for x, y, z in spot[:-1] if q != path[-1] else spot:
            mat.box(tint(color), x, y, size, size, z, z+height)
        lift = lambda k: [(*r[:2], r[2]+k) for r in (p, q)]
        bar(mat, top or color, lift(height), size*1.3, .06)
        for k in rails:
            bar(mat, color, lift(height*k), size*.45, .05)


def planks(mat, color, x0, x1, y0, y1, z, board=.3, thick=.12, along='x'):
    """Deck of single boards over a dark underside."""
    block(mat, '4d4034', x0, x1, y0, y1, z-thick, z-.03, True)
    size = y1-y0 if along == 'x' else x1-x0
    n = max(1, round(size/board))
    for i in range(n):
        a, b = size*i/n+.012, size*(i+1)/n-.012
        r = (x0, x1, y0+a, y0+b) if along == 'x' else (x0+a, x0+b, y0, y1)
        mat.face(tint(color, .12), [(r[0], r[2], z), (r[1], r[2], z), (r[1], r[3], z), (r[0], r[3], z)])
    for bay in sides(x0, x1, y0, y1):
        bay.panel(mat, '6b5844', 0, bay.width, z-thick, z, .005)


def flight(mat, color, x, y, w, top, bottom, run=.32, base=None, rise=.17, way=-1):
    """Stairs running from y in the way direction. Solid when base is given."""
    n = max(1, round((top-bottom)/rise))
    y += way*.02
    for i in range(n):
        z = top-(i+1)*(top-bottom)/(n+1)
        if base is None:
            mat.box(tint(color), x, y+way*run*(i+.5), w, run, z-.08, z)
            continue
        # Each riser is its own face, so that none lies half behind the next step.
        near, far, tone = y+way*run*i, y+way*run*(i+1), tint(color)
        a, b = (x-w/2, x+w/2) if way < 0 else (x+w/2, x-w/2)
        up = top if i == 0 else z+(top-bottom)/(n+1)
        mat.face(tone, [(a, near, z), (b, near, z), (b, near, up), (a, near, up)])
        mat.face(tone, [(a, far, z), (b, far, z), (b, near, z), (a, near, z)])
        mat.face(tone, [(b, far, base), (b, near, base), (b, near, z), (b, far, z)])
        mat.face(tone, [(a, near, base), (a, far, base), (a, far, z), (a, near, z)])
        if i == n-1:
            mat.face(tone, [(a, far, base), (b, far, base), (b, far, z), (a, far, z)])
    return y+way*run*n
