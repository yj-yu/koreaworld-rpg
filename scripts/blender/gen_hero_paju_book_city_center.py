"""Asia Publication Culture and Information Center, Paju Book City.

Run node scripts/regional-landmarks/build-bespoke.mjs paju-book-city-center.
u runs along the long bars, v across them, turned 21 degrees from east. The
order of the bars, their sizes and roofs follow the satellite picture: the
white roofed guest house in the north, the timber roof court, two narrow bars
with pods over the wetland and the wide hall with its low entrance bar in the
south. The Gyeonggi architecture map gives five storeys, 22.4 m, weathering
steel and exposed concrete. Windows, storeys and lights are estimates.
"""
from math import cos, pi, radians, sin
from pathlib import Path
from random import Random
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Bay, Finish, solid


GLB = Path(__file__).resolve().parents[2] / 'public/models/heroes/paju-book-city-center.glb'
TURN = radians(21)
BASE, TOP, STOREY = -4, 22.4, 4.4
CONCRETE, JOINT, DARK = 'b3b1aa', '96948d', '2e3336'
RUST = ['76482f', '7f5034', '6e412c', '875a3b', '794b34', '683d2a']
WOOD = ['7f7160', '756859', '887967', '6d6256']
LEAF = ['9b7a5a', '8c6c4e', 'a68463', '94714f']
rng = Random(145)


def turn(u, v):
    return u*cos(TURN)-v*sin(TURN), u*sin(TURN)+v*cos(TURN)


def plan(u0, u1, v0, v1):
    return [turn(*p) for p in [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]]


def sides(u0, u1, v0, v1):
    """South, east, north and west faces of a block."""
    p = plan(u0, u1, v0, v1)
    return [Bay(a, b) for a, b in zip(p, p[1:]+p[:1])]


def block(mat, color, box, lo, hi, bottom=False):
    solid(mat, color, plan(*box), lo, hi, bottom)


def window(bay, x, w, lo, hi, depth, lit=.16, bars=1):
    """Glass in a dark frame, with a cill and shaded head."""
    bay.panel(stone, '25292b', x, w, lo, hi, depth)
    glowing = rng.random() < lit
    low, high = rng.choice([('6d8a93', '2f4650'), ('5e7a86', '293e48'), ('7c949a', '3a505a')])
    bay.panel(glow if glowing else glass, ['a39b85']*2+['5d6c70']*2 if glowing else [low]*2+[high]*2,
              x+.07, w-.14, lo+.07, hi-.07, depth+.02)
    for k in range(1, bars):
        bay.panel(stone, '444b4e', x+w*k/bars-.03, .06, lo, hi, depth+.05)


def steel(bay, lo, hi, slots, start=0, end=None):
    """Weathering steel sheets with open joints. slots is the window share."""
    end = bay.width if end is None else end
    n = max(1, round((end-start)/2.1))
    w = (end-start)/n
    rows = max(1, round((hi-lo)/STOREY))
    rise = (hi-lo)/rows
    bay.panel(stone, '3a221a', start, end-start, lo, hi, .01)
    for r in range(rows):
        z = lo+r*rise
        for k in range(n):
            x = start+k*w
            c = rng.choice(RUST)
            # Rain leaves the foot of each sheet a little darker.
            shade = ''.join(f'{int(int(c[i:i+2], 16)*.82):02x}' for i in (0, 2, 4))
            if rng.random() < slots:
                s = rng.choice([.62, .9, 1.25])
                a = x+.03 if rng.random() < .5 else x+w-.03-s
                b0, b1 = (x+.03, a) if a > x+.1 else (a+s, x+w-.03)
                bay.panel(stone, [shade]*2+[c]*2, b0, b1-b0, z+.03, z+rise-.03, .12)
                window(bay, a, s, z+.35, z+rise-.45, .03, .22)
                bay.panel(stone, c, a, s, z+.03, z+.35, .12)
                bay.panel(stone, shade, a, s, z+rise-.45, z+rise-.03, .12)
                bay.ledge(stone, c, a if a > x+.1 else a+s-.05, .05, z+.35, z+rise-.45, .4)
            else:
                bay.panel(stone, [shade]*2+[c]*2, x+.03, w-.06, z+.03, z+rise-.03, .12)


