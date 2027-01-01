"""Daejeon Museum of Art, main gallery in Mannyeon-dong.
Run node scripts/regional-landmarks/chungcheong/daejeon-civic.mjs daejeon-museum-of-art
The original generator retains the rear galleries, roof lights and Korean name.
Main approach: https://commons.wikimedia.org/wiki/File:Daejeon_Museum_of_Art.jpg
Eastern side: https://commons.wikimedia.org/wiki/File:Daejeon_Museum_of_Art_in_South_Korea_01.jpg
Stone frames and suspended roof: Korea Tourism Organization / Seo-gu photograph
https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=5e9a066c-e236-4b40-91d7-291804562fe8
The arc, accessible landing, stairs and lights are model estimates in metres.
"""
from math import sin, cos, pi, sqrt
from pathlib import Path
import sys
import json

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Finish
from site_frame_kit import Frame

STONE, GLASS, SMALL, STEEL, FOYER, CANOPY, FABRIC = range(7)
LAMP, WASH, SHADE, FOLIAGE, SKY, EDGE = range(7, 13)
RIM, SHADOW, MULLION, METAL = 'dddbd5', '625e57', '253039', 'a9b4b8'
VISION, REVEAL, UPLIGHT = range(13, 16)
frame = Frame((0, 0), (1, 0))
layers = {}


class Skin(Finish):
    """The second atlas axis varies over each face, for falloff and reveals."""
    def __init__(self, kind, fine):
        super().__init__('Daejeon %02d %s' % (kind, 'fine' if fine else 'base'), .65, .04)
        self.shades = []

    def face(self, color, points, gradient=.5):
        super().face(color, points)
        self.shades.extend(gradient if isinstance(gradient, (list, tuple)) else [gradient]*len(points))


def mat(kind, fine):
    if (kind, fine) not in layers:
        layers[kind, fine] = Skin(kind, fine)
    return layers[kind, fine]


def face(points, color, kind=STONE, fine=False, g=.5):
    mat(kind, fine).face(color, [(x, -v, y) for x, v, y in points], g)


def wall(a, b, lo, hi, col, kind=STONE, fine=False, g=.5):
    if isinstance(col, tuple):
        col = [col[0], col[0], col[1], col[1]]
    if isinstance(g, tuple):
        g = [g[0], g[0], g[1], g[1]]
    face([(*a, lo), (*b, lo), (*b, hi), (*a, hi)], col, kind, fine, g)


def front(l, r, v, lo, hi, *args):
    wall((l, v), (r, v), lo, hi, *args)


def slab(l, r, a, b, lo, hi, col, kind=STONE, fine=False, sides='fbrlt', g=.5):
    p = [(l,b), (r,b), (r,a), (l,a)]
    for i, key in enumerate('frbl'):
        if key in sides:
            wall(p[i], p[(i+1)%4], lo, hi, col, kind, fine, g)
    for key, pts, k in [('t', p, 1), ('u', reversed(p), 0)]:
        if key in sides:
            face([(*pt, hi if k else lo) for pt in pts],
                 col[k] if isinstance(col, tuple) else col, kind, fine, g[k] if isinstance(g, tuple) else g)


def bar(a, b, w, h, color=METAL, kind=STEEL, fine=True, sides=(0,1,2,3), ends=False):
    frame.bar(mat(kind,fine), color, a, b, w, h, sides=sides, ends=ends)


def halo(x, v, h, rx, rz, color, light):
    # A soft pool cut into the stone tint, one ring at zero emission.
    for k in range(12):
        def p(i):
            t = pi*i/6
            return x+rx*cos(t), v-rz*sin(t), h
        face([(x,v,h),p(k),p(k+1)],color,WASH,True,[light,0,0])





