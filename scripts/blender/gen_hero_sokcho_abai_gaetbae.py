"""Abai village hand-pulled ferry with both landings, and the blue arch bridge to the north.

python3 scripts/blender/gen_hero_sokcho_abai_gaetbae.py
The map fills the inner channel here, so the model carries its own strip of water.
"""
from math import cos, pi, sin
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_sokcho_eye_wheel import Kit

W, D, WATER, QUAY = 20.0, 17.0, .45, 1.35
ARCH_Y = -.9
BLUE, STEEL, DARK, WHITE = '2a6fb0', '8c979d', '333b40', 'eef0ee'


def channel(k):
    nx, nz = 16, 10
    pts, shade = [], []
    for j in range(nz+1):
        for i in range(nx+1):
            x, z = -W+2*W*i/nx, -D+2*D*j/nz
            wave = .035*sin(x*1.3+z*.5)+.03*sin(z*1.9-x*.4)
            pts.append((x, WATER+wave, z))
            shade.append(1+6*wave+.12*sin(i*2.1+j*1.3))
    k.mesh('1f4a52', pts, [(j*(nx+1)+i, (j+1)*(nx+1)+i, (j+1)*(nx+1)+i+1, j*(nx+1)+i+1)
                           for j in range(nz) for i in range(nx)], smooth=True, shade=shade)
    # Quay walls on both banks, coping stones, fender timbers and ladders.
    for s in (-1, 1):
        k.box('8f918c', s*(W+3.2), -4, 0, 6.4, QUAY+4, 2*D+4, vary=.03, skip='b')
        for i in range(19):
            k.box('b0b1aa', s*(W+.3), QUAY, -D-1+i*2, .8, .12, 1.96, vary=.1, skip='b')
        for i in range(10):
            k.box('3c3a37', s*(W-.10), .35, -D+1+i*3.5, .22, .95, .26, skip='b')
        for j in range(3):
            for i in range(9):
                k.quad('7d7f79', *[(s*(W-.006), .35+j*.3+q, -D+i*3.75+u) for q, u in
                       ((0, .03), (0, 3.7), (.21, 3.7), (.21, .03))], vary=.18)
        for z in (-10.5, -4.9, 4.9, 10.5):  # Mooring bollards
            k.lathe('2b3338', s*(W+1.1), z, [(.24, QUAY), (.17, QUAY+.12), (.15, QUAY+.38), (.25, QUAY+.46),
                                            (.23, QUAY+.56), (0, QUAY+.60)], 8, top=False)
    for s in (-1, 1):
        # Closed ends read as rubble breakwaters.
        k.box('7b7d78', 0, -4, s*(D+1), 2*W+2, WATER+4.25, 2, skip='b')
        for i in range(9):
            x = -W+1+i*(2*W-2)/8+k.rng.uniform(-.3, .3)
            r = k.rng.uniform(1.5, 2.1)
            rock(k, x, WATER-.2, s*(D+k.rng.uniform(.1, 1.7)), r)
    # Terrain tie: paved aprons with three broad steps on the outer sides.
    for s in (-1, 1):
        for i in range(5):
            top = QUAY-.24*(i+1)
            k.box('a3a49d', s*(W+6.4+.35+i*.7), -4, 0, .7, top+4, 12-.01*i, skip='b', vary=.05)


def rock(k, x, y, z, r, color='6d6b66', squash=.72):
    n = 6
    a0 = k.rng.uniform(0, 6)
    pts = []
    for h, q in ((-.35, .8), (.25, 1), (.75, .62)):
        for j in range(n):
            a = a0+j*2*pi/n+h
            m = r*q*k.rng.uniform(.78, 1.18)
            pts.append((x+m*cos(a), y+r*squash*h*k.rng.uniform(.8, 1.2)+r*.3, z+m*sin(a)))
    pts.append((x, y+r*squash+r*.3, z))
    faces = [(b*n+(j+1) % n, b*n+j, (b+1)*n+j, (b+1)*n+(j+1) % n) for b in range(2) for j in range(n)]
    faces += [(2*n+(j+1) % n, 2*n+j, 3*n) for j in range(n)]
    k.mesh(color, pts, faces, vary=.22, shade=[.6]*n+[1]*n+[1.2]*(n+1))


