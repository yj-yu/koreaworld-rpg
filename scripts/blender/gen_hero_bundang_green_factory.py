"""Green louvred office tower, Jeongja-dong, Bundang.

Run node scripts/regional-landmarks/build-bespoke.mjs bundang-green-factory
Metres, +X east, Blender -Y south. The outline and total height come from map
data. Storey datums, bay widths, lobby, roof and night lights are estimates.
"""
from math import cos, pi, sin
from pathlib import Path
from random import Random
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Bay, Finish, rect, solid

HEROES = Path(__file__).resolve().parents[2] / 'public/models/heroes'
W, D = 63.5, 39.8
BASE, LOBBY, DECK, TOP = -3, 13.2, 125.4, 134
GREENS = ['47704f', '557f56', '64905f', '7a9f68', '8dae79', '5a8768', '426650']


def shade(color, k):
    return bytes(min(255, round(v*k)) for v in bytes.fromhex(color)).hex()


def round_column(mat, color, x, y, r, lo, hi, n=10):
    ring = [(x+r*cos(2*pi*i/n), y+r*sin(2*pi*i/n)) for i in range(n)]
    for i in range(n):
        mat.wall(ring[i-1], ring[i], lo, hi, shade(color, .72), color)


def louvre_wall(fin, bay, floors, lo, hi, module, rng, m):
    """Glass outside, blades behind. Each blade bay stands at its own angle, so
    one side of the panel is lit and the other falls into shade."""
    glass, trim, glow = m
    n = round(bay.width/module)
    w, step = bay.width/n, (hi-lo)/floors
    lean = [rng.random() for _ in range(n)]
    for f in range(floors):
        z = lo+f*step
        bay.panel(trim, fin['belt'], 0, bay.width, z, z+.62, .05)
        left = 0
        for i in range(n):
            # Neighbouring blades follow the same sun control, with a few open.
            if not left:
                lit = rng.random() < .16
                left, clear = rng.randint(2, 6), rng.random() < fin['open']
                c = rng.choice(fin['clear'] if clear else fin['blades'])
            left -= 1
            if clear:
                a = b = c
            else:
                a, b = shade(c, .74+.2*lean[i]), shade(c, 1.08)
                if lean[i] > .5:
                    a, b = b, a
            (glow if lit else glass).face([a, b, shade(b, .9), shade(a, .9)],
                [bay.at(x, h, 0) for x, h in [(i*w, z+.62), (i*w+w, z+.62), (i*w+w, z+step), (i*w, z+step)]])
    for i in range(n+1):
        x = min(max(i*w-.06, 0), bay.width-.12)
        d = .42 if i % 2 == 0 else .24
        c = fin['mullion']
        p, q = bay.at(x, lo, d), bay.at(x+.12, lo, d)
        r, s = bay.at(x, lo, 0), bay.at(x+.12, lo, 0)
        for u, v, k in ((r, p, .85), (p, q, 1), (q, s, .7)):
            trim.wall(u[:2], v[:2], lo, hi, shade(c, k), shade(c, k))