def roof():
    # The white panelled roof curls up at both ends. Subdivide the
    # underside only across its real curvature. The seams follow that skin.
    mid, half, high = 8.7, 14, 18.45
    def low(x):
        return 14.45+3.81*((x-mid)/half)**2
    for i in range(20):
        l=mid-half+1.4*i
        r=l+1.4
        a,b=low(l),low(r)
        face([(l,-11.7,a),(r,-11.7,b),(r,8.95,b),(l,8.95,a)],
             ['acb4b0','acb4b0','e2e3df','e2e3df'],SHADE,False,[.24,.24,.68,.68])
        for z,s in [(8.95,1),(-11.7,-1)]:
            q=[(l,z,a),(r,z,b),(r,z,high),(l,z,high)]
            face(q[::s], 'e9eceb', REVEAL, False,.22)
            # Clip the horizontal joints close to the rounded lower edge.
            for h in (15.58,16.9,18.23):
                if min(a,b)>h-.03:
                    continue
                x,y=l,r
                if max(a,b)>h-.03:
                    p=l+(r-l)*(h-.03-a)/(b-a)
                    if a>b:
                        x=p
                    else:
                        y=p
                if y-x>.025:
                    front(x,y,z+s*.022,h-.031,h+.023,'7c878f',STEEL,True)
            front(l,l+.045,z+s*.018,a+.02,high,'8c999e',STEEL,True)
        face([(l,-11.7,a-.018),(l+.034,-11.7,a-.018),(l+.034,8.95,a-.018),
              (l,8.95,a-.018)],'94999a',STONE,True)
        for j in range(1,10):
            v=-11.7+j*2.065
            face([(l,v,a-.022),(r,v,b-.022),(r,v+.037,b-.022),(l,v+.037,a-.022)],
                 '81888b',STONE,True)
    slab(-5.3,22.7,-11.7,8.95,18.31,18.45,'e3e7e6',STEEL)
    slab(-5,22.4,-11.39,8.64,18.45,18.456,'b2bdbf',STEEL,True,'t')
    for v in (-11.35,8.63):
        bar((-4.8,v,18.76),(22.2,v,18.76),.037,.04)
        for i in range(11):
            x=-4.8+2.7*i
            front(x-.021,x+.021,v,18.42,18.76,METAL,STEEL,True)
    # Oval stone drum and a reflective band supporting the roof.
    for i in range(36):
        def col(j):
            t=j*pi/18
            return mid+10.23*cos(t), -1+8.65*sin(t)
        a,b=col(i+1),col(i)
        h,k=low(a[0]),low(b[0])
        wall(a,b,12.85,13.62,('887c72','b6aa9a'))
        face([(*a,13.62),(*b,13.62),(*b,k),(*a,h)],['466066','4b6871','263942','233641'],
             SMALL if i%7 in (1,2) else GLASS, False,[.6,.65,.21,.24])
        slab(a[0]-.039,a[0]+.039,a[1]-.042,a[1]+.042,13.59,h,'27333b',STEEL,True,'frbl')


def gallery(wave):
    # The dark ribbon leans away from its ivory wall towards the grass.
    # A stepped reflection crosses the grids, brightest near the centre.
    for i,(p,q) in enumerate(zip(wave,wave[1:])):
        def corner(p,h,offset=0):
            return p[0],p[1]-.094*h+offset,h
        def strip(a,b,color,kind,fine,off,g):
            face([corner(p,a,off),corner(q,a,off),corner(q,b,off),corner(p,b,off)],
                 color,kind,fine,g)
        strip(-4,.68,'98958d',SHADE,False,0,.08)
        strip(.68,4.1,['31424a','31474b','51636a','56676c'],VISION,False,0,
              [.14,.2,.58 if i%4 else .77,.62])
        strip(4.1,7.95,['4a606e','445965','869ea8','80969e'],
              SKY if i%5 else GLASS,False,0,[.38,.38,.76,.76])
        strip(2.16,2.32,'68838a',VISION,True,.019,.88)
        strip(2.42,2.48,'b2b8ac',STEEL,True,.023,.66)
        for h in (.68,2.54,4.11,6.02,7.9):
            strip(h,h+.063,'303e45',STEEL,h not in (4.11,7.9),.037,.52)
        if i%4!=3:
            y=4.35+.053*i
            face([corner(p,y,.017),corner(q,y+.08,.017),
                  corner(q,y+.5,.017),corner(p,y+.42,.017)],'758891',SKY,True,.61)
        # An inclined mullion catches a thin rim of light.
        bar(corner(p,.4,.072),corner(p,8.0,.072),.076,.097,'344049',STEEL,False,sides=(0,1,2))
        bar(corner(p,.4,.135),corner(p,8,.135),.031,.032,'99a7a9',STEEL,True,sides=(0,1))
        wall(p,q,7.95,8.18,('c1c8c7','e4ebe7'),REVEAL)
        face([(*p,8.18),(*q,8.18),(q[0],7.8,8.18),(p[0],7.8,8.18)],'b7bebc',STEEL)
        face([corner(p,7.95),corner(q,7.95),(*q,7.95),(*p,7.95)],'7e8682',SHADE)
    for x,v in (wave[0],wave[-1]):
        face([(x,7.8,-3),(x,v,-3),(x,v-.748,7.95),(x,7.8,7.95)],'374950',GLASS)
    # Front joint pattern is narrower than on the retained gallery blocks.
    for i in range(28):
        x=-30.2+i*1.36
        if x<-4.64 or x>24.4:
            front(x,x+.023,7.817,8.25,12.98,'b6aa9a',STONE,True)
    # A soft reflected glow across the existing lettering at night.
    for i in range(7):
        x=-18.15+i*1.65
        slab(x-.11,x+.11,7.8,8.16,11.37,11.45,'444b4e',STEEL,True,'frltu')
        front(x-.075,x+.075,8.167,11.375,11.411,'efddc7',LAMP,True,.16)
        for j in range(8):
            def ray(k):
                a=k*pi/4
                return x+.808*cos(a),7.876,10.11+1.27*sin(a)
            face([(x,7.876,10.11),ray(j),ray(j+1)],'cdc0ad',WASH,True,[.46,0,0])


