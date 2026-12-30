"""Busan National Science Museum, made in the existing metre-based site frames.
Photo and plan references in scripts/lib/haeundae/science.mjs.
Run with node scripts/gen-haeundae-details.mjs busan-national-science-museum.
"""
import json
from math import cos, sin, tau, pi, sqrt, asin, hypot
from pathlib import Path
import sys

import bpy

source, output = sys.argv[sys.argv.index("--") + 1:]
g = json.loads(Path(source).read_text())
floor = g["floor"]
main, planet = g["main"], g["planet"]
glass = (0x204256, 0x285266, 0x274954, 0x315968, 0x254658)
lobby = (0x477582, 0x3D6878, 0x335D70, 0x315663, 0x446D7F)
white, pearl, steel = 0xE1E4E1, 0xCACFCC, 0x87979E
black, shadow, mullion = 0x283431, 0x525F65, 0xADB9BC
warm, cool = 0xFFE3A6, 0xF0FCFF
vertices, faces, colours = [], [], []


def local(frame, x, y, z):
    u, v, a = frame
    return (u + x*cos(a) + z*sin(a), y, v - x*sin(a) + z*cos(a))


def face(col, poly, fine=False):
    faces.append(tuple(range(len(vertices), len(vertices)+len(poly))))
    vertices.extend((x, -z, y) for x, y, z in poly)
    colours.append((int(fine), col))


def panel(frame, col, corners, fine=False):
    face(col, [local(frame, *p) for p in corners], fine)


def wall(frame, col, left, right, base, top, z, fine=False):
    panel(frame, col, [(left, base, z), (right, base, z), (right, top, z), (left, top, z)], fine)


def slab(frame, col, left, right, back, front, y, fine=False):
    panel(frame, col, [(left, y, back), (left, y, front), (right, y, front), (right, y, back)], fine)


def box(frame, col, a, b, h, k, r, t, fine=False, omit=""):
    bottom = [(a, h, r), (a, h, t), (b, h, t), (b, h, r)]
    lid = [(x, k, z) for x, y, z in bottom]
    if "u" not in omit:
        panel(frame, col, lid, fine)
    if "d" not in omit:
        panel(frame, col, bottom[::-1], fine)
    for j, edge in enumerate("lfrb"):
        if edge not in omit:
            i = (j+1) % 4
            panel(frame, col, [bottom[j], bottom[i], lid[i], lid[j]], fine)


def glazing(frame, radius, depth, cap, n, high=False):
    # Fixed sidelights, sliding pairs, two runners, a safety strip and transom.
    lintel = 3.18 if high else 2.69
    pitch = 2*radius/n
    for j in range(n):
        a = -radius+j*pitch
        b = a+pitch
        slides = j not in (0, n-1)
        z = depth + (0.055 if slides and j % 2 else 0)
        wall(frame, lobby[j % 5], a, b, floor, lintel, z)
        wall(frame, glass[(j+2) % 5], a, b, lintel, cap, depth)
        wall(frame, steel, a, b, floor, .235, z+.022, True)
        wall(frame, mullion, a+.08, b-.08, 1.23, 1.314, z+.023, True)
        wall(frame, 0x6C909A, a+.13, a+.23, .28, lintel-.15, z+.012, True)
        # Reflected sky at the head and a softer pool near the bottom.
        # These narrow returns follow the closed leaf, away from the handles.
        panel(frame,0x4C7E8B,[(a+.062,lintel-.58,z+.023),
                              (b-.063,lintel-.72,z+.023),
                              (b-.063,lintel-.625,z+.023),
                              (a+.062,lintel-.5,z+.023)],True)
        wall(frame,0x28414C,a+.052,b-.051,.24,.39,z+.014,True)
        if slides:
            x = a+.145 if j % 2 == 0 else b-.145
            box(frame, steel, x-.023, x+.023, .79, 1.42, z+.088, z+.138, True, "bud")
            for y in [.84, 1.34]:
                panel(frame, steel, [(x,y,z+.009),(x,y,z+.1),(x,y+.03,z+.1),(x,y+.03,z+.009)], True)
        if j:
            wall(frame, shadow, a-.081, a+.081, .075, cap, depth+.085)
            box(frame, mullion, a-.046, a+.046, .12, cap, depth+.073, depth+.137, True, "bud")
    for x in [-radius, radius]:
        box(frame, steel, x-.088, x+.088, floor, cap, depth-.05, depth+.16, False, "bud")
    for y, k in [(floor,.111), (lintel-.09,lintel+.13), (cap-.1,cap)]:
        box(frame, steel, -radius, radius, y, k, depth-.045, depth+.176, False, "lrb")
    wall(frame, pearl, -radius, radius, lintel-.032, lintel+.026, depth+.189, True)
    if high:
        wall(frame, mullion, -radius, radius, cap-1.51, cap-1.406, depth+.146)
    for j in range(1, n, 2):
        x = -radius+(j+.5)*pitch
        wall(frame, cool, x-.21, x+.21, lintel+.39, lintel+.46, depth+.038, True)


