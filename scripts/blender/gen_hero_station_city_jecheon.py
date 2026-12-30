"""Jecheon Station (station-city-jecheon), the 2020 building.

Blender -b --factory-startup --disable-autoexec -t 1 --python-exit-code 1
  -P scripts/blender/gen_hero_station_city_jecheon.py -- station.glb [site.json]

Visual references only, no image or operator logo in this model.
https://commons.wikimedia.org/wiki/File:제천역_역사.png (YanggoK, 2025-09-10)
https://commons.wikimedia.org/wiki/File:제천역.jpg (Kth696586, 2020-06-11)
https://commons.wikimedia.org/wiki/File:제천역_대합실.jpg (Kth696586, 2020-06-11)
https://commons.wikimedia.org/wiki/File:제천역_저상승강장.png (YanggoK, 2025-09-10)
https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/101917/224428

The original Chungbuk generator supplied the frame, roof plan and stepped
rear over the tracks. The east stairs, west plant opening, bent eave,
glass grid, sign offset and separate pavement covers follow the images.
Heights, fastenings, service equipment, side elevations, materials and
lighting are estimates. The three playable entrances are a game convention.
Their sliding leaves, tactile paving and signs belong to metro/rail-building.js.
"""
from copy import copy
from math import atan2, cos, hypot, sin
from pathlib import Path
import json
import sys
import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_ktx_station import Kit, letters, mix, tint
from gen_hero_jeju_dream_tower import Surface

ROOT = Path(__file__).resolve().parents[2]
ID = 'station-city-jecheon'
YAW = 2.741
C, S = cos(YAW), sin(YAW)
# Street is local +Z. X increases towards the sign.
DOOR, LIP, FLOOR = 12.4, 17, .41
LEFT, RIGHT = DOOR - 10.2, DOOR + 10.2
UP, DOWN, FACE = (0, 1, 0), (0, -1, 0), (0, 0, 1)
PEARL, BONE, STONE, SEAM = 'f1efea', 'dddcd5', 'a19e96', '929797'
STEEL, LIGHT, SHADOW, GASKET = '81949d', 'c3cdcd', '384d56', '1d3039'
coll, plat = [], []


def offset(u, v):
    return [round(C*u+S*v, 6), round(C*v-S*u, 6)]


def material(name, rough, metal, glow=None):
    kit = copy(wall)
    kit.frame = wall.frame[:]
    kit.matte = Surface(name, rough, metal, glow)
    return kit


def span(a, b, n):
    return [a + (b-a)*i/n for i in range(n+1)]


def pairs(xs):
    return zip(xs, xs[1:])


def poly(pts, high, low=None):
    row = dict(pts=[[round(a, 4), round(b, 4)] for a, b in pts], h=round(high, 4))
    if low is not None:
        row['low'] = round(low, 4)
    coll.append(row)


def box(a, b, c, d, top, low=None):
    row = [round(t, 4) for t in (a, b, c, d, top)]
    if low is not None:
        row.extend([None, round(low, 4)])
    coll.append(row)


def face(k, a, b, y0, y1, z, color):
    k.face([(a,y0,z), (b,y0,z), (b,y1,z), (a,y1,z)], color, FACE)


def flat(k, a, b, c, d, y, color, out=UP):
    k.face([(a,y,c), (a,y,d), (b,y,d), (b,y,c)], color, out)


def ribbon(k, p, q, y, h, color, out):
    a, b = p
    x, z = q
    k.face([(a,y,b), (x,y,z), (x,h,z), (a,h,b)], color, out)


