"""Hongneung, the west-facing imperial tomb of the Hongyureung site in Namyangju.

Run node scripts/regional-landmarks/build-bespoke.mjs tomb-namyangju-hongyureung.
Metres. Blender -Y is the front of the rectangular hall and looks down the
approach. Roof and terrace sizes, the places of the stone figures, the wide path
and the court behind the hall were read off a satellite picture; the bay count
(five by four) and the order of the stone animals come from published
descriptions. Heights, timber sizes, the red gate, the mound and all stone masses
are estimates.
The timber hall helpers here are shared by the other Gyeonggi tomb and house.
"""
from math import cos, hypot, pi, sin
from pathlib import Path
from random import Random
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Finish, rect

HEROES = Path(__file__).resolve().parents[2] / 'public/models/heroes'
RED, GREEN, OCHRE = '7c3529', '3f6e5c', 'b0703a'
TILE, TILE_LIT, PLASTER = '3f4448', '565c60', 'cfcabd'
GRANITE, GRANITE_DARK, PAVING = 'b3aca0', '8f897f', '9c978c'
random = Random(1897)


def shade(color, spread=.07):
    k = 1 + random.uniform(-spread, spread)
    return bytes(min(255, round(c*k)) for c in bytes.fromhex(color)).hex()


class Kit(Finish):
    """A finish whose parts can be written in a moved and turned frame."""
    frame = (0, 0, 0, 1, 0)

    def face(self, color, points):
        x0, y0, z0, c, s = Kit.frame
        super().face(color, [(x0+x*c-y*s, y0+x*s+y*c, z0+z) for x, y, z in points])


def at(x=0, y=0, z=0, turn=0):
    Kit.frame = (x, y, z, cos(turn), sin(turn))


def tube(mat, color, path, radii, sides=8, caps=True):
    """Stacked rings along z. Each path item is x, y, z and radii gives rx, ry."""
    rings = [[(x+rx*cos(2*pi*i/sides), y+ry*sin(2*pi*i/sides), z) for i in range(sides)]
             for (x, y, z), (rx, ry) in zip(path, radii)]
    for a, b in zip(rings, rings[1:]):
        for i in range(sides):
            j = (i+1) % sides
            mat.face(color, [a[i], a[j], b[j], b[i]])
    if caps:
        mat.face(color, rings[-1])


def blob(mat, color, x, y, z, rx, ry, rz, sides=7, rows=4):
    ts = [-.5*pi+pi*i/rows for i in range(rows+1)]
    rings = [[(x+rx*cos(t)*cos(2*pi*i/sides), y+ry*cos(t)*sin(2*pi*i/sides), z+rz*sin(t))
              for i in range(sides)] for t in ts]
    for k, (a, b) in enumerate(zip(rings, rings[1:])):
        for i in range(sides):
            j = (i+1) % sides
            quad = [a[i], a[j], b[j], b[i]]
            mat.face(color, quad[1:] if k == 0 else quad[:3] if k == rows-1 else quad)


def mix(quad, u, v):
    """Point inside a four cornered field, u along its first edge and v across."""
    a, b, c, d = quad
    return tuple((p*(1-u)+q*u)*(1-v)+(s*(1-u)+r*u)*v for p, q, r, s in zip(a, b, c, d))


def bar(mat, color, path, width, height):
    """Beam with a flat underside running along points in any direction."""
    for p, q in zip(path, path[1:]):
        d = hypot(q[0]-p[0], q[1]-p[1]) or 1
        nx, ny = -(q[1]-p[1])/d*width/2, (q[0]-p[0])/d*width/2
        a, b, c, e = [(r[0]+k*nx, r[1]+k*ny, r[2]) for r, k in ((p, -1), (q, -1), (q, 1), (p, 1))]
        up = [(x, y, z+height) for x, y, z in (a, b, c, e)]
        mat.face(color, up)
        mat.face(color, [a, b, up[1], up[0]])
        mat.face(color, [c, e, up[3], up[2]])
    for (x, y, z), (x2, y2, _), flip in ((path[0], path[1], 1), (path[-1], path[-2], 1)):
        d = hypot(x2-x, y2-y) or 1
        nx, ny = (y2-y)/d*width/2, -(x2-x)/d*width/2
        mat.face(color, [(x-nx, y-ny, z), (x+nx, y+ny, z), (x+nx, y+ny, z+height),
                         (x-nx, y-ny, z+height)][::flip*-1])