def porch(h):
    # A light vestibule, two pairs of leaves, dark jambs and a second
    # line of frames. A dark reveal in daylight, a warm counter at night.
    slab(2.05,13.72,18,18.19,h-.02,5.76,'273134',sides='frl')
    for i in range(8):
        x=2.16+1.435*i
        front(x,x+1.409,18.203,h,5.59,('31444b','668390'),FOYER,False,(.22,.82))
        front(x,x+1.409,18.237,h+.87,h+1.15,('665950','403d3e'),VISION,True,(.67,.42))
        front(x+.03,x+1.335,18.249,h+1.16,h+1.19,'baa17d',LAMP,True,.32)
        slab(x-.057,x+.016,18.21,18.29,h,5.6,METAL,REVEAL,True,'frl')
    for x in (5.68,10.13):
        slab(x-1.515,x+1.515,18.2,18.29,h,5.26,'20292b',sides='frlt')
        for j in (-1,1):
            a,b=sorted([x+.047*j,x+1.327*j])
            front(a,b,18.302,h+.035,h+2.59,('364d56','7896a0'),FOYER,False,(.16,.76))
            front(a,b,18.321,h+1.37,h+1.6,('97b5b7','6d8f94'),VISION,True,(.24,.42))
            # Reflected handrails sweep toward the hinge over a warmer
            # interior layer. Narrow glass transoms leave the pulls legible.
            face([(a,18.323,h+1.98),(b,18.323,h+2.13),(b,18.323,h+2.32),(a,18.323,h+2.13)],
                 ['597b84','7b9a9f','82989f','739092'],VISION,True,[.63,.82,.85,.69])
            front(a,b,18.32,h+2.39,h+2.44,'c2b395',LAMP,True,.12)
            front(a,b,18.337,h+.56,h+.68,('354247','526771'),VISION,True,(.12,.43))
            for i in range(5):
                u=a+.092+.239*i
                front(u,u+.132,18.337,h+1.466,h+1.506,'d7d8cc',REVEAL,True,.9)
            front(a,b,18.33,h+.06,h+.202,'808689',STEEL,True)
            for u in (a,b):
                slab(u-.032,u+.032,18.28,18.365,h+.014,h+2.62,METAL,REVEAL,False,'frl')
            u=x+.176*j
            slab(u-.028,u+.028,18.34,18.469,h+.7,h+1.49,'d2c498',REVEAL,True,'frltu')
            for y in (.74,1.45):
                front(u-.038,u+.038,18.48,h+y-.032,h+y+.032,'453f3c',STEEL,True)
        # A narrow reflected lobby transom inset above each sliding pair.
        front(x-1.43,x+1.43,18.304,h+2.716,h+2.962,('455456','1b2c31'),VISION,False,(.92,.29))
        slab(x-.128,x+.128,18.31,18.402,h+2.78,h+2.867,'172127',STEEL,True,'frlu')
        front(x-.089,x+.089,18.41,h+2.802,h+2.83,'797b6a',LAMP,True,.5)
        for j in (-1,1):
            a=x+1.44*j
            slab(a-.066,a+.066,18.24,18.392,h,h+3.05,'727c80',REVEAL,True,'frl')
        slab(x-1.52,x+1.52,18.3,18.39,h+2.59,h+2.706,'b5c3c7',REVEAL,False,'ftu')
        slab(x-1.63,x+1.63,18.45,19.34,h+.005,h+.017,'464c4b',EDGE,True,'t',.38)
    for x in (2.27,3.22,7.29,8.11,11.83,12.71):
        front(x,x+.795,18.244,h+1.165,h+1.933,('8ea2a4','56717d'),VISION,True,(.62,.41))
        front(x+.16,x+.56,18.256,h+2.02,h+2.09,'d1be95',LAMP,True,.68)
        front(x+.783,x+.829,18.27,h+1.16,h+2.42,'3b4547',STEEL,True)
    # Canted silver fascia, suspended pale baffles, two rows of lamps.
    slab(2.05,13.72,17.98,23.28,5.57,6.02,('6a7377','b9c5c8'),STEEL,False,'frbltu')
    slab(2,13.77,17.98,23.34,5.993,6.06,'dce0dc',REVEAL,False,'frlt')
    slab(2.06,13.71,23.27,23.31,5.642,5.92,('a4aeb0','dddbd7'),REVEAL,False,'frl')
    front(2.08,13.7,23.336,5.62,5.656,'cdb895',LAMP,True,.22)
    for i in range(22):
        x=2.13+i*.525
        slab(x,x+.49,18.34,23.16,5.544,5.57,'b1a290' if i%3 else 'a99b8b',CANOPY,True,'u',.44)
    for i in range(6):
        x=2.72+i*2.05
        for v in (19.34,22.21):
            slab(x-.107,x+.107,v-.102,v+.102,5.515,5.54,'41464a',STEEL,True,'u')
            slab(x-.071,x+.071,v-.077,v+.077,5.509,5.521,'ecd8b6',LAMP,True,'u')
        front(x-.021,x+.021,23.348,5.68,5.93,'676e72',STEEL,True)
        if i%2==0:
            halo(x+.75,21.25,h+.01,2.15,2.06,'c5beb3',.8)
    for x in (2.56,5.89,9.71,13.07):
        bar((x,18.17,8.14),(x,22.88,6.01),.052,.067,'586674',STEEL,True)
        slab(x-.16,x+.16,18.07,18.29,8.01,8.29,'727d81',STEEL,True,'frl')
    for i in range(9):
        x=1.53+i*1.49
        front(x,x+1.45,18.079,6.09,8.63,('253a41','628090'),GLASS if i%4 else SMALL,False,(.38,.9))
        slab(x-.045,x+.039,18.08,18.18,6.05,8.7,MULLION,STEEL,False,'frl')
    for y in (6.58,8.39):
        front(1.54,14.95,18.15,y,y+.048,'8b969a',STEEL,True)
    for i in range(1,24):
        x=-2.4+i*1.36
        front(x,x+.024,18.028,h,10.16,'ad9f90',STONE,True)


