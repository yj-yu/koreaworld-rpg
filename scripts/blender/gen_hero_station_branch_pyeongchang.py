"""Pyeongchang Station. Existing game site, north-facing forecourt.

Blender -b --factory-startup --disable-autoexec -t 1 --python-exit-code 1
  -P scripts/blender/gen_hero_station_branch_pyeongchang.py -- raw.glb [site.json]
Then run scripts/regional-landmarks/build-bespoke.mjs --pack-only station-branch-pyeongchang.

Keep the curved roof plan and east and west wing outlines of the original.
The bronze fascia, horizontal rails, name, blue glass, stacked-stone band
and the pale undulating soffit reference the street photograph at
https://commons.wikimedia.org/wiki/File:Pyeongchang_Station_1.jpg
(Udonhan1992, 20 December 2018, visual reference only).
Plan compared visually with Esri World Imagery 18/101519/224591 and 224592.
The doorways are partly obscured. Their width, short entry landing, roof
heights, material tones, lighting, service side and posts are estimates.
No map tile, image, operator logo or lettering texture is embedded.
"""
from copy import copy
from math import floor, hypot, pi, cos, sin, atan2
from pathlib import Path
import json
import sys
import bpy
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_rest_hoengseong import Kit, sign, tint
from gen_hero_gangneung_ktx_station import mix
from gen_hero_jeju_dream_tower import Surface

ID='station-branch-pyeongchang'
ROOT=Path(__file__).resolve().parents[2]
YAW=3.08
C,S=cos(YAW),sin(YAW)
LIP,FLOOR=14,.37
DOOR=13
UP,DN,F=(0,1,0),(0,-1,0),(0,0,1)
SAND,EARTH,LIMESTONE='d1be9f','907658','e5ded0'
ALLOY,PALE,STEEL,DARK='89999d','dbe0da','4d5e68','172b38'
WOOD,BROWN,BRONZE,DEEP='875642','6b4537','aa8066','4a322c'
GASKET,REFLECT,BLUE='192c37','93abba','245189'
ROCKS=['937655','9f8767','b39a7a','b2936f','897355','ad8b65','c6a279','a88d6c']
MORTAR='67513d'
CLOUD,LEAN,BACK,CROWN,ROOF='dedbd2',.006,-15.7,17.2,'65463c'
FRONT=[(-14.6,-13.4),(-13.1,-5.8),(-10.1,1.6),(-5.3,7.7),(3.3,12.9),
       (13.6,14.2),(26.2,11.5),(33.6,7.2),(40.1,-.8),(41.9,-10.5)]
coll,plat,views=[],[],[]


def world(u,v):
    return [round(C*u+S*v,6),round(C*v-S*u,6)]


def box(x,w,z,v,h,low=None):
    row=[round(t,4) for t in (x,w,z,v,h)]
    if low is not None:
        row.extend([None,round(low,4)])
    views.append(len(coll))
    coll.append(row)


def polygon(pts,h,low=None):
    row=dict(pts=[[round(x,4),round(z,4)]for x,z in pts],h=round(h,4))
    if low is not None:
        row['low']=round(low,4)
    views.append(len(coll))
    coll.append(row)


def span(a,b,n):
    return [a+(b-a)*i/n for i in range(n+1)]


def pairs(xs):
    return zip(xs,xs[1:])


def face(k,a,b,y,h,z,col):
    k.face([(a,y,z),(b,y,z),(b,h,z),(a,h,z)],col,F)


def flat(k,a,b,z,v,y,col,out=UP):
    k.face([(a,y,z),(a,y,v),(b,y,v),(b,y,z)],col,out)


def material(name,rough,metal,glow=None):
    k=copy(wall)
    k.frame=wall.frame[:]
    k.matte=k.lamp=Surface(name,rough,metal,glow)
    return k



def spline():
    """Smooth the outline and return points with their arc length."""
    out = []
    p = [FRONT[0]] + FRONT + [FRONT[-1]]
    for a, b, c, d in zip(p, p[1:], p[2:], p[3:]):
        for i in range(8):
            t = i / 8
            out.append(tuple(.5 * (2 * b[k] + (c[k] - a[k]) * t * .8 + (2 * a[k] * .8 - (6 - .8 * 1) * b[k] + (6 - .8 * 2) * c[k] - .8 * d[k]) * t * t
                                   + (-.8 * a[k] + (4 - .8) * b[k] + (.8 - 4) * c[k] + .8 * d[k]) * t ** 3) for k in (0, 1)))
    out.append(FRONT[-1])
    acc, s = [0], 0
    for a, b in zip(out, out[1:]):
        s += hypot(b[0] - a[0], b[1] - a[1])
        acc.append(s)
    return out, acc


