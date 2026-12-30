"""The operating Wonju Station (2021 building), south entrance and bus plaza.

Regenerate with node scripts/gen-station-city-wonju.mjs. For a model and
one unregistered regional row, append -- raw.glb single-site.json to the
Blender command. This file never edits a shared list of landmarks.

The footprint, quadratic roof line and plaza bays follow yj-yu's first
model. Public visual references (view only, no pixels or fonts embedded):
https://commons.wikimedia.org/wiki/File:20210424_원주역.jpg
https://commons.wikimedia.org/wiki/File:Wonju_Station,_202312.jpg
https://commons.wikimedia.org/wiki/File:231226_원주역_정면.jpg
https://commons.wikimedia.org/wiki/File:231226_원주역_후면.jpg
https://commons.wikimedia.org/wiki/File:Q545473_Wonju_A01.jpg
Esri World Imagery 18/101745/224221 and 18/101745/224222.
Glass reflections, frame spacing, paving, lighting and dimensions are
estimates. Keep the tracks, platform canopies and moving gates in the
existing rail system. +Z faces the street. Distances are local metres.
"""
import json
from math import atan2, cos, exp, hypot, pi, sin
from pathlib import Path
import sys

import bpy
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_ktx_station import Kit, tint

ID = 'station-city-wonju'
ROOT = Path(__file__).resolve().parents[2]
CATALOG = ROOT/'scripts/regional-landmarks/gangwon/wonju.json'
K = Kit('Wonju', seed=2021, rough=.58, metal=.06)
UP, DOWN, FRONT, BACK = (0,1,0), (0,-1,0), (0,0,1), (0,0,-1)
SILVER, PIPE, BEIGE = 'aab0b1', 'e5e6e2', 'b4a896'
STEEL, INK, STONE, SHADOW = '63717a', '212631', 'c3c2b9', '535955'
COPPER, CLAY, SEAM = '9f502e', 'b05b32', '733822'
BRONZE = ('4b4138','52463a','423c36','473c30','503f33')
coll, view, plat = [], [], []
# The two moving door pairs open onto this one shared sill.
DOOR, LIP, DECK = -2.86, 16.40, .123


def obstacle(a,b,v,w,h,low=None,seen=True):
    if seen:
        view.append(len(coll))
    row = [round(x,4) for x in (a,b,v,w,h)]
    coll.append(row if low is None else row+[None,round(low,4)])


def polygon(points, h):
    view.append(len(coll))
    coll.append({'pts': [[round(x,4),round(z,4)] for x,z in points], 'h': h})


def split(a,b,n):
    for i in range(n):
        yield a+i*(b-a)/n, a+(i+1)*(b-a)/n


def rectangle(a,b,v,w):
    return [(a,v),(b,v),(b,w),(a,w)]


def pane(a,b,lo,hi,v,color,light=None,normal=FRONT):
    if isinstance(color,tuple):
        color=[color[0],color[0],color[1],color[1]]
    K.face([(a,lo,v),(b,lo,v),(b,hi,v),(a,hi,v)],color,normal)
    if light:
        wash(light)


def flat(a,b,v,w,y,color,light=None,under=False):
    K.face([(a,y,v),(b,y,v),(b,y,w),(a,y,w)],color,DOWN if under else UP)
    if light:
        wash(light)


def wall(a,b,lo,hi,v,w,col,light=None,normal=FRONT):
    if isinstance(col,tuple):
        col=[col[0],col[0],col[1],col[1]]
    K.face([(a,lo,v),(b,lo,w),(b,hi,w),(a,hi,v)],col,normal)
    if light:
        wash(light)


def arc(x, data):
    answer=0
    for i,(a,h) in enumerate(data):
        for j,(b,_) in enumerate(data):
            if j!=i:
                h *= (x-b)/(a-b)
        answer+=h
    return answer


def front(x):
    return arc(x,((-37.3,10.4),(-3.6,16.7),(39.,12.7)))


def back(x):
    return arc(x,((-37.3,-14.9),(-2.7,-10.9),(39.,-12.9)))


