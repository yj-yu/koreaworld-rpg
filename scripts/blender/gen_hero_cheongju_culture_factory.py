"""Cheongju Culture Factory, main hall (2019). Local +Z looks over the lawn.

node scripts/regional-landmarks/build-bespoke.mjs cheongju-culture-factory

Architect photographs, SPACE Group, https://www.spacea.com/renew/works_detail.html?idx=884&p_gbn=prize
Photos 2 through 5 show the west entrances, return, roof sign and balcony
breaks. Photo 6 shows the atrium framing and 9 the pierced brick screen.
The photograph dates are unknown. The avenue elevation, south end, garden,
roof plant and eight collision volumes follow the earlier big-buildings.mjs
survey and its map outline. Other faces, heights, spacing and lights are
estimates. No part of the neighbouring art museum or its chimney is included.
"""
from copy import copy
from math import exp, pi
from pathlib import Path
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_ktx_station import Kit, letters, tint, mix  # noqa: E402

ID = 'cheongju-culture-factory'
H, BASE = 29.5, -8
C, BONE, SHADE = 'e9e7e1', 'f4f1e9', 'bcbab4'
FRAME, DARK, METAL = '33444d', '22333a', '87999c'
BRICK, DEEP, PALE = 'af8572', '74544d', 'c09983'
GLASS = ('294651', '32545b', '31545f', '3e626b', '284252', '3b5566')
UP, OUT = (0, 1, 0), (0, 0, 1)
K = Kit(ID, glow=(.59, .425, .252), rough=.59, seed=2019)


def fine_layer(base):
    """Build seams, handles and the pierced screen after the building shell."""
    detail = copy(base)
    for name in ('matte', 'lamp'):
        surface = copy(getattr(base, name))
        surface.vertices, surface.faces, surface.colors = [], [], []
        setattr(detail, name, surface)
    return detail


D = fine_layer(K)
for layer in (K.matte, K.lamp, D.matte, D.lamp):
    layer.light = {}


def cells(a, b, n):
    for i in range(n):
        yield (a + (b - a) * i / n, a + (b - a) * (i + 1) / n)


def wall(k, a, b, low, high, z, color, glow=False):
    assert b > a and high > low
    if isinstance(color, tuple):
        color = [color[0]] * 2 + [color[1]] * 2
    k.face([(a, low, z), (b, low, z), (b, high, z), (a, high, z)], color, OUT, glow)


def floor(k, a, b, near, far, y, color, glow=False, down=False):
    k.face([(a, y, near), (b, y, near), (b, y, far), (a, y, far)],
           color, (0, -1, 0) if down else UP, glow)


def post(k, x, lo, hi, width, front, color=C, back=0):
    k.box(x - width / 2, x + width / 2, lo, hi, back, front, color, 'bnt')


def band(k, a, b, y0, y1, z, color=C, back=0):
    k.box(a, b, y0, y1, back, z, color, 'nwe')


def lamp(k, a, b, y0, y1, z):
    wall(k, a, b, y0, y1, z, 'e2d6b7', True)


def nameplate(text, position, y, z, size, color, glow=False):
    # The common lettering kit has no compound ㅘ. Draw 화 in the same
    # width, including the three separate strokes below the circle.
    for i, ch in enumerate(text):
        x = position + (i - (len(text)-1)/2) * size * 1.11
        if ch == '화':
            left = x - size * .5
            for a, b, lo, hi in ((.18,.40,.89,.98), (.03,.54,.74,.82),
                                  (.03,.57,.10,.18), (.24,.32,.12,.35),
                                  (.66,.75,.04,.96), (.72,.98,.46,.55)):
                wall(D, left + a*size, left + b*size, y + lo*size, y + hi*size, z, color, glow)
            from math import cos, sin, tau
            for j in range(12):
                pts = [(left + (.282 + r*cos(t*tau/12))*size, y + (.533 + r*sin(t*tau/12))*size, z)
                       for t, r in ((j,.185),(j+1,.185),(j+1,.106),(j,.106))]
                D.face(pts, color, OUT, glow)
        elif ch == '관':
            left = x - size * .5
            for a,b,lo,hi in ((.01,.48,.85,.93),(.4,.48,.61,.93),
                              (.02,.54,.44,.52),(.22,.3,.45,.67),
                              (.66,.74,.36,.96),(.68,.96,.61,.69),
                              (.21,.29,.04,.30),(.21,.85,.04,.12)):
                wall(D, left+a*size, left+b*size, y+lo*size, y+hi*size, z, color, glow)
        elif ch != ' ':
            letters(D, ch, x, y, z, size, color, glow=glow, weight=.101)


