"""Cheonan Intercity Terminal, exterior infill in metres.

Keep both wings, roof plant and deposited outline. Build the shopfronts,
recessed thresholds, sculpture square planting and coach stands in their
own frame. No advertisements or copies of the artworks. The colours key
into a small procedural texture atlas in cheonan-front.mjs.
"""
from math import cos, pi, sin
from pathlib import Path
import json
import sys

import bpy

inputs, path = map(Path, sys.argv[sys.argv.index("--")+1:])
site = json.loads(inputs.read_text(encoding="utf-8"))
paint = site["paint"]
verts, polys, layers = [], [], []
high = site["high"]
floor = high + site["trim"]
angle = site["ry"]


def face(points, name, fine=False):
    i = len(verts)
    verts.extend((u, -v, y) for u, y, v in points)
    polys.append(tuple(range(i, len(verts))))
    layers.append((int(fine), paint[name] if name in paint else name))


def front(a, b, y, top, v, name, fine=False):
    face([(a,y,v),(b,y,v),(b,top,v),(a,top,v)],name,fine)


def side(u, v, w, y, top, name, fine=False):
    face([(u,y,v),(u,y,w),(u,top,w),(u,top,v)],name,fine)


def deck(a, b, v, w, y, name, fine=False, down=False):
    # Winding controls the lighter and darker sides in the preview.
    q = [(a,y,v),(a,y,w),(b,y,w),(b,y,v)]
    face(q[::-1] if down else q,name,fine)


def fascia(a, b, v, w, y, top, name, fine=False, returns=False, under=None):
    front(a,b,y,top,w,name,fine)
    deck(a,b,v,w,top,name,fine)
    deck(a,b,v,w,y,under or name,fine,True)
    if returns:
        side(a,v,w,y,top,name,fine)
        side(b,w,v,y,top,name,fine)


def post(x, z, r, low, top, name, n=8, fine=False):
    # The bevel catches side light even on the base mesh.
    q = [(x+r*cos(2*pi*i/n),z+r*sin(2*pi*i/n)) for i in range(n)]
    for (a,b),(c,d) in zip(q,q[1:]+q[:1]):
        face([(a,low,b),(c,low,d),(c,top,d),(a,top,b)],name,fine)


def storefront(a, b, v, y, panels, dark=False):
    top = 5.4
    front(a,b,-4,top,v+.041,'bronze')
    pitch = (b-a)/panels
    for i in range(panels):
        left = a+i*pitch
        x, xx = left+.27, left+pitch-.27
        # Dark reveals, a satin frame and two or three leaves.
        front(x-.08,xx+.08,y-.16,4.37,v+.088,'gasket')
        front(x,xx,y,4.17,v+.118,'shaded' if dark or i%5==2 else 'retail')
        front(x,xx,y-.26,y+.08,v+.16,'jamb',True)
        front(x,xx,3.43,3.57,v+.159,'bronze',True)
        for n in range(1,3):
            u=x+n*(xx-x)/3
            front(u-.042,u+.042,y,4.21,v+.154,'jamb',True)
        if i%3 != 1:
            front(x+.14,xx-.14,4.33,4.42,v+.125,'warm',True)
    fascia(a,b,v,v+.26,4.84,5.1,'rail',True)


