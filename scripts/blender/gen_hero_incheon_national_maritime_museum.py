"""National Maritime Museum Incheon: a wave-shaped hall on the Wolmido shore.

Metres, plan points (x, z) with x east and z south, so Blender y = -z. The
roof edge, the flared louvre shell, the solar roof and the low north wing
follow the satellite picture. Heights come from its shadow and the four
storeys. Facade bays, glazing, doors and lighting are estimates.
"""
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_suwon_station import Kit
from gen_hero_uijeongbu_station import lerp

WHITE, CHALK, PALE, GREY, DARK, INK = 'eceeec', 'dfe2e1', 'c3c9cb', '93999b', '565f65', '263640'


def spline(pts, n):
    """Open Catmull-Rom curve through the points, n steps for each span."""
    p = [pts[0]] + list(pts) + [pts[-1]]
    out = []
    for i in range(1, len(p)-2):
        a, b, c, d = p[i-1:i+3]
        for s in range(n):
            t = s/n
            out.append(tuple(.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t
                                 + (3*b[k]-a[k]-3*c[k]+d[k])*t**3) for k in range(len(b))))
    return out + [tuple(pts[-1])]


class Site(Kit):
    """Kit with lofted strips between two curves in plan."""
    def strip(self, mat, low, high, a, h0, b, h1, base=None, skip=lambda i: False):
        """Curves run with the outside on the right hand, seen on a north-up map."""
        ha = h0 if isinstance(h0, list) else [h0]*len(a)
        hb = h1 if isinstance(h1, list) else [h1]*len(b)
        for i in range(len(a)-1):
            if skip(i):
                continue
            q = [(a[i][0], -a[i][1], ha[i]), (a[i+1][0], -a[i+1][1], ha[i+1]),
                 (b[i+1][0], -b[i+1][1], hb[i+1]), (b[i][0], -b[i][1], hb[i])]
            mat.face([low, low, high, high], q)

    def flat(self, mat, color, pts, h):
        p = [(x, -z, h) for x, z in pts]
        if sum(a[0]*b[1]-b[0]*a[1] for a, b in zip(p, p[1:]+p[:1])) < 0:
            p.reverse()
        mat.face(color, p)

    def slab(self, mat, color, x, z, w, d, angle, lo, hi):
        """Box with its long side turned by angle, in radians on the map."""
        from math import cos, sin
        c, s = cos(angle), sin(angle)
        pts = [(x+u*c-v*s, z+u*s+v*c) for u, v in ((-w/2, -d/2), (w/2, -d/2), (w/2, d/2), (-w/2, d/2))]
        return self.mass(mat, color, pts, lo, hi)


BASE, SILL, ROOF, TOP = -5, 5.4, 25, 26.4
M = lambda pts: [((x-600)/7.5, (y-600)/7.5) for x, y in pts]
# Pairs of roof edge and foot of the shell, from the north tip round the sea side.
SEA = M([(437, 266), (345, 308), (250, 355), (246, 420), (250, 490), (265, 570), (290, 635), (340, 705),
         (400, 760), (470, 803), (540, 827), (640, 830), (750, 818), (880, 795), (1000, 784), (1195, 787)])
FOOT = M([(437, 262), (340, 258), (160, 345), (152, 450), (160, 540), (178, 630), (198, 715), (222, 795),
          (258, 845), (330, 858), (450, 861), (640, 858), (760, 845), (885, 805), (1000, 787), (1195, 790)])
COURT = M([(1140, 532), (1080, 526), (1000, 527), (900, 538), (800, 560), (720, 595), (640, 640), (580, 670),
           (540, 680), (500, 676), (465, 665), (440, 640), (424, 610), (421, 570), (432, 520), (443, 470),
           (448, 400), (446, 330), (437, 266)])
WING = M([(445, 648), (462, 610), (505, 560), (575, 512), (660, 475), (760, 447), (860, 435), (990, 440)])


