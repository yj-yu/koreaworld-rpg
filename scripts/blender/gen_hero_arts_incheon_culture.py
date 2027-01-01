"""Incheon Culture and Arts Center, Guwol-dong. Metres, plaza front -Y (south).

A long block of 64 by 95 m with a pale patina roof edge. The hall and its
stage tower stand out of a coffered roof grid of 8.5 m, a sloped skylight runs
behind the south edge, and a fan shaped small hall stands southwest of it.
The plan of the roofs follows the satellite picture, moved back by its lean.
Facades, heights and floor levels are estimates.
"""
from math import cos, pi, sin
from pathlib import Path
from random import Random
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Bay, Finish, rect, solid

GLB = Path(__file__).resolve().parents[2] / 'public/models/heroes/arts-incheon-culture.glb'
X, Y, BASE, ROOF, MODULE = 32, 47, -7, 20, 8.5
GRANITE, PALE, JOINT, DARK = 'cbc5b8', 'dcd8cd', '948d81', '2f3f45'
PATINA, EDGE, MOSS = '7a9f90', 'b0c9be', '70755c'
TINTS = ['3f5a62', '4b6a70', '557479', '39525b']
rng = Random(1994)


def pane(bay, u, w, lo, hi, chance, off=.05):
    lit = rng.random() < chance
    c = 'a8946c' if lit else rng.choice(TINTS)
    (glow if lit else glass).face([c, c, DARK, DARK], [bay.at(a, h, off) for a, h in
                                                       [(u, lo), (u+w, lo), (u+w, hi), (u, hi)]])


def parapet(plan, z, h=.9, t=.7, color=PALE):
    """Raised roof edge that follows any convex or concave outline."""
    n = len(plan)
    inner = []
    for i in range(n):
        (ax, ay), (bx, by), (cx, cy) = plan[i-1], plan[i], plan[(i+1) % n]
        l1, l2 = ((bx-ax)**2+(by-ay)**2)**.5, ((cx-bx)**2+(cy-by)**2)**.5
        n1, n2 = (-(by-ay)/l1, (bx-ax)/l1), (-(cy-by)/l2, (cx-bx)/l2)
        k = t/max(.3, 1+n1[0]*n2[0]+n1[1]*n2[1])
        inner.append((bx+k*(n1[0]+n2[0]), by+k*(n1[1]+n2[1])))
    for i in range(n):
        j = (i+1) % n
        a, b, c, d = plan[i], plan[j], inner[j], inner[i]
        stone.face(color, [(*a, z-.3), (*b, z-.3), (*b, z+h), (*a, z+h)])
        stone.face(color, [(*a, z+h), (*b, z+h), (*c, z+h), (*d, z+h)])
        stone.face(JOINT, [(*d, z+h), (*c, z+h), (*c, z), (*d, z)])


def courses(bay, lo, hi, color, step=1.7, module=4.25, skip=0):
    """Stone courses with open joints on a plain wall."""
    n = max(1, round((hi-lo)/step))
    for i in range(n):
        z, t = lo+i*(hi-lo)/n, (hi-lo)/n
        d = rng.choice((-4, 0, 3))
        bay.panel(stone, bytes(min(255, v+d) for v in bytes.fromhex(color)).hex(), 0, bay.width, z+.05, z+t, .03)
    m = max(1, round(bay.width/module))
    for i in range(1, m):
        bay.panel(stone, JOINT, i*bay.width/m-.03, .06, lo, hi, .05)


