"""Cheonggye Plaza. A single pair of original day and night texture sheets for
the cascade, the stonework and the candle fountain. No photographs at bake time.
See docs/cheonggye-falls.md for observation points and estimated dimensions.
"""
from math import cos, sin, pi
import random

import numpy as np


# Pixel rectangles are half-open, counted downwards from the top. Reuse the
# plaza's existing water and stone passes. White/black swatch = vertex colour.
SIZE = 512
RECT = {
    'fall': (0, 0, 512, 152), 'foam': (0, 152, 512, 268),
    'upper': (0, 268, 336, 308), 'ledge': (336, 268, 408, 308),
    'stream': (408, 268, 448, 308), 'spray': (448, 268, 480, 308),
    'led': (480, 268, 512, 308), 'pond': (0, 308, 192, 512),
    'wall': (192, 308, 300, 440), 'walk': (300, 308, 408, 440),
    'face': (408, 308, 512, 388), 'stone': (408, 388, 512, 440),
    'jet0': (192, 440, 216, 512), 'jet1': (216, 440, 240, 512),
    'jet2': (240, 440, 264, 512), 'lamp': (264, 440, 288, 512),
    'kerb': (288, 440, 368, 512), 'tile': (368, 440, 448, 512),
    'spill': (448, 440, 512, 488), 'plain': (448, 488, 480, 512),
    'lip': (480, 488, 512, 512)
}
PAD = 4


def uv(name, u=.5, v=.5):
    x, y, r, b = RECT[name]
    return ((x + PAD + u * (r - x - 2 * PAD)) / SIZE,
            1 - (y + PAD + v * (b - y - 2 * PAD)) / SIZE)


def rgb(col):
    return np.array([(col >> 16) & 255, (col >> 8) & 255, col & 255], np.float32)


def sq(a):
    return np.exp(-a*a)


def sat(a):
    return np.clip(a, 0., 1.)


def scale(a, color):
    return a[..., None] * rgb(color)


def mix(a, b, t):
    return a + (b - a) * sat(t)[..., None]