def roof():
    # A shallow folded edge with a shadow line, skylight seams and a
    # deeper opening over the front. Absolutely no second roof at the doors.
    for i,(a,b) in enumerate(split(-37.3,39,32)):
        t,u=back(a),back(b)
        v,w=front(a),front(b)
        def across(y,z,r):
            return [(a,y,z),(b,y,r)]
        p,q=across(12.30,t,u),across(13.20,v,w)
        K.face(p+q[::-1],K.rng.choice(('8999a6','88a0af','94a3ae','97a7b0')),UP)
        K.face([(a,12.35,t),(a+.09,12.35,t),(a+.09,13.25,v),(a,13.25,v)],'bcc4c5',UP)
        K.face(q+across(11.85,v-1.10,w-1.10)[::-1],
               ['b8b7b0','bbbcb5','8d8d87','8d8d87'],FRONT)
        wall(a,b,13.12,13.26,v+.06,w+.06,'d2cec1','fascia')
        wall(a,b,11.64,11.86,v-1.08,w-1.08,'242d31')
        K.face(across(11.71,v-1.12,w-1.12)+across(11.71,v-4.08,w-4.08)[::-1],
               '55544f',DOWN)
        wash('strip' if i%3==1 else 'fascia')
        wall(a,b,11.14,12.31,t,u,'a7a59f',normal=BACK)
        K.face(across(11.17,t,u)+across(11.17,t+.83,u+.83)[::-1],SHADOW,DOWN)
    for x,k in ((-37.3,-1),(39,1)):
        v,w=front(x),back(x)
        K.face([(x,12.3,w),(x,13.2,v),(x,11.85,v-1.1),(x,11.14,w)],
               'a5a9a8',(k,0,0))
    for x in (-24,24):
        z=back(x)+3.4
        K.box(x-1.3,x+1.3,12.30,12.62,z,z+1.95,STEEL)
        for i in range(5):
            flat(x-1.15,x+1.15,z+.19+i*.38,z+.29+i*.38,12.636,'9aa8b3')


def main_hall():
    # The lightest reflected strip reads as a long row of luminaires at
    # dusk. The curved steel cornice remains uninterrupted above the bays.
    for i,(a,b) in enumerate(split(-35.2,36.8,36)):
        v,w=front(a)-3.6,front(b)-3.6
        col=K.rng.choice(BRONZE)
        if i in (0,1,2,7,8):
            wall(a,b,-4,11.82,v,w,BEIGE)
            for k in range(1,5):
                h=k*2.27
                wall(a,b,h,h+.035,v+.014,w+.014,'76685c')
            continue
        wall(a,b,-4,.28,v,w,('665b50','877b71'))
        wall(a,b,.28,7.60,v,w,(tint(col,.46),col),'hall' if i%3 else 'high')
        wall(a,b,7.60,11.81,v,w,('252932','343634'),'high' if i%5 else 'darkroom')
        for h in (.33,3.65,7.55,10.72,11.5):
            wall(a,b,h,h+.055,v+.035,w+.035,'857e73' if h<10 else '3a4247')
        pane(a-.04,a+.04,.25,11.84,v+.064,'8f8d86')
    # Narrow bronze rails a little proud of the upper floor's glazing.
    for a,b in split(-35.2,36.8,12):
        K.beam((a,10.78,front(a)-3.54),(b,10.78,front(b)-3.54),.07,.084,
               '8f8a82',ends=False)
    # Rear glazing and exterior metalwork seen from the train.
    for i,(a,b) in enumerate(split(-35.2,36.8,30)):
        v,w=back(a)+.11,back(b)+.11
        wall(a,b,-4,6.98,v,w,('70442e','9d512f'),normal=BACK)
        wall(a,b,6.98,11.24,v,w,('343f43','5b666a'),
             'track' if i%7!=1 else 'high',BACK)
        pane(a-.055,a+.055,6.94,11.15,v-.051,'868a8c',normal=BACK)
        for h in (7.27,9.93):
            wall(a,b,h,h+.067,v-.04,w-.04,SILVER,normal=BACK)
        if i%4==0:
            K.beam((a,7.12,v-.107),(b,10.95,w-.107),.116,.115,'aab0b1',ends=False)
            K.beam((b,7.12,w-.131),(a,10.95,v-.131),.116,.115,'81888f',ends=False)
    for x,k in ((-35.2,-1),(36.8,1)):
        a,b=back(x)+.06,front(x)-3.58
        K.face([(x,-4,a),(x,-4,b),(x,11.65,b),(x,11.17,a)],BEIGE,(k,0,0))
        for j in range(6):
            h=1.2+j*1.68
            K.face([(x+k*.03,h,a),(x+k*.03,h,b),(x+k*.03,h+.043,b),(x+k*.03,h+.043,a)],
                   '837c74',(k,0,0))
    polygon([(-35.2,-14.47),(-21.7,-12.31),(-3,-10.88),(15,-11.04),
             (36.8,-12.70),(36.8,9.44),(31.02,10.68),(31.02,13.70),
             (25,14.63),(17.1,15.45),(7.04,16.05),(7.04,13.75),
             (-12.76,13.75),(-13.07,13.75),(-13.07,12.18),
             (-18.03,11.52),(-18.03,14.47),(-24,13.33),(-28.9,11.88),
             (-28.9,9.27),(-35.2,7.55)],13.20)


