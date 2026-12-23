"""Gyeonggi Arts Center, Suwon. Metres, +z faces the plaza to the south-southeast.

Grand theatre with its fly tower on the right, small theatre on the left, the
convention hall behind and a low gallery between them, on the mapped outlines.
Heights, colonnade, stone, roofs and lights are estimates.
"""
from gen_hero_suwon_station import Kit

STONE, LIGHT, SHADE, ROOF = 'c9bda8', 'dcd3c2', '9e9484', '6f7a78'


def stone_wall(k, bay, lo, hi, course=1.8, joint=4.2):
    """Granite face with shallow joints."""
    w = bay.width
    n = max(1, round(w/joint))
    for i in range(n):
        bay.panel(k.s, k.rng.choice([STONE, STONE, 'cec3b0', 'c3b7a2']), i*w/n, w/n, lo, hi, .03)
        bay.panel(k.s, SHADE, i*w/n, .07, lo, hi, .05)
    h = lo+course
    while h < hi-.4:
        bay.panel(k.s, 'b2a694', 0, w, h, h+.06, .06)
        h += course


def volume(k, plan, hi, blank=(), lo=-4.5, cap=.5):
    """Stone box on a mapped outline, listed so each wall reads left to right."""
    k.mass(k.s, STONE, plan, lo, hi)
    k.s.face('8f8f88', [(x, -z, hi+.03) for x, z in plan])
    out = []
    for i, (a, b) in enumerate(zip(plan, plan[1:]+plan[:1])):
        bay = k.edge(a, b)
        if i not in blank:
            stone_wall(k, bay, lo, hi)
        bay.ledge(k.s, LIGHT, -.2, bay.width+.4, hi-.3, hi+1, cap)
        out.append(bay)
    return out


def rect(x0, x1, z0, z1):
    return [(x0, z1), (x1, z1), (x1, z0), (x0, z0)]


def windows(k, bay, u0, u1, n, h, w=1.5, high=2, lit=.3):
    for i in range(n):
        u = u0+(i+.5)*(u1-u0)/n-w/2
        on = k.rng.random() < lit
        bay.panel(k.s, LIGHT, u-.2, w+.4, h-.25, h+high+.2, .09)
        bay.panel(k.l if on else k.g, '7b8583' if on else '3f5159', u, w, h, h+high, .12)


def colonnade(k, x0, x1, back, front, height, cols, wing):
    """Tall square piers and a deep cornice before a glazed foyer."""
    s = k.edge((x0, back), (x1, back))
    w = x1-x0
    k.glazing(s, wing, w-wing, .5, height-.9, cols*3, 4, .5, mull='8d8674', depth=.08)
    s.panel(k.s, SHADE, wing, w-2*wing, -4, .5, .08)
    s.ledge(k.s, SHADE, wing, w-2*wing, 5.3, 5.9, .35)
    k.box(k.s, LIGHT, x0-.6, x1+.6, back, front, height, height+.8)
    k.box(k.s, STONE, x0-.2, x1+.2, back, front-.5, height+.8, height+2.4)
    k.box(k.s, LIGHT, x0-.9, x1+.9, back, front+.3, height+2.4, height+3)
    for i in range(cols+1):
        x = x0+.8+i*(w-1.6)/cols
        k.box(k.s, LIGHT, x-.65, x+.65, front-1.7, front-.4, -4, height)
        k.box(k.s, SHADE, x-.8, x+.8, front-1.85, front-.25, -4, .7)
        k.box(k.s, STONE, x-.85, x+.85, front-1.9, front-.2, height-.6, height)
        if i < cols:
            m = x+(w-1.6)/cols/2
            k.box(k.l, 'f0e2c0', m-.8, m+.8, front-3.2, front-2.6, height-.12, height-.01)
    # Entrance doors with a lit head.
    mid = w/2
    for i in range(-4, 4):
        s.panel(k.l if i % 2 else k.g, '8a8f86' if i % 2 else '475b65', mid+i*1.9+.06, 1.78, .5, 3.1, .13)
        s.ledge(k.s, 'b59a63', mid+i*1.9+.85, .08, 1.2, 2.2, .24)
    s.ledge(k.s, '4b4a45', mid-8.2, 16.4, 3.2, 3.6, 1.6)
    s.panel(k.l, 'efe0bd', mid-7.6, 15.2, 3.68, 4.1, .14)