def doors(x, width, pairs, sill, head, high, grab):
    """Tall glazing meets the terrain at both the detailed and coarse heights."""
    lo, hi = x - width / 2, x + width / 2
    wall(K, lo, hi, BASE, sill, .06, '706d63')
    wall(K, lo, hi, sill, high, .063, '263c45')
    for i, (a, b) in enumerate(cells(lo, hi, 2*pairs)):
        col = K.rng.choice(('38515a', '46606b', '485f66'))
        wall(K, a+.055, b-.055, sill+.05, head+.02, .089, (FRAME, col))
        # Side doors see a shorter run of the lit rear wall.
        u = i/6
        wash(K, 'doors', span=(u, u+1/6, 0, 1 if pairs == 3 else .695))
        wall(K, a+.055, b-.055, head+.15, high-.065, .093,
             ('455c65', '27373f'), i % 3 == 1)
        if i % 3 != 1:
            wash(K, 'ceiling')
        post(K, a, sill, high, .11, .157, 'bfc3bd', .061)
        wash(K, 'trim', 3)
        h = b-.176 if i % 2 == 0 else a+.176
        lowbar, topbar = grab
        post(D, h, lowbar, topbar, .052, .228, 'e0dfd6', .152)
        wash(D, 'trim', 3)
        for yy in (lowbar+.09, topbar-.11):
            D.box(h-.025, h+.025, yy, yy+.055, .09, .16, '879396', 'bns')
        wall(D, a+.06, b-.06, topbar-.61, topbar-.56, .109, 'a1b3b6')
        wall(D, a+.04, b-.04, sill+.018, sill+.077, .122, '838c8e')
    post(K, hi, sill, high, .11, .157, 'bfc3bd', .061)
    wash(K, 'trim', 3)
    band(K, lo-.14, hi+.14, head, head+.15, .18, 'abafac')
    wash(K, 'trim', 3)
    lamp(D, lo-.08, hi+.08, head+.15, head+.205, .186)
    wall(D, lo, hi, sill, sill+.032, .18, 'd2c7a6')


def canopy(x, w, soffit, reach, main=False):
    a, b = x - w/2, x + w/2
    K.box(a, b, soffit, soffit+.41, -.03, reach, C, 'n', top='c4c3ba')
    wash(K, 'trim', 5)
    wall(D, a, b, soffit+.052, soffit+.112, reach+.02, '87857d')
    floor(D, a+.12, b-.12, .19, reach-.12, soffit-.018, '9d9993', down=True)
    for u, v in cells(a+.24, b-.24, 7 if main else 5):
        floor(D, u+.03, v-.03, .24, reach-.15, soffit-.035, 'c7c2b9', down=True)
        wash(D, 'soffit')
        for q in (.73, reach-.61):
            m = (u+v)*.5
            floor(D, m-.095, m+.095, q-.095, q+.095, soffit-.06, 'ffedbd', True, True)
    if main:
        for u in (a+.26, b-.26):
            K.box(u-.145, u+.145, -.01, soffit, -.08, .24, BONE, 'bnt')
            wash(K, 'column', 3)
            lamp(D, u-.047, u+.047, .35, soffit-.09, .255)


def ribbon(a, b, y, height=1.12, n=9, depth=.012, shade=False):
    glass = K.rng.choice(GLASS)
    wall(K, a, b, y, y+height, depth, (tint(glass, 1.2), tint(glass, .73)), K.rng.random()<.23)
    band(K, a-.065, b+.065, y-.115, y, depth+.13, SHADE, depth-.01)
    if shade:
        band(D, a-.08, b+.08, y+height, y+height+.13, depth+.18, C, depth-.01)
    for i, (x, r) in enumerate(cells(a, b, n)):
        wall(D, x, x+.075, y, y+height, depth+.038, C)
        if i % 4 == 1:
            wall(D, x+.10, r-.04, y+.07, y+height-.06, depth+.026, '537280', K.rng.random()<.32)
    wall(D, b-.07, b, y, y+height, depth+.038, C)


def glazing(a, b, low, high, nx, levels, depth=.013, blue=False):
    """Vertical strips of glass with changing sky reflection, joints and transoms."""
    for i, (u, v) in enumerate(cells(a, b, nx)):
        tone = K.rng.choice(GLASS)
        for j, (lo, hi) in enumerate(zip(levels, levels[1:])):
            t = (lo-low)/(high-low)
            color = mix(tone, 'aac5d6' if blue else '648397', t**1.4)
            lit = (hi-lo < 1.6 and K.rng.random() < .13)
            wall(K, u, v, lo, hi, depth, (tint(color, .83), tint(color, 1.07)), lit)
            if not lit:
                if blue and nx == 14:
                    if j == 0:
                        wash(K, 'foyer', span=(i/nx, (i+1)/nx, 0, 1))
                    else:
                        wash(K, 'atrium', span=(i/nx, (i+1)/nx, (lo-4.2)/27.8, (hi-4.2)/27.8))
                elif low == .19 and nx == 6:
                    if j < 2:
                        wash(K, 'shops', span=(i/nx, (i+1)/nx, lo/5.18, hi/5.18))
                    elif j == 3:
                        wash(K, 'gallery' if (a+i)%7 < 3 else 'blue')
                elif blue:
                    wash(K, 'blue')
        wall(K, u, u+.068, low, high, depth+.039, '53676c' if blue else METAL)
    for y in levels[1:-1]:
        wall(K, a, b, y-.063, y+.05, depth+.06, METAL)
    wall(K, b-.07, b, low, high, depth+.039, METAL)