def raked_wall():
    # The reverse rake starts at 1.6 m. Cut the curtain around the portal,
    # including its upper glass. Mullion tips land on the white cheeks.
    def point(t, y, push=0):
        z = max(0, (y-1.6)/11.4)*18.414294
        return (t*(14.439-.4239*z), y, z+push)
    cap, half = g["cap"], g["half"]
    rows = [-5, .38, 1.6, 3.04, cap-.03, 5.88, 7.3, 8.73, 10.16, 11.58, 13.0]
    n = 12
    def side(t, y, direction, push=0):
        x, _, z = point(t, y, push)
        return (direction*max(half-.05,abs(x)), y, z)
    for i, (y,k) in enumerate(zip(rows,rows[1:])):
        open_door = k < cap
        for j in range(n):
            a, b = 2*j/n-1, 2*(j+1)/n-1
            if open_door:
                s = -1 if a < 0 else 1
                poly = [side(t,h,s) for t,h in [(a,y),(b,y),(b,k),(a,k)]]
                if poly[0][0] == poly[1][0] and poly[2][0] == poly[3][0]:
                    continue
                poly = [p for l,p in enumerate(poly) if p != poly[l-1]]
            else:
                poly = [point(a,y),point(b,y),point(b,k),point(a,k)]
            panel(main, shadow if i==0 else glass[(i*7+j*2) % 5], poly)
        if not open_door:
            panel(main, steel, [point(-1,k-.048,.078),point(1,k-.048,.078),
                               point(1,k+.047,.078),point(-1,k+.047,.078)])
        else:
            for s in [-1,1]:
                panel(main, steel, [side(t,h,s,.064) for t,h in
                     [(0,k-.048),(s,k-.048),(s,k+.038),(0,k+.038)]])
    for j in range(2*n+1):
        t = j/n-1
        if not j % 2:
            tint, width = pearl, .058
        else:
            tint, width = steel, .031
        lo = .14 if abs(t)>.56 else cap-.042
        for y,k in [(lo,1.6),(max(1.6,lo),13)]:
            if k<=y:
                continue
            a,b = point(t,y,.115),point(t,k,.115)
            for depth in [False,True]:
                def edge(p,s):
                    x,h,z = p
                    return (x+width*(1 if depth else s),h,z-(.138 if depth and s<0 else 0))
                panel(main, shadow if depth else tint, [edge(a,-1),edge(a,1),edge(b,1),edge(b,-1)],
                      depth or (j%2 == 1))


def portal():
    a,b,v,f,k = [g[key] for key in ("half","reveal","gate","canopy","underside")]
    # Continuous reveals give the projecting steel surround a real soffit.
    box(main, pearl, -a,a, k,g["cap"],3.44,f)
    for l,r in [(-a,-b),(b,a)]:
        box(main, white, l,r,-2,k,-.5,f,False,"du")
        wall(main, steel, l,r,0,.245,f+.021,True)
        for j in range(1,5):
            wall(main, mullion, l,r,.792*j,.792*j+.026,f+.015,True)
    wall(main, white, -a,a,k,g["cap"],f+.016)
    for x in [-4.4,-1.46,1.46,4.4]:
        slab(main, shadow,x-.31,x+.31,8,8.38,k-.018,True)
        slab(main, cool,x-.232,x+.232,8.078,8.303,k-.041,True)
    for x in [-5.88,-2.97,0,2.97,5.88]:
        wall(main, mullion,x-.016,x+.016,k,g["cap"],f+.035,True)
    box(main, shadow,-b,b,3.66,3.88,v-.03,v+.4,True,"lrb")
    glazing(main,b,v,k,10)
    # Low timber seats, confined to the photographed west edge.
    for x in g["benches"]:
        for u in [x-.78,x+.78]:
            box(main, black,u-.057,u+.057,floor,.49,1.52,2.07,False,"du")
        box(main,0x855B44,x-1.04,x+1.04,.45,.54,1.47,2.14)
        box(main,0x946443,x-1.04,x+1.04,.54,.95,1.43,1.51,False,"d")
        for i in range(1,6):
            z=1.5+.103*i
            slab(main,0x573F32,x-1.04,x+1.04,z,z+.018,.553,True)
        for y in [.675,.81]:
            wall(main,0x513C32,x-1.04,x+1.04,y,y+.018,1.528,True)