PATH, LEN = spline()


def on(s, y=0, off=0):
    """Point on the battered front: arc length s, height y, offset outwards."""
    s = min(LEN[-1], max(0, s))
    i = max(j for j in range(len(PATH) - 1) if LEN[j] <= s + 1e-9)
    a, b = PATH[i], PATH[i + 1]
    d = LEN[i + 1] - LEN[i]
    t = (s - LEN[i]) / d
    # Outward normal, averaged over a short length so the curve has no kinks.
    p, q = PATH[max(0, i - 1)], PATH[min(len(PATH) - 1, i + 2)]
    nx, nz = -(q[1] - p[1]), q[0] - p[0]
    m = hypot(nx, nz)
    o = off - LEAN * max(0, y)
    return a[0] + (b[0] - a[0]) * t + nx / m * o, y, a[1] + (b[1] - a[1]) * t + nz / m * o


def stone(k, place, s0, s1, y0, y1, first=False):
    """One dressed rock: uneven face, visible top and one return."""
    r = k.rng
    c = tint(r.choice(ROCKS), r.uniform(.9, 1.1))
    d = r.uniform(.103, .19)
    j = .017
    a, b, u, v = s0 + j, s1 - j, y0 + j, y1 - j
    w = [d + r.uniform(-.035, .035) for _ in range(4)]
    f = [place(a, u, w[0]), place(b, u, w[1]), place(b, v, w[2]), place(a, v, w[3])]
    k.face(f, [tint(c, .84), tint(c, .84), tint(c, 1.06), tint(c, 1.06)])
    if first or r.random()<.38:
        k.face([f[3], f[2], place(b, v, 0), place(a, v, 0)], tint(c, 1.18))
    if first or r.random() < .31:
        k.face([f[0], f[3], place(a, v, 0), place(a, u, 0)], tint(c, .62))
    if r.random() < .25:
        k.face([f[2], f[1], place(b, u, 0), place(b, v, 0)], tint(c, .7))


def vault(x):
    """Height of the hall roof: highest over the entrance, lower towards the wings."""
    return CROWN - 3.4 * ((x - 14) / 28) ** 2


def line(x0, z0, x1, z1):
    d = hypot(x1 - x0, z1 - z0)
    ux, uz = (x1 - x0) / d, (z1 - z0) / d

    def place(s, y, off):
        o = off - LEAN * max(0, y)
        return x0 + ux * s - uz * o, y, z0 + uz * s + ux * o
    return place, d


def roofs(k):
    """Brown sheet roof: a bow in plan, a shallow vault in height, white rim along the bow."""
    n = 36
    pts = [on(LEN[-1] * i / n) for i in range(n + 1)]
    for i, (a, b) in enumerate(zip(pts, pts[1:])):
        ax, az, bx, bz = a[0], a[2], b[0], b[2]
        if bx - ax < .05:
            continue
        p, q = vault(ax), vault(bx)
        m = -9.0
        lo, hi = min(m, az), min(m, bz)
        k.face([(ax, p, az), (bx, q, bz), (bx, q + .4, hi), (ax, p + .4, lo)], ROOF, (0, 1, 0), vary=.03)
        k.face([(ax, p + .4, lo), (bx, q + .4, hi), (bx, q - .1, BACK - .6), (ax, p - .1, BACK - .6)], tint(ROOF, .93), (0, 1, 0), vary=.03)
        k.face([(ax, p - .7, az), (bx, q - .7, bz), (bx, q + .12, bz), (ax, p + .12, az)], '895c49')
        k.face([(ax, p - .7, az), (bx, q - .7, bz), (bx, q - .7, BACK), (ax, p - .7, BACK)], 'a1785b', (0, -1, 0))
        k.face([(bx, q - .7, BACK - .6), (ax, p - .7, BACK - .6), (ax, p - .1, BACK - .6), (bx, q - .1, BACK - .6)], CLOUD)
        if i % 2 == 0:
            k.beam((ax, p + .06, az), (ax, p + .46, lo), .08, .12, tint(ROOF, 1.2), ends=False)