def fins():
    # Fan-shaped glazing. The four light bars and the diagonal white ribs
    # follow each individual curved plane. Window strips leave room for the
    # real sliding doors under the middle bays.
    specs=[(-28.6,9.7,5.2,6.95,0),(-17.9,11.47,5.86,7.87,4.62),
           (-6.9,11.85,6.46,8.75,4.62),(7.14,10.45,6.52,9.27,0),
           (17.15,13.1,6.45,9.54,0)]
    for j,(x0,w,y0,y1,cut) in enumerate(specs):
        def point(u,y,off=0):
            x=x0+u+.385*y
            return (x,y,front(x)-.897-.196*y+off)
        def ridge(u):
            p=max(0,(u-w+1.28)/1.28)
            return y0+(y1-y0)*u/w-1.11*p*p*p
        low=max(.10,cut)
        cols=9 if j!=4 else 10
        for i,(a,b) in enumerate(split(0,w,cols)):
            h,t=ridge(a),ridge(b)
            col=K.rng.choice(BRONZE)
            for v,u,p,q,light in ((low,low,low+(h-low)*.51,low+(t-low)*.51,'darkroom'),
                   (low+(h-low)*.51,low+(t-low)*.51,h,t,'hall')):
                K.face([point(a,v),point(b,u),point(b,q),point(a,p)],
                       ['28221f','2c2822',tint(col,1.17),tint(col,1.18)],FRONT)
                wash(light)
                # Recessed head rail, visible around the sloping front at
                # pedestrian level. Reflected light picks out each floor.
                if not cut and light=='darkroom':
                    for y in (.90,1.50,2.63):
                        t=y+.26
                        l,r=a+.071,b-.071
                        off=.048
                        K.face([point(l,y,off),point(r,t,off),point(r,t+.046,off),
                                point(l,y+.046,off)],'61594c',FRONT)
                        wash('side')
            if not cut:
                K.face([point(a,-3),point(b,-3),point(b,.1),point(a,.1)],
                       '4e4840',FRONT)
            if i:
                h=ridge(a)
                K.face([point(a-.032,low,.081),point(a+.032,low,.081),
                        point(a+.032,h-.14,.081),point(a-.032,h-.14,.081)],SILVER,FRONT)
                if not cut:
                    cap=h-.65-(1 if i%3 else .37)
                    K.face([point(a-.05,low,.09),point(a+.05,low,.09),
                            point(a+.05,cap,.09),point(a-.05,cap,.09)],PIPE,FRONT)
            for y in ((5.15,) if cut else (1.23,1.86,4.24,4.98)):
                K.face([point(a,y,.116),point(b,y,.116),point(b,y+.066,.116),
                        point(a,y+.066,.116)],PIPE,FRONT)
        # Radius at the projecting right-hand corner, stocky perimeter pipes.
        frame=[(0,low),(0,y0-.31),(.16,y0-.074),(.55,y0+.057),
               (w-1.20,ridge(w-1.2)),(w-.69,y1-.17),(w-.19,y1-.57),
               (w,y1-1.11),(w,low)]
        for (u,y),(v,h) in zip(frame,frame[1:]):
            K.beam(point(u,y,.125),point(v,h,.125),.15,.15,
                   PIPE if v<w-.1 else 'ccd2ce',ends=False)
        for u,d in ((0,-1),(w,1)):
            a,b=point(u,low),point(u,ridge(u))
            K.face([a,b,(b[0],b[1],front(b[0])-3.6),(a[0],a[1],front(a[0])-3.6)],
                   '433e39',(d,0,0))
        for u in (1.52,w*.68):
            a=point(u,ridge(u)-.47)
            K.beam(a,(a[0],a[1]+.22,front(a[0])-3.59),.09,.12,'bcbab8',ends=False)