def roof(mat, W, D, eave, rise, gable=1.6, lift=.45, rib=.42, ridge=.42, mortar=PLASTER,
         board=RED, rows=6, rafters=True, soffit=GREEN, rafter=OCHRE, split=1):
    """Tiled roof W along the ridge and D across. gable is how far the hipped end runs in;
    0 gives a plain gable roof with windboards on both ends. split cuts each tile field of
    the -Y slope into smaller cells, so that a field half under another roof keeps its open part."""
    half, side = D/2, W/2
    stations = sorted({round(half*i/rows, 4) for i in range(rows+1)} | {gable})

    def h(t, u):
        """Height at distance t in from the eave, u from -1 to 1 along it."""
        s = t/half
        return eave + rise*(.72*s+.28*s*s*(1.6-.6*s)) + lift*abs(u)**3.2*max(0, 1-t/half)

    def reach(t):
        return side-min(t, gable)

    for f in (-1, 1):
        def main(x, t, up=0):
            return (x*-f, f*(half-t), h(t, x/reach(t))+up)
        cols = max(8, round(W/1.7))
        for a, b in zip(stations, stations[1:]):
            for i in range(cols):
                u, v = 2*i/cols-1, 2*(i+1)/cols-1
                q = [main(u*reach(a), a), main(v*reach(a), a), main(v*reach(b), b), main(u*reach(b), b)]
                color = shade(TILE)
                n = split if f < 0 else 1
                for j in range(n*n):
                    mat.face(color, [mix(q, (j % n+m)/n, (j//n+k)/n) for m, k in ((0, 0), (1, 0), (1, 1), (0, 1))])
        for i in range(cols):
            u, v = (2*i/cols-1)*side, (2*(i+1)/cols-1)*side
            p, q = main(u, 0), main(v, 0)
            mat.face('6e5a48', [(*p[:2], p[2]-.2), (*q[:2], q[2]-.2), q, p])
            inner = [(x*(side-1.3)/side, f*(half-1.35), eave+.02) for x in (q[0], p[0])]
            mat.face(soffit, [(*q[:2], q[2]-.2), (*p[:2], p[2]-.2), inner[1], inner[0]])
        n = max(2, round(2*side/rib))
        for i in range(1, n):
            x = -side+2*side*i/n
            # Rows stop at the hip line near the corners.
            stop = side-abs(x)
            stop = half if stop >= gable else stop
            ts = [0]+[t for t in stations if .2 < t < stop-.2]+[stop]
            for a, b in zip(ts, ts[1:]):
                w = .085
                l0, r0, m0 = main(x-w, a, .0), main(x+w, a, .0), main(x, a, .1)
                l1, r1, m1 = main(x-w, b, .0), main(x+w, b, .0), main(x, b, .1)
                mat.face(TILE_LIT, [l0, m0, m1, l1])
                mat.face(TILE, [m0, r0, r1, m1])
                if not a:
                    mat.face('6b7174', [l0, r0, m0])
            if rafters:
                p = main(x, .06)
                y = f*(half-1.2)
                bar(mat, rafter, [(p[0], p[1], p[2]-.33), (p[0], y, eave-.1)], .12, .12)
    for f in (-1, 1):
        gx = f*(side-gable)
        if gable:
            def end(y, t, up=0):
                return (f*(side-t), y*f, h(t, y/(half-t))+up)
            low = [t for t in stations if t <= gable]
            cols = max(4, round(D/1.4))
            for a, b in zip(low, low[1:]):
                for i in range(cols):
                    u, v = 2*i/cols-1, 2*(i+1)/cols-1
                    mat.face(shade(TILE), [end(u*(half-a), a), end(v*(half-a), a),
                                           end(v*(half-b), b), end(u*(half-b), b)])
            for i in range(cols):
                p, q = end((2*i/cols-1)*half, 0), end((2*(i+1)/cols-1)*half, 0)
                mat.face('6e5a48', [(*p[:2], p[2]-.2), (*q[:2], q[2]-.2), q, p])
                inner = [(f*(side-1.35), y*(half-1.3)/half, eave+.02) for y in (q[1], p[1])]
                mat.face(soffit, [(*q[:2], q[2]-.2), (*p[:2], p[2]-.2), inner[1], inner[0]])
            n = max(2, round(D/rib))
            for i in range(1, n):
                y = -half+D*i/n
                stop = min(gable, half-abs(y))
                ts = [0]+[t for t in low if .2 < t < stop-.2]+[stop]
                for a, b in zip(ts, ts[1:]):
                    l0, r0, m0 = end(y-.085, a), end(y+.085, a), end(y, a, .1)
                    l1, r1, m1 = end(y-.085, b), end(y+.085, b), end(y, b, .1)
                    mat.face(TILE_LIT, [l0, m0, m1, l1])
                    mat.face(TILE, [m0, r0, r1, m1])
                    if not a:
                        mat.face('6b7174', [l0, r0, m0])
                if rafters:
                    p = end(y, .06)
                    bar(mat, rafter, [(p[0], p[1], p[2]-.33), (f*(side-1.2), p[1], eave-.1)], .12, .12)
            for g in (-1, 1):
                hip = [(f*(side-t), g*(half-t), h(t, 1)) for t in low]
                bar(mat, mortar, hip, .3, .3)
                bar(mat, TILE, [(x, y, z+.3) for x, y, z in hip], .34, .1)
        # Boarded gable and the ridge running down its edge.
        upper = [t for t in stations if t >= gable]
        x = gx - (f*.35 if gable else f*.05)
        if gable:
            # Tiled ledge between the hip and the boards set back above it.
            w, z0 = half-gable, h(gable, 0)
            ledge = [(gx, -w, z0), (gx, w, z0), (x-f*.02, w, z0), (x-f*.02, -w, z0)]
            mat.face(TILE, ledge if f > 0 else ledge[::-1])
        for g in (-1, 1):
            for a, b in zip(upper, upper[1:]):
                ya, yb = g*(half-a), g*(half-b)
                # Windboards on a plain gable stop below the eave line.
                low_a, low_b = ((h(gable, 0)-.1,)*2 if gable else
                                (eave-.75+.25*abs(ya)/half, eave-.75+.25*abs(yb)/half))
                quad = [(x, ya, low_a), (x, yb, low_b), (x, yb, h(b, 1)-.05), (x, ya, h(a, 1)-.05)]
                mat.face(shade(board, .1), quad if f*g < 0 else quad[::-1])
                if gable:
                    # Underside of the roof where it runs past the boards.
                    lip = [(gx, ya, h(a, 1)-.04), (gx, yb, h(b, 1)-.04), (x, yb, h(b, 1)-.04), (x, ya, h(a, 1)-.04)]
                    mat.face(board, lip if f*g > 0 else lip[::-1])
                else:
                    back = [(x-f*.12, *p[1:]) for p in quad]
                    mat.face(board, back[::-1] if f*g < 0 else back)
            verge = [(gx-f*.12, g*(half-t), h(t, 1)-.02) for t in upper]
            bar(mat, mortar, verge, .34, .26)
            bar(mat, TILE, [(p[0], p[1], p[2]+.26) for p in verge], .38, .1)
    top = h(half, 0)
    k = side-gable
    line = [(k*u, 0, top-.3+.2*abs(u)**3) for u in (-1, -.7, -.35, 0, .35, .7, 1)]
    bar(mat, mortar, line, .36, ridge+.25)
    bar(mat, TILE, [(x, y, z+ridge+.25) for x, y, z in line], .44, .12)
    return top+ridge


def post(wood, stone, x, y, z, top, r=.2, base=True, color=RED, sides=8):
    if base:
        stone.box(GRANITE, x, y, r*3, r*3, z-.05, z+.14)
        z += .14
    tube(wood, color, [(x, y, z), (x, y, top)], [(r, r), (r*.92, r*.92)], sides, False)


def door(wood, paper, p, q, z, top, leaves=2, frame=GREEN, lattice=4, sill=.62, panel=OCHRE):
    """Lattice leaves over a boarded lower panel, facing right of the line p to q."""
    from gen_hero_gangneung_skybay import Bay
    bay = Bay(p, q)
    w = bay.width/leaves
    bay.panel(wood, frame, 0, bay.width, z, top)
    for i in range(leaves):
        a = w*i+.07
        bay.panel(wood, shade(panel), a, w-.14, z+.1, z+sill, .025)
        bay.panel(paper, 'c9bfa6', a, w-.14, z+sill+.1, top-.1, .025)
        for j in range(1, lattice):
            bay.panel(wood, frame, a+(w-.14)*j/lattice-.02, .04, z+sill+.1, top-.1, .05)
        rows = max(2, round((top-z-sill)/.42))
        for j in range(1, rows):
            t = z+sill+.1+(top-z-sill-.2)*j/rows
            bay.panel(wood, frame, a, w-.14, t-.02, t+.02, .05)


def terrace(stone, x, y, w, d, base, top, course=1.4, paving=PAVING, cell=1.5):
    """Ashlar edge with a slightly wider capstone and a paved deck."""
    from gen_hero_gangneung_skybay import Bay
    plan = rect(x, y, w, d)
    for a, b in zip(plan, plan[1:]+plan[:1]):
        bay = Bay(a, b)
        n = max(1, round(bay.width/course))
        rows = max(1, round((top-.2-max(base, -.4))/.42))
        for r in range(rows):
            lo = max(base, -.4)+(top-.2-max(base, -.4))*r/rows
            hi = max(base, -.4)+(top-.2-max(base, -.4))*(r+1)/rows
            for i in range(n):
                bay.panel(stone, shade(GRANITE_DARK, .12), bay.width*i/n, bay.width/n,
                          lo if r else base, hi)
    stone.box(GRANITE, x, y, w+.16, d+.16, top-.2, top)
    nx, ny = max(1, round(w/cell)), max(1, round(d/cell))
    for i in range(nx):
        for j in range(ny):
            px, py = x-w/2+(i+.5)*w/nx, y-d/2+(j+.5)*d/ny
            stone.face(shade(paving, .06), [(*p, top+.012) for p in rect(px, py, w/nx-.03, d/ny-.03)])


def steps(stone, x, y, w, top, bottom, run=.34):
    """Flight descending toward -Y from the edge at y."""
    n = max(1, round((top-bottom)/.17))
    drop = (top-bottom)/(n+1)

    def block(color, x0, x1, i, z, sides):
        """Tread i with its top and front, and both flanks when they show."""
        c, d, lo = y-run*(i+1), y-run*i, bottom-1
        stone.face(color, [(x0, c, z), (x1, c, z), (x1, d, z), (x0, d, z)])
        stone.face(color, [(x0, c, lo), (x1, c, lo), (x1, c, z), (x0, c, z)])
        if sides:
            stone.face(color, [(x0, d, lo), (x0, c, lo), (x0, c, z), (x0, d, z)])
            stone.face(color, [(x1, c, lo), (x1, d, lo), (x1, d, z), (x1, c, z)])

    for i in range(n):
        block(shade(GRANITE), x-w/2-.04, x+w/2+.04, i, top-(i+1)*drop, False)
        for s in (-1, 1):
            px = x+s*(w/2+.16)
            block(GRANITE_DARK, px-.14, px+.14, i, top-(i+.5)*drop+.1, True)


def red_gate(wood, stone, span=4.4, height=8.6):
    """Hongsalmun: two round posts, two ties and a comb of arrows."""
    for s in (-1, 1):
        stone.box(GRANITE, s*span/2, 0, .85, .85, -1.6, .55)
        tube(wood, '94372a', [(s*span/2, 0, .5), (s*span/2, 0, height-.35), (s*span/2, 0, height)],
             [(.23, .23), (.19, .19), (.05, .05)], 10)
    lo, hi = height-1.95, height-1.0
    for z in (lo, hi):
        wood.box('94372a', 0, 0, span+1.1, .15, z, z+.17)
    for i in range(11):
        x = (i-5)*span/11.5
        wood.box('9b3d2e', x, 0, .075, .075, lo-.35, hi+.62)
        tube(wood, '9b3d2e', [(x, 0, hi+.62), (x, 0, hi+.9)], [(.075, .075), (.005, .005)], 4, False)
    # Plain disc and three prongs in the middle.
    pts = [(.42*cos(2*pi*i/14), .42*sin(2*pi*i/14)) for i in range(14)]
    for f in (-1, 1):
        ring = [(x, f*.12, (lo+hi)/2+.1+z) for x, z in pts]
        wood.face('8c3428' if f < 0 else '3e5570', ring if f < 0 else ring[::-1])
    for x in (-.26, 0, .26):
        wood.box('9b3d2e', x, 0, .08, .08, hi, hi+(1.35 if x == 0 else 1.05))


def finish(name, *materials):
    for m in materials:
        m.build()
    path = HEROES / f'{name}.glb'
    bpy.ops.export_scene.gltf(filepath=str(path), export_format='GLB', export_yup=True,
                              export_texcoords=False, export_animations=False,
                              export_vertex_color='MATERIAL')


def start(light=(.3, .22, .12)):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = 'METRIC'
    return (Kit('Timber and tile', .82, 0), Kit('Granite', .9, 0),
            Kit('Paper door glow', .8, 0, light))


PAVILION = (29.2, 1.0, .1)


def hall(wood, stone, paper):
    """Five by four bays under one hip and gable roof on a stone terrace."""
    deck = 2.0
    terrace(stone, 0, 0, 24.6, 19.6, -2.2, deck, 2.4, cell=3)
    # Broad lower terrace in front, with steps on three sides.
    terrace(stone, -.7, -17.5, 21.2, 15.4, -3, 1.1, 2.6, cell=2.4)
    steps(stone, 0, -9.8, 5.2, deck, 1.1)
    for s in (-1, 1):
        steps(stone, s*8.2, -9.8, 1.9, deck, 1.1)
        steps(stone, s*5.4-.7, -25.2, 1.6, 1.1, -.1)
    steps(stone, -.7, -25.2, 4.6, 1.1, -.1)
    # Bays, the middle one widest.
    xs, ys = [-9.2, -5.7, -2.1, 2.1, 5.7, 9.2], [-7.2, -3.6, 0, 3.6, 7.2]
    stone.box(GRANITE, 0, 0, 20.2, 16.2, deck, deck+.3)
    z, top = deck+.3, 6.5
    for x in xs:
        for y in ys:
            if abs(x) > 9 or abs(y) > 5:
                post(wood, stone, x, y, z, top, .25)
                wood.box(GREEN, x, y, .75, .75, top-.25, top)
                wood.box(OCHRE, x, y, 1.15, 1.15, top, top+.2)
    walls = [((a, -7.2), (b, -7.2)) for a, b in zip(xs, xs[1:])] + [((9.2, a), (9.2, b)) for a, b in zip(ys, ys[1:])]
    walls += [((b, 7.2), (a, 7.2)) for a, b in zip(xs, xs[1:])] + [((-9.2, b), (-9.2, a)) for a, b in zip(ys, ys[1:])]
    for i, (p, q) in enumerate(walls):
        if i < 5:
            door(wood, paper, p, q, z, top-.95, 4 if i in (1, 2, 3) else 2)
        elif i in (5, 6, 14, 17):
            door(wood, paper, p, q, z, top-.95, 2)
        else:
            # Fire wall of dressed stone below pale plaster at the back.
            from gen_hero_gangneung_skybay import Bay
            bay = Bay(p, q)
            for r in range(4):
                for c in range(5):
                    bay.panel(stone, shade('a29686', .1), bay.width*c/5, bay.width/5, z+.42*r, z+.42*(r+1), .06)
            bay.panel(stone, 'c4b9a4', 0, bay.width, z+1.68, top-.95)
    for s in (-1, 1):
        for lo, hi, c, d in ((top-.95, top-.6, RED, .24), (top-.55, top-.1, GREEN, .3)):
            wood.box(c, 0, s*7.2, 18.4, d, lo, hi)
            wood.box(c, s*9.2, 0, d, 14.4, lo, hi)
        # Painted band and bracket blocks between the columns.
        wood.box(OCHRE, 0, s*7.22, 18.8, .34, top-.1, top+.12)
        wood.box(OCHRE, s*9.22, 0, .34, 14.8, top-.1, top+.12)
        for i in range(15):
            x = -9.2+18.4*i/14
            wood.box(GREEN if i % 2 else '8a4a35', x, s*7.4, .56, .95, top+.12, top+.62)
        for i in range(11):
            y = -7+1.4*i
            wood.box(GREEN if i % 2 else '8a4a35', s*9.4, y, .95, .56, top+.12, top+.62)
    peak = roof(wood, 23.4, 19.2, top+.62, 4.9, 3.6, .7, 1.1, .6, rows=4)
    ridge = peak-.6
    for s in (-1, 1):
        # Plain ridge end blocks and small figures reduced to pegs.
        wood.box(TILE_LIT, s*7.95, 0, .75, .5, ridge+.3, ridge+1.4)
        wood.box(TILE, s*7.7, 0, .35, .4, ridge+1.4, ridge+1.7)
        for g in (-1, 1):
            for k in range(3):
                t = .5+.45*k
                wood.box(TILE_LIT, s*(11.7-t), g*(9.6-t), .17, .17, top+1.25+.33*t, top+1.85+.33*t)
    return ridge+1.7


def pavilion(wood, stone, paper):
    """Stele pavilion, three bays square, with slatted walls."""
    terrace(stone, 0, 0, 9.4, 9.4, -1.8, .9, 2.4, cell=2.4)
    steps(stone, 0, -4.7, 2.2, .9, .2)
    xs = (-3.1, -1.1, 1.1, 3.1)
    top = 4.1
    for x in xs:
        for y in xs:
            if abs(x) > 3 or abs(y) > 3:
                post(wood, stone, x, y, .9, top, .18, sides=6)
    for k in range(4):
        at(*PAVILION, turn=k*pi/2)
        wood.box(GREEN, 0, -3.1, 6.2, .22, top-.45, top+.05)
        wood.box(RED, 0, -3.1, 6.2, .18, .95, 1.6)
        for i in range(11):
            wood.box(RED, -3+.6*i, -3.1, .16, .1, 1.6, top-.45)
        wood.box(OCHRE, 0, -3.12, 6.5, .3, top+.05, top+.3)
    at(*PAVILION)
    # The stele itself, seen between the slats.
    stone.box(GRANITE_DARK, 0, 0, 1.9, 1.2, .9, 1.7)
    stone.box('6b6862', 0, 0, 1.05, .4, 1.7, 3.5)
    at(*PAVILION, turn=pi/2)
    roof(wood, 10.6, 10.6, top+.3, 2.8, 2.6, .45, 1.1, .4, rows=3)
    at()


def animal(stone, kind, x, y, z, side):
    """Simple standing or seated mass on a two step base, facing the path."""
    at(x, y, z, turn=pi/2 if side > 0 else -pi/2)
    c = shade('b9b3a6', .05)
    # In this frame the beast looks toward +Y, across the path.
    stone.box(GRANITE_DARK, 0, 0, 1.7, 3.1, -1.8, .3)
    stone.box(GRANITE, 0, 0, 1.45, 2.8, .3, .62)
    z = .62
    size = {'qilin': (.42, 1.0, .45, 1.35), 'elephant': (.62, 1.1, .62, 1.35), 'camel': (.45, 1.05, .45, 1.4),
            'horse': (.4, 1.0, .42, 1.25)}.get(kind)
    if size:
        rx, ry, rz, h = size
        blob(stone, c, 0, 0, z+h, rx, ry, rz, 7)
        leg = .2 if kind == 'elephant' else .13
        for a in (-1, 1):
            for b in (-1, 1):
                tube(stone, c, [(a*rx*.6, b*ry*.68, z), (a*rx*.6, b*ry*.68, z+h)], [(leg*1.15, leg*1.15), (leg*1.3, leg*1.3)], 5, False)
        # The space under the belly stays filled, as carved from one block.
        stone.box(shade(GRANITE_DARK), 0, 0, rx*.9, ry*1.1, z, z+h-.25)
    if kind == 'elephant':
        blob(stone, c, 0, 1.25, z+1.65, .42, .45, .48)
        tube(stone, c, [(0, 1.72, z+.1), (0, 1.7, z+.8), (0, 1.55, z+1.6)], [(.1, .1), (.13, .13), (.2, .2)], 5)
        for a in (-1, 1):
            blob(stone, c, a*.48, 1.02, z+1.6, .07, .3, .42, 5, 3)
            tube(stone, 'c9c3b5', [(a*.2, 1.75, z+1.05), (a*.17, 1.6, z+1.4)], [(.03, .03), (.06, .06)], 5)
    elif kind == 'camel':
        for y in (-.4, .35):
            blob(stone, c, 0, y, z+1.85, .24, .3, .35, 5, 3)
        tube(stone, c, [(0, .85, z+1.4), (0, 1.25, z+1.65), (0, 1.3, z+2.2)], [(.24, .24), (.17, .2), (.14, .16)], 5)
        blob(stone, c, 0, 1.45, z+2.28, .16, .36, .2, 5, 3)
    elif kind in ('horse', 'qilin'):
        tube(stone, c, [(0, .75, z+h), (0, 1.05, z+1.8), (0, 1.12, z+2.1)], [(.3, .36), (.2, .27), (.14, .18)], 5)
        blob(stone, c, 0, 1.33, z+2.08, .16, .38, .2, 5, 3)
        if kind == 'qilin':
            tube(stone, c, [(0, 1.15, z+2.2), (0, 1.1, z+2.55)], [(.07, .07), (.02, .02)], 5)
        blob(stone, c, 0, -1.05, z+1.0, .13, .14, .42, 5, 3)
    elif size is None:
        blob(stone, c, 0, -.3, z+.62, .5, .7, .62)
        tube(stone, c, [(0, .35, z), (0, .3, z+.8), (0, .35, z+1.4)], [(.42, .3), (.42, .4), (.3, .3)], 8)
        blob(stone, c, 0, .5, z+1.6, .43, .46, .43)
        blob(stone, c, 0, .92, z+1.5, .24, .2, .2, 5, 3)
        if kind == 'lion':
            blob(stone, shade(GRANITE_DARK), 0, .28, z+1.6, .54, .28, .52)


def official(stone, x, y, z, side, soldier):
    at(x, y, z, turn=pi/2 if side > 0 else -pi/2)
    c = shade('bdb7aa', .04)
    stone.box(GRANITE_DARK, 0, 0, 1.5, 1.4, -1.8, .45)
    tube(stone, c, [(0, 0, .45), (0, 0, 1.6), (0, 0, 2.75), (0, 0, 3.05)],
         [(.56, .46), (.5, .42), (.55, .4), (.2, .2)], 8)
    blob(stone, c, 0, .04, 3.32, .25, .27, .32)
    if soldier:
        tube(stone, c, [(0, 0, 3.4), (0, 0, 3.62), (0, 0, 4.0)], [(.36, .36), (.24, .24), (.03, .03)], 8)
        stone.box(GRANITE_DARK, 0, .5, .12, .12, .5, 2.2)
    else:
        stone.box(c, 0, -.02, .5, .46, 3.45, 3.85)
        stone.box(c, 0, .45, .16, .14, 1.9, 2.75)


def build(wood, stone, paper):
    from joseon_precinct_kit import Site, gate, lanes
    from joseon_tomb_kit import Ground, solid_at, walk
    ground = Ground(-30, -100, [
        [-7, -6.5, -5.1, -3.7, -1.9, 0, 2.1, 4.1], [-5.4, -5.2, -3.4, -2, 0, 2.2, 4.3, 5.9],
        [-3.8, -2.6, -1.5, 0.1, 2, 4.6, 6.9, 8.4], [-2.2, -0.9, 0.3, 2.1, 4.3, 6.7, 9.1, 10.3],
        [-1.1, 0.7, 1.9, 3.9, 6, 7.8, 9.8, 10.9], [0.7, 1.4, 2.7, 4.5, 6.4, 7.5, 9, 10.2],
        [0.4, 1.1, 2.2, 3.6, 4.9, 6.1, 7.4, 8.4], [-0.2, 0, 0.9, 2, 3.2, 4.4, 5.6, 6.4],
        [-0.3, -0.1, 0.3, 1.1, 2.2, 3, 3.9, 4.5], [0.3, 0.6, 0.7, 0.6, 0.9, 1.4, 1.9, 2.4],
        [0.6, 0.7, 0.6, 0, -0.3, -0.1, 0.7, 1.2], [1.3, 0.8, 0.7, 0.4, 0, -0.1, 0.5, 0.8],
        [2.6, 1.5, 1.1, 1.2, 1.1, 0.7, 0.6, 0.6], [3.7, 2.5, 1.8, 2, 2.3, 1.8, 1.3, 1],
        [4.6, 3.5, 2.6, 2.7, 3.3, 3.4, 2.9, 2.2], [5.6, 4.8, 4.1, 3.8, 4.5, 5.3, 4.9, 3.8],
        [7.3, 6.7, 6.1, 5.5, 5.7, 6.5, 6.6, 5.1], [9.1, 8.6, 8, 7.3, 7, 7.4, 7.4, 6],
        [10.3, 10, 9.7, 9.2, 8.6, 8.4, 7.8, 6.4], [11.3, 11.4, 11.6, 11.1, 10.3, 9.5, 8.2, 6.6],
        [12.8, 13.3, 13.7, 13.2, 12.1, 10.7, 9, 7.1]])
    hall(wood, stone, paper)
    solid_at(-9.4, 9.4, -7.4, 7.4, 12)
    walk(rect(0, 0, 24.6, 19.6), 2)
    walk(rect(-.7, -17.5, 21.2, 15.4), 1.1)
    for x, y, w, top, low in ((0, -9.8, 5.2, 2, 1.1), (-8.2, -9.8, 1.9, 2, 1.1), (8.2, -9.8, 1.9, 2, 1.1),
                              (-.7, -25.2, 4.6, 1.1, -.1), (-6.1, -25.2, 1.6, 1.1, -.1), (4.7, -25.2, 1.6, 1.1, -.1)):
        run = .34*max(1, round((top-low)/.17))
        walk(rect(x, y-run/2, w, run), top, (top-low)/run, y)
    at(*PAVILION)
    pavilion(wood, stone, paper)
    x, y, z = PAVILION
    solid_at(x-3.2, x+3.2, y-3.2, y+3.2, z+7)
    walk(rect(x, y, 9.4, 9.4), z+.9)
    # Raised middle lane between two lower ones.
    lanes(stone, ground, -92, -27.6, ((-3.0, 2.1, .08, PAVING), (-.6, 2.6, .22, PAVING), (1.8, 2.1, .08, PAVING)))
    row = ['civil', 'armed', 'qilin', 'elephant', 'lion', 'haetae', 'camel', 'horse', 'horse']
    for s in (-1, 1):
        x = s*10.3
        for i, kind in enumerate(row):
            y = -29.4-4.9*i
            if i < 2:
                official(stone, x, y, ground(x, y), s, kind == 'armed')
                solid_at(x-.75, x+.75, y-.75, y+.75, ground(x, y)+3.6)
            else:
                animal(stone, kind, x, y, ground(x, y), s)
                solid_at(x-1.55, x+1.55, y-.85, y+.85, ground(x, y)+2.8)
    gate(wood, stone, ground, -.6, -93.4, 5.6, 8.6)
    # The burial court on the knoll behind the hall.
    wall = [(-13.1, 64), (-13.1, 76), (-11.4, 80.4), (-7.6, 83), (5.4, 83), (9.2, 80.4), (11, 76), (11, 64)]
    court = Site(ground, -1, 73, 5.2, wall, 19, edges=(9.8,), slope=.08, rise=(7, .2))
    court.build(stone)
    court.screen(stone, 5.0)
    court.mound(stone, 3.0, 20, 1.4, 4.7)
    court.railing(stone, 6.4, h=1.6)
    court.enclosure(stone, wood, h=2.0)
    court.table(stone, 0, -8.2, 3.0, 1.8)
    for s in (-1, 1):
        court.pillar(stone, s*8.4, -7.6, 3.0)
    court.lantern(stone, 0, -12.0, 1.1)


if __name__ == '__main__':
    # The kit draws with the imported copy of this module, so build with that one too.
    import gen_hero_tomb_namyangju_hongyureung as tomb
    from joseon_tomb_kit import make
    make('tomb-namyangju-hongyureung', tomb.build)