def apron():
    # A landing and two treads bridge two very different terrain
    # states. Taper all exposed sides until they are below both surfaces.
    def plane(pts,h,dx,dz,x,z,c):
        def y(u,v):
            return h+(u-x)*dx+(v-z)*dz
        wall.face([(u,y(u,v),v)for u,v in pts],c,UP)
        plat.append(dict(pts=[world(*p)for p in pts],
                         slope=[round(y(0,0),6),round(dz*C-dx*S,8),0,round(dx*C+dz*S,8)]))
    l,r,a=10.34,15.66,9.25
    e,f=l-14,r+14
    b=15.66
    for i in range(3):
        h=FLOOR-.14*i
        v=b+.46*i
        x0,x1=l-.46*i,r+.46*i
        plane([(x0,a),(x1,a),(x1,v),(x0,v)],h,0,0,0,0,'afaba2')
        face(wall,x0,x1,h-.141,h,v,'7b786e')
        for u,s in ((x0,-1),(x1,1)):
            wall.face([(u,t,p) for t,p in ((h-.141,a),(h-.141,v),(h,v),(h,a))],
                      '8a877d',(s,0,0))
        for p in (DOOR-.14,DOOR+.14):
            flat(wall,p-.069,p+.069,LIP if i==0 else v-.46,v-.02,h+.011,'cd9c44')
        flat(wall,x0+.03,x1-.03,v-.083,v-.012,h+.012,'dad1b8')
    # Lowest riser, tapered forecourt and sidewalk returns.
    h,b,l,r=FLOOR-.42,b+.92,l-.92,r+.92
    end,fall=b+19,5.22
    plane([(l,b),(r,b),(f,end),(e,end)],h,0,-fall/19,0,b,'a9a59c')
    plane([(l,a),(l,b),(e,end),(e,a)],h,fall/(l-e),0,l,0,'a19e96')
    plane([(r,a),(f,a),(f,end),(r,b)],h,-fall/(f-r),0,r,0,'a19e96')
    for i in range(1,8):
        z=b+.86*i
        flat(wall,l,r,z-.014,z+.014,h-(z-b)*fall/19+.009,'837e75')
    for x in (DOOR-.14,DOOR+.14):
        wall.face([(u,h-(v-b)*fall/19+.014,v)for u,v in
                   ((x-.067,b),(x+.067,b),(x+.067,b+9),(x-.067,b+9))],'caa05f',UP)


def masonry(place,width,h0,h1,rows,pieces):
    # Small blocks on the projecting belt with varied joints and returns.
    wall.face([place(a,t,0) for a,t in ((0,h0),(width,h0),(width,h1),(0,h1))],MORTAR)
    for i,(lo,hi) in enumerate(pairs(span(h0,h1,rows))):
        cuts=[0]+[width*(j+(.41 if i%2 else 0)+wall.rng.uniform(-.17,.17))/pieces
                  for j in range(1,pieces)]+[width]
        for a,b in pairs(cuts):
            stone(wall,place,a,b,lo,hi,a==0)