def main_block():
    solid(stone, PATINA, rect(0, 0, 2*X, 2*Y), BASE, ROOF)
    for i, (a, b) in enumerate([((-X, -Y), (X, -Y)), ((X, -Y), (X, Y)), ((X, Y), (-X, Y)), ((-X, Y), (-X, -Y))]):
        bay = Bay(a, b)
        w = bay.width
        if i == 0:
            continue
        n = round((w-4)/4.25)
        s = (w-4)/n
        bay.panel(stone, GRANITE, 0, w, BASE, ROOF, .02)
        for k in range(n):
            u = 2+k*s
            # Tall window slots between granite piers.
            for lo, hi in ((.6, 5.2), (6, 10.4), (11.2, 15.8)):
                if i == 2 and 4 < k < n-5:
                    continue
                pane(bay, u+.75, s-1.5, lo, hi, .12)
                bay.panel(stone, JOINT, u+.75, s-1.5, lo+(hi-lo)*.32, lo+(hi-lo)*.32+.09, .09)
                bay.panel(stone, JOINT, u+s/2-.04, .08, lo, hi, .09)
            bay.panel(stone, '8e9c94', u+.75, s-1.5, 5.2, 6, .06)
            bay.panel(stone, '8e9c94', u+.75, s-1.5, 10.4, 11.2, .06)
            bay.ledge(stone, PALE, u-.4, .8, BASE, 17, .55)
        bay.ledge(stone, PALE, w-2.4, .8, BASE, 17, .55)
        for z in (17, 18.6):
            bay.panel(stone, JOINT, 0, w, z, z+.07, .05)
        if i == 2:                              # stage doors on the north
            for u in (w/2-9, w/2+1):
                bay.panel(stone, '6b7678', u, 8, BASE, 5, .08)
                for k in range(6):
                    bay.panel(stone, '58626a', u, 8, k*.8, k*.8+.06, .11)
    # Pale metal roof edge, wider on the plaza side.
    for s in (-1, 1):
        stone.box(EDGE, s*(X-.5), 0, 2, 2*Y+1, ROOF-1.2, ROOF+.9)
    stone.box(EDGE, 0, Y-.5, 2*X-3, 2, ROOF-1.2, ROOF+.9)
    # The south edge is a folded cap.
    y0, y1, y2 = -Y-.5, -Y+1, -Y+2.6
    a, b = -X-.54, X+.54
    stone.face(EDGE, [(a, y0, ROOF-1.4), (b, y0, ROOF-1.4), (b, y0, ROOF+.6), (a, y0, ROOF+.6)])
    stone.face('bfdccd', [(a, y0, ROOF+.6), (b, y0, ROOF+.6), (b, y1, ROOF+1.5), (a, y1, ROOF+1.5)])
    stone.face('93b9a7', [(a, y1, ROOF+1.5), (b, y1, ROOF+1.5), (b, y2, ROOF+.9), (a, y2, ROOF+.9)])
    for x, q in ((a, 1), (b, -1)):
        p = [(x, y2, ROOF-1.4), (x, y0, ROOF-1.4), (x, y0, ROOF+.6), (x, y1, ROOF+1.5), (x, y2, ROOF+.9)]
        stone.face(EDGE, p if q < 0 else p[::-1])
    stone.face('7d8f86', [(a, y2, ROOF-1.4), (b, y2, ROOF-1.4), (b, y0, ROOF-1.4), (a, y0, ROOF-1.4)])


def coffer(x, y, w, d, nx, ny):
    """Open concrete frame over a roof light."""
    z = ROOF+.05
    glass.box('22302f', x, y, w-.6, d-.6, z-.1, z+.12)
    for i in range(nx+1):
        stone.box('cfd3c8', x-w/2+.3+i*(w-.6)/nx, y, .6 if i in (0, nx) else .5, d, z, z+1.1)
    for i in range(ny+1):
        stone.box('cfd3c8', x, y-d/2+.3+i*(d-.6)/ny, w, .6 if i in (0, ny) else .5, z, z+1.05)


def roofscape():
    for k in range(6):
        y = 22-k*MODULE
        coffer(-20.4, y, 5.6, 6, 2, 2)
        coffer(23, y, 4.6, 6, 2, 2)
    for k in range(4):
        x = -11+k*MODULE
        coffer(x, -22, 6, 3, 2, 1)
        coffer(x, -28.4, 6, 6.2, 2, 2)
    for k in range(6):
        x = -19.5+k*MODULE
        stone.box('85857a', x, -35, 7.2, 5.4, ROOF, ROOF+1.5)
        stone.box('98978a', x, -35, 6.4, 4.6, ROOF+1.5, ROOF+1.6)
    for x in (-19.5, 23):
        stone.box('a7a493', x, -28.4, 6.6, 6, ROOF, ROOF+1.3)
    # Long sloped skylight that lights the foyer.
    a, b, s, n = -X+4, X-3, ROOF+.9, 34
    for i in range(n):
        x0, x1 = a+i*(b-a)/n, a+(i+1)*(b-a)/n
        c = rng.choice(['c3cbc9', 'b4bfbe', 'd2d6d1'])
        glass.face(c, [(x0+.05, -44.4, s), (x1-.05, -44.4, s), (x1-.05, -40.4, s+1.6), (x0+.05, -40.4, s+1.6)])
        stone.box('eef0ea', x0, -40.3, .12, .3, ROOF, s+1.65)
    stone.face('5f6d69', [(b, -40.4, ROOF), (a, -40.4, ROOF), (a, -40.4, s+1.6), (b, -40.4, s+1.6)])
    stone.face('9aa59f', [(a, -44.5, s-.05), (b, -44.5, s-.05), (b, -40.4, s+1.54), (a, -40.4, s+1.54)])
    # Auditorium with cut north corners and a bowed south end.
    arc = [(-16+34*i/10, -13.2-3.1*sin(pi*i/10)) for i in range(11)]
    plan = arc+[(18, 15.5), (14, 20), (-7, 20), (-10, 15.5), (-16, 15.5)]
    solid(stone, MOSS, plan, ROOF, 27)
    for a_, b_ in zip(plan, plan[1:]+plan[:1]):
        bay = Bay(a_, b_)
        if a_[1] < 15.6:
            courses(bay, ROOF, 26.7, GRANITE, 2.2, 4.4)
    parapet(plan, 27)
    # Stage tower and its lift house.
    tower = [(-15.5, 18.5), (19.5, 18.5), (19.5, 42.5), (-15.5, 42.5)]
    solid(stone, MOSS, tower, ROOF, 32)
    for a_, b_ in zip(tower, tower[1:]+tower[:1]):
        courses(Bay(a_, b_), ROOF, 31.7, GRANITE, 2.4, 4.4)
    parapet(tower, 32)
    solid(stone, '6d745a', rect(2, 30, 8, 6), 32, 37)
    for a_, b_ in zip(rect(2, 30, 8, 6), rect(2, 30, 8, 6)[1:]+rect(2, 30, 8, 6)[:1]):
        courses(Bay(a_, b_), 32, 36.8, PALE, 1.6, 4)
    parapet(rect(2, 30, 8, 6), 37, .5, .5)
    bay = Bay((-10, 18.5), (-5, 18.5))
    bay.panel(stone, '59666a', 1, 1.1, 27, 29.2, .1)
    stone.box('c9ccc8', -11.5, 12, 2.2, 3, 27, 28.6)       # vent