def apron():
    # One level landing under all sliding leaves. All four edges taper
    # into the ground in both streaming states. The rail module adds its
    # own thin finish and tactile strips about 35 mm above this surface.
    left, right, a, b = 1.55, 23.25, 10.9, 19.25
    def plane(pts, dx, dz, x, z, color):
        def y(u, v):
            return FLOOR+dx*(u-x)+dz*(v-z)
        wall.face([(u,y(u,v),v) for u,v in pts], color, UP)
        plat.append(dict(pts=[offset(*p) for p in pts],
                         slope=[round(y(0,0),7), round(dz*C-dx*S,8), 0, round(dx*C+dz*S,8)]))
    plane([(left,a),(right,a),(right,b),(left,b)], 0,0,0,0, 'afa79d')
    # A single slope on each side meets the central return at the mitres.
    across, ahead, fall = 16, 20, 2.56
    e, f = left-across, right+across
    end, back = b+ahead, a-across
    plane([(left,b),(right,b),(f,end),(e,end)], 0,-fall/ahead,0,b, 'b2aba1')
    plane([(left,a),(left,b),(e,end),(e,a)], fall/across,0,left,0,'aaa399')
    # The land falls towards the west wall. Fold this corner back into
    # the slope rather than leave an exposed rear edge beside the station.
    plane([(right,a),(f,back),(f,end),(right,b)], -fall/across,0,right,0,'aaa399')
    plane([(right,a),(right,back),(f,back)], 0,fall/across,0,a,'aaa399')
    # No slab over the taxi lane. Restrict the paving joints to the apron.
    for j in range(6):
        v = b+j*.83
        flat(wall, left-j*.68, right+j*.68, v-.012, v+.012, FLOOR+.008-j*.83*fall/ahead, '827b76')
    for u in span(left+.53,right-.53,10):
        wall.face([(x,FLOOR+.009-(v-b)*fall/ahead,v) for x,v in
                   [(u-.011,b),(u+.011,b),(u+.011,b+6.5),(u-.011,b+6.5)]], '948980', UP)


# Bent glass wall, nearly flush with the roof. Its west edge is slightly
# higher than the east edge. Both 2020 and 2025 photos show the fixings.
def edge(x):
    return 13.22 + 4.04*((x+.4)/30)**2


def glassline(x):
    return edge(x)-.5


def top(x):
    return 16.44 + .77*(x/30)**2 + .29*x/30


def roof_height(x, z):
    q = max(0, min(1, (edge(x)-z)/41))
    return top(x)-2.18*q + .16*q*q


def rear(x):
    return -25.4+(x+3.3)*.165


def roof():
    # Actual opening through the shell for the plant court. Do not put
    # coplanar white sheets in the bottom of the opening.
    def p(x, v, below=0):
        return (x,roof_height(x,v)-below,v)
    def cut(a,b,h=.84):
        wall.face([p(*a),p(*b),p(*b,h),p(*a,h)], PEARL, (b[1]-a[1],0,a[0]-b[0]))
    def sheet(pts):
        wall.face([p(*v) for v in pts], 'e7e7e2', UP)
        wall.face([p(*v,.84) for v in pts], 'bbbdb7', DOWN)
    def u(x,v):
        return x+max(0,edge(x)-v)*.084*max(0,(-3.3-x)/26.7)
    xs = span(-30,-3.3,10)[:-1]+span(-3.3,21.2,9)[:-1]+span(21.2,28.8,3)+[29.9]
    for i,(x,w) in enumerate(pairs(xs)):
        east = w<=-3.3+1e-6
        def zs(a):
            return [-13 if east else rear(a), -8.15, -4.55, 2, 8, edge(a)]
        for j,((a,b),(c,d)) in enumerate(zip(pairs(zs(x)),pairs(zs(w)))):
            if 21.199<x<28.79 and j==1:
                continue
            lo,hi = (u(x,a),a),(u(x,b),b)
            qa,qb = (u(w,c),c),(u(w,d),d)
            sheet([lo,hi,qb,qa])
            if i==0:
                cut(hi,lo)
            if i==len(xs)-2:
                cut(qa,qb)
            if j==0:
                cut(lo,qa)
            if j==4:
                cut(qb,hi)
                x0,w0=hi[0],qb[0]
                metal.face([p(x0,b+.021,.025),p(x0+.035,b+.021,.025),
                            p(x0+.035,b+.021,.77),p(x0,b+.021,.77)],'b5b4ae',FACE)
                metal.face([p(x0,b+.015,.79),p(w0,d+.015,.79),p(w0,d+.015,.84),
                            p(x0,b+.015,.84)], 'a9aaa5', FACE)
            if i and i<len(xs)-2:
                metal.face([p(lo[0]+f,a,-.027) for f in (-.037,.037)] +
                           [p(hi[0]+f,b,-.027) for f in (.037,-.037)], 'c0c7c4', UP)
    cut((-3.3,-13),(-3.3,-25.4))
    for a,b in pairs([(21.2,-8.15),(21.2,-4.55),(28.8,-4.55),(28.8,-8.15),(21.2,-8.15)]):
        cut(a,b,1.8)
    flat(wall,21.2,28.8,-8.15,-4.55,14.05,'555d5c')
    for a in (22.52,25,27.47):
        metal.box(a-.84,a+.84,14,15.82,-7.61,-5.34,'a8b0ae',top='cbd1cf')
        metal.post(a,-6.48,.68,15.81,15.87,SHADOW,10)
        for v in (-6.72,-6.48,-6.24):
            metal.box(a-.64,a+.64,15.87,15.93,v-.024,v+.024,STEEL)
    for x in (-27,0,28):
        metal.post(x,edge(x)-2,.029,top(x)-.3,17.95,LIGHT,6)