def brick_screen(a, b, y0=13.03, y1=17.03):
    # The photo shows a gap every second course. Crossing recessed piers
    # and face courses leave real openings onto the wall behind the screen.
    wall(K, a, b, y0, y1, -.205, ('795749', '64463c'))
    wall(K, a, b, 12.17, y0, .027, ('bc9581', 'aa826f'))
    wall(K, a, b, y1, 17.63, .027, ('ae8773', 'b6907d'))
    for i, (x, right) in enumerate(cells(a, b, max(3, round((b-a)/.32)))):
        color = tint(BRICK, D.rng.uniform(.94, 1.055))
        gap = .108 if i % 4 else .119
        wall(D, x, right-gap, y0, y1, -.003, color)
    for i, (lo, hi) in enumerate(cells(y0, y1, round((y1-y0)/.19))):
        wall(D, a, b, lo, hi-.086, .024, tint('b08976', .97 if i%2 else 1.015))
    for y in (12.45, 17.3):
        wall(D, a, b, y, y+.023, .041, PALE)


def balcony(a, b, low, high, short=False):
    # A real setback and shadowed soffit in the upper gallery.
    depth = -1.72 if not short else -2.12
    floor(K, a, b, depth, .04, low, 'a39c8f')
    floor(K, a, b, depth, .04, high, '6a6964', down=True)
    for x in (a, b):
        post(K, x, low, high, .15, .035, 'a89f92', depth)
    wall(K, a, b, low, high, depth, ('435058', '242e35'))
    for k, (u, v) in enumerate(cells(a+.22, b-.22, 4 if short else 7)):
        wall(D, u, v-.06, low+.08, high-.16, depth+.025,
             ('44565b', '273944'), k==1 and short)
    if short:
        for p in (a+.28, b-.28):
            post(K, p, low, high, .32, -1.02, SHADE, depth)
        h = low+1.09
        wall(K, a, b, low, low+.27, .047, C)
        band(D, a, b, h, h+.069, .075, METAL, -.02)
        for u, _ in cells(a, b, max(4, round(b-a))):
            wall(D, u, u+.053, low+.26, h, .064, METAL)
    else:
        wall(K, a, b, low, low+.94, .036, ('9b7363', 'b89986'))
        band(D, a, b, low+.94, low+1.012, .089, '907867', .022)
        for q in (.24, .49, .72):
            wall(D, a, b, low+q, low+q+.024, .052, '8b6958')
    lamp(D, a+.21, b-.21, high-.115, high-.048, depth+.07)


def shop(a, b, entrance, south):
    wall(K, a, b, BASE, .19, .006, ('615f57', '898784'))
    glazing(a, b, .19, 11.71, 6, [.19, 2.92, 5.18, 6.42, 10.9, 11.71])
    wall(K, a, b, 5.16, 6.39, .067, ('55827a', '67928f'))
    for u, _ in cells(a, b, 6):
        wall(D, u, u+.068, 5.16, 6.39, .102, FRAME)
        post(D, u, .19, 2.91, .073, .118, FRAME, .028)
    wall(D, a, b, 2.875, 2.963, .122, FRAME)
    if K.rng.random() < .73:
        for i,(u,v) in enumerate(cells(a,b,6)):
            if (i+1)%4:
                wall(D,u+.08,v-.04,4.16,4.43,.079,'c9be9f',True)
            if i%3 != 1:
                wall(D,u+.08,v-.04,9.26,9.46,.079,'c0bfa5',True)
    if entrance:
        m = (a+b)/2
        with K.at(0, .084):
            if south:
                doors(m, 5.74, 2, 1.42, 5.17, 5.81, (2.08,4.20))
            else:
                doors(m, 5.74, 2, -3.25, 2.17, 3.92, (-2.44,.94))
        canopy(m, b-a+.79, 5.92 if south else 5.02, 3.66)


def face_bay(left, right, gallery, tiny, landing, entrance, south):
    a, b = left+.31, right-.31
    shop(a, b, entrance, south)
    band(K, left, right, 11.71, 12.17, .205, BONE, -.22)
    if landing:
        # The last bay on the projecting wing is open at the corner.
        length = max(1.5, (b-a)*.36)
        brick_screen(a, a+length)
        balcony(a+length, b, 12.17, 16.93, True)
        wall(K, a+length, b, 16.93, 17.63, .027, BRICK)
    else:
        brick_screen(a, b)
    band(K, left, right, 17.63, 18.39, .14, C, -.22)
    if gallery:
        wall(K, left, right, 18.39, 19.99, .026, BRICK)
        balcony(a, b, 19.99, 22.55)
        band(K, left, right, 22.55, 22.94, .205, BONE, -.13)
    else:
        wall(K, left, right, 18.39, 22.94, -.033, C)
        for y in (18.39, 21.70):
            ribbon(a+.05, b-.05, y, 1.075, 9)
    wall(K, left, right, 22.94, 28.93, -.033, ('eeeae4', 'dad9d4'))
    if tiny:
        for x in (a+1.18, b-2.48):
            ribbon(x, x+1.31, 26.67, 1.22, 2, shade=True)
    else:
        ribbon(a+.07, b-.07, 26.79, 1.12, 9, shade=True)
    for y in (24.32, 25.66):
        wall(D, a, b, y, y+.028, .004, 'c3c1b9')


