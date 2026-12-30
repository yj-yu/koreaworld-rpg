"""Mojeongyo and the first reach of Cheonggyecheon, central Seoul.

Use node scripts/gen-mojeongyo.mjs --write from the repository root.
References and gameplay tolerances are in docs/mojeongyo.md. Geometry
follows the existing stream strip, road bearing and bridge pavement. All
surface patterns, the foliage and light maps are drawn here, offline.
"""
import json
import math
import os
from pathlib import Path
import random
import subprocess
import sys
import tempfile
import bpy
from PIL import Image, ImageDraw, ImageFont

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).parent))
from station_coex import Layer, UV, SIZE, UP

# The fixed datum on dry land survives both arrival orders of the CGC strip.
X, Z, Y = 115, -304.6, 39.90
# Middle and bearing of the stream under the bridge, HALF metres to either
# wall (public/data/cheonggyecheon.json, from the surveyed banks).
CX, CZ, TURN, HALF = 114.267, -290.006, .07012, 9.86
C, S = math.cos(TURN), math.sin(TURN)
M = Layer('Cut_granite', .81, .015, 1)
B = Layer('Bronze_and_light', .42, .29, 1)
T = Layer('Bridge_paving', .81, .015, 1)
rng = random.Random(70103)
stone = Image.new('RGB',(SIZE,SIZE),(40,39,35))
bank = json.loads(Path('public/data/cheonggyecheon.json').read_text())['s']
coll, plat = [], []
ink = 'ambient'
sqrt, sin, cos, pi, exp = math.sqrt, math.sin, math.cos, math.pi, math.exp


def bridge(u,y,v):
    return CX + C*u-S*v, y, CZ + S*u+C*v


def outward(u,v):
    return C*u-S*v, 0, S*u+C*v


def local(p):
    return [round(p[0]-X,4),round(p[2]-Z,4)]


def platform(points):
    # A slope is in world X/Z about the datum. Split non-planar ramps first.
    (x,y,z),(a,b,c),(d,e,f) = points[:3]
    det = (a-x)*(f-z)-(c-z)*(d-x)
    dx = ((b-y)*(f-z)-(c-z)*(e-y))/det
    dz = ((a-x)*(e-y)-(b-y)*(d-x))/det
    h = y-Y-dx*(x-X)-dz*(z-Z)
    assert all(abs(Y+h+dx*(r-X)+dz*(t-Z)-s)<.002 for r,s,t in points)
    row = dict(pts=[local(p) for p in points])
    if abs(dx)+abs(dz)<1e-7:
        row['h'] = round(h,4)
    else:
        row['slope'] = [round(h,5) or 0,round(dz,7) or 0,0,round(dx,7) or 0]
    plat.append(row)


def block(pts,low,top):
    coll.append(dict(pts=[local(p) for p in pts],low=round(low-Y,3),h=round(top-Y,3)))


def tone(rgb,k):
    return tuple(max(0,min(255,round(c*k))) for c in rgb)


def register(key,x,y,image):
    w,h = image.size
    assert x>=3 and y>=3 and x+w+3<=SIZE and y+h+3<=SIZE
    # A three-pixel gutter keeps black light maps off the bevels.
    stone.paste(image,(x,y))
    for j in (0,h-1):
        stone.paste(image.crop((0,j,w,j+1)).resize((w,3)),(x,y-3 if j==0 else y+h))
    for i in (0,w-1):
        stone.paste(stone.crop((x+i,y-3,x+i+1,y+h+3)).resize((3,h+6)),(x-3 if i==0 else x+w,y-3))
    UV[key] = x+.5,y+.5,w-1,h-1


def shaded(key,x,y,w,h,fn):
    im = Image.new('RGB',(w,h))
    im.putdata([fn(i/(w-1),j/(h-1)) for j in range(h) for i in range(w)])
    register(key,x,y,im)


def tile(key,x,y,w,h,nx,ny,base,stagger=True):
    a = Image.new('RGB',(w,h),tone(base,.7))
    pen = ImageDraw.Draw(a)
    for j in range(ny):
        for i in range(-1,nx):
            u = (i + (j%2)*.5*stagger)*w/nx
            v = j*h/ny
            pen.rectangle((round(u),round(v),round(u+w/nx)-1,round(v+h/ny)-1),
                          fill=tone(base,rng.uniform(.945,1.035)))
            pen.line((round(u),round(v),round(u+w/nx)-1,round(v)),tone(base,1.13))
            pen.line((round(u),round(v+h/ny)-1,round(u+w/nx)-1,round(v+h/ny)-1),tone(base,.72))
            pen.line((round(u),round(v),round(u),round(v+h/ny)-1),tone(base,.74))
    for _ in range(int(w*h*.08)):
        p = rng.randrange(w),rng.randrange(h)
        a.putpixel(p,tone(a.getpixel(p),rng.uniform(.79,1.1)))
    register(key,x,y,a)