def threshold(g, jamb):
    x,v,gap = g['u'],g['v'],g['w']
    left,right=x-gap/2,x+gap/2
    # Outer jambs and the long lintel read clearly from the bus stop.
    front(left,right,-1.1,4.62,v-.027,'gasket')
    for a in [left,right]:
        side(a,v-.18,v+.089,high-.4,4.47,'bronze')
        front(a-.062,a+.062,high-.25,4.46,v+.079,'rail')
    m=2 if x<0 else 8
    for i in range(m):
        a,b=left+i*gap/m,left+(i+1)*gap/m
        front(a+.041,b-.041,high-.08,3.31,v+.004,'door')
        front(a+.041,b-.041,3.49,4.22,v+.004,'transom')
        front(a-.049,a+.049,high,4.33,v+.061,'jamb')
        for h in (1.32,2.19):
            front(a+.13 if i%2 else b-.23,a+.24 if i%2 else b-.122,h-.072,h+.072,v+.064,'bronze',True)
        # Frosted safety strip. No painted branding, text or logos.
        front(a+.02,b-.02,1.483,1.548,v+.028,'frost',True)
        front(a+.02,b-.02,1.626,1.649,v+.030,'frost',True)
        u=a+.187 if i%2 else b-.187
        fascia(u-.024,u+.024,v+.025,v+.119,1.29,2.22,'steel',True,True)
        front(a,b,.45,.56,v+.064,'sill',True)
    front(left,right,3.33,3.5,v+.073,'rail')
    front(left,right,4.23,4.5,v+.105,'bronze')
    fascia(left,right,v-.018,v+.136,high-.12,floor+.008,'sill',True)
    a,b,v0,v1,h,_,bottom=jamb
    fascia(a,b,v-.08,v1,bottom+.045,h,'bronze',False,True,'ceiling')
    front(a,b,bottom+.089,bottom+.16,v1+.022,'sill',True)
    for i in range(m//2):
        u=x+(i+.5-m/4)*gap*2/m
        deck(u-1.02,u+1.02,v1-.64,v1-.46,bottom+.017,'warm',False,True)
    if x<0:
        for a in (-26,-23):
            side(a+(.02 if a==-26 else -.02),v,49.43,-1,4.44,'bronze')
        front(-26,-23,4.7,10.48,47.68,'basalt')
        deck(-26,-23,31.5,47.68,10.49,'cap')
    else:
        front(left-.15,right+.15,4.84,5.84,v-.083,'bronze')
        for i in range(-2,3):
            u=x+i*2.7
            # Filigree brackets taper towards the outer lip.
            side(u,23.31,25.36,4.814,4.97,'sill',True)


def shop_a():
    # Long blind limestone elevations, photographed from the south.
    # A recessed shadow gap breaks the parapet over the east loading end.
    for a,b,v,top,panel in [(-5,8,23.21,19.55,'travertine'),
                             (8,55,23.45,21.31,'flutes'),
                             (55,107.8,23.21,19.55,'travertine')]:
        front(a,b,5.31,top,v,panel)
        for u in (a,b):
            side(u,22.82,v,5.31,top,'block')
        fascia(a,b,22.68,v+.052,top-.13,top+.092,'cap')
        front(a,b,5.32,5.55,v+.036,'rail')
        front(a,b,5.56,5.72,v+.035,'brass')
        front(a,b,5.79,6.02,v+.022,'shade',True)
    # Discrete projecting ribs, with a second row behind the skyline.
    for i in range(52):
        u=8.3+i*.904
        side(u,23.451,23.62,6.12,21.105,'ribside',True)
        front(u,u+.093,6.12,21.11,23.62,'cap',True)
    front(30,69,19.08,22.82,20.23,'vent')
    for i in range(46):
        u=30.1+i*.855
        front(u,u+.18,19.08,22.85,20.38,'cap',True)
        side(u,20.1,20.39,19.08,22.85,'ribside',True)
    front(30,69,22.6,22.91,20.44,'block')
    # Wrap the short return, without changing the adjoining side street.
    side(107.94,-10.6,23.2,5.36,19.55,'end')
    side(107.94,-10.6,23.2,-3,5.36,'bronze')
    for j in range(6):
        v=-10.4+j*5.56
        side(107.99,v+.28,v+5.25,.28,4.06,'shaded',True)
    deck(55,107.8,21.1,23.21,19.54,'block',True)
    storefront(-4.98,39.77,23.1,.36,9)
    storefront(52.23,107.7,23.1,.36,11)
    threshold(site["doors"][1],site["walls"][10])


def shop_b():
    storefront(-115.45,-61,49.6,.28,10,True)
    front(-115.46,-61,5.28,33.93,49.682,'westStone')
    fascia(-115.46,-61,49.54,49.78,5.37,5.58,'brass')
    front(-99,-75,7.68,32.4,49.773,'westGlass')
    for i in range(9):
        u=-98.91+i*2.97
        front(u-.058,u+.058,7.65,32.43,49.831,'alu',True)
    for h in [7.65,12.62,17.54,22.46,27.38,32.3]:
        front(-99,-75,h,h+.123,49.862,'sill')
    storefront(-58.4,-26,49.4,.34,6)
    front(-58.4,-26,5.33,13.83,49.52,'travertine')
    front(-58.37,-5.05,13.14,36.6,31.79,'basalt')
    for j in range(10):
        x=-56+j*5.1
        front(x-.045,x+.045,14.1,36.59,31.866,'ribside',True)
    # The blue corner is a translucent screen over the low roof court.
    # Wrap it onto the east return, with four horizontal spandrels.
    storefront(-22.96,-4,49.8,.32,4,True)
    side(-3.9,31.56,49.86,-2,5.52,'shaded')
    front(-23,-4,5.39,17.62,49.91,'corner')
    side(-3.91,31.73,49.91,5.39,17.62,'return')
    side(-23.08,31.74,49.91,5.39,17.62,'return')
    deck(-23,-4,31.73,49.91,17.65,'glassRoof')
    for h in [5.37,8.48,11.45,14.45,17.44]:
        fascia(-23.02,-3.94,49.91,50.078,h,h+.178,'alu')
        side(-3.81,31.66,49.91,h,h+.18,'alu')
    for i in range(15):
        u=-22.95+1.346*i
        front(u-.041,u+.041,5.48,17.62,50.02,'alu',True)
    for i in range(13):
        v=32+i*1.47
        side(-3.853,v-.037,v+.037,5.47,17.6,'alu',True)
    threshold(site["doors"][0],site["walls"][8])

def grade(u,v):
    # The same relative crossfall used in pads(). It changes sign at the
    # world grid line through the anchor, not at a local face vertex.
    x=u*cos(angle)+v*sin(angle)-.186865
    return -.3+x*(.04 if x<0 else .01)


def apron(a,b,v,t,height,name,fine=False):
    def p(x,z):
        return (x,grade(x,z)+height,z)
    face([p(a,v),p(a,t),p(b,t),p(b,v)],name,fine)


def coach_yard():
    # A deep band of wall above the columns, rather than a freestanding lid.
    front(87,-38,5.59,10.8,-31.56,'metalwork')
    front(87,-38,10.78,11.01,-31.61,'rail')
    front(87,-38,5.59,5.75,-31.64,'cap')
    side(-38,-31.56,-23,5.58,10.8,'bronze')
    side(87,-23,-31.56,5.58,10.8,'bronze')
    deck(-38,87,-31.56,-22.95,10.85,'cap')
    deck(-38,87,-31.56,-22.95,5.56,'soffit',down=True)
    for v in [-30.8,-29.2,-27.6,-26,-24.4]:
        deck(-38,87,v,v+.038,5.523,'rail',True,True)
    front(98.4,-5,10.92,24.5,-23.13,'back')
    front(87,-38,-6,5.57,-23.06,'gasket')
    front(87,-38,4.35,4.53,-23.18,'rail')
    for i in range(40):
        x=-37.88+i*3.12
        y=grade(x,-23)
        front(x+2.98,x,y-.34,y+3.29,-23.1,'coachGlass')
        front(x+1.55,x+1.47,y,y+3.29,-23.156,'alu',True)
        front(x+3.03,x-.01,y+1.29,y+1.37,-23.16,'frost',True)
        deck(x,x+.038,-31.47,-23.12,5.534,'rail',True,True)
    for u in site['posts']:
        y=grade(u,-30)
        post(u,-30,.334,-5,5.6,'charcoal',10)
        post(u,-30,.391,y-.165,y+2.36,'rubber',12)
        post(u,-30,.398,y+2.337,y+2.4,'gasket',10,True)
        post(u,-30,.398,y-.087,y+.045,'gasket',10,True)
        for v in [-29.2,-25.25]:
            deck(u-.97,u+.97,v,v+.268,5.502,'fluor',False,True)
            front(u+.99,u-.99,5.49,5.54,v,'cap',True)
    # The operator diagram labels stands 2 to 22 from west to east.
    # Do not bake a list of destinations into a permanent wall.
    for i in range(21):
        x=-1.85+4.03*i
        # Suspended blade signs are read along the line of stands,
        # from either end. Each side gets its own legible number.
        v=-28.91
        for k in (-.294,.294):
            side(x,v+k-.018,v+k+.018,4.85,5.55,'rail',True)
        side(x+.058,v+.45,v-.45,3.74,4.93,'board')
        side(x-.058,v-.45,v+.45,3.74,4.93,'board')
        front(x-.058,x+.058,3.74,4.93,v+.45,'rail',True)
        front(x+.058,x-.058,3.74,4.93,v-.45,'rail',True)
        for j in (-1,1):
            side(x+.085*j,v-.39*j,v+.39*j,3.82,4.55,'bay'+str(i+2))
            side(x+.093*j,v-.39*j,v+.39*j,4.64,4.679,'sill',True)
    # Follow the same two planes as the elevation nodes. The whole walk is
    # under the overhang and outside the path of generated street coaches.
    for a,b in [(-37.86,1.47),(1.47,86.8)]:
        apron(a,b,-31.42,-22.92,.046,'concrete')
        apron(a,b,-25.81,-25.465,.066,'tactile')
        apron(a,b,-31.44,-31.28,.069,'line')
    for x in [-12.8,-2.7,39.2,80.3]:
        apron(x-.23,x+.23,-31.2,-25.79,.078,'tactile',True)
    # Thin warm reflection along the top edge of the inner posts.
    for u in [-22,-3,32.1,68.4]:
        x1,x2=u-1.7,u+1.7
        front(x2,x1,3.86,4.15,-23.264,'board')
        front(x2-.12,x1+.12,3.92,4.024,-23.28,'fluor',True)


def shrub(u,v,r,y,h,phase):
    # Polygonal clumps on a clipped box hedge. Uneven tops soften the
    # skyline but keep the terminal visible from across the road.
    lo,hi=[],[]
    for i in range(6):
        a=2*pi*i/6+phase
        x=cos(a)*r
        z=sin(a)*r*.95
        lo.append((u+x,y,v+z))
        hi.append((u+x*.83,y+h*(.85+.13*sin(a*3.6)),v+z*.83))
    for i in range(6):
        j=(i+1)%6
        face([lo[i],lo[j],hi[j],hi[i]],['bush','shadowLeaf','sprig'][i%3],True)
        face([hi[i],hi[j],(u,y+h*1.04,v)],'newLeaf' if i%2 else 'sprig',True)


def tree(x,z,y,h,r):
    # Several layered crowns, tapered forks and a visible trunk. Keep the
    # low tier to the major silhouette. Each clump is deliberately irregular.
    from mathutils import Vector

    def fork(a,b,start,end,fine):
        p,q=Vector(a),Vector(b)
        n=(q-p).normalized()
        axis=n.cross(Vector((0,0,1))).normalized()
        cross=axis.cross(n)
        rays=[axis*cos(t*pi/3)+cross*sin(t*pi/3) for t in range(6)]
        for i,k in enumerate(rays):
            j=rays[(i+1)%6]
            face([p+k*start,p+j*start,q+j*end,q+k*end],'wood',fine)

    def crown(a,b,height,rx,rz,ry,seed,fine):
        lo,hi=[],[]
        n=6 if fine else 8
        for k in range(n):
            t=2*pi*k/n+seed
            f=.69+.19*sin(seed*26+k*2.75)
            g=.75+.15*cos(2.27*k+seed)
            lo.append((a+rx*f*cos(t),height-ry*(.24+.18*sin(t+seed*4)),b+rz*g*sin(t)))
            hi.append((a+rx*g*cos(t+.25),height+ry*(.36+.27*cos(seed+t*3)),b+rz*f*sin(t+.25)))
        for k in range(n):
            j=(k+1)%n
            face([lo[k],lo[j],hi[j]],'leaf',fine)
            face([lo[k],hi[j],hi[k]],'fresh' if k%3==1 else 'leaf',fine)
            face([hi[k],hi[j],(a+rx*.09,height+ry*.86,b-rz*.06)],'newLeaf' if j%4==2 else 'fresh',fine)
            face([lo[j],lo[k],(a,height-ry*.86,b)],'shadowLeaf',fine)

    trunk=(x+.07,y+h*.5,z-.06)
    fork((x,y,z),trunk,.154,.077,False)
    crown(x,z,y+h*.75,1.2*r,r,.36*h,x,False)
    for i in range(9):
        t=i*2.4+x
        dx,dz=cos(t),sin(t)
        yr=h*(.57+.026*i+.09*sin(3*t+.3))
        radius=r*(.89-i*.039)
        a,b=x+radius*dx,z+radius*dz
        joint=(x+.44*radius*dx,y+yr-.82,z+.44*radius*dz)
        fine=i%3!=0
        fork((x+.04,y+min(h*.46,yr-1.34),z-.03),joint,.054,.037,fine)
        fork(joint,(a,y+yr+.08,b),.038,.021,True)
        crown(a,b,y+yr,r*.59,r*.62,h*.21,t,fine)


def square():
    a,b,v,t=site['square']
    deck(a,b,v,t,floor,'granite')
    a1,b1,v1,t1=site['passage']
    deck(a1,b1,v1,t1,floor,'sill')
    # Two-tone flamed stone, broad boulevard towards A, no sculpture replicas.
    for x in [1,19,36,56,74,94]:
        deck(x-.34,x+.34,v+.341,t,floor+.015,'inset')
        deck(x-.64,x-.44,v+.328,t,floor+.015,'curb',True)
    for z in [26.14,30.38,39.13,42.57,49.2]:
        deck(a,b,z-.11,z+.11,floor+.027,'curb',True)
    for u in [39.7,52.3]:
        deck(u-.2,u+.2,24.2,t-.01,floor+.027,'sill')
    deck(40.16,51.84,23.34,24.69,floor+.027,'mat',True)
    front(a,b,floor-.123,floor,t,'curb')
    side(a,v,t,floor-.108,floor,'curb')
    side(b,v,t,floor-.108,floor,'curb')
    for i,(a,b,v,t) in enumerate(site['beds']):
        h=floor+.5
        front(a,b,high-.21,h,t,'inset')
        front(b,a,high-.21,h,v,'inset')
        side(a,v,t,high-.21,h,'inset')
        side(b,t,v,high-.21,h,'inset')
        deck(a,b,v,t,h,'sill')
        deck(a+.44,b-.44,v+.46,t-.46,h+.04,'soil')
        fascia(a+.16,b-.16,t-.53,t-.01,h,h+.074,'timber',True,True)
        for j in range(1,7):
            u=a+.16+(b-a-.32)*j/7
            deck(u-.016,u+.016,t-.53,t-.02,h+.089,'mat',True)
        # Light leaks stay at the seating edges.
        for j in (a+1,b-2.2):
            front(j,j+1.2,h-.245,h-.171,t+.016,'warm',True)
        front(a+.43,b-.43,h-.039,h+.036,v+.49,'cap',True)
        for j in range(5):
            shrub(a+1.62+(b-a-3.26)*j/4,(v+t)/2,1.31,h+.051,.59,i+j)
        tree((a+b)/2,(v+t)/2,h,5.61+.48*(i%3),2.15)


shop_a()
shop_b()
coach_yard()
square()
mesh=bpy.data.meshes.new('Cheonan, two intercity doors and the north stands')
mesh.from_pydata(verts,[],polys)
mesh.update()
if mesh.validate():
    raise ValueError('Bad Cheonan topology')
bpy.context.collection.objects.link(bpy.data.objects.new(mesh.name,mesh))
mesh.calc_loop_triangles()


def game(i):
    x,y,z=mesh.vertices[i].co
    return round(x,5),round(z,5),round(-y,5)


path.write_text(json.dumps([[*layers[t.polygon_index],*map(game,t.vertices)]
                            for t in mesh.loop_triangles],separators=(',',':')),encoding='utf8')