def concrete(bay, lo, hi, start=0, end=None):
    end = bay.width if end is None else end
    bay.panel(stone, ['a3a19a']*2+[CONCRETE]*2, start, end-start, lo, hi, .02)
    z = lo+STOREY/2
    while z < hi-.5:
        bay.panel(stone, JOINT, start, end-start, z, z+.04, .035)
        z += STOREY/2
    x = start+2.7
    while x < end-.5:
        bay.panel(stone, JOINT, x, .035, lo, hi, .035)
        x += 2.7


def shopfront(bay, lo, hi, start=0, end=None, lit=.4, module=1.9):
    end = bay.width if end is None else end
    n = max(1, round((end-start)/module))
    w = (end-start)/n
    for k in range(n):
        window(bay, start+k*w, w, lo, hi, .03, lit)
    bay.panel(stone, '4b5255', start, end-start, lo+2.45, lo+2.55, .09)


def cap(box, z, color='8f8c84', rail=False):
    """Parapet, gravel or decking, and a rail for a used roof."""
    for bay in sides(*box):
        bay.ledge(stone, '6a3c2b' if color == 'rust' else 'c0beb7', 0, bay.width, z-.1, z+.12, .14)
    u0, u1, v0, v1 = box
    for face in sides(u0+.25, u1-.25, v0+.25, v1-.25):
        a = Bay(face.at(face.width, 0)[:2], face.at(0, 0)[:2])
        a.panel(stone, 'a19e96', 0, a.width, z-.55, z+.12)
        if rail:
            for h in (.45, .75, 1.05):
                face.panel(stone, '3b4042', 0, face.width, z+h, z+h+.05, -.05)
                a.panel(stone, '3b4042', 0, a.width, z+h, z+h+.05, .05)
    for i, (a, b) in enumerate([((u0, v0), (u1, v0+.25)), ((u0, v1-.25), (u1, v1)),
                               ((u0, v0+.25), (u0+.25, v1-.25)), ((u1-.25, v0+.25), (u1, v1-.25))]):
        stone.face('c0beb7', [(*p, z+.12) for p in plan(a[0], b[0], a[1], b[1])])


def decking(box, z):
    u0, u1, v0, v1 = box
    n = round((v1-v0)/.9)
    for k in range(n):
        a, b = v0+(v1-v0)*k/n, v0+(v1-v0)*(k+1)/n
        stone.face(rng.choice(WOOD), [(*p, z) for p in plan(u0, u1, a+.03, b)])


def gravel(box, z, color):
    stone.face(color, [(*p, z) for p in plan(*box)])


def mass(box, top, skin, roof, slots=.3, foot=0, rail=False, base=BASE):
    """One bar: walls of steel or concrete on a glazed or concrete foot."""
    block(stone, 'a5a199', box, base, top-.5)
    gravel(box, top-.48, roof)
    for bay in sides(*box):
        if foot:
            if bay.width > 12:
                concrete(bay, base, .6)
                shopfront(bay, .6, foot-.35, 0, None, .3, 2.6)
                bay.ledge(stone, CONCRETE, 0, bay.width, foot-.35, foot, .3)
            else:
                concrete(bay, base, foot)
        if skin == 'steel':
            steel(bay, foot or base, top, slots)
        else:
            concrete(bay, foot or base, top)
    cap(box, top, rail=rail)


def rooms(face, lo, top, count, start=0):
    """Guest rooms: glass door, sliding timber leaf, slab and side wall."""
    step = (face.width-start)/count
    floors = round((top-lo)/4.3)
    rise = (top-lo)/floors
    for f in range(floors):
        z = lo+f*rise
        face.ledge(stone, CONCRETE, start, face.width-start, z+rise-.35, z+rise, .8)
        for k in range(count):
            x = start+k*step
            window(face, x+.2, step-.4, z+.05, z+rise-.35, .04, .25, 2)
            leaf = step*.42
            face.panel(stone, rng.choice(LEAF), x+.2+rng.choice([0, .29, .5])*(step-.4), leaf, z+.05, z+rise-.35, .45)
            face.panel(stone, '4b5255', x+.2, step-.4, z+1, z+1.06, .74)
    for k in range(count+1):
        face.ledge(stone, 'bbb9b2', min(start+k*step, face.width-.2), .2, lo, top, .8)