def shell(k):
    """White ribs sweep up from the promenade and close up toward the east."""
    n = 4
    top, foot = spline(SEA[2:], n), spline(FOOT[2:], n)
    tiers = 7
    rings = [[lerp(f, t, (j/tiers)**.92) for f, t in zip(foot, top)] for j in range(tiers+1)]
    rise = (ROOF-SILL)/tiers
    bold = [min(1, max(.18, (i-2)/10)) for i in range(len(top))]   # ribs open toward the south-west
    # Glazed ground floor under the first rib.
    inner = [lerp(f, t, .16) for f, t in zip(foot, top)]
    k.strip(k.s, DARK, DARK, foot, BASE, foot, .35)
    k.strip(k.s, 'b9b7b0', 'b9b7b0', foot, .35, inner, .35)
    for i in range(len(inner)-1):
        b = k.edge(inner[i], inner[i+1])
        k.glazing(b, 0, b.width, .35, SILL-.3, max(1, round(b.width/2.2)), 2, .4, w=.1)
    for j in range(tiers):
        lo = SILL+j*rise
        a, b = rings[j], rings[j+1]
        lip = [lo+.55+(rise-.55)*(1-s) for s in bold]
        if j == 0:
            k.strip(k.s, PALE, GREY, inner, SILL, a, SILL)
        else:
            k.strip(k.s, WHITE, WHITE, a, lo, a, lo+.05)
        k.strip(k.s, WHITE, WHITE, a, lo, a, [h-.12*s for h, s in zip(lip, bold)])
        # Flat top of the rib, then a dark window band behind it.
        k.strip(k.s, CHALK, WHITE, a, [h-.12*s for h, s in zip(lip, bold)], b, lip)
        k.strip(k.g, '31444e', '55707c', b, lip, b, lo+rise)
        if j % 2:
            k.strip(k.l, 'cdbb95', 'cdbb95', b, [h+.02 for h in lip], b, [h+.16*s+.02 for h, s in zip(lip, bold)],
                    skip=lambda i: i < 12)
    # Stepped end of the ribs, seen from the north.
    t = SEA[2]
    for j in range(tiers):
        (ax, az), (bx, bz) = rings[j][0], rings[j+1][0]
        lo, hi, lip = SILL+j*rise, SILL+(j+1)*rise, SILL+j*rise+.55+(rise-.55)*(1-bold[0])
        k.s.face(CHALK, [(t[0], -t[1], lo), (t[0], -t[1], hi), (bx, -bz, hi), (bx, -bz, lip), (ax, -az, lip-.02), (ax, -az, lo)])
    # Parapet, also over the two flat walls at the north tip.
    k.strip(k.s, WHITE, WHITE, rings[-1], ROOF, rings[-1], TOP)
    return foot


def tip(k):
    """North wall of the west wing with one tall window to the harbour."""
    k.mass(k.s, CHALK, [FOOT[0], FOOT[1], FOOT[2], SEA[2], SEA[1]], BASE, 9.5)
    for a, b in ((SEA[0], SEA[1]), (SEA[1], SEA[2])):
        w = k.edge(a, b)
        w.panel(k.s, WHITE, 0, w.width, 0, TOP)
        k.glazing(w, .8, w.width-.8, 11, 23.6, max(3, round(w.width/2)), 4, .4, depth=.05)
        w.ledge(k.s, WHITE, 0, w.width, ROOF-1, TOP, .5)
    rail = k.edge(FOOT[1], FOOT[2])
    k.rail(rail, 0, rail.width, 9.5, 3)


def court(k):
    """Concave glass front on the plaza, below a deep white roof edge."""
    line = spline(COURT, 3)
    k.strip(k.s, DARK, DARK, line, BASE, line, .3)
    for i in range(len(line)-1):
        b = k.edge(line[i], line[i+1])
        if b.width < .1:
            continue
        n = max(1, round(b.width/1.9))
        low = 7.6 if 4 <= i < 27 else .3
        for lo, hi in ((.3, 7.2), (7.9, 13), (13.7, 18.7), (19.4, 23.4)):
            if hi < low+1:
                continue
            k.glazing(b, 0, b.width, lo, hi, n, 1, .34, w=.12)
        for h in (7.2, 13, 18.7):
            b.panel(k.s, WHITE, 0, b.width, h, h+.7, .1)
        b.panel(k.s, WHITE, 0, b.width, 23.4, 24.4, .02)
    # Overhanging edge with a warm strip in its soffit.
    out = spline([(x+dx, z+dz) for (x, z), (dx, dz) in zip(COURT, NUDGE)], 3)
    k.strip(k.s, GREY, PALE, line, 24.4, out, 24.4)
    k.strip(k.s, WHITE, WHITE, out, 24.4, out, TOP)
    k.strip(k.l, 'e6d2a6', 'e6d2a6', line, 24.05, line, 24.3, skip=lambda i: i % 3 == 2)
    return line, out