def wing(x0,x1,z0,z1,outer,base):
    # Each side has a blue horizontal window ribbon directly above the
    # rock layer, pale cladding higher up and a shallow hanging eave.
    w=x1-x0
    h=base+13.36
    low=-7.5
    def top(u):
        return h+.99*((u-(x0+x1)/2)/(w*.51))**2
    for ends in ((x0,z1,x1,z1),(x1,z1,x1,z0) if outer>0 else (x0,z0,x0,z1)):
        place,L=line(*ends)
        def strip(k,a,b,y,t,d,c):
            k.face([place(a,y,d),place(b,y,d),place(b,t,d),place(a,t,d)],c)
        strip(wall,0,L,low,base+.31,0,['645f55','645f55','a09b89','a09b89'])
        for j in range(3):
            y=base-.44-1.14*j
            strip(wall,0,L,y-.036,y,.022,'877d6d')
        strip(panes,0,L,base+.3,base+4.31,0,['14365d','14365d','315777','315777'])
        for j,(a,b) in enumerate(pairs(span(0,L,round(L/2.94)))):
            strip(metal,a,a+.075,base+.22,base+4.34,.061,ALLOY)
            strip(panes,a+.085,b-.05,base+.94,base+1.9,.048,'315a8a')
            strip(metal,a,b,base+2.69,base+2.74,.052,STEEL)
            strip(metal,a,b,base+3.96,base+4.25,.043,STEEL)
            strip(metal,a+.075,b,base+1.78,base+1.817,.058,REFLECT)
            strip(metal,a+.075,b,base+.62,base+.75,.079,DARK)
            if j%3==1:
                strip(ambience,a+.15,b-.18,base+3.33,base+3.83,.068,'a9ac9f')
                strip(light,a+.2,b-.34,base+3.74,base+3.794,.087,'e4d2bd')
        masonry(place,L,base+4.29,base+6.54,5,round(L/1.31))
        strip(wall,0,L,base+6.53,base+6.69,.39,'cbb99c')
        strip(panes,0,L,base+6.66,base+8.58,0,['162943','162943','3a4c69','3a4c69'])
        for a in span(0,L,round(L/2.96)):
            strip(metal,a-.037,a+.037,base+6.68,base+8.68,.045,DARK)
        strip(wall,0,L,base+8.56,base+14.14,0,'e4d5bb')
        for y in span(base+8.64,base+13.29,6):
            strip(wall,0,L,y,y+.038,.026,'ada18c')
        for j,(a,b) in enumerate(pairs(span(0,L,round(L/5.32)))):
            d=(a+b)/2
            strip(metal,a+.03,a+.08,base+8.61,base+13.8,.034,'b7ac9d')
            if j%4==1 and L>20:
                continue
            strip(metal,d-1.48,d+1.48,base+9.88,base+11.71,.05,DARK)
            for t in (d-1.36,d+.06):
                strip(ambience if j==0 else panes,t,t+1.27,base+9.99,base+11.6,.076,
                      ['213448','213448','485467','485467'])
            strip(wall,d-1.51,d+1.51,base+9.81,base+9.95,.088,LIMESTONE)
    # Long side towards the track.
    wall.face([(x1,low,z0),(x0,low,z0),(x0,h-.15,z0),(x1,h-.15,z0)],'998e7d',(0,0,-1))
    for x in span(x0+2.42,x1-2.42,5):
        panes.face([(x+a,base+b,z0-.04)for a,b in ((-1.52,8.1),(1.52,8.1),(1.52,10.1),(-1.52,10.1))],
                   '32485b',(0,0,-1))
    x=x0 if outer>0 else x1
    wall.face([(x,low,z0),(x,low,z1),(x,h-.09,z1),(x,h-.09,z0)],SAND,(-outer,0,0))
    z,v=z0-.82,z1+1.33
    for a,b in pairs(span(x0-1,x1+1,11)):
        p,q=top(a),top(b)
        metal.face([(a,p,v),(b,q,v),(b,q+.25,z),(a,p+.25,z)],BROWN,UP,vary=.04)
        metal.face([(a,p-.52,v),(b,q-.52,v),(b,q-.52,z),(a,p-.52,z)],'a47c5a',DN)
        metal.face([(a,p-.53,v),(b,q-.53,v),(b,q,v),(a,p,v)],WOOD,F)
        metal.face([(a,p-.53,z),(b,q-.53,z),(b,q+.25,z),(a,p+.25,z)],CLOUD,(0,0,-1))
        metal.face([(a,p-.47,v+.019),(b,q-.47,v+.019),(b,q-.38,v+.019),(a,p-.38,v+.019)],BRONZE,F)
        metal.beam((a,p+.031,v),(a,p+.282,z),.072,.089,BRONZE,ends=False)
    for x in (x0-1,x1+1):
        metal.box(x-.18,x+.18,top(x)-.67,top(x)+.25,z-.052,v+.052,LIMESTONE,skip='')
    box(x0-.36,x1+.36,z0-.05,z1+.39,h+.86)


def back():
    for a,b in pairs(span(-13.5,41.2,14)):
        p,q=vault(a)-.46,vault(b)-.46
        wall.face([(b,-6,BACK),(a,-6,BACK),(a,p,BACK),(b,q,BACK)],'bca78d',vary=.05)
        for y in (5.5,10.7):
            panes.face([(b-.08,y,BACK-.055),(a+.08,y,BACK-.055),
                        (a+.08,y+2.4,BACK-.055),(b-.08,y+2.4,BACK-.055)],
                       ['293d4b','293d4b','546a7b','546a7b'])
        metal.face([(b,10.58,BACK-.08),(a,10.58,BACK-.08),
                    (a,10.76,BACK-.08),(b,10.76,BACK-.08)],ALLOY)