def guesthouse():
    """White H shaped roof with two open slots and a framed terrace."""
    white = 'dcdbd4'
    north, south = (-18, 38.2, 33.3, 44.2), (-24.5, 41.4, 19, 29.5)
    for box in (north, south):
        block(stone, 'b0ada5', box, BASE, TOP-.5)
        gravel(box, TOP-.48, white)
        cap(box, TOP)
    link = (3, 20.5, 29.2, 33.6)
    block(stone, 'b0ada5', link, BASE, TOP-.5)
    gravel(link, TOP-.47, white)
    for box in ((-18, 3, 29.5, 33.3), (20.5, 38.2, 29.5, 33.3)):
        block(stone, '7b776d', box, BASE, 13)
        gravel(box, 13.02, '6d6b5d')
        rooms(Bay(turn(box[0], 33.3), turn(box[1], 33.3)), 13.2, TOP-.5, 5)
    s, e, n, w = sides(*north)
    rooms(n, .4, TOP-.5, 13)
    for bay in (e, w):
        concrete(bay, BASE, TOP)
        window(bay, 4.6, 1.7, 1, TOP-1.4, .05, .7)
        for k in range(1, 10):
            bay.panel(stone, '444b4e', 4.6, 1.7, 1+k*2, 1.09+k*2, .1)
    s, e, n, w = sides(*south)
    concrete(e, BASE, TOP)
    for f in range(4):
        window(e, 1.2, 8.2, 1+f*4.4, 4.1+f*4.4, .05, .3, 5)
    concrete(n, 13, TOP)
    rooms(s, 9.2, TOP-.5, 14, 8)
    # Slanted arm at the west end, clad in steel, with a slot behind it.
    arm = [turn(*p) for p in ((-26, 6), (-23, 6), (-24.4, 24), (-24.5, 29.5), (-28.6, 29.5))]
    solid(stone, white, arm, BASE, TOP)
    for i, (a, b) in enumerate(zip(arm, arm[1:]+arm[:1])):
        if i != 2:
            steel(Bay(a, b), BASE, TOP-.4, .12)
    # Terrace storeys below, and the pale frame that runs along their edge.
    box = (-16.7, 41.4, 11.4, 19)
    block(stone, 'a19e96', box, BASE, 13)
    gravel(box, 13.02, '7c8a80')
    s, e, n, w = sides(*box)
    shopfront(s, 9.4, 12.6, 0, None, .3, 2.6)
    concrete(e, BASE, 13)
    window(e, .8, 5.6, .9, 4.1, .05, .8, 3)
    window(e, .8, 5.6, 5.2, 8.4, .05, .3, 3)
    concrete(w, BASE, 13)
    s.ledge(stone, white, 0, s.width, TOP-1, TOP, -1)
    for k in range(10):
        s.ledge(stone, white, k*(s.width-.5)/9, .5, 13, TOP-1, -.6)
    for bay in (e, w):
        bay.ledge(stone, white, 0, bay.width, TOP-1, TOP, -.9)
    for h in (.5, 1):
        s.panel(stone, '3b4042', 0, s.width, 13+h, 13.05+h, -.1)
    # Street door of the guest house.
    e = sides(*south)[1]
    e.ledge(stone, '6a3c2b', 2.4, 5.4, 3.9, 4.2, 2.4)
    window(e, 2.7, 4.8, .9, 3.8, .09, 1, 4)