NUDGE = [(.6, -1)]+[(0, -1.3)]*5+[(.2, -1.2)]*3+[(.8, -1)]+[(1, -.8)]+[(1.2, -.3)]*7+[(0, 0)]


def east(k):
    """Glazed end wall that leans out toward the parking court."""
    a, b = SEA[-1], COURT[0]
    peak = ((1198-600)/7.5, (735-600)/7.5)
    for p, q in ((a, peak), (peak, b)):
        w = k.edge(p, q)
        w.panel(k.s, DARK, 0, w.width, BASE, .3)
        k.glazing(w, .7, w.width-.7, .3, 23.8, max(4, round(w.width/2)), 5, .36)
        w.ledge(k.s, WHITE, 0, .7, 0, TOP, .5)
        w.ledge(k.s, WHITE, w.width-.7, .7, 0, TOP, .5)
        w.ledge(k.s, WHITE, 0, w.width, 23.8, TOP, .9)
        for h in (7.2, 13, 18.7):
            w.ledge(k.s, WHITE, .7, w.width-1.4, h, h+.5, .3)
        w.ledge(k.s, CHALK, w.width*.3, 7, 3.6, 4, 2.6)
    return peak


def roof(k, line, out, peak):
    ring = spline(SEA[2:], 4) + [peak] + line + [SEA[1]]
    k.flat(k.s, 'a9adab', ring, ROOF)
    edge = spline(SEA[2:], 4)
    k.strip(k.s, CHALK, CHALK, edge[::-1], ROOF, edge[::-1], TOP)
    k.strip(k.s, WHITE, WHITE, edge, TOP, [lerp(p, q, .9) for p, q in zip(edge, inset(edge, .7))], TOP)
    k.strip(k.s, WHITE, WHITE, out, TOP, line, TOP)
    k.strip(k.s, CHALK, CHALK, line[::-1], ROOF, line[::-1], TOP)
    # Solar rows on the east hall, cut in steps along the curve.
    for i in range(27):
        z = 547+i*8.8
        x0 = 1035 if z < 575 else 890 if z < 590 else 800 if z < 612 else 740 if z < 636 else 690 if z < 655 else 632
        x0 = 890 if 547 <= z < 575 else x0
        x1 = 1140 + (z-547)*.06
        q = M([(x0, z+(x1-x0)*-.02), (x1, z-10), (x1, z-4), (x0, z+6+(x1-x0)*-.02)])
        lo, hi = ROOF+.35, ROOF+1
        k.g.face('2d3d49', [(q[3][0], -q[3][1], lo), (q[2][0], -q[2][1], lo), (q[1][0], -q[1][1], hi), (q[0][0], -q[0][1], hi)])
        k.s.face(GREY, [(q[1][0], -q[1][1], lo-.3), (q[0][0], -q[0][1], lo-.3), (q[0][0], -q[0][1], hi), (q[1][0], -q[1][1], hi)])
    for i in range(16):
        z = 322+i*15.2
        x0, x1 = 324 + i*1.2, 404
        q = M([(x0, z), (x1, z-6), (x1, z+4), (x0, z+10)])
        lo, hi = ROOF+.35, ROOF+1.05
        k.g.face('2d3d49', [(q[3][0], -q[3][1], lo), (q[2][0], -q[2][1], lo), (q[1][0], -q[1][1], hi), (q[0][0], -q[0][1], hi)])
        k.s.face(GREY, [(q[1][0], -q[1][1], lo-.3), (q[0][0], -q[0][1], lo-.3), (q[0][0], -q[0][1], hi), (q[1][0], -q[1][1], hi)])
    # Pale deck, plant screens and the stair head on the bend.
    k.flat(k.s, CHALK, M([(262, 362), (318, 340), (326, 552), (276, 556)]), ROOF+.06)
    for q, h in (([(302, 602), (356, 598), (360, 656), (308, 660)], 2.6), ([(338, 625), (366, 623), (368, 655), (340, 657)], 3.4),
                 ([(322, 684), (358, 682), (360, 704), (324, 706)], 1.6)):
        for b in k.mass(k.s, WHITE, M(q), ROOF, ROOF+h):
            b.panel(k.s, DARK, .6, b.width-1.2, ROOF+.6, ROOF+h-.6, .03)
    k.flat(k.s, 'b7a78d', M([(405, 690), (590, 674), (590, 810), (490, 795), (420, 750)]), ROOF+.05)
    for i in range(8):
        x = 418+i*21
        k.mass(k.s, DARK, M([(x, 676+i*.5), (x+9, 676+i*.5), (x+9, 740+min(48, i*13)), (x, 740+min(48, i*13))]), ROOF, ROOF+1.7)
    k.mass(k.s, PALE, M([(606, 660), (616, 660), (622, 824), (612, 824)]), ROOF, ROOF+.8)