def nameboard():
    # Stroke lettering observed on the east end in 2021 and at dusk in 2023.
    # Hand-drawn Roman and Hangul runs. No logo decal or runtime text plane.
    def stroke(path,size,x,y,z,weight):
        for (u,v),(p,q) in zip(path,path[1:]):
            a,b=weight*(p-u)/(2*hypot(p-u,q-v)),weight*(q-v)/(2*hypot(p-u,q-v))
            K.face([(x+i*size,y+j*size,z) for i,j in
                    ((u-a-b,v-b+a),(u-a+b,v-b-a),(p+a+b,q+b-a),(p+a-b,q+b+a))],
                   'f2f1ea',FRONT,True)
    def ring(x,y,r,n=14):
        return [(x+r*cos(i*2*pi/n),y+r*sin(i*2*pi/n)) for i in range(n+1)]
    ko=[
        [ring(.31,.79,.157),[(.045,.54),(.59,.54)],[(.29,.54),(.29,.336)],
         [(.49,.38),(.78,.38)],[(.78,.95),(.78,.285)],[(.18,.19),(.18,.04),(.84,.04)]],
        [[(.17,.90),(.83,.90)],[(.51,.90),(.43,.68),(.13,.50)],[(.49,.73),(.85,.5)],
         [(.055,.337),(.951,.337)],[(.5,.337),(.5,.03)]],
        [ring(.265,.72,.204),[(.784,.95),(.784,.415)],[(.567,.821),(.784,.821)],
         [(.566,.58),(.784,.58)],[(.163,.29),(.784,.29),(.784,.016)]]]
    glyphs={
        'W':[[(0,1),(.19,.02),(.43,.66),(.66,.02),(.85,1)]],
        'o':[ring(.32,.33,.29,9)],
        'n':[[[.057,0],[.057,.62]],[(.057,.45),(.36,.63),(.56,.51),(.56,.012)]],
        'j':[[[.39,.61],[.39,-.19],[.19,-.30],[.07,-.246]],[(.39,.95),(.39,.896)]],
        'u':[[[.03,.62],[.03,.13],[.23,.01],[.53,.17],[.53,.62]],[(.53,.34),(.53,0)]],
        'S':[[[.56,.89],[.4,1],[.1,.9],[.065,.655],[.56,.37],[.55,.13],[.277,.007],[.03,.134]]],
        't':[[[.262,.874],[.262,.102],[.38,.024],[.54,.059]],[(.055,.604),(.51,.604)]],
        'a':[ring(.3,.303,.267,9),[(.58,.628),(.58,.008)]],
        'i':[[(.2,.606),(.2,.008)],[(.2,.903),(.2,.946)]],
    }
    x=23.22
    with K.at(x,front(x)-3.17,atan2(front(x-1)-front(x+1),2)):
        for y in (9.55,10.05,11.26):
            K.box(-2.84,2.84,y-.04,y+.04,-.21,.024,STEEL)
        for i,glyph in enumerate(ko):
            for line in glyph:
                stroke(line,1.64,-2.69+i*1.84,9.984,.125,.121)
        u=-2.46
        for letter in 'Wonju Station':
            if letter==' ':
                u+=.245
                continue
            for line in glyphs[letter]:
                stroke(line,.544,u,9.19,.124,.108)
            u+=.544*({'W':1.02,'i':.42,'j':.59}.get(letter,.758))


def annexe():
    # Red service wing seen behind the station sign and from the platform.
    X=50
    a,b=36.8,X
    K.box(a,b,-4.05,12.6,-9.4,3.60,COPPER,'wbt')
    flat(a,b,-9.4,3.60,12.63,'83827c')
    for x in (a,b-.14):
        K.box(x,x+.14,12.5,12.77,-9.4,3.63,'aaa698')
    for z in (-9.48,3.60):
        K.box(a,b,12.5,12.77,z,z+.087,'aaa698')
    for i in range(22):
        y=.26+.55*i
        pane(a,b,y,y+.029,3.631,SEAM)
        K.face([(X+.026,y,-9.4),(X+.026,y,3.61),(X+.026,y+.026,3.61),
                (X+.026,y+.026,-9.4)],SEAM,(1,0,0))
    for i in range(1,9):
        x=a+(b-a)*i/9
        pane(x-.014,x+.014,-1,12.55,3.648,'864126')
    pane(40.7,43.38,7.1,8.46,3.654,'c9b29e')
    for a,b in split(40.8,43.28,3):
        pane(a,b-.065,7.18,8.338,3.681,(INK,STEEL),'side')
    for a,b in split(37.22,49.52,5):
        pane(a+.49,b-.49,4.57,5.86,-9.451,('273237','5e655e'),'lit',BACK)
    # Steel racks, a shallow shelter and visible return to the glass wall.
    K.box(38.3,49.1,5.87,6.02,3.66,5.77,'4c443a','nb')
    flat(38.3,49.1,3.66,5.77,5.868,'6c625a','red',True)
    for x in (38.53,43.52,48.87):
        K.post(x,5.48,.072,-1.3,5.93,STEEL,6,False)
        obstacle(x-.081,x+.081,5.395,5.565,5.94)
        K.beam((x,5.09,5.48),(x,5.88,4.79),.073,.073,'62666c',ends=False)
    obstacle(36.8,50,-9.4,3.65,12.77)
    obstacle(38.3,49.1,3.66,5.77,6.02,5.86)
    # A continuous high ribbon on the existing link, kept off the rail bed.
    a,b=-4.8,4.2
    K.box(a,b,-4,11.63,-29.4,-10.8,'974d34','stb')
    for x,k in ((a,-1),(b,1)):
        with K.at(x,0,k*pi/2):
            l,r=sorted([k*11.06,k*29.32])
            for p,q in split(l,r,9):
                pane(p,q,7.17,10.97,.035,('34454b','839092'),'link')
                pane(p,p+.077,7.16,11.10,.079,'aea89d')
                pane(p,q,9.69,9.78,.084,'939294')
                if k==1:
                    pane(p+.44,q-.44,3.76,4.92,.029,('363634',INK),'side')
            K.beam((l,11.09,.08),(r,11.09,.08),.16,.195,'afb4a9',ends=False)
    K.box(-5.08,4.53,11.6,12,-29.75,-11,'abaeab')
    K.box(-3.6,3.0,12,12.25,-28.5,-22,'565f62')
    for z in (-27.7,-26.3,-24.9,-23.5):
        flat(-3.3,2.7,z,z+.8,12.267,'687980')
    obstacle(-4.8,4.2,-29.4,-10.8,12)


