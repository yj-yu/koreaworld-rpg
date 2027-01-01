"""Pohang KTX forecourt. Run through scripts/gen-pohang-details.mjs.

Pohang_Station_20150505_121822.jpg shows rounded sheet metal, a tall
dark glazed bay, the splayed return and two tiers of sheltered paths.
Pohang_station_exit_1.jpg informs the glass leaves and stainless jambs.
The number, widths and depths of the bays are model estimates.
"""
import json
from math import cos, pi, sin, sqrt
from pathlib import Path
from sys import argv

import bpy
from mathutils import Vector

src, dst = map(Path, argv[argv.index('--') + 1:])
plan = json.loads(src.read_text(encoding='utf8'))
paint = plan['colours']
length = plan['length']
vertices, faces, tags = [], [], []


def ceiling(x):
    # Height under the original folded roof, measured from the paving.
    z = x / length
    return plan['north']*(1-z) + plan['south']*z


def face(points, colour, fine=False):
    # Looking at the hall, x goes left to right and +v points to the square.
    i = len(vertices)
    vertices.extend((x, -z, y) for x, y, z in points)
    faces.append(tuple(range(i, len(vertices))))
    tags.append((int(fine), paint[colour]))


def front(l, r, y, h, z, c, fine=False):
    face([(l,y,z), (r,y,z), (r,h,z), (l,h,z)], c, fine)


def side(x, a, b, y, h, c, fine=False):
    face([(x,y,a), (x,h,a), (x,h,b), (x,y,b)], c, fine)


def flat(l, r, a, b, y, c, fine=False):
    face([(l,y,a), (l,y,b), (r,y,b), (r,y,a)], c, fine)


def panel(l, r, y, h, a, b, c, fine=False, back=False):
    # A closed return on either end, open to the wall at the back.
    front(l,r,y,h,b,c,fine)
    side(r,a,b,y,h,c,fine)
    side(l,b,a,y,h,c,fine)
    flat(l,r,a,b,h,c,fine)
    flat(l,r,b,a,y,c,fine)
    if back:
        front(r,l,y,h,a,c,fine)


def tube(p, q, radius, c, fine=False, n=5):
    p, q = Vector(p), Vector(q)
    axis = (q-p).normalized()
    u = axis.cross(Vector((0,1,0) if abs(axis.y)<.94 else (0,0,1))).normalized()
    v = axis.cross(u)
    rim = [(u*cos(a*2*pi/n)+v*sin(a*2*pi/n))*radius for a in range(n)]
    for j, b in enumerate(rim):
        a = rim[j-1]
        face([p+a, p+b, q+b, q+a], c, fine)


def forecourt():
    l, r, curb = plan['left'], plan['right'], plan['curb']
    x0,x1,end=plan['path']
    panel(l,r,-.7,0,.35,curb,'paver')
    panel(x0,x1,-.7,0,curb,end,'paver')
    for a,b in [(x0+.03,x0+.23),(x1-.23,x1-.03)]:
        flat(a,b,curb,end,.011,'sand')
    for k in range(3):
        a=curb+1.72+k*2.34
        flat(x0+.26,x1-.26,a,a+.105,.009,'sand',True)
    # Faint grout, with a pale curb outside the slim posts.
    for a,b in [(l,x0),(x1,r)]:
        flat(a,b,curb-.19,curb,.009,'sand')
    flat(x0,x1,end-.19,end,.009,'sand')
    for v in [2.43,3.62]:
        flat(l,r,v,v+.111,.012,'sand',True)
    for x in [10.64,18.15]:
        flat(x-.28,x+.28,1.1,curb,.01,'sand')
        flat(x-.28,x+.28,curb,end,.01,'sand')
    for i in range(1,20):
        a=l+(r-l)*i/20
        flat(a-.013,a+.013,.4,curb-.2,.006,'joint',True)
    for z in [1,2.22,3.9,5.35,6.80]:
        flat(l,r,z-.014,z+.014,.006,'joint',True)
    # Broken yellow ribs link the three threshold studs.
    for v in [2.96,3.07,3.18]:
        flat(8,44.2,v,v+.065,.017,'amber',True)
    for x in plan['doors']:
        for k in [-.11,0,.11]:
            flat(x+k-.035,x+k+.035,1.49,2.92,.015,'amber',True)
            if x==plan['doors'][0]:
                flat(x+k-.035,x+k+.035,3.29,end-.22,.015,'amber',True)
        for z in [1.66,3.11]:
            flat(x-.44,x+.44,z-.19,z+.19,.021,'yellow')
            for j in range(7):
                a=x-.37+j*.119
                flat(a,a+.041,z-.14,z+.14,.027,'amber',True)


