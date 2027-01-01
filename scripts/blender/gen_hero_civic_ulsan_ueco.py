"""Ulsan Exhibition & Convention Center. Build using
node scripts/gen-ulsan-details.mjs civic-ulsan-ueco

The centre's public name, sloping glass wings, recessed entrance, pale metal
fins, stone retaining walls, planted side stair and glass rails are visible
in the Korea Tourism Organization photo
https://tong.visitkorea.or.kr/cms/resource/67/3581367_image2_1.jpg .
The same public series shows the raked windows, soffit and wood ceilings
(3581363, 3581364, 3581366) and the raised metal roof edges (3581362).
https://www.koreatriptips.com/cultural-facilities/2714152.html links the set.
The plan at https://www.ueco.or.kr/facility/floor shows one basement
level. The aerial view at https://www.ueco.or.kr/facility/Parking shows
the stone terrace, lower glazing and the sloping approach to Gate C.
These were visual references only. Profiles, heights, signs' sizes, material
colours, planting, lighting, doors and access geometry are estimates fitted to the
game's 10 m mesh and existing plot. No downloaded image is in the model.
"""
import json
import math
from pathlib import Path
import sys

import bpy

out, spec = sys.argv[sys.argv.index('--')+1:]
layout = json.loads(spec)
D = layout['deck']
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.scene.unit_settings.system = 'METRIC'


class Skin:
    """Local (u, y, v) coordinates. Blender Z is up and local -Y is v."""
    def __init__(self, name):
        self.name = name
        self.points, self.faces, self.coats = [], [], []

    def face(self, col, *pts, lit=False):
        start = len(self.points)
        self.points.extend((x, -z, y) for x, y, z in pts)
        self.faces.append(tuple(range(start, start+len(pts))))
        self.coats.append((2 if lit else 0, col))

    def bake(self):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.points, [], self.faces)
        mesh.update()
        if mesh.validate():
            raise ValueError('Invalid UECO faces in '+self.name)
        obj = bpy.data.objects.new(self.name, mesh)
        bpy.context.collection.objects.link(obj)
        tint = mesh.color_attributes.new(name='Tint', type='BYTE_COLOR', domain='CORNER')
        for poly, (_, rgb) in zip(mesh.polygons, self.coats):
            colour = tuple(((rgb >> k) & 255)/255 for k in (16, 8, 0))+(1,)
            for j in poly.loop_indices:
                tint.data[j].color_srgb = colour
        mesh.calc_loop_triangles()
        rows = []
        for face in mesh.loop_triangles:
            if face.area < .00012:
                raise ValueError((self.name, face.polygon_index, 'thin triangle'))
            corners = []
            for idx in face.vertices:
                x, y, z = mesh.vertices[idx].co
                corners.append([round(x, 5), round(z, 5), round(-y, 5)])
            rows.append((*self.coats[face.polygon_index], *corners))
        return rows


shell, detail = Skin('UECO gallery and station approach'), Skin('UECO near joints and fittings')
SILVER, PEARL, FRAME = 0xB7C2C9, 0xDBDFDF, 0x748590
CHARCOAL, BASALT, PALE, TILE = 0x222F3A, 0x626970, 0xCFCDC8, 0xB1ADA4
LAMP, BRASS = 0xFFEFCB, 0xBE9549


def front(m, col, a, b, lo, hi, v, lit=False):
    m.face(col, (a,lo,v), (a,hi,v), (b,hi,v), (b,lo,v), lit=lit)


def lid(m, col, a, b, y, z, v, lit=False):
    m.face(col, (a,y,v), (b,y,v), (b,y,z), (a,y,z), lit=lit)


def side(m, col, u, lo, hi, z, v):
    m.face(col, (u,lo,z), (u,lo,v), (u,hi,v), (u,hi,z))


def post(m, col, u, v, bottom, top, r, n=8):
    def p(i,y):
        a = i*math.tau/n
        return (u+math.sin(a)*r,y,v+math.cos(a)*r)
    for i in range(n):
        m.face(col,p(i,bottom),p(i+1,bottom),p(i+1,top),p(i,top))