def paving(frame, limits, clay=False):
    l,r,a,b = limits
    grey = (0xB5B5B0,0xADAFAB,0xB9B9B4,0xB0B1AE)
    red = (0xBD8771,0xBC806C,0xCA9076,0xBA806C)
    nx,nz = (7,6) if clay else (14,8)
    for i in range(nx):
        for j in range(nz):
            u,v = l+i*(r-l)/nx,a+j*(b-a)/nz
            tint = (red if clay and j>2 else grey)[(i*i+j*7+i*j)%4]
            slab(frame,tint,u,u+(r-l)/nx,v,v+(b-a)/nz,floor)
    for j in range(1,nz*2):
        z = a+j*(b-a)/(nz*2)
        slab(frame,0xCBA489 if clay else 0x919699,l,r,z-.022,z+.022,floor+.011,True)
    for i in range(1,nx):
        x = l+i*(r-l)/nx
        slab(frame,0xC9B5A2 if clay else 0x999994,x-.016,x+.016,a,b,floor+.011,True)
    if not clay:
        # Cross bands and the yellow guide along the western side of the plaza.
        for z in [6.09,11.52,15.89]:
            slab(frame,0x737C7F,l,r,z,z+.42,floor+.018,True)
        slab(frame,0xE7AA4A,-12.24,-11.84,3.52,b,floor+.031,True)
        for x in [-12.17,-12.08,-11.99,-11.90]:
            slab(frame,0xEFC665,x-.016,x+.016,3.52,b,floor+.04,True)
        slab(frame,steel,-6,6,6.92,7.32,floor+.019,True)
        for j in range(5):
            slab(frame,shadow,-6,6,6.97+j*.073,6.998+j*.073,floor+.031,True)
    for p,q in zip([(l,a),(l,b),(r,b),(r,a)],[(l,b),(r,b),(r,a),(l,a)]):
        panel(frame,steel, [(x,y,z) for (x,z),y in ((p,-.24),(q,-.24),(q,floor),(p,floor))])

def promenade():
    # Blank dark screen and a splayed arch in the connector (view 06).
    # Stop at the existing deck, without creating a passage through its wall.
    F=g["link"]
    end=g["length"]
    back=0x2A3840
    box(F,pearl,-8,end,-6,6.75,-1.35,-.08,False,"d")
    # Dark infill is recessed behind the elliptical, tiled reveal.
    wall(F,back,9.15,end,0,5.21,-.025)
    wall(F,pearl,-8,9.09,-.1,5.47,.09)
    for j in range(9):
        a,b=pi*j/18,pi*(j+1)/18
        def curve(t):
            return (9.08+3.55*(1-cos(t)),.02+5.16*sin(t),.12)
        A,B=curve(a),curve(b)
        panel(F,white,[(8.95,A[1],.12),A,B,(8.95,B[1],.12)])
        panel(F,steel,[A,(A[0],A[1],-.076),(B[0],B[1],-.076),B],True)
    box(F,white,-8,end,5.17,6.76,-.092,.12,False,"b")
    for x in [1.4,7.85,14.62]:
        wall(F,steel,x-.024,x+.024,5.19,6.74,.137,True)
    for y in [.67,1.33,2.02,2.68,3.35,4.03,4.7,5.4,6.06]:
        wall(F,0xAAAEAD,-7,9,y,y+.027,.133,True)
    # Black display, two reveals and subdued stainless counter trim. No text.
    box(F,shadow,1.2,7.56,2.34,6.47,.08,.36,False,"b")
    wall(F,0x18212A,1.31,7.45,2.45,6.38,.383)
    box(F,steel,3.16,5.72,.98,1.17,.13,.435,True,"b")
    wall(F,glass[3],3.33,5.56,1.13,1.99,.162)
    wall(F,mullion,4.37,4.46,1.11,2,.189,True)
    for x in [14.66,17.06]:
        box(F,pearl,x-.16,x+.16,-1.5,5.18,-.09,.139,False,"dub")
    # The low roof continues into the curved deck without a freestanding slab.
    for i in range(28):
        x=-6+i*.87
        wall(F,steel,x-.025,x+.025,6.76,7.68,-.56,True)
    box(F,pearl,-6,end,7.62,7.74,-.64,-.51,False,"lb")