def texture_pair():
    """sRGB samples for the non-float images used by gen_city_plazas.texture."""
    rng = np.random.default_rng(20260210)
    image = np.zeros((2, SIZE, SIZE, 3), np.float32)

    def field(name):
        x, y, r, b = RECT[name]
        v, u = np.mgrid[:b-y-2*PAD, :r-x-2*PAD]
        return (u + .5) / u.shape[1], (v + .5) / u.shape[0]

    def put(name, day, evening):
        x, y, r, b = RECT[name]
        image[:, y:b, x:r] = np.pad(
            [day, evening], ((0, 0), (PAD, PAD), (PAD, PAD), (0, 0)), mode='edge')

    def noise(u, v, nx, ny):
        """Bilinear scalar field. Coordinates can run outside the panel."""
        a = rng.normal(size=(ny + 1, nx + 1))
        x, y = u*nx, v*ny
        i, j = np.floor(x).astype(int), np.floor(y).astype(int)
        x, y = x-i, y-j
        i, j = i % nx, j % ny
        return ((1-y) * ((1-x)*a[j, i] + x*a[j, i+1]) +
                y * ((1-x)*a[j+1, i] + x*a[j+1, i+1]))

    # Water accelerates down the black stone. Break the sheet into crossing
    # rivulets, then narrow white strands and droplets near the foot.
    for key, level in [('fall', 1.), ('upper', .21)]:
        u, v = field(key)
        depth = np.sqrt(v)*level
        flow = noise(u, depth, 62, 5)
        width = .00065 + .00165*depth
        drift = (u + width*flow + .00125*noise(u, depth, 128, 24)
                 + .0011*noise(u, depth, 76, 64))
        ripple = depth + .007*noise(drift, depth, 60, 6)
        wide = noise(drift, ripple, 29, 2)
        narrow = noise(drift, ripple, 182, 15)
        broken = noise(drift, ripple, 226, 58)
        # Tighter, more parallel streams at the crest, breaking into curls.
        narrow = narrow*.73 + .31*noise(u, ripple, 221, 6)
        veins = sq((narrow + (.27+.59*depth)*broken) / (.126 + .072*(1-depth)))
        foam = sat(.08 + .085*wide + .22*narrow + .5*broken)
        flecks = sat(noise(u, v, 396, 130)*.71 - .57)
        fine = sq((noise(u, v, 119, 3) + .24*flow + depth*.43*broken)/.126)
        strands = sat(noise(drift, ripple, 179, 3)*.72-.37)
        light = sat(.016 + .057*wide + .046*flow + .105*narrow + .53*veins
                    + foam*.37 + flecks*(.21+.65*depth) + fine*.31 + strands*.38)
        # The wall faces east and is backlit at midday. Pale bubbles
        # scatter skylight, while gaps still show the dark backing stone.
        base = scale(1 + .25*wide - .16*depth, 0x242d37)
        scatter = 1 - (1-light)**2.12
        day = mix(base, rgb(0xfffaf7), scatter)
        day += scale(sq(v/.042)*.48 + flecks*.22, 0xe9f9ff)
        bloom = sq((v-.193)/.105) + .89*sq((v-1.)/.116)
        strip = sq((v-.193+.003*flow)/.011) if key == 'fall' else .27*sq((v-.92)/.06)
        backlit = .27 + .041*wide + .046*flow
        backlit -= .13*sq((u-.5)/.045)
        evening = scale(backlit + .18*bloom, 0x6c82eb)
        evening += scale(light*(.71+.23*depth) + .23*foam + .17*flecks, 0xe3eeff)
        evening += scale((1.34*strip + .146*bloom)*(1-.62*sq((u-.5)/.042)), 0xfff9dd)
        if key == 'upper':
            day *= .81
            evening *= .30
        put(key, day, evening)

    # Horizontal reflected skyline streaks break apart where falling water
    # hits the pool. Only the first roughly 2 metres are baked into this mesh.
    u, v = field('foam')
    w = u + .01*noise(u, v, 21, 38) + .009*noise(u, v, 56, 74)
    curl = v + .024*noise(w, v, 31, 7) + .009*noise(w, v, 137, 59)
    froth = sat(.43 + .29*noise(w, curl, 58, 7) + .41*noise(u, v, 183, 59))
    cap = sat(1.51*sq((curl-.203)/.14) + .55*froth*sq((curl-.32)/.28))
    ripple = noise(w, curl, 53, 75)
    flare = sat(.5 + .38*ripple + .2*noise(w, v, 16, 3) + .25*noise(w, v, 82, 19))
    sparkle = sat(ripple-.79) + .6*sat(noise(w, v, 133, 81)-1.1)
    tail = sat((1-v)/.58)**1.48
    surface = mix(rgb(0x314c50), rgb(0x6f8b94), flare*tail)
    surface += scale(sparkle*(.36+.64*tail), 0xbccfd4)
    day = mix(surface, scale(.72+.41*froth, 0xf3fdff), cap)
    reflected = scale(.055 + .12*flare*tail, 0x3372aa)
    reflected += scale((flare**2 + sparkle)*.77*tail, 0xdadfff)
    reflected += scale(tail*sq((abs(u-.5)-.5)/.07), 0x364be7)
    night = mix(reflected, scale(.76+.27*froth, 0xfffced), cap)
    put('foam', day, night)

    # Wet upper lip, distinct threads in front of both curtains, and mist.
    for key, base, glow in [
        ('ledge', 0x455669, 0x272f5d), ('stream', 0x738d9b, 0x5166a6),
        ('spray', 0xdeedf0, 0xdcdfff), ('spill', 0x82949e, 0x595891)
    ]:
        u, v = field(key)
        shimmer = .18*noise(u, v, 12, 15) + .12*noise(u, v, 9, 4)
        shine = sat(.61*sq((v-.81)/.1) + shimmer + .15)
        if key == 'ledge':
            shine *= .35
        if key == 'spill':
            shine = sat(.07+.65*noise(u, v, 42, 6))
        put(key, mix(rgb(base), rgb(0xfefefe), shine),
            mix(scale(.78 + shimmer, glow), rgb(0xfdffff), shine))

    # The inherited basin and eighteen nozzles fit the existing collision.
    u, v = field('pond')
    x, z = u*9.6, v*12.1
    haze = .19*noise(u, v, 16, 109) + .127*noise(u, v, 61, 52)
    ripple = sat(.43 + haze)
    day = mix(rgb(0x162d32), rgb(0x6e94a8), ripple)
    night = scale(.068 + ripple*.17, 0x24519b)
    colors = (0x68cbff, 0xfdd580, 0xb674ff)
    for j in range(3):
        for i in range(6):
            d = np.hypot(x-.95-i*1.6, z-1.15-j*4.9)
            wave = .5 + .5*np.cos(d*30 + 1.2*haze)
            light = sq(d/.62)*(.49+.18*wave+.74*haze) + .224*sq(d/1.34)
            day += scale(.45*light + .45*sq(d/.28), 0xd2f3ff)
            night += scale(light, colors[j])
    put('pond', day, night)
    for j, tint in enumerate(colors):
        u, v = field('jet'+str(j))
        line = .16*noise(u, v, 8, 23) + .11*noise(u, v, 12, 7) + .16*sq((u-.5)/.19)
        put('jet'+str(j), scale(.75 + line, 0xd5eeff), scale(.43+.19*v + line, tint))

    # Chiselled granite with recessed joints. The upper wall catches the
    # cyan light of the waterfall. Keep neutral spill on the towpath at x=56.
    for key, nx, ny, base in [
        ('wall', 4, 6, 0xb9b4a7), ('walk', 7, 5, 0xaba69e),
        ('stone', 1, 1, 0x514f4d), ('tile', 3, 2, 0x847e78), ('kerb', 5, 1, 0x908c86)
    ]:
        u, v = field(key)
        a, b = u * nx, v * ny
        if key == 'wall':
            a = a + .5*(np.floor(b) % 2)
        ix, iy = a.astype(int), b.astype(int)
        grain = (.076*noise(u, v, 112, 96) + .034*noise(u, v, 19, 13)
                 + rng.normal(0., .04, (ny, nx+1))[iy, ix])
        joints = np.minimum(abs(a-np.rint(a)), abs(b-np.rint(b)))
        cut = sq(joints/.031)
        bevel = sq((joints-.055)/.024) * .07
        tone = 1 + grain - .42*cut + bevel
        shade = np.full_like(u, .96)
        night = scale(np.ones_like(u), 0x2d2d30)
        if key == 'wall':
            shade *= .77 + .22*u - .31*sq((v-1.)/.21)
            night += scale((1-u)**1.7*(.22+.43*v), 0x5458ef)
        elif key == 'walk':
            shade *= 1 - .23*sq(u/.22) - .24*sq(v/.16)
            night += scale((1-u)**1.5*v, 0x6067df)
            night += scale(sq((v-1.)/.17)*(.47+.53*(1-u)), 0x5149b2)
        elif key == 'kerb':
            shade *= 1 - .59*sat((v-.36)/.33)
            night += scale(sq((v-.58)/.21)*.68, 0x706bce)
        elif key == 'tile':
            night += scale(.57*sq((v-1.)/.42), 0x6b84d8)
        else:
            # Polished charcoal basalt. Restrained upright reflections break
            # across the stone joints on the sloped lip of the candle basin.
            shade *= .47+.39*sq((v-.25)/.24)+.16*sq((v-.94)/.08)
            shade += .12*noise(u, v, 11, 1) + .17*sq((v-.065)/.025)
            night *= .35 + .5*sq((v-.28)/.25)[..., None]
            night += scale(sq((v-.06)/.075)*.39, 0xffccaa)
        day = scale(tone*shade, base)
        night *= tone[..., None]
        if key in ('walk', 'wall'):
            # Ease the reflected blue out over the last metre. Match the
            # downstream bank profiles allowing for the two different night
            # intensities, 1.4 on the plaza and 1.23 along the river.
            weight = sat((u-.38)/.53)
            weight = weight * weight * (3-2*weight)
            variation = 1+.48*grain-.21*cut
            if key == 'walk':
                falloff = 1.05-.38*np.exp(-4*(1-v))+.25*sq((v-.08)*4.24)
                glow = scale(falloff, 0x414147)
            else:
                falloff = 1-.37*v+.22*sq((v-.1)*6.48)
                glow = scale(falloff, 0x4e4948)
            day = mix(day, scale(variation, base), weight)
            night = mix(night, glow, weight)
        put(key, day, night)

    # No lettering or emblems. Concentric rings and fluting on the four
    # square water spouts suggest the relief, without tracing the originals.
    u, v = field('face')
    r, th = np.hypot(u-.5, v-.5), np.arctan2(v-.5, u-.5)
    edge = np.minimum(.5-abs(u-.5), .5-abs(v-.5))
    line = sq((r-.32)/.016)+sq((r-.23-.02*np.cos(12*th))/.019)+sq((edge-.061)/.016)
    tone = .76 + .07*noise(u, v, 84, 60) + .62*line + .3*sq((r-.11)/.023)
    put('face', scale(tone, 0x696663), scale(tone*sq((v-.81)/.58), 0x4c53ad))
    for key, day, night in [
        ('led', 0x888899, 0x9c8ed5), ('lamp', 0xc8c2b6, 0x6a4e32),
        ('plain', 0xffffff, 0), ('lip', 0xccc9bf, 0x343335)
    ]:
        u, v = field(key)
        one = np.ones_like(u)
        put(key, scale(one, day), scale(one, night))
    return sat(image/255)