def hall():
    # A dark curved curtain wall under the horizontal aluminium rails.
    # The stone wing wraps onto the first bays near either end.
    n=32
    ss=span(0,LEN[-1],n)
    def p(i,y,off=0):
        return on(ss[i],y,-1.55+off)
    def band(k,i,y,t,d,c):
        k.face([p(i,y,d),p(i+1,y,d),p(i+1,t,d),p(i,t,d)],c)
    for i in range(n):
        x,_,z=p(i,0)
        w,_,v=p(i+1,0)
        hi,hj=vault(x)-.43,vault(w)-.43
        lo=min(hi,hj)
        serif=i<4 or i>n-5
        tone=1+.072*sin(i*2.84)-.052*cos(i*.55)
        band(wall,i,-7.5,.43,0,['675e55','675e55','9a937e','9a937e'])
        if serif:
            def place(u,y,d):
                a,b=p(i,y,d),p(i+1,y,d)
                return tuple(q+(r-q)*u/L for q,r in zip(a,b))
            L=hypot(w-x,v-z)
            band(wall,i,.41,lo,.008,'cebca5')
            masonry(place,L,4.1,6.36,3,2)
            band(panes,i,6.47,8.52,.065,'27374d')
            band(metal,i,8.54,8.65,.08,ALLOY)
            band(wall,i,lo-.02,max(hi,hj)+.25,0,'c6ad8a')
            continue
        levels=(.42,1.56,2.56,3.79,5.96,7.72,9.64,10.79,11.91,13.03,14.15,15.27)
        colors=('183759','214e85','16315d','283e5a','324966','283753',
                '1d3448','162838','223850','192e42','294157')
        for j,(a,b) in enumerate(pairs(levels)):
            if a>=lo:
                break
            b=min(lo,b)
            k=cool if j in (2,4,7,9) else panes
            if j in (2,3,4) and i in range(8,22):
                k=ambience if j!=3 else inside
            g=tint(colors[j],tone)
            t=mix(tint(g,1.13),'b69b83',.16*max(0,1-abs(10-i)*.26) if j>=6 else .025)
            band(k,i,a,b,0,[g,g,t,t])
            band(metal,i,b-.044,b,.044,GASKET)
            if j>=5:
                band(metal,i,b-.021,b+.086,.13,'bfc4c1')
                band(metal,i,b-.108,b-.018,.15,STEEL)
            if j==4:
                band(metal,i,a+.09,a+.17,.073,ALLOY)
                if 7<i<24:
                    s=ss[i]+.45
                    glow.face([on(q,y,-1.479) for q,y in ((s,a+.67),(s+.097,a+.67),
                                                          (s+.76,a+1.57),(s+.68,a+1.57))],'e4ede5')
        if lo>15.27:
            panes.face([p(i,15.27),p(i+1,15.27),p(i+1,hj+.1),p(i,hi+.1)],'233748')
        elif max(hi,hj)>lo:
            wall.face([p(i,lo-.01),p(i+1,lo-.01),p(i+1,hj+.12),p(i,hi+.12)],'354251')
        # Individual jambs with a dark reveal and one bright lip.
        for a,b,d,e,c in [(-.052,-.052,.02,.15,DARK),(-.052,.052,.15,.15,ALLOY),
                          (.052,.052,.15,.02,STEEL)]:
            metal.face([on(ss[i]+s,y,-1.55+z) for s,z,y in ((a,d,-.42),(b,e,-.42),
                       (b,e,hi),(a,d,hi))],c)
        # Projecting, faceted bronze belt and return under it.
        band(metal,i,7.72,9.42,1.33,[BROWN,BROWN,WOOD,WOOD])
        band(metal,i,9.36,9.47,1.37,BRONZE)
        band(metal,i,7.68,7.78,1.37,DEEP)
        metal.face([p(i,7.72),p(i+1,7.72),p(i+1,7.72,1.33),p(i,7.72,1.33)],'8f694e',DN)
        metal.face([p(i,9.43),p(i+1,9.43),p(i+1,9.43,1.33),p(i,9.43,1.33)],'745447',UP)
        if 8<=i<=22:
            metal.face([p(i,1.75,.06),p(i+1,1.75,.06),p(i+1,1.82,.06),p(i,1.82,.06)],BLUE)
    edge=[p(i,0,.18)[::2]for i in range(n+1)]
    polygon([(-13.5,BACK)]+edge+[(41.2,BACK)],16.82)
    polygon([p(i,0,1.45)[::2]for i in range(4,n-3)]+[
        p(i,0,-.06)[::2]for i in range(n-4,3,-1)],9.5,7.66)