def court():
    """Timber roof square over the library, with a lantern and an open well."""
    z = 9
    box = (-20, 27, -6.2, 11.4)
    block(stone, 'a5a199', box, BASE, z)
    gravel(box, z+.01, '59645f')
    decking((-3.5, 24.4, -6, 11.2), z+.04)
    s, e, n, w = sides(*box)
    concrete(w, BASE, z)
    for lo in (.9, 5):
        window(w, 2, 13, lo, lo+3.1, .05, .5, 7)
        window(e, 2, 13, lo, lo+3.1, .05, .6, 7)
    lantern = (-13.6, -6.6, -2, 9.6)
    block(stone, '774431', lantern, z, z+1.5)
    gravel((-12.9, -7.3, -1.3, 8.9), z+1.52, '8e8065')
    well = (11.5, 23.4, -.6, 5.4)
    for bay in sides(*well):
        bay.ledge(stone, 'c0beb7', 0, bay.width, z, z+1.1, .2)
    glow.face('8d6f58', [(*p, z+.3) for p in plan(*well)])
    for k in range(1, 6):
        block(stone, '7c3a30', (11.5+k*1.95, 11.6+k*1.95, -.6, 5.4), z+.9, z+1.05)
    for u in (0, 7):
        block(stone, WOOD[1], (u, u+4, 7.4, 8), z+.05, z+.5)
    # Glass roofed street hall, low between the guest house and the bar.
    low = (27, 38.4, -8, 11.4)
    block(stone, '8c8a83', low, BASE, 4.4)
    shopfront(sides(*low)[1], .9, 4.1, 0, None, .8, 1.6)
    for i in range(6):
        for j in range(6):
            c = rng.choice(['3d5f66', '48696e', '355259'])
            glass.face(c, [(*p, 4.46) for p in plan(27.1+i*1.9, 28.9+i*1.9, -7.8+j*3.2, -4.7+j*3.2)])


def bars():
    """Two narrow bars, the low roof between them and the pods in the wetland."""
    tan, moss = '8f8570', '77785f'
    mass((-34.8, 29, -16.6, -6), 17.6, 'steel', moss, .34, 4.6)
    mass((-47.4, -37, -16.6, -6), 17.6, 'steel', tan, .2)
    mass((30.2, 39.2, -17.8, -8.4), 17.6, 'steel', tan, .3, 4.6)
    for box in ((-37, -34.8, -15.6, -7), (29, 30.2, -16, -8.6)):
        block(stone, '2e3336', box, BASE, 15.6)
        for bay in (sides(*box)[0], sides(*box)[2]):
            window(bay, .1, bay.width-.2, 1, 15, .03, .8)
    # Long rooflight on the south edge of the first bar.
    s = sides(-34.8, 29, -16.6, -6)[0]
    for k in range(20):
        p = [s.at(x, 0, -y)[:2] for x, y in ((9+k*2.6, .5), (11.4+k*2.6, .5), (11.4+k*2.6, 2.1), (9+k*2.6, 2.1))]
        solid(stone, 'a9aca8', p, 17.1, 17.45)
        glass.face('5d7d84', [(*q, 17.47) for q in p])
    low = (-37.6, 39, -36.2, -16.6)
    block(stone, 'a5a199', low, BASE, 9.5)
    gravel(low, 9.52, '7f7a68')
    decking((-4, 22, -30, -19), 9.55)
    gravel((23, 38.6, -35, -18.4), 9.55, '4f625e')
    s, e, n, w = sides(*low)
    for bay in (e, w):
        concrete(bay, BASE, 9.5)
        shopfront(bay, .9, 4.4, 2, 17.6, .6, 1.95)
        window(bay, 2, 15.6, 5.4, 8.6, .05, .4, 8)
    e.ledge(stone, '6a3c2b', 4, 9, 4.5, 4.85, 3)
    for u, v, a, b in ((-30, -25, 5, 1.6), (-20, -21, 6, 1.2), (24, -30, 1.4, 7)):
        block(stone, '774431', (u, u+a, v, v+b), 9.5, 10.1)
        gravel((u+.1, u+a-.1, v+.1, v+b-.1), 10.12, '6f7a4e')
    mass((-36.6, 37.6, -49.5, -36.2), TOP, 'steel', tan, .34, 4.6)
    # Open light shaft at the street end of the second bar.
    well = (32, 36.6, -48, -43)
    for bay in sides(*well):
        bay.ledge(stone, 'c0beb7', 0, bay.width, TOP-.5, TOP+.5, .25)
    gravel(well, TOP-.4, '23282a')
    for k in range(4):
        block(stone, '6a3c2b', (32, 36.6, -47.2+k*1.1, -47+k*1.1), TOP+.1, TOP+.3)
    # Pods on the west, reached by a glazed link.
    mass((-50.4, -36.6, -47.4, -38), 12, 'concrete', moss, 0, 4.6)
    window(sides(-50.4, -36.6, -47.4, -38)[0], 1, 11.8, 5.4, 11, .06, .5, 6)
    mass((-59.3, -50.4, -45.5, -34), 14, 'steel', tan, .3)
    mass((-56.4, -47, -59.6, -50), 8, 'steel', '7b4a36', .3)
    block(stone, 'a5a199', (-53.5, -49.5, -50, -45.5), BASE, 7)


