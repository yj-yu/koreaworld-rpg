"""Sinpo International Market, the two roofed lanes between Uhyeon-ro and Sinpo-dong.

Run node scripts/regional-landmarks/build-bespoke.mjs incheon-sinpo-market.
Metres in true orientation, +X east, +Y north. Both lanes and the short link
between them follow the mapped streets and the white roofs seen on satellite
pictures, and stay open at ground level. The shops behind are the map
buildings. The glazed vault with flat eaves, the two entrance boards, posts,
sign boards and stalls follow public photos. Heights, the order of colours
and which board stands at which lane are estimates.
"""
from math import cos, pi, sin
from random import Random

from incheon_coast_kit import (Bay, Finish, beam, export, post, rect, shade, sheet, sign, sign_width, solid,
                               start)

# Ground at each frame relative to the centre, from the height map.
SOUTH_GROUND = [-1.89, -1.89, -1.89, -1.89, -1.89, -1.89, -1.89, -1.8, -1.6, -1.23, -.86, -.49, -.15, .07, .11, .11, .1, .06,
                -.07, -.3, -.61, -.84, -.91, -.91, -.91, -.91]
NORTH_GROUND = [-1.58, -1.22, -.94, -.72, -.58, -.36, -.09, .23, .46, .6, .66, .72, .77, .8, .68, .45, .14,
                -.04, -.1, -.08, -.06, -.02, 0, 0, 0, 0, 0]
STEEL, CREAM = 'e4e7e6', 'e9e4d6'
BOARD = ['e8c53a', '3f8fc4', 'd2452f', 'f1efe8', '3f9a5f', 'e07a2e', 'e9d9a8', '2f5f9e']
AWNING = ['b5503f', '3f7d6c', 'c78f3b', '44739a', '8c5f86', 'cfc8b8']
GOODS = ['c9773d', 'd3b24a', '7f9a4e', 'b8463c', '8b6a45', 'd9d2bd', '6f8f86', 'c98f78']


def lerp(table, x):
    for (a, p), (b, q) in zip(table, table[1:]):
        if x <= b:
            return p+(q-p)*max(0, x-a)/(b-a)
    return table[-1][1]


def south_line(x):
    return 21.8-.05484*(x+54.5)


def north_line(x):
    return -12.5-.16276*(x+35.9) if x < 36.6 else -24.3-.0595*(x-36.6)


LANES = [
    dict(x0=-40.8, step=5.6, line=south_line, ground=SOUTH_GROUND, tint=('eef2f1', 'f8f9f6'), crown=1.95, post='d99aa8',
         up=[(-24, 3.9), (-10, 3.6), (-4, 2.35), (4, 2.35), (8, 3.05), (20, 3.7), (36, 4), (40, 3.5), (88, 4)],
         down=[(-24, 2.7), (-18, 2.7), (-2, 3.05), (10, 2.85), (20, 3.05), (28, 2.75), (36, 2.9), (40, 2.25), (88, 2.25)],
         stalls_up=(-40, 99), stalls_down=(-30, 99)),
    dict(x0=-27, step=5.2, line=north_line, ground=NORTH_GROUND, tint=('eceeea', 'f6f6f1'), crown=1.75, post='2f5a4c',
         up=[(-28, 3.6), (-18, 3.1), (-3, 3.9), (40, 3.9), (50, 3.2), (77, 3.2)],
         down=[(-28, 3.3), (32, 3.4), (38, 2.8), (77, 2.85), (83, 2.2), (95, 1.6)],
         stalls_up=(-20, 106), stalls_down=(-20, 100)),
]


def at(x, z, h):
    """Map metres (east, south) from the survey point to the model."""
    return x-30, -(z+3), h


def arch(a, b, eave, crown):
    """Flat eave on both sides and a round glazed vault between them."""
    out = []
    for t, rise in ((0, -.12), (.17, 0), (.21, .3), (.32, .72), (.5, 1), (.68, .72), (.79, .3), (.83, 0), (1, -.12)):
        out.append((a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t, eave+(rise if rise < 0 else crown*rise)))
    return out


def lane_frames(lane):
    frames = []
    for i, g in enumerate(lane['ground']):
        x = lane['x0']+i*lane['step']
        z = lane['line'](x)
        frames.append((x, at(x, z-lerp(lane['up'], x), 0), at(x, z+lerp(lane['down'], x), 0), g))
    return frames


def link_frames():
    """Short covered way that joins the two lanes. West side first."""
    out = []
    for i in range(8):
        t = i/7
        x, z = 6.4+2.1*t, -17.4+32.9*t
        out.append((x, (x+1.55, -z, 0), (x-1.55, -z, 0), .5-.4*min(1, t*2)))
    return out