def name():
    # Two lines of the verified name. The operator emblem is omitted.
    for k in (metal,light):
        if k is metal:
            for x in (9,11.5,14.5,17):
                k.box(x-.04,x+.04,9.15,13.8,12.2,13.37,DARK)
            for y in (9.7,10.75,11.98,13.46):
                k.box(8.39,17.61,y,y+.065,13.19,13.41,DARK)
            sign(k,'평창역',13.04,10.89,13.49,2.58,DARK,False,1.19,.118,.102)
        else:
            sign(k,'평창역',13,10.99,13.65,2.58,'f9faf8',False,1.19,.118,.14)
    # Stroke paths for the smaller line, with y increasing upwards.
    font={
      'P':['00084857544505'],'y':['050323','55231m0m'],
      'e':['025254451504011050'],'o':['011040515445150401'],
      'n':['0400','0415455450'],'g':['5054551504011050','505n4m1m0n'],
      'C':['5748180701104051'],'h':['0800','0415455450'],
      'a':['04154554501001021252','5450'],'S':['574818070513434251401001'],
      't':['27203140','0454'],'i':['2520','2827'],' ':[]}
    def glyph(u,v):
        return 8.17+u*.084,9.78+v*.088,13.68
    def val(c):
        return -1 if c=='n' else (-2 if c=='m' else int(c))
    for j,ch in enumerate('PyeongChang Station'):
        for path in font[ch]:
            points=[glyph(j*6+val(u),val(v)) for u,v in zip(path[::2],path[1::2])]
            for (a,b,y),(c,d,_) in pairs(points):
                if a==c and b==d:
                    continue
                k=.042/hypot(c-a,d-b)
                m,n=(a-c)*k,(b-d)*k
                light.face([(a+m+n,b+n-m,y),(c-m+n,d-n-m,y),
                            (c-m-n,d-n+m,y),(a+m-n,b+n+m,y)],'e6edef',F)
    for x in (21.5,23.46,25.42):
        z=13.0-.287*(x-20.0)
        metal.box(x-.17,x+.17,9.37,9.55,z-.31,z+.133,STEEL,skip='b')
        metal.post(x,z,.114,9.48,9.84,ALLOY,8)
        metal.post(x,z,.055,7.94,15.87,PALE,6)
        metal.post(x,z,.089,15.84,15.99,BRONZE,6)


