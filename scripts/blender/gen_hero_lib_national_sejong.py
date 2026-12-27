"""National Library of Korea, Sejong. Run from the project root with Blender 4.3.

    node scripts/regional-landmarks/chungcheong/sejong.mjs lib-national-sejong

Keep the existing site and collision. Metres, local +z faces the entrance
plaza (Blender -Y). Photos, for visual comparison only, capture dates unknown.
https://sejong.nl.go.kr/html/c6/c605.jsp?menuId=O134&upperMenuId=O100
https://www.arch2o.com/?p=62505 (SAMOO, facade, entrance and terrace)
The curved frame, narrow panes and offset joints are observed. Dimensions,
hidden faces, panel counts, glazing colours and lighting are estimates.
"""
from math import cos, pi, sin
from pathlib import Path
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_suwon_station import Kit
from gen_hero_gangneung_skybay import Finish

# The wing tips extend beyond the footprint. Ground-level walls follow coll.
TIP, RIDGE, EDGE = 46.88, 43.4, 30.4
GX, GZ, BASE = 35, 21.8, -9
JAMB, SILL, GLAZE = 42.46, 45.48, 27.4
COURT = (-14.8, 18.9, -11.2, 11.4)
IVORY, STONE = 'e9e4d9', 'd8cfc0'
STEEL, INK, SEAM = 'afb9ba', '2d373b', '777975'


def soffit(x):
    return 2.66 + 9.56 * (x / TIP) ** 2


def roof(x):
    return 17.95 + 8.57 * (x / RIDGE) ** 2


def mix(a, b, t):
    return a + (b-a)*t


def pairs(a, b, n):
    for j in range(n):
        yield mix(a, b, j/n), mix(a, b, (j+1)/n)


def face(m, tint, points, reverse=False):
    """Points are (x, depth toward plaza, height)."""
    if reverse:
        points = points[::-1]
        if not isinstance(tint, str):
            tint = tint[::-1]
    m.face(tint, [(x, -z, h) for x, z, h in points])


def slab(m, tint, x0, x1, z0, z1, h, down=False):
    f = h if callable(h) else lambda x: h
    face(m, tint, [(x0,z1,f(x0)), (x1,z1,f(x1)), (x1,z0,f(x1)), (x0,z0,f(x0))], down)


def strip(m, tint, s, z, a, b, lo, hi):
    """A vertical strip on either long face, between two height profiles."""
    face(m, tint, [(a,s*z,lo(a)), (b,s*z,lo(b)), (b,s*z,hi(b)), (a,s*z,hi(a))], s < 0)


def box(k, tint, x0, x1, z0, z1, lo, hi, mat=None):
    k.box(mat or k.s, tint, x0, x1, z0, z1, lo, hi)