def plaza_wall(width, n, galleries, tiny, landing=-1, entrance=-1, south=False):
    # Double ribs are aligned with the joints that cross both storeys of glass.
    for i, (a,b) in enumerate(cells(0, width, n)):
        face_bay(a, b, i in galleries, i==tiny, i==landing, i==entrance, south)
    for i in range(n+1):
        x = width*i/n
        post(K, x, BASE, 28.97, .71, .45, BONE, -.33)
        wash(K, 'rib', 3)
        wall(K, x-.084, x+.084, .2, 28.92, .47, SHADE)
        wash(K, 'rib')
        for t in (-.20, .20):
            post(D, x+t, .12, 28.89, .21, .59, 'eee9dd', .447)
            wash(D, 'rib', 3)
        wall(D, x-.31, x+.31, .03, .32, .606, 'a69685')
    band(K, -.34, width+.34, 28.93, 30.34, .63, BONE, -.53)
    wall(D, 0, width, 29.02, 29.12, .649, 'd1cec3')
    band(D, -.35, width+.35, 30.32, 30.44, .74, SHADE, -.23)


def lawn():
    # From the lawn, six bays beside the stair tower. The second entrance
    # lies below the two small windows, between the two open galleries.
    with K.at(-71, 43.2):
        plaza_wall(54.8, 6, (3,4,5), 4, 5, 4)
        nameplate('문화제조창', 50.18, 28.97, .771, 1.31, '282733')
    # On the return the wide strip windows continue around the corner.
    with K.at(-16.2, 43.2, pi/2):
        plaza_wall(26.46, 3, (0,1), 1)
        wall(K, 26.45, 30.91, BASE, 30.31, .012, C)
    with K.at(5.8, 12.3):
        plaza_wall(62.5, 7, (1,2,3), 2, entrance=2, south=True)


def paving():
    # The 1.41 m footprint and the 49 cm sill stay fixed. A 60 cm landing
    # leaves 27 cm per tread. Each edge returns around the sides, so a walker
    # approaching across the fall also meets only one 17.8 cm rise at a time.
    # The lowest tread is exposed at the left before detailed terrain arrives.
    # The terrain already covers its right end in both height fields.
    for i, (a,b,q,y) in enumerate(((-9.80,-1.32,17.20,.470),
                                    (-10.07,-1.05,17.47,.292),
                                    (-10.34,-.78,17.74,.114),
                                    (-10.61,-6.25,18.01,-.064))):
        p=16.60
        K.box(a,b,BASE,y,p,q,'a19d93','bn',top='c0bcb0',foot='7a776d')
        wash(K, 'steps', 4)
        start=p if i == 0 else q-.27
        for u,v in cells(a,b,4 if i == 3 else 8):
            floor(D,u,u+.026,start,q,y+.006,'8b897f')
        floor(D,a+.023,b-.023,q-.079,q-.027,y+.008,'88837a')
        for x in (a+.027,b-.079):
            floor(D,x,x+.052,p+.028,q-.079,y+.008,'88837a')
        wall(D,a,b,y-.066,y-.018,q+.016,'77736d')
    floor(K,-8.77,-2.35,16.82,17.08,.482,'595958')
    wash(K, 'steps')


def atrium():
    with K.at(-14.6, 16.6):
        wall(K, 0, 20.4, BASE, .06, 0, '4e5554')
        glazing(0, 20.4, .06, 32, 14, [.06, 4.2, 7.4, 10.7, 13.97, 17.16, 20.5, 23.72, 26.93, 30.17, 32], blue=True)
        for h in (2.61, 5.85, 9.04, 12.31, 15.67, 18.81, 22.17, 25.31, 28.55):
            wall(D, 0, 20.4, h, h+.047, .083, '729295')
        for u, v in cells(0, 20.4, 14):
            post(D, u, 4.2, 32, .058, .159, FRAME, .018)
        for i,h in enumerate((6.25,11.74,17.51,22.35,27.4)):
            for j,(u,v) in enumerate(cells(0,20.4,14)):
                if ((j + 4*i) % 17 < 11 and j > 0) or i == 0:
                    wall(D,u+.13,v-.09,h,h+.145,.107,'aeb6a5',True)
        # The main door is centred near local x=-5.6.
        doors(9.04, 8.1, 3, .49, 3.32, 3.96, (1.18,2.12))
        doors(1.64, 2.46, 1, -.57, 2.96, 3.92, (.21,1.89))
        doors(16.82, 2.46, 1, .12, 3.40, 3.92, (.72,2.15))
        canopy(9.64, 12.42, 4.2, 3.5, True)
        for q in (3.4, 15.84):
            post(K, q, BASE, 4.2, .35, .29, BONE, -.2)
            wash(K, 'column', 3)
        wall(K, 0, 20.4, 31.85, 32.06, .11, '7b979c')
    for x,z,yaw in ((5.8,16.6,pi/2), (-14.6,12.3,-pi/2)):
        with K.at(x,z,yaw):
            glazing(0, 4.3, -.1, 32, 3, [-.1, 4.2, 10.7, 17.16, 23.72, 30.17, 32], blue=True)
            wall(K, 0, 4.3, BASE, -.1, .013, FRAME)
    K.box(-14.6, 5.8, 29.5, 32, -23, 16.6, '477079', 'bs', top='5f858e')
    for i in range(1,10):
        x = -14.6 + i*2.04
        K.box(x-.064, x+.064, 32, 32.135, -23, 16.6, 'a3b4b5', 'bne')
    for z, _ in cells(-23, 16.6, 15):
        floor(D, -14.6, 5.8, z, z+.09, 32.145, 'adc5c4')
    # Diagonals over the atrium are observed from below. The exact spacing
    # of roof members and angle of the central truss are approximations.
    for z in (-22.8, -10.9, 1.1, 16.35):
        for x in (-14.5,5.73):
            K.beam((x,32.16,z),(-4.37,32.56,z),.162,.21,'bdc2bc',ends=False)
    for x in (-14.49, 5.69):
        K.beam((x,32.13,-23), (x,32.13,16.5), .22,.26,'c5c8be', ends=False)