def apron(a,b,v,w,h1,h2,h3,h4):
    # Match the game's surface query with two explicit planes per paving
    # panel. Their gradients work for local coordinates because ry stays 0.
    p=[(a,h1,v),(b,h2,v),(b,h3,w),(a,h4,w)]
    for indices in ((0,1,2),(2,3,0)):
        A,B,C=[p[i] for i in indices]
        dx=(B[1]-A[1])/(B[0]-A[0])
        dz=(C[1]-B[1])/(C[2]-B[2])
        datum=round(A[1]-A[0]*dx-A[2]*dz,9)
        plat.append({'pts':[[x,z] for x,y,z in (A,B,C)],
                     'slope':[datum,round(dz,10),0,round(dx,10),0]})
        K.face([A,B,C],'bdaea0' if v>18 else STONE,UP)
        base,top=SWATCH['paving']
        for vertex,idx in zip(K.matte.faces[-1],reversed(indices),strict=True):
            x,y,z=p[idx]
            UV[vertex]=((base+1.5+25*(x+14.34)/14.52)/N,(top+1.5+29*(z-13.40)/8.60)/N)
    if w==22:
        K.face([(a,-.5,w),(b,-.5,w),p[2],p[3]],'918579',FRONT)
    for index in (0,1):
        x=[a,b][index]
        if x in (-14.34,.18):
            K.face([(x,-.5,v),(x,-.5,w),p[3-index],p[index]],'a59c90',
                   (1 if index else -1,0,0))


