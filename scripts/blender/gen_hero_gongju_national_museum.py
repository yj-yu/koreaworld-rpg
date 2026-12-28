"""Gongju National Museum, from the outdoor square to the glazed doors.

Run node scripts/regional-landmarks/chungcheong/gongju-buyeo.mjs gongju-national-museum
The wings, roof plan, Korean lettering and footprint remain in the original builder.
Junglim photographs 01-04 show deep reveals, slotted grilles, paired stairs,
the right ramp, open bridge, canopy and the thin white roof rail.
https://junglim.com/en/natl-gongju-museum/
Use the later vestibule rather than the opening-day banner and passage:
https://commons.wikimedia.org/wiki/File:Gongju_National_Museum_01.jpg
https://commons.wikimedia.org/wiki/File:Gongju_National_Museum_2023.jpg
The guardian below is a new low-poly study of a Baekje tomb animal.
Dimensions, step counts, night light and reflections are interpretations.
"""
from math import sin, cos, pi, sqrt
from pathlib import Path
import sys
import json

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Finish
from site_frame_kit import Frame

STONE, GLASS, SMALL, STEEL, FOYER, CANOPY, GOLD = range(7)
LAMP, WASH, SHADE, CARVING, SKY, EDGE = range(7, 13)
RIM, SHADOW, MULLION, METAL = 'dddbd5', '625e57', '253039', 'a9b4b8'
VISION, REVEAL, UPLIGHT = range(13, 16)
frame = Frame((0, 0), (1, 0))
layers = {}


class Skin(Finish):
    """The second atlas axis varies over each face, for falloff and reveals."""
    def __init__(self, kind, fine):
        super().__init__('Gongju %02d %s' % (kind, 'fine' if fine else 'base'), .65, .04)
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