def mix(a,b,t):
    return a+(b-a)*t


def rail(p,q,h,k,glass=True):
    """Thin folded cap and opposite faces on the upright steel shoes."""
    x,z = p
    dx,dz = q[0]-x,q[1]-z
    length = math.hypot(dx,dz)
    def v(t,y,d=0):
        return (x+t*dx-dz*d/length, mix(h,k,t)+y, z+t*dz+dx*d/length)
    def bar(m, col, y, top, o):
        m.face(col,v(0,y,o),v(1,y,o),v(1,top,o),v(0,top,o))
    bar(shell,SILVER,1.015,1.095,.035)
    shell.face(PEARL,v(0,1.095,-.051),v(1,1.095,-.051),v(1,1.095,.051),v(0,1.095,.051))
    if glass:
        # Blue glass just above the stone kerb. Opaque tinted surfaces
        # share the exterior draw and stay below the eye line.
        bar(shell,0x71959F,.085,1.03,0)
        bar(detail,0x8BACB5,.72,.98,-.012)
        bar(shell,FRAME,.002,.14,.033)
    else:
        bar(detail,FRAME,.56,.61,0)
    n = max(1, round(length/(2.28 if glass else .85)))
    for i in range(n):
        t = i/n
        s = (.055 if glass else .041)/length
        detail.face(FRAME,v(t-s,0,.045),v(t-s,1.04,.045),v(t+s,1.04,.045),v(t+s,0,.045))
        detail.face(PEARL,v(t-s,0,-.045),v(t-s,1.04,-.045),v(t+s,1.04,-.045),v(t+s,0,-.045))


