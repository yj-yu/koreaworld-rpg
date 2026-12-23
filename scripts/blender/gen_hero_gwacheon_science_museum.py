"""Gwacheon National Science Museum. Run build-bespoke.mjs gwacheon-science-museum.

Metres, +X east, Blender +Y north. The plan is the mapped outline: a crescent
wing 325 m long that bulges to the south, and the round planetarium north of it.
The metal shell is one swept section, low at the tips and high at the hall.
Section, eaves, bays, entrance frame and dome skirt are estimates.
"""
from math import cos, hypot, pi, sin
from pathlib import Path
from random import Random
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Bay, Finish, bays, rect, solid

GLB = Path(__file__).resolve().parents[2] / 'public/models/heroes/gwacheon-science-museum.glb'
BASE, TOP, N = -4, 33, 66
FRONT = [(-153, -11.5), (-108.6, -33), (-58.3, -49.7), (-6.6, -59.9), (15.1, -62.5), (40.1, -60.5),
         (56.3, -45.9), (74.5, -29.8), (99.2, -6), (123.4, 21), (152.5, 59.1), (169.6, 97)]
BACK = [(-153, -5.6), (-111.9, 4.3), (-97, 19), (-66, 19.3), (-36.7, 16.1), (-5, 18), (16.3, 23.2),
        (39, 32), (67, 51.1), (88, 72), (110, 90), (137, 88.4), (166, 101.5)]
SILVER, PALE, SEAM, WHITE, INK = 'b4babd', 'cdd1d2', '868e93', 'e9eae7', '2f3a42'


def resample(line, n):
    """Points at equal arc length, with rounded corners from a short average."""
    run = [0]
    for a, b in zip(line, line[1:]):
        run.append(run[-1] + hypot(b[0]-a[0], b[1]-a[1]))
    out, k = [], 0
    for i in range(n+1):
        s = run[-1]*i/n
        while k < len(line)-2 and run[k+1] < s:
            k += 1
        t = (s-run[k]) / (run[k+1]-run[k])
        out.append(tuple(a+(b-a)*t for a, b in zip(line[k], line[k+1])))
    for _ in range(3):
        out = [out[0]] + [tuple((a+2*b+c)/4 for a, b, c in zip(*out[i-1:i+2]))
                          for i in range(1, n)] + [out[-1]]
    return out


def crest(t):
    """Roof height along the wing. The peak sits over the central hall."""
    s = (t/.52 if t < .52 else (1-t)/.48)
    return 9.5 + 16.5*(1-cos(pi*min(1, s)))/2


def section(f, b, t):
    """Shell points from the head of the front glass over the roof to the back wall."""
    h, d = crest(t), hypot(b[0]-f[0], b[1]-f[1])
    ux, uy = (b[0]-f[0])/d, (b[1]-f[1])/d
    lip = min(6.5, .13*d+1.2)
    pts = [(0, .56*h), (-.8*lip, .60*h), (-lip, .655*h), (-.86*lip, .72*h), (-.25*lip, .80*h),
           (.1*d, .885*h), (.24*d, .965*h), (.42*d, h), (.64*d, .955*h), (.84*d, .85*h),
           (d+.7, .72*h), (d+.7, .66*h), (d, .65*h)]
    return [(f[0]+ux*u, f[1]+uy*u, z) for u, z in pts]