def entrance():
    # Recessed sliding leaves, blue fixed sidelights and a deep transom.
    for i,(x,w) in enumerate(pairs([6.5,8.34,10.28,11.64,13,14.36,15.72,17.66,19.5])):
        z=LIP if 2<=i<=5 else LIP-.14
        tint0=['203e57','203e57','658398','658398']
        face(inside if 2<=i<=5 else panes,x,w,-3.65,4.28,z-.084,tint0)
        face(cool,x+.035,w-.035,FLOOR+.29,FLOOR+1.01,z-.056,'215594')
        face(metal,x+.035,w-.035,FLOOR+1.14,FLOOR+1.204,z-.029,PALE)
        face(metal,x,w,3.18,3.31,z-.021,DARK)
        face(ambience,x+.046,w-.046,3.57,4.23,z-.052,'476673')
        metal.box(x-.043,x+.043,-3.61,4.27,z-.132,z+.039,ALLOY,skip='btn')
        metal.box(x+.043,w-.038,FLOOR,FLOOR+.1,z-.055,z+.028,STEEL,skip='btn')
    for x in (12.82,13.18):
        metal.post(x,14.079,.032,1.11,1.87,PALE,8)
        for y in (1.15,1.83):
            metal.box(x-.034,x+.034,y-.026,y+.026,13.94,14.097,PALE,skip='')
    for side in (-1,1):
        x=DOOR+side*6.53
        wall.box(x-.106,x+.106,-3.86,4.22,11.43,13.96,STEEL,skip='bn')
        face(glow,x-.036,x+.036,1.14,3.58,13.98,'ddf8fd')
    metal.box(6.36,19.64,4.03,4.36,10.68,14.25,DARK,skip='nt')
    light.box(6.43,19.57,4.035,4.087,14.255,14.323,'fff1ce',skip='nt')
    # The header projects beyond the door glass. Include its top light
    # and the separate lower lip in the camera and collision envelope.
    metal.box(6.36,19.64,3.17,3.315,13.79,14.285,STEEL,skip='n')
    metal.box(6.43,19.57,3.24,3.285,14.285,14.307,PALE,skip='n')
    for x in span(6.56,19.44,8):
        metal.box(x-.035,x+.035,3.31,4.03,13.77,14.19,ALLOY,skip='btn')
    for x in (10.33,15.67):
        metal.box(x-.104,x+.104,-2.18,3.17,13.85,14.108,DARK,skip='btn')
        face(metal,x-.057,x+.057,FLOOR,3.17,14.116,ALLOY)
        face(light,x-.038,x+.038,1.69,2.73,14.126,'d7ebdc')
    for x in (11.65,13,14.35):
        metal.box(x-.033,x+.033,FLOOR,3.17,13.953,14.066,PALE,skip='btn')
        face(metal,x-.034,x+.034,FLOOR+1.04,FLOOR+1.31,14.072,DARK)
    for x in (10.46,11.64,13,14.36):
        a,b=x+.058,min(x+1.265,15.52)
        face(metal,a,b,2.834,2.907,13.984,ALLOY)
        face(inside,a,b,2.975,3.111,13.983,'a8b49c')
    box(6.36,19.64,11.38,14.12,4.38)
    box(6.36,19.64,10.68,14.325,4.36,3.17)
    # The pale waved awning under the long brown balcony. Two branching
    # steel pairs leave clear aisles in front of the automatic doors.
    def level(u):
        return 4.94+.56*cos((u-13)*pi/8)+.19*cos((u-13)*pi/4)
    for i,(x,w) in enumerate(pairs(span(-1,27,24))):
        h,t=level(x),level(w)
        def section(z,d,q):
            return [(x,h+d,z),(w,t+d,z),(w,t+q,z),(x,h+q,z)]
        metal.face(section(17.84,-.36,.035),LIMESTONE,F)
        metal.face(section(17.867,-.09,.016),'dadfd7',F)
        metal.face(section(17.87,-.373,-.29),STEEL,F)
        for y,out,col in ((0,UP,'bcc1bc'),(-.365,DN,'bba98b')):
            metal.face([(x,h+y,17.84),(w,t+y,17.84),(w,t+y,9.3),(x,h+y,9.3)],col,out)
        metal.face([(x,h-.38,16.94),(w,t-.38,16.94),(w,t-.38,17.14),(x,h-.38,17.14)],'9fa7a4',DN)
        metal.face([(x,h-.38,16.6),(w,t-.38,16.6),(w,t-.38,16.66),(x,h-.38,16.66)],'7b817f',DN)
        if i%2==1:
            metal.box(x-.054,x+.05,h-.454,h-.36,12.58,17.76,STEEL,skip='nt')
            light.box(x+.07,w-.07,min(h,t)-.46,min(h,t)-.405,17.22,17.31,'f2e5cf',skip='t')
    box(-1,27,9.3,17.88,5.72,4.02)
    for x in (4.24,21.76):
        for sign in (-1,1):
            u=x+.137*sign
            metal.post(u,16.46,.128,-3.85,3.36,ALLOY,8,False)
            v=x+2.08*sign
            metal.beam((u,3.12,16.46),(v,level(v)-.37,16.46),.136,.16,PALE)
            metal.beam((u,3.14,16.46),(u,level(u)-.36,14.65),.107,.107,PALE)
        metal.box(x-.28,x+.28,3.11,3.43,16.28,16.64,'768183',skip='')
        for side in (-1,1):
            u=x+.183*side
            face(metal,u-.051,u+.051,3.174,3.327,16.649,PALE)
            metal.post(x+side*.139,16.46,.137,1.28,1.57,STEEL,8)
        metal.box(x-.31,x+.31,-3.93,1.24,16.22,16.7,'646a67',top=PALE)
        metal.box(x-.28,x+.28,1.24,1.37,16.24,16.68,LIMESTONE)
        box(x-.31,x+.31,16.22,16.7,4.43)
        box(x-2.19,x+2.19,14.57,16.55,5.23,3.05)