def terrace():
    # The west end of the drop exceeds 24 m on the game's decoded ground.
    # Continue the retaining wall into the site instead of lifting the road.
    shell.face(TILE,(-112,D,-68),(84,D,-68),(84,D,-54.4),(-105.1,D,-54.4))
    floor = layout['lowerFloor']
    # Keep roughly 2 metres of overlap on the hillside, even on the
    # diagonal return. The east end is close to the service yard grade.
    base = [(-112,-26.25), (-63,-16.5), (-14,-6.5), (84,-6.5)]
    for (x,h),(q,k) in zip(base,base[1:]):
        shell.face(0x858784,(x,h,-68),(x,D,-68),(q,D,-68),(q,k,-68))
    side(shell,0x92948E,84,-6.5,D,-68,-54.4)
    front(shell,0x92948E,80.1,84,-6.5,D,-54.4)
    shell.face(0x8E928D,(-112,-26.25,-68),(-105.1,-20.75,-54.4),(-105.1,D,-54.4),(-112,D,-68))

    # The edge of the lowest slab wraps around the west end of the slope.
    # A shadow joint and tapered concrete panels break up the exposed toe.
    front(shell,0xA29F96,-112,-14,floor-.37,floor,-68.09)
    lid(shell,PALE,-112,-14,floor,-68.09,-68)
    lid(shell,BASALT,-112,-14,floor-.37,-68.09,-68)

    def corner(t,y,projection):
        return (-112+6.9*t-.892*projection,y,-68+13.6*t+.452*projection)

    for y,h,offset,colour in ((floor-.37,floor,.09,0xADAAA0),
                              (floor-.51,floor-.37,.026,0x5F6362)):
        shell.face(colour,corner(0,y,offset),corner(1,y,offset),
                   corner(1,h,offset),corner(0,h,offset))
    for y,colour in ((floor,PALE),(floor-.37,BASALT)):
        shell.face(colour,corner(0,y,0),corner(1,y,0),corner(1,y,.09),corner(0,y,.09))
        shell.face(colour,corner(0,y,0),corner(0,y,.09),(-112,y,-68.09))
    shell.face(0xA29F96,corner(0,floor,.09),corner(0,floor-.37,.09),
               (-112,floor-.37,-68.09),(-112,floor,-68.09))
    front(shell,0x5F6362,-112,-14,floor-.51,floor-.37,-68.026)

    def footing(t):
        return -26.25+9.75*t+.25*max(0,t-1)

    # Form joints line up with the half-bays above. Each run follows
    # the foot of the wall so no horizontal stripe hangs off the hill.
    for i in range(22):
        t,w = (i+.01)/12,(i+.99)/12
        x,q = -112+49*t,-112+49*w
        lo,hi = footing(t),footing(w)
        stone = (0x92928C,0x9A9990,0x8E918C,0x98968E)[i%4]
        detail.face(stone,(x,lo,-68.03),(x,floor-.51,-68.03),
                    (q,floor-.51,-68.03),(q,hi,-68.03))
        if i:
            front(detail,0x626661,x-.074,x,lo,floor-.51,-68.035)
        for j in range(1,10):
            y = floor-.51-1.95*j
            if y<hi:
                break
            front(detail,0x70716C,x,q,y,y+.055,-68.048)
        if i<4:
            u,w = (i+.01)/4,(i+.99)/4
            detail.face(stone,corner(u,-26.25+5.5*u,.03),corner(w,-26.25+5.5*w,.03),
                        corner(w,floor-.51,.03),corner(u,floor-.51,.03))
            for j in range(1,10):
                y = floor-.51-1.95*j
                if y< -26.25+5.5*w:
                    break
                detail.face(0x70716C,corner(u,y,.048),corner(w,y,.048),
                            corner(w,y+.055,.048),corner(u,y+.055,.048))
    for i in range(24):
        x = -112+i*196/24
        q = x+196/24
        col = (0xABA8A0,0xB7B3AA,0xB1AFA9,0xB7B4AE)[i%4]
        front(shell,col,x,q,-1.8,D-.12,-68.03)
        front(detail,BASALT,x,x+.048,-1.8,D-.12,-68.055)
    # A single row of B1 bays, with a deeply shadowed lintel and side
    # reveals. Layers below the slab hold back the hill and have no glass.
    for i in range(12):
        x = -112+i*196/24+.65
        q = x+196/24-1.30
        a = -5.65
        front(shell,0x31404A,x,q,a,a+2.84,-68.047)
        front(detail,0x5F7078,x,q,a+2.48,a+2.72,-68.068)
        front(shell,0x465058,x-.05,q+.05,a+2.76,a+3.04,-68.08)
        for k in range(3):
            u = x+.07+k*2.44
            front(detail,0xA0A098,u,u+.12,a,a+2.81,-68.079)
        side(detail,0xACAAA1,x,a,a+2.76,-68.09,-68)
        side(detail,0x86867F,q,a,a+2.76,-68.09,-68)
        if i%3==1:
            front(detail,0xB1A58B,x+.35,x+2.35,a+2.15,a+2.28,-68.09,True)
    for y in [-5.81,-1.71,.31]:
        front(detail,0x797B79,-112,-14,y,y+.105,-68.085)
    # Preserve the old 400 mm edge projection outside both openings.
    lip = layout['lip']
    low,high,v = D-lip['bottom'], D-lip['top'], lip['front']
    for a,b in ((-112,lip['end']),(3.8,14),(22,84)):
        front(shell,PALE,a,b,low,high,v)
        lid(shell,PEARL,a,b,high,v,-68)
        lid(shell,BASALT,a,b,low,v,-68)
        for x in (a,b):
            side(shell,TILE,x,low,high,v,-68)
    for z in [-65.85,-62.23,-58.5]:
        lid(detail,0x8C8D88,-106.95,83.9,D+.016,z,z+.05)
    for i in range(50):
        u = -105+i*3.79
        lid(detail,0x888986,u,u+.044,D+.014,-67.95,-54.4)
    # A continuous cross aisle leads to four lobby doors from either access.
    for x in [-24,-12,0,12]:
        lid(detail,BRASS,x-.155,x+.155,D+.028,-65.35,-61.06)
        lid(detail,0xCEAB61,x-1.44,x+1.44,D+.029,-61.38,-61.04)
    lid(detail,BRASS,-24.15,18.15,D+.024,-65.62,-65.33)
    for p,q in layout['edges']:
        rail(p,q,D,D)