def wing():
    rng = Random(38)
    front, back = resample(FRONT, N), resample(BACK, N)
    rings = [section(front[i], back[i], i/N) for i in range(N+1)]
    shade = ['5e666b', '878f94', 'a5acb0', PALE, PALE, SILVER, PALE, SILVER, 'aab1b4', SILVER, '8c9498', '6c7479']
    for i in range(N):
        p, q = rings[i], rings[i+1]
        for k, c in enumerate(shade):
            tone = c if k < 3 or rng.random() < .72 else 'bcc2c4'
            skin.face(tone, [p[k], q[k], q[k+1], p[k+1]])
        # Standing seams over the shell, one per station.
        for k in range(2, 10):
            lift = lambda v, dx: (v[0]+dx, v[1], v[2]+.13)
            skin.face(SEAM, [lift(p[k], 0), lift(p[k], .32), lift(p[k+1], .32), lift(p[k+1], 0)])
        # A long slot of light follows the nose of the wing.
        a, b = [tuple(u+(v-u)*.30 for u, v in zip(r[4], r[5])) for r in (p, q)]
        c, d = [tuple(u+(v-u)*.62 for u, v in zip(r[4], r[5])) for r in (q, p)]
        up = lambda v: (v[0], v[1]-.05, v[2]+.12)
        (lamp if i % 5 in (1, 2) else glass).face('516674', [up(v) for v in (a, b, c, d)])
        h0, h1 = p[0][2], q[0][2]
        wall = Bay(front[i], front[i+1])
        w = wall.width
        skin.wall(front[i], front[i+1], BASE, .5, '6f7173', '8d8f90')
        for lo, hi, mat in ((0, .34, glass), (.34, .42, skin), (.42, .8, glass), (.8, 1, glass)):
            lit = mat is glass and lo < .5 and rng.random() < .34
            tint = '9aa0a3' if mat is skin else rng.choice(['4d6675', '56707f', '47606f', '5c7785'])
            (lamp if lit else mat).face([tint, tint, '30434f', '30434f'] if mat is glass else tint, [
                wall.at(0, .5+lo*(h0-.5)), wall.at(w, .5+lo*(h1-.5)),
                wall.at(w, .5+hi*(h1-.5)), wall.at(0, .5+hi*(h0-.5))])
        for j in range(3):
            wall.ledge(skin, 'c5cacc' if j == 0 else '7d878d', w*j/3, .22 if j == 0 else .1, .5,
                       h0+(h1-h0)*j/3-.02, .4 if j == 0 else .14)
        wall.panel(skin, 'aeb4b7', 0, w, 3.3, 3.55, .16)
        # Back wall in ribbed metal with one strip window.
        rear = Bay(back[i+1], back[i])
        h0, h1 = q[-1][2], p[-1][2]
        rear.panel(skin, '8b9296', 0, rear.width, BASE, 1.2)
        skin.face(['9ba2a6']*2+['828a8f']*2, [rear.at(0, 1.2), rear.at(rear.width, 1.2),
                                          rear.at(rear.width, h1), rear.at(0, h0)])
        rear.panel(lamp if rng.random() < .25 else glass, '455b69', 0, rear.width, 3.2, 5, .06)
        rear.panel(skin, '737c81', 0, .22, 1.2, h0, .1)
    for ring, f, b, flip in ((rings[0], front[0], back[0], False), (rings[-1], front[-1], back[-1], True)):
        cap = [(*f, BASE), *ring, (*b, BASE)]
        skin.face('a2a9ad', cap if flip else cap[::-1])
    return front, back