def entrance():
    # Two public lanes share a level threshold behind the sliding leaves.
    # The rail module owns all moving door parts and wayfinding.
    for i,(a,b) in enumerate(split(-12.64,6.97,15)):
        pane(a,b,-1.25,.29,13.715,STEEL)
        pane(a,b,.29,3.31,13.72,('3a342e','655449'),'entry' if i<10 else 'darkroom')
        pane(a,b,3.31,4.52,13.72,('292829','504d42'),'high')
        K.box(a-.035,a+.035,.26,4.55,13.721,13.792,SILVER,'ntb')
    pane(-12.64,6.97,3.25,3.36,13.816,SILVER)
    # The 20.6 m live vestibule has end posts at -12.83 and +7.11.
    for x in (-12.85,7.09):
        K.box(x-.224,x+.224,-1.68,4.59,13.2,17.76,'b6b7ac','bt')
        pane(x-.14,x+.14,.49,4.44,17.801,'858781','rib')
        obstacle(x-(.42 if x>0 else .27),x+(.43 if x<0 else .27),
                 13.20,18.02,4.57)
    K.box(-13.42,7.72,4.48,4.81,12.37,18.67,'b8b4ab','nb')
    flat(-13.41,7.71,12.37,18.67,4.47,'747370','shelter',True)
    K.box(-13.45,7.74,4.81,4.91,12.4,18.73,'ced1cc','n')
    pane(-13.38,7.68,4.53,4.61,18.695,'535b5b')
    obstacle(-13.45,7.74,12.37,18.73,4.91,4.46)
    for i in range(9):
        x=-12.36+2.33*i
        K.box(x-.031,x+.031,4.44,4.49,13.41,18.65,'787c77','tns')
        K.box(x-.35,x+.35,4.40,4.43,18.33,18.44,'fff4e5','nsewt',True)
    # The step-free approach dissolves into two different slopes at the
    # western edge. Extend the apron under both doors and the tactile path.
    apron(-12.20,.18,13.4,19.95,DECK,DECK,DECK,DECK)
    apron(-12.20,.18,19.95,22.,DECK,DECK,.109,-.030)
    apron(-14.34,-12.2,13.4,19.95,-.055,DECK,DECK,-.055)
    apron(-14.34,-12.2,19.95,22.,-.055,DECK,-.030,-.055)
    for x in (-11.70,-10.32,-8.20,-6.78,-5.43,-3.86,-1.73,-.40):
        flat(x,x+.019,13.92,19.94,DECK+.006,'918678')
    for v in (14.15,15.61,16.98,18.35,19.72):
        flat(-12.07,.14,v,v+.019,DECK+.007,'847a6b')

    # Glass balustrade bands behind the movable leaves. Lighting and sill
    # detail give the aperture depth even before the rail module has loaded.
    for centre in (DOOR,DOOR-6.4):
        for x in (centre-1.43,centre+1.43):
            K.box(x-.04,x+.04,.15,3.36,13.76,13.96,'807b72','ntb')
            pane(x-.065,x+.065,.32,3.28,13.97,'aaaca4','rib')
        for y in (1.06,1.14,1.34):
            pane(centre-1.40,centre+1.40,y,y+.048,13.884,'d8d1bc','side')
        K.box(centre-1.57,centre+1.57,3.18,3.31,13.82,14.31,STEEL,'nt')
        flat(centre-1.37,centre+1.37,14.01,14.25,3.176,'f3eee3','strip',True)
        # The rail runtime supplies the first 3.43 m of guidance. Extend it
        # across the landing and put the warnings on the actual apron grade.
        def tile(a,b,v,w,col,lift):
            def p(x,z):
                t=max(0,(z-19.95)/2.05)
                u=(x+12.20)/12.38
                return (x,DECK-.014*t-.139*max(0,t-u)+lift,z)
            K.face([p(a,v),p(b,v),p(b,w),p(a,w)],col,UP)
        for j in range(3):
            z=19.84+j*.274
            tile(centre-.174,centre+.174,z,z+.262,'d7a449',.010)
            for q in (-.11,0,.11):
                tile(centre+q-.021,centre+q+.021,z+.023,z+.237,'ebc462',.015)
        for i in range(5):
            x=centre+(i-2)*.268
            tile(x-.126,x+.126,20.670,20.934,'dbac46',.010)
            for j in range(3):
                for k in range(3):
                    p=x+.076*(j-1)
                    z=20.802+.076*(k-1)
                    tile(p-.023,p+.023,z-.023,z+.023,'efc968',.015)
    # Parallel struts and interior lighting at the exposed ends of the
    # canopy, where the exterior roof meets the glass vestibule.
    for x in (-12.514,6.768):
        K.box(x-.071,x+.071,4.13,4.44,13.73,17.74,'898882','tns')
        for z in (14.01,14.72,15.43,16.14,16.85,17.56):
            K.box(x-.089,x+.089,.33,4.2,z,z+.079,'a29f98','tb')
        for y in (.37,1.12,3.31):
            K.box(x-.093,x+.093,y,y+.081,13.8,17.67,'c1beb4','ns')