def globe():
    # Full faceted orb. In its lower courses omit two modules per side of
    # the entrance and return the exact cut edges into the splayed reveals.
    radius, centre, n = g["dome"][2], 9.6, g["sectors"]
    t0 = asin(-centre/radius)
    rings = [t0+(pi/2-t0)*i/18 for i in range(19)]
    rings[5]=asin((8.84-centre)/radius)
    def skin(j,k,d=0):
        if k==18:
            return (0.,centre+radius+d,0.)
        a = j*tau/n
        r = (radius+d)*cos(rings[k])
        return (r*sin(a),centre+(radius+d)*sin(rings[k]),r*cos(a))
    def up(p,q):
        return tuple(u+.018*(v-u) for u,v in zip(p,q))
    shades = (0xCDD0D4,0xD5D6D7,0xC9CED2,0xD0D2D5,0xD8DADD,0xCFD3D7,0xD9DADC)
    for k in range(18):
        for j in range(n):
            if k<5 and (j<2 or n-j<=2):
                continue
            a,b,c,d = skin(j,k),skin(j+1,k),skin(j+1,k+1),skin(j,k+1)
            shade = (j*11+j*k+3*k) % 7
            if k==17:
                panel(planet,shades[shade],[a,b,d])
            else:
                panel(planet,shades[shade],[a,b,c])
                panel(planet,shades[(shade+1)%7],[a,c,d])
            if k<15 and k>0:
                # Fine joint shadow. Keep each band on the facet, rather
                # than spanning the chord through the adjacent panel.
                a,b=skin(j,k,.019),skin(j+1,k,.019)
                panel(planet,0xAAB0B5,[a,b,up(b,c),up(a,d)],True)
            if k<9 and not j%2:
                a,d=skin(j,k,.022),skin(j,k+1,.022)
                panel(planet,0xB0B5B8,[a,up(a,b),up(d,c),d],True)
    # Flatten the invisible foundation rather than burying a glass drum.
    for j in range(2,n-2):
        a,b=skin(j,0),skin(j+1,0)
        panel(planet,0x8B8680,[(a[0],-6,a[2]),(b[0],-6,b[2]),b,a])
    z,k,l = g["slice"],g["sill"],g["cheek"]
    def opening(s,y):
        return (s*(l+.38-.18*y),y,z+.68+.22*y)
    def reveal(s,y):
        return (s*(3.43-.052*y),y,z+.32+.12*y)
    def return_edge(s,y):
        return (s*(3.43-.052*y),y,z-.1)
    for side in [-1,1]:
        # Slightly tapered white cheeks sit inside the triangular panel grid.
        for i in range(5):
            a,b=skin(side*2,i),skin(side*2,i+1)
            A,B=opening(side,a[1]),opening(side,b[1])
            panel(planet,0xB3B4B5,[a,A,B,b])
        a,b=opening(side,0),opening(side,8.84)
        c,d=reveal(side,k),reveal(side,0)
        panel(planet,white,[a,b,c,d])
        panel(planet,pearl,[d,c,return_edge(side,k),return_edge(side,0)])
        panel(planet,0x7C8589,[a,d,(d[0],-.5,d[2]),(a[0],-.5,a[2])])
    for j in [-2,-1,0,1]:
        a,b=skin(j,5),skin(j+1,5)
        front=opening(1,8.84)
        panel(planet,shadow,[a,b,(front[0]*(j+1)/2,8.84,front[2]),(front[0]*j/2,8.84,front[2])])
    panel(planet,white,[opening(-1,8.84),opening(1,8.84),reveal(1,k),reveal(-1,k)])
    panel(planet,steel,[reveal(-1,k),reveal(1,k),return_edge(1,k),return_edge(-1,k)])
    glazing(planet,3.44,z,k,6,True)
    wall(planet,pearl,-3.5,3.5,-.24,floor,z+.016)
    for y in [6.8,7.31,7.82,8.33]:
        # restrained horizontal panel joints on the lintel, without signage
        x,_,v=opening(1,y)
        v0=reveal(1,k)[2]+(y-k)/(8.84-k)*(opening(1,8.84)[2]-reveal(1,k)[2])
        wall(planet,0xB8BBBA,-x,x,y,y+.026,v0+.034,True)