def steps(k, x0, x1, back, front, n=5):
    k.box(k.s, 'b3aa9a', x0, x1, back, front, -4, .5)
    for i in range(n):
        k.box(k.s, 'bbb2a2' if i % 2 else 'aca391', x0-.3*(i+1), x1+.3*(i+1), front-.1, front+.38*(i+1), -4, .5-(i+1)*.5/n*1.5)


def grand(k):
    steps(k, 21.6, 70.8, 14, 22.4)
    # Foyer, auditorium rising toward the stage, fly tower, side and rear rooms.
    k.box(k.g, '42545e', 21.4, 71, 14, 17, .4, 13.4)
    hall = volume(k, rect(13.5, 77.2, -39, 14.4), 15.5, (0,))
    stone_wall(k, k.edge((13.5, 14.4), (21.6, 14.4)), -4.5, 15.5)
    stone_wall(k, k.edge((70.8, 14.4), (77.2, 14.4)), -4.5, 15.5)
    k.edge((21.6, 14.4), (70.8, 14.4)).panel(k.s, STONE, 0, 49.2, 13, 15.5, .03)
    colonnade(k, 21.4, 71, 17, 22, 12.4, 10, 1)
    windows(k, hall[3], 3, 50, 9, 1.6, 1.4, 2.4)
    windows(k, hall[3], 3, 50, 9, 8, 1.4, 2.4)
    x0, x1 = 22, 70
    # Ribbed metal roof climbs from the foyer to the tower.
    prof = [(10, 16.4), (6, 19), (-32, 23.4)]
    for (za, ha), (zb, hb) in zip(prof, prof[1:]):
        k.s.face(['8a9592', '8a9592', ROOF, ROOF], [(x0, -za, ha), (x1, -za, ha), (x1, -zb, hb), (x0, -zb, hb)])
        n = 24
        for i in range(n+1):
            x = x0+(x1-x0-.12)*i/n
            k.s.face('a5afab', [(x, -za, ha+.1), (x+.12, -za, ha+.1), (x+.12, -zb, hb+.1), (x, -zb, hb+.1)])
        for x, f in ((x0, 0), (x1, 1)):
            q = [(x, -za, 15.5), (x, -za, ha), (x, -zb, hb), (x, -zb, 15.5)]
            k.s.face(STONE, q if f == 0 else q[::-1])
    k.s.face(STONE, [(x1, 32, 15.5), (x0, 32, 15.5), (x0, 32, 23.4), (x1, 32, 23.4)])
    k.s.face(LIGHT, [(x0, -10, 15.5), (x1, -10, 15.5), (x1, -10, 16.4), (x0, -10, 16.4)])
    tower = volume(k, rect(28.6, 66.4, -50, -30), 30, lo=10)
    for bay in tower:
        for i in range(1, 6):
            bay.ledge(k.s, LIGHT, i*bay.width/6-.3, .6, 16, 29.6, .35)
        bay.panel(k.g, '3c4a50', .8, bay.width-1.6, 26.6, 28, .2)
    k.box(k.s, 'a7a69e', 38, 56, -45, -36, 30, 32.4)
    rear = volume(k, rect(28.6, 66.3, -54.5, -39), 13)
    windows(k, rear[2], 2, 36, 7, 7, 1.6, 1.6)
    k.box(k.s, '55595a', 41, 53, -54.75, -54.45, -.5, 5)        # stage loading doors
    link = volume(k, rect(66.3, 82.3, -35, -2), 11)
    windows(k, link[1], 14, 32, 4, 5.4)