def arcade(pier,h):
    # Uprights stand proud of the lintel. A short return behind every one
    # throws a comb of shadows across the sheltered east side.
    for i,x in enumerate(pier):
        slab(x,x+.95,23.2,24.15,h,12.3,('998b7e','dfd4bf'),SHADE,False,'frblt',(.21,.84))
        slab(x+.08,x+.88,18,23.21,10.4,11.64,('a79582','d1beaa'),SHADE,False,'rtlu',(.28,.62))
        for j in range(8):
            y=h+1.16*j
            front(x,x+.95,24.171,y,y+.026,'938878',STONE,True)
            wall((x-.022,23.21),(x-.022,24.17),y,y+.026,'807972',STONE,True)
        front(x+.573,x+.603,24.169,h,12.3,'9d9183',STONE,True)
        slab(x-.017,x+.959,23.18,24.175,12.31,12.37,'cec1ab',STONE,True)
        # Soft stone uplight on the inside return, strongest at the sill.
        # The downlights are surface details, not real-time lights.
        face([(x+.96,24.12,h+.015),(x+.96,23.24,h+.015),
              (x+.96,23.24,h+3.21),(x+.96,24.12,h+3.21)],
             ['b7a896','b8a998','aba193','ada391'],WASH,True,[.61,.87,0,0])
        slab(x+.12,x+.84,23.73,24.164,h+.23,h+.325,'756859',STEEL,True,'ft')
        front(x+.21,x+.75,24.177,h+.253,h+.289,'e6ceae',LAMP,True,.19)
        if i in (0,5):
            slab(x+.2,x+.75,24.18,24.41,11.95,12.25,'58636a',STEEL,True,'frltu')
            front(x+.25,x+.7,24.419,11.987,12.19,'b9ad95',LAMP,True)
    slab(13.61,31.04,23.26,24.04,10.4,11.65,('b3a391','d3c6b7'),SHADE,False,'frltu')
    for j in range(12):
        x=14+j*1.46
        front(x,x+.027,24.053,10.435,11.64,'9a8978',STONE,True)
    # Three simple cloth panels. No lettering, artwork or reproduced posters.
    for i,(top,bottom) in enumerate([('e6ae77','b95139'),('b4d2cf','3a7482'),('ebcd8d','cc8354')]):
        x=18.03+i*3.3
        for h0 in (4.9,11.21):
            slab(x-.065,x+2.26,24.17,24.27,h0-.055,h0+.055,'646f76',STEEL,True,'frltu')
        for j in range(6):
            xa=x+j*.36
            a=24.17+.045*(j%2)
            b=24.17+.045*(1-j%2)
            wall((xa,a),(xa+.36,b),4.9,11.22,(bottom,top),FABRIC,False,(.3,.95))
            for y,slope,delta,col in ((5.13,.07,.14,'eadfc1'),(6.21,-.084,.23,'c2b296'),(10.67,.018,.094,'e9d5b9')):
                h0=y+slope*j
                face([(xa,a+.015,h0),(xa+.36,b+.015,h0+slope),
                      (xa+.36,b+.015,h0+slope+delta),(xa,a+.015,h0+delta)],col,FABRIC,True,.61)
    # Recessed secondary glazing in the sheltered corridor.
    for j in range(8):
        u=15+j*1.87
        front(u,u+1.77,18.089,h+.18,6.82,('2e4448','596e76'),SMALL if j%4 else GLASS,False,(.4,.95))
        slab(u-.1,u,18.075,18.18,h,6.85,'666869',STEEL,True,'frl')
    for y in (3.91,5.08,6.82):
        front(14.88,29.86,18.136,y,y+.073,'3f4a51',STEEL,True)
    slab(20.53,25.42,18,22.19,5.51,5.98,'963c2e',FABRIC,False,'frltu')
    slab(20.49,25.46,18,22.215,5.885,5.956,'95564a',STEEL,True,'frl')
    front(20.56,25.38,22.214,5.53,5.563,'ceb397',LAMP,True,.09)
    for x in (20.86,25.14):
        bar((x,18.12,7.48),(x,22.04,5.97),.053,.063,'585e60',STEEL,True)
    for i in range(7):
        v=8.85+i*1.31
        wall((30.427,v),(30.427,v+.033),.21,10.15,'a3998d',STONE,True)
    slab(20.72,25.24,18.34,22.08,5.48,5.51,'c3aa86',CANOPY,True,'u',.67)