def shelters():
    # Split the pedestrian canopy around a slightly higher central spine.
    # Tapered fascia, clerestory and narrow strips light the way to the door.
    def post(x,z,h,r):
        K.post(x,z,r,-1.26,h,PIPE,8,False)
        obstacle(x-r,x+r,z-r,z+r,h)
    for i in range(9):
        z=18.69+i*4.9
        y=4.67+max(0,z+2.42-25.4)*.066
        for a,b in ((-5.13,-.72),(1.05,5.23)):
            K.box(a,b,y,y+.18,z,z+4.80,'8e999a','b',top='8eaaaf')
            flat(a,b,z,z+4.8,y,'b4c7c8','bay',True)
            for x in (a+.14,b-.14):
                K.box(x-.066,x+.066,y-.115,y+.021,z,z+4.89,'939f9e','nts')
        K.box(-.72,1.05,y-.09,y+.41,z,z+4.9,SILVER,'b',top='b5c3c9')
        flat(-.72,1.05,z,z+4.9,y-.10,'888f8e','strip',True)
        K.box(-.67,1.,y+.415,y+.452,z+1.12,z+3.88,'a0b4b9')
        K.box(-5.17,5.27,y-.18,y-.04,z+.121,z+.25,STEEL,'t')
        if i%2==0:
            for x in (-4.63,4.69):
                post(x,z+2.09,y-.17,.147)
                K.post(x,z+2.09,.209,y-.36,y-.14,STEEL,8)
            K.box(-5.10,5.16,y-.23,y,z+1.98,z+2.23,SILVER,'we')
            for x in (-2.81,2.85):
                K.box(x-.54,x+.54,y-.255,y-.24,z+1.99,z+2.21,'f2f5ed','nsewt',True)
        obstacle(-5.17,5.27,z,z+4.9,y+.452,y-.255)
    # Four separate boarding islands, each open on both sides of the walk.
    # The rear bus bays rise above the station. Steel tubes reach down into
    # either terrain, including the unstreamed overview west of the door.
    for i,z in enumerate((29.4,38.9,48.8,59.6)):
        y=3.997+max(0,z-26)*.064
        for a,b,n in ((-50,-5.60,6),(5.80,18,2)):
            u,v=z-1.51,z+1.51
            K.box(a,b,y,y+.193,u,v,STEEL,'b',top='90a8b1')
            for l,r in split(a,b,n):
                flat(l,r,u,v,y-.006,'a6b6b6','shelter',True)
                for x in (l+.09,(l+r)*.5):
                    flat(x,x+.043,u,v,y+.209,'cdd4d0')
                m=(l+r)*.5
                K.box(m-.395,m+.395,y-.045,y-.034,v-.59,v-.34,'f2f2df','nsewt',True)
            K.box(a,b,y-.19,y+.02,z-.106,z+.106,PIPE,'we')
            for j in range(n+1):
                x=a+.60+(b-a-1.2)*j/n
                post(x,z,y-.115,.126)
                K.box(x-.078,x+.078,y-.19,y-.083,u+.066,v-.066,SILVER,'t')
                if j==n or j==0:
                    for k in (-1,1):
                        K.beam((x,y-.65,z),(x,y-.14,z+k*.76),.077,.075,SILVER,ends=False)
            for q in (u,v-.018):
                pane(a,b,y+.018,y+.116,q+.029,'d4d5ce','side')
            obstacle(a,b,u,v,y+.21,y-.208)

# A single 8-bit UV channel addresses an original, small emission atlas.
# The uncovered part of the last column carries opaque light sources.
N = 128
UV = {}
SWATCH = {key: (i % 4 * 28, i // 4 * 32) for i, key in enumerate((
    'hall', 'high', 'darkroom', 'side',
    'entry', 'fascia', 'shelter', 'strip',
    'paving', 'bay', 'red', 'dark',
    'track', 'link', 'lit', 'rib'))}


def shade(name, u, v):
    def bar(x, radius):
        return exp(-(x/radius)**2)
    def light(w, blue=0):
        return w+blue*.55, .953*w+blue*.79, .79*w+blue
    def reflected(base,roof):
        # Long reflected lamps slope across the bronze faces.
        w = base+roof*v+39*bar(v-.44-u*.037,.041)
        w += 80*bar(v-.81+u*.055,.059)+30*bar(v-.71+u*.06,.018)
        if base>85:
            w+=47*bar(v-.72,.27)+29*bar(v-.23,.18)
        return light(w*(.90+.10*bar(u-.50,.375)),7+9*v)
    if name=='dark':
        return (0,0,0)
    if name in ('hall','high','darkroom'):
        return reflected(*{'hall':(98,60),'high':(70,47),'darkroom':(53,23)}[name])
    if name=='side':
        return light(16+15*v,7+20*bar(v-.406,.072))
    if name=='entry':
        return light((107+64*v+74*bar(v-.78,.077))*(.86+.14*bar(u-.5,.37)),11)
    if name=='fascia':
        return light(30*bar(v/.56,.94),14)
    if name in ('shelter','bay'):
        w=18+24*v+86*bar(u-.5,.27)*bar(v-.5,.39)
        return light(w*(.84 if name=='bay' else 1.),15+9*v)
    if name=='strip':
        return light(55+142*bar(u-.50,.33)*bar(v-.5,.38),22)
    if name=='paving':
        w=max(bar(u-x,.165) for x in (.249,.751))
        return light(28+98*w*(1-.75*v),6+4*v)
    if name=='red':
        return (14+20*v,10+6*v,6)
    if name in ('link','track'):
        return light((62 if name=='link' else 99)+60*v+74*bar(v-.78,.05),5)
    if name=='lit':
        return light(136+64*bar(v-.65,.148),13)
    return light(29+45*bar(v-.54,.31),5)