def arch():
    # Former passage, now a glazed vestibule. Leave the full width between
    # the supporting walls. Four bays on the upper bridge, two paired doors.
    slab(-2.8,12,14,14.095,-3,5.5,MULLION,sides='frlt')
    for i in range(4):
        x = -.05 + 3.1*i
        front(x-.99,x+.99,14.055,6.23,8.68,'746d62')
        front(x-.94,x+.94,14.085,6.28,8.63,('32414a','81909a'),GLASS,False,(.18,.86))
        front(x-.93,x+.93,14.107,6.28,6.7,'253a47',SMALL if i%3==0 else GLASS,True)
        front(x-.95,x+.95,14.126,6.67,6.73,METAL,STEEL,True)
        front(x-.03,x+.03,14.13,6.23,6.72,METAL,STEEL,True)
    for i in range(4):
        h = 6.11+.87*i
        front(-2.7,11.96,14.022,h,h+.025,'9c9a92',STONE,True)
    # Strong pale frame in front of the darker sky behind it.
    for i in range(10):
        x = -2.59 + i*1.43
        front(x,x+1.4,14.112,.05,4.51,('1f2e33','68808b'),GLASS,False,(.12,.76))
        front(x,x+1.4,14.13,3.53,4.49,('526a78','223039'),FOYER,True,(.64,.21))
        slab(x-.04,x+.04,14.12,14.2,0,4.55,'bdc4c5',REVEAL,False,'frl')
    for y in [.11,1.13,3.54,4.52]:
        slab(-2.68,11.99,14.14,14.23,y-.045,y+.045,METAL,STEEL,False,'ftu')
    for x in [2.34,6.78]:
        slab(x-1.39,x+1.39,14.19,14.235,0,3.63,MULLION,sides='frlt')
        for j in (-1,1):
            a,b = sorted([x+.035*j,x+1.195*j])
            # Day reflection, distant warm reception and etched safety bands.
            front(a,b,14.239,.075,2.88,('283c47','66848e'),FOYER,False,(.24,.88))
            front(a,b,14.25,1.41,1.705,('4c6572','3e515b'),VISION,True,(.38,.66))
            front(a,b,14.253,2.67,2.765,'a6abb0',UPLIGHT,True,.86)
            for f in (.17,.43,.82):
                t=a+(b-a)*f
                front(t,t+.018,14.255,1.72,2.63,'92aeb5',FOYER,True,.76)
            for y in (1.05,1.12):
                front(a,b,14.264,y,y+.033,'c0b99d',STEEL,True)
            for u in (x+1.23*j,x+.03*j):
                slab(u-.035,u+.035,14.237,14.285,.02,2.9,'c5cccd',REVEAL,False,'frl')
            for y in (.115,2.85):
                front(a,b,14.27,y-.054,y+.054,'b7bcbd',STEEL,True)
            u=x+.18*j
            slab(u-.024,u+.024,14.345,14.39,.82,1.58,'dccdb1',STEEL,True,'frltu')
            for y in (.91,1.49):
                slab(u-.021,u+.021,14.27,14.35,y,y+.032,METAL,STEEL,True,'rltu')
        front(x-1.19,x+1.19,14.25,2.98,3.49,('33454d','799296'),SKY,False)
        slab(x-1.35,x+1.35,14.23,14.38,2.88,3.04,METAL,STEEL,False,'ftu')
        front(x-.15,x+.15,14.389,2.932,3,'161e22',STEEL,True)
        for u in (x-1.31,x+1.31):
            slab(u-.056,u+.056,14.226,14.3,0,3.59,'e2dfd4',STEEL,False,'frl')
        # Flush walk-off mat, under the real glass, no lettering.
        face([(x-1.49,16.21,.009),(x+1.49,16.21,.009),(x+1.49,14.29,.009),(x-1.49,14.29,.009)],
             '4c5251',WASH,True,[.09,.09,.56,.56])
        for j in range(9):
            front_edge=14.44+.194*j
            face([(x-1.41,front_edge+.022,.015),(x+1.41,front_edge+.022,.015),
                  (x+1.41,front_edge,.015),(x-1.41,front_edge,.015)],'666963',STONE,True)
        halo(x,16.88,.009,1.48,.65,'b5ad9d',.57)
    # Paired doors share one high dark lintel. A narrow interior light line
    # and the edge of the wooden reception counter sit behind the fixed pane.
    front(9.21,11.48,14.161,.15,3.48,('34434a','557285'),FOYER,False,(.05,.85))
    front(9.23,11.45,14.184,.18,1.01,('523d30','9b7958'),WASH,True,(.1,.55))
    front(9.22,11.51,14.195,1.02,1.09,'ddd3b6',STEEL,True)
    for i in range(13):
        x=9.3+.17*i
        front(x,x+.021,14.202,.2,1,'554738',STONE,True)
    for x in [-2.48,4.38,8.99,11.59]:
        slab(x-.07,x+.07,14.19,14.245,0,4.64,METAL,STEEL,True,'frl')
    slab(-2.84,12.05,14.04,14.36,4.57,5.995,('645f56','b5b1ab'),SHADE,False,'u')
    for x in (1.1,3.57,5.54,8.02):
        front(x-.93,x+.93,14.262,3.375,3.403,'ffe7bf',LAMP,True)