def screen(a,b,low,high):
    wall(K,a,b,low,high,.022,('536166','47565a'))
    n = max(3, round((high-low)/.76))
    for y,t in cells(low+.12, high-.1, n):
        wall(D, a, b, y, y+.61*(t-y), .106, ('8a9393','b8bfbf'))
    for x in (a,b,(a+b)/2):
        post(D, x, low, high, .12, .19, METAL, .025)


def stair_tower():
    # Pale jointed masonry and a single slender slot seen from the car park.
    K.box(-81.6,-71,BASE,33,33.4,43.8,'d2c3b6','bs',top='b3ac9d')
    with K.at(-81.6,43.8):
        for a,b in ((0,1.82),(4.56,10.6)):
            wall(K,a,b,BASE,33,.004,'d2c3b6')
            for t in range(1,40):
                wall(D,a,b,t*.81,t*.81+.027,.022,'b39f92')
        wall(K,1.82,4.56,BASE,.62,.004,'cabaae')
        wall(K,1.82,4.56,31.48,33,.004,'d1c1b2')
        for x in (1.82,4.56):
            post(K,x,.55,31.5,.18,.08,'bcafa2',-.38)
        glazing(1.82,4.56,.62,31.48,2,[.62,4,6.6,9.2,11.8,14.4,17,19.6,22.2,24.8,27.4,29.6,31.48],-.34)
        band(K,1.78,4.6,31.45,31.7,.15,'b8aea5',-.41)
        band(K,.03,10.52,32.86,33.1,.08,'b8b1a4',-.24)
        band(D,.29,10.26,33.63,33.7,-.11,METAL,-.22)
        for a,_ in cells(.34,10.08,9):
            post(D,a,33,33.66,.058,-.13,METAL,-.22)


def north():
    with K.at(-81,-43.2,-pi/2):
        wall(K,0,76.6,BASE,30.34,0,C)
        for i,(a,b) in enumerate(cells(0,76.6,9)):
            post(K,a,BASE,29.45,.68,.45,BONE)
            for y in (11.4,17.6,22.4,26.4):
                ribbon(a+.55,b-.48,y,1.32,6)
            if i%2==1:
                screen(a+.84,b-.84,.55,5.05)
            else:
                wall(K,a+.76,b-.76,.24,4.67,.04,'c5c7c3')
                wall(D,a+.76,b-.76,2.14,2.23,.073,METAL)
        band(K,0,76.6,28.87,30.35,.59,BONE)
    stair_tower()


def avenue():
    # Local -Z, nineteen divisions seen from the east. Keep the previous
    # count and interruptions at the vents and the central glass shaft.
    with K.at(77,-43.2,pi):
        wall(K,0,158,BASE,30.36,0,C)
        for j,(a,b) in enumerate(cells(0,158,19)):
            i=18-j
            post(K,a,BASE,29.34,.68,.23,BONE)
            if i in (8,9):
                continue
            if i in (2,5,15,16):
                screen(a+.47,b-.48,6.57,28.5)
                screen(a+.61,b-.63,.61,5.12)
                continue
            for y in (11.4,17.6,22.4,26.4):
                if i in (0,18):
                    ribbon(a+.71,b-.75,y,1.3,7)
                elif i==17:
                    for q in (a+1.68,a+4.72):
                        ribbon(q,q+1.28,y,1.43,2)
                else:
                    ribbon(a+.77,a+3.58,y,1.31,3)
            if i%3==0:
                ribbon(a+.83,b-.92,3.62,1,6)
            else:
                wall(K,a+.79,b-.79,.23,4.62,.02,'bfc2bf')
                for y in (1.6,2.95):
                    wall(D,a+.79,b-.79,y,y+.062,.054,'8b9595')
        band(K,0,158,28.85,30.4,.61,BONE)
        wall(K,0,158,30.19,30.45,.68,FRAME)
        # On the rising service road preserve the long horizontal ledge.
        # It is shallow at the south end, where the bank meets the wall.
        for a,b,reach in ((0,46,.265),(46,75.14,2.58),(91.45,158,2.58)):
            K.box(a,b,8.59,9.24,-.04,reach,'e1e1de','n',top='a5acad')
            wall(D,a,b,9.03,9.16,reach+.021,SHADE)
            if reach>1:
                for u,v in cells(a,b,10):
                    floor(D,u+.4,v-.41,1.34,1.5,8.55,'e7d7a9',True,True)
        K.box(-1,10.64,27.8,31.8,-2.2,1.24,'323840','')
        nameplate('문화제조창 본관',4.75,29.09,1.305,1.12,'f4f3ee',True)
    K.box(-14.4,1.8,BASE,32.6,-45.8,-31,'3b5967','bn',top='557982')
    with K.at(1.8,-45.8,pi):
        wall(K,0,16.2,BASE,5.39,0,'394b51')
        glazing(0,16.2,5.39,32.6,10,[5.39,8.2,11,13.8,16.6,19.3,22,24.6,27.2,30.1,32.6],blue=True)
        # The east shaft stands above the service ledge. Avoid a lower
        # opening at ground level where the road climbs behind the hall.
        for u,v in cells(0,16.2,8):
            wall(D,u+.05,v-.05,.22,5.31,.031,'344e56')
        band(K,0,16.2,5.24,5.43,.235,'799399')
        for u in (.09,16.11):
            post(K,u,BASE,32.61,.18,.22,'9eaeae')