def curtain():
    # A front of 21 glass bays and two pale stone returns. Panels darken at
    # the base. Fine crossed seams, separate stand-offs and ceiling strips
    # retain the rhythm of the transparent wall without alpha sorting.
    xs = span(-27.8,27.8,21)
    def P(x,y,d=0):
        return (x,y,glassline(x)+d)
    def strip(k,x,w,y1,y2,d,tone):
        k.face([P(x,y1,d),P(w,y1,d),P(w,y2,d),P(x,y2,d)],tone,FACE)
    def line(x,w,y,h,d,tone):
        strip(metal,x,w,y,y+h,d,tone)
    def split(x,w):
        return sorted({x,w,*[u for u in (LEFT-.05,RIGHT+.05) if x<u<w]})
    levels = [-2.2,1.87,3.24,4.88,6.21,7.54,8.87,10.20,11.53,12.86,14.19,15.52]
    colors = ['27474b','425c5c','36565c','4c7375','57808a','628d96','799da8','7ba0af',
              '86aabb','7598ac','456779','89aeb9']
    for i,(x,w) in enumerate(pairs(xs)):
        cap = min(top(x),top(w))-.79
        k = 1 + .047*sin(i*2.34)-.064*cos(i*.61)
        for j,(a,b) in enumerate(pairs(levels+[cap])):
            if b-a<.02:
                continue
            for l,r in pairs(split(x,w) if j<3 else (x,w)):
                if j<3 and LEFT-.05<(l+r)/2<RIGHT+.05:
                    continue
                t = tint(colors[j], k+.026*sin(i*1.3+j))
                # The warm side light visible in the left bays of both
                # photographs fades towards the middle of the curved wall.
                def light_tint(u,v):
                    g=max(0,1-abs(u+21+.1*v)/6.9)+max(0,.46-abs(u+13+.05*v)/8.4)
                    q=max(0,1-abs(v-9.6)/8.3)
                    return mix(tint(t,.95+.051*sin(.55*u+.1*v)), 'e3b895', .71*g*q)
                finish = cool if j in (6,7,8,9) else panes
                if 1<=j<=4:
                    finish = interior if j in (3,4) and 6<=i<=17 else ambience
                strip(finish,l,r,a,b,0,[light_tint(l,a),light_tint(r,a),
                                         light_tint(r,b),light_tint(l,b)])
                line(l,r,b-.047,.047,.028,GASKET)
                if j==4:
                    # Horizontal light shelves with alternating glazed
                    # reveals break up the view into the waiting hall.
                    line(l,r,a+.03,.12,.041,'587377')
                    strip(ambience,l+.08,r-.08,a+.20,a+.27,.048,'b0b7aa')
                    if 6<=i<=17:
                        t=l+.18+.12*(i%3)
                        strip(interior,t,t+.32,a+.27,b-.033,.031,'88847c')
                        strip(metal,t,t+.059,a+.27,b-.033,.051,'566e6f')
                        strip(light,l+.15,r-.15,b-.18,b-.14,.051,'fef5dc')
                if j==10:
                    for q in span(l+.085,r-.085,5):
                        line(q-.023,q+.023,a+.035,b-a-.095,.043,'273d47')
        # The top edge meets the curved, opaque fascia.
        wall.face([P(x,cap),P(w,cap),P(w,top(w)-.3),P(x,top(x)-.3)],'657e87',FACE)
        if 2<=i<=17:
            for j in (0,1):
                t=x+.16+1.24*j
                glow.face([P(t,11.83,.049),P(t+.064,11.83,.049),
                           P(t+.53,11.35,.049),P(t+.47,11.35,.049)], 'ecf7f8', FACE)
        if i%3!=0:
            strip(metal,x+.12,w-.17,6.26,6.30,.042,'bfd4cd')
    for i,x in enumerate(xs):
        a = 4.88 if LEFT-.05<=x<=RIGHT+.05 else -2.25
        b = top(x)-.79
        z = glassline(x)
        metal.box(x-.043,x+.043,a,b,z-.062,z+.131,SHADOW,skip='btn')
        face(metal,x-.018,x+.021,a,b,z+.152,'b8d2d4')
        if i in (0,len(xs)-1):
            continue
        for y in levels[1:]:
            if y>a-.06:
                face(metal,x-.117,x+.117,y-.139,y+.102,z+.17,
                     ['889a99','889a99','f4f2e7','f4f2e7'])
                face(metal,x-.032,x+.033,y-.046,y+.019,z+.187,'4c5c60')
        if i in (3,6,9,12,15,18):
            face(metal,x-.117,x+.117,10.44,11.55,z+.15,LIGHT)
    for sign in (-1,1):
        a,b = sorted([27.77*sign,29.35*sign])
        z = edge(sign*29.35)-.16
        wall.box(a,b,-3,top(a)-.55,glassline(27.77*sign)-.3,z,BONE,skip='bnt',foot=STONE)
        for y in span(1.25,15.59,11):
            face(metal,a,b,y-.018,y+.018,z+.027,'a7a49b')
        metal.box(a+.05,b-.05,.65,.91,z,z+.035,'847d78')
    # A glazed backup wall when the rail doors have not streamed yet.
    # The game adds the moving glass panels and the three ticket signs.
    base = 14.31
    box(LEFT,RIGHT,10.9,base+.03,4.88)
    for a,b in pairs(span(LEFT,RIGHT,12)):
        face(interior,a,b,-.7,4.89,base-.10,['192c31','192c31','436173','436173'])
        metal.box(a-.047,a+.047,FLOOR,4.89,base-.11,base+.01,STEEL,skip='btn')
        face(metal,a,b,1.47,1.54,base-.025,'cad8d9')
        face(metal,a,b,3.28,3.4,base-.025,SHADOW)
        face(ambience,a+.12,b-.1,.58,1.15,base-.056,'596d69')
        face(ambience,a+.11,b-.1,2.82,3.21,base-.073,'456463')
        face(light,a+.18,b-.17,2.98,3.021,base-.06,'f0e2c7')
        face(metal,a+.1,a+.22,.51,3.29,base-.038,'304751')
    for x in (LEFT-.055,RIGHT+.055):
        wall.box(x-.16,x+.16,-1,4.91,min(12.49,glassline(x)-.26),base+.08,PEARL)
    # Spandrel above the vestibule, high enough to clear its canopy edge.
    wall.box(LEFT-.23,RIGHT+.23,4.77,4.97,11.4,15.37,'c3c3b9',skip='nt')
    light.box(LEFT,RIGHT,4.735,4.77,15.15,15.24,'fff2d4',skip='nt')
    box(LEFT-.23,RIGHT+.23,11.4,15.37,4.97,4.73)
    # Closed portions beside the existing moving leaves. Keep all three
    # 3.06 m apertures open to the street detector and the indoor scene.
    for a,b in [(-10.20,-7.94),(-4.86,-1.54),(1.54,4.86),(7.94,10.20)]:
        box(DOOR+a,DOOR+b,LIP-.49,LIP-.32,3.52)
    for x in (LEFT,RIGHT):
        box(x-.16,x+.16,base,LIP-.4,4.57)
        box(x-.33-.247*(1 if x>DOOR else -1),x+.33-.247*(1 if x>DOOR else -1),
            LIP+1.12,LIP+1.6,4.39)
    box(LEFT,RIGHT,base,LIP+1.93,4.73,4.12)
    station_name()