def canopy():
    # Translucent-looking opaque panels under a pale round leading member.
    # Dark joints articulate the thin laminated glass. No centre support.
    for i in range(14):
        a=-2.8+i*1.055
        for za,zb,zc in [(14.31,17.1,15.65),(17.1,19.71,18.56)]:
            def pane(x,v):
                return x,v,5.96-.0167*(v-14.31)
            corners=[pane(a,za),pane(a+1.04,za),pane(a+1.04,zb),pane(a,zb)]
            for j in range(4):
                face([corners[j-1],corners[j],pane(a+.52,zc)],
                     ['738c99','738c99','abbcc1'],CANOPY,False,[0,0,.87 if i%2==0 else .07])
        bar((a,14.16,5.98),(a,19.81,5.89),.096,.205,'63717b',STEEL,False)
        bar((a,14.28,5.797),(a,19.72,5.707),.17,.046,'abb9c1',STEEL,True)
    for i in range(8):
        v=14.55+.715*i
        bar((-2.79,v,5.986-.016*(v-14)),(11.99,v,5.986-.016*(v-14)),.045,.042,'a6adb0')
    # Rolled bullnose, shadow gap and brackets at the two bearing walls.
    for i in range(10):
        t=i*pi/5
        def arc(x,a):
            return (x,19.74+.172*cos(a),5.927+.172*sin(a))
        face([arc(-2.8,t),arc(12,t),arc(12,t+pi/5),arc(-2.8,t+pi/5)],
             'a7afb1' if i in [1,2,3,4] else '75818a',STEEL)
    for l,r in [(-2.8,-2.46),(11.61,12.02)]:
        slab(l,r,14.1,19.95,5.4,5.86,'727d82',STEEL,False,'frlu')
    for i in range(7):
        x=-2.21+2.11*i
        for v in (15.65,18.56):
            h=5.934-.016*(v-14)
            slab(x-.067,x+.067,v-.425,v+.425,h-.104,h,'53616a',STEEL,True,'frlu')
            face([(x-.039,v-.384,h-.115),(x+.039,v-.384,h-.115),
                  (x+.039,v+.384,h-.115),(x-.039,v+.384,h-.115)],'fff1ca',LAMP,True)