def front():
    """Recessed glass foyer behind the plaza columns."""
    # Side cheeks, ceiling and glass line.
    bay = Bay((-X, -Y), (X, -Y))
    w = bay.width
    n = 6
    s = (w-13)/n
    for u in (0, w-6.5):
        courses(Bay((-X+u, -Y), (-X+u+6.5, -Y)), BASE, 18.6, GRANITE)
        for z in (1.2, 6.6, 12):
            pane(Bay((-X+u, -Y), (-X+u+6.5, -Y)), 1.9, 2.7, z, z+3.8, .3, .07)
    for k in range(n):
        u = 6.5+k*s
        m = 5
        for j in range(m):
            for z, h, p in ((0 if j not in (1, 2, 3) or k not in (1, 2, 3, 4) else 3.1, 4.6, .9), (5.3, 10.6, .4), (11.3, 17, .22)):
                pane(bay, u+.55+j*(s-1.1)/m, (s-1.1)/m-.08, z, h, p, .06)
            bay.panel(stone, 'aeb8b4', u+.5+j*(s-1.1)/m, .1, 0, 17, .16)
        for z in (4.6, 10.6):
            bay.panel(stone, '9aa9a3', u, s, z, z+.7, .1)
        for z in (3, 7.9, 14.1):
            bay.panel(stone, 'aeb8b4', u, s, z, z+.1, .15)
    bay.panel(stone, PALE, 6.5, w-13, 17, 18.6, .08)
    for k in range(n+1):                                    # square granite columns
        x = -X+6.5+k*s
        stone.box(PALE, x, -Y-2.2, 1.5, 1.5, -.1, 18.5)
        stone.box(GRANITE, x, -Y-2.2, 1.9, 1.9, -.1, .9)
        stone.box(JOINT, x, -Y-2.2, 1.54, 1.54, 6.2, 6.28)
        stone.box(JOINT, x, -Y-2.2, 1.54, 1.54, 12.3, 12.38)
    stone.box(PALE, 0, -Y-1.7, w-11, 3.4, 18.5, 19.9)       # beam over the columns
    # Entrance porch with glazed doors.
    stone.box('b9ccc4', 0, -Y-3.2, 33, 6.4, 3.55, 4.05)
    stone.box('6f7d78', 0, -Y-3.2, 32, 5.8, 3.48, 3.56)
    for i in range(8):
        glow.box('f0dfb6', -14+4*i, -Y-3.6, .9, .9, 3.4, 3.49)
    for i in range(16):
        x = -14.4+1.92*i
        glow.box('b79f73', x, -Y-.32, 1.6, .06, .08, 2.7)
        stone.box('4a565a', x+.94, -Y-.3, .14, .16, 0, 3.1)
        stone.box('d9dcd8', x+(.55 if i % 2 == 0 else -.55), -Y-.42, .05, .08, .85, 1.75)
    stone.box('4a565a', 0, -Y-.3, 30.8, .18, 2.7, 3.1)
    # Paved terrace and steps down to the plaza.
    stone.box('b9b1a2', 0, -Y-5, 64, 10.4, BASE, -.02)
    for k in range(5):
        stone.box('a49c8e', 0, -Y-1.2-2.1*k, 64, .1, -.03, 0)
    for k in range(16):
        stone.box('c5beb0' if k % 2 else 'b1a99b', 0, -Y-10.3-.36*k, 56, .37, BASE, -.16*(k+1))
    for x in (-30, 30):
        stone.box(PALE, x, -Y-12.6, 4, 6.4, BASE, .55)
        stone.box('5f6a5c', x, -Y-12.6, 3.2, 5.6, .55, .6)
        for y in (-Y-10.4, -Y-15):
            stone.box('4d585b', x, y, .16, .16, .55, 4)
            glow.box('f3e2b8', x, y, .42, .42, 4, 4.6)
    for x in (-14, 14):
        for dz in (.5, .9):
            rail(x, dz)
        for k in range(5):
            stone.box('7c8486', x, -Y-10.2-1.4*k, .06, .06, -.64*k-.2, .9-.64*k)