def station_name():
    # White channel letters on an open steel cradle near the west corner.
    # Reuse the original project's Korean strokes.
    x=23.13
    yaw=-atan2(edge(x+.5)-edge(x-.5),1)
    z=glassline(x)+.51
    for m in (metal, light):
        with m.at(x,z,yaw):
            if m is metal:
                for a in (-1.36,1.36):
                    m.box(a-.045,a+.045,12.48,16.22,-.18,.015,SHADOW)
                for y in (12.55,13.1,13.42,14.81,16.14):
                    m.box(-2.88,2.88,y,y+.073,-.13,-.01,SHADOW)
                letters(m,'제천역',.038,13.27,.047,1.52,GASKET,False,.148)
            else:
                letters(m,'제천역',0,13.34,.11,1.52,'f6fafc',False,.122)
    # Smaller line of the photographed name, hand drawn without fonts.
    alphabet={
        'J':['0858','4841301001'], 'e':['025254451504011050'], 'c':['541504011050'],
        'h':['0800','0415455450'], 'o':['011040515445150401'], 'n':['0400','0415455450'],
        'S':['574818070513434251401001'], 't':['27203140','0454'], 'a':['04154554501001021252','5450'],
        'i':['2520','2827'], ' ':[]}
    def glyph(u,v):
        return (-2.95+u*.067,12.575+v*.065,.115)
    with light.at(x,z,yaw):
        for j,ch in enumerate('Jecheon Station'):
            for path in alphabet[ch]:
                points=[glyph(j*6+int(u),int(v)) for u,v in zip(path[::2],path[1::2])]
                for p,q in pairs(points):
                    if p==q:
                        continue
                    a,b,h=p
                    c,d,_=q
                    k=.028/hypot(c-a,d-b)
                    m,n=(a-c)*k,(b-d)*k
                    light.face([(a+m+n,b+n-m,h),(c-m+n,d-n-m,h),
                                (c-m-n,d-n+m,h),(a+m-n,b+n+m,h)],'e1ecee',FACE)