def build(stone, water, local, box, cyl, dem, source, layout, fy, floor):
    """All y coordinates under this function are absolute game heights in metres."""
    rng = random.Random(1169)
    hx, hz, left, right, top = source['s'][0][:5]
    walk = source['walk']
    north, south = hz-right, hz+left
    wn, ws = north+walk, south-walk
    bed = top-source['depth']
    wet = bed+.12
    path = bed+.416
    end = 56.
    # The sheet of water fills the head between the two walks but for the piers.
    za, zb = wn+layout['falls']['pier'], ws-layout['falls']['pier']
    centre = (za+zb)/2
    assert 3 < end-hx < 3.3 and 9 < zb-za < 13

    def point(x, y, z):
        return local(x, z, y-dem)

    def panel(acc, key, a, b, c, d, normal, tint=0xffffff):
        acc.poly([point(*p) for p in (a, b, c, d)], tint,
                 [uv(key, u, v) for u, v in ((0, 0), (1, 0), (1, 1), (0, 1))], normal)

    def up(acc, key, x0, x1, y, z0, z1, tint=0xffffff):
        panel(acc, key, (x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1),
              (0, 1, 0), tint)

    def east(key, x, y0, y1, z0, z1, tint=0xffffff, side=1):
        panel(stone, key, (x, y1, z0), (x, y1, z1), (x, y0, z1), (x, y0, z0),
              (side, 0, 0), tint)

    def wall(key, z, y0, y1, x0, x1, side, tint=0xffffff):
        panel(stone, key, (x0, y1, z), (x1, y1, z), (x1, y0, z), (x0, y0, z),
              (0, 0, side), tint)

    def rail(key, z, width, y, height, tint=0xffffff):
        # Constant rectangular section. Match the profile of the downstream
        # furniture at x=56 without placing a second end post over its cap.
        lo, hi = z-width/2, z+width/2
        cap = y+height
        wall(key, lo, y, cap, hx, end, -1, tint)
        wall(key, hi, y, cap, hx, end, 1, tint)
        up(stone, key, hx, end, cap, lo, hi, tint)
        panel(stone, key, (hx, y, lo), (end, y, lo), (end, y, hi), (hx, y, hi),
              (0, -1, 0), tint)

    def block(x0, x1, y0, y1, z0, z1, color, lid=True):
        box(stone, (x0+x1)/2, (z0+z1)/2, x1-x0, abs(z1-z0), y0-dem, y1-dem, color, top=lid)

    def surface(key, columns, rows, fn):
        # u goes along the lip and v follows the flow. Shared vertices keep
        # the specular response smooth over the short parabolic crest.
        pts, coords, faces = [], [], []
        stride = columns+1
        for j, t in enumerate(rows):
            for i in range(stride):
                u = i/columns
                x, y, z, v = fn(u, t)
                pts.append(point(x, y, z))
                coords.append(uv(key, u, v))
                if j and i:
                    a = len(pts)-stride-2
                    faces.append((a, a+1, a+1+stride, a+stride))
        water.mesh(pts, faces, [(1., 1., 1., 1.)]*len(pts))
        water.uv[-len(coords):] = coords

    # The head wall still terminates the original 0.6 m collision. At the
    # bottom both promenade strips run all the way back to it, without rocks
    # jutting into either of the two 3.5 m pedestrian paths.
    east('stone', hx, bed-.18, top+.13, wn, ws)
    up(stone, 'stone', hx-.6, hx, top+.13, wn, south)
    # The north walk is the stair down from the plaza (gen_mojeongyo.py, access):
    # its head stays open, paved through to the first step.
    a, b = floor(hx-.6, north+.4), floor(hx-.6, wn-.4)
    panel(stone, 'walk', (hx-.6, a, north), (hx+.02, a, north), (hx+.02, b, wn), (hx-.6, b, wn), (0, 1, 0))
    wall('stone', wn, b-.1, top+.13, hx-.6, hx, -1)
    east('wall', hx, bed-.18, min(a, b)-.02, north, wn+.06)
    for s, outer, inner in ((1, north, wn), (-1, south, ws)):
        if s == -1:
            east('wall', hx-.6, top-1.2, top+.13, outer, inner, side=-1)
        wall('wall', outer, top-.7, top+.13, hx-.6, hx, -s)
        if s == -1:
            east('wall', hx, bed+.34, top-.02, outer, inner)
            east('tile', hx, top-.02, top+.13, outer, inner)
        wall('wall', outer+s*.065, bed+.28, top+.21, hx, end, s)
        wall('tile', outer+s*.09, bed+.28, bed+.73, hx, end, s)
        rail('lip', outer+s*.136, .128, bed+1.81, .16, 0xf3ede7)
        rail('plain', outer-s*.17, .55, top+.25, .052, 0xa29e96)
        up(stone, 'walk', hx, end, path, outer+s*.04, inner-s*.26)
        wall('kerb', inner+s*.02, bed+.02, path, hx, end, s)
        up(stone, 'lip', hx, end, path, inner-s*.26, inner+s*.02)
        wall('led', inner+s*.036, wet+.11, wet+.14, hx+.04, end, s)
        # Slim steel rails and a satin handrail, anchored to the existing top
        # edge on the south side, across the head of the walk.
        if s == -1:
            for i in range(4):
                zz = outer+(inner-outer)*i/3
                cyl(stone, hx-.344, zz, .033, .029, top+.16-dem, top+1.17-dem,
                    0x9a9992, n=6, top=False)
            for dy in (.34, .54, .74, .94):
                block(hx-.358, hx-.33, top+dy, top+dy+.026, outer, inner, 0xa0998a)
            block(hx-.398, hx-.29, top+1.1, top+1.17, outer, inner, 0xae8764)
        az = outer-s*.12
        for i in range(6):
            xx = end-3+i*.5
            width = .045 if i == 2 else .017
            block(xx-width, xx+width, top+.279, top+1.149, az-width, az+width, 0x5a544a)
        rail('plain', az, .035, top+.38, .05, 0x5a544a)
        rail('plain', az, .04, top+.76, .035, 0x9f7948)
        rail('lamp', az, .075, top+1.115, .087)
        # Four individually shaded granite slabs along each shoulder. The
        # older 8 coarse freestanding blocks occupied the towpaths below.
        if s == -1:
            for i, tint in enumerate((0x9a9591, 0xc4c0bb, 0x8c847e, 0xb2aaa5)):
                a = inner-s*(i*.675+.042)
                b = a-s*.659
                block(hx-.594, hx+.009, top+.13, top+.223, a, b, tint, lid=False)
                up(stone, 'stone', hx-.594, hx+.009, top+.223, a, b,
                   (0xe0d5ce, 0xbec6ce, 0xaca8b1, 0xeadfcd)[i])
        # Dark wet abutments on the water side of the coping.
        z0 = inner+s*.044
        z1 = inner+s*.28
        east('stone', hx+.201, wet-.04, top+.19, z0, z1)
        wall('tile', z1, wet-.04, top+.19, hx, hx+.201, s, 0x777b8d)
        wall('stone', z0, wet-.04, top+.19, hx, hx+.201, -s)
        up(stone, 'stone', hx, hx+.201, top+.19, z0, z1)
        block(hx-.44, hx+.165, top+.19, top+.595, inner-s*.055, inner+s*.456, 0x353644, lid=False)
        up(stone, 'stone', hx-.44, hx+.165, top+.595, inner-s*.055, inner+s*.456)

    # Recessed water behind the four square spouts. A thin dark guard follows
    # the existing collision along the pedestrian side of the parapet.
    upper, middle = top+.176, top-.781
    up(water, 'ledge', hx-.51, hx+.05, upper, za, zb)
    east('stone', hx-.506, top+.13, top+.346, wn, ws)
    for edge, sign in ((wn, -1), (ws, 1)):
        wall('stone', edge, top+.13, top+.346, hx-.6, hx-.506, sign)
    for i in range(12):
        a = wn+(ws-wn)*i/12
        b = wn+(ws-wn)*(i+1)/12
        east('stone', hx-.6, top-1.13, top+.346, a, b, side=-1)
        up(stone, 'tile', hx-.6, hx-.506, top+.346, a, b, 0x8c8780)
    east('lamp', hx-.619, top+.297, top+.31, wn, ws, side=-1)
    block(hx-.585, hx-.545, top+1.113, top+1.165, wn, ws, 0x676260)
    for i in range(7):
        zz = wn+(ws-wn)*i/6
        cyl(stone, hx-.56, zz, .019, .019, top+.34-dem, top+1.125-dem,
            0x505258, n=5, top=False)
    for j in range(4):
        z = centre+(j-1.5)*(zb-za)/4.6
        block(hx+.04, hx+.157, middle-.014, upper+.096, z-.153, z+.153, 0x222530, lid=False)
        panel(stone, 'stone', (hx+.157, upper+.136, z-.15), (hx+.157, upper+.136, z+.15),
              (hx+.281, middle, z+.19), (hx+.281, middle, z-.19), (1, .1, 0), 0x939aae)
        up(stone, 'stone', hx-.484, hx+.098, upper+.624, z-.245, z+.245)
        east('face', hx+.098, upper+.139, upper+.624, z-.245, z+.245)
        east('face', hx-.484, upper+.139, upper+.624, z-.245, z+.245, side=-1)
        for sign in (-1, 1):
            wall('stone', z+sign*.245, upper+.139, upper+.624, hx-.484, hx+.098, sign)
        block(hx-.312, hx+.04, upper-.021, upper+.096, z-.161, z+.161, 0x3d3f49, lid=False)
        block(hx-.488, hx+.099, upper+.096, upper+.139, z-.252, z+.252, 0x242635)
        block(hx+.06, hx+.186, upper+.109, upper+.187, z-.123, z+.123, 0x292832)
        for side in (-1, 1):
            zz = z+side*.054
            panel(water, 'spill', (hx+.186, upper+.15, zz-.028),
                  (hx+.186, upper+.15, zz+.028), (hx+.303, middle, zz+.045),
                  (hx+.303, middle, zz-.045), (1, .1, 0))

    # Two heads with a roughly four metre lower fall. Use a short upper
    # ledge, leaving space for the aerated impact zone inside x <= 56 m.
    lip = hx+.312
    up(water, 'ledge', hx-.01, lip, middle-.006, za, zb)
    east('tile', lip-.071, middle-.18, middle-.01, za, zb, 0x606979)
    for key, origin, high, low, throw, n in (
        ('upper', hx+.006, upper, middle-.014, .193, 38),
        ('fall', lip-.024, middle, wet-.015, .478, 66)
    ):
        height = high-low

        def fall(u, t):
            z = za+(zb-za)*u
            x = origin+t*throw + t*(.026*sin(21*z)+.026*sin(7*z+.8*t)+.01*sin(50*z))
            return x, high-t*t*height, z, t*t

        rows = (0, .22, .49, .74, 1.) if key == 'upper' else (0, .12, .25, .4, .54, .71, .86, 1.)
        surface(key, n, rows, fall)
        # Glints on separate strands of water in front of the darker sheet.
        for i in range(n//2):
            z = za+(zb-za)*(i+rng.uniform(.15, .85))/(n//2)
            first = rng.uniform(.08, .71)
            last = min(.982, first+rng.uniform(.12, .41))
            width = rng.uniform(.005, .014)
            drift = rng.uniform(-.035, .035)
            dx = rng.uniform(.065, .105)
            line = []
            for k in range(5):
                t = first + (last-first)*k/4
                x = origin + t*(throw+dx)
                y = high - t*t*height
                zz = z + t*drift + .014*sin(i+2.51*k)
                w = width*(.25+.9*sin(pi*k/4))
                line.append(((x, y, zz-w), (x, y, zz+w)))
            for a, b in zip(line, line[1:]):
                panel(water, 'stream', a[0], a[1], b[1], b[0], (1, 0, 0))

    # Taper to the existing animated canal plane. The last row dips just
    # below it along a non-straight contour, with no coincident water faces.
    def splash(u, t):
        z = wn+.056+(ws-wn-.112)*u
        x = hx+.22+t*(2.927-.027*sin(53*u)**2-.014*sin(17*u)**2)
        h = .073*(.95+.41*sin(33*z)+.24*sin(14*z+13*t))
        wave = h*max(0, 1-abs(t-.196)*4.1) + .013*sin(24*t+6*z)*sin(68*t-z)
        tail = max(0., (t-.38)/.62)
        cross = .023*sin(44*t+2*z+1.43*sin(6*z)) + .013*sin(54*t+5*z)
        height = .026 + wave + (cross-.048)*tail - .03*max(0., 11*t-10.)
        return x, wet+height, z, t

    surface('foam', 49, (0., .103, .183, .258, .349, .49, .62, .71, .78, .85, .923, 1.), splash)
    for i in range(112):
        z = rng.uniform(za, zb)
        x = lip+rng.uniform(.44, .83)
        y = wet+rng.uniform(.064, .216)
        w, h = rng.uniform(.012, .045), rng.uniform(.018, .061)
        water.poly([point(x, y, z-w), point(x, y+h, z), point(x+.042, y, z+w)],
                   0xffffff, [uv('spray', 0, 1), uv('spray', .5, 0), uv('spray', 1, 1)],
                   (1, .4, 0))

    # Three illuminated rows of short jets. Light gradients on the basin
    # follow the same centres as the physical nozzles, no extra light objects.
    x0, z0, x1, z1 = layout['fountain']['box']
    py = fy+dem+.36
    up(water, 'pond', x0+.45, x1-.45, py, z0+.45, z1-.45)
    # Leave the player boundary untouched. The undercut and the skew of the
    # polished front stones are entirely inside the former tray's footprint.
    def apron(a, b, c, d, nx, nz, count):
        def edge(t, y, inset):
            return (a+(c-a)*t-nx*inset, py+y, b+(d-b)*t-nz*inset)
        panel(stone, 'plain', edge(0,-.01,.097), edge(1,-.01,.097),
              edge(1,-1.19,.097), edge(0,-1.19,.097), (nx, 0, nz), 0x20252a)
        for i in range(count):
            p, q = i/count, (i+.994)/count
            panel(stone, 'stone', edge(p,.062,0), edge(q,.062,0),
                  edge(q,-.297,.09), edge(p,-.297,.09), (nx, 0, nz))
    for s, z in ((1, z0), (-1, z1)):
        apron(x0, z, x1, z, 0, -s, 5)
    for s, x in ((1, x0), (-1, x1)):
        apron(x, z0, x, z1, -s, 0, 6)
    for s, z in ((1, z0), (-1, z1)):
        wall('tile', z+s*.45, py-.095, py+.062, x0+.45, x1-.45, s)
        for i in range(10):
            a = x0+i*(x1-x0)/10
            b = a+(x1-x0)/10
            up(stone, 'stone', a, b, py+.062, z, z+s*.45)
    for s, x in ((1, x0), (-1, x1)):
        east('tile', x+s*.45, py-.095, py+.062, z0+.45, z1-.45, side=s)
        for i in range(12):
            a = z0+.45+i*(z1-z0-.9)/12
            b = a+(z1-z0-.9)/12
            up(stone, 'stone', x, x+s*.45, py+.062, a, b)
    for row, z in enumerate(np.linspace(z0+1.6, z1-1.6, 3)):
        for x in np.arange(x0+1.4, x1-1., 1.6):
            height = (1.6 if row == 1 else 1.1)*rng.uniform(.91, 1.)
            cyl(stone, x, z, .133, .108, py-.012-dem, py+.037-dem, 0x4b565f, n=6)
            # Cross-sections pinch in the middle and bead at the crest.
            for k in range(5):
                a, b = 2*pi*k/5, 2*pi*(k+1)/5
                arc = []
                for t, r in ((.01, .085), (.39, .042), (.82, .047), (.947, .072), (1, .027)):
                    dx, dz = .053*t*t, .017*sin(8*t)
                    arc.append([(x+dx+r*cos(th), py+t*height, z+dz+r*sin(th)) for th in (a, b)])
                for lo, hi in zip(arc, arc[1:]):
                    panel(water, 'jet'+str(row), hi[0], hi[1], lo[1], lo[0],
                          (cos((a+b)/2), 0, sin((a+b)/2)))
            for k in range(4):
                a = k*pi/2+rng.random()
                dx, dz = .21*cos(a), .21*sin(a)
                fall_h = height*rng.uniform(.42, .87)
                edges = []
                for t in (0., .32, .71, 1.):
                    w = .012-.007*t
                    ox = x+.047+t*dx
                    oy = py+height*.944+.042*sin(pi*t)-fall_h*t*t
                    oz = z+t*dz
                    edges.append(((ox-w, oy, oz), (ox+w, oy, oz)))
                for hi, lo in zip(edges, edges[1:]):
                    panel(water, 'stream', hi[0], hi[1], lo[1], lo[0], (0, 0, sin(a)))


def materials(stone, material, texture):
    """Two PBR materials share a day and night sheet, including the plain swatch."""
    stone.uv[:] = [uv('plain') if p == (0., 0.) else p for p in stone.uv]
    day, night = texture_pair()
    albedo = texture('cheonggye_ripples', SIZE, lambda _: day)
    lighting = texture('cheonggye_reflections', SIZE, lambda _: night)
    stone_mat = material('Plaza_Stone', albedo, .81)
    stone_mat['receiveShadow'] = True
    water_mat = material('Plaza_Water', albedo, .26, .015)
    for mat in (stone_mat, water_mat):
        nt = mat.node_tree
        tex = nt.nodes.new('ShaderNodeTexImage')
        tex.image = lighting
        shader = nt.nodes.get('Principled BSDF')
        nt.links.new(tex.outputs['Color'], shader.inputs['Emission Color'])
        shader.inputs['Emission Strength'].default_value = 1.
    return stone_mat, water_mat


def spray_normals(mesh):
    """Approximate whitewater scatter on the two thin sheets only.

    The unlit backing stone shows between thousands of rounded droplets.
    Lean the droplet normals towards the sky to represent that rough surface
    without a separate normal map, lamp or additional faces. Blender is Z-up.
    """
    uv_layer = mesh.uv_layers.active.data
    rectangles = [RECT[k] for k in ('fall', 'upper', 'stream', 'spill')]
    normals = [(0., 0., 0.)] * len(mesh.loops)
    for i, corner in enumerate(mesh.corner_normals):
        u, v = uv_layer[i].uv
        px, py = u*SIZE, (1-v)*SIZE
        if not any(a < px < c and b < py < d for a, b, c, d in rectangles):
            continue
        nx, ny, nz = corner.vector
        if nx > .52:
            normals[i] = (nx, ny*.69, nz+.765*nx)
    mesh.normals_split_custom_set(normals)
