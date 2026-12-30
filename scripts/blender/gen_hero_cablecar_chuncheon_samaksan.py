"""Uiamho lower station. Called by node scripts/gen-cablecar-chuncheon-samaksan.mjs.

The operator's floor guides locate the exterior stair, ticket counter, kiosks,
lift and 2F boarding side. The wood stair and lake facade are also visible in
KTO images 3578098 and 3578097. Tread count, spans, fittings and light colours
are estimates. No photo, signage artwork or operator logo is embedded.
"""
import bpy
import json
import math
import sys
from mathutils import Vector

layout, output = sys.argv[sys.argv.index('--') + 1:]
with open(layout, encoding='utf8') as f:
    p = json.load(f)

bpy.ops.wm.read_factory_settings(use_empty=True)
deck = p['deck']
fine = False
faces, tags = [], []
sin, cos, pi = math.sin, math.cos, math.pi
frame = (0, 0, 0)
ivory, edge, white = 'e4e4de', 'babdb8', 'f2f2ee'
bronze, cedar, oak, lower = '544338', '8b5d45', 'b8865f', '4e372b'
stone, shade, slate, bed = 'b8b2a9', '7f817e', '474c50', '2b2d2d'
rail, steel, rubber = '666a68', 'b2b9bc', '22292d'
glass, sky, dusk, lamp = '385060', '688997', '223846', 'ffe1b7'


def point(q):
    x, y, z = q
    a, b, yaw = frame
    return (a + cos(yaw)*x + sin(yaw)*z, -b + sin(yaw)*x - cos(yaw)*z, y)


def face(col, *pts):
    faces.append([point(q) for q in pts])
    tags.append((int(fine), col))


def front(a,b,y,t,z,col):
    face(col,(a,y,z),(a,t,z),(b,t,z),(b,y,z))


def floor(a,b,y,f,r,col):
    face(col,(a,y,f),(a,y,r),(b,y,r),(b,y,f))


def box(a,b,y,t,f,r,col,sides='nsewtb'):
    if 'n' in sides:
        front(a,b,y,t,f,col)
    if 's' in sides:
        front(b,a,y,t,r,col)
    if 'e' in sides:
        face(col,(b,y,f),(b,t,f),(b,t,r),(b,y,r))
    if 'w' in sides:
        face(col,(a,y,r),(a,t,r),(a,t,f),(a,y,f))
    if 't' in sides:
        floor(a,b,t,f,r,col)
    if 'b' in sides:
        floor(b,a,y,f,r,col)