def hall_shell():
    # The collision outline follows the bent street edge and the step
    # towards the tracks. A separate high strip covers the entrance.
    ring=[(-29.30,edge(-29.3)-.13),(-26.74,-11.72),(-1.78,-11.72),
          (-1.78,-23.68),(29.3,-18.66),(29.3,edge(29.3)-.13)]
    front=[(x,glassline(x)+.12) for x in span(27.8,-27.8,21)]
    poly(ring+[(r,min(v,13.87) if LEFT<=r<=RIGHT else v) for r,v in front],15.96)
    # Deep screens on the side and platform wings.
    for i,((x,z),(u,v)) in enumerate(pairs(ring)):
        length=hypot(u-x,v-z)
        a=(u-x)/length
        b=(v-z)/length
        def p(t,d=0):
            return (x+t*a+d*b,z+t*b-d*a)
        out=(b,0,-a)
        y0=roof_height(x,z)-.58
        y1=roof_height(u,v)-.58
        wall.face([(x,-3,z),(u,-3,v),(u,y1,v),(x,y0,z)],[STONE,STONE,BONE,BONE],out)
        for j,h in enumerate((1.32,5.33,9.41)):
            # Three bands of glazing. Rear and service elevation divisions
            # are estimates. Leave the structural corner returns opaque.
            start,end=1.32,length-1.32
            if i==2 or i==0 and j==0:
                continue
            ribbon(metal,p(start-.12,.025),p(end+.12,.025),h-.13,h+2.14,SHADOW,out)
            for r,s in pairs(span(start,end,round((end-start)/2.4))):
                k=interior if (int(s)+j*3+i)%6==0 else panes
                ribbon(k,p(r+.05,.055),p(s-.05,.055),h,h+2,
                       ['344d58','344d58','688297','688297'],out)
            ribbon(metal,p(start-.19,.12),p(end+.19,.12),h-.12,h+.04,PEARL,out)
        for y in (1.07,3.92,5.10,7.81,9.04,11.88):
            ribbon(wall,p(.01,.027),p(length-.01,.027),y,y+.046,SEAM,out)
        for t in span(0,length,max(1,round(length/2.8)))[1:-1]:
            ribbon(wall,p(t,.036),p(t+.037,.036),0,12.93,SEAM,out)
    # Close the roof step at the transition to the deep rear bay. Run the
    # soffit past the return to the line of the platform windows.
    flat(wall,-26.8,27.75,-11.6,12.78,12.1,'d6d4cc')
    for x in (-27.85,27.85):
        wall.box(x-.21,x+.21,-2.36,15.72,glassline(x)-.71,glassline(x)+.11,BONE)
    # Base and glazed returns at the cutout for the doors.
    for a,b in [(-27.82,LEFT-.08),(RIGHT+.08,27.82)]:
        for p,q in pairs(span(a,b,max(2,int((b-a)/3)))):
            ribbon(wall,(p,glassline(p)+.056),(q,glassline(q)+.056),-2.3,.39,'888982',FACE)


