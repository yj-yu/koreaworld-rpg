"""Chojijin on Ganghwa, the restored oval battery above the strait.

World frame: blender x east, y north. The outline follows the mapped fort.
The 4 m wall, three gun places and about 100 musket loops are documented.
The gate side and the large gun house follow a satellite picture, the grass
mound, broad steps, tan stone and propped pines a tourism photo. Sizes are
estimates.
"""
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_fort_ganghwa_gwangseongbo import Ground, Site, Vector, cos, dondae, flight, hypot, pi, plane_at, prism, ray, save, shelter, sin, start, tree

OUTER = [(x, -z) for x, z in [
    (7.1, -13.2), (-4.6, -20), (-8.7, -20.8), (-11.1, -20.8), (-13.5, -18.8), (-14.8, -15.4), (-14.5, -12.7), (-11.4, -4.9),
    (-8.9, 10), (-8.2, 16), (-6.7, 19.3), (-3.6, 22), (-.3, 22), (2.8, 20.3), (11.4, 13), (14.7, 6.2), (15.6, 2.8), (13.8, -5.3), (10.2, -10)]]
MID = (0, 0)
INNER = [(x*(1-3.7/hypot(x, y)), y*(1-3.7/hypot(x, y))) for x, y in OUTER]
GROUND = Ground(-20, -25, 10, 9.15, '''
9.0 8.8 8.4 7.8 7.4
9.2 9.1 8.9 8.4 8.0
9.7 9.5 9.1 8.8 8.5
10.0 9.7 9.1 8.8 8.4
10.0 9.7 9.1 8.5 8.1
10.0 9.7 9.1 8.4 8.0''')
FLOOR = (2.35, -.02, .0)
SAND = ['b7a27a', 'a8946d', 'c4b088', '9b8a69', 'bca981', '8f8064']
DARK = ['82796a', '776f61', '8e8574', '6d6659']
GATE = 277  # Degrees, the gate looks to the south.
SHELF, SKIRT, SIDES = 1.5, 4.4, 40


def mound(stone, site):
    """Grass bank round the wall: a narrow shelf and a slope to the terrain."""
    def at(i, d):
        t = 2*pi*i/SIDES
        k = ray(OUTER, MID, t)+d
        return Vector((k*cos(t), k*sin(t)))
    lift = lambda p, h: (p.x, p.y, h)
    for i in range(SIDES):
        a, b, c, d = at(i, -.05), at(i+1, -.05), at(i+1, SHELF), at(i, SHELF)
        e, g = at(i+1, SHELF+SKIRT), at(i, SHELF+SKIRT)
        top = [plane_at(FLOOR, p)-.06 for p in (a, b, c, d)]
        low = [min(GROUND(*p)-.12, h-.3) for p, h in ((e, top[2]), (g, top[3]))]
        grass = ['6c7f3f', '647838', '748545', '697b3d'][i % 4]
        stone.toward([grass]*2+['5d7236']*2, [lift(p, h) for p, h in zip((a, b, c, d), top)], (0, 0, 99))
        m, n = c.lerp(e, .5), d.lerp(g, .5)
        hm, hn = (top[2]+low[0])/2+.16, (top[3]+low[1])/2+.16
        stone.toward(['5d7236']*2+['678040']*2, [lift(d, top[3]), lift(c, top[2]), lift(m, hm), lift(n, hn)], (0, 0, 99))
        stone.toward(['678040']*2+['56693a']*2, [lift(n, hn), lift(m, hm), lift(e, low[0]), lift(g, low[1])], (0, 0, 99))
        site.plane([a, b, c, d], (FLOOR[0]-.06, FLOOR[1], FLOOR[2]))
        # A plane through the crest and the middle of the foot.
        u, v = c-d, (e+g)/2-d
        hu, hv = top[2]-top[3], (low[0]+low[1])/2-top[3]
        det = u.x*v.y-u.y*v.x
        sx, sy = (hu*v.y-hv*u.y)/det, (u.x*hv-v.x*hu)/det
        site.plane([d, c, e, g], (top[3]-sx*d.x-sy*d.y, sx, sy))


