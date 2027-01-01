"""Original surfaces for the pre-renovation Seoul Olympic Stadium.

Visual references only, no photographs, sponsor marks or emblems in the maps.
Seoul, June 2022 (gates, tiers, track): https://mediahub.seoul.go.kr/archives/2004815
Seoul Institute (concrete shell): https://data.si.re.kr/photo/06R02403Dc72000
2019 track: https://mobile.newsis.com/view/NISX20190906_0000763087
Field and tier count: https://stadium.seoul.go.kr/digital-archive/video/olympic-main-stadium
Colours, ageing, aisle positions, hardware and lighting are estimates.
"""
import numpy as np
from hero_pbr import Atlas, noise, rgb


def paint():
    a = Atlas(1024, 1024, 4)
    rng = np.random.default_rng(1988)

    def concrete(name, *box, tone='#c9c4b6'):
        r = a.region(name, *box).fill(tone, .86)
        rain = noise(rng, r.h, r.w, 13, stretch=(9, 1))
        r.shade(.89+.22*noise(rng, r.h, r.w, 57)-.3*np.maximum(0, rain-.45)
                + .027*rng.standard_normal(r.X.shape))
        for v in (r.X, r.Y):
            seam = np.abs((v+.75) % 1.5-.75)
            r.color[seam < .032] *= .79
            r.height[seam < .032] = -.009
        return r

    # One pair of bays. The galleries are set behind the rising frames.
    r = concrete('bay', 0, 0, 384, 640, (18, 32))
    x, y = r.X, r.Y
    u = x % 9
    for base, top in [(0, 4.5), (6, 10), (11.5, 15.5), (17, 19.6)]:
        floor = (y > base) & (y < top)
        v = (y-base)/(top-base)
        r.color[floor] = rgb('#565951')*(1.05-.74*v[floor, None])
        r.height[floor] = -.11
        for i in range(2):
            c = 4.5+i*9
            # Roll grille and steel-framed doors in alternating portals.
            glass = i == 1 or base == 11.5
            w = 2.36 if glass else 3.25
            h = base + (2.85 if not base else 2.2)
            r.paint(c-w-.14, base, c+w+.14, h+.15, '#1b2223', -.08, .62)
            if glass:
                for j in range(6):
                    left = c-w+2*w*j/6
                    r.paint(left, base+.1, left+2*w/6-.06, h, '#415258', -.12, .23, .25,
                            '#947048' if (i+j+int(base)) % 5 < 2 else '#3f4039')
                    r.paint(left, base+.04, left+.04, h, '#9e9e92', -.07, .37, .3)
                for side in (-1, 1):
                    r.paint(c+.13*side, base+.7, c+.13*side+.06, base+1.42, '#d9d0b7', -.05)
            else:
                r.paint(c-w, base+.05, c+w, h, '#454744', -.1, .5, .35)
                for xx in np.arange(c-w, c+w, .19):
                    r.paint(xx, base, xx+.056, h, '#878b83', -.08)
            r.paint(c-w, h-.48, c+w, h-.42, '#999b93', -.07, .45)
            r.paint(c-1.1, top-.45, c+1.1, top-.35, '#a09983', -.08, .28, 0, '#ffefcd')
            if base:
                r.paint(c-4.5, base, c+4.5, base+.74, '#928f85', .01, .87)
                for xx in np.arange(c-4.5, c+4.5, .26):
                    r.paint(xx, base+.74, xx+.05, base+1.22, '#807e76', .02)
                r.paint(c-4.5, base+1.2, c+4.5, base+1.28, '#c1bcab', .02)
        r.shade(np.where(floor, .62+.38*np.minimum(1, (top-y)*.7), 1))
    # Poured upper panels. Dark joints, vertical runoff and tie holes.
    form = (y > 19.6) & (np.abs((u+1.5) % 3-1.5) < .055)
    r.color[form] *= .54
    r.height[form] -= .03
    r.color[(y > 19.6) & (np.hypot(u % .75-.375, y % .75-.375) < .038)] *= .52
    r.shade(.62+.38*np.minimum(1, np.minimum(u, 9-u)/2.4))
    r.shade(1-.36*np.exp(-y/.65)-.25*np.exp((y-32)/1.3))
    r.light(.09+.52*np.exp(-((u-4.5)/2.5)**2)*np.exp(-((y-13)/12)**2), '#ffe3b8')
    r = concrete('rib', 384, 0, 96, 640, (3, 32), tone='#dfdace')
    r.shade(.88+.12*np.minimum(1, r.Y/3))
    r.light(.18+.75*np.exp(-r.Y/16), '#ffebce')

    # One quadrant of the 110 x 75 m turf. Bands follow the mower passes.
    # Dry, worn leaf tips are more common in front of goal and on the spot.
    r = a.region('pitch', 480, 0, 544, 384, (55, 37.5)).fill('#487935', .94)
    x, y = r.X, r.Y
    grass = noise(rng, r.h, r.w, 27, stretch=(.7, 2.5))
    wear = np.exp(-((x-51)/3.5)**2-(y/4.2)**2)+.7*np.exp(-((x-41.5)**2+y*y)/1.2)
    r.color += (rgb('#b09a59')-r.color)*(wear*np.maximum(0, grass-.26))[..., None]
    r.shade(.97+.055*np.tanh(16*np.cos(x*np.pi/5.1))
            +.018*np.sin(y*3.5)+.24*(grass-.5)+.063*rng.standard_normal(x.shape))
    d = np.minimum(np.abs(np.hypot(x, y)-9.15), np.maximum(x, y-34))
    for w, h in [(52.5, 34), (16.5, 20.16), (5.5, 9.16)]:
        t = 52.5-x if w < 52 else x
        d = np.minimum(d, np.maximum(-t, np.abs(np.maximum(t-w, y-h))))
    d = np.minimum(d, np.maximum(x-36, np.abs(np.hypot(x-41.5, y)-9.15)))
    d = np.minimum(d, np.minimum(np.hypot(x-41.5, y), np.hypot(x, y))-.13)
    d = np.minimum(d, np.where((x < 52.5) & (y < 34), np.abs(np.hypot(x-52.5, y-34)-1), 10))
    r.color += (rgb('#f2f3df')-r.color)*np.clip((.137-d)/.09, 0, 1)[..., None]
    r.height[:] = .003*rng.standard_normal(x.shape)
    r.light(.87+.17*np.cos(y/12)*np.cos(x/19), '#eef6ff')

    r = a.region('track', 480, 384, 544, 256, (24, 8*1.22)).fill('#a54130', .92)
    x, y = r.X, r.Y
    r.shade(1+.12*(noise(rng, r.h, r.w, 57)-.5)+.036*rng.standard_normal(x.shape))
    # The first and last painted edges also serve as curbs.
    d = np.abs((y+.61) % 1.22-.61)
    r.color += (rgb('#f9e9d5')-r.color)*np.clip((.066-d)/.044, 0, 1)[..., None]
    r.color[(x < .34) & (d < .06)] = rgb('#f8c266')
    r.color[(x > 12) & (x < 12.1) & (d < .22)] = rgb('#edeee5')
    r.light(.64, '#e8f5ff')

    # One short panel at the finish line. Keep the lane stripes continuous.
    r = a.region('finish', 720, 872, 152, 48, (8*1.22, 4.88)).fill('#a54130', .92)
    r.shade(1+.046*rng.standard_normal(r.X.shape))
    white = '#faefdb'
    for i in range(9):
        r.paint(i*1.22-.044, 0, i*1.22+.044, 4.88, white)
    r.paint(0, 3.68, 9.76, 3.82, white)
    digits = ['2622227', '691248f', 'e11611e', '1359f11', 'f88e11e', '688e996', 'f112244', '6996996']
    for i, rows in enumerate(digits):
        for y, row in enumerate(rows):
            for x in range(4):
                if int(row, 16) & (8 >> x):
                    x0, y0 = i*1.22+.34+x*.135, 3.04-y*.24
                    r.paint(x0, y0, x0+.143, y0+.25, white)
    r.light(.64, '#e8f5ff')

    # A half-section on either side of a stair. Chair pans, the curve of
    # the backrest and the shaded gap beneath it have separate relief.
    for i, (name, tone) in enumerate([('blue', '#3982bb'), ('red', '#c44239'),
                                      ('gold', '#dda640'), ('ivory', '#dfddd2')]):
        r = a.region(name, i % 2*144, 640+i//2*192, 144, 192, (8, 12)).fill('#585551')
        x, y = r.X, r.Y
        u, v = np.abs(x % .5-.25), y % .8
        step = v % .4
        seat = (x < 7) & ((u/.235)**4+((v-.43)/.333)**4 < 1)
        back = seat & (v > .35)
        r.color[~seat] *= .53
        r.color[seat] = rgb(tone)*.85
        r.color[back] = rgb(tone)*1.12
        r.color[seat & (v > .28) & (v < .39)] *= .48
        r.color[back & (v > .65)] *= 1.21
        r.color[back & (u < .08) & (v > .54) & (v < .62)] *= .48
        r.shade(1.04-1.8*u*u)
        r.height[seat] = .036
        r.height[back] = (.084+.135*(v-.35)-u*u*.52)[back]
        r.rough[seat] = .78
        r.shade(rng.uniform(.80, 1.13, (15, 16))[(y/.8).astype(int), (x/.5).astype(int)])
        aisle = x > 7.16
        r.color[aisle] = rgb('#c3bfb3')
        r.color[aisle & (step < .115)] *= .44
        r.color[(x > 7.16) & (x < 7.28)] = rgb('#e3b462')
        r.color[(x > 7.89) & (y % 2 < .19)] *= .55
        r.height[aisle] = step[aisle]*.23
        r.light(.62, '#dfe9ff')

    # Standing seams run across the roof from the visible inner lip.
    r = a.region('roof', 288, 640, 240, 384, (10, 32)).fill('#c7c8c4', .58, .16)
    x, y = r.X, r.Y
    r.shade(1+.19*(noise(rng, r.h, r.w, 33, stretch=(4, 1))-.5)+.013*rng.standard_normal(x.shape))
    rib = x % .625
    r.color[rib < .065] *= .74
    r.height[rib < .065] += .023
    r.color[y % 4 < .09] *= .76
    r.shade(1-.29*np.exp(-np.minimum(x, 10-x)/.38))
    # Recessed ventilation strip and slats across the outer third.
    slot = (y > 20) & (y < 24)
    r.color[slot] = rgb('#424648')
    r.height[slot] = -.10
    r.color[slot & (x % 1.25 < .12)] = rgb('#b8b9b2')
    r.color[slot & (y % .5 < .12)] *= 1.5
    r.light(.046, '#e6ecff')
    r = a.region('soffit', 528, 640, 192, 384, (9, 30)).fill('#867d70', .78)
    x, y = r.X, r.Y
    r.shade(.88+.12*np.cos(x*17))
    bar = (y % 2.5 < .17) | (x % 3 < .11)
    r.color[bar] = rgb('#dbd4c5')
    r.height[bar] = .11
    r.color[(y % 2.5 > 2.22) | (x % 3 > 2.85)] *= .51
    r.shade(.55+.45*np.minimum(1, np.minimum(x, 9-x)/1.3))
    r.light(.38*np.exp(-y/17), '#f5eadb')
    r = concrete('wall', 720, 640, 112, 92, (9, 5), tone='#c1bbad')
    r.light(.3, '#eee8d9')
    r = concrete('paving', 832, 640, 72, 92, (9, 9), tone='#a9a49a')
    r.color[(r.X < .21) | (r.Y < .21)] *= .67
    r.light(.12, '#ffedd4')
    # Recessed entry in the middle of each seating section. Perspective
    # returns and the lit lintel fit into the same material as the seats.
    r = concrete('entry', 904, 640, 120, 92, (4, 2.4), tone='#ccc7bb')
    x, y = np.abs(r.X-2), r.Y
    opening = (x < 1.77) & (y < 2.08)
    r.color[opening] = rgb('#26262a')
    r.color[opening & (x > 1.2)] = rgb('#53565a')
    r.color[opening & (y < .48) & (y % .16 < .063)] = rgb('#828278')
    r.color[opening & (y > 1.05) & (y < 1.12)] = rgb('#947954')
    r.height[opening] = -.075
    r.shade(.52+.48*np.minimum(1, x*.68))
    r.paint(1.5, 1.9, 2.5, 2.04, '#c7d5ca', glow='#ffedd2')
    r.paint(1.66, 1.81, 2.34, 2.04, '#187356', glow='#22805b')
    r.paint(1.86, 1.88, 2.14, 1.98, '#f4fff4', glow='#dcffe5')
    r = a.region('fascia', 720, 732, 148, 28, (9, .83)).fill('#c9c2b2')
    r.color[r.Y < .14] *= .46
    r.color[(r.Y > .54) & (r.Y < .65)] = rgb('#435962')
    r.color[r.X % 1.5 < .064] *= .67
    r.light(.47, '#fffae4')
    r = a.region('guard', 868, 732, 156, 28, (9, .7)).fill('#354954', .4)
    r.color[(r.Y % .28 < .05) | (r.X % .75 < .071)] = rgb('#c2c9c8')
    r.paint(0, .6, 9, .7, '#dfded5', .025, .37, .47)
    r.light(.39, '#e4f5ff')
    r = a.region('gallery', 720, 760, 304, 64, (18, 3)).fill('#242a2e', .29, .27)
    for i in range(12):
        r.paint(i*1.5+.08, .28, (i+1)*1.5-.04, 2.28, '#41505a', -.04, .16, .28,
                '#988061' if i in (1, 2, 5, 8, 9, 10) else '#313942')
        r.paint(i*1.5, .28, i*1.5+.07, 2.28, '#92918b', .04, .5)
    r.shade(1.25-.8*r.Y/3)
    r.paint(0, 2.36, 18, 3, '#cbc7b9', .08, .8, 0, '#605b54')
    r = a.region('rail', 720, 824, 304, 48, (12, 1.8)).fill('#4e7374')
    bars = (r.X % .16 < .05) | (r.Y % .79 < .07) | (r.X % 2 < .09)
    r.color[bars] = rgb('#b8b9b0')
    r.height[bars] = .042
    r.light(.38, '#edf3ff')
    r = a.region('flood', 872, 872, 152, 48, (9, 1.2)).fill('#393b3c', .45, .35)
    lens = (np.hypot(r.X % .45-.225, r.Y % .4-.2) < .156) & (np.abs(r.X-4.5) < 4.05)
    r.height[lens] = -.042
    r.color[lens] = rgb('#d1d4ce')
    r.glow[lens] = rgb('#f4faff')
    r = a.region('screen', 720, 920, 152, 64, (24, 9)).fill('#161b1d', .42)
    # A quiet venue identifier in the LED grid. No event or live score.
    u, v = r.X, r.Y
    lanes = (u*.54+v) % .8 < .16
    r.glow[:] = rgb('#12355c')*(.4+.7*u[..., None]/24)
    r.glow[lanes & ((u+v < 7) | (u+v > 26))] = rgb('#429eac')
    letters = ['f88871e', 'f88e88f', '6999996', '9999996', '888888f']
    for i, rows in enumerate(letters):
        for y, row in enumerate(rows):
            for x in range(4):
                if int(row, 16) & (8 >> x):
                    x0, y0 = 4.75+i*3+x*.57, 6.15-y*.56
                    r.paint(x0, y0, x0+.59, y0+.57, '#8b9ba4', glow='#bcced4')
    r.color[(r.X % 1.5 < .14) | (r.Y % 1.5 < .18)] *= 1.24
    # Four plaques on the plaza entrance. The sequence is illustrative.
    for i, digit in enumerate(['2622227', '691248f', 'e11611e', '1359f11']):
        r = a.region('gate'+str(i), 872+i*38, 920, 38, 32, (20, 12)).fill('#234363')
        for k, rows in enumerate(['6999996', '000f000', digit]):
            for y, row in enumerate(rows):
                for x in range(4):
                    if int(row, 16) & (8 >> x):
                        x0, y0 = 2+6*k+x, 8.5-y
                        r.paint(x0, y0, x0+1, y0+1, '#f3f1dd', glow='#ffeccf')
    r = a.region('tunnel', 872, 952, 152, 32, (6, 3)).fill('#191918')
    r.paint(0, 0, 6, .51, '#736e67')
    r.paint(2.25, 2.5, 3.75, 2.71, '#c4c0a6', 0, .48, 0, '#ffeed4')
    r.shade(.4+.6*np.clip(abs(r.X-3)/3, 0, 1)**3)
    for i, (name, colour, rough, metal, brightness) in enumerate([
        ('steel', '#c0c2c1', .42, .46, .34), ('black', '#393939', .55, .27, .08),
        ('white', '#f7f6e9', .64, .06, .63), ('bronze', '#a08769', .42, .62, .16),
        ('apron', '#964339', .91, 0, .47), ('green', '#457264', .95, 0, .54), ('sand', '#c4a578', .97, 0, .37),
        ('flag', '#ffa12d', .79, 0, .88)]):
        r = a.region(name, 720+38*i, 984, 38, 40, (1, 1)).fill(colour, rough, metal)
        r.shade(.97+.06*rng.random(r.X.shape))
        r.light(brightness, '#e9f3ff')
    return a