def raft(k, x, z, yaw=0, crew=True):
    k.at(x, WATER, z, yaw)
    L, B = 9.2, 3.9
    hull = [(-L/2, -B/2), (L/2, -B/2), (L/2, B/2), (-L/2, B/2)]
    k.prism(BLUE, hull, -.25, .42, top=False)
    k.prism(WHITE, [(a*1.004, b*1.008) for a, b in hull], .30, .38, top=False)
    for s in (-1, 1):  # Raked end lips land on the ramp
        k.quad(BLUE, (s*L/2, .42, -B/2), (s*(L/2+.55), .52, -B/2), (s*(L/2+.55), .52, B/2), (s*L/2, .42, B/2))
        k.quad(DARK, (s*L/2, -.1, -B/2), (s*(L/2+.55), .47, -B/2), (s*(L/2+.55), .47, B/2), (s*L/2, -.1, B/2))
        for i in range(4):  # Tyre fenders
            ring(k, -3.6+i*2.4, .12, s*(B/2+.10))
    n = 20
    for i in range(n):
        k.box('8a6d4c', -L/2+(i+.5)*L/n, .42, 0, L/n-.02, .05, B-.12, skip='b', vary=.2)
    for s in (-1, 1):  # Rails on the long sides, ends stay open
        path = [(-L/2+.2, .47, s*(B/2-.12)), (L/2-.2, .47, s*(B/2-.12))]
        k.rail('e9ecec', path, h=.95, post=1.5, r=.03, bars=2)
        # Cable sheaves: the wire enters over a roller at each corner.
        for u in (-1, 1):
            k.box(STEEL, u*(L/2-.35), .47, s*(B/2-.42), .12, .62, .26)
            k.tube(DARK, [(u*(L/2-.35), 1.0, s*(B/2-.60)), (u*(L/2-.35), 1.0, s*(B/2-.24))], .13, 8, caps=True)
    k.box('a87f52', 0, .82, 0, 3.6, .07, .42)
    k.box('a87f52', 0, .92, 0, 3.6, .30, .05)
    for u in (-1.5, 0, 1.5):
        k.box(DARK, u, .47, 0, .08, .36, .36)
    for u in (-3.6, -1.8, 1.8, 3.6):  # Orange life rings on the rail
        lifering(k, u, 1.0, B/2-.03)
        lifering(k, -u, 1.0, -B/2+.03)
    k.box('d8a22a', 2.7, .47, -1.05, .5, .42, .36)
    if crew:
        # Two long pulling hooks lie ready against the seat.
        for u in (-.8, .9):
            k.tube('b9a37c', [(u, .52, .55), (u+.65, 1.35, 1.2)], .028, 5)
            k.tube(DARK, [(u+.65, 1.35, 1.2), (u+.72, 1.45, 1.27), (u+.80, 1.36, 1.3)], .022, 4)
    k.at()


def ring(k, x, y, z, r=.26, t=.09, color='23272a', n=8):
    pts = [(x+(r+t*cos(b))*cos(a), y+(r+t*cos(b))*sin(a), z+t*sin(b))
           for a in [2*pi*i/n for i in range(n)] for b in (0, pi/2, pi, 3*pi/2)]
    k.mesh(color, pts, [(i*4+j, ((i+1) % n)*4+j, ((i+1) % n)*4+(j+1) % 4, i*4+(j+1) % 4)
                        for i in range(n) for j in range(4)], smooth=True)


def lifering(k, x, y, z):
    n = 9
    for i in range(n):
        a, b = 2*pi*i/n, 2*pi*(i+1)/n
        color = WHITE if i % 3 == 0 else 'e8641f'
        pts = [(x+r*cos(t), y+r*sin(t), z+d) for t in (a, b) for r, d in ((.20, 0), (.29, .06), (.38, 0), (.29, -.06))]
        k.mesh(color, pts, [(j, (j+1) % 4, 4+(j+1) % 4, 4+j) for j in range(4)])