def canopy():
    # Photo 05 shows the open metal grillage above the triangular terrace.
    # Align each rib with both original raked edges. Keep the short solid tip.
    def P(i,s,y,inset=0):
        a,b=g["tip"]
        x,z=g["sides"][i]
        d=inset*(1 if i else -1)
        return (a+x*s+z*d, y, b+z*s-x*d)
    def centre(s,y):
        return tuple((a+b)/2 for a,b in zip(P(0,s,y),P(1,s,y)))
    def lo(s):
        return 28-3.6*s/55
    def top(i,s):
        return 31.5-10.5*s/g["span"][i]
    def centred(s,h,a):
        x,y,z=centre(s,h)
        return (x+a*cos(main[2]),y,z-a*sin(main[2]))
    def cross(i,s,x,h):
        p=P(i,s,h,1.04)
        q=centre(s,h)
        return tuple(a+x*(b-a) for a,b in zip(p,q))
    def depth_beam(face_at,d,col,fine=False):
        a,b=face_at(-d),face_at(d)
        face(col,a,fine)
        face(col,b[::-1],fine)
        for k in range(len(a)):
            face(col,[a[k-1],a[k],b[k],b[k-1]],fine)
    nose = 7.52
    face(pearl,[P(0,0,28),P(0,nose,lo(nose)),P(1,nose,lo(nose))])
    face(pearl,[P(0,0,31.38),P(1,nose,top(1,nose)-.2),P(0,nose,top(0,nose)-.2)])
    face(steel,[P(0,nose,lo(nose)),P(1,nose,lo(nose)),
                P(1,nose,top(1,nose)-.2),P(0,nose,top(0,nose)-.2)])
    for i in [0,1]:
        # Existing rim cap is 1.4 m wide. The visible fascia is its return.
        for a,b in [(nose,19),(19,31),(31,55)]:
            for e,h in [(0,1.44)]:
                face(pearl,[P(i,a,lo(a),e),P(i,b,lo(b),e),P(i,b,lo(b),h),P(i,a,lo(a),h)])
            face(white,[P(i,a,lo(a),1.4),P(i,b,lo(b),1.4),P(i,b,top(i,b)-1.35,1.4),P(i,a,top(i,a)-1.35,1.4)])
        for a,b in [(1.98,6.82),(6.82,14),(14,28),(28,47)]:
            face(warm,[P(i,a,lo(a)-.026,.42),P(i,b,lo(b)-.026,.42),
                       P(i,b,lo(b)-.026,.54),P(i,a,lo(a)-.026,.54)],True)
        for s in [8.3,11.72,15.12,18.52,21.92,25.32,28.72,32.12]:
            # Haunched cross-beams are deeper near the spine and the outer edge.
            def rib(offset):
                v=s+offset
                y=top(i,v)-.36
                return [cross(i,v,x,y+u) for x,u in
                  [(0,0),(1,0),(1,-2.24),(.80,-1.05),(.16,-1.05),(0,-2.18)]]
            depth_beam(rib,.236,white)
        # the strip beyond the opening joins the two existing roof lights
        a,b=31,55
        face(pearl,[P(i,a,lo(a),1.4),P(i,b,lo(b),1.4),centre(b,lo(b)),centre(a,lo(a))])
    depth_beam(lambda u:[centred(5.5,27.65,u),centred(5.5,30.96,u),
                         centred(34,28.86,u),centred(34,25.83,u)],.44,white)
    # Glazed rear edge and two roof fillets seal the transition to the roof arms.
    l,r=[v*.20 for v in g["span"]]
    peak=centre(38.65,29.3)
    sides=[P(0,l,28.9),P(1,r,28.9)]
    for a,b in zip(sides,[P(0,31,29),P(1,31,29)]):
        face(0x546778,[a,b,peak])
    face(0x536679,[P(0,31,29),P(1,31,29),peak])
    face(0x687D84,[P(0,31,29),P(1,31,29),P(1,31,lo(31)),P(0,31,lo(31))])


raked_wall()
portal()
paving(main,g["forecourt"])
globe()
promenade()
paving(planet,g["court"],True)
canopy()

bpy.ops.wm.read_factory_settings(use_empty=True)
mesh = bpy.data.meshes.new("Busan science museum, open bow and planetarium")
mesh.from_pydata(vertices, [], faces)
mesh.update()
if mesh.validate() or len(mesh.polygons) != len(colours):
    raise ValueError("Invalid science museum mesh")
obj = bpy.data.objects.new(mesh.name, mesh)
bpy.context.collection.objects.link(obj)
mesh.calc_loop_triangles()
result=[]
for tri in mesh.loop_triangles:
    if tri.area < .000001:
        raise ValueError(f"Degenerate triangle {tri.polygon_index}, {tri.area}")
    fine,col=colours[tri.polygon_index]
    points=[]
    for index in tri.vertices:
        x,y,z=mesh.vertices[index].co
        points.append([round(x,5),round(z,5),round(-y,5)])
    result.append([fine,col,*points])
Path(output).write_text(json.dumps(result,separators=(",",":")))
print("Science museum Blender triangles",len(result))