def stairway():
    conf = layout['stair']
    angle = math.radians(conf['angle'])
    c, s = math.cos(angle), math.sin(angle)
    w = conf['half']
    run, rise, count = conf['run'],conf['rise'],conf['count']
    first = run*count
    second = first+conf['landing']
    end = first+second

    def p(t,y,k):
        return (conf['u']+t*c-k*s,y,conf['v']+t*s+k*c)

    def surface(t,q,y,c):
        shell.face(c,p(t,y,-w),p(t,y,w),p(q,y,w),p(q,y,-w))
        for k in (-w,w):
            shell.face(TILE,p(t,-4,k),p(t,y,k),p(q,y,k),p(q,-4,k))

    for start,f in ((0,2),(second,1)):
        for i in range(count):
            t = start+run*i
            q = t+run
            y = D-rise*(count*f-i)
            surface(t,q,y,PALE if i%2 else 0xC3BEB6)
            shell.face(0xA9A499,p(q,y,-w),p(q,y,w),p(q,y+rise,w),p(q,y+rise,-w))
            detail.face(BASALT,p(t+.025,y+.018,-w),p(t+.025,y+.018,w),
                        p(t+.075,y+.018,w),p(t+.075,y+.018,-w))
            if i%3==0:
                for k in (-1.71,1.39):
                    detail.face(LAMP,p(q-.009,y+.05,k),p(q-.009,y+.12,k),
                                p(q-.009,y+.12,k+.32),p(q-.009,y+.05,k+.32),lit=True)
    surface(first,second,D-count*rise,0xC5C0B6)
    shell.face(TILE,p(0,-4,-w),p(0,-4,w),p(0,D-2*count*rise,w),p(0,D-2*count*rise,-w))
    for k in (-w,w):
        for t,q,y,Y in ((0,first,D-2*count*rise,D-count*rise),
                        (first,second,D-count*rise,D-count*rise),
                        (second,end,D-count*rise,D)):
            rail(p(t,y,k)[::2],p(q,Y,k)[::2],y,Y,False)
            n = max(1,round((q-t)/.27))
            for i in range(n):
                z, h = mix(t,q,i/n),mix(y,Y,i/n)
                detail.face(PEARL,p(z,h-.23,k),p(z,h+1.06,k),
                            p(z+.043,h+1.06,k),p(z+.043,h-.23,k))
    # Tapered landing turns the side stair toward the doors.
    points = layout['landing']
    shell.face(PALE,*[(x,D,z) for x,z in points])
    for i in (0,1,3):
        x,z = points[i]
        u,v = points[i+1]
        shell.face(TILE,(x,-3,z),(x,D,z),(u,D,v),(u,-3,v))
    lid(detail,BRASS,1.25,1.56,D+.031,-72.25,-65.34)
    lid(detail,0xCDAD69,-.70,-.38,D+.033,-73.13,-69.67)

    # Narrow planted embankment between the stair and the tall court.
    # Its colour bands and staggered peaks read as foliage at low cost.
    (x,z),(X,Z),_,_ = layout['planting']
    side(shell,0x737770,x,-5,-.50,z,-68)
    side(shell,0x737770,X,-5,2.48,Z,-68)
    for k in range(12):
        u = mix(layout['planting'][0][0],X,k/12)
        y = -.52+.25*k
        v = -69.46+.082*k
        shell.face(0x7F817B,(u,-5,v),(u,y,v),(u+.75,y+.25,v+.082),(u+.75,-5,v+.082))
        shell.face(0x566644,(u,y,v),(u+.75,y+.25,v+.082),(u+.75,y+.29,-68),(u,y+.05,-68))
        for j in (0,1):
            x,z = u+.2+.37*j,v+.27+j*.15
            top = (x+.05,y+.4+.22*math.sin(k*4+j)**2,z)
            for m in range(4):
                def leaf(i):
                    return (x+.42*math.cos(i*math.pi*.5),y+.08,z+.34*math.sin(i*math.pi*.5))
                colour = (0x5E753D,0x83924A,0x5B733C,0x92A152)[(k+2*j+m)%4]
                detail.face(colour,leaf(m),leaf(m+1),top)


    # The two small crowns sit behind the rail, high enough to clear the
    # steps and well inside the white cornice. Leave the glass doors clear.
    def crown(u,v,y,r,palette,phase):
        def node(i,level):
            angle = math.tau*(i+phase+level*.32)/7
            radius = r*(.86+.14*math.sin(3*angle))*(1-.23*level)
            return (u+radius*math.cos(angle),y+r*(.53*level+.15*math.cos(5*angle)),
                    v+.72*radius*math.sin(angle))
        for j in range(7):
            p,q = node(j,0),node(j+1,0)
            s,t = node(j,1),node(j+1,1)
            detail.face(palette[0],p,q,(u,y-.46*r,v))
            detail.face(palette[1+(j%2)],q,p,s,t)
            detail.face(palette[2+(j%2)],s,t,(u+r*.11,y+.91*r,v))
    for i,(u,v,h) in enumerate(((-9.95,-68.67,4.65),(-5.80,-68.43,4.08))):
        post(detail,0x625141,u,v,-.56,h+.32,.086,6)
        greens = (0x384834,0x4A653D,0x58773F,0x778B50)
        russet = (0x654534,0x904C36,0xA3613D,0xAE744D)
        spread = 1.52 if not i else 1.18
        for j,(x,z,k,r) in enumerate(((-.82,.06,.22,.82),(.73,.09,.36,.92),(-.24,-.31,.93,1.04),
                                       (.25,-.50,.04,.74),(-.13,.39,.43,.95),(-1.2,-.27,.55,.60),
                                       (.63,-.20,.95,.54),(-.63,-.32,.02,.49),(1.14,.02,.04,.44))):
            x *= spread * (-1 if i else 1)
            if abs(x)>.7:
                detail.face(0x584D41,(u-.065,h-1.51,v),(u+.065,h-1.51,v),
                            (u+x+.04,h+k,z+v),(u+x-.04,h+k,z+v))
            crown(u+x,v+z,h+k,r*(1.17 if not i else 1),russet if i else greens,j*.57)
    # Horizontal joints in the stonework below the feet of the balusters.
    for y in (-1.35,-.52,.31,1.14,1.97):
        t = (y-D+count*rise*2)/rise*run
        if y>=D-count*rise:
            t += conf['landing']
        t = max(0,math.ceil(t/run)*run+.08)
        if t<end:
            detail.face(0x8A8981,p(t,y,-w-.018),p(end,y,-w-.018),
                        p(end,y+.027,-w-.018),p(t,y+.027,-w-.018))
        x,z = points[0]
        front(detail,0x8A8981,x,3.8,y,y+.027,z-.018)