def old_sheets(lane, x):
    """The middle of the north lane has older blue grey sheets."""
    return lane is LANES[1] and -43 < x-30 < 11


def rib_bar(a, b, link):
    """Arch bar under the sheets, without the hidden top face."""
    d = (0, .06) if link else (.06, 0)
    p, q, r, t = [(v[0]+s*d[0], v[1]+s*d[1], v[2]) for v, s in ((a, -1), (b, -1), (b, 1), (a, 1))]
    low = [(v[0], v[1], v[2]-.17) for v in (p, q, r, t)]
    steel.face(shade(STEEL, .8), low[::-1])
    for e, f, g, h in ((p, q, low[1], low[0]), (r, t, low[3], low[2])):
        steel.face(STEEL, [h, g, f, e])


def roofed_lane(lane, frames, rng, link=False):
    count = len(frames)
    # Four bays share one level, high enough for the upper end of each run.
    for start_i in range(0, count-1, 4):
        run = frames[start_i:start_i+5]
        eave = max(f[3] for f in run)+(4.75 if link else 5.35)
        ribs = [arch(f[2], f[1], eave, lane['crown']) for f in run]
        for k, (f, rib) in enumerate(zip(run, ribs)):
            for p in ((f[1], f[2]) if (k < 4 or start_i+4 == count-1) and (not link or k % 2) else ()):
                if not link and not has_post(lane, 1 if p is f[1] else -1, f[0]):
                    continue
                post(steel, lane['post'], p[0], p[1], .15, f[3]-1.2, eave-.1, 4)
            for a, b in zip(rib[1:], rib[2:-1]):
                rib_bar(a, b, link)
            beam(steel, 'c9c3b2', (*f[2][:2], eave-.3), (*f[1][:2], eave-.3), .12, .2)
        for k, (r0, r1) in enumerate(zip(ribs, ribs[1:])):
            mid = (r0[4][0]+r1[4][0])/2+30
            old = not link and old_sheets(lane, mid)
            for j in range(8):
                eaves = j in (0, 7)
                c = '9aa5a8' if eaves else shade('8698a5' if old else lane['tint'][(j+k) % 2], rng.uniform(.97, 1.03))
                q = [r0[j], r1[j], r1[j+1], r0[j+1]]
                skin.face(c, [(p[0], p[1], p[2]+.02) for p in q])
                skin.face('d8cfb8' if eaves else shade('b9c7cc' if old else 'eef1ec', .97), q[::-1])
            for p, q in ((r0[0], r1[0]), (r0[-1], r1[-1])):
                beam(steel, '87979b', p, q, .2, .24)
            # Low vent along the crown, a white box over the older sheets.
            m0, m1 = r0[4], r1[4]
            w = [(r0[8][e]-r0[0][e]) for e in (0, 1)]
            size = (w[0]**2+w[1]**2)**.5
            w = [v/size for v in w]
            wide, high, c = (1.25, .62, 'f7f8f5') if old and k % 2 else (.45, .3, 'cfd8da')
            t0, t1 = (.12, .8) if old and k % 2 else (0, 1)
            e0, e1 = [tuple(m0[e]+(m1[e]-m0[e])*t for e in (0, 1, 2)) for t in (t0, t1)]
            top = [(e0[0]-w[0]*wide, e0[1]-w[1]*wide, e0[2]+high), (e1[0]-w[0]*wide, e1[1]-w[1]*wide, e1[2]+high),
                   (e1[0]+w[0]*wide, e1[1]+w[1]*wide, e1[2]+high), (e0[0]+w[0]*wide, e0[1]+w[1]*wide, e0[2]+high)]
            skin.face(c, top)
            low = [(p[0], p[1], p[2]-high-.5) for p in top]
            for i in range(4):
                if (old and k % 2) or i in (0, 2):
                    skin.face(shade(c, .8), [low[i-4], low[i-3], top[i-3], top[i-4]])
            if link:
                continue
            # Tube light over the lane.
            c0, c1 = [(r0[4][q]*.7+r1[4][q]*.3) for q in (0, 1)], [(r0[4][q]*.3+r1[4][q]*.7) for q in (0, 1)]
            beam(glow, 'fff1d2', (*c0, eave-.42), (*c1, eave-.42), .16, .1)
        # Close each arched end of a run so that the steps read as gables.
        for rib in (ribs[0], ribs[-1]):
            foot = [(*rib[0][:2], eave-.3), (*rib[-1][:2], eave-.3)]
            for a, b in zip(rib, rib[1:]):
                q = [(a[0], a[1], a[2]-.3), (b[0], b[1], b[2]-.3), (b[0], b[1], b[2]+.1), (a[0], a[1], a[2]+.1)]
                skin.face('d5dcdc', q)
                skin.face('d5dcdc', q[::-1])