def wings():
    # Six deep shadow bays and dark upper louvres. The original hall and all
    # its solar rows remain behind this screen, as do the existing letters.
    slab(-75,-32.95,18.84,20.4,9.05,11.7,'d2cfc6',STONE,False,'frltu')
    for j in range(7):
        x=-74+6*j
        slab(x-.85,x+.85,18.9,20.4,-8.1,9.05,('948d7f','d0cec4'),SHADE,False,'frl',(.06,.67))
        for y in (1.15,3.05,4.95,6.85,8.75):
            front(x-.845,x+.845,20.418,y,y+.024,'9d988d',STONE,True)
        if j==6:
            continue
        a=x+.85
        front(a,a+4.3,18.94,-4,9.05,('30404a','152531'),GLASS)
        for k in range(5):
            y=.04+1.31*k
            front(a+.07,a+4.24,18.994,y,y+1.25,('293843','4e6470'),GLASS,True,(.21,.77))
        for k in range(11):
            y=6.71+.208*k
            front(a+.04,a+4.26,19.05,y,y+.063,'727e81',STEEL,True)
        for k in range(3):
            x0=a+.42+1.73*k
            front(x0-.022,x0+.022,19.06,.08,6.57,'242e32',STEEL,True)
    for y in (9.64,10.58,11.52):
        front(-75,-32.95,20.414,y,y+.024,'aaa69d',STONE,True)
    # Single strip, stone return and a full height curtain stack.
    slab(-33,-24,18.9,19.77,-6,9.64,'333d41',STEEL,False,'frlt')
    for l,r,n in [(-32.95,-31.46,1),(-28.06,-24.06,3)]:
        front(l,r,19.79,-3,9.56,('283941','748c98'),SKY)
        for j in range(n+1):
            x=l+j*(r-l)/n
            front(x-.041,x+.041,19.831,-3,9.56,METAL,STEEL,True)
        for j in range(11):
            y=-1.32+j*1.04
            front(l,r,19.818,y,y+.052,'84939d',STEEL,True)
    slab(-31.45,-28.1,19.77,19.83,-5,9.6,('9e978b','cecac0'),STONE,False,'frlt')
    for j in range(4):
        y=.96+2.064*j
        for k in range(3):
            x=-22.18+4.34*k
            front(x,x+3.48,18.955,y,y+.97,SHADOW)
            front(x+.064,x+3.42,18.985,y+.075,y+.895,('263645','41525d'),
                  SMALL if (j+2*k)%5==0 else GLASS,False,(.23,.66))
            slab(x,x+3.48,18.93,19.085,y-.023,y+.052,METAL,STEEL,True,'ft')
    for i in range(15):
        h=-.83+.88*i
        front(-32.9,-2.8,18.931,h,h+.021,'a09e98',STONE,True)
    for k in range(16):
        x=-31.85+1.92*k
        front(x,x+.019,18.936,-1.2,11.7,'afa99e',STONE,True)
    for l,r,v,y in [(-74.95,-33,20.07,11.7),(-33,-3,18.49,11.7),(13.6,41.5,43.84,9.95)]:
        bar((l,v,y+.44),(r,v,y+.44),.06,.058,'849194',STEEL,True,(0,1,3))
        n=round((r-l)/3.5)
        for i in range(n+1):
            x=l+(r-l)*i/n
            front(x-.022,x+.022,v,y,y+.43,'798689',STEEL,True)

    # On the right the low colonnade returns along the accessible approach.
    # At the end, a taller glazed wall with a 1:2 module reflects the trees.
    for j in range(5):
        v=19.3+4.93*j
        glass=12.24 if j==0 else 13.07
        wall((glass+.05,v),(glass+.05,v+4.93),-1.5,4,'2c383e',GLASS)
        for col in range(3):
            a=v+.45+1.34*col
            wall((glass,a),(glass,a+1.24),-.68,3.89,('27343a','708c99'),
                 SMALL if (2*j+col)%5==1 else SKY,True,(.12,.7))
        for y in (.09,2.71,3.71):
            wall((glass-.035,v),(glass-.035,v+4.93),y,y+.06,METAL,STEEL,True)
    for j in range(6):
        v=19.32+4.93*j
        slab(11.98,13.44,v-.4,min(v+.4,44.07),-4,4,('aaa294','d0cbbf'),SHADE,False,'lfr')
    slab(11.96,13.49,19.01,44.08,3.96,5.91,('b9b2a5','dedacf'),STONE,False,'lfu')
    # The stepped end of the original administration wing is kept. The open
    # metal frame over the gallery is expressed by its recessed darker return.
    slab(12,13.65,19.04,35,5.9,9.79,RIM,STONE,False,'lft')
    for k in range(5):
        v=19.7+k*3.07
        wall((11.984,v),(11.984,v+2.02),6.03,8.71,('3c4649','798b8c'),GLASS)
        wall((11.967,v),(11.967,v+2.02),6.47,6.54,METAL,STEEL,True)
    wall((13.31,35),(13.31,43.98),5.91,9.34,('444b50','819399'),GLASS)
    slab(12,13.64,34.92,44.05,9.12,9.84,RIM,STONE,False,'fltu')
    slab(12,13.64,43.29,44.04,5.9,9.15,RIM,STONE,False,'flb')
    front(13.3,27.92,44.064,-.89,9.46,('28333b','627989'),SKY)
    for x in (13.28,14.87,18.06,19.65,22.84,24.43,27.62):
        slab(x-.049,x+.049,44.068,44.135,-.92,9.47,'ced1cd',STEEL,True,'frl')
    for y in (-.8,.1,3.85,5.31,9.46):
        front(13.3,27.92,44.13,y,y+.09,'b5bfc0',STEEL,False)
    # Quiet geometric film on the low glass of the education wing. Keep
    # the photo's hexagonal rhythm without reproducing the icons or text.
    for j in range(13):
        x=13.96+j*.996
        for row in range(2):
            y=.44+row*1.12+(j%2)*.56
            for i in range(6):
                def point(k,r):
                    return x+r*cos(k*pi/3),44.152,y+r*sin(k*pi/3)
                face([point(i,.643),point(i+1,.643),point(i+1,.612),point(i,.612)],
                     'b7c5ca',REVEAL,True,.42)
    for x in (14.92,19.7,24.48):
        face([(x,44.087,.32),(x+3.08,44.087,1.14),(x+3.08,44.087,2.18),(x,44.087,1.74)],
             ['364443','2c3939','2f4246','3d545d'],GLASS,True,.26)