def south():
    with K.at(77,6.2,pi/2):
        wall(K,0,49.4,BASE,30.34,0,C)
        glazing(13.28,29.45,5.82,28.47,10,[5.82,9.6,13.4,17.2,21,24.8,28.47],blue=True)
        wall(K,13.28,29.45,BASE,5.82,.034,'3a4b4f')
        for u,_ in cells(13.28,29.45,10):
            post(D,u,.24,28.47,.074,.17,METAL,.03)
        for y in (5.82,9.6,13.4,17.2,21,24.8,28.47):
            band(D,13.28,29.45,y-.11,y+.078,.19,'799494')
        band(K,0,49.4,29.5,30.37,.31,BONE)
    # An industrial core with a tall shaded recess and a pair of sloping hoods.
    K.box(66,79.6,BASE,33.6,-37.5,-23.5,'b9aea0','be',top='c2c0b7')
    with K.at(79.6,-23.5,pi/2):
        for a,b in ((0,1.8),(11.4,14)):
            wall(K,a,b,BASE,33.6,.007,'bdafa2')
            for j in range(1,31):
                wall(D,a,b,j*1.07,j*1.07+.04,.028,'a5958a')
        wall(K,1.8,11.4,28.5,33.6,.007,'bcad9e')
        wall(K,1.8,11.4,BASE,28.5,-.54,('494844','373633'))
        for u in (1.8,11.4):
            post(K,u,BASE,28.52,.15,.02,'938477',-.58)
        band(K,1.8,11.4,28.48,28.6,.041,'b6a698',-.61)
        for y in (11.4,17.4,23.4):
            glazing(5.8,10.6,y,y+4.47,4,[y,y+2.25,y+4.47],-.42,True)
            if y < 12:
                continue
            K.face([(5.41,y-2,-.5),(11.03,y-2,-.5),(11.03,y-.11,1.22),(5.41,y-.11,1.22)],
                   ['474642','474642','726f69','726f69'],OUT)
            floor(K,5.41,11.03,-.5,1.22,y-.11,'898177')
            for x in (5.41,11.03):
                K.face([(x,y-2,-.5),(x,y-.11,-.5),(x,y-.11,1.22)],'59524e',(1 if x>8 else -1,0,0))
        glazing(2.13,10.92,.3,9.21,6,[.3,3.42,6.2,9.21],-.39)
        K.box(1.5,11.55,10.99,11.36,-.53,2.51,C,'n')
        for y in (34.1,34.68):
            band(D,.13,13.88,y,y+.062,-.12,METAL,-.23)
        for x in range(8):
            post(D,.19+x*1.93,33.6,34.72,.07,-.13,METAL,-.22)
    K.box(77,87,BASE,26,-6.6,6.2,'d5d5cf','bw',top='8b908b')
    with K.at(87,6.2,pi/2):
        for lo,hi in ((7,11),(19,23.6)):
            screen(6.8,12,lo,hi)
        screen(.41,5.3,1,5)
        for y in (6,12,18,24):
            band(K,0,12.8,y,y+.16,.19,SHADE)
    # Short step beside the art museum.
    K.box(68.3,77,BASE,H,-6.6,6.2,C,'bnwte')
    K.box(67.7,68.3,BASE,30.34,6.2,12.3,C,'bnw')
    K.box(-16.2,-14.6,BASE,30.34,11.6,12.32,C,'bnw')