def arch_light(u,v):
    # The western lamps draw short, overlapping blue and rose fans.
    # Retain a paler, less saturated wash under the eastern lip.
    t = min(u,1-u)
    rim = exp(-9.5*t)
    g = 19*exp(-((t-.26)/.027)**2)
    west = exp(-10*u)
    fall = .032+.45*u
    north = exp(-((v-.71)/fall)**2)*west
    south = exp(-((v-.29)/fall)**2)*west
    def channel(base,bounce,cool,warm):
        return min(255,round(base+rim*bounce+g+cool*north+warm*south))
    return channel(49,113,22,152),channel(48,123,77,21),channel(57,140,160,63)


def atlas():
    tile('ashlar',5,5,240,118,4,6,(185,180,167))
    tile('paving',255,5,240,118,7,5,(171,166,158),False)
    tile('vault',505,5,240,118,6,4,(172,165,154),False)
    tile('flag',755,5,256,118,10,4,(191,187,172))
    shaded('wash',5,133,490,110,arch_light)
    def pool(u,v):
        light = exp(-((u-.5)/(.085+.34*v))**2)*(.95-.78*v)
        return tuple(round(c*light+f) for c,f in zip((220,157,92),(32,31,36)))
    shaded('louvre',505,133,242,110,pool)
    shaded('bounce',757,133,254,110,lambda u,v:tone((119,146,196),.21+.6*exp(-2.96*v)))
    # Small, existing black stone plaque on the west face only.
    plaque = Image.new('RGB',(510,176),(40,43,39))
    pp = ImageDraw.Draw(plaque)
    pp.rectangle((3,3,506,172),outline=(94,93,77),width=2)
    for n,letter in enumerate('모전교'):
        font = ImageFont.truetype(os.getenv('MOJEON_FONT','/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc'),104,index=1)
        pp.text((118+137*n,58),letter,(230,222,198),anchor='mm',font=font)
    font = ImageFont.truetype(os.getenv('COEX_FONT','/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'),31,index=1)
    pp.text((255,141),'Mojeongyo',(216,211,198),anchor='mm',font=font)
    register('name',5,253,plaque.resize((253,88),Image.Resampling.LANCZOS))
    register('etch',266,253,plaque.resize((253,88),Image.Resampling.LANCZOS).point(lambda c:round(c*.46)))
    tile('cope',529,253,93,88,4,1,(195,190,176))
    tile('joint',630,253,100,88,7,2,(136,136,138),False)
    colors = dict(ambient=(46,42,41),shade=(12,11,14),mid=(89,78,69),dark=(46,45,48),
                  lip=(204,201,191),grey=(162,158,150),low=(112,112,109),darken=(75,75,79),
                  brass=(159,121,72),rail=(90,84,74),gold=(235,180,120),blue=(142,185,252),
                  cool=(89,107,143),stone=(184,180,167),dust=(136,129,119),soot=(65,60,54),
                  black=(25,27,30),sun=(252,226,168),chalk=(221,216,199),moss=(63,84,56),
                  leaf=(81,111,55),rose=(158,57,93),petal=(204,85,119),mauve=(153,100,141),
                  amber=(113,83,53),quartz=(200,194,182),coal=(85,87,83),fern=(97,126,68))
    colors.update(flood=(126,132,163),twig=(40,56,62),orchid=(118,58,77))
    for i,(k,v) in enumerate(colors.items()):
        register(k,6+(i%16)*37,355+(i//16)*26,Image.new('RGB',(29,18),v))



def slab(layer,points,normal,key,light=ink,uv=None,uv2=None):
    layer.panel(points,normal,key,uv,light,uv2)


def rail(a,b,width,h,day,light=ink,layer=B):
    # A rectangular section with its length aligned in plan.
    dx,dz = b[0]-a[0],b[2]-a[2]
    scale = width/(2*math.hypot(dx,dz))
    nx,nz = -dz*scale,dx*scale
    def pt(p,s,k):
        return p[0]+nx*s,p[1]+k*h,p[2]+nz*s
    for s in (-1,1):
        slab(layer,[pt(a,s,0),pt(b,s,0),pt(b,s,1),pt(a,s,1)],(nx*s,0,nz*s),day,light)
        k = int(s>0)
        slab(layer,[pt(a,-1,k),pt(b,-1,k),pt(b,1,k),pt(a,1,k)],(0,s,0),day,light)


def deck(v):
    # Side pavement finishes about 14 cm above the measured in-game
    # carriageway at each bank. Keep the landings level all the way to
    # the adjoining intersections. The gentle crown is a design estimate.
    t = min(1,abs(v)/9.3)
    return 40.16+.18*(1-t*t*(3-2*t))


def promenade():
    # These are the four inner kerb lines projected from the actual
    # carriageway ribbons in tile 0,-1. Neither side is a rectangle.
    for sign,north,south in [(-1,(-15.71,-15.23),(15.15,14.82)),
                            (1,(-16.24,-16.51),(15.75,16.04))]:
        stations = [north]+[(v,v) for v in (-12.4,-9.4,-6.2,-3.1,0,3.1,6.2,9.4,12.4)]+[south]
        for (v,w),(r,t) in zip(stations,stations[1:]):
            last = (r,t)==south
            first = (v,w)==north
            # A flush crossing nose at the end of each inner kerb.
            def seam(u,h,p):
                return bridge(sign*u,h,p)
            # Tuck the paving about 20 cm under the road edge: the road bends slightly, and a car must not find a slit.
            p,q = 4.32,13.75
            a,b=seam(p,40.034 if first else deck(v),v),seam(q,deck(w),w)
            c,d=seam(q,deck(t),t),seam(p,40.034 if last else deck(r),r)
            # Limit the dropped kerb to the first 2.5 m. No wedge through
            # the existing sidewalk, no step from the road onto the nose.
            strips=[(a,b,c,d,0,1)]
            if first or last:
                k=(7-p)/(q-p)
                pv,rv=v+(w-v)*k,r+(t-r)*k
                m=seam(7,deck(pv),pv)
                n=seam(7,deck(rv),rv)
                strips=[(a,m,n,d,0,k),(m,b,c,n,k,1)]
            for A,B0,C0,D0,u0,u1 in strips:
                for pts,uv in [([A,B0,C0],[(u0,0),(u1,0),(u1,1)]),
                               ([A,C0,D0],[(u0,0),(u1,1),(u0,1)])]:
                    slab(T,pts,UP,'paving',ink,uv)
                    platform(pts)
            rail(seam(4.57,a[1],v),seam(4.57,d[1],r),.154,.014,'lip',ink,T)
            rail(seam(4.72,a[1],v),seam(4.72,d[1],r),.065,.012,'low',ink,T)
            def side(x,z,n):
                slab(M,[x,z,(z[0],z[1]-.53,z[2]),(x[0],x[1]-.53,x[2])],n,'cope')
            side(a,d,outward(-sign,0))
            if first or last:
                side(b,c,outward(sign,0))
                if first:
                    side(a,m,outward(0,-1))
                    side(m,b,outward(0,-1))
                else:
                    side(d,n,outward(0,1))
                    side(n,c,outward(0,1))


def herald():
    # Shallow segmental vault. A single extruded ceiling spans both walks.
    # The opening stops at the stone walls, not on the submerged path.
    n=36
    def profile(i):
        a = (2*i/n-1)*1.18
        return HALF*sin(a)/sin(1.18), 37.34+1.96*(cos(a)-cos(1.18))/(1-cos(1.18))
    faces = [profile(i) for i in range(n+1)]
    xs = [-13.75,-12.5,-9,-6.3,-4.7,0,4.7,6.3,9,12.5,13.75]
    for i,((v,y),(w,t)) in enumerate(zip(faces,faces[1:])):
        for j,(a,b) in enumerate(zip(xs,xs[1:])):
            pts = [(a,y,v),(b,y,v),(b,t,w),(a,t,w)]
            uv2 = [(x/27.5+.5,z/(2*HALF)+.5) for x,_,z in pts]
            uv = [((j%3+dx)/3,(i%6+dv)/6) for dx,dv in ((0,0),(1,0),(1,1),(0,1))]
            slab(M,[bridge(*p) for p in pts],(0,-1,0),'vault','wash',uv,uv2)
        for s in (-1,1):
            # A faceted ring of pale voussoirs, their joints radial.
            u = s*13.75
            norm = outward(s,0)
            def at(x,rise,along):
                return bridge(x,rise,along)
            h1,h2 = deck(v)+.094,deck(w)+.094
            uv = [((i%9+dx)/9,(h-35.2)/5.33) for dx,h in [(0,y),(1,t),(1,h2),(0,h1)]]
            slab(M,[at(u,y,v),at(u,t,w),at(u,h2,w),at(u,h1,v)],norm,'ashlar','flood',uv)
            if i%2==0:
                high,end = faces[i+2]
                def ring(p,h):
                    return [at(u+s*.025,h,p),at(u+s*.025,h+.43,p+.32*p/HALF)]
                c,d = ring(v,y)
                a,b = ring(high,end)
                slab(M,[c,a,b,d],norm,'lip' if i%6==0 else 'quartz','flood')
                slab(M,[c,d,(d[0]-.016*S,d[1],d[2]+.016*C),
                        (c[0]-.016*S,c[1],c[2]+.016*C)],norm,'low',ink)
            # Fine cornice along the crown. The posts sit on its upper ledge.
            rail(at(s*13.56,h1-.05,v),at(s*13.56,h2-.05,w),.52,.115,'lip','mid',M)
    for s in (-1,1):
        u = s*13.53
        block([bridge(x,0,z) for x,z in [(s*13.391,-HALF-.07),(s*13.76,-HALF-.07),(s*13.76,HALF+.07),(s*13.391,HALF+.07)]],40.03,41.48)
        for i in range(22):
            v = -HALF+i*2*HALF/21
            h = deck(v)+.155
            # Stepped square granite balusters. Profiled waist and cap.
            for y0,y1,w0,w1,k in [(0,.095,.46,.46,'lip'),(.095,.195,.44,.29,'stone'),
                                    (.195,.395,.255,.255,'stone'),(.395,.525,.28,.49,'lip'),
                                    (.525,.61,.49,.49,'quartz'),(.61,.665,.49,.34,'dust')]:
                for m in (-1,1):
                    for a,b in [(m,0),(0,m)]:
                        line = []
                        for sy,d,l in ((y0,w0,-1),(y0,w0,1),(y1,w1,1),(y1,w1,-1)):
                            line.append(bridge(u+(a+l*b)*d/2,h+sy,v+(b+l*a)*d/2))
                        slab(M,line,outward(a,b),k,'soft' if a==s else ink)
            if i:
                z = v-2*HALF/21
                h0 = deck(z)+.815
                h1 = h+.66
                rail(bridge(u,h0,z),bridge(u,h1,v),.38,.135,'lip','mid',M)
                rail(bridge(u,h0+.135,z),bridge(u,h1+.135,v),.288,.047,'chalk','mid',M)
    # Each railing ends in a taller square stone post with a rounded finial.
    # The carved animals on the real ones are only suggested by their bulk.
    for s in (-1,1):
        for t in (-1,1):
            u,v,h = s*13.66,t*(HALF+.3),40.03
            for y0,y1,w0,w1,k in [(0,.16,.74,.74,'lip'),(.16,1.34,.6,.6,'quartz'),(1.34,1.46,.6,.74,'lip'),
                                  (1.46,1.56,.74,.7,'chalk'),(1.56,1.66,.44,.5,'stone'),(1.66,1.86,.5,.46,'dust'),
                                  (1.86,2.02,.46,.24,'stone'),(2.02,2.1,.24,.08,'dust')]:
                for m in (-1,1):
                    for a,b in [(m,0),(0,m)]:
                        slab(M,[bridge(u+(a+l*b)*d/2,h+y,v+(b+l*a)*d/2) for y,d,l in ((y0,w0,-1),(y0,w0,1),(y1,w1,1),(y1,w1,-1))],
                             outward(a,b),k,'soft' if a==s else ink)
            block([bridge(s*x,0,v+b*.33) for x,b in ((13.391,-1),(14,-1),(14,1),(13.391,1))],39.8,42.1)
    # The springing of the arch steps back from the bank's walking line.
    # Blocks at both abutments close the vertical joint below the voussoirs.
    for s in (-1,1):
        for t in (-1,1):
            x,_,z=bridge(s*13.74,0,t*8.9)
            anchor,base=edge(x,t)
            A = (x,base-.04,anchor-t*.315)
            B0 = (x+s*.85,base-.04,anchor-t*.315+s*.05)
            def lift(p,k):
                return p[0],p[1]+k,p[2]
            def back(p):
                return p[0],p[1],p[2]+t*.38
            h = 4.93
            slab(M,[A,B0,lift(B0,h),lift(A,h)],(0,0,-t),'ashlar','fan',
                 [(0,0),(.33,0),(.33,1),(0,1)],[(0,0),(1,0),(1,1),(0,1)])
            for p,sign in ((A,-s),(B0,s)):
                face([p,back(p),lift(back(p),h),lift(p,h)],(sign,0,0),'ashlar','bounce')
            face([lift(A,h),lift(B0,h),lift(back(B0),h),lift(back(A),h)],UP,'lip','mid')
            for k,color in ((.07,'cool'),(3.96,'amber')):
                rail(lift(A,k),lift(B0,k),.14,.079,'lip',color)
            # The coffers cast a soft pool on both faces of the pier.
            x0,_,z0 = A
            post(x0+s*.18,base+.02,z0-t*.065,.122,.105,'low','cool')
    # West-facing plaque. Texture is typeset directly with libre Hangul fonts.
    slab(M,[bridge(-13.843,y,z) for z,y in [(-.735,40.014),(.735,40.014),(.735,40.527),(-.735,40.527)]],
         outward(-1,0),'name','etch')


def edge(x,sg):
    # Intersect the same wall polyline as the engine with the given X.
    def point(i):
        a,b = bank[max(0,i-1)],bank[i+1]
        u,v,l,r,top = bank[i][:5]
        dx,dz = b[0]-a[0],b[1]-a[1]
        d = (l if sg>0 else -r)/math.hypot(dx,dz)
        return u-dz*d,v+dx*d,top-4.6
    x1,z1,h1 = point(0)
    for i in range(1,27):
        x2,z2,h2 = point(i)
        if x<=x2:
            t = (x-x1)/(x2-x1)
            return z1+t*(z2-z1),h1+t*(h2-h1)
        x1,z1,h1 = x2,z2,h2
    raise ValueError(x)


def pos(x,sg,t=0,lift=0):
    z,h = edge(x,sg)
    return x,h+lift,z-sg*t


def toe(x,sg):
    d = x-56
    # Recesses and projecting stone seats give the water a changing width.
    k = max(0,min(1,d/6,(164-x)/8))
    return 3.52+k*(.64 + .45*cos(.265*d+1.1*sg) + .28*cos(.158*d-.5*sg))


def face(p,normal,key,light,uv=None):
    slab(M,p,normal,key,light,uv)


def bank_platforms(s):
    # Form one polygon per level stretch, with separate planes across
    # the short change of grade (the 5 m centre-line samples are oblique).
    # The lower step remains distinct from the raised stone edge.
    for a,b,h in [(56,164,.016),(60,160,-.132)]:
        def side(x,k):
            u = toe(x,s)
            return pos(x,s,((3.33,u) if h>0 else (u,u+.48))[k],h)
        x=a
        while x<b:
            y=side(x,0)[1]
            z=x+2
            if abs(side(z,0)[1]-y)<1e-5:
                while z<b and abs(side(z+2,0)[1]-y)<1e-5:
                    z+=2
            pts=[side(x,0)]
            pts.extend(side(t,1) for t in range(x,z+1,2))
            pts.extend(side(t,0) for t in range(z,x,-2))
            platform(pts)
            x=z


def shore():
    # The renderer and the walking grid get identical channel datum samples.
    for s in (-1,1):
        bank_platforms(s)
        for i in range(54):
            a,b = 56+i*2,58+i*2
            u,v = toe(a,s),toe(b,s)
            def strip(la,lb,ra,rb,y1,y2):
                return [pos(a,s,la,y1),pos(b,s,lb,y1),pos(b,s,rb,y2),pos(a,s,ra,y2)]
            on_stairs = s<0 and a<66
            under = 100<=a<128
            key = ('bounce' if under else 'pavelight')
            uv2=None
            if 94<=a<108:
                key='bluepool' if s<0 else 'rosepool'
                uv2=[((x-94)/14,r) for x,r in ((a,0),(b,0),(b,1),(a,1))]
            slab(M,strip(.04,.04,u,v,.016,.016),UP,'paving',key,None,uv2)
            # Extra paving is fully supported, including the projecting
            # water's edge. Do not raise the other bank or existing streets.
            face(strip(u,v,u,v,-.38,.016),(0,0,-s),'low','mid')
            face(strip(u+.016,v+.016,u+.016,v+.016,-.17,-.14),(0,0,-s),'led','lilac')
            light=[(x,.94+.06*y) for x,y in uv2] if uv2 else None
            slab(M,strip(u-.28,v-.28,u,v,.019,.019),UP,'lip',key,None,light)
            if a>=60 and b<=160:
                face(strip(u,v,u+.48,v+.48,-.132,-.132),UP,'grey','mid')
                face(strip(u+.48,v+.48,u+.48,v+.48,-.38,-.132),(0,0,-s),'grey','mid')
            # The upper retaining walls are shaded and jointed stone. One
            # cutout along the first landing lets a person descend from above.
            slab(M,strip(.065,.065,.065,.065,-.12,4.81),(0,0,-s),'ashlar','downlight' if under else 'wallglow',
                 [(0,0),(.5,0),(.5,1),(0,1)],[(0,0),(1,0),(1,1),(0,1)])
            face(strip(.09,.09,.09,.09,-.12,.33),(0,0,-s),'joint','mid')
            if not under and not on_stairs:
                face(strip(.2,.2,.2,.2,1.41,1.57),(0,0,-s),'cope','mid')
                face(strip(.075,.075,.2,.2,1.57,1.57),UP,'grey','mid')
                face(strip(.075,.075,.2,.2,1.41,1.41),(0,-1,0),'low',ink)
            if under:
                continue
            # Low iron fence with a contrasting champagne-coloured handrail.
            # Stay just inboard of the existing cap and away from the street.
            def above(x,t,y):
                return pos(x,s,t,4.85+y)
            rail(above(a,-.17,0),above(b,-.17,0),.55,.052,'grey',ink,M)
            for h,w,y,col in [(.13,.035,.05,'rail'),(.51,.04,.035,'brass'),(.865,.075,.087,'quartz')]:
                rail(above(a,-.12,h),above(b,-.12,h),w,y,col,'amber' if h>.8 else 'ambient')
            for j in range(4):
                r = a+.5*j
                x,y,z = above(r,-.12,.0 if j==0 else .13)
                post(x,y,z,.09 if j==0 else .034,.93 if j==0 else .77,'rail')
            if not i%4:
                x,y,z = above(a,-.12,.9)
                post(x,y,z,.16,.082,'brass')
                post(x,y+.082,z,.092,.065,'gold','gold')
        # Broken at the deck and stair entrances.
        cuts = [(52.85,99.65),(128.8,164)]
        for a,b in cuts:
            for u,v in zip([a]+[j for j in range(59,164,7) if a<j<b],
                           [j for j in range(59,164,7) if a<j<b]+[b]):
                block([pos(u,s,-.28),pos(v,s,-.28),pos(v,s,.02),pos(u,s,.02)],39.84,41.28)


def post(x,y,z,w,h,key,lighting=ink):
    for s in (-1,1):
        for a,b in [(0,s),(s,0)]:
            p = [(x+(a+l*b)*w/2,y+h*dy,z+(b+l*a)*w/2) for l,dy in ((-1,0),(1,0),(1,1),(-1,1))]
            slab(B,p,(a,0,b),key,lighting)
    slab(B,[(x+a*w/2,y+h,z+b*w/2) for a,b in ((-1,-1),(1,-1),(1,1),(-1,1))],UP,key,lighting)


def access():
    # The wide north stair beside the falls, straight down from the plaza
    # to the walk. Two flights with a level rest. It fills the walk between
    # the wall and the pier of the falls, as in the photographs.
    x0,wide,start,foot,n = 52.8,3.42,39.57,35.316,28
    inc,go = (start-foot)/n,.36
    def step(a,b,y,fall):
        pts = [(x,y,pos(x,-1,t)[2]) for x,t in ((a,.065),(b,.065),(b,wide),(a,wide))]
        platform(pts)
        face(pts,UP,'flag' if b-a>.6 else 'stone','mid')
        f,g = pts[2:4]
        face([f,g,(a,y-.21,g[2]),(b,y-.21,f[2])],(0,0,1),'grey','ambient')
        p,q = pts[1],pts[2]
        face([p,q,(b,y-fall,q[2]),(b,y-fall,p[2])],(1,0,0),'dust','mid')
        rail((b-.032,y+.004,p[2]),(b-.032,y+.004,q[2]),.048,.012,'lip','amber',M)
    x,flights = x0,[]
    first,at = x,start
    step(x,x+.45,start,inc)
    x += .45
    for k in range(n):
        y=start-inc*(k+1)
        if k==n//2:
            flights.append((first,x,at,y+inc))
            step(x,x+1.3,y+inc,inc)
            flights.append((x,x+1.3,y+inc,y+inc))
            x+=1.3
            first,at = x,y+inc
        step(x,x+go,y,inc)
        x+=go
    flights.append((first,x,at,foot))
    for a,b,h,f in flights:
        def here(x,y,t):
            return (x,y,pos(x,-1,t)[2])
        # Solid down to the walk, faced with the stone of the walls.
        face([here(a,h-.1,wide),here(b,f-.1,wide),here(b,35.05,wide),here(a,35.05,wide)],(0,0,1),'ashlar','wallglow')
        block([here(a,h,wide-.05),here(b,f,wide-.05),here(b,f,wide+.06),here(a,h,wide+.06)],35.24,h+1.04)
        for t in (.2,wide):
            for d in (.42,.887):
                rail(here(a,h+d,t),here(b,f+d,t),.065,.065,'brass','amber')
            for i in range(math.ceil((b-a)/1.2)):
                q = i/math.ceil((b-a)/1.2)
                post(*here(a+q*(b-a),h+(f-h)*q-.2,t),.05,1.126,'rail')
            post(*here(b,f-.18,t),.065,1.143,'rail')


def lamps():
    shaded('downlight',864,414,146,69,
           lambda u,v:tone((108,124,160),1.03-.51*v+.084*cos(u*2*pi)))
    # Continuous bounce pools from the lamps. The outside edges match
    # the same neighbouring UVs in daylight and at night.
    def reflected(rgb,u,v):
        blend=exp(-((u-.5)/.19)**2)
        ambient=tone((119,146,196),.21+.6*exp(-2.96*v))
        if u<.5:
            k=min(1,u*2)
            dry=tone((69,69,75),1.05-.38*exp(-4*v)+.25*exp(-18*(v-.92)**2))
            ambient=tuple(a*k+d*(1-k) for a,d in zip(ambient,dry))
        source=tone(rgb,.26+.55*(1-v)**1.2)
        return tuple(round(a+(s-a)*blend) for a,s in zip(ambient,source))
    for k,col,x in [('rosepool',(196,127,169),5),('bluepool',(109,163,227),170)]:
        shaded(k,x,492,154,13,lambda u,v:reflected(col,u,v))
    register('led',6,414,Image.new('RGB',(12,9),(136,136,153)))
    register('lilac',27,414,Image.new('RGB',(12,9),(166,151,226)))
    shaded('pavelight',48,414,160,69,
           lambda u,v:tone((69,69,75),1.05-.38*exp(-4*v)+.25*exp(-18*(v-.92)**2)))
    shaded('wallglow',224,414,244,69,
           lambda u,v:tone((101,99,118),1.06-.44*v+.26*exp(-42*(v-.1)**2)))
    shaded('fan',483,414,187,69,
           lambda u,v:tone((109,128,181),.25+.8*exp(-((u-.5)/(.46-.13*v))**2-.6*v)))
    shaded('soft',682,414,161,69,lambda u,v:tone((192,157,126),.52+.42*v))

def sprays():
    # The wall baskets are a seasonal detail. Each spray has two distinct
    # UV footprints in the same atlas for skylight and the cool bank lights.
    gen=random.Random(1930)
    for k in range(4):
        size=192
        img=Image.new('RGB',(size,size),(30,53,41))
        brush=ImageDraw.Draw(img)
        def at(x,y,r,t):
            return (x+cos(t)*r,y+sin(t)*r)
        for i in range(430):
            x,y,t=gen.randrange(size),gen.randrange(size),gen.random()*2*pi
            r=gen.uniform(6,26)
            point,root=at(x,y,r,t),at(x,y,-r*.7,t)
            hue=gen.choice([(55,95,64),(94,125,48),(60,93,57),(111,144,74)])
            col=tone(hue,gen.uniform(.65,1.18))
            for side in (-1,1):
                outline=[root,at(x,y,r*.48,t+1.72*side),point]
                brush.polygon(outline,fill=tone(col,1 if side>0 else .64))
            brush.line([root,point],fill=tone(col,1.12),width=1)
        flowers=[(187,36,96),(240,103,140),(200,64,98),(168,86,153)]
        for i in range([18,32,10,26][k]):
            r=gen.uniform(8,19)
            x=gen.uniform(r,size-r)
            y=(size-2*r)*gen.random()**1.48+r
            t=gen.uniform(0,2*pi)
            col=gen.choice([flowers[k],flowers[k],(233,200,211),gen.choice(flowers)])
            col=tone(col,gen.uniform(.71,1.06))
            # Five scalloped petals, a dark throat and a fleck of pollen.
            for j in range(5):
                a=t+j*2*pi/5
                rr=r*gen.uniform(.84,1.14)
                rim=[at(x,y,rr*(1-.115*i*i),a+i*.344) for i in (-2,-1,0,1,2)]
                brush.polygon([(x,y),*rim],fill=tone(col,.95+.14*sin(a)))
                brush.polygon([(x,y),at(x,y,rr*.45,a-.42),at(x,y,rr*.8,a),
                               at(x,y,rr*.4,a+.42)],fill=tone(col,.65))
            brush.ellipse((x-3,y-3,x+3,y+3),fill=(77,32,57))
            brush.ellipse((x-1,y-2,x+2,y),fill=(237,204,133))
        for j in range(size):
            # The lowest leaves are in shade and conceal the recessed pot.
            shade=.97-.57*(j/size)**3
            for i in range(size):
                img.putpixel((i,j),tone(img.getpixel((i,j)),shade))
        suffix=str(k)
        register('basket'+suffix,739+k*70,253,img.resize((63,88),Image.Resampling.LANCZOS))
        night=img.point([round(c*v) for v in (.45,.46,.6) for c in range(256)])
        register('dusk'+suffix,614+k*100,354,night.resize((59,51),Image.Resampling.LANCZOS))


def planting():
    # The hanging foliage wraps over the planters. Use staggered folds so
    # there is a profile from the stairs as well as the path and bridge.
    sprays()
    for s in (-1,1):
        for i in range(13):
            x=131.3+i*2.36
            rail(pos(x-1,s,.2,1.58),pos(x+1,s,.2,1.58),.27,.18,'coal','ambient',M)
            for j in range(8):
                X=x-.875+j*.25
                _,y,z=pos(X,s,.2,1.76)
                suffix=str((i+2*j+rng.randrange(3))%4)
                shift=rng.uniform(-.048,.048)
                key,lit='basket'+suffix,'dusk'+suffix
                def pt(t,h,d):
                    return (X+t,y+h,z-s*d)
                def piece(pts,uv,top=False):
                    slab(M,pts,UP if top else (0,0,-s),key,lit,uv)
                # A raised arch of flowers spills over the rim, with a
                # little height variation between branches and rows.
                h=rng.uniform(.083,.152)
                d=rng.uniform(.189,.267)
                l,r=pt(-.146,h*.76,d-.021),pt(.144,h,d+.008)
                piece([pt(-.115,.016,-.092),pt(.119,.013,-.092),r,l],
                      [(0,.21),(1,.21),(1,.92),(0,.92)],True)
                a,b=pt(-.14,-.064,d+.04),pt(.14,-.085,d+.019)
                piece([l,r,b,a],[(0,1),(1,1),(1,.6),(0,.6)])
                h=rng.uniform(.195,.34)
                mid=pt(shift,-h,d+.016)
                left,right=pt(-.127,-.148,.17),pt(.128,-.164,.17)
                piece([a,b,mid],[(0,.6),(1,.6),(.5,.03)])
                piece([a,left,mid],[(0,.6),(0,.26),(.5,.03)])
                piece([b,right,mid],[(1,.6),(1,.27),(.5,.03)])
                for side in (-1,1):
                    p=pt(side*.075,-.054,d+.069)
                    q=pt(.111*side,-.115,d+.057)
                    tip=pt(side*.115+shift,-rng.uniform(.22,.4),d+.033)
                    piece([p,q,tip],[(.2,.61),(.5,.55),(.44,.04)])
                    piece([p,tip,pt(.07*side,-.16,d+.018)],[(.2,.61),(.44,.04),(0,.19)])
                if not j or j==7:
                    side=1 if j else -1
                    slab(M,[l if not j else r,pt(.125*side,.014,-.09),
                            pt(.12*side,-.15,-.03),a if not j else b],
                         (side,0,0),key,lit,[(0,.93),(1,.93),(1,.31),(0,.24)])


def export(root):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    atlas()
    lamps()
    promenade()
    herald()
    shore()
    access()
    planting()
    with tempfile.TemporaryDirectory() as tmp:
        tex=Path(tmp)/'granite.png'
        atlas_rgb=stone.crop((0,0,SIZE,SIZE//2))
        # Error diffusion keeps gentle pools of light from banding in
        # the indexed PNG. This does not change either set of UVs.
        palette=atlas_rgb.quantize(256,method=Image.Quantize.FASTOCTREE)
        atlas_rgb.quantize(palette=palette,dither=Image.Dither.FLOYDSTEINBERG).save(tex,compress_level=9)
        image=bpy.data.images.load(str(tex))
        for layer in (M,B,T):
            layer.verts=[(x-X,my+Z,y-Y) for x,my,y in layer.verts]
            for uv in (layer.base,layer.night):
                uv[:] = [(u,v*2-1) for u,v in uv]
            layer.build(image)
        raw = Path(tmp)/'mojeongyo.glb'
        bpy.ops.export_scene.gltf(filepath=str(raw),export_format='GLB',export_yup=True,
                                  export_animations=False,export_cameras=False,export_lights=False)
        subprocess.run(['node_modules/.bin/gltfpack','-i',raw,'-o',root/'mojeongyo.glb',
                        '-cc','-km','-vp','16','-vt','13','-vn','8'],check=True)
    (root/'mojeongyo.json').write_text(json.dumps(dict(anchor=[X,Z,Y],coll=coll,plat=plat),
                                          separators=(',',':'))+'\n')


if __name__=='__main__':
    export(Path(sys.argv[sys.argv.index('--')+1]))