def hall():
    """Wide hall under a planked roof, light well and the low entrance bar."""
    well = (-36.6, 37.6, -51.6, -49.5)
    block(stone, '6d6a62', well, BASE, 6.4)
    for k in range(12):
        c = 'a8bcbf' if k in (1, 2, 8, 9) else '3f5a60'
        glass.face(c, [(*p, 6.46) for p in plan(-34+5.6*k, -28.8+5.6*k, -51.5, -49.7)])
    box = (-44, 31, -72, -51.6)
    mass(box, 7.6, 'concrete', '77705f')
    decking((-43.6, 22.6, -71.6, -52), 7.16)
    decking((25, 30.6, -71.6, -52), 7.18)
    block(stone, '4c4f4d', (22.6, 25, -71.6, -52), 7, 7.3)
    s, e, n, w = sides(*box)
    for bay in (e, w):
        shopfront(bay, 3.4, 6.6, 2, bay.width-2, .5, 2)
    front = (-44, 37.6, -78.4, -72)
    block(stone, 'a5a199', front, BASE, 8.1)
    gravel(front, 8.12, '988a6c')
    cap(front, 8.6)
    s, e, n, w = sides(*front)
    concrete(s, BASE, 3.7)
    shopfront(s, 3.7, 7.7, 0, None, .55, 2.05)
    for k in range(17):
        s.ledge(stone, '6a3c2b', min(k*s.width/16, s.width-.25), .25, 3.7, 7.8, .5)
    s.ledge(stone, 'cfccc3', 0, s.width, 7.8, 8.6, .9)
    for bay in (e, w):
        steel(bay, BASE, 8.4, .3)
    for u in (-32, 18):
        for k in range(3):
            block(stone, 'dfe0dc', (u, u+1.8, -76.4+k*.7, -75.95+k*.7), 8.1, 9.2)
    # Paved walk in front, with low steel planters and a lit porch.
    block(stone, 'cbbfb0', (-44, 38, -83, -78.4), BASE, 3.68)
    for k in range(5):
        block(stone, '774431', (-14+k*8.4, -6.4+k*8.4, -82.8, -81.2), 3.6, 4.3)
        gravel((-13.8+k*8.4, -6.6+k*8.4, -82.6, -81.4), 4.32, '77704f')
    block(stone, '6a3c2b', (-31, -19, -82.4, -78.4), 7.2, 7.6, True)
    block(glow, 'f0dfb8', (-30, -20, -80.6, -80.2), 7.12, 7.21, True)
    for u in (-30.8, -19.5):
        block(stone, '6a3c2b', (u, u+.3, -82.2, -81.9), 3.68, 7.2)


def plant():
    for u, v, a, b, z in [(-35, -46.5, 9, 7, TOP), (4, -44, 5, 4, TOP), (10, 24.5, 5.5, 3.6, TOP), (3, 25, 4, 2.4, TOP), (-46, -13, 4, 4, 17.6)]:
        nu, nv = max(1, round(a/3)), max(1, round(b/2.6))
        for i in range(nu):
            for j in range(nv):
                x, y = u+(i+.1)*a/nu, v+(j+.1)*b/nv
                box = (x, x+a/nu*.75, y, y+b/nv*.7)
                block(stone, 'b9beba', box, z-.5, z+1.2)
                gravel((box[0]+.25, box[1]-.25, box[2]+.25, box[3]-.25), z+1.22, '565e60')


def build():
    global stone, glass, glow
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = 'METRIC'
    stone = Finish('Weathering steel, concrete and timber', .82, .04)
    glass = Finish('Clear glazing', .24, .26)
    glow = Finish('Reading room glow', .35, .1, (.55, .43, .27))
    guesthouse()
    court()
    bars()
    hall()
    plant()
    for finish in (stone, glass, glow):
        finish.build()


if __name__ == '__main__':
    build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format='GLB', export_yup=True,
                              export_vertex_color='ACTIVE', export_texcoords=False,
                              export_extras=True, export_animations=False)