def roof():
    # Keep the stepped plan free of a lid over the plaza cut-out.
    floor(K,-81,77,-43.2,6.2,H,'b9b8af')
    floor(K,-81,68.3,6.2,12.3,H,'c5c0b6')
    floor(K,-81,-16.2,12.3,43.2,H,'b9b8af')
    for x,z,yaw,w in ((-71,43.2,0,54.8),(-16.2,43.2,pi/2,30.9),(5.8,12.3,0,62.5),
                      (-81,-43.2,-pi/2,76.6),(77,-43.2,pi,158),(77,6.2,pi/2,49.4)):
        with K.at(x,z,yaw):
            K.box(0,w,H,30.35,-.36,-.04,'c8c7bd','bs',top='abaea8')
    for a,b,p,q,h in ((21,60,-36,2,2.2),(-79,-43,-26,4,4.2),(-52,-16.5,-42,-31,4.3)):
        K.box(a,b,H,H+h,p,q,'606e70','b',top='485e64')
        for x,v in cells(a,b,round((b-a)/3)):
            K.box(x,x+.13,H+h,H+h+.12,p,q,'6c8084','bne')
        for t in (p,q):
            with K.at(a if t==q else b,t,0 if t==q else pi):
                screen(.26,b-a-.26,.0+H+.35,H+h-.15)
    for x in range(-49,-30,5):
        K.box(x,x+2.4,33.8,34.55,-38,-35.4,'bec4c4')
    K.box(-30,-17,33.8,35,-42,-31,FRAME)
    # Deck, raised beds and three small service shelters from the old survey.
    for a,b,p,q in ((-78,-19,6,41),(-41,-17,-28,5)):
        K.box(a,b,H,H+.15,p,q,'92694e')
        for z,_ in cells(p,q,16):
            floor(D,a,b,z,z+.05,H+.177,'73533c')
    for a,b,p,q in ((-76,-66,8,18),(-62,-46,12,24),(-44,-30,8,20),
                    (-60,-44,28,38),(-40,-26,26,38),(-38,-28,-22,-10)):
        K.box(a,b,H+.15,H+.72,p,q,'b9b39e',top='697c48')
        for u,v in cells(a+.26,b-.26,4):
            D.box(u+.13,v-.13,H+.72,H+.99,p+.34,q-.34,'617053','b',vary=.12,top='778950')
    for x,z in ((-70,24),(-24,14),(-23,-16)):
        for t in (-2,2):
            K.box(x-2.4,x+2.4,H+.15,H+2.8,z+t,z+t+.2,C)
        K.box(x-2.6,x+2.6,H+2.8,H+3,z-2.2,z+2.4,BONE,'')
    for x in (-67,-56,-48,-37,-28):
        D.box(x-.09,x+.09,H+.25,31.05,42.35,42.52,'918f84')
    D.box(-70.5,-17.3,30.97,31.05,42.34,42.53,'aba799','bn')


# A small original emission atlas, in sRGB bytes. The photographs establish
# the bays, glazing and soffit, not the night colours. Light is an estimate.
# The rightmost eighth is reserved for the existing luminous strips. The
# finish map uses the same UVs to keep their daytime roughness unchanged.
N = 128
PALETTE = {
    'doors': (0, 8, 110, 46), 'foyer': (0, 46, 55, 76),
    'shops': (55, 46, 110, 76), 'atrium': (0, 76, 55, 106),
    'blue': (55, 76, 84, 106), 'gallery': (84, 76, 110, 106),
    'steps': (0, 106, 57, 127), 'soffit': (57, 106, 78, 127),
    'column': (78, 106, 85, 127), 'rib': (85, 106, 92, 127),
    'trim': (92, 106, 99, 127), 'ceiling': (99, 106, 110, 127),
}


def shade_at(tile, u, v):
    """Draw the pools of light and reflection bands directly in UV space."""
    def soft(x):
        return exp(-x*x)

    def amber(warm, sky=0):
        return (warm+.38*sky, .793*warm+.73*sky, .54*warm+sky)

    if tile == 'doors':
        # Deep jambs and a second row of uprights visible behind the glass.
        # The six panes share an unbroken ceiling and reflected floor line.
        bay = (u*6) % 1
        warm = 119 + 56*v + 27*soft((bay-.5)*3.3)
        if .17 < v < .78:
            warm *= .79 - .06*soft((v-.56)*7)
        if .13 < v < .22:
            warm += 23
        ceiling = .72 - .062*abs(u-.5)
        if .18 < v < ceiling:
            for x in (.115, .30, .70, .885):
                warm *= 1 - .53*soft((x-u)*97)
            # The rear wall retreats into a wider central opening.
            if .3 < u < .7:
                warm += 24*soft((u-.5)*6)
            elif v < .37:
                warm *= .74
        warm += 68*soft((v-.855)*36) + 35*soft((v-ceiling)*47)
        warm *= .74 + .26*min(1, (1-v)*11, v*12)
        return amber(warm, 10 + 48*soft((bay-.26+.26*v)*6.7))
    if tile == 'steps':
        spread = soft((u-.51)*2.47)
        pools = soft((((u*6) % 1)-.5)*3)
        return amber((35+78*spread+23*pools)*(1-.65*v), 4)
    if tile == 'soffit':
        beam = soft((u-.5)*4)*(soft((v-.165)*6) + soft((v-.85)*6))
        return amber(48 + 125*beam + 34*(1-v))
    if tile in ('column', 'trim', 'ceiling'):
        peak = {'column': 76, 'trim': 54, 'ceiling': 47}[tile]
        return amber(peak*(.57+.43*v) + 22*soft((1-v)*3), 7)
    if tile == 'rib':
        return amber(37*soft((v-.146)*6.7) + 11*soft((v-.65)*5), 4)
    if tile == 'atrium':
        warm = 0
        # Existing thin horizontal lamps sit over a broader reflected band.
        for j, y in enumerate((6.25, 11.74, 17.51, 22.35, 27.4)):
            if (int(14*u)+4*j) % 17 < 11 or not j:
                warm += (67-j*7)*soft((4.2+27.8*v-y)/1.35)
        return amber(warm, 22+10*v+14*soft((u+.19*v-.36)*9))
    if tile == 'blue':
        return amber(9+12*soft((v-.55)*4), 16+16*soft((u+.12*v-.76)*7))
    if tile == 'gallery':
        return amber(12+49*soft((v-.76)*4), 11+14*soft((u-.33)*7))
    # Recessed shop glazing. Keep the atrium brighter than the two wings.
    bay = (u*6) % 1
    sky = 21 + 13*soft((bay-.25+.26*v)*6)
    warm = 29 + 26*v + 38*soft((v-.77)*12)
    if .18 < v < .75:
        warm *= .72 if .15 < bay < .84 else .42
    return amber(warm*(1.4 if tile == 'foyer' else .89), sky)