def court(plan):
    # Ground, intermediate level and landing are cuts through the same set
    # of 3D planes that the game's pedestrian and actor queries use.
    for j,(l,r,a,b,h,k) in enumerate(plan['walk']):
        tone = ('b4ab99','bcb4a4','c5bcad')[j%3]
        face([(l,b,k),(r,b,k),(r,a,h),(l,a,h)], tone, SHADE,False,[.14,.14,.47,.47])
        front(l,r,b,-4.6,k,('695d4c','776f63'),SHADE)
        for x in (l,r):
            face([(x,a,-4.6),(x,b,-4.6),(x,b,k),(x,a,h)],'8a8477')
        if b-a<.5:
            face([(l,b,k+.007),(r,b,k+.007),(r,b-.065,k+.007),(l,b-.065,k+.007)],
                 'dbd3c3',EDGE,True,.91)
            for i in range(1,10):
                x=l+(r-l)*i/10
                face([(x,b-.07,k+.009),(x+.018,b-.07,k+.009),(x+.018,a,k+.009),(x,a,k+.009)],
                     '817e76',EDGE,True,.36)
        if b-a>1.4 and k==h:
            for i in range(1,round((b-a)/.87)):
                v=a+i*.87
                if v<b:
                    face([(l,v+.021,h+.006),(r,v+.021,h+.006),(r,v,h+.006),(l,v,h+.006)],
                         '938f82',STONE,True)
            for i in range(1,round((r-l)/1.78)):
                x=l+1.78*i
                face([(x,b,h+.006),(x+.019,b,h+.006),(x+.019,a,h+.006),(x,a,h+.006)],
                     '9c988c',STONE,True)
    # A raised stone planting edge keeps the original terrace against its
    # left return. The right flank remains free for the gently sloping route.
    for l,r,a,b in [(-8.95,-7.95,18.93,45),(-7.95,-2.78,18.93,24.5)]:
        slab(l,r,a,b,-6,.012,('867d70','b9b2a5'),SHADE)
        slab(l-.034,r+.034,a,b+.035,.016,.12,'cec7b9',STONE,True,'frlt')
    for l,r in ((8,8.3),(11.7,12)):
        for v,t,h,k in [(19.8,30.2,0,-.8),(30.2,31.2,-.8,-.8),(31.2,45,-.8,-1.95)]:
            for x in (l,r):
                face([(x,v,-4),(x,t,-4),(x,t,k+.31),(x,v,h+.31)],'b0a99b')
            bar(((l+r)/2,v,h+.39),((l+r)/2,t,k+.39),.34,.09,RIM,STONE,False,ends=True)
            bar(((l+r)/2,v,h+.91),((l+r)/2,t,k+.91),.057,.067,'b9c4c6',STEEL,False,ends=True)
            for i in range(round((t-v)/2.35)+1):
                f=i/max(1,round((t-v)/2.35))
                x=(l+r)/2
                z=v+f*(t-v)
                y=h+f*(k-h)
                slab(x-.023,x+.023,z-.022,z+.022,y+.34,y+.86,METAL,STEEL,True,'lrfb')
            if t==45:
                front(l,r,t,-4,k+.31,'bdb8b1')