def envelope(k):
    """Continuous inner and outer rims close the corners of the stone shell."""
    c0, c1, z0, z1 = COURT
    for a, b, count in [(-RIDGE,c0,20), (c0,c1,24), (c1,RIDGE,17)]:
        for x, y in pairs(a,b,count):
            for p, q in ([(-EDGE,z0), (z1,EDGE)] if a == c0 else [(-EDGE,EDGE)]):
                slab(k.s, k.rng.choice(['dddcd6','d9d9d3','deddd7']), x,y,p,q,roof)
                slab(k.s, 'bcbdb7', x,x+.036,p,q,lambda u: roof(u)+.015)
    for x, y in pairs(-TIP,TIP,68):
        # The soffit extends past the walls. Its dark inner edge follows the glass.
        for s in (-1,1):
            a, b = sorted((s*GZ, s*EDGE))
            slab(k.s, [STONE,STONE,'9d9287','9d9287'] if s==1 else
                 ['9d9287','9d9287',STONE,STONE], x,y,a,b,soffit,True)
            slab(k.s, 'a99f90', x,x+.029,a,b,lambda u: soffit(u)-.025,True)
        if x < -GX or y > GX:
            slab(k.s, STONE,x,y,-GZ,GZ,soffit,True)
    # Recessed rectangular slots on the park side, round lamps at the plaza.
    for x in (-42.6,-38.5,38.5,42.6):
        for z in (-22,-15,-8,2):
            slab(k.s, INK,x-.18,x+.18,z-.87,z+.87,lambda t: soffit(t)-.038,True)
            slab(k.l, 'f0e0b7',x-.12,x+.12,z-.79,z+.79,lambda t: soffit(t)-.05,True)
        for mat, radius, depth, tint in ((k.s,1.04,.04,INK), (k.l,.88,.05,'e0cfb1')):
            disk = [(x+radius*cos(t*pi/8), 21+radius*sin(t*pi/8)) for t in range(16)]
            face(mat,tint,[(a,b,soffit(a)-depth) for a,b in disk])

    # The outside of each sloping end, with stone joints and small clerestories.
    for s in (-1,1):
        def end(z,t,d=0):
            return (s*(mix(TIP,RIDGE,t)+d), z, mix(soffit(TIP),roof(RIDGE),t))
        for i, (a,b) in enumerate(pairs(-EDGE,EDGE,23)):
            for j, (u,v) in enumerate(pairs(0,1,6)):
                m, c = k.s, k.rng.choice([IVORY,'e4dfd3','e7e1d5','e2ddcf'])
                if (i,j) in ((6,1),(10,2),(11,2),(13,3),(17,2)):
                    m, c = k.g, '435359'
                face(m,c,[end(b,u),end(a,u),end(a,v),end(b,v)],s < 0)
            if i:
                face(k.s, 'b3a999', [end(a+.032,0,.014),end(a,0,.014),
                                     end(a,1,.014),end(a+.032,1,.014)],s < 0)
        for j in range(1,6):
            u, v = j/6, j/6+.002
            face(k.s, 'bbb4a7',[end(EDGE,u,.017),end(-EDGE,u,.017),
                                 end(-EDGE,v,.017),end(EDGE,v,.017)],s < 0)

    # Stagger the two pairs of wing tips to keep the window jamb inside the reveal.
    for side in (-1,1):
        for high in (False,True):
            outside, inside = (RIDGE,JAMB) if high else (TIP,SILL)
            curve = roof if high else soffit
            offset = -1.02 if high else 1.06
            for i, (a,b) in enumerate(pairs(-1,1,64)):
                u, v, x, y = inside*a, inside*b, outside*a, outside*b
                p = [(x,side*EDGE,curve(x)), (y,side*EDGE,curve(y)),
                     (v,side*EDGE,curve(v)+offset), (u,side*EDGE,curve(u)+offset)]
                face(k.s, k.rng.choice([IVORY,'eee9df','e3ded2']), p, high == (side==1))
                # Inside the lip, shade gets deeper towards the glazing.
                z, h = side*GLAZE, curve(u)+offset
                reveal = [p[3],p[2],(v,z,curve(v)+offset),(u,z,h)]
                face(k.s,[STONE,STONE,'877d70','877d70'],reveal,high == (side==1))
        for s in (-1,1):
            p = [(s*TIP,side*EDGE,soffit(TIP)), (s*RIDGE,side*EDGE,roof(RIDGE)),
                 (s*JAMB,side*EDGE,roof(JAMB)-1.02), (s*SILL,side*EDGE,soffit(SILL)+1.06)]
            face(k.s, IVORY,p,s != side)
            face(k.s,[STONE,STONE,'8c8073','8c8073'],
                 [p[3],p[2],(s*JAMB,side*GLAZE,p[2][2]),(s*SILL,side*GLAZE,p[3][2])],s != side)