def board_frame(frame, side, out):
    x, n, s, g = frame
    a, b = (s, n) if side > 0 else (n, s)
    o = side*out
    return Bay((a[0]+o, a[1]), (b[0]+o, b[1])), g


def brown_gate(frame, side):
    """Ribbed brown board with one round corner over a pale steel frame."""
    front, g = board_frame(frame, side, .75)
    w, z0, z1 = front.width, g+4.55, g+8.3
    edge = lambda u: z1 if u < w*.62 else z0+.5+(z1-z0-.5)*max(0, 1-((u-w*.62)/(w*.38))**2)**.5
    n = 26
    for i in range(n):
        u0, u1 = w*i/n, w*(i+1)/n
        for lo, hi, c, d in ((u0, u0+(u1-u0)*.62, '6d5a50', .2), (u0, u1, '4a3c36', .12)):
            skin.face(c, [front.at(lo, z0, d), front.at(hi, z0, d), front.at(hi, edge(hi), d), front.at(lo, edge(lo), d)])
        skin.face('5a4a42', [front.at(u1, z0, -.15), front.at(u0, z0, -.15), front.at(u0, edge(u0), -.15), front.at(u1, edge(u1), -.15)])
        skin.face('8a8580', [front.at(u0, edge(u0), .24), front.at(u1, edge(u1), .24), front.at(u1, edge(u1), -.15), front.at(u0, edge(u0), -.15)])
    skin.face('5a4a42', [front.at(0, z0, -.15), front.at(0, z0, .24), front.at(0, z1, .24), front.at(0, z1, -.15)])
    text = '신포국제시장'
    colors = ['e8823a', '3f7fd0', 'cf6f9a', '8a7fd0', '7fb04a', 'e6e2da']
    size, u = .8, w*.07
    for ch, c in zip(text, colors):
        sign(glow, c, front, u, z0+1.35, size, ch, .27)
        u += sign_width(size, ch)+.1
    front.panel(glow, 'dfe6ea', w*.2, w*.58, z0+.75, z0+.88, .27)
    # Deep pale lintel and round posts wrapped in a printed sleeve.
    p, q = front.at(-.1, g+4.3, 0), front.at(w+.1, g+4.3, 0)
    beam(skin, 'ddd8c8', p, q, .7, .5)
    for u in (.1, w-.1):
        m = front.at(u, 0, 0)
        post(skin, 'e4e1d8', m[0], m[1], .3, g-1.2, g+4.1, 10)
        post(skin, 'c98fae', m[0], m[1], .32, g+1.3, g+2.4, 10)


def white_gate(frame, side):
    """White slatted board between ribbed grey wings, on a dark band."""
    front, g = board_frame(frame, side, .75)
    w, z0, z1 = front.width, g+4.5, g+8.4
    wing = w*.13
    skin.face('4a4d50', [front.at(w, z0, -.2), front.at(0, z0, -.2), front.at(0, z1, -.2), front.at(w, z1, -.2)])
    for u, flip in ((0, 0), (w, 1)):
        f = [front.at(u, z0, -.2), front.at(u, z0, .25), front.at(u, z1, .25), front.at(u, z1, -.2)]
        skin.face('9ea3a5', f[::-1] if flip else f)
    skin.face('b9bdbe', [front.at(0, z1, .25), front.at(w, z1, .25), front.at(w, z1, -.2), front.at(0, z1, -.2)])
    for base in (0, w-wing):
        for i in range(6):
            front.panel(skin, 'c9cdce' if i % 2 else '8f9597', base+wing*i/6, wing/6, z0+.8, z1, .25)
    front.panel(skin, '3a3d40', wing, w-2*wing, z0+.8, z1, .2)
    rows = 9
    for i in range(rows):
        h = (z1-z0-1.2)/rows
        front.panel(skin, 'f3f3ee' if i % 2 else 'e9eae5', wing+.2, w-2*wing-.4, z0+1+h*i+.03, z0+1+h*(i+1), .24)
    front.panel(skin, '33363a', 0, w, z0, z0+.8, .3)
    for u, c in ((.25, w*.2), (w*.8-.25, w*.2)):
        front.panel(glow, 'd8b75a', u, c, z0+.24, z0+.56, .32)
    text = '신포국제시장'
    colors = ['c8743a', '8fae4a', '4f9a8a', '7f6fc0', 'c06f9a', 'd8963a']
    size = .62
    u = w/2-sum(sign_width(size, ch)+.1 for ch in text)/2+.1
    for ch, c in zip(text, colors):
        sign(glow, c, front, u, z0+1.95, size, ch, .29)
        u += sign_width(size, ch)+.1
    for u in (.1, w-.1):
        m = front.at(u, 0, 0)
        post(skin, '2f5a4c', m[0], m[1], .22, g-1.2, z0, 8)