def cables(k):
    for z in (-1.33, 1.33):
        path = []
        for i in range(13):
            x = -W-1+(2*W+2)*i/12
            sag = 1.0 if abs(x+6.5) < 4 else .06
            t = min(1, max(0, (abs(x+6.5)-3.35)/9))
            path.append((x, WATER+1.0*(1-t)+(.30 if t < 1 else .5)*t, z))
        k.tube('4b5154', path, .03, 3)
        for s in (-1, 1):  # Winch posts on the quay
            k.box('b9422e', s*(W+1.2), QUAY, z, .34, .75, .34)
            k.tube(DARK, [(s*(W+1.2), QUAY+.5, z-.3), (s*(W+1.2), QUAY+.5, z+.3)], .20, 10, caps=True)


def ramp(k, s):
    """Concrete slip and hinged steel gangway onto the raft."""
    k.quad('9a9b94', (s*(W+.9), QUAY+.14, -2.1), (s*(W-3.2), WATER+.42, -2.1),
           (s*(W-3.2), WATER+.42, 2.1), (s*(W+.9), QUAY+.14, 2.1))
    for z in (-2.1, 2.1):
        k.beam(BLUE, (s*(W+.9), QUAY+.06, z), (s*(W-3.2), WATER+.34, z), .14, .26, caps=True)
        k.rail('e9ecec', [(s*(W+.8), QUAY+.16, z), (s*(W-2.6), WATER+.5, z)], h=1, post=1.1, r=.03, bars=1)
    for i in range(9):  # Anti-slip bars
        t = (i+.5)/9
        x = s*(W+.9-4.1*t)
        k.box('6f7470', x, QUAY+.15-(QUAY-WATER-.28)*t, 0, .07, .03, 3.9, skip='b')
    k.box(BLUE, s*(W-3.0), -1.5, 0, 1.0, WATER+1.75, 4.6, skip='b')


def hall(k, s, z, name, color, w=6.4, d=4.0):
    """Small waiting room with a tiled gable and glazed front facing the water."""
    yaw = -s*pi/2
    k.at(s*(W+3.4), QUAY, z, yaw)
    h = 2.65
    k.box('e7e1d3', 0, 0, 0, w, h, d, skip='b')
    k.box('9c6a4d', 0, 0, 0, w+.06, .75, d+.06, skip='bt')
    for i in range(3):
        x = -w/2+w*(i+.5)/3
        if i == 1:
            k.window(x, .05, d/2+.05, 1.6, 2.15, lit='ffdba0', bars=(1, 0))
        else:
            k.window(x, .85, d/2+.05, 1.6, 1.35, lit='ffdba0' if i else None, bars=(1, 1))
    for u in (-1, 1):
        k.window(u*(w/2+.02), .9, 0, 1.7, 1.2, u*pi/2, bars=(1, 0))
    # Ribbed metal gable roof with real thickness.
    e, r = h-.05, h+1.15
    for u in (-1, 1):
        a, b = (0, r, 0), (0, e, u*(d/2+.65))
        for i in range(10):
            x0 = -w/2-.45+i*(w+.9)/10
            x1 = x0+(w+.9)/10
            k.quad(color, (x0, a[1], 0), (x0, b[1], b[2]), (x1, b[1], b[2]), (x1, a[1], 0), vary=.07)
            k.beam(color, (x0, a[1]+.03, 0), (x0, b[1]+.03, b[2]), .05)
        k.box(WHITE, 0, e-.14, b[2], w+.95, .18, .07)
        k.quad('5d5a55', (-w/2-.45, e-.10, b[2]), (-w/2-.45, r-.12, 0), (w/2+.45, r-.12, 0), (w/2+.45, e-.10, b[2]))
        k.mesh('e7e1d3', [(u*w/2, h, -d/2), (u*w/2, h, d/2), (u*w/2, r-.1, 0)], [(0, 1, 2)])
    k.box('5b6166', 0, r-.02, 0, w+.95, .12, .28)
    n = len(name)
    k.box('1c5a92', 0, h+.02, d/2+.72, max(3.4, n*.62), .66, .09)
    k.text('ffffff', name, 0, h+.12, d/2+.785, .44, mat='glow')
    k.at()