def wash(name):
    a,b=SWATCH[name]
    for i,(u,v) in zip(K.matte.faces[-1],((0,0),(1,0),(1,1),(0,1)),strict=True):
        UV[i]=((a+1.5+25*u)/N,(b+1.5+29*v)/N)


def illuminance():
    pixels=[(0,0,0)]*(N*N)
    for name,(a,b) in SWATCH.items():
        for z in range(32):
            for x in range(28):
                u=min(1,max(0,(x-1)/25))
                v=min(1,max(0,(z-1)/29))
                pixels[(z+b)*N+x+a]=shade(name,u,v)
    for z in range(N):
        for x in range(116,N):
            pixels[z*N+x]=(247,243,222)
    return pixels


def finish(mat):
    nodes=mat.node_tree.nodes
    link=mat.node_tree.links.new
    data=bpy.data.images.new('Evening',width=N,height=N,alpha=False)
    data.colorspace_settings.name='sRGB'
    data.pixels.foreach_set([min(255,round(q))/255 for rgb in illuminance() for q in (*rgb,255)])
    data.update()
    data.pack()
    tex=nodes.new('ShaderNodeTexImage')
    tex.image=data
    tex.interpolation='Linear'
    tex.extension='EXTEND'
    shader=nodes.get('Principled BSDF')
    link(tex.outputs['Color'],shader.inputs['Emission Color'])
    shader.inputs['Emission Strength'].default_value=1


def export(target):
    shell=K.matte
    n=len(shell.vertices)
    uv=[UV.get(i,(.766,.625)) for i in range(n)]
    shell.vertices.extend(K.lamp.vertices)
    shell.faces.extend(tuple(i+n for i in f) for f in K.lamp.faces)
    shell.colors.extend(K.lamp.colors)
    uv.extend([(.946,.5)]*len(K.lamp.vertices))
    finish(shell.mat)
    shell.name='Model glow'
    shell.build()
    mesh=bpy.data.objects[shell.name].data
    mesh.uv_layers.new(name='Lighting').data.foreach_set('uv',[
        x for loop in mesh.loops for x in uv[loop.vertex_index]])
    bpy.ops.export_scene.gltf(filepath=str(target), export_format='GLB', export_yup=True,
                              export_vertex_color='ACTIVE', export_all_vertex_colors=False,
                              export_texcoords=True, export_extras=True, export_animations=False)
    # Keep neighbouring lit and dark swatches apart on the reduced mesh.
    with target.open('r+b') as f:
        f.seek(12)
        size=int.from_bytes(f.read(4),'little')
        assert f.read(4)==b'JSON'
        doc=json.loads(f.read(size))
        for sampler in doc['samplers']:
            sampler['minFilter']=sampler['magFilter']
        encoded=json.dumps(doc,separators=(',',':')).encode()
        assert len(encoded)<=size
        f.seek(20)
        f.write(encoded.ljust(size,b' '))




def site_row():
    row=next(r for r in json.loads(CATALOG.read_text(encoding='utf8'))['landmarks']
             if r['hero']['id']==ID)
    # Pre-tile approach height. There is no absolute lock on either DEM.
    row['demY']=147.172
    # The station builds the automatic doors. Keep their 3.06 m openings
    # clear and meet the permanent side posts with the three fixed panes.
    # viewWalls covers the whole facade, including the moving leaves.
    openings = (DOOR - 6.4, DOOR)
    panes = [[round(left, 4), round(right, 4), 15.91, 16.05, 3.18]
             for left, right in ((-12.42, openings[0] - 1.53),
                                 (openings[0] + 1.53, openings[1] - 1.53),
                                 (openings[1] + 1.53, 6.67))]
    row['meta'].update(coll=coll+panes,plat=plat,viewColl=view,walkSlope=1,
                       viewWalls=[[-12.56,6.84,15.91,16.13,.12,4.43]],
                       yOff=0,groundOffset=[DOOR,LIP,0])
    return row


if __name__=='__main__':
    opts=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
    out=Path(opts[0]).resolve() if opts else ROOT/'public/models/heroes'/(ID+'.glb')
    for section in (roof,main_hall,fins,nameboard,annexe,entrance,shelters):
        section()
        print(section.__name__,sum(len(f)-2 for f in K.matte.faces),'cumulative triangles')
    export(out)
    if len(opts)>1:
        Path(opts[1]).write_text(json.dumps(site_row(),ensure_ascii=False,indent=2)+'\n',encoding='utf8')