def ramp(plan):
    lane,sections=plan['lane'],plan['sections']
    def p(i,r,dy=0):
        a=sections[i]['a']
        return (5-r*sin(a),81-r*cos(a),sections[i]['h']+dy)

    a,b,h=plan['lip']
    c,d,k=lane[0]
    face([(*a,h),(*b,h),(*c,k)],'b7b2a6',EDGE,False,.09)
    face([(*d,k),(*c,k),(*b,h)],'b7b2a6',EDGE,False,.09)
    for i,((a,b,h),(c,d,k)) in enumerate(zip(lane,lane[1:])):
        # Matching diagonal in access(). A single quad across a turn would
        # change the height under the walker's feet after triangulation.
        face([(*a,h),(*b,h),(*c,k)],['cbc5b9','b6ad9f','c6bcae'],EDGE,False,[.24,.02,.24])
        face([(*d,k),(*c,k),(*b,h)],['bcb2a2','c6bcae','b6ad9f'],EDGE,False,[.02,.24,.02])
        # Paving movement joints are radial so they meet the same gradient.
        bar(p(i,45.2,.008),p(i,57.8,.008),.038,.016,'9f958a',STONE,True,sides=(0,))
        for r,s in [(58,-1),(45,1)]:
            left,right=p(i,r),p(i+1,r)
            cp=p(i,r+.44*s,.34)
            hw=.34 if r==58 else 1.02
            # Two visible sides to an inclined stone parapet, with precision
            # metal rails and a thick coping toward the reflecting pool.
            face([(*left[:2],-4),(*right[:2],-4),p(i+1,r,hw),p(i,r,hw)],
                 ['60594f','60594f','b3a694','ad9e89'],SHADE,False,[0,0,.8,.8])
            if r==58 and i==10:
                continue
            face([p(i,r+s*.44),p(i+1,r+s*.44),p(i+1,r+s*.44,hw),p(i,r+s*.44,hw)],
                 ['8b8479','8b8479','bdb7aa','bdb7aa'],EDGE,False,[.24,.24,.58,.58])
            face([p(i,r,hw),p(i+1,r,hw),p(i+1,r+s*.44,hw),p(i,r+s*.44,hw)],RIM)
            if i==0:
                wall(left[:2],cp[:2],-1,h+hw,'cdc1b0')
            if r==45:
                # Slatted wall seen from the east path, inside grab rail.
                for j in range(9):
                    a0=j/9
                    def rib(t):
                        x,v=p(i,45)[:2]
                        y,w=p(i+1,45)[:2]
                        return x+(y-x)*t,v+(w-v)*t+.03
                    wall(rib(a0),rib(a0+.022),-1,h+(k-h)*a0+.91,'827b71',STONE,True)
                bar(p(i,r+.49,.78),p(i+1,r+.49,.78),.059,.052,METAL,STEEL,True)
                bar(p(i,r+.464,.24),p(i+1,r+.464,.24),.038,.043,'cfae83',CANOPY,True,sides=(0,3),ends=False)
            else:
                for y in (.57,.73,1.03):
                    bar(p(i,57.69,y),p(i+1,57.69,y),.061,.055,METAL,STEEL,y<.9,sides=(0,1,3))
        # A narrow border follows the lower edge of each parapet.
        for r in (45.8,57.33):
            a0,b0=p(i,r,.012),p(i+1,r,.012)
            bar(a0,b0,.076,.026,'bca889',EDGE,True,sides=(0,))
        if i<9:
            for y in (.38,.69,1.0):
                bar(p(i,51.56,y),p(i+1,51.56,y),.053,.05,'a0a9a9',STEEL,y<.95,sides=(0,1,3))
        for r,low,n in ((57.69,.31,10),(51.56,0,9)):
            if i>=n:
                continue
            s=p(i,r)
            t=p(i+1,r)
            for j in ([0,.33,.66,1] if i+1==n else [0,.33,.66]):
                x,v,y=[a0+(b0-a0)*j for a0,b0 in zip(s,t)]
                slab(x-.026,x+.026,v-.026,v+.026,y+low,y+1.023,METAL,STEEL,True,'flb')
        if i in (2,5,8):
            bar(p(i,45.47,.47),p(i,45.75,.47),.093,.042,'ffdeaf',LAMP,True)
            bar(p(i,57.33,.17),p(i,57.53,.17),.1,.062,'ffdeaf',LAMP,True)
    wall(p(10,58)[:2],p(10,57.56)[:2],plan['height'],plan['height']+.34,'c1b6a6')