def approach(stone, wood, site):
    """Broad stone steps up the bank with sloped kerbs and a rope fence."""
    # The gate sits in one of 44 straight wall runs.
    i = int(GATE/360*44)
    a, b = [ray(OUTER, MID, 2*pi*k/44)*Vector((cos(2*pi*k/44), sin(2*pi*k/44))) for k in (i, i+1)]
    door = (a+b)/2
    d = (b-a).normalized()
    d, side = Vector((d.y, -d.x)), d
    hi = plane_at(FLOOR, door)-.02
    top = door+d*(SHELF+.1)
    pave = [door-side*1.75, door+side*1.75, top+side*1.75, top-side*1.75]
    stone.toward('a39c8b', [(p.x, p.y, hi) for p in pave], (0, 0, 99))
    lo = GROUND(*(top+d*5))+.02
    run = flight(stone, site, top, d, 3.5, hi, lo, .34, .155)
    foot = top+d*run
    for s in (-1, 1):
        p, q = top+side*s*1.92, foot+side*s*1.92
        prism(stone, 'b5ac97', (p.x, p.y, hi-.28), (q.x, q.y, lo-.2), .34, .42)
        prism(stone, 'b5ac97', (*(p-d*1.6), hi-.28), (p.x, p.y, hi-.28), .34, .42)
        last = None
        for t in (0, .33, .66, 1):
            x, y = p.lerp(q, t)+side*s*.45
            z = hi+(lo-hi)*t-.5
            prism(wood, '5b3d2c', (x, y, z), (x, y, z+1.65), .13, .13, -.065)
            if last:
                for h in (.35, .75):
                    prism(wood, 'cfc9ba', (last[0], last[1], last[2]+h+.5), (x, y, z+h+.5), .035, .035)
            last = x, y, z
    return door, d, side


def main():
    stone, wood, lamps = start()
    site = Site()
    bank = lambda x, y: plane_at(FLOOR, (x, y))
    dondae(stone, lamps, site, bank, FLOOR, OUTER, INNER, MID, 44,
           {GATE: 'gate', 332: 'port', 5: 'port', 42: 'port', 95: 'stair', 235: 'stair'}, walk=2.95, wall=1.1, cannon=wood, every=1.24,
           tones=SAND, brick=DARK, block=.95)
    mound(stone, site)
    door, d, side = approach(stone, wood, site)
    # The gun house fills the middle of the court, its gun looks to the strait.
    shelter(wood, site, .4, 1.0, plane_at(FLOOR, (.4, 1.0)), -.06, (2.5, 3.15), 2.7, 2.1)
    # Two old pines lean over the steps, one close to the wall on props.
    pads = [(.5, 2.7, .4, 1.9), (.56, -3.3, .5, 2.2), (.68, -2.2, -1.2, 2.1), (.74, 1.9, -1.0, 2.2), (.86, -.8, .9, 2.4), (.97, .4, 0, 2.3), (.8, 2.4, 1.1, 1.9)]
    for u, out, h, lean, seed in ((-4.2, 2.1, 9.8, (.9, .2), 3), (6.6, 4.4, 9.4, (1.2, -.6), 8)):
        x, y = door+side*u+d*out
        z = plane_at(FLOOR, (x, y))-max(0, out-SHELF)*.52
        tree(wood, x, y, z, h, lean, pads, '6d4f3d', '4c6339', seed)
        site.block([(x-.3, y-.3), (x+.3, y-.3), (x+.3, y+.3), (x-.3, y+.3)], z+5)
        if u < 0:
            for px, py, t in ((-3.1, .3, .56), (2.6, .2, .5)):
                g = max(GROUND(x+px, y+py), z-1.6)
                prism(wood, '8a7358', (x+px*.9, y+py, g-.2), (x+px+.5, y+py, z+h*t+.4), .15, .15)
    save('fort-ganghwa-chojijin', site, stone, wood, lamps)


if __name__ == '__main__':
    main()