def curtain(k, s):
    """Vertical muntins between the two curves and small operable lights.

    End bays fan into the sloping reveals. The lens of evening light is
    continuous across the reading hall, interrupted only at the soffits.
    """
    def point(i, t, depth=0, offset=0):
        # End bays widen towards the bottom. Interior posts stay plumb.
        a = (i-32) * JAMB/32
        b = a + (SILL-JAMB) * (a/JAMB)**13
        return (mix(b,a,t)+offset, s*(GLAZE+depth), mix(soffit(b)+1.06,roof(a)-1.02,t))
    def pane(m,c,i,u,v,d=0):
        face(m,c,[point(i,u,d),point(i+1,u,d),point(i+1,v,d),point(i,v,d)],s<0)

    for i in range(64):
        # Butt joints shift up and down from one pane to the next.
        f = ((i*5 + i//7)%11)/11
        cuts = [0,.08+.13*f,.31+.09*f,.54+.11*f,.81+.084*f,.975,1]
        tones = ('476374','70909e','8ea9b4','809fb0','92afbc','4d6c7e','3c525c')
        tint = k.rng.choice((-4,-2,0,0,3,5))
        glass = [''.join(f'{c+tint:02x}' for c in bytes.fromhex(h)) for h in tones]
        for j, (a,b) in enumerate(zip(cuts,cuts[1:])):
            # The west front is cooler at the head and shaded along the sill.
            # Behind the lake elevation the reading room stays lit up to the roof.
            front = (k.shade, k.hall, k.cool, k.hall, k.shade, k.g)
            back = (k.shade, k.cool, k.hall, k.cool, k.hall, k.shade)
            material = (front if s==1 else back)[j]
            if i%9 == 0 and j in (1,3):
                material = k.shade
            pane(material, [glass[j]]*2+[glass[j+1]]*2, i,a,b)
            if j:
                pane(k.s,'526573',i,a-.002,a+.002,.021)
        if i%4==2:
            vent = cuts[2+(i//4)%2]
            pane(k.g,'405665',i,vent+.002,vent+.045,.035)
        if s < 0:
            # A cove light follows the upper lip at the park.
            pane(k.cove,'f8f6e6',i,.975,.996,.04)
            if i%2==1:
                pane(k.cove,'b8ceb9',i,.82,.831,.018)
        if not i:
            continue
        def fin(a,b,d,e,c):
            face(k.s,c,[point(i,0,d,a),point(i,0,e,b),
                        point(i,1,e,b),point(i,1,d,a)],s<0)
        fin(-.055,-.055,0,.205,'536576')
        fin(-.055,.055,.205,.205,STEEL)
        fin(.055,.055,.205,0,'475662')


def lobby(k, s):
    """Recessed glazing meets the soffit and stops exactly at the hull."""
    glass = ('44606b','49636f','4e6874','4b676e')
    z = GZ*s
    wall = k.edge((-s*GX,z),(s*GX,z))
    for i, (a,b) in enumerate(pairs(-GX,GX,44)):
        door = s==1 and -29 < (a+b)/2 < -19
        floor = 3.29 if door else .17
        strip(k.g,['273945']*2+['30434a']*2,s,GZ,a,b,lambda x:BASE,lambda x:.17)
        for r, (u,v) in enumerate([(floor,floor+.38),(floor+.38,8)]):
            if min(soffit(a),soffit(b)) < u:
                continue
            high = lambda x: min(v,soffit(x)+.12)
            m = k.soft if r and (s<0 and i%6 < 4 or s>0 and i<16) else k.shade
            strip(m,[glass[i%4]]*2+['263942']*2,s,GZ,a,b,lambda x:u,high)
        if door:
            wall.ledge(k.s,'415257',GX+a-.038,.076,3.32,soffit(a),.085)
        if i and not door:
            x = GX+s*a
            wall.ledge(k.s,'3c484d',x-.046,.092,.1,soffit(a),.096)
        if not door:
            strip(k.s, '99aaa9', s,GZ+.04,a,b,lambda x:1,lambda x:1.06)
            if min(soffit(a),soffit(b)) > 3.4:
                strip(k.s,'34484c',s,GZ+.06,a,b,lambda x:3.2,lambda x:3.29)
    wall.ledge(k.s,'676766',0,2*GX,.06,.19,.1)
    if s==1:
        entry(k,wall)
    else:
        # Two load-bearing columns visible through the terrace edge.
        for x in (GX-2,GX-8):
            for a,b in pairs(0,2*pi,12):
                p, q = [(x+.34*cos(t), -GZ-.34*sin(t)) for t in (a,b)]
                face(k.s,'615c51', [(*p,BASE),(*q,BASE),(*q,soffit(x)+.24),(*p,soffit(x)+.24)])


def entry(k,wall):
    # Keep the drive and the path in front of the paired leaves unobstructed.
    a, b = 4*70/44, 10*70/44
    wall.panel(k.g,'253c47',a,b-a,.18,3.31,-.095)
    wall.ledge(k.s,'b7bbb6',a-.21,b-a+.42,2.82,3.34,.38)
    wall.panel(k.s,'858b87',a-.21,b-a+.42,2.83,2.90,.392)
    wall.panel(k.l,'f3dda2',a,b-a,2.795,2.826,.23)
    step = (b-a)/8
    for j, (u,v) in enumerate(pairs(a,b,8)):
        m = k.soft if j in (1,2,5,6) else k.hall
        wall.panel(m,['46616b']*2+['779199']*2,u,step,.18,2.8,.01)
        wall.ledge(k.s,'a3aba9',u+.02,.078,.15,2.82,.15)
        wall.panel(k.s,'c0cac7',u,step,1.04,1.13,.061)
        if j in (1,2,5,6):
            handle = v-.151 if j%2 else u+.176
            wall.ledge(k.s,'d1ccc1',handle,.041,.8,1.66,.173)
    for u in (a-.155,b-.041):
        wall.ledge(k.s,'d2d1c7',u,.196,.085,2.83,.26)
    wall.ledge(k.s,STEEL,a,b-a,.17,.235,.12)


def returns(k, s):
    """Glazing wraps around the plaza corner into the stone ends below it."""
    x, top = s*GX, soffit(GX)+.055
    w = k.edge((x,s*GZ),(x,-s*GZ))
    for i,(a,b) in enumerate(pairs(0,2*GZ,24)):
        clear = (i<7 if s>0 else i>16)
        if clear:
            w.panel(k.s,SEAM,a,b-a,BASE,.16)
            w.panel(k.shade,['577681']*2+['2c4348']*2,a,b-a,.16,top)
            w.ledge(k.s,INK,a+.04,.085,.13,top,.098)
            w.panel(k.s,STEEL,a,b-a,3.24,3.32,.05)
        else:
            w.panel(k.s,k.rng.choice(['d2c5b3','d3c7b7','cec2b2']),a,b-a,BASE,top)
            w.panel(k.s,'978f83',a,.027,.3,top,.021)
            if i in (8,9,14,15):
                w.panel(k.g,'384853',a,b-a,4.48,5.84,.024)
                w.ledge(k.s,'746e60',a,b-a,4.45,4.5,.14)
            if i in (10,11,12,13):
                w.panel(k.g,'465964',a+.28,b-a-.56,.95,1.87,.04)
    w.ledge(k.s,'79746b',0,2*GZ,0,.2,.08)


def lawn(k):
    # The repeated dark bands can be seen from the street and from above.
    for s in (-1,1):
        end = 36.4 if s>0 else EDGE
        a,b = sorted((s*GZ,s*end))
        box(k,'bab8b1',-RIDGE,RIDGE,a,b,BASE,.065)
        for i,(u,v) in enumerate(pairs(-RIDGE,RIDGE,22)):
            slab(k.s,'858581' if i%2==0 else 'd0cbc2',u,v,a,b,.073)
        for z in range(23,int(end),2):
            slab(k.s,'989792',-RIDGE,RIDGE,s*z-.018,s*z+.018,.079)
    # Existing plaza marker on a low granite plinth, clear of the entry.
    for a,b in ((-41,-30),(-17.5,-4),(0,11),(16,33)):
        box(k,'a7a497',a,b,31.6,36.23,.07,.17)
        slab(k.s,'849559',a+.13,b-.13,31.73,36.1,.18)
    box(k,'7e7a72',-16.6,-5.4,33.02,33.85,.17,.32)
    box(k,'938d82',-16.35,-5.65,33.1,33.74,.32,1.53)
    for x in (-14.3,-12.1,-9.9,-7.7):
        slab(k.l,'ece3c2',x-.175,x+.175,34.11,34.27,.192)
    # Plain lettering on the same public marker. Each point uses a 10 x 10 grid.
    strokes = [
        [[(1,9),(9,9),(9,6.5)],[(.5,5.4),(9.5,5.4)],[(5,5.4),(5,3.5)],
         [(1,3.5),(9,3.5),(9,.5)]],
        [[(1,9),(6,9),(6,7.1),(1,7.1),(1,5.3),(6,5.3)],[(8.7,9.8),(8.7,4.8)],
         [(2,4),(2,1),(8.8,1),(8.8,4)],[(2,2.65),(8.8,2.65)]],
        [[(.3,2.1),(3,6),(3,9.1)],[(3,6),(5,2.7)],[(6.1,9.25),(6.1,.95)],
         [(4.4,5.8),(6.1,5.8)],[(8.9,9.8),(8.9,.5)]],
        [[(1,9.3),(9,9.3)],[(1,6),(5,9),(9,6)],[(.5,4.9),(9.5,4.9)],
         [(5,4.9),(5,6.7)],[(5+3.25*cos((j%16)*pi/8),2.15+1.45*sin((j%16)*pi/8)) for j in range(17)]],
        [[(8.8,9),(1.3,9),(1.3,4.75),(8.8,4.75)],[(5,4.75),(5,1.4)],
         [(.4,1.4),(9.6,1.4)]],
        [[(.45,2.1),(3.5,5.9),(3.5,9.1)],[(3.5,5.9),(6.35,2.3)],
         [(5,5.65),(8.65,5.65)],[(8.65,.5),(8.65,9.65)]],
        [[(.8,9.1),(5.5,9.1),(5.5,5.5)],[(.4,4.35),(6.65,4.35)],[(2.8,4.35),(2.8,6.9)],
         [(7.85,3.25),(7.85,9.8)],[(7.85,6.6),(9.65,6.6)],[(1.8,3.4),(1.8,.7),(8.55,.7)]],
    ]
    for i,letter in enumerate(strokes):
        for j,line in enumerate(letter):
            # Mitre a single ribbon at each bend so strokes can meet cleanly.
            def normal(a,b):
                dx,dy = b[0]-a[0], b[1]-a[1]
                length = (dx*dx+dy*dy)**.5
                return -dy/length, dx/length
            closed = line[0] == line[-1]
            ends = []
            for n,(x,y) in enumerate(line):
                prev = line[n-1] if n else line[-2] if closed else None
                nxt = line[n+1] if n+1<len(line) else line[1] if closed else None
                left = normal(prev,(x,y)) if prev else normal((x,y),nxt)
                right = normal((x,y),nxt) if nxt else left
                scale = .56/(1+left[0]*right[0]+left[1]*right[1])
                du,dv = (left[0]+right[0])*scale,(left[1]+right[1])*scale
                def edge(t):
                    return (-11+1.24*(i-3)+.082*(x-5+t*du),
                            33.791+.005*j,.52+.082*(y+t*dv))
                ends.append((edge(-1),edge(1)))
            def rim(a,b):
                face(k.s,'c3bdae',[(a[0],33.735,a[2]),(b[0],33.735,b[2]),b,a])
            for (a,b),(c,d) in zip(ends,ends[1:]):
                face(k.s,'faf7ee',[a,c,d,b])
                rim(a,c)
                rim(d,b)
            if not closed:
                rim(ends[0][1],ends[0][0])
                rim(*ends[-1])


def garden(k):
    # A central opening in the roof sheets reveals an enclosed timber deck.
    x0,x1,z0,z1 = COURT
    floor = 11.05
    for i,(p,q) in enumerate(pairs(z0,z1,48)):
        slab(k.s,('97816d','a68971','967d68','9b826e')[i%4],x0,x1,p,q,floor)
    for p,s in ((x0,1),(x1,-1)):
        # Long faces look in at the court.
        z = z0 if s==1 else z1
        for i,(a,b) in enumerate(pairs(x0,x1,20)):
            strip(k.soft if i in (2,3,5,6,11,12,13) else k.g,
                  ['87a29c']*2+['465f61']*2,s,z*s,a,b,lambda x:floor,roof)
            if i:
                box(k,'777d7d',a-.055,a+.055,z-.09,z+.09,floor,roof(a))
            for h in (14.7,16.5):
                strip(k.s,STEEL,s,z*s+.03,a,b,lambda x:h,lambda x:h+.12)
            strip(k.s,IVORY,s,z*s+.05,a,b,lambda x:roof(x)-.55,roof)
        w = k.edge((p,s*z1),(p,s*z0))
        for a,b in pairs(0,z1-z0,14):
            w.panel(k.g,['5b7476']*2+['91b1ae']*2,a,b-a,floor,roof(p))
            w.ledge(k.s,'708384',a,.09,floor,roof(p),.12)
        w.ledge(k.s,IVORY,0,z1-z0,roof(p)-.4,roof(p),.2)
    for x, X, z, Z in ((-14,2,.2,10.8),(4,13.3,3,4.2),(14,18,-6,8),
                        (-10.4,-9,-8,-.8),(.5,10,-7,-6.1)):
        box(k,'a49c90',x,X,z,Z,floor,floor+.34)
        slab(k.s,'839354',x+.14,X-.14,z+.14,Z-.14,floor+.35)
    for x,z in ((16,2),(16,-3),(-9.7,-4)):
        box(k,'675139',x-.11,x+.11,z-.1,z+.1,floor,floor+1.98)
        for i,(u,v) in enumerate(pairs(0,2*pi,7)):
            def leaf(t,r,y):
                return (x+r*cos(t),z+r*sin(t),floor+y)
            face(k.s,'677d41',[leaf(u,.6,1.37),leaf(v,.6,1.37),leaf(v,1.45,2.36),leaf(u,1.45,2.36)],True)
            face(k.s,['6b824d','728756','607842'][i%3],
                 [leaf(u,1.45,2.36),leaf(v,1.45,2.36),(x,z,floor+3.16)],True)


def roof_house(k,a,b,p,q,h,n):
    """Screened plant penthouse with a parapet and banks of tilted panels."""
    low = min(roof(a),roof(b))-1.35
    box(k,'878d8a',a,b,p,q,low,h-.25)
    for side in (-1,1):
        z = q if side>0 else p
        w = k.edge((a,z),(b,z)) if side>0 else k.edge((b,z),(a,z))
        for i,(u,v) in enumerate(pairs(0,b-a,round((b-a)/1.62))):
            w.panel(k.g,['566e6e']*2+['97b8b4']*2,u,v-u,low,h-.24,.044)
            w.ledge(k.s,'747f7e',u,.085,low,h-.15,.126)
        w.ledge(k.s,'c0c5bc',0,b-a,h-.28,h,.2)
        x = b if side>0 else a
        w = k.edge((x,q),(x,p)) if side>0 else k.edge((x,p),(x,q))
        for i,(u,v) in enumerate(pairs(low,h-.28,12)):
            w.panel(k.s,'697878',0,q-p,u,v-.052,.039)
        w.ledge(k.s,'c0c5bc',0,q-p,h-.28,h,.2)
    for u,v in pairs(a+.8,b-.8,n):
        right = min(u+2.6,v-.47)
        for i,(t,r) in enumerate(pairs(p+.74,q-.74,8)):
            slab(k.g,'314555' if i%2 else '34495c',u,right,t,r-.058,
                 lambda x: h-.12+(x-u)*.18)
            slab(k.s,'9aa3a6',u,right,r-.058,r,lambda x:h-.12+(x-u)*.18)
        box(k,'727d7c',right-.12,right,p+.74,q-.74,h-.25,h-.13+(right-u)*.18)


def roof_detail(k):
    roof_house(k,-33.2,-16.8,1.7,18.3,23,3)
    roof_house(k,20,33.4,-7.7,11.2,25.6,3)
    roof_house(k,33.4,41.8,-7.7,11.2,25.6,2)
    box(k,'d3cabb',-28,22.6,-20,-11.4,17,20.6)
    box(k,'aaa9a4',22.6,33.4,-18,-8.4,18,20.45)
    box(k,'94a4a4',27,30,-16,-13.4,20.45,21.75)
    for x,z in ((-26,-17),(-24.4,-17),(-22.8,-17),(9,-14),(11,-17),
                (13,-14),(15,-17.5),(18,-15)):
        box(k,'b9bfbc',x,x+1.1,z,z+1.2,20.6,21.62)
        slab(k.s,'586160',x+.08,x+1.02,z+.12,z+1.08,21.64)
    for a,b,p,q in ((-41,-30.2,-9.6,-4.6),(38.6,42.4,15,20.2)):
        for u,v in pairs(a,b,7):
            slab(k.g,'56686b',u,v-.052,p,q,lambda x:roof(x)+.076)
    # The six lanterns are separated from the service enclosures.
    for x,z,w in ((-10,14.4,2.3),(-5.6,15.6,1.6),(-5.6,13.1,1.6),
                  (0,14.2,1.4),(1.5,20,1.1),(7.5,17,1.1)):
        h = roof(x)+.38
        box(k,'aaaea9',x-w,x+w,z-w*.65,z+w*.65,h-.95,h)
        for u,v in pairs(x-w+.1,x+w-.1,3):
            slab(k.g,'74888a',u,v-.052,z-w*.65+.1,z+w*.65-.1,h+.02)
    # Low glass windbreak on the lakeside terrace.
    for a,b in pairs(-22,20,26):
        z = -22
        strip(k.g,'80a1a0',-1,22,a,b,roof,lambda x:roof(x)+1.08)
        box(k,'738382',a-.04,a+.04,z-.045,z+.045,roof(a)-.08,roof(a)+1.14)
        strip(k.s,STEEL,-1,22.04,a,b,lambda x:roof(x)+1.08,lambda x:roof(x)+1.15)


def build(dest):
    k = Kit('Sejong Library',21,light=(.91,.72,.45))
    k.soft = Finish('Lobby glow',.22,.26,(.31,.208,.102))
    k.shade = Finish('Shaded glazing glow',.23,.28,(.053,.059,.048))
    k.hall = Finish('Reading room glow',.23,.28,(.189,.196,.132))
    k.cool = Finish('Upper glazing glow',.23,.28,(.132,.166,.143))
    k.cove = Finish('Cove glow',.17,.22,(.92,.93,.79))
    envelope(k)
    for s in (1,-1):
        curtain(k,s)
        lobby(k,s)
        returns(k,s)
    garden(k)
    roof_detail(k)
    lawn(k)
    for material in (k.s,k.g,k.l,k.soft,k.shade,k.hall,k.cool,k.cove):
        material.build()
    bpy.ops.export_scene.gltf(filepath=str(dest), export_format='GLB', export_yup=True,
                             export_texcoords=False, export_vertex_color='ACTIVE',
                             export_animations=False)


if __name__ == '__main__':
    target = Path(__file__).resolve().parents[2]/'public/models/heroes/lib-national-sejong.glb'
    if '--' in sys.argv:
        target = Path(sys.argv[sys.argv.index('--')+1]).resolve()
    build(target)