def court(plan):
    high=plan['height']
    pts=plan['landing']
    face([(*a,high) for a in reversed(pts)],'c2baaf',SHADE,False,.44)
    for i,a in enumerate(pts):
        if i in (0,2,5,6):
            continue
        b=pts[(i+1)%len(pts)]
        wall(a,b,-4,high,('71685b','aba190'),SHADE)
    for l,r in ((14.6,16.9),(23.5,30.95)):
        front(l,r,24.5,-4,high,('756a60','b8ad99'),SHADE)
    # Granite coursing at the landing, narrow bronze outlets in the walls.
    for i in range(15):
        x=5.04+i*.667
        if x<14.3:
            bar((x,23,high+.008),(x,35.54,high+.008),.021,.01,'9f988e',STONE,True,sides=(0,))
    for i in range(19):
        v=18.42+.9*i
        bar((5 if v>23 else -2.15,v,high+.007),(14.3 if v>24.5 else 30.6,v,high+.007),
            .024,.01,'938e88',STONE,True,sides=(0,))
    for l,r,a,b in [(4.97,14.7,35.54,36.05),(14.25,14.7,24.5,35.54),
                    (14.25,16.9,24.25,24.55),(23.5,30.95,24.25,24.55),
                    (30.55,30.95,18,24.25),(-2.43,-2.05,19.1,23.5)]:
        slab(l,r,a,b,-1,high+.98,('918777','c7bdad'),SHADE)
        slab(l-.018,r+.018,a-.019,b+.019,high+.98,high+1.045,'dad5c9',STONE,True)
    for i in range(25):
        x=5.04+i*.381
        front(x,x+.058,36.064,-1,high+.9,'81786b',STONE,True)
    # Twin flights, aligned with clear openings between the stone supports.
    l,r=plan['stepX']
    for i in range(plan['steps']):
        a=plan['stepZ']+plan['tread']*i
        b=a+plan['tread']
        y=high-(i+1)*plan['rise']
        face([(l,b,y),(r,b,y),(r,a,y),(l,a,y)],'bcb5a7',EDGE,False,.38)
        front(l,r,a,y,y+plan['rise'],('857e75','aea599'),SHADE)
        face([(l,b,y+.008),(r,b,y+.008),(r,b-.052,y+.008),(l,b-.052,y+.008)],
             'd5cbb9',EDGE,True,.58 if i%3 else .86)
    bottom=high-plan['steps']*plan['rise']
    front(l,r,29.7,-2,bottom,'a79c8c',SHADE)
    for x in (16.94,20.675,23.46):
        if x!=20.675:
            for dx in (-.07,.07):
                face([(x+dx,24.5,-1),(x+dx,29.7,-1),(x+dx,29.7,bottom+.16),(x+dx,24.5,2.4)],'8c8379')
            bar((x,24.5,2.4),(x,29.7,bottom+.16),.15,.09,'c0b7a4',SHADE,False)
        for i in (0,3,6,9,12):
            z=24.67+.4*i
            y=high-plan['rise']*(i+1)
            slab(x-.035,x+.035,z-.035,z+.035,y-.1,y+1.032,'838c8d',STEEL,True,'frbl')
        for h in (.68,1.04):
            bar((x,24.5,2.16+h),(x,29.7,bottom-.078+h),.058,.064,'909c9c',STEEL,h<1,ends=True)
        for z,h in [(24.5,3.20),(29.7,bottom+.96)]:
            slab(x-.044,x+.044,z-.045,z+.045,h-.21,h,'9a9c93',STEEL,True)
    for x in (16.86,23.55):
        for j in range(4):
            a=24.66+j*1.22
            y=high-plan['rise']/plan['tread']*(a-24.5)
            bar((x,a,y+.24),(x,a+.28,y+.132),.09,.036,'edc093',LAMP,True)
    for i in range(5):
        z=25+i*2.04
        wall((14.726,z),(14.726,z+.029),-.2,high+.9,'837b73',STONE,True)
    for i in range(4):
        x=24.08+i*1.58
        front(x,x+1.22,24.578,.34,1.78,'615e56',SHADE,True,.22)
        for j in range(6):
            y=.41+.216*j
            front(x+.034,x+1.186,24.598,y,y+.137,('635d53','958979'),STEEL,True)
    for y in (.46,1.32,2.2):
        wall((14.737,24.66),(14.737,35.5),y,y+.024,'857d73',STONE,True)
        front(23.6,30.85,24.569,y,y+.026,'726c69',STONE,True)
    seat(25.6,18.42,high)