def racks(k):
    # Squid drying racks on the village bank.
    for z in (9.4,):
        x0, x1 = W+2.2, W+6
        for x in (x0, x1):
            for u in (-.5, .5):
                k.beam('8d7452', (x, QUAY, z+u), (x, QUAY+1.75, z), .07)
        for y in (1.05, 1.7):
            k.beam('8d7452', (x0-.2, QUAY+y, z), (x1+.2, QUAY+y, z), .06)
            for i in range(9):
                x = x0+.2+i*.43
                k.mesh('d9b48c', [(x, QUAY+y, z+.04), (x-.15, QUAY+y-.18, z+.05), (x-.12, QUAY+y-.42, z+.05),
                                  (x, QUAY+y-.55, z+.05), (x+.12, QUAY+y-.42, z+.05), (x+.15, QUAY+y-.18, z+.05)],
                       [(0, 1, 2, 3, 4, 5)], vary=.12)


def lamps(k):
    for s in (-1, 1):
        for z in (-13.2, 13.2):
            x = s*(W+1.7)
            k.lathe('49555b', x, z, [(.16, QUAY), (.09, QUAY+.5), (.06, QUAY+4.3)], 8)
            k.beam('49555b', (x, QUAY+4.2, z), (x-s*.9, QUAY+4.5, z), .07)
            k.box('ffe6b0', x-s*.95, QUAY+4.36, z, .5, .09, .22, mat='glow')
            k.box('49555b', x-s*.95, QUAY+4.45, z, .56, .07, .28)
        k.rail('dfe3e3', [(s*(W+.35), QUAY+.12, -13.8), (s*(W+.35), QUAY+.12, -2.4)], h=1.0, post=2.8, bars=2)
        k.rail('dfe3e3', [(s*(W+.35), QUAY+.12, 2.4), (s*(W+.35), QUAY+.12, 13.8)], h=1.0, post=2.8, bars=2)


def arch(k):
    """Blue basket-handle arch of the harbour bridge: two ribs that lean together over the roadway."""
    k.at(71, ARCH_Y, -274, -.21)
    blue, pale = '2467b0', '4f93d0'
    span, rise, n = 68, 27, 22

    def rib(t, s):
        z = -span+2*span*t
        h = 1-(z/span)**2
        return (s*(13.2-9.2*h), -1.5+(rise+1.5)*h, z)
    for s in (-1, 1):
        for i in range(n):
            p, q = rib(i/n, s), rib((i+1)/n, s)
            k.beam(blue, p, q, 1.25, 1.7, vary=.03)
            k.beam(pale, (p[0], p[1]+.88, p[2]), (q[0], q[1]+.88, q[2]), 1.3, .08)
        for i in range(3, n-2):  # hangers to the edge girder
            p = rib(i/n, s)
            k.tube('e6ebee', [p, (s*12.6, .6, p[2])], .07, 3)
        k.box(blue, s*12.6, -.8, 0, .7, 1.3, 2*span*.9)
        for i in range(16):  # white wave railing along the walkway
            z = -span*.9+span*1.8*i/16
            k.box('eef1f1', s*12.6, .5, z+3.8, .12, 1.05, .16, skip='b')
        for y in (.9, 1.5):
            k.box('eef1f1', s*12.6, y, 0, .1, .1, 2*span*.9)
        for z in (-span, span):
            k.box('b2b4af', s*13.2, -8, z, 3.4, 8.2, 6, vary=.05, skip='b')
    for i in range(4, n-3, 2):
        k.beam(blue, rib(i/n, -1), rib(i/n, 1), .7, .8)
        if i < n-5:
            k.beam(pale, rib(i/n, -1), rib((i+2)/n, 1), .3)
    for s in (-1, 1):
        for i in range(1, n, 2):
            p = rib((i+.5)/n, s)
            k.quad('bfe4ff', *[(p[0]+s*.66, p[1]+u, p[2]+v) for u, v in ((-.2, -.9), (-.2, .9), (.2, .9), (.2, -.9))], mat='glow')
    k.at()


if __name__ == '__main__':
    k = Kit(35)
    channel(k)
    cables(k)
    raft(k, -6.5, 0)
    raft(k, -W+2.6, 9.6, pi/2, crew=False)
    for s in (-1, 1):
        ramp(k, s)
    hall(k, -1, -7.2, '갯배타는곳', '3f7f74')
    hall(k, 1, -7.2, '아바이마을', 'a5482f')
    racks(k)
    lamps(k)
    arch(k)
    k.export('sokcho-abai-gaetbae', rough=.7, emission=(1, .88, .66))