def hall():
    """Glazed central hall behind a white frame that leans over the plaza."""
    x0, x1, yf, yb = -4, 46, -68, -22
    # Raked glass, 50 m wide.
    cols, rows = 20, 9
    zs = [.4+(26.6-.4)*k/rows for k in range(rows+1)]
    face = lambda x, z, d=0: (x, yf-.13*z-d, z)
    rng = Random(9)
    for i in range(cols):
        a, b = [x0+(x1-x0)*(i+k)/cols for k in (0, 1)]
        for k in range(rows):
            lit = rng.random() < (.55 if k < 3 else .2)
            tint = rng.choice(['587586', '4c6878', '63808f', '6d8b99'])
            (lamp if lit else glass).face([tint]*2+['415967']*2, [face(a, zs[k]), face(b, zs[k]), face(b, zs[k+1]), face(a, zs[k+1])])
        skin.face('d6d9d8', [face(a, .4, .16), face(a+.2, .4, .16), face(a+.2, 26.6, .16), face(a, 26.6, .16)])
    for z in zs[1:]:
        skin.face('aab2b5', [face(x0, z-.13, .2), face(x1, z-.13, .2), face(x1, z+.05, .2), face(x0, z+.05, .2)])
    skin.wall((x0, yf), (x1, yf), BASE, .4, '7a7c7d', '97999a')
    top = [face(x0, 26.6), face(x1, 26.6), (x1, yb, 26.6), (x0, yb, 26.6)]
    skin.face(PALE, top)
    for x, order in ((x0, 1), (x1, -1)):
        side = [(x, yb, 0), (x, yf, 0), face(x, 26.6), (x, yb, 26.6)]
        skin.face('b9bfc1', side[::order])
    # The leaning frame: two raked legs, a deep head beam and a lower tie.
    foot, head, rise = -72.5, -82, TOP-2
    lean = lambda x, z: (x, foot+(head-foot)*z/rise, z)
    sections = ((x0-8, x0-3), (x1+9, x1+2))
    for lo, hi in sections:
        for k in range(8):
            za, zb = BASE+(rise-BASE)*k/8, BASE+(rise-BASE)*(k+1)/8
            pt = lambda z: lean(lo+(hi-lo)*max(0, z)/rise, z)
            a, b = pt(za), pt(zb)
            q = [[(p[0]+sx*1.5, p[1]+sy, p[2]) for sx, sy in ((-1, 0), (1, 0), (1, 4.2), (-1, 4.2))] for p in (a, b)]
            for m in range(4):
                n = (m+1) % 4
                skin.face(WHITE if m != 2 else 'c4c6c4', [q[0][m], q[0][n], q[1][n], q[1][m]])
    a, b = lean(x0-4.6, rise), lean(x1+3.7, rise)
    beam = [(a[0], a[1]), (b[0], b[1]), (b[0], b[1]+9), (a[0], a[1]+9)]
    solid(skin, WHITE, beam, rise-3.2, TOP, bottom=True)
    for j in range(1, 12):
        x = a[0]+(b[0]-a[0])*j/12
        skin.box('c9ccca', x, a[1]+4.5, .1, 9.06, rise-3.24, TOP+.02)
        lamp.box('e8dcc0', x-2, a[1]+4.5, .5, .5, rise-3.3, rise-3.19)
    # Roof plane from the head beam back to the shell, in white panels.
    for j in range(10):
        xa, xb = [a[0]+(b[0]-a[0])*(j+k)/10 for k in (.04, .96)]
        pa, pb = (a[1]+9, TOP-.5), (yb, 26.9)
        skin.face(WHITE, [(xa, *pa), (xb, *pa), (xb, *pb), (xa, *pb)])
        skin.face('b3b8b9', [(xa, pb[0], pb[1]-.5), (xb, pb[0], pb[1]-.5), (xb, pa[0], pa[1]-.6), (xa, pa[0], pa[1]-.6)])
    # Doors below a thin canopy on slender columns.
    skin.box('d9dbd9', 21, -74.5, 34, 9, 4.6, 5)
    lamp.box('efe2c4', 21, -74.5, 32, .3, 4.52, 4.6)
    for x in (6, 16, 26, 36):
        skin.box('e1e2e0', x, -78, .34, .34, BASE, 4.6)
    for j in range(8):
        x = 7+j*4
        skin.box(INK, x, -68.7, 3.2, 1.2, 0, 3.4)
        for s in (-.76, .76):
            glass.box('6f8d9b', x+s, -69.3, 1.36, .12, .1, 2.9)
            skin.box('c9ced0', x+s*.2, -69.42, .06, .1, .8, 1.9)
    for k in range(3):
        skin.box('a4a29d', 21, -76.6-.4*k, 42-1.5*k, 16+.8*k, BASE, .32-.13*k)