def station_ramp():
    spec = layout['walk']
    x, X, z, v = [spec[k] for k in ('left','right','start','end')]
    y = D-spec['drop']

    def point(u,q,o=0):
        return (u,mix(y,D,(q-z)/(v-z))+o,q)
    shell.face(PALE,point(x,z),point(x,v),point(X,v),point(X,z))
    front(shell,TILE,x,X,.1,y,z)
    for u in (x,X):
        shell.face(TILE,(u,.1,z),(u,.1,v),point(u,v),point(u,z))
        rail([u,z],[u,v],y,D)
    for i in range(1,9):
        q = z+i*.92
        detail.face(0x8B8881,point(x,q,.015),point(X,q,.015),point(X,q+.035,.015),point(x,q+.035,.015))
    detail.face(BRASS,point(17.85,z+.27,.026),point(17.85,v,.026),
                point(18.15,v,.026),point(18.15,z+.27,.026))
    lid(detail,BRASS,17.85,18.15,D+.026,v,-65.33)
    for q in (z+.05,z+.14,z+.23):
        detail.face(BASALT,point(x,q,.016),point(X,q,.016),point(X,q+.05,.016),point(x,q+.05,.016))


def gallery():
    # Use the exact edge samples from the packed roof. The glass rises
    # outward from the sill on both sides of the entrance.
    rim = layout['rim']

    def head(x):
        for (u,h),(q,k) in zip(rim,rim[1:]):
            if x<=q:
                return mix(h,k,(x-u)/(q-u))-.78
        raise ValueError(x)

    # Ends of the upper glass fold in to meet the retained side walls.
    def wall(x,t,d=0):
        lo = min(1,max(0,(abs(x+8)-18)/10))
        offset = -60.69+lo*2.48
        depth = mix(offset,-62.18,t)
        return (x,mix(7.22,head(x),t),depth-d)

    def pane(m,col,l,r,b,t,d=0,lit=False):
        m.face(col,wall(l,b,d),wall(l,t,d),wall(r,t,d),wall(r,b,d),lit=lit)

    sky = (0x2B4B65,0x3C6484,0x4E7C9E,0x6699BA,0x87ACC5)
    for lo,hi,n in ((-105.1,-30,34),(-30,14,22),(14,80.1,30)):
        for k in range(n):
            x,u = mix(lo,hi,k/n),mix(lo,hi,(k+1)/n)
            m = (x+u)/2
            c = (0,0x020304,0x060807,0x040506)[(k*7+k//3)%4]
            for j,s in enumerate(sky):
                pane(shell,s+c,x,u,j/5,(j+1)/5)
                if j:
                    pane(detail,0x2D4557,x,u,j/5-.003,j/5+.003,.023)
                if j in (0,2) and ((k+2*j)%11==2 or (k//3+j)%13==1):
                    pane(detail,0xAFAB96,x+.12,u-.18,j/5+.14,j/5+.165,.036,True)
            # A deep aluminium blade on the large raked windows, fine
            # recessed gaskets across the central sign and door bays.
            broad = not -23<m<7
            depth = .4 if broad else .12
            width = .19 if broad else .079
            shade = 0xAAC0CF if broad else 0x465D70
            pane(shell,shade,x,x+width,0,1,depth)
            for t,colour in ((x,0x486579),(x+width,0x697E8D)):
                detail.face(colour,wall(t,0),wall(t,1),wall(t,1,depth),wall(t,0,depth))
            if broad:
                pane(detail,PEARL,x+.01,x+.075,0,1,depth+.02)
            # Bottom and upper reveals under the swept white roof.
            sill = -60.6 if -30<m<14 else -54.4
            shell.face(0x929EA4,(x,7.22,sill),wall(x,0),wall(u,0),(u,7.22,sill))
            pane(shell,0x5E707B,x,u,0,.025,depth+.035)
            shell.face(FRAME,wall(x,1),wall(u,1),(u,head(u),-63),(x,head(x),-63))
            shell.face(PEARL,(x,head(x),-63.035),(x,head(x)+.88,-63.035),
                       (u,head(u)+.88,-63.035),(u,head(u),-63.035))
            detail.face(SILVER,(x,head(x),-63.06),(x,head(x)+.89,-63.06),
                        (x+.042,head(x)+.89,-63.06),(x+.042,head(x),-63.06))
    for x in (-105.1,80.1):
        shell.face(0x52748E,(x,7.22,-54.4),wall(x,0),wall(x,1),(x,head(x),-54.4))
        for j in range(1,5):
            detail.face(FRAME,wall(x,j/5),wall(x,j/5+.006),
                        (x,wall(x,j/5+.006)[1],-54.4),(x,wall(x,j/5)[1],-54.4))

    # A setback under the gallery gives the colonnade a clear cross aisle.
    for a,b,n in ((-105.1,-30,30),(14,80.1,26)):
        for i in range(n):
            x,u = mix(a,b,i/n),mix(a,b,(i+1)/n)
            front(shell,(0x355C6F,0x314F64,0x44657B,0x3F6070)[i%4],x,u,.16,7.22,-54.4)
            front(detail,SILVER,x,x+.077,D,7.22,-54.47)
            front(detail,0x8BA2AF,x,u,5.37,5.44,-54.5)
            front(shell,0xA19376 if i%7==2 else 0x355065,x+.07,u,5.51,6.84,-54.425,i%7==2)
        front(shell,FRAME,a,b,D,D+.22,-54.51)
        front(shell,0x74838C,a,b,6.85,7.22,-54.5)
    for x in layout['columns']:
        post(shell,SILVER,x,-58.25,D,7.25,.23)
        post(detail,FRAME,x,-58.25,D,D+.2,.25)
        post(detail,0x92A3AD,x,-58.25,5.04,5.10,.242)
        post(detail,PEARL,x,-58.25,7.11,7.20,.31)

    # Edge rails holding individual metal sign letters, not a billboard.
    for h in (18.97,20.18):
        front(shell,FRAME,-18.23,2.23,h,h+.063,-63.38)
    for i in range(10):
        x = -18+i*2.23
        front(shell,0x687587,x-.045,x+.045,18.27,20.25,-63.35)
        side(detail,FRAME,x,18.59,18.71,-63.46,-62.68)


def lobby():
    # Four paired sliders set off by side lights. Narrow warm strips,
    # pulls and returns stay readable under the wood-lined canopy.
    for x in (-30,14):
        side(shell,0x426377,x,D,7.22,-60.61,-54.4)
        for j in range(3):
            q = -60.55+j*2
            side(detail,SILVER,x+.012,D,7.22,q,q+.084)
    for i in range(22):
        x = -30+i*2
        front(shell,(0x2A4551,0x345263,0x3F5E6B)[i%3],x,x+2,D,7.25,-60.6)
        front(shell,SILVER,x,x+.084,D+.03,7.17,-60.68)
        front(detail,FRAME,x,x+2,D+.88,D+.96,-60.7)
        front(detail,0x97A9AE,x,x+2,5.37,5.45,-60.7)
        front(shell,0x33444C,x,x+2,D,D+.16,-60.71)
    for cx in (-24,-12,0,12):
        for a,b in ((cx-1.56,cx),(cx,cx+1.56)):
            front(shell,0x213B45,a,b,D+.05,5.3,-60.77)
            front(detail,0x6C8C95,a+.1,b-.1,D+.8,D+.87,-60.82)
            front(detail,PEARL,a+.09,b-.09,D+1.6,D+1.685,-60.82)
            front(detail,0x6F7776,a,b,D+.023,D+.19,-60.81)
        for q in (cx-1.63,cx,cx+1.63):
            front(shell,PEARL,q-.08,q+.08,D,5.39,-60.91)
            side(detail,FRAME,q+.08,D,5.37,-60.92,-60.71)
        for q in (cx-.22,cx+.22):
            front(detail,SILVER,q-.028,q+.028,D+.77,D+1.51,-60.99)
            for y in (D+.8,D+1.46):
                side(detail,CHARCOAL,q,y,y+.058,-61,-60.78)
        front(shell,FRAME,cx-1.72,cx+1.72,5.33,5.65,-60.96)
        front(shell,LAMP,cx-1.61,cx+1.61,5.45,5.56,-61,True)
        front(shell,0xA49168,cx-1.54,cx+1.54,5.71,6.43,-60.73,True)
        lid(detail,BASALT,cx-1.63,cx+1.63,D+.014,-61.57,-60.88)

    front(shell,0x29343F,-31.5,15.5,6.76,7.59,-64.42)
    lid(shell,FRAME,-31.5,15.5,7.59,-64.42,-58.04)
    lid(shell,0x9D795B,-31.5,15.5,6.76,-64.42,-58.04)
    for x in (-31.5,15.5):
        side(shell,CHARCOAL,x,6.76,7.59,-64.42,-58.04)
    for i in range(19):
        x = -31.5+i*2.47
        front(detail,0x475664,x,x+.038,6.78,7.58,-64.45)
    for i in range(13):
        v = -64.36+i*.28
        lid(detail,0xBB9068 if i%3 else 0xC29770,-31.48,15.48,6.74,v,v+.25)
    for v in (-64.02,-61.68):
        for i in range(23):
            x = -30.27+i*2.03
            lid(detail,0x595C5D,x-.21,x+.21,6.72,v-.15,v+.15)
            lid(detail,LAMP,x-.142,x+.142,6.705,v-.084,v+.084,True)
    front(detail,0xF4CA80,-31.46,15.46,6.78,6.822,-64.45,True)


terrace()
stairway()
station_ramp()
gallery()
lobby()
Path(out).write_text(json.dumps([shell.bake(),detail.bake()],separators=(',',':')))