def rail(x, dz):
    p, q = (-Y-10.1, dz), (-Y-16, dz-2.65)
    for s in (-1, 1):
        f = [(x+.03*s, p[0], p[1]), (x+.03*s, q[0], q[1]), (x+.03*s, q[0], q[1]+.06), (x+.03*s, p[0], p[1]+.06)]
        stone.face('7c8486', f if s < 0 else f[::-1])


def pergola():
    """Rows of beams that reach from the long walls to outer posts."""
    for s in (-1, 1):
        for k in range(14):
            y = 46-4.25*k
            stone.box(PALE, s*37.4, y, 10.8, .55, 6.6, 7.5)
            stone.box(PALE, s*42.3, y, .9, .7, BASE, 6.6)
        stone.box(EDGE, s*42.3, 18.4, .5, 56.4, 7.5, 7.9)


def small_hall():
    rear = [(-43.5, -81), (-36.5, -80.8), (-36.5, -76), (-26, -67), (-21.6, -67), (-21.6, -59.5), (-43.5, -59.5)]
    c = (-35.6, -68)
    arc = [(c[0]+24.3*cos(t), c[1]+24.3*sin(t)) for t in [-pi/2+i*pi/2/14 for i in range(15)]]
    fan = [(-36.5, -92.3)]+arc+[(-26, -67), (-36.5, -76)]
    low, high = -9, 9.5
    solid(stone, MOSS, rear, low, high)
    solid(stone, MOSS, fan, low, 6.6)
    solid(stone, 'a9a698', [(-43.5, -94), (-36.5, -94), (-36.5, -80.8), (-43.5, -80.8)], low, 1.5)
    parapet(rear, high)
    parapet(fan, 6.6)
    parapet([(-43.5, -94), (-36.5, -94), (-36.5, -80.8), (-43.5, -80.8)], 1.5, .7)
    for plan, z in ((rear, high), (fan, 6.6)):
        for i, (a, b) in enumerate(zip(plan, plan[1:]+plan[:1])):
            bay = Bay(a, b)
            if plan is rear and i in (1, 2, 3) or plan is fan and i >= 15:
                continue
            courses(bay, low, z-.3, GRANITE, 1.8, 3.6)
            if plan is fan and 3 <= i <= 14:                # curved glazed foyer
                for lo, hi, p in ((-6.4, -3.4, .8), (-2.5, 1, .35)):
                    pane(bay, .2, bay.width-.4, lo, hi, p, .08)
                bay.ledge(stone, PALE, -.2, .4, low, 1.6, .5)
                bay.ledge(stone, PALE, -.25, bay.width+.5, 1.2, 1.8, .55)
                bay.panel(stone, '9aa9a3', .2, bay.width-.4, -3.4, -2.5, .1)
    bay = Bay((-43.5, -59.5), (-43.5, -81))
    for i in range(4):
        pane(bay, 2.2+4.6*i, 2.4, -1, 2.6, .3, .07)


if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = 'METRIC'
    stone = Finish('Granite, concrete and roofs', .8, .03)
    glass = Finish('Foyer glazing', .28, .25)
    glow = Finish('Foyer and lamp glow', .4, .05, (.76, .56, .31))
    main_block()
    roofscape()
    front()
    pergola()
    small_hall()
    for mat in (stone, glass, glow):
        # The pivot is the plaza front, where the ground is level with the doors.
        mat.vertices = [(x, y+Y, z) for x, y, z in mat.vertices]
        mat.build()
    bpy.ops.export_scene.gltf(filepath=str(GLB), export_format='GLB', export_yup=True,
                              export_vertex_color='ACTIVE', export_texcoords=False,
                              export_extras=True, export_animations=False)