def east_wing(k):
    east = volume(k, [(77.2, -2.5), (93.5, -2.5), (93.5, 1.2), (110.8, 1.2), (110.8, -26.5), (96.9, -26.5), (96.9, -29.9), (77.2, -29.9)], 10)
    windows(k, east[0], .8, 15.6, 4, 1.2, 2, 2.6, .5)
    windows(k, east[0], .8, 15.6, 4, 5.8, 2, 2)
    windows(k, east[2], .8, 16.6, 4, 1.2, 2, 2.6, .5)
    windows(k, east[2], .8, 16.6, 4, 5.8, 2, 2)
    windows(k, east[3], 1.5, 26, 6, 5.8, 2, 2)
    for x in (84, 96):
        k.box(k.s, 'a7a69e', x, x+7, -20, -11, 10, 12)


def small(k):
    steps(k, -60.4, -30, 27, 34.6)
    body = volume(k, rect(-65.2, -25.3, -12.4, 27.4), 13, (0,))
    stone_wall(k, k.edge((-65.2, 27.4), (-60.6, 27.4)), -4.5, 13)
    stone_wall(k, k.edge((-29.9, 27.4), (-25.3, 27.4)), -4.5, 13)
    k.box(k.g, '42545e', -60.8, -29.7, 27.2, 29.6, .4, 10.4)
    colonnade(k, -60.8, -29.7, 29.6, 34.2, 9.6, 6, .8)
    for i, u in ((1, 39), (3, 39)):
        windows(k, body[i], 2, u-1, 7, 1.6, 1.4, 2.2)
        windows(k, body[i], 2, u-1, 7, 7, 1.4, 2.2)
    top = volume(k, rect(-58, -32.5, -9, 13), 18.5, lo=10)
    for bay in top:
        for i in range(1, 4):
            bay.ledge(k.s, LIGHT, i*bay.width/4-.3, .6, 13.4, 18.2, .3)


def convention(k):
    conv = volume(k, [(-41.1, -12.6), (-27, -12.6), (-27, -21.4), (-13.9, -21.4), (-13.9, -23.7), (13.4, -23.7), (13.4, -48.4), (-14.4, -48.4), (-14.4, -44), (-27.9, -44), (-27.9, -38.4), (-41.1, -38.4)], 10.5)
    windows(k, conv[4], 1, 26.5, 7, 1.2, 2.4, 3, .5)
    windows(k, conv[4], 1, 26.5, 7, 6.2, 2.4, 2)
    windows(k, conv[6], 1, 27, 6, 5.8, 2, 2)
    windows(k, conv[10], 1, 13, 3, 5.8, 2, 2)
    k.box(k.s, 'a7a69e', -8, 6, -42, -33, 10.5, 12.6)


def gallery(k):
    gal = volume(k, [(-15.8, 3.4), (-11.1, 3.4), (-11.1, 7.2), (2, 7.2), (2, 3.4), (5.9, 3.4), (5.9, -9.9), (1.8, -9.9), (1.8, -13.6), (-11.3, -13.6), (-11.3, -10.1), (-15.8, -10.1)], 7.5)
    k.glazing(gal[2], 1.2, 11.9, .3, 5.6, 6, 2, .5, depth=.1)
    gal[2].ledge(k.s, LIGHT, .4, 12.3, 5.7, 6.3, 2.2)
    for i in range(3):
        x = -11+i*4.6
        k.mass(k.g, '5d747d', rect(x, x+3, -8, 2), 7.5, 8.6)


LEVELS = [(small, 3.2), (gallery, 1.3), (convention, 2.2), (east_wing, 3)]


if __name__ == '__main__':
    k = Kit('Gyeonggi Arts Center', 1991)
    grand(k)
    # The ground rises to both sides, so each wing has its own floor level.
    for part, up in LEVELS:
        start = [len(m.vertices) for m in (k.s, k.g, k.l)]
        part(k)
        for m, n in zip((k.s, k.g, k.l), start):
            m.vertices[n:] = [(x, y, h+up) for x, y, h in m.vertices[n:]]
    k.save('culture-gyeonggi-arts')