def planetarium():
    """Elliptical skirt of 63 by 48 m around the metal dome of the 25 m screen."""
    cx, cy, n, tilt = -10.5, 97.3, 48, -.10
    def ring(rx, ry):
        return [(cx+rx*cos(a)*cos(tilt)-ry*sin(a)*sin(tilt), cy+rx*cos(a)*sin(tilt)+ry*sin(a)*cos(tilt))
                for a in (2*pi*i/n for i in range(n))]
    def band(c0, c1, a, b, za, zb, mat=None):
        for i in range(n):
            j = (i+1) % n
            c = (c0, c1) if i % 2 else (c1, c0)
            (mat or skin).face([c[0]]*2+[c[1]]*2, [(*a[i], za), (*a[j], za), (*b[j], zb), (*b[i], zb)])
    outer = ring(31.3, 23.6)
    band('77797a', '8b8d8e', outer, outer, BASE, .5)
    rng = Random(4)
    for i, bay in enumerate(bays(outer)):
        lit = rng.random() < .35
        (lamp if lit else glass).face(['5a7482']*2+['34474f']*2, [bay.at(0, .5), bay.at(bay.width, .5), bay.at(bay.width, 4.4), bay.at(0, 4.4)])
        bay.ledge(skin, 'c5cacc', 0, .28, .5, 4.4, .3)
    band('9aa1a4', '9aa1a4', outer, ring(32.5, 24.8), 4.4, 4.4)
    band(PALE, SILVER, ring(32.5, 24.8), ring(32.7, 25), 4.4, 5.3)
    band(SILVER, PALE, ring(32.7, 25), ring(24, 19.6), 5.3, 8.4)
    band('aeb5b8', 'bfc5c7', ring(24, 19.6), ring(16.2, 16.2), 8.4, 9.6)
    band('56646c', '56646c', ring(15.6, 15.6), ring(15.6, 15.6), 9, 10.6, lamp)
    m = 9
    radius = lambda k: 15.9*cos(k*pi/2/m)
    level = lambda k: 10.4+11.2*sin(k*pi/2/m)
    band('8d9599', '8d9599', ring(15.4, 15.4), ring(15.9, 15.9), 10.3, 10.4)
    for k in range(m-1):
        band('c9cdce' if k % 2 else 'b9bfc2', 'd5d8d8', ring(radius(k), radius(k)), ring(radius(k+1), radius(k+1)), level(k), level(k+1))
    skin.face(PALE, [(*p, level(m-1)) for p in ring(radius(m-1), radius(m-1))])
    # Entrance on the museum side.
    skin.box('dddfdd', -12, 70.5, 14, 7, 3.7, 4.2)
    for x in (-18, -6):
        skin.box('dddfdd', x, 67.6, .4, .4, BASE, 3.7)
    lamp.box('d9cbb0', -12, 73.2, 8, .5, .2, 3.1)
    for x in (-16, -14, -12, -10, -8):
        skin.box(INK, x, 72.8, .16, .5, 0, 3.2)


def plant(front, back):
    # Smoke vents and service boxes sit on the falling half of the roof.
    for i in range(8, N-6, 5):
        t = i/N
        f, b, h = front[i], back[i], crest(t)
        x, y = [f[k]+(b[k]-f[k])*.72 for k in (0, 1)]
        skin.box('8f989d', x, y, 4.2, 2.6, .86*h, .93*h+1.3)
        skin.box('6d777d', x, y, 3.8, 2.2, .93*h+1.3, .93*h+1.42)


def build():
    global glass, skin, lamp
    bpy.ops.wm.read_factory_settings(use_empty=True)
    glass = Finish('Museum glazing', .25, .3)
    skin = Finish('Metal shell and white frame', .46, .3)
    lamp = Finish('Hall window glow', .33, .15, (.62, .5, .32))
    front, back = wing()
    hall()
    planetarium()
    plant(front, back)
    for finish in (glass, skin, lamp):
        finish.build()


if __name__ == '__main__':
    build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format='GLB', export_yup=True,
                              export_vertex_color='ACTIVE', export_texcoords=False,
                              export_animations=False)