def pillar(x,z,low,h,r,band,foot=False):
    # Allow for both the 10 m terrain and the pre-stream surface.
    metal.post(x,z,r,low,h,LIGHT,8,False)
    if band is not None:
        ambience.post(x,z,r+.009,band,band+.136,'e7ae48',8,False)
    if foot:
        metal.post(x,z,r+.051,low,h-.052 if h<1.4 else 1.28,'77828a',8,False)
    k = r+(.045 if foot else 0)
    box(x-k,x+k,z-k,z+k,h)


def forecourt():
    # On the aerial view the cross-street shelter is detached from the
    # station wall. Its taller central span points to the offset doorway.
    z0,z1=39.82,44.1
    roofY=4.86
    for a,b in ((-51.6,6.4),(18.4,33.4)):
        metal.box(a,b,roofY-.13,roofY,z0,z1,'4b6a7a',skip='',top='7191a0')
        metal.box(a,b,roofY-.44,roofY-.11,z0+1.81,z0+2.24,STEEL,skip='')
        for z in (z0,z1):
            metal.box(a,b,roofY-.23,roofY+.043,z-.065,z+.065,'a4bac1',skip='')
            light.box(a+.1,b-.1,roofY-.243,roofY-.218,z-.012,z+.011,'edebdf',skip='t')
        for j,(p,q) in enumerate(pairs(span(a,b,round((b-a)/2.55)))):
            flat(cool,p+.035,q-.035,z0+.06,z1-.06,roofY+.019,'77929e' if j%2 else '708894')
            flat(metal,p+.035,q-.035,z0+.06,z1-.06,roofY-.15,'526675' if j%2 else '576c7d',DOWN)
        for x in span(a+.48,b-.34,round((b-a)/2.55)):
            metal.box(x-.056,x+.056,roofY-.23,roofY-.13,z0+.04,z1-.04,'9eaaad',skip='t')
        # Keep a straight path to the two outer automatic doors. The
        # cross-arm end posts sit just outside the central three aisles.
        left = a+(2.05 if a>DOOR else .9)
        right = b-(2.05 if b<DOOR else .9)
        for x in span(left,right,round((b-a)/7.15)):
            pillar(x,41.84,-1.2,4.55,.169,1.89)
            metal.box(x-.135,x+.135,4.42,4.78,z0+.08,z1-.08,'586d74',skip='t')
        box(a,b,z0,z1,roofY+.04,4.42)
    # A short return at the eastern end.
    metal.box(-51.56,-48.08,4.71,roofY,29.9,z0,'526e79',skip='',top='839aa4')
    for x in (-51.55,-48.08):
        metal.box(x-.06,x+.06,4.59,4.92,29.85,z0,LIGHT,skip='')
    pillar(-49.82,30.81,-.41,4.73,.176,1.95)
    box(-51.62,-48,29.85,z0,4.92,4.59)
    a,b = 6.52,18.28
    c,d = 31.92,47.63
    metal.box(a,b,5.67,5.83,c,d,'5c7988',skip='',top='66828e')
    for i,(p,q) in enumerate(pairs(span(c,d,8))):
        flat(metal,a+.12,b-.12,p+.03,q-.03,5.848,'638391' if i%2 else '6b8894')
        flat(cool,a+.12,b-.12,p+.04,q-.04,5.644,'5b7888' if i%2 else '668392',DOWN)
        metal.box(a,b,5.48,5.646,p-.056,p+.067,STEEL,skip='t')
        if i%2:
            light.box(a+1,b-1,5.454,5.49,p-.03,p+.03,'fef7d9',skip='t')
    for x in (a,b):
        metal.box(x-.13,x+.13,5.55,5.88,c,d,'a5bac5',skip='')
        v=x+(1.14 if x<DOOR else -1.14)
        metal.box(v-.105,v+.105,5.27,5.59,c+.11,d-.11,'a3b3b7',skip='t')
        for z in (33.23,39.89,46.48):
            pillar(v,z,-1.15,5.38,.233,1.7,True)
            metal.box(v-.36,v+.36,5.014,5.26,z-.31,z+.31,LIGHT,skip='')
            metal.post(v,z,.295,4.8,5.06,LIGHT,8,False)
            metal.post(v,z,.251,4.57,4.8,'5a6a70',8,False)
            for flank in (-1,1):
                u=v+flank*.248
                face(metal,u-.026,u+.026,1.34,4.96,z+.032,LIGHT)
                face(metal,u-.050,u+.046,5.09,5.19,z+.33,SHADOW)
    for z in (c,d):
        metal.box(a-.1,b+.1,5.57,5.86,z-.13,z+.13,STEEL,skip='')
        metal.box(a-.27,b+.27,5.833,5.897,z-.36,z+.33,'9dafb4',skip='')
    box(a-.27,b+.27,c-.36,d+.33,5.91,5.23)