def lobby(plan, columns, height, m, entrance=2, inset=4.2):
    """Tall glazed hall set back behind free standing round columns."""
    glass, trim, glow = m
    xs, ys = [p[0] for p in plan], [p[1] for p in plan]
    cx, cy = (min(xs)+max(xs))/2, (min(ys)+max(ys))/2
    w, d = max(xs)-min(xs), max(ys)-min(ys)
    solid(trim, '8d9190', plan, BASE, .02)
    hall = rect(cx, cy, w-2*inset, d-2*inset)
    trim.face('b9bcb7', [(*p, height) for p in reversed(plan)])
    for s in range(4):
        bay = Bay(hall[s], hall[(s+1) % 4])
        n = round(bay.width/3)
        u = bay.width/n
        for i in range(n):
            door = s == entrance and abs(i-(n-1)/2) < 2.1
            for lo, hi in ((.35, 4.3), (4.5, 8.6), (8.8, height-.5)):
                if door and lo < 1:
                    lo = 0.02
                mat = glass if lo > 8 and i % 4 == s else glow
                bay.panel(mat, ['5c7478']*2+['3f565c']*2, i*u, u, lo, hi)
            bay.ledge(trim, 'c9cdca', i*u, .14, 0, height, .22)
            if door:
                bay.ledge(trim, '4c5355', i*u+.1, .1, 0, 3, .14)
                bay.panel(trim, 'd9dcd8', i*u+u/2-.03, .06, .9, 1.7, .12)
        for z, h in ((0.02, .35), (4.3, 4.5), (8.6, 8.8), (height-.5, height)):
            if s == entrance and z < 1:
                half = (bay.width-5*u)/2
                bay.panel(trim, '6c7371', 0, half, z, h, .06)
                bay.panel(trim, '6c7371', bay.width-half, half, z, h, .06)
            else:
                bay.panel(trim, '7e8684', 0, bay.width, z, h, .06)
        if s == entrance:
            mid = bay.width/2
            bay.ledge(trim, 'd6d9d6', mid-9, 18, 4.35, 4.75, 6.2)
            bay.panel(glow, 'f2e8cf', mid-8.6, 17.2, 4.45, 4.62, 6.23)
            for k in (-8.2, 8.2):
                x, y, _ = bay.at(mid+k, 0, 5.7)
                round_column(trim, 'c6cac8', x, y, .16, 0, 4.35, 8)
    # Columns stand just inside the face of the tower above.
    nx, ny = columns
    for i in range(nx):
        for j in range(ny):
            if i in (0, nx-1) or j in (0, ny-1):
                x = min(xs)+1.7+(w-3.4)*i/(nx-1)
                y = min(ys)+1.7+(d-3.4)*j/(ny-1)
                round_column(trim, 'c9c9c3', x, y, .75, 0, height)
    for i in range(nx-1):
        for y in (min(ys)+2.1, max(ys)-2.1):
            x = min(xs)+1.7+(w-3.4)*(i+.5)/(nx-1)
            glow.face('fff0cf', [(*p, height-.03) for p in reversed(rect(x, y, 3, .35))])


def finishes(name):
    return (Finish(name+' louvred glazing', .28, .2),
            Finish(name+' metal and concrete', .55, .25),
            Finish(name+' office glow', .32, .1, (.72, .66, .46)))


def export(glb, m):
    for f in m:
        f.build()
    bpy.ops.export_scene.gltf(filepath=str(glb), export_format='GLB', export_yup=True,
                              export_vertex_color='ACTIVE', export_texcoords=False,
                              export_extras=True, export_animations=False)