def inset(pts, d):
    """Shift an open curve to its left hand by d metres."""
    out = []
    for i, p in enumerate(pts):
        a, b = pts[max(0, i-1)], pts[min(len(pts)-1, i+1)]
        dx, dz = b[0]-a[0], b[1]-a[1]
        s = (dx*dx+dz*dz)**.5
        out.append((p[0]+dz/s*d, p[1]-dx/s*d))
    return out


def wing(k):
    """Low curved entrance hall on the plaza side with a planted roof."""
    n = 3
    front = spline(WING, n)
    h = 7.4
    ring = front + spline(COURT, 3)[3:28]
    k.flat(k.s, 'b9bdba', ring, h)
    k.strip(k.s, DARK, DARK, front[::-1], BASE, front[::-1], .2)
    rev = front[::-1]
    for i in range(len(rev)-1):
        b = k.edge(rev[i], rev[i+1])
        door = 5 <= i <= 8
        k.glazing(b, 0, b.width, .2, 5.7, max(1, round(b.width/1.7)), 2, .6 if door else .4, w=.1)
        b.ledge(k.s, WHITE, 0, b.width, 5.7, 7.7, .9)
        b.panel(k.l, 'e6d2a6', .1, b.width-.2, 5.35, 5.6, .1)
        if door:
            b.ledge(k.s, WHITE, 0, b.width, 3.4, 3.75, 3.2)
            b.panel(k.l, 'e6d2a6', .3, b.width-.6, 3.46, 3.6, 3.23)
            for u in (.2, b.width/2, b.width-.3):
                b.ledge(k.s, INK, u, .1, .2, 3.4, .15)
    # Closing wall at the east end of the hall.
    p, q = front[-1], spline(COURT, 3)[4]
    w = k.edge(q, p)
    w.panel(k.s, WHITE, 0, w.width, BASE, 7.7)
    k.glazing(w, 1, w.width-1, 1, 5.4, 4, 1, .4, depth=.05)
    for bed in ([(680, 552), (720, 520), (798, 498), (800, 528), (740, 545), (690, 562)],
                [(824, 490), (950, 472), (958, 498), (840, 518), (824, 512)]):
        for b in k.mass(k.s, WHITE, M(bed), h, h+.5):
            pass
        c = [sum(v[i] for v in bed)/len(bed) for i in (0, 1)]
        k.flat(k.s, '55683f', M([lerp(v, c, .06) for v in bed]), h+.55)


if __name__ == '__main__':
    k = Site('Maritime museum', 2024, (.75, .62, .42))
    shell(k)
    tip(k)
    line, out = court(k)
    peak = east(k)
    roof(k, line, out, peak)
    wing(k)
    k.save('incheon-national-maritime-museum')