def passage(start,end,width,y0,y1,east=False,main=False):
    # Stairs are enclosed infrastructure seen from outside. The playable
    # concourse and its passenger route are owned by the railway system.
    a,b=start
    dx,dz=end[0]-a,end[1]-b
    L=hypot(dx,dz)
    w=width/2
    cap=4.83 if main else 3.44
    def p(t,k=0,y=0):
        return (a+dx*t+dz*k/L,y0+(y1-y0)*t+y,b+dz*t-dx*k/L)
    def rect(u,v,r=w):
        return [(x,z) for x,_,z in [p(u,-r),p(u,r),p(v,r),p(v,-r)]]
    def band(k,t,u,r,bottom,high,col):
        sign=1 if r>0 else -1
        k.face([p(t,r,bottom),p(u,r,bottom),p(u,r,high),p(t,r,high)],col,
               (sign*dz,0,-sign*dx))
    deck = -.62 if main else -.48
    wall.face([p(t,k,deck) for t,k in ((0,-w),(0,w),(1,w),(1,-w))], '858f8d', DOWN)
    for k in (-1,1):
        out=k*w
        band(wall,0,1,out,deck,cap,BONE)
        band(metal,0,1,out+k*.025,.02,.22,'acb5b3')
        band(metal,0,1,out+k*.035,cap-.19,cap,'b1bcc1')
        count = round(L/(2.78 if main else 3.86))
        for j,(t,v) in enumerate(pairs(span(.016,.984,count))):
            lo,hi=(.95,3.52) if main else (.59,2.86)
            r=out+k*.052
            col = '46616e' if main else '365464'
            band(interior if (j+k+1)%5==0 else panes,t+.05/L,v-.05/L,r,
                 lo,hi,[col,col,'7394a3','7394a3'])
            if main or east:
                band(metal,t,v,r+k*.021,lo+.29,lo+.36,SHADOW)
                band(metal,t,v,r+k*.018,hi-.15,hi-.09,LIGHT)
    for j,(t,v) in enumerate(pairs(span(0,1,round(L/2.05)))):
        c='cccecc' if main else ('afbac5' if east else 'dee1df')
        metal.face([p(t,-w-.08,cap),p(t,w+.08,cap),p(v,w+.08,cap),p(v,-w-.08,cap)],
                   tint(c,1-.048*(j%2)),UP)
    for t,n in ((0,-1),(1,1)):
        wall.face([p(t,k,y) for k,y in ((-w,deck),(w,deck),(w,cap),(-w,cap))],
                  'e9e9e6',(n*dx,0,n*dz))
    def cross(k,x,v,y,h,d,col):
        k.face([p(1+d/L,a,b) for a,b in ((x,y),(v,y),(v,h),(x,h))],col,(dx,0,dz))
    if main:
        cross(panes,-w+.28,w-.28,1,cap-.81,.055,'44626f')
        for x in (-1.77,0,1.77):
            cross(metal,x-.04,x+.04,.94,cap-.76,.08,BONE)
        poly(rect(0,1,w+.07),y0+cap,y0+deck)
    else:
        # Lower risers touch both terrain versions. At the upper end the
        # overhead segment is high enough for the platform path below it.
        wall.prism(rect(.62,.997,w-.024),-1.6,p(.62,0,deck)[1]+.14,'9e9d96',foot='7f827c')
        cross(cool,-w+.24,w-.24,-.57,2.76,.047,'283e4c')
        for j in (-1,0,1):
            x=j*(w-.22)
            cross(metal,x-.042,x+.042,-.68,2.82,.071,LIGHT)
        cross(light,-w+.18,w-.18,2.82,2.9,.066,'fef2cc')
        for t,v in pairs((0,.42,.62,.75,1)):
            low=p(v,0,deck)[1]
            poly(rect(t,v,w+.075),p(t,0,cap)[1],low if v<=.62 else None)