def roof(plan, m):
    """The satellite picture shows a wide white frame, a green helicopter deck in
    the north east, solar tables beside it, open plant rows and a planted strip."""
    glass, trim, glow = m
    trim.face('6c726d', [(*p, DECK) for p in plan])
    # Screen of tall blades that carries the white frame.
    for k in range(4):
        bay = Bay(plan[k], plan[(k+1) % 4])
        n = round(bay.width/1.06)
        for i in range(n+1):
            x = min(i*bay.width/n, bay.width-.12)
            c = GREENS[(i*5+k) % 7]
            a, b = bay.at(x, 0)[:2], bay.at(x+.12, 0)[:2]
            p, q = bay.at(x, 0, -.5)[:2], bay.at(x+.12, 0, -.5)[:2]
            trim.wall(a, b, DECK, TOP-.5, c, shade(c, 1.2))
            trim.wall(p, a, DECK, TOP-.5, c, shade(c, 1.2))
            trim.wall(b, q, DECK, TOP-.5, shade(c, .8), c)
        solid(trim, 'eceeea', [bay.at(0, 0, 0)[:2], bay.at(bay.width, 0, 0)[:2],
              bay.at(bay.width-1.7, 0, -1.7)[:2], bay.at(1.7, 0, -1.7)[:2]], TOP-.5, TOP, True)
        # Inner rail of the cleaning gantry.
        solid(trim, 'c3c8c4', [bay.at(2.7, 0, -2.7)[:2], bay.at(bay.width-2.7, 0, -2.7)[:2],
              bay.at(bay.width-3.1, 0, -3.1)[:2], bay.at(3.1, 0, -3.1)[:2]], TOP-1.4, TOP-1.1, True)

    def block(color, x0, x1, y0, y1, lo, hi, mat=trim):
        solid(mat, color, rect((x0+x1)/2, (y0+y1)/2, x1-x0, y1-y0), lo, hi)

    # Helicopter deck.
    top = TOP-1.2
    block('d2d6d0', -5.8, 28, -6, 17.4, DECK, top)
    trim.face('5d7f3c', [(*p, top+.03) for p in rect(10.8, 5.7, 21.6, 21.6)])
    ring = [(cos(pi*i/12), sin(pi*i/12)) for i in range(24)]
    for i in range(24):
        (a, b), (c, d) = ring[i-1], ring[i]
        trim.face('f1f3ec', [(10.8+a*3.6, 5.7+b*3.6, top+.06), (10.8+a*4.1, 5.7+b*4.1, top+.06),
                             (10.8+c*4.1, 5.7+d*4.1, top+.06), (10.8+c*3.6, 5.7+d*3.6, top+.06)])
    for x, y, w, d in ((9.6, 5.7, .45, 3.2), (12, 5.7, .45, 3.2), (10.8, 5.7, 2, .45)):
        trim.face('f1f3ec', [(*p, top+.06) for p in rect(x, y, w, d)])
    for i in range(16):
        u = -.7+23*(i % 4)/3
        x, y = ((u, -5.4), (22.3, u-5.4), (22.3-u-.7, 17.1), (-.7, 17.1-u-.7))[i//4]
        glow.box('e8f0c8', x, y, .3, .3, top, top+.22)
    # Solar tables at both sides of the deck.
    for x in (-3.3, 25.2):
        for y in (11.5, 5.8, .2):
            block('9aa09c', x-1.6, x+1.6, y-2.4, y+2.4, top, top+.3)
            for i in range(2):
                for j in range(3):
                    glass.face(['26364c']*2+['344862']*2, [(*p, top+.36) for p in
                               rect(x-.8+i*1.6, y-1.55+j*1.55, 1.42, 1.4)])
    # Plant rows: a white grid of frames with coolers between.
    block('4d524e', -14, -6, -17, 15, DECK, DECK+3)
    block('4d524e', -6, 15, -17, -6.4, DECK, DECK+3)
    for y in (-17, -11.6, -6.2, -1, 4.2, 9.6, 15):
        block('d5d9d4', -14, -6, y-.2, y+.2, DECK+6.2, DECK+6.6)
    for x in (-14, -11.4, -6.2):
        block('d5d9d4', x-.2, x+.2, -17, 15, DECK+3, DECK+6.6)
    for y in (-17, -13.6, -6.6):
        block('d5d9d4', -6, 15, y-.2, y+.2, DECK+6.2, DECK+6.6)
    for x in (-1.6, 3, 9, 15):
        block('d5d9d4', x-.2, x+.2, -17, -6.6, DECK+3, DECK+6.6)
    for i, y in enumerate((-14.3, -8.9, -3.6, 1.6, 6.9, 12.3)):
        block(('8b9391', '7c706a')[i in (2, 4)], -11, -6.6, y-2.2, y+2.2, DECK+3, DECK+5.4)
        block('717977', -13.6, -11.8, y-1.7, y+1.7, DECK+3, DECK+4.6)
    for x, w, c in ((-3.8, 3.4, '8b9391'), (6, 5, '7c706a'), (12, 5, '7c706a')):
        block(c, x-w/2, x+w/2, -13, -7.2, DECK+3, DECK+5.4)
    for i in range(6):
        block('9da4a1', -.8+i*2.6, .8+i*2.6, -16.4, -14.2, DECK+3, DECK+4.9)
    # Small units in the south east corner.
    block('767d79', 15.6, 28, -17, -6.6, DECK, DECK+3.6)
    for i in range(12):
        x, y = 17+(i % 4)*3.2, -15.4+(i//4)*3.3
        block(('dadeda', 'a9b0ad')[i % 2], x-1, x+1, y-.9, y+.9, DECK+3.6, DECK+4.9)
    # Planted strip and glazed beds at the west end.
    block('474b3a', -21, -14.4, -17, 17, DECK, DECK+2)
    rng = Random(7)
    for i in range(18):
        x, y, r = -17.7+rng.uniform(-2, 2), -15.5+i*1.8, rng.uniform(1, 1.7)
        h = DECK+2+rng.uniform(1.6, 3.2)
        c = ('41592f', '4d6a36', '395029')[i % 3]
        pts = [(x+r*cos(pi*k/3), y+r*sin(pi*k/3)) for k in range(6)]
        for k in range(6):
            trim.face([shade(c, .7)]*2+[shade(c, 1.15)], [(*pts[k-1], DECK+2), (*pts[k], DECK+2), (x, y, h)])
    block('c9cdc6', -28.4, -21, -9.8, 17.4, DECK, DECK+4)
    trim.face('5f7d3e', [(*p, DECK+4.03) for p in rect(-24.7, 3.8, 6.4, 26)])
    for y in (8.4, -3.4):
        for i in range(2):
            for j in range(3):
                glass.face('86a9b4', [(*p, DECK+4.3) for p in rect(-26.1+i*2.9, y-2.4+j*2.4, 2.6, 2.1)])
    block('b9bfbb', -27, -21.6, -17, -12.6, DECK, DECK+4.5)
    block('7f8784', -25.6, -23, -16, -13.6, DECK+4.5, DECK+5.6)


def annex(m):
    """Low wing with a turf roof and the raised garden south of it. Height is estimated."""
    glass, trim, glow = m
    x0, x1, y0, y1, h = 33.4, 67.6, 5.2, 26, 8
    plan = rect((x0+x1)/2, (y0+y1)/2, x1-x0, y1-y0)
    solid(trim, 'b9bdb6', plan, -8, h)
    for k in range(4):
        bay = Bay(plan[k], plan[(k+1) % 4])
        n = round(bay.width/2.6)
        u = bay.width/n
        for i in range(n):
            (glow if (i*7+k) % 5 == 0 else glass).face(['4c6a68']*2+['6f8f8c']*2,
                [bay.at(x, z, .03) for x, z in ((i*u+.15, .4), (i*u+u-.15, .4), (i*u+u-.15, h-1.2), (i*u+.15, h-1.2))])
            bay.ledge(trim, GREENS[(i*3+k) % 7], i*u-.08 if i else 0, .16, .2, h-1, .35)
        solid(trim, 'e6e8e3', [bay.at(0, 0, 0)[:2], bay.at(bay.width, 0, 0)[:2],
              bay.at(bay.width-.8, 0, -.8)[:2], bay.at(.8, 0, -.8)[:2]], h, h+.7)
    for i in range(8):
        w = (x1-x0-1.6)/8
        trim.face(('55703a', '4d6735')[i % 2], [(*p, h+.25) for p in rect(x0+.8+w*(i+.5), 15.6, w, 19.2)])
    # Raised garden with one long bed.
    solid(trim, 'b3ada0', rect(55.2, -5.8, 24.6, 21), -8, .9)
    solid(trim, 'cfccc2', rect(55, -3.4, 17.4, 9.6), .9, 1.5)
    trim.face('5b6b3c', [(*p, 1.54) for p in rect(55, -3.4, 16.4, 8.6)])
    rng = Random(3)
    for i in range(14):
        x, y, r = 48.4+(i % 7)*2.2, -5.4+(i//7)*4+rng.uniform(-.5, .5), rng.uniform(1.1, 1.7)
        z, c = 1.5+rng.uniform(1.8, 3.4), ('41592f', '4d6a36', '56733d')[i % 3]
        pts = [(x+r*cos(pi*k/3), y+r*sin(pi*k/3)) for k in range(6)]
        for k in range(6):
            trim.face([shade(c, .7)]*2+[shade(c, 1.15)], [(*pts[k-1], 1.52), (*pts[k], 1.52), (x, y, z)])
    solid(trim, '6e7472', rect(55.2, -14, 24, 4.4), .9, 1.2)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    m = glass, trim, glow = finishes('Green')
    plan = rect(0, 0, W, D)
    rng = Random(28)
    fin = dict(belt='456a50', mullion='b7cbb4', blades=GREENS, open=.16,
               clear=['5f7f7c', '4c6a68', '789a90'])
    lobby(plan, (9, 6), LOBBY, m)
    for s in range(4):
        bay = Bay(plan[s], plan[(s+1) % 4])
        louvre_wall(fin, bay, 25, LOBBY, DECK-4.4, 2.12, rng, m)
        # Open screen of tall blades around the roof terrace and plant.
        bay.panel(trim, 'c4cfc3', 0, bay.width, LOBBY-.35, LOBBY, .2)
    top = DECK-4.4
    trim.face('9a8f7c', [(*p, top) for p in plan])
    for s in range(4):
        louvre_wall(fin, Bay(plan[s], plan[(s+1) % 4]), 1, top, DECK, 2.12, rng, m)
    roof(plan, m)
    annex(m)
    export(HEROES / 'bundang-green-factory.glb', m)


if __name__ == '__main__':
    build()