def heap(color, x, y, z, h):
    # Goods piled in a tray, a low four sided pyramid.
    p = [(x-.42, y-.27, z), (x+.42, y-.27, z), (x+.42, y+.27, z), (x-.42, y+.27, z)]
    for a, b in zip(p, p[1:]+p[:1]):
        skin.face([color, color, shade(color, 1.2)], [a, b, (x, y, z+h)])


def room(lane, side, x):
    """True where a counter fits beside the clear width of the mapped street."""
    if lane is LANES[0]:
        return x > 43 if side < 0 else min(abs(x+7.2), abs(x-4)) > 1
    return not 34 < x < 37 if side > 0 else not 40 < x < 84


def has_post(lane, side, x):
    """A few posts would stand in the street and are left out."""
    west = x-30
    return side > 0 or min(abs(west-q) for q in ((-54, -14.8) if lane is LANES[0] else (15.8, 36.6))) > 1


def stalls(lane, frames, rng):
    """Shallow counters and awnings outside the clear width of the lane."""
    for (x0, n0, s0, g0), (x1, n1, s1, g1) in zip(frames, frames[1:]):
        for (a, b, span, sgn) in ((n0, n1, lane['stalls_up'], 1), (s0, s1, lane['stalls_down'], -1)):
            crossing = x0 < 40.5 and x1 > 34 and sgn == (-1 if lane is LANES[1] else 1)
            if crossing or not span[0] <= x0 <= span[1]-lane['step']:
                continue
            g = (g0+g1)/2
            # Shop sign boards without text above the awnings.
            wall = Bay(a[:2], b[:2]) if sgn > 0 else Bay(b[:2], a[:2])
            for t0, t1 in ((.05, .49), (.52, .96)):
                c, h = rng.choice(BOARD), rng.uniform(.85, 1.25)
                u, z = wall.width*t0, g+3.1
                wall.panel(skin, [shade(c, .92)]*2+[c]*2, u, wall.width*(t1-t0), z, z+h, .3)
                skin.face(shade(c, .7), [wall.at(u, z, 0), wall.at(u+wall.width*(t1-t0), z, 0), wall.at(u+wall.width*(t1-t0), z, .3), wall.at(u, z, .3)])
                if rng.random() < .6:
                    wall.panel(skin, 'f4f1e8' if c != 'f1efe8' else 'd2452f', u+.3, wall.width*(t1-t0)-.6, z+h*.36, z+h*.62, .31)
            for t in (.27, .73) if room(lane, sgn, x0) else ():
                cx, cy = a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t+sgn*.12
                solid(skin, rng.choice(['8fae3f', 'aab2b5', '8a7760', 'b03f7a', '7d8b8f']), rect(cx, cy, 2.1, .62), g-.8, g+.72)
                for i in range(2):
                    heap(rng.choice(GOODS), cx-.5+i, cy, g+.72, rng.uniform(.12, .3))
            c = rng.choice(AWNING)
            p, q = (a[0]+.25, a[1]+sgn*.45), (b[0]-.25, b[1]+sgn*.45)
            r, t = (b[0]-.25, b[1]-sgn*.55), (a[0]+.25, a[1]-sgn*.55)
            for i in range(3):
                u0, u1 = i/3, (i+1)/3
                mix = lambda m, o, u: (m[0]+(o[0]-m[0])*u, m[1]+(o[1]-m[1])*u)
                quad = [(*mix(p, q, u0), g+2.95), (*mix(p, q, u1), g+2.95), (*mix(t, r, u1), g+2.6), (*mix(t, r, u0), g+2.6)]
                quad = quad if sgn < 0 else quad[::-1]
                sheet(skin, c if i % 2 == 0 else 'e6e0d0', shade(c, .7), quad)
            wall.panel(glow, 'ffe2ad', wall.width*.25, wall.width*.5, g+2.48, g+2.6, .56)


if __name__ == '__main__':
    start()
    rng = Random(1883)
    skin = Finish('Roof sheets, boards and goods', .66, 0)
    steel = Finish('Painted steel frames', .42, .25)
    glow = Finish('Market lamp glow', .4, .05, (.8, .6, .35))
    for lane in LANES:
        frames = lane_frames(lane)
        roofed_lane(lane, frames, rng)
        stalls(lane, frames, rng)
        (brown_gate if lane is LANES[0] else white_gate)(frames[0], -1)
    roofed_lane(dict(LANES[0], crown=1.2, post='d8dcdb'), link_frames(), rng, True)
    for m in (skin, steel, glow):
        m.build()
    export('incheon-sinpo-market.glb')