def shelter(x0,x1,z0,z1,h0,h1,n,across=False):
    # Closed skylight panels. Box the overhead beam separately from its
    # ground posts so the taxi and bus shelters are traversable.
    def p(t,u,y):
        x=x0+(x1-x0)*(u if across else t)
        z=z0+(z1-z0)*(t if across else u)
        return x,h0+t*(h1-h0)+y,z
    for j,(t,w) in enumerate(pairs(span(0,1,n))):
        for dy,k,col,out in ((.21,cool,'456171',UP),(0,metal,'758084',DN)):
            k.face([p(t,0,dy),p(t,1,dy),p(w,1,dy),p(w,0,dy)],col,out,vary=.034)
        for u in (0,1):
            metal.beam(p(t,u,.071),p(w,u,.071),.132,.38,PALE,ends=False)
            if u==1:
                glow.beam(p(t,u,-.141),p(w,u,-.141),.039,.043,'e5e1cc',ends=False)
        metal.beam(p(t,0,-.078),p(t,1,-.078),.128,.21,STEEL,ends=False)
        a,y,b=p(t,0,0)
        c,h,d=p(w,1,0)
        box(a-.065,c+.065,b-.065,d+.065,max(y,h)+.27,min(y,h)-.19)
    metal.beam(p(1,0,-.071),p(1,1,-.071),.128,.21,PALE)
    if across:
        # Connect the high crossing cover to both taxi sheds with pairs
        # of structural knees. Keep the road-height volume below clear.
        for x in (37.44,42.56):
            for a,b,y in ((20.65,24.2,4.48+6.87*(x-29)/38),
                          (29.68,33.97,2.27+7.38*(x-20)/48.5)):
                for z in (a,b):
                    h=h0+(z-z0)*(h1-h0)/(z1-z0)
                    metal.box(x-.098,x+.098,y+.11,h,z-.097,z+.097,STEEL,skip='bt')
                    metal.box(x-.165,x+.165,y+.16,y+.34,z-.155,z+.155,ALLOY,skip='b')
                    metal.beam((x,y+.25,z),(x,h-.07,(a+b)/2),.123,.125,ALLOY,ends=False)
                metal.box(x-.11,x+.11,y+.215,y+.37,a-.12,b+.12,STEEL,skip='b')
                box(x-.16,x+.16,a-.14,b+.14,8.88,y+.18)
        return
    for t in span(.03,.97,n):
        for u in (.19,.81):
            x,y,z=p(t,u,.018)
            # Two different slopes load around the station. Carry the
            # steel down through the lower of the two to avoid open bases.
            metal.box(x-.135,x+.135,-10.6,y,z-.135,z+.135,ALLOY,skip='bt')
            for v in (z-.149,z+.149):
                metal.face([(u,h,v) for u,h in ((x-.113,y-.66),(x+.113,y-.66),
                           (x+.113,y-.48),(x-.113,y-.48))],STEEL,(0,0,v-z))
            metal.box(x-.152,x+.152,y-.26,y-.08,z-.152,z+.152,PALE,skip='bt')
            metal.beam((x,y-.6,z),(x,y-.16,z+(.83 if u<.5 else -.83)),.096,.097,STEEL,ends=False)
            box(x-.135,x+.135,z-.135,z+.135,y)


def build(file,record):
    global wall,metal,panes,cool,ambience,inside,light,glow
    wall=Kit('Pyeongchang stone',rough=.79,metal=.02,seed=11)
    metal=material('Bronze and aluminium',.43,.31)
    panes=material('Tinted glazing',.235,.36,(.009,.023,.035))
    cool=material('Blue glass',.31,.29,(.017,.038,.067))
    ambience=material('Gallery',.37,.17,(.079,.071,.066))
    inside=material('Waiting hall',.24,.13,(.168,.131,.091))
    light=material('Entrance light',.36,.08,(.94,.81,.62))
    glow=material('Reflected cool ceiling',.32,.06,(.57,.73,.79))
    coll.clear()
    plat.clear()
    views.clear()
    wing(-40.6,-13.5,-15.6,.2,-1,.39)
    wing(41,66,-13.6,2.4,1,3.16)
    back()
    roofs(metal)
    hall()
    apron()
    entrance()
    name()
    shelter(20,68.5,29.3,34.3,2.27,9.65,7)
    shelter(29,67,20.3,24.5,4.48,11.35,5)
    shelter(37,43,17.5,37.5,8.91,7.8,4,True)
    for k in (wall,metal,panes,cool,ambience,inside,light,glow):
        k.matte.build()
    bpy.ops.export_scene.gltf(filepath=str(file),export_format='GLB',export_yup=True,
                              export_vertex_color='ACTIVE',export_all_vertex_colors=False,
                              export_texcoords=False,export_animations=False)
    if record:
        hero=dict(id=ID,name='평창역 관광역사',gu='강원 평창군',lat=37.56239,lon=128.429743,h=18.08,
                  exclusionRadius=80,exclusionOutline=[[42.8,21.2],[-71,14.2],[-69.6,-9.3],
                    [-43.4,-10.7],[-31,-17.9],[5,-15.7],[16.2,-3],[44.1,-.3]],
                  kr=1,est=1,excludeYards=True)
        meta=dict(id=ID,r=80,far=False,near=1800,pre=300,ev=650,approxFacade=True,
                  approxDims=True,emissiveNight=1.13,glb='models/heroes/'+ID+'.glb',ry=YAW,
                  coll=coll,yOff=0,groundOffset=[*world(DOOR,LIP),0],
                  plat=plat,walkSlope=True,viewColl=views)
        data=dict(hero=hero,demY=579.05,meta=meta,
                  treeClear=[37.562669,128.429743,78,'기차역 평창역 관광역사'],i18n={})
        record.write_text(json.dumps(data,ensure_ascii=False,indent=1)+'\n')


if __name__=='__main__':
    args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
    file=Path(args[0]).resolve() if args else ROOT/'public/models/heroes'/(ID+'.glb')
    build(file,Path(args[1]).resolve() if len(args)>1 else None)