def bridge():
    passage((-31.85,1.3),(-30.23,-49.63),7.53,7,7,main=True)
    for v in (-14,-28,-45.5):
        x=-31.85+(1.3-v)*1.62/50.93
        for s in (-1,1):
            pillar(x+2.31*s,v,-2.35,6.31,.40,1.86)
        wall.box(x-3.5,x+3.5,5.89,6.42,v-.49,v+.49,'babdb9',skip='t')
        box(x-3.5,x+3.5,v-.49,v+.49,6.42,5.89)
    passage((-31.9,-1),(-35.96,26.96),9.45,7,1.05,east=True)
    passage((-34.5,-4.6),(-61,-.3),4.2,7,.66)
    # The neighbouring ordinary building ends at local z=-26.75. Run
    # along the platform on the track side of it instead of crossing it.
    passage((-33.62,-29.42),(-60.4,-29.43),4.2,7,.51)
    passage((-34,-47.6),(-60.5,-46.4),4.2,7,.46)
    passage((-28,-30.4),(-3,-24.9),4.2,7,.45)
    passage((-27.4,-47.4),(.5,-43.6),4.2,7,.45)
    # A short side connection into the station above the east exit.
    wall.box(-31,-27.56,6.19,11.73,-4.9,1.64,PEARL,skip='')
    box(-31,-27.56,-4.9,1.64,11.73,6.19)


def record():
    hero = dict(id=ID,name='제천역 역사',gu='충북 제천시',lat=37.127871,lon=128.205419,h=17.95,
                exclusionRadius=62,exclusionOutline=[
                  [34.07,14.43],[31.34,20.87],[12.54,60.15],[-21.53,45.72],
                  [-12.18,23.62],[-36.73,7.25],[-20.68,-28.09],[-17.76,-31.41],
                  [37.12,-8.17],[48.14,-11.11]],kr=1,est=1)
    meta=dict(id=ID,r=79,far=False,near=1200,pre=300,ev=600,approxFacade=True,approxDims=True,
              emissiveNight=1.14,glb='models/heroes/'+ID+'.glb',ry=YAW,coll=coll,yOff=0,
              groundOffset=[*offset(DOOR,LIP),0],walkSlope=True,plat=plat,
              viewColl=list(range(len(coll))),
              # The three moving doors remain passable to riders.
              # Stop the camera in front of the entrance glazing.
              viewWalls=[[LEFT,RIGHT,LIP-.49,LIP-.22,.37,4.15]])
    return dict(hero=hero,demY=245.65,meta=meta,
                treeClear=[37.127871,128.205419,65,'실제 건물 제천역 역사'],
                i18n={'제천역 역사':'Jecheon Train Station','충북 제천시':'Jecheon, Chungbuk'})


def build(path,data=None):
    global wall,metal,panes,cool,interior,ambience,glow,light
    wall=Kit('Porcelain panels',rough=.71,metal=.03,seed=2020)
    metal=material('Brushed alloy',.37,.46)
    panes=material('Reflective glazing',.24,.32,(.012,.026,.034))
    cool=material('Skylight',.31,.27,(.022,.047,.069))
    interior=material('Waiting hall',.28,.18,(.112,.088,.059))
    ambience=material('Reflected light',.36,.26,(.052,.059,.052))
    glow=material('Ceiling strips',.35,.07,(.66,.81,.91))
    light=material('Wayfinding',.4,.08,(.9,.82,.64))
    coll.clear()
    plat.clear()
    for part in (apron,hall_shell,roof,curtain,bridge,forecourt):
        part()
    for k in (wall,metal,panes,cool,interior,ambience,glow,light):
        k.matte.build()
    bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',export_yup=True,
                              export_vertex_color='ACTIVE',export_all_vertex_colors=False,
                              export_texcoords=False,export_animations=False)
    if data:
        data.write_text(json.dumps(record(),ensure_ascii=False,indent=1)+'\n')


if __name__=='__main__':
    args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
    out=Path(args[0]).resolve() if args else ROOT/'public/models/heroes'/(ID+'.glb')
    build(out,Path(args[1]).resolve() if len(args)>1 else None)