def hall_glass():
    # Storey-height sheets behind the truss. Avoid repeating window walls
    # in the depth of the projecting upper drum.
    for i in range(19):
        a,b=length*i/19,length*(i+1)/19
        y0,y1=ceiling(a)+.04,ceiling(b)+.04
        for j,(lo,hi) in enumerate([(0,4.35),(4.35,8.6),(8.6,12.85),(12.85,16.8),(16.8,25)]):
            colour=['sky','storm','cold','steelblue'][(i*5+j*7+i//3)%4]
            face([(a,lo,0),(b,lo,0),(b,min(y1,hi),0),(a,min(y0,hi),0)],colour)
        panel(a-.047,a+.047,0,y0-.02,.01,.18,'mullion',False)
        front((a+b)/2-.03,(a+b)/2+.03,.12,(y0+y1)/2-.06,.06,'silver',True)
    for j,h in enumerate([.24,2.23,4.29,6.55,8.52,10.84,12.78,14.95,16.72,18.32]):
        front(0,length,h,h+(.14 if j%2==0 else .055),.09,'cross',j%2==1)
    # Tall steel tree columns rise beyond the shelter. They return into
    # the glazing plane at the bottom, so the walk remains unobstructed.
    for x in [4.2,23.2,35.8,46.55]:
        top=ceiling(x)
        tube((x,4.1,.31),(x,top,.48),.185,'chalk',False,8)
        tube((x,5,.31),(x,top,1.81),.08,'steel',True,5)
        for h in [5.1,8.2,11.3,14.4]:
            tube((x,h,.34),(x,h+2.85,.34+(h-2.1)*.08),.048,'silver',True,4)
    # White diagonal braces seen immediately to the right of the name.
    for a in [23.2,24.92]:
        tube((a,9,.58),(a,ceiling(a),.66),.115,'chalk',False,6)
    for j in range(4):
        a,b=(23.2,24.92) if j%2==0 else (24.92,23.2)
        h=9.2+2.74*j
        tube((a,h,.61),(b,h+2.74,.61),.106,'chalk',True,5)


def crown():
    # A standing seam follows the overhanging white roof across the glass.
    # Use the roof's actual incline at each station along this roll.
    def strip(x,t):
        a=pi*t*.5
        return (x,ceiling(x)+.49+1.04*sin(a),2.18+1.12*cos(a))

    front_points=[]
    for j in range(9):
        x=length*j/8
        front_points.append((x,ceiling(x)+.49,3.30))
        if not j:
            continue
        last=length*(j-1)/8
        for k in range(6):
            face([strip(last,k/6),strip(x,k/6),strip(x,(k+1)/6),strip(last,(k+1)/6)],'alloy')
        face([(last,ceiling(last)-.10,3.3),(x,ceiling(x)-.10,3.3),
              front_points[j],front_points[j-1]],'silver')
        face([(last,ceiling(last)-.10,3.3),(last,ceiling(last)-.10,1.8),
              (x,ceiling(x)-.10,1.8),(x,ceiling(x)-.10,3.3)],'under')
        face([strip(last,1),strip(x,1),(x,ceiling(x)+1.47,1.67),
              (last,ceiling(last)+1.47,1.67)],'alloy')
    for i in range(128):
        x=(i+.5)*length/155
        def groove(x,y,v):
            return (x,y+.015,v+.018)
        for j in range(3):
            face([groove(*strip(q,t)) for q,t in [(x-.031,j/3),(x+.031,j/3),
                  (x+.031,(j+1)/3),(x-.031,(j+1)/3)]],'reveal',True)
        front(x-.035,x+.035,ceiling(x)-.09,ceiling(x)+.5,3.319,'reveal',True)

    # Seen from the square the return starts narrow at ground level and
    # flares asymmetrically at the fold. Model both faces and the soffit.
    def flare(k,t):
        h=ceiling(length)-.068
        y=h*(1-(1-t)**2)
        left=50.26-10.78*t**4.25
        right=53.34+4.22*t**3.5
        x=left+(right-left)*k
        return (x,y+(ceiling(min(x,length))-h+.11)*t,2.83+.46*t+.13*sin(pi*k))
    for j in range(10):
        t=j/10
        for a,b in [(0,.36),(.36,.69),(.69,1)]:
            face([flare(a,t),flare(b,t),flare(b,t+.1),flare(a,t+.1)],'silver')
        for k in [0,1]:
            x,y,v=flare(k,t)
            a,b,c=flare(k,t+.1)
            face([(x,y,-1),(x,y,v),(a,b,c),(a,b,-1)],'return')
    for i in range(23):
        k=(i+.5)/23
        for j in range(7):
            def rib(a,t):
                x,y,v=flare(a,t)
                return (x,y,v+.022)
            face([rib(k-.004,j/7),rib(k+.004,j/7),
                  rib(k+.004,(j+1)/7),rib(k-.004,(j+1)/7)],'reveal',True)
    # Seal the north abutment with a shallow stone soffit.
    face([(0,0,.18),(1.93,0,.25),(2.8,ceiling(3),3.29),(0,ceiling(0)+.02,3.29)],'stone')
    face([(0,0,0),(0,0,.18),(0,ceiling(0)+.02,3.29),(0,ceiling(0)+.02,0)],'return')
    face([(1.93,0,.25),(1.93,0,0),(2.8,ceiling(3),0),(2.8,ceiling(3),3.29)],'stone')
def drum():
    # Round the two vertical corners behind the original Korean lettering.
    profile=[(6.2,.21)]
    for i in range(1,6):
        a=pi*i/10
        profile.append((8.03-1.83*cos(a),.21+1.83*sin(a)))
    for i in range(1,8):
        profile.append((8.03+12.74*i/7,2.04))
    for i in range(1,6):
        a=pi*i/10
        profile.append((20.77+1.83*sin(a),.21+1.83*cos(a)))
    for i in range(len(profile)-1):
        a,v=profile[i]; b,w=profile[i+1]
        low,high=8.76,ceiling(a)-1.16
        face([(a,low,v),(b,low,w),(b,ceiling(b)-1.16,w),(a,high,v)],'ink')
        face([(a,low,v),(a,low,.02),(b,low,.02),(b,low,w)],'cross')
        face([(a,high,v),(b,ceiling(b)-1.16,w),(b,ceiling(b)-1.16,.02),(a,high,.02)],'under')
        for j in range(7):
            y=8.88+j*1.55
            face([(a,y,v+.024),(b,y,w+.024),(b,y+.075,w+.024),(a,y+.075,v+.024)],'trim',j%2==1)
        front(a-.04,a+.04,low,high,v+.03,'trim',True)
    for y in [12.47,16.55]:
        panel(8.8,20,y,y+.10,2.03,2.25,'mullion',True)
    for x in [9.18,12.68,16.08,19.62]:
        front(x-.054,x+.054,12.3,16.8,2.19,'mullion',True)


def return_bay():
    # The second rounded curtain wall is visible to the right of the
    # rolled corner. Its hidden depth is estimated from the folded wing.
    profile=[(52.7,.28),(53.0,1.04),(53.4,1.18)]
    for i in range(1,14):
        x=53.4+21.85*i/13
        profile.append((x,1.18-.189*(x-53.4)))
    profile += [(75.61,-3.18),(75.89,-3.69),(75.94,-4.51)]
    # A cool band at first-floor level with small, recessed transoms.
    for i,((x,v),(a,b)) in enumerate(zip(profile,profile[1:])):
        def window(y,h,offset,c,fine=False):
            face([(x,y,v+offset),(a,y,b+offset),(a,h,b+offset),(x,h,v+offset)],c,fine)
        window(8.26,15.09,0,'bay')
        window(7.85,8.24,-.04,'under')
        window(15.09,15.31,-.06,'trim')
        window(8.78,9.99,.012,'shade' if i%4 else 'shutter',i%4!=0)
        for k in range(8):
            h=8.22+.966*k
            window(h,h+(.111 if k==2 else .079),.045,'silver' if k in [0,2,7] else 'trim',k not in [0,2,7])
        for h in [7.85,15.31]:
            face([(x,h,v-.04),(a,h,b-.04),(a,h,b-2),(x,h,v-2)],'under')
        if 3<=i<=8:
            window(7.98,8.76,.063,'chalk')
        front(x-.046,x+.046,8.28,15.12,v+.049,'steel',i%2==1)
    # The metal fold rolls around the shoulder. Taper the empty end
    # into the underside of the original roof, without another building.
    profile=[(52.77,3.3,ceiling(length)),(54.9,3.23,ceiling(length)+.06),
             (57.55,3.23,ceiling(length)+.14),(59.55,2.01,ceiling(length)+.22),
             (61.43,.38,ceiling(length)+.39),(67.85,-.65,ceiling(length)+.72),
             (76.42,-2.01,ceiling(length)+1.13)]
    for (x,v,h),(a,b,j) in zip(profile,profile[1:]):
        def p(x,v,h,t):
            return (x,h+.25+1.13*sin(t*pi/2),v+1.17*(cos(t*pi/2)-1))
        for k in range(5):
            face([p(x,v,h,k/5),p(a,b,j,k/5),p(a,b,j,(k+1)/5),p(x,v,h,(k+1)/5)],'alloy')
        face([(x,h+.25,v),(a,j+.25,b),(a,j-.14,b),(x,h-.14,v)],'silver')
        face([(x,h-.14,v),(a,j-.14,b),(a,j-.14,b-2.2),(x,h-.14,v-2.2)],'under')
        face([p(x,v,h,1),p(a,b,j,1),(a,j+1.33,b-2.63),(x,h+1.33,v-2.63)],'silver')
        n=round((a-x)/.31)
        for k in range(n):
            t=(k+.5)/n
            r=x+(a-x)*t;w=v+(b-v)*t;y=h+(j-h)*t
            for i in range(3):
                face([p(r+d,w+.035,y,f/3) for d,f in [(-.031,i),(.031,i),(.031,i+1),(-.031,i+1)]],'reveal',True)


def passages():
    for x in plan['doors']:
        l,r=x-3.13,x+3.13
        for a in [l,r]:
            side(a,0,1.42,0,3.43,'smoke')
            panel(a-.086,a+.086,0,3.5,1.38,1.55,'steel',False)
            front(a-.057,a+.057,.12,3.48,1.562,'chalk',True)
            side(a+.016,.22,1.37,1.01,1.09,'stripe',True)
        panel(l-.11,r+.11,3.38,3.81,.02,1.54,'chalk')
        front(l-.10,r+.10,3.46,3.54,1.565,'under',True)
        flat(x-2.42,x+2.42,1.39,1.53,3.36,'lamp',True)
        for j in range(4):
            a=l+.09+1.52*j
            b=a+1.5
            v=1.46 if j in [0,3] else 1.39
            front(a,b,0,2.86,v,'door' if j in [1,2] else 'smoke')
            front(a,b,2.86,3.37,v-.06,'sky')
            front(a,b,.04,.21,v+.014,'steel',True)
            front(a,b,1.14,1.218,v+.02,'stripe')
            front(a,b,1.25,1.28,v+.02,'chalk',True)
            front(a,b,2.78,2.88,v+.022,'mullion')
            if j:
                panel(a-.04,a+.047,0,3.38,1.26,1.53,'silver')
            if j in [1,2]:
                q=a+.15 if j==1 else b-.15
                panel(q-.031,q+.031,.87,1.82,1.39,1.55,'steel',True)
            # Highlights follow the steel edge, with warm ceiling strips
            # behind the glass of each vestibule.
            front(a+.12,b-.12,2.94,2.995,v-.036,'warm',True)
            face([(a+.1,.34,v+.011),(a+.27,.34,v+.011),
                  (b-.22,2.74,v+.011),(b-.39,2.74,v+.011)],'reflection',True)
        # Keep the transom on the outside plane of the closing leaves.
        for z in [1.445,1.552]:
            front(l+.1,r-.1,3.24,3.31,z,'silver',True)
        for x0 in [l+.31,r-.31]:
            panel(x0-.105,x0+.105,1.23,1.63,1.44,1.51,'mullion',True)
            front(x0-.072,x0+.072,1.31,1.55,1.514,'trim',True)
            front(x0-.041,x0+.041,1.47,1.50,1.521,'warm',True)
        panel(l+.1,r-.1,2.78,2.9,1.39,1.52,'steel')
        panel(x-.14,x+.14,2.70,2.85,1.51,1.568,'mullion',True)
        flat(l,r,1.49,1.53,.017,'trim',True)


def shelter():
    for x in plan['posts']:
        tube((x,0,4.85),(x,4.45,4.85),.153,'chalk',False,8)
        tube((x,0,4.85),(x,.47,4.85),.18,'steel',True,8)
        panel(x-.076,x+.076,4.08,4.32,.05,5.88,'chalk',False,True)
        for v in [1.05,5.84]:
            tube((x,4.97,4.85),(x,4.45,v),.041,'silver',True,4)
        tube((x,4.3,4.85),(x,5.03,4.85),.075,'chalk',True,5)
    for v in [.25,3.7,5.81]:
        panel(2.8,47.9,4.23,4.47,v,v+.12,'chalk',False,True)
        front(2.8,47.9,4.25,4.29,v+.14,'joint',True)
    for i in range(33):
        a,b=(2.8+45.1*j/33 for j in [i,i+1])
        flat(a,b,.09,5.76,4.39,'jade' if i%2 else 'mint')
        flat(a,a+.082,.09,5.76,4.45,'chalk',True)
        side(a,.09,5.76,4.27,4.45,'chalk',True)
        if i%2==1:
            flat(a+.13,b-.12,3.52,3.72,4.21,'lamp')
    # The higher shelter is perpendicular to the doors, over a clear
    # central aisle. The uprights project above both canopies for the ties.
    for x in plan['high']:
        for v in [4.85]+plan['highRows']:
            tube((x,0 if v>5 else 4.38,v),(x,8.27,v),.159,'chalk',False,8)
            tube((x,8.17,v),(x,8.32,v),.17,'silver',True,6)
            tube((x,8.19,v),(14.4,7.49,v),.044,'steel',True,5)
        for a,b in [(7.57,10.48),(13.56,10.48),(13.56,17.52)]:
            tube((x,8.19,a),(x,7.38,b),.052,'steel',True,5)
        panel(x-.091,x+.091,6.96,7.33,3.86,17.61,'chalk',False,True)
    for j in range(17):
        v=3.56+.872*j
        panel(9.61,19.19,7.22,7.49,v,v+.106,'chalk',False,True)
        if j<16:
            flat(9.65,19.17,v,v+.873,7.38,'mint')
    for j in range(9):
        x=9.71+j*1.163
        flat(x,x+.075,3.51,17.61,7.41,'silver',True)
        if j%2:
            for v in [5.01,9.43,13.79]:
                flat(x,x+.126,v,v+3.4,7.19,'lamp',True)


for build in [forecourt,hall_glass,crown,drum,return_bay,passages,shelter]:
    before=len(faces)
    build()
    print(build.__name__, sum(len(p)-2 for p in faces[before:]), 'triangles')

mesh=bpy.data.meshes.new('Pohang Station canopy and rolled fascia')
mesh.from_pydata(vertices, [], faces)
mesh.update()
if mesh.validate():
    raise ValueError('Malformed station mesh')
obj=bpy.data.objects.new(mesh.name,mesh)
bpy.context.scene.collection.objects.link(obj)
mesh.calc_loop_triangles()
triangles=[]
for tri in mesh.loop_triangles:
    detail, shade=tags[tri.polygon_index]
    xyz=[]
    for i in tri.vertices:
        x,z,y=mesh.vertices[i].co
        xyz.append([round(x,5),round(y,5),round(-z,5)])
    triangles.append([detail,shade,*xyz])
dst.write_text(json.dumps(triangles,separators=(',',':')),encoding='utf8')