def planting():
    # The retaining walls carry two metal bowls of flowers and a pine. Tree
    # heads follow the horizontally layered silhouette in the courtyard views.
    from random import Random
    rng=Random(717)
    def round_part(x,v,h,profile,colours,n=10):
        for j,((r0,y0),(r1,y1)) in enumerate(zip(profile,profile[1:])):
            for i in range(n):
                def ring(k,r,t):
                    a=2*pi*k/n
                    return (x+r*cos(a),v-r*sin(a),h+t)
                p=[ring(i,r0,y0),ring(i+1,r0,y0),ring(i+1,r1,y1),ring(i,r1,y1)]
                face(p,colours[j],SHADE,True,.29)
    for x,v,h in [(-8.44,44.2,.126),(-3.51,23.81,.126)]:
        round_part(x,v,h,[(.24,0),(.15,.18),(.41,.32),(.5,.57),(.49,.6),(.01,.56)],
                   ['5b5450','605b54','796d5d','a09989','3a4031'])
        for i in range(23):
            a=i*2*pi/23
            r=rng.uniform(.09,.36)
            tip=(x+1.43*r*cos(a),v+1.43*r*sin(a),h+rng.uniform(.74,1.045))
            face([(x+r*cos(a),v+r*sin(a),h+.56),(x+r*cos(a+.38),v+r*sin(a+.38),h+.56),
                  tip],rng.choice(['738447','587345','6a7b46','b2775c']),STONE,True)
    # Flat head of the planter and an open top shadow break at each edge.
    face([(-8.71,24.29,.132),(-3,24.29,.132),(-3,19.2,.132),(-8.71,19.2,.132)],'4c5338',STONE,True)
    for j in range(17):
        x=-8.54+j*.314
        v=23.77+rng.uniform(-.3,.17)
        h=rng.uniform(.28,.56)
        for k in range(5):
            t=k*1.25664
            face([(x+.41*cos(t),v+.4*sin(t),.122),
                  (x+.41*cos(t+1.257),v+.4*sin(t+1.257),.122),(x,v,h)],
                 ['344732','36432a',rng.choice(['70894b','68844c','9c9a4c'])],STONE,True)

    trunk=[(-6.6,21.05,.12),(-6.24,21.23,1.78),(-6.71,21.48,2.72),
           (-6.58,21.35,3.59),(-6.97,21.4,4.36),(-6.68,21.72,5.48)]
    for j,(a,b) in enumerate(zip(trunk,trunk[1:])):
        bar(a,b,.305-j*.036,.32-j*.037,'685143',STONE,True,ends=True)
    for j in range(12):
        turn=j*2.45
        radius=(1.92-j*.13)
        x=-6.85+radius*cos(turn)
        v=21.38+radius*sin(turn)
        h=2.33+j*.28
        base=trunk[min(4,1+j//3)]
        fork=(x,v,h-.32)
        bar(base,fork,.085,.103,'624b3c',STONE,True)
        for k in range(2):
            a=turn+k*2.09
            tx=x+.51*cos(a)
            tz=v+.45*sin(a)
            y=h+k*.237
            bar(fork,(tx,tz,y),.053,.052,'624b3c',STONE,True)
            radius=rng.uniform(.52,1.06)
            def leaf(u,vh):
                return (tx+u*radius,tz+vh*.76*radius,y+rng.uniform(-.115,.095))
            edge=[leaf(cos(i*pi/4),sin(i*pi/4)) for i in range(8)]
            mid=(tx,tz,y+.37)
            low=(tx,tz,y-.27)
            for i,p in enumerate(edge):
                face([p,edge[i-1],mid],
                     ['3d523c','3b563e',rng.choice(['6f8a44','63844b','5e763d'])],STONE,True)
                face([p,edge[i-1],low],'304135',STONE,True)


def lights():
    # Soft reflected bands along the granite. No actual emitters, decals
    # or runtime lights. Keep the eyeline through the middle of the doors.
    for a,b,x in [(-2.84,1.82,-.75),(1.82,7.38,4.5),(7.38,12.05,10.44)]:
        corners=[(a,14.36,4.57),(b,14.36,4.57),(b,14.36,5.995),(a,14.36,5.995)]
        for i in range(4):
            face([(x,14.36,5.15),corners[i-1],corners[i]],'938b7d',WASH,False,[.97,.12,.12])
        slab(x-.31,x+.31,14.38,14.44,4.94,5.06,'413e37',STEEL,True,'ftu')
        front(x-.284,x+.284,14.45,4.963,5.032,'ffe2b9',LAMP,True)
    for x in (-1.57,7.14):
        halo(x,18.33,.012,.94,1.36,'bdb7aa',.64)
    for j in range(5):
        v=19.32+4.93*j
        for i in range(10):
            def p(k):
                return (11.925,v+.354*cos(pi*k/5),1.65+2.16*sin(pi*k/5))
            face([(11.925,v,1.65),p(i),p(i+1)],'bdb4a6',WASH,True,[.87,0,0])
        slab(11.831,11.956,v-.106,v+.106,3.81,4.14,'494b4a',STEEL,True,'lrfbtu')
        wall((11.816,v-.075),(11.816,v+.075),3.834,3.881,'fff0cd',LAMP,True)
    for x in (-7.15,7.27):
        for v,h in ((24.99,-.8),(41.68,-.8)):
            halo(x,v,h+.008,.59,.48,'b6afa1',.53)


def guardian(lawn,grade):
    # Deep, squat torso, joined blunt snout, curled iron horn and rounded feet.
    # Coordinates along the animal point out into the plaza. The white stone
    # and red-brown horn were observed on the later large lawn version.
    def level(v):
        return grade['height']+grade['grade']*(v-grade['center'])
    center=(13.5,63.5,level(63.5))
    for k,p in enumerate(lawn):
        q=lawn[k-1]
        a,b=(*p,level(p[1])),(*q,level(q[1]))
        face([center,a,b],'426444')
        face([a,b,(*q,-5),(*p,-5)],'455143')
    def xyz(x,z,h):
        v=63.5+.28*x+.96*z
        return (13.5+.96*x-.28*z,v,level(v)+h)
    def part(pts, col, fine=False, glow=.54):
        face([xyz(*p) for p in pts],col,CARVING,fine,glow)
    def shell(rings):
        for lower, upper in zip(rings,rings[1:]):
            for i in range(len(lower)):
                p=[lower[i-1],lower[i],upper[i],upper[i-1]]
                col=['706e66' if h<.41 else '85857e' if h<1.04 else 'a1a3a0' if h<2.2
                     else 'b7b6ae' if h<2.7 else 'c7c4b8' for _,_,h in p]
                part(p,col,False,[min(1,.12+h*.235) for _,_,h in p])
    body=[]
    for z,w,mid,h in [(-2.36,.14,1.65,.39),(-2.1,.74,1.71,.84),(-1.62,.97,1.81,1.13),
                      (-.78,1.12,1.89,1.22),(.06,1.19,1.86,1.27),(.87,1.16,1.84,1.2),
                      (1.38,1.01,1.9,1.08),(1.77,.83,1.93,.82),(2.2,.7,2.04,.62),
                      (2.47,.54,2.16,.43),(2.58,.33,2.19,.24)]:
        body.append([(w*cos(i*pi/7),z,mid+h*sin(i*pi/7)) for i in range(14)])
    shell(body)
    part(body[0],'91918a')
    part(body[-1],'a7a79e')
    for sign in [-1,1]:
        for s in [-1,1]:
            rings=[]
            for h,rx,rz,lean in [(0,.29,.41,.26),(.18,.42,.54,.25),(.47,.48,.58,.16),
                                  (1.1,.57,.65,-.03),(1.72,.51,.64,.02),(1.96,.38,.43,0)]:
                rings.append([(sign*.59+rx*cos(i*pi/4),s*(1.13+lean)+rz*sin(i*pi/4),h)
                              for i in range(8)])
            shell(rings)
        # Mouth, brow and nostrils, kept separate from the wing relief.
        p=[(0,2.601,2.19),(.22*sign,2.605,2.18),(.57*sign,2.516,2.16),(.72*sign,2.24,2.13),(.84*sign,1.89,2.068)]
        for a,b in zip(p,p[1:]):
            part([a,b,(*b[:2],b[2]-.052),(*a[:2],a[2]-.052)],'493f3b',True)
        for x,z,h,r in [(1.015,1.337,2.26,.094),(.595,2.32,2.345,.065)]:
            part([(sign*(x+r*.44*cos(i*pi/4)),z-r*cos(i*pi/4),h+r*sin(i*pi/4))
                  for i in range(8)],'5d5a50',True,.15)
        def relief(points):
            for a,b in zip(points,points[1:]):
                def edge(p,add=0):
                    return (sign*(p[0]+add),p[1],p[2])
                a0,b0=edge(a),edge(b)
                a1,b1=edge(a,.065),edge(b,.065)
                part([a0,b0,b1,a1],'726f61',True)
                part([a1,b1,(*b1[:2],b1[2]+.096),(*a1[:2],a1[2]+.096)],'b1b4ad',True)
        # Curled ridge over the ear and a comb on the haunch.
        relief([(.71,1.67,2.48),(.68,1.39,2.72),(.61,1.08,2.86),
                (.58,.83,2.93),(.69,.54,2.85),(.92,.28,2.68)])
        relief([(1.14,.62,1.55),(1.09,.75,1.33),(1.08,1.04,1.26),
                (1.07,1.31,1.45),(1.1,1.41,1.78)])
        relief([(.8,-1.81,2.14),(.72,-1.74,2.44),(.85,-1.43,2.44),
                (1.05,-1.18,2.23),(1.13,-.9,2.1)])
        for i in range(3):
            z=.2-.51*i
            relief([(.11,z,3.094-i*.083),(.49,z-.15,2.98-i*.086),(.8,z-.24,2.78-i*.09),
                    (1,z-.44,2.46-i*.093),(1.12-.045*i,z-.68,2.02)])
        relief([(1.05,1.03,2.33),(1.11,1.21,2.02),(1.11,1.14,1.71),
                (1.12,.84,1.59),(1.16,.68,1.76),(1.15,.71,1.93),(1.15,.89,1.92)])
        relief([(.88,-1.78,2.05),(.95,-1.58,2.12),(1.04,-1.27,1.91),
                (1.04,-1.08,1.85),(1.05,-.97,1.94)])
    outline=[(1.59,2.83),(1.49,3.18),(1.27,3.53),(1.15,3.34),(.79,3.75),(.8,3.53),
             (.46,3.83),(.26,3.72),(.28,3.49),(.52,3.28),(1.09,3.08),(1.28,2.82)]
    for sign in [-1,1]:
        part([(sign*.075,z,h) for z,h in outline],'573e33')
    for i,a in enumerate(outline):
        b=outline[i-1]
        part([(-.075,*a),(.075,*a),(.075,*b),(-.075,*b)],'755544')


def build():
    source, dst = sys.argv[sys.argv.index('--')+1:]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    plan=json.loads(Path(source).read_text())
    arch()
    canopy()
    wings()
    court(plan)
    planting()
    lights()
    guardian(plan['mat'],plan['lawn'])
    rows = []
    for (kind,fine),skin in layers.items():
        skin.build()
        mesh=bpy.data.meshes[skin.name]
        if mesh.validate():
            raise ValueError('Invalid surface '+skin.name)
        mesh.calc_loop_triangles()
        def convert(v):
            return [round(v.x,6),round(v.z,6),round(-v.y,6)]
        normals = [v.normal for v in mesh.vertices]
        if kind==CARVING and not fine:
            # Blend only incident faces of the hand-modelled stone rings.
            groups={}
            for i,v in enumerate(mesh.vertices):
                groups.setdefault(tuple(v.co),[]).append(i)
            for indices in groups.values():
                for i in indices:
                    base=mesh.vertices[i].normal
                    samples=[mesh.vertices[j].normal for j in indices if mesh.vertices[j].normal.dot(base)>.25]
                    if samples:
                        normals[i]=sum(samples[1:],samples[0]).normalized()
        rows.append(dict(kind=kind,fine=fine,shade=skin.shades,c=[c.hex() for c in skin.colors],
            p=[k for v in mesh.vertices for k in convert(v.co)],
            n=[k for v in normals for k in convert(v)],
            i=[i for t in mesh.loop_triangles for i in t.vertices]))
    Path(dst).write_text(json.dumps(rows,separators=(',',':')))


if __name__ == '__main__':
    build()