def light_map():
    pixels = [(0, 0, 0)]*(N*N)
    for name, (a,b,c,d) in PALETTE.items():
        for y in range(b,d):
            for x in range(a,c):
                u = min(1, max(0, (x-a-1)/(c-a-3)))
                v = min(1, max(0, (y-b-1)/(d-b-3)))
                pixels[y*N+x] = shade_at(name,u,v)
    for y in range(N):
        for x in range(N*7//8,N):
            pixels[y*N+x] = (202,174,137)
    return pixels


def wash(k, tile, n=1, span=(0,1,0,1)):
    """Map existing quads only. Keep positions, colour and detail unchanged."""
    s = k.matte
    a,b,c,d = PALETTE[tile]
    x0,x1,y0,y1 = span
    for face in s.faces[-n:]:
        for i,(u,v) in zip(face, ((x0,y0),(x1,y0),(x1,y1),(x0,y1)), strict=True):
            if tile == 'steps':
                x,z,_ = s.vertices[i]
                u,v = (x+10.61)/9.83, (-z-16.6)/1.41
            s.light[i] = ((a+1.5+(c-a-3)*u)/N, (b+1.5+(d-b-3)*v)/N)


def finishes(mat):
    mat.name = 'Walls, glazing and night glow'
    mat['receiveShadow'] = True
    nodes = mat.node_tree.nodes
    link = mat.node_tree.links.new

    def image(name, w, h, pixels, profile, filter_mode):
        data = bpy.data.images.new(name, width=w, height=h, alpha=False)
        data.colorspace_settings.name = profile
        data.pixels.foreach_set([min(255, round(value))/255 for rgb in pixels
                                 for value in (*rgb, 255)])
        data.update()
        data.pack()
        tex = nodes.new('ShaderNodeTexImage')
        tex.image, tex.interpolation, tex.extension = data, filter_mode, 'EXTEND'
        return tex.outputs['Color']

    shader = nodes.get('Principled BSDF')
    split = nodes.new('ShaderNodeSeparateColor')
    finish = [(255,150,10)]*7+[(255,102,0)]
    link(image('Finish',8,1,finish,'Non-Color','Closest'),split.inputs[0])
    link(split.outputs[1],shader.inputs['Roughness'])
    link(split.outputs[2],shader.inputs['Metallic'])
    link(image('Night light',N,N,light_map(),'sRGB','Linear'),shader.inputs['Emission Color'])
    shader.inputs['Emission Strength'].default_value = 1


def export(target):
    # Match the game's packed, single-material path from the start. The
    # packer will still remove unseen faces and build the distant prefix.
    shell = K.matte
    uv = []
    for surface in (K.matte, D.matte, K.lamp, D.lamp):
        glow = surface in (K.lamp, D.lamp)
        default = (.94,.5) if glow else (.04,.03125)
        uv.extend(surface.light.get(i, default) for i in range(len(surface.vertices)))
        if surface is not shell:
            offset = len(shell.vertices)
            shell.vertices.extend(surface.vertices)
            shell.colors.extend(surface.colors)
            shell.faces.extend(tuple(i+offset for i in face) for face in surface.faces)
    finishes(shell.mat)
    shell.name = 'Model glow'
    shell.build()
    mesh = bpy.data.objects[shell.name].data
    assert len(uv) == len(mesh.vertices)
    coords = [v for loop in mesh.loops for v in uv[loop.vertex_index]]
    mesh.uv_layers.new(name='Lighting').data.foreach_set('uv',coords)
    bpy.ops.export_scene.gltf(filepath=str(target), export_format='GLB', export_yup=True,
                              export_vertex_color='ACTIVE', export_all_vertex_colors=False,
                              export_texcoords=True, export_extras=True, export_animations=False)
    # Blender writes mip filters even for a finish palette. Coarser mip
    # levels would average independent swatches and light unlit rooms.
    # Keep its original nearest or bilinear filtering at every distance.
    import json
    with target.open('r+b') as file:
        file.seek(12)
        length = int.from_bytes(file.read(4), 'little')
        assert file.read(4) == b'JSON'
        info = json.loads(file.read(length))
        for sampler in info['samplers']:
            sampler['minFilter'] = sampler['magFilter']
        encoded = json.dumps(info, separators=(',', ':')).encode()
        assert len(encoded) <= length
        file.seek(20)
        file.write(encoded.ljust(length, b' '))



if __name__ == '__main__':
    target = Path(__file__).resolve().parents[2] / 'public/models/heroes' / (ID + '.glb')
    if '--' in sys.argv:
        target = Path(sys.argv[sys.argv.index('--') + 1]).resolve()
    for section in (lawn,paving,atrium,north,avenue,south,roof):
        section()
    export(target)