def seat(x,v,h):
    for i in (0,.175,.35,.525):
        slab(x,x+3.4,v+i,v+i+.15,h+.4,h+.48,'865836' if i<.4 else '9d6d48',STONE,False,'frlt')
    for u in (x+.07,x+2.95):
        slab(u,u+.38,v-.025,v+.684,h-.69,h+.395,('99938a','c9c4b8'),SHADE)
    slab(x+.35,x+3.1,v+.17,v+.47,h+.33,h+.415,'493d37',STONE)


def planting():
    # Garden along the west walk, raised planting edge and pale stone
    # ends to the benches. Flagpoles are shown without invented emblems.
    from random import Random
    rng=Random(463)
    seat(-42,34.2,.03)
    slab(-35.93,-28.83,30.15,31.94,-1,.31,('6d6a60','a8a29c'),SHADE)
    slab(-35.86,-28.9,30.21,31.87,.31,.326,'526136',FOLIAGE,False,'t')
    for k in range(17):
        x=-35.55+k*.394
        z=31.13+rng.uniform(-.39,.34)
        y=rng.uniform(.65,.89)
        for j in range(5):
            t=j*1.25664
            face([(x+.6*cos(t),z-.58*sin(t),.32),(x+.6*cos(t+1.25664),z-.58*sin(t+1.25664),.32),
                  (x,z,y)],['344730','476130',rng.choice(['7d9048','668441','90944b'])],FOLIAGE,True)
    for x in (-34.5,-32.25,-30):
        slab(x-.069,x+.069,31.15,31.3,-1,10.4,'b8bcb9',REVEAL,False,'frblt')
        slab(x-.145,x+.145,31.08,31.37,.04,.73,'646764',STEEL,True)
        slab(x-.097,x+.097,31.13,31.32,10.36,10.48,'af986e',STEEL,True)
        bar((x+.14,31.21,10.26),(x+.28,31.32,1.21),.018,.035,'797872',STEEL,True,sides=(0,1))
        front(x+.103,x+.13,31.2,1.21,10.26,'b4b3ae',STEEL,True)
    slab(-22.35,-8.1,18.4,22.46,-2,.53,('625f57','958f81'),SHADE)
    slab(-22.24,-8.22,18.53,22.34,.53,.543,'53593e',FOLIAGE,False,'t')
    for k in range(20):
        x=-21.81+.67*k
        v=21.48+rng.uniform(-.56,.5)
        h=rng.uniform(.94,1.23)
        for i in range(5):
            t=i*2*pi/5
            face([(x+.76*cos(t),v-.68*sin(t),.54),(x+.76*cos(t+1.25664),v-.68*sin(t+1.25664),.54),
                  (x+.11,v,h)],['455532','38452a',rng.choice(['738643','788940','94a34a'])],FOLIAGE,True)
    for k in range(3):
        x=-19.81+k*4.65
        v=20.12+rng.uniform(-.5,.5)
        h=[4.59,5.11,4.63][k]
        trunk=[(x,v,.47),(x-.23,v+.1,1.7),(x+.11,v+.02,2.86),(x+.37,v+.27,h)]
        for i,(p,q) in enumerate(zip(trunk,trunk[1:])):
            bar(p,q,.27-i*.044,.29-i*.041,'685045',STONE,False,ends=True)
        for j in range(8):
            t=j*2.449
            r=1.96-.21*j
            u=x+r*cos(t)
            w=v+r*sin(t)
            y=h-.87+.299*j+rng.uniform(-.14,.14)
            bar((x+.16,v,2.11+.23*j),(u,w,y),.122,.145,'4f3d31',STONE,False,sides=(0,1,3))
            n=7
            points=[]
            for i in range(n):
                a=i*2*pi/n
                r=rng.uniform(1.13,1.76)
                points.append((u+r*cos(a),w+r*sin(a)*.77,y+rng.uniform(-.14,.19)))
            for a,b in zip(points,points[1:]+points[:1]):
                face([a,b,(u,w,y-.32)],['243626','2f432d','18281e'],FOLIAGE,False)
                face([b,a,(u+.067,w,y+.55)],['364f33','2d4a31',rng.choice(['607d45','779453','687949'])],FOLIAGE,False)


def build():
    source, dst = sys.argv[sys.argv.index('--')+1:]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    plan=json.loads(Path(source).read_text())
    roof()
    gallery(plan['wave'])
    porch(plan['height'])
    arcade(plan['pier'], plan['height'])
    ramp(plan)
    court(plan)
    planting()
    rows=[]
    for (kind,fine),skin in layers.items():
        skin.build()
        mesh=bpy.data.meshes[skin.name]
        if mesh.validate():
            raise ValueError('Invalid surface '+skin.name)
        mesh.calc_loop_triangles()
        def convert(v):
            return [round(v.x,6),round(v.z,6),round(-v.y,6)]
        rows.append(dict(kind=kind,fine=fine,shade=skin.shades,c=[c.hex() for c in skin.colors],
            p=[k for v in mesh.vertices for k in convert(v.co)],
            n=[k for v in mesh.vertices for k in convert(v.normal)],
            i=[i for t in mesh.loop_triangles for i in t.vertices]))
    Path(dst).write_text(json.dumps(rows,separators=(',',':')))


if __name__ == '__main__':
    build()