def beam(a,b,w,h,col,sides=4):
    a, b = Vector(a),Vector(b)
    n = (b-a).normalized()
    u = n.cross(Vector((0,1,0) if abs(n.y)<.94 else (1,0,0))).normalized()
    v = n.cross(u)
    if sides == 4:
        ring = [u*(w*i*.5) + v*(h*j*.5) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    else:
        ring = [u*(w*.5*cos(2*pi*i/sides)) + v*(h*.5*sin(2*pi*i/sides)) for i in range(sides)]
    for x,z in zip(ring,ring[1:]+ring[:1]):
        face(col,a+x,a+z,b+z,b+x)


def light(a,b,y,z,d=.12):
    floor(b,a,y,z-d/2,z+d/2,lamp)


def bay(a,b,h,top,z,door=False):
    """Reflected sky above a quieter, recessed blue band at eye level."""
    global fine
    mid = (a+b)/2
    front(a,b,h,h+1.04,z,dusk)
    front(a,b,h+1.04,top-.88,z,glass if door else '486472')
    front(a,b,top-.88,top,z,sky)
    box(a-.043,a+.043,h,top,z-.115,z,slate,'new')
    front(a,b,top-.942,top-.88,z-.093,steel)
    if door:
        front(a,b,h,h+.17,z-.038,steel)
        box(mid-.04,mid+.04,h,top-.92,z-.13,z,steel,'new')
        front(a,b,h+2.36,h+2.47,z-.095,steel)
    fine = True
    front(a,b,h+.986,h+1.025,z-.035,edge)
    if door:
        for x in [mid-.17,mid+.17]:
            box(x-.023,x+.023,h+.72,h+1.6,z-.22,z-.18,white,'newt')
    else:
        face('627e89',(a+.05,top-1.26,z-.026),(a+.05,top-1.1,z-.026),
             (b-.05,top-1.47,z-.026),(b-.05,top-1.63,z-.026))
    fine = False


def balcony():
    """Curving two-storey public arcade. The deck carries the top landing."""
    global fine
    left, end, lo = -7.94,p['joinX'],p['lo']
    box(left,end,6.46,deck,lo,-8.18,edge,'stbew')
    # Edge of the eave bows out, while the walkable deck inside is level.
    def railpoint(i):
        q = i/12
        return (left+(end-left)*q,lo-.42*4*q*(1-q))
    for i in range(12):
        a,f = railpoint(i)
        b,r = railpoint(i+1)
        for y,t,col in [(6.33,6.45,slate),(6.45,7.25,ivory),(7.25,7.31,steel)]:
            face(col,(a,y,f),(a,t,f),(b,t,r),(b,y,r))
        face(edge,(a,6.33,f),(b,6.33,r),(b,6.33,lo+.09),(a,6.33,lo+.09))
        face(steel,(a,7.3,lo+.03),(b,7.3,lo+.03),(b,7.31,r),(a,7.31,f))
        front(a,b,8.32,8.412,lo-.015,rail)
        front(a-.032,a+.032,deck,8.4,lo-.04,rail)
        fine = True
        box(a-.032,a+.032,deck,8.4,lo-.04,lo+.04,rail,'sew')
        front(a,a+.028,6.46,7.255,f-.022,shade)
        box(a,b,8.363,8.431,lo-.056,lo+.05,steel,'ntsb')
        for j in range(1,8):
            x=a+(b-a)*j/8
            front(x-.014,x+.014,deck,8.343,lo-.01,rail)
        light(a+.33,b-.28,6.28,-14.85)
        for z in (-14.69,-13.21,-11.67,-10.16):
            floor(b,a,6.407,z,z+.042,slate)
        fine = False
    box(left,left+.09,deck,8.41,lo,-8.2,rail,'ewt')
    # Matte aluminium piers with stainless shoes. Front desks remain visible
    # through the centre, including when looking down the stairs.
    for x,z in p['places']:
        box(x-.17,x+.17,-1.6,6.47,z-.17,z+.17,ivory,'nsew')
        box(x-.19,x+.19,-1.68,.74,z-.19,z+.19,slate,'nsewt')
        fine=True
        box(x-.23,x+.23,6.04,6.17,z-.23,z+.23,steel,'nsewb')
        box(x-.035,x+.035,.78,5.91,z-.206,z-.17,shade,'new')
        front(x-.026,x+.026,1.03,1.68,z-.22,lamp)
        fine=False
    for i in range(9):
        bay(-7.92+2.21*i,-7.92+2.21*(i+1),deck,11.93,-8.29,i in [1,5,6])
    box(-7.96,12,11.89,13.93,-8.35,-7.9,slate,'newb')
    box(-8,12,12.22,12.5,-10.16,-8.28,ivory,'newtb')
    for i in range(8):
        x=-7.98+i*2.5
        front(x+.024,x+2.48,12.55,13.94,-8.38,rail)
        light(x+.41,x+1.94,12.19,-9.34)
    # Unbranded wood-faced booth on the upper landing.
    box(12.05,15.84,7.31,8.27,-11.6,-11.03,cedar,'newt')
    box(11.98,15.94,8.27,8.39,-11.69,-11.04,ivory,'newtb')
    front(12.07,15.83,8.4,10.21,-11.04,dusk)
    box(12,15.9,10.17,10.77,-11.74,-11,cedar,'nwebt')
    for x in [12.14,15.69]:
        box(x-.09,x+.09,8.4,10.18,-11.59,-11.41,ivory,'nsew')
    light(12.41,15.48,10.155,-11.44)


def tickets():
    global fine
    # No commercial logo or invented ticket text. Use the operator's plan
    # for relative positions, and material / light changes to mark openings.
    box(-8,12.12,-2.35,6.45,-9.16,-7.9,'6a645b','new')
    for a,b in [(-7.93,-.43),(10.19,12.04)]:
        front(a,b,-2.1,5.73,-9.37,'8f8a7f')
        fine=True
        for j in range(18):
            front(a,b,.38+j*.295,.396+j*.295,-9.395,'726d63')
        fine=False
    bay(-6.71,-3.36,.5,4.81,-9.41,True)
    front(-3.3,-1.39,.45,4.8,-9.4,slate)
    for a in [-3.23,-2.33]:
        front(a,a+.818,.46,3.64,-9.42,'818985')
        front(a+.07,a+.744,2.92,3.04,-9.45,'5c6669')
    # Tilted outer reveal, transom, trays and a laminated counter.
    box(-.52,10.29,-.56,1.28,-9.48,-9.17,cedar,'new')
    box(-.56,10.29,1.242,1.426,-9.77,-9.19,stone,'newtb')
    front(-.54,10.29,1.4,1.45,-9.79,'eee1ce')
    box(-.6,10.35,3.74,4.94,-9.56,-9.17,lower,'newb')
    box(-.65,10.39,4.93,5.12,-10.39,-9.2,bronze,'newbt')
    front(-.64,10.37,5.02,5.084,-10.42,steel)
    for j in range(4):
        a=-.44+j*2.66
        b=a+2.66
        mid=(a+b)*.5
        front(a,b,1.42,2.64,-9.24,'43596a')
        front(a,b,2.64,3.72,-9.238,'71909a')
        front(a,b,3.72,3.78,-9.261,slate)
        front(a,b,2.57,2.66,-9.28,steel)
        box(a-.056,a+.056,1.42,3.78,-9.426,-9.178,steel,'new')
        front(a+.09,b-.09,3.85,4.85,-9.58,'77503b')
        light(a+.35,b-.35,4.91,-9.91,.18)
        fine=True
        # Ticket slot and a recessed speaker, below a shallow sill.
        front(mid-.54,mid+.54,1.48,1.73,-9.276,dusk)
        box(mid-.4,mid+.4,1.449,1.491,-9.72,-9.31,slate,'newt')
        box(mid+.45,mid+.64,1.56,1.91,-9.48,-9.29,steel,'newt')
        front(mid+.475,mid+.61,1.61,1.81,-9.5,rubber)
        box(mid-.21,mid+.21,1.75,2.01,-9.282,-9.245,slate,'newt')
        front(mid-.17,mid+.17,1.79,1.98,-9.3,glass)
        face('638394',(a+.06,2.31,-9.264),(a+.06,2.49,-9.264),
             (b-.06,2.17,-9.264),(b-.06,1.98,-9.264))
        for k in range(11):
            front(a+k*.232,a+k*.232+.036,.37,1.244,-9.505,lower)
        fine=False
    box(10.145,10.25,1.42,3.77,-9.375,-9.175,steel,'new')
    # Two self-service stations in the stair wing.
    front(12,35.4,-2.25,deck,-11.02,'555954')
    for x in (13.01,14.4):
        box(x-.49,x+.49,-.71,2.245,-11.89,-11.26,ivory,'nsewt')
        front(x-.43,x+.43,.82,2.17,-11.93,rubber)
        front(x-.345,x+.345,1.32,2.094,-11.963,'79adbe')
        front(x-.25,x+.25,1.08,1.17,-11.975,steel)
        box(x-.48,x+.48,.72,.83,-11.962,-11.83,rail,'newt')
        box(x-.45,x+.45,-.74,.33,-11.92,-11.28,slate,'newt')
    box(12.43,14.99,2.14,2.27,-11.86,-11.06,edge,'newtb')
    # Chamfer the shoulders as well as the main approach. The triangular
    # returns meet the old terrain without a high drop at either side.
    for i in range(10):
        a=-3+1.155*i
        b=a+1.155
        for f,r in [(-14.4,-13.24),(-13.24,-11.85),(-11.85,-10.56),(-10.56,-9.4)]:
            u=-.17+.122*(f+14.4)
            t=-.17+.122*(r+14.4)
            face(['bdb5a9','b6b1a9','bcb7af'][i%3],(a,u,f),(a,t,r),(b,t,r),(b,u,f))
    for a,b in [(-3,-7.4),(8.55,12)]:
        face(stone,(a,-.17,-14.4),(a,.44,-9.4),(b,-.17,-9.4))


def stair():
    global fine
    lo,hi,count,rise,tread = p['lo'],p['hi'],p['count'],p['riser'],p['tread']
    for i,(x,h) in enumerate(p['flights']):
        a=x-count*tread
        t=h+count*rise
        for j in range(count):
            b=x-j*tread
            u=h+j*rise
            top=u+rise
            front_v=lo+.045
            face(shade,(b,u,front_v),(b,top,front_v),(b,top,hi),(b,u,hi))
            floor(b-tread,b,top,front_v,hi,stone)
            fine=True
            floor(b-.052,b-.022,top+.012,front_v+.03,hi-.05,'ebddbd')
            fine=False
        for z in [lo,hi]:
            # Timber-clad rising cheek and narrow cap, visible from the street.
            face(cedar,(x,-2.4,z),(x,h+.24,z),(a,t+.24,z),(a,-2.4,z))
            face(edge,(x,h+.20,z-.025),(x,h+.27,z-.025),(a,t+.27,z-.025),(a,t+.20,z-.025))
            beam((a,t+1.24,z),(x,h+1.24,z),.085,.086,rail)
            for j in range(0,count,4):
                u=h+j*rise
                b=x-j*tread
                box(b-.028,b+.028,u+.21,u+1.24,z-.036,z+.036,rail,'nsew')
            fine=True
            for j in range(count*2):
                b=x-j*tread*.5
                u=h+j*rise*.5
                front(b-.032,b,-2.22,u+.205,z-.019,lower)
                if j%2==0:
                    front(b-.016,b+.016,u+.21,u+1.24,z-.029,slate)
            beam((a,t+.52,z),(x,h+.52,z),.042,.04,steel)
            if z==lo:
                beam((a,t+.245,z+.07),(x,h+.245,z+.07),.081,.065,lamp)
                beam((a,t+1.19,z),(x,h+1.19,z),.053,.022,lamp)
            fine=False
        if i==2: break
        left=a-p['landing']
        floor(left,a,t,lo,hi,stone)
        for z in (lo,hi):
            front(left,a,-2.4,t+.24,z,cedar)
            front(left,a,t+.20,t+.27,z-.026,steel)
            box(a-.03,a+.03,t+.21,t+1.25,z-.03,z+.03,rail,'nsew')
            beam((left,t+1.24,z),(a,t+1.24,z),.085,.086,rail)
            fine=True
            for j in range(1,10):
                u=a-j*p['landing']/10
                front(u-.032,u,-2.22,t+.21,z-.02,lower)
                front(u-.014,u+.014,t+.21,t+1.238,z-.02,rail)
            fine=False
    # Close the tall end of the stair taking the load of the landing.
    box(16.52,16.705,-2.36,7.1,lo,hi,bronze,'we')
    box(16.38,29.92,-1.94,.91,-16.19,-15.55,'34383a','newt')
    front(16.42,29.88,.84,.893,-16.214,rail)


def shops():
    global fine,frame
    frame=(-18,-5.5,.505)
    # The operator's two photographs show a single glazed cafe entrance
    # with metal jambs and a masonry surround to the other double doors.
    box(-13.6,11.5,-1.4,7.32,-12.04,-11.76,'898a83','new')
    for k in range(4):
        bay(-8.47+k*2.16,-8.47+(k+1)*2.16,.4,4.19,-12.12,k==1)
    for k in range(5):
        bay(.61+k*2.08,.61+(k+1)*2.08,.4,4.78,-12.13,k==2)
    box(-13.5,-9,-.94,7.1,-12.14,-11.73,slate,'new')
    for a in (-13.19,-11.32):
        front(a,a+1.76,.32,3.4,-12.2,steel)
        front(a+.05,a+1.71,2.64,2.92,-12.217,dusk)
        front(a+.05,a+1.71,2.84,2.87,-12.228,lamp)
    for x in (-13.45,-8.75,.35,11.18):
        box(x-.14,x+.14,-.9,5.51,-12.26,-11.84,'aaa79d','new')
    box(-13.66,11.52,5.11,5.34,-12.92,-11.91,ivory,'newtb')
    for j in range(16):
        a=-13.56+j*1.56
        front(a+.02,a+1.538,5.38,7.31,-12.13,('737775','656b6a')[j%3==0])
        if j%2:
            light(a+.12,a+1.34,5.067,-12.58,.13)
    fine = True
    # Folded joints turn the corner of the cafe wing. The exposed metal
    # flank is prominent on the walk from the square to the counter.
    for j in range(14):
        v=-11.93+1.29*j
        box(11.506,11.565,.39,12.08,v,v+.051,shade,'en')
    for j in range(18):
        u=-13.48+1.38*j
        front(u,u+.035,7.35,12.035,-12.038,shade)
    for x in (.71,2.83,4.86,6.94,8.98):
        front(x,x+.062,4.19,5.06,-12.16,shade)
    for y in range(14):
        for a,b in [(-13.46,-9.17),(-8.69,.24)]:
            h=4.24+y*.205
            front(a,b,h,h+.024,-12.153,rail)
    fine=False
    # A short return closes the recess between the bent cafe and central bay.
    frame=(0,0,0)
    box(-8.26,-7.79,-1.43,12.46,-10.05,-5.74,slate,'nwe')
    front(-8.24,-7.89,1.14,4.39,-10.084,'c2c4c0')


def machinery():
    global fine,frame
    # A lowered slot keeps the actual moving cabin floor clear. The side
    # platforms and the elevated walk outside the hall stay at deck height.
    floor(-8,12,deck,-8.98,1.52,shade)
    floor(-8,-6.58,deck,1.52,20.6,stone)
    floor(3.65,12,deck,1.52,20.6,stone)
    floor(-6.58,3.65,deck-.34,1.52,20.6,slate)
    front(-6.58,3.65,deck-.34,deck,1.52,rail)
    for x in (-6.58,3.65):
        face(rail,(x,deck-.34,1.52),(x,deck,1.52),(x,deck,20.6),(x,deck-.34,20.6))
    fine=True
    # Boarding railings stop well short of the live tracks.
    for a,b in [(-7.22,-6.56),(4.35,11.1)]:
        for y in [7.56,8.02,8.41]:
            box(a,b,y,y+.061,20.34,20.39,steel,'nst')
        for j in range(5 if b>7 else 2):
            x=a+j*(b-a)/(4 if b>7 else 1)
            box(x-.033,x+.033,deck,8.43,20.31,20.4,rail,'nsew')
    for z in (4.55,8.39,12.14,15.92,19.65):
        beam((4.2,deck,z),(4.2,8.13,z),.084,.084,steel)
        light(4.06,7.33,14.71,z,.28)
        box(3.82,7.56,14.74,14.87,z-.19,z+.19,slate,'nsewtb')
        beam((7.45,14.86,z),(7.45,18.2,z),.062,.062,steel)
    beam((4.2,8.13,4.55),(4.2,8.13,19.65),.066,.071,steel)
    # The gauge and relative rotation come from the live line, not the rough
    # bearing of the building. No fixed cabin or kilometre-scale horizon rig.
    fine=False
    frame=(0,0,p['angle'])
    g=p['gauge']
    beam((0,-3.1,31),(0,14.49,31),1.43,1.43,rail,12)
    box(-1.83,1.83,-4.24,.27,28.35,32.83,'aba69e','nsewt')
    for s in [-1,1]:
        beam((s*.31,6.87,31),(s*1.59,.27,28.59),.46,.46,steel,6)
        box(1.62*s-.038,1.62*s+.038,.08,1.37,28.44,32.57,bronze,'ew')
        for j in range(4):
            box(1.62*s-.053,1.62*s+.053,.27+j*.31,.42+j*.31,28.38,32.63,cedar,'ewt')
    box(-3.67,3.67,14.18,14.97,30.5,31.5,ivory)
    box(-.95,.95,13.92,15.25,30,32,'898e8f')
    for s in [-1,1]:
        x=g*s
        box(x-.61,x+.61,14.71,15.39,26.85,34.73,white)
        box(x-.57,x+.57,14.36,14.72,27.03,34.64,rail)
        for j in range(6):
            z=27.74+j*1.22
            box(x-.48,x+.48,14.03,14.39,z-.42,z+.42,rubber,'nsewb')
        for z in (7.12,12.37,17.55):
            beam((x,13.31,z),(x,18.23,z),.19,.28,steel)
        # Overhead guide beams and the two top service runs continue to the
        # bankside head at every detail level. Live ropes pass below.
        beam((x,12.81,6.63),(x,13.31,21.82),.59,.62,rail)
        beam((x,13.12,6.63),(x,13.62,21.82),.67,.12,white)
        beam((x,13.58,21.63),(x,14.92,27.55),.102,.12,slate)
        beam((x,13.46,21.29),(x,18.21,21.29),.13,.16,steel)
        beam((x,15.34,27.41),(x,15.61,27.41),.12,.14,steel)
        beam((x,16.07,21.29),(x,15.55,27.41),.066,.065,slate)
        fine=True
        for j in range(6):
            z=27.74+j*1.22
            beam((x-.49,14.35,z),(x+.49,14.35,z),.81,.81,slate,8)
            for k in (-1,1):
                box(x+k*.42-.046,x+k*.42+.046,14.26,14.89,z-.26,z+.26,steel,'ewn')
        for side in [-1,1]:
            a=x+.505*side
            beam((a,16.36,26.99),(a,16.36,34.51),.061,.062,steel)
            for j in range(5):
                beam((a,15.38,27+j*1.87),(a,16.36,27+j*1.87),.048,.048,steel)
        fine=False
    # Radial hub over the cabin's semicircular turnaround.
    box(-3.38,3.38,13.47,13.91,6.48,7.52,steel)
    beam((0,12.19,7),(0,18.27,7),.94,.94,shade,12)
    fine=True
    for i in range(18):
        a=2*pi*i/18
        b=2*pi*(i+1)/18
        ca,sa,cb,sb=cos(a),sin(a),cos(b),sin(b)
        face(slate,(g*ca,12.41,7+g*sa),(g*ca,12.94,7+g*sa),
             (g*cb,12.94,7+g*sb),(g*cb,12.41,7+g*sb))
        if i%2==0:
            beam((.36*ca,12.71,7+.36*sa),(g*ca,12.71,7+g*sa),.196,.17,steel)
    for y in range(22):
        box(.71,.816,.4+y*.56,.446+y*.56,30.73,31.27,steel,'te')
    for a in (-1,1):
        beam((.73,.23,31+a*.285),(.73,13.58,31+a*.285),.047,.051,steel)
    fine=False
    frame=(0,0,0)


def cafe_deck():
    global frame,fine
    frame=tuple(p['wing'])
    a,b=-13.48,11.44
    floor(a,b,.4,-16.5,-12.032,'927660')
    for j in range(5):
        z=-18.2+j*.34
        h=-.4+j*.16
        front(a,b,h,h+.16,z,'746459')
        floor(a,b,h+.16,z,z+.34,stone)
        fine=True
        floor(a,b,h+.175,z+.034,z+.074,'decbb5')
        fine=False
    for x in [-13.36,11.31]:
        box(x-.123,x+.123,-1.13,1.29,-16.49,-12.04,slate,'new')
        box(x-.14,x+.14,1.25,1.338,-16.52,-12.04,oak,'newt')
    fine=True
    for j in range(19):
        z=-16.425+j*.227
        floor(a,b,.415,z,z+.024,bronze)
    fine=False
    for x in p['tables']:
        # Local picnic tables and dark canvas shades from the operator's
        # ground floor shop photo. The space between them leads to the door.
        z=-14.55
        box(x-.97,x+.97,1.095,1.184,z-.35,z+.35,cedar,'nsewt')
        beam((x,.4,z),(x,3.49,z),.066,.066,ivory)
        for side in [-1,1]:
            y=z+side*.655
            box(x-.97,x+.97,.785,.872,y-.13,y+.13,oak,'nsewt')
            beam((x+.65,.408,y),(x+.65,1.11,z),.083,.096,slate)
            beam((x-.65,.408,y),(x-.65,1.11,z),.083,.096,slate)
        for j in range(8):
            u,v=j*pi*.25,(j+1)*pi*.25
            e=(x+1.38*cos(u),2.992,z+1.38*sin(u))
            f=(x+1.38*cos(v),2.992,z+1.38*sin(v))
            face('354156' if j%2 else '404d61',f,e,(x,3.49,z))
            face('30394e',e,f,(f[0],2.874,f[2]),(e[0],2.874,e[2]))
        fine=True
        for k in range(-2,3):
            floor(x-.96,x+.96,1.198,z+k*.133-.013,z+k*.133+.013,lower)
        fine=False
    frame=(0,0,0)


def trim():
    global fine
    # Aluminium coping returns and the service door at the top landing.
    box(-8.12,12.24,13.9,14.14,-8.54,-8.04,edge,'newtb')
    box(-8.04,12.1,17.84,18.19,-8.51,-8.01,slate,'newb')
    for i in range(13):
        x=-8+20*i/13
        front(x+.017,x+1.52,14.16,17.82,-8.07,['787e7e','858880','82857f'][i%3])
    for i in range(6):
        x=16.55+i*2.28
        front(x,x+2.132,9.63,11.94,-11.118,dusk)
        front(x+.094,x+2.04,9.71,11.87,-11.151,glass)
        front(x+.09,x+2.042,11.08,11.15,-11.175,steel)
    box(16.5,30.17,11.91,12.12,-11.56,-11.053,edge,'newtb')
    # Dark reveals help the narrow lake windows read behind the louvres.
    for i in (0,1,2,5,6,7):
        x=-8+(i+.5)*20/9
        front(x-.49,x+.49,1.37,4.12,20.616,slate)
        front(x-.396,x+.396,1.46,4.04,20.639,glass)
        box(x-.54,x+.54,1.29,1.38,20.6,20.79,edge,'set')
    fine=True
    for j in range(10):
        x=-7.85+j*2.18
        front(x,x+.033,.46,5.61,20.692,cedar)
    for x in [-7.65,11.45]:
        front(x+.045,x-.045,7.85,17.85,20.632,steel)
    for i in range(35):
        x=-8+i*.572
        front(x,x+.027,14.17,17.81,-8.111,shade)
    for i in range(35):
        x=12.05+i*.665
        front(x,x+.028,7.32,13.57,-11.061,'555954')
    # Recessed soffit fixtures and a darker edge across the ticket openings.
    for x in [-5.05,-2.94,.19,2.44,4.94,7.31,9.73,12.75,14.49]:
        for z in [-12.16,-14.03]:
            floor(x+.19,x-.19,6.36,z-.19,z+.19,slate)
            light(x-.122,x+.122,6.342,z,.23)
    for j in range(4):
        x=.89+2.66*j
        front(x-1.26,x+1.26,3.78,3.83,-9.596,rail)
        front(x-.72,x+.72,3.68,3.739,-9.32,bronze)
        front(x-.63,x+.63,3.699,3.726,-9.35,lamp)
    fine=False


def inside():
    global fine
    fine=True
    # Glazed boarding side seen on the return journey. No opening through
    # the moving cabin path, and no fabricated destination text.
    for i in range(9):
        x=-7.9+i*2.18
        front(x+2.16,x,7.33,11.79,-7.53,slate)
        front(x+2.06,x+.09,7.49,10.68,-7.45,glass if i%3 else sky)
        front(x+2.08,x+.08,10.8,11.71,-7.45,dusk)
        box(x,x+.11,deck,12.1,-7.59,-7.36,steel,'sew')
        if i%2:
            front(x+1.998,x+.16,9,9.085,-7.412,edge)
    box(-7.8,11.8,11.93,12.38,-7.5,-5.21,ivory,'eswb')
    for j in range(6):
        x=-7.56+j*3.23
        light(x+.29,x+2.89,11.877,-5.62,.23)
    for z in [-3.33,.67]:
        for x in [-6.87,-4.27,5.44,8.06,10.63]:
            box(x-.098,x+.098,deck,8.27,z-.096,z+.096,steel,'nsewt')
            box(x-.15,x+.15,deck,7.36,z-.15,z+.15,slate,'nsewt')
        for a,b in [(-6.81,-4.32),(5.51,8),(8.15,10.57)]:
            front(b,a,8.09,8.19,z,'8a4a38')
    # Tactile strips and a cross-grid on the passenger side of the landing.
    for x in (4.57,5.09,9.45):
        floor(x,x+.16,7.326,1.58,19.69,'dac393')
    for j in range(14):
        z=1.55+j*1.349
        floor(3.75,11.6,7.313,z,z+.024,rail)
    for x in (4.32,5.76,7.2,8.64,10.08,11.52):
        floor(x,x+.025,7.315,1.6,20.1,rail)
    for i in range(4):
        z=5.6+i*3.89
        beam((-7.64,17.86,z),(11.6,17.86,z),.23,.34,'606768')
        for x in [-6.69,-2.72,1.25,5.22]:
            light(x,x+3.07,17.674,z,.18)
            beam((x,17.788,z),(x+.94,17.47,z-.44),.09,.085,steel)
    fine=False


balcony()
tickets()
stair()
shops()
cafe_deck()
trim()
inside()
machinery()

# Build two editable meshes in Blender, evaluate normals there, then pass the
# authored polygons to the project's quantizer. No Blender material or image
# is exported. Positions convert from Blender Z-up to the game's Y-up metres.
result = []
for lod, title in enumerate(('Station and turn', 'Joints and fittings')):
    group=[(f,col) for f,(n,col) in zip(faces,tags) if n==lod]
    vertices, indices = [], []
    for f,_ in group:
        start=len(vertices)
        vertices.extend(f)
        indices.append(tuple(range(start,len(vertices))))
    mesh=bpy.data.meshes.new(title)
    mesh.from_pydata(vertices,[],indices)
    if mesh.validate():
        raise ValueError('Station contains invalid faces')
    mesh.update()
    item=bpy.data.objects.new(title,mesh)
    bpy.context.collection.objects.link(item)
    swatches={}
    for polygon,(_,col) in zip(mesh.polygons,group):
        if col not in swatches:
            mat=bpy.data.materials.new(col)
            mat.diffuse_color=(*[(int(col[k:k+2],16)/255)**2.2 for k in (0,2,4)],1)
            swatches[col]=len(mesh.materials)
            mesh.materials.append(mat)
        polygon.material_index=swatches[col]
    bpy.context.view_layer.update()
    def at(v):
        return [round(v.x,6),round(v.z,6),round(-v.y,6)]
    for polygon in mesh.polygons:
        if polygon.area<.000015:
            raise ValueError(('Degenerate polygon',title,polygon.index))
        colour='#'+mesh.materials[polygon.material_index].name[:6]
        result.append([lod,colour,at(polygon.normal),[at(mesh.vertices[k].co) for k in polygon.vertices]])

with open(output,'w',encoding='utf8') as f:
    json.dump(result,f,separators=(',',':'))
