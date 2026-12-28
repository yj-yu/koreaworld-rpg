"""Entrance, long foyer, balcony and paving for the Jeonnam Museum of Art.

Run node scripts/gen-gwangyang-jeonnam-art-museum.mjs at the project root.
The existing JS exterior supplies the angles, recesses and dimensions.
Photographs courtesy of the museum in https://www.kyeongin.com/article/1758575
show the X paths, second slot, grade glazing, white balcony bands, skylit
foyer, timber treads and glass rails. The ground-level simulation cannot
reproduce the underground galleries. A short flight up to an overlooking
walk is an interpretation of those interior details. Interior dimensions,
vents, lights, furniture and clearances are estimates. No exhibit images,
artworks, or branding. The two existing signs are drawn in the JS builder.
"""
import json
from math import cos, pi, sin
import sys
import bpy
from mathutils import Vector

spec = json.loads(sys.argv[sys.argv.index('--') + 1])
F, H = spec['F'], spec['T']
L, R = spec['E']
A, B = spec['door']
RECESS, CANOPY = spec['RZ'], spec['cz']
GRADE = spec['grade']
MAT, GLASS, COOL, METAL, LAMP, WARM, DIFFUSER, WOOD = range(8)
IVORY, PEARL, CREAM = 0xe5e6de, 0xd4dbdc, 0xf1e1bf
TRIM, DARK, EDGE, TEAL = 0x8899a2, 0x23333b, 0x414f5d, 0x6a8c91
MINT, FLOOR, OAK = 0xa9d8cf, 0xdcd1be, 0xd29a54
bpy.ops.wm.read_factory_settings(use_empty=True)
parts = {}


def poly(rows, normal, col, mat=MAT, fine=0):
    # Draw in actual Blender coordinates. An outside hint also gives all
    # four wall frames and the undersides the correct front winding.
    verts, faces, colours = parts.setdefault((fine, mat), ([], [], []))
    p = [Vector((x, -z, h)) for x, z, h in rows]
    cross = (p[1]-p[0]).cross(p[2]-p[0])
    if cross.dot(Vector((normal[0], -normal[1], normal[2]))) < 0:
        p.reverse()
    faces.append(list(range(len(verts),len(verts)+len(p))))
    verts.extend(p)
    colours.append(col)


def plane(a, b, z, w, h, colour, mat=MAT, fine=0, down=False):
    poly([(a,z,h),(b,z,h),(b,w,h),(a,w,h)],(0,0,-1 if down else 1),colour,mat,fine)


def block(a,b,c,d,l,h,col,mat=MAT,fine=0,cap=True,under=False):
    for x,n in [(a,-1),(b,1)]:
        poly([(x,c,l),(x,d,l),(x,d,h),(x,c,h)],(n,0,0),col,mat,fine)
    for z,n in [(c,-1),(d,1)]:
        poly([(a,z,l),(b,z,l),(b,z,h),(a,z,h)],(0,n,0),col,mat,fine)
    if cap:
        plane(a,b,c,d,h,col,mat,fine)
    if under:
        plane(a,b,c,d,l,col,mat,fine,True)


def beam(p,q,w,col,mat=METAL,fine=0):
    a,b=Vector(p),Vector(q)
    n=b-a
    side=n.cross(Vector((0,0,1)) if abs(n.z)<.95*n.length else Vector((0,1,0))).normalized()*w/2
    top=n.cross(side).normalized()*w/2
    for s,t in [(side,top),(-side,top),(top,side),(-top,side)]:
        poly([a+s-t,b+s-t,b+s+t,a+s+t],s,col,mat,fine)


def post(u,v,r,lo,hi,col,segments=8,fine=0):
    for i in range(segments):
        a,b=2*pi*i/segments,2*pi*(i+1)/segments
        p=(u+r*cos(a),v+r*sin(a))
        q=(u+r*cos(b),v+r*sin(b))
        poly([(*p,lo),(*q,lo),(*q,hi),(*p,hi)],(cos(a),sin(a),0),col,METAL,fine)


# Local wall axes always advance to the viewer's right.
def face(u,v,du,dv):
    def p(s,y,o=0):
        return u+s*du-o*dv, v+s*dv+o*du, y
    def draw(a,b,y,h,o,col,mat=MAT,fine=0):
        poly([p(a,y,o),p(b,y,o),p(b,h,o),p(a,h,o)],(-dv,du,0),col,mat,fine)
    def bar(a,b,y,h,o,k,col,mat=METAL,fine=0,full=False):
        draw(a,b,y,h,k,col,mat,fine)
        if b-a>h-y or full:
            for z,n in [(y,-1),(h,1)]:
                poly([p(a,z,o),p(a,z,k),p(b,z,k),p(b,z,o)],(0,0,n),col,mat,fine)
        if b-a<=h-y or full:
            for x,n in [(a,-1),(b,1)]:
                poly([p(x,y,o),p(x,y,k),p(x,h,k),p(x,h,o)],(du*n,dv*n,0),col,mat,fine)
    return p,draw,bar



def entry():
    # The recess is closed above the portico. The pair of open leaves
    # and the rear opening share a 3.1 m centre line all the way through.
    _, draw, bar = face(0, 0, 1, 0)
    for a,b in [(-21,L),(R,-11)]:
        draw(a,b,F,F+3.8,RECESS,0x314857,GLASS)
    block(L,R,RECESS,CANOPY,F+3,F+3.8,TRIM,METAL,under=True)
    block(L,L+.35,RECESS,CANOPY,F,F+3,0x98a4a9,METAL,cap=False)
    block(R-.22,R,RECESS,CANOPY,F,F+3,0xa1acb2,METAL,cap=False)
    draw(L+.03,R-.03,F+3.09,F+3.77,CANOPY+.009,0x627781,METAL)
    bar(L,R,F+3.78,F+3.84,CANOPY-.1,CANOPY+.09,PEARL)
    bar(L,R,F+3.01,F+3.075,CANOPY,CANOPY+.055,DARK)
    for x in [L+.35,R-.22]:
        block(x-.1,x+.1,11.45,11.75,F,F+3,PEARL,METAL,cap=False)
    for z in [8.5,10.3,12.65]:
        plane(L+.39,R-.25,z-.08,z+.08,F+2.99,EDGE,METAL,down=True)
        for x in [-18.61,-16.4,-14.19]:
            plane(x-.69,x+.69,z-.041,z+.041,F+2.975,CREAM,LAMP,down=True)
    for x,s,bound in [(A,-1,L+.35),(B,1,R-.22)]:
        a,b = sorted((x,bound))
        block(a,b,11.55,11.68,F,F+2.43,0x507282,GLASS,cap=False)
        for k in [a,(a+b)/2,b]:
            block(k-.045,k+.045,11.49,11.74,F,F+3,PEARL,METAL,cap=False)
        bar(a,b,F,F+.17,11.65,11.78,TRIM)
        for h in [.94,1.02]:
            draw(a,b,F+h,F+h+.025,11.751,IVORY,DIFFUSER,1)
            draw(a,b,F+h,F+h+.025,11.48,IVORY,DIFFUSER,1)
        k=x+s*.18
        for y in [F+.8,F+1.6]:
            beam((k,11.71,y),(k,11.94,y),.044,EDGE, METAL,1)
        post(k,11.93,.028,F+.77,F+1.63,PEARL,6,1)
    draw(L+.35,R-.22,F+2.43,F+3,11.61,TEAL,COOL)
    block(L+.35,R-.22,11.46,11.78,F+2.42,F+2.55,PEARL,METAL,under=True)
    block(-16.65,-16.15,11.78,11.865,F+2.46,F+2.54,DARK,METAL,1)
    for x in [L+.16,R-.11]:
        draw(x-.024,x+.024,F+.25,F+2.95,CANOPY+.014,PEARL,WARM)
    bar(L+.38,R-.22,F+2.96,F+3,CANOPY-.18,CANOPY-.08,CREAM,LAMP)
    for i in range(6):
        x=L+.48+i*1.13
        bar(x,x+.85,F+3.09,F+3.128,CANOPY+.01,CANOPY+.05,CREAM,WARM,1)
    plane(A,B,11.39,11.8,F+.017,TRIM,METAL)
    for z in [11.5,11.57,11.68]:
        plane(A,B,z,z+.022,F+.022,DARK,MAT,1)
    # Entry mat, two recessed luminaires and base trim.
    plane(A-.14,B+.14,9.26,11.39,F+.018,0x394a4f)
    for i in range(13):
        z=9.31+i*.16
        plane(A-.12,B+.12,z,z+.021,F+.022,0x53666c,MAT,1)
    for x in [L+.35,R-.22]:
        block(x-.07,x+.07,RECESS,CANOPY,F,F+.21,EDGE,METAL,1)
    block(-21,-20.2,RECESS,11.65,F,F+3.8,0x445b68,GLASS)
    block(-12.6,-11,RECESS,11.65,F,F+3.8,0x324552,GLASS)
    plane(-21,-11,RECESS-.15,RECESS+.17,F+3.8,TRIM,down=True)


def promenade():
    # Behind the inclined panes. The pale strip along the base keeps
    # pedestrians clear of the inward rake above head height.
    _, wall, rail = face(0,0,1,0)
    plane(-21,15.1,-2.72,7.59,F+.008,FLOOR)
    plane(-19.85,-12.82,7.58,11.4,F+.009,0xc1c1b9)
    plane(-11,15.1,7.59,12.88,F+.008,FLOOR)
    for x in range(-20,15,2):
        plane(x-.012,x+.012,-2.72,7.59 if x < -11 else 12.88,F+.012,0x9d9992,MAT,1)
    for z in range(-2,13,2):
        plane(-21 if z < 8 else -11,15.1,z-.012,z+.012,F+.013,0xa6a29f,MAT,1)
    for x,s in [(-21,1),(15.1,-1)]:
        side=face(x,0,0,-s)[1]
        a,b=sorted((2.72*s,-7.6*s))
        side(a,b,F,H,.038,PEARL)
        if s < 0:
            poly([(x-.038,7.6,F),(x-.038,13.7,F),(x-.038,8.5,H),(x-.038,7.6,H)],
                 (-1,0,0),0x6c909a,GLASS)
        for z in [-2.6,-.6,1.4,3.4,5.4]:
            v,w=sorted((-z*s,-(z+1.94)*s))
            side(v,w,F+.23,F+3.3,.059,0x789eaa,GLASS,1)
            side(v,w,F+3.39,F+3.48,.064,CREAM,LAMP,1)
        for j in range(3):
            y=F+3.5+3.97*j
            side(a,b,y,y+.78,.064,IVORY)
            for k in range(7):
                u=a+(b-a)*k/7
                side(u,u+1.42,y+.8,min(H,y+3.97),.06,0x6099b1 if k%2 else 0x739caf,COOL,1)
    # Coursed mint glass, two metal lift reveals and the upper galleries.
    wall(-21,15.1,F,H,-2.72,0x456770)
    for i in range(18):
        a=-21+i*2
        wall(a,a+1.97,F+.13,F+3.49,-2.68,MINT if i%4 else 0x96cbc2,GLASS)
    for x in [-17,-12]:
        rail(x-1.08,x+1.08,F,F+2.72,-2.67,-2.55,EDGE)
        for a in [x-.94,x+.015]:
            wall(a,a+.925,F+.035,F+2.5,-2.53,TRIM,METAL)
        rail(x-1,x+1,F+2.55,F+2.59,-2.58,-2.52,CREAM,LAMP,1)
    rail(-21,15.1,F,F+.145,-2.69,-2.56,TRIM)
    for j in range(3):
        h=F+3.5+3.97*j
        block(-21,15.1,-2.71,1.68,h,h+.79,IVORY,under=True)
        wall(-21,15.1,h+.79,min(h+3.95,H),-1.77,0x498b9c,GLASS)
        for x in range(-20,15,3):
            plane(x,x+1.56,.67,.805,h-.02,IVORY,LAMP,down=True)
            wall(x,x+.095,h+.79,min(h+3.95,H),-1.745,PEARL,METAL,1)
        rail(-21,15.1,h+.74,h+.82,1.665,1.743,TRIM)
    block(-11,15.1,12.83,13.79,F,F+.54,IVORY)
    # Staggered ceramic backing plates and silver ribs along the inner
    # slope. The original front is opaque, so tint the inside separately.
    def glass(x,t,d=.12):
        return x,13.8-5.2*t-d,F+t*(H-F)
    for i in range(13):
        t=i/13
        poly([glass(-11,t),glass(15.08,t),glass(15.08,t+1/13),glass(-11,t+1/13)],
             (0,-1,-.34),0x6ba9cf if i%3 else 0x97c6da,COOL)
        if i:
            beam(glass(-11,t,.19),glass(15.08,t,.19),.071,EDGE,METAL,1)
    for i in range(16):
        x=-10.9+i*1.72
        beam(glass(x,0,.22),glass(x,1,.22),.105,TRIM)
        if i==15:
            continue
        # Ceramic sun screens sit proud of the glass. The vertical inner
        # face and the sloped jamb cast a changing shadow along the rake.
        for j in range(1+i%2,13,2):
            a,b=(j+.05)/13,(j+.94)/13
            u,v=x+.15,x+1.56
            pa,pb,pc,pd=glass(u,a,.3),glass(v,a,.3),glass(v,b,.53),glass(u,b,.53)
            poly([pa,pb,pc,pd],(0,-1,-.38),0xf0e4cb if (i+j)%4==1 else 0xc8e0e5,
                 WARM if (i+j)%4==1 else MAT,1)
            poly([pa,pd,glass(u,b,.14),glass(u,a,.14)],(-1,0,0),TRIM,METAL,1)
            poly([pb,pc,glass(v,b,.14),glass(v,a,.14)],(1,0,0),0x8ba8b8,METAL,1)
            poly([pa,pb,glass(v,a,.14),glass(u,a,.14)],(0,0,-1),0x7396a4,METAL,1)
            poly([pc,pd,glass(u,b,.14),glass(v,b,.14)],(0,0,1),0xb7c9c9,METAL,1)
    # Dark metal edge beside the entrance. Thin oak panels return into
    # the mint glass lobby without narrowing either route to the stairs.
    _, return_panel, rib = face(-11,0,0,-1)
    for i in range(12):
        q=-11.48+.316*i
        return_panel(q,q+.282,F+.17,F+3.57,.025,0x8d6d52 if i%3 else OAK,WOOD,1)
        rib(q+.273,q+.3,F+.17,F+3.57,.025,.055,0xb79672,WOOD,1)
    rib(-11.55,-7.62,F,F+.155,.012,.057,EDGE)
    rib(-11.53,-7.64,F+3.57,F+3.605,.015,.048,CREAM,WARM)
    # The reveal above the portico is part of the original taper.
    # Face its inside with the same cool panels as the taller gallery.
    for r in range(6):
        u,v=r/6,(r+1)/6
        def side(t,z):
            return -11-7*t+.06,z,F+(H-F)*t
        poly([side(u,7.6),side(u,13.65-5.2*u),side(v,13.65-5.2*v),side(v,7.6)],
             (1,0,.45),0x447993 if r%2 else 0x558ca5,COOL)
        poly([glass(-11-7*u+.06,u),glass(-11,u),glass(-11,v),glass(-11-7*v+.06,v)],
             (0,-1,-.34),0x78a6bf,COOL)
    # Angled return at the garden end. Keep the backing just inside the
    # outer profile so the soffit never pokes through the front roofline.
    for j in range(10):
        h,k=j/10,(j+1)/10
        ha,hb=F+(H-F)*h,F+(H-F)*k
        va,vb=13.45-5.2*h,13.45-5.2*k
        x=14.997
        poly([(x,7.65,ha),(x,va,ha),(x,vb,hb-.054),(x,7.65,hb-.054)],
             (-1,0,0),0x8bb9c6 if j%2 else 0x669aae,COOL,1)
        if j in [2,5,8]:
            beam((x-.035,7.62,ha),(x-.035,va,ha),.046,CREAM,WARM,1)
    _,toward_exit,_=face(0,7.6,-1,0)
    for i in range(5):
        for j in range(5):
            a,b=11+i*2.0,11+i*2.0+1.95
            lo=F+3.8+j*2.28
            toward_exit(a,b,lo,min(H,lo+2.235),.08,0x76adc2 if (i+j)%2 else 0x8dbbcc,COOL,1)
    for x in [-20.95,-18.98,-16.98,-14.98,-12.98,-11.04]:
        beam((x,7.44,F+3.8),(x,7.44,H-.19),.11,EDGE,METAL,1)
    for x in [L+.39,R-.27]:
        beam((x,7.39,F),(x,7.39,F+3.78),.18,TRIM)
    beam((L+.39,7.39,F+3.02),(R-.25,7.39,F+3.02),.17,PEARL)
    for x in [-18.89,-16.4,-13.82]:
        toward_exit(-x-.6,-x+.6,F+3.19,F+3.25,.22,CREAM,LAMP)
    # Long suspended soffit, luminous strips and a narrow clerestory above
    # the sloping glass. The overhead light is recessed between T-sections.
    plane(-10.8,15.1,1.63,5.58,H-.33,IVORY,down=True)
    plane(-17.96,15.08,5.59,7.55,H-.18,0xaed5df,DIFFUSER,down=True)
    plane(-17.9,15.08,7.55,8.42,H-.18,0xc8dccb,WARM,down=True)
    for i in range(17):
        x=-17.92+i*2.055
        beam((x,5.59,H-.24),(x,8.41,H-.24),.115,TRIM)
        if -10.8<x:
            block(x-.046,x+.046,1.65,5.61,H-.57,H-.33,PEARL,METAL,1,False,True)
            plane(x+.15,x+1.63,4.34,4.49,H-.356,CREAM,LAMP,1,True)
    for z in [5.59,6.98,8.38]:
        beam((-17.9,z,H-.29),(15.05,z,H-.29),.135,PEARL)
    for x in [-20.86,14.97]:
        for z in [1.52,7.38]:
            post(x,z,.09,F,H,IVORY,8,1)
    for x in [-10,5,12]:
        plane(x,x+2.81,-.91,-.835,F+3.465,CREAM,LAMP,1,True)
    for x in [3.7,10.4]:
        block(x-1.46,x+1.46,9.4,10.12,F+.29,F+.465,OAK,WOOD,under=True)
        for d in [-1.1,1.1]:
            block(x+d-.08,x+d+.08,9.44,10.08,F,F+.29,EDGE,METAL,cap=False)
        for z in [9.56,9.76,9.96]:
            plane(x-1.43,x+1.43,z,z+.019,F+.471,0x73583f,WOOD,1)


def overlook():
    # Adapt the photographed timber stairs to an above-ground gallery.
    # Tread surfaces coincide with the quantised step slope at runtime.
    _, panel, _ = face(0,0,1,0)
    a,b,c,d = -8,-.44,2.65,5.05
    top = F+3.36
    for i in range(21):
        x=a+.36*i
        h=F+.16*(i+1)
        plane(x,x+.36,c,d,h,0xe8b66f if i%2 else 0xe7be7f,WOOD)
        poly([(x,c,h-.16),(x,d,h-.16),(x,d,h),(x,c,h)],(-1,0,0),0xce9957,WOOD)
        plane(x+.038,x+.078,c+.064,d-.064,h+.005,0x5c4631,METAL,1)
        plane(x,x+.025,c+.064,d-.064,h+.006,0xf7dfa4,WARM,1)
        # A single grain line breaks the centre of each golden oak tread.
        plane(x+.228,x+.234,c+.08,d-.08,h+.004,0xb17a47,WOOD,1)
    for z,n in [(c,-1),(d,1)]:
        poly([(a,z,F),(b,z,F),(b,z,top)],(0,n,0),0xe6dbc7)
        # Edge stringer covers the stepped outline of the elevation.
        beam((a,z,F+.1),(b,z,top+.1),.2,PEARL)
        beam((a,z,F+1.09),(b,z,top+1.09),.056,TRIM)
        beam((b,z,top+1.09),(10.45,z,top+1.09),.056,TRIM)
        for i in range(8):
            x=a+1.08*i
            post(x,z,.03,F+.48*i,F+1.09+.48*i,TRIM,5)
        for i in range(1,8):
            post(b+i*(10.45-b)/7,z,.03,top,top+1.09,TRIM,5)
        for i in range(2):
            x,y=(a,b) if i==0 else (b,10.45)
            h=F if i==0 else top
            poly([(x,z,h+.18),(y,z,top+.18),(y,z,top+.37),(x,z,h+.37)],(0,n,0),MINT,GLASS,1)
        for i in range(20):
            x=a+i*.36
            poly([(x,z,F+i*.16),(x+.36,z,F+(i+1)*.16),(x,z,F+(i+1)*.16)],(0,n,0),PEARL)
    for i in range(7):
        x=a+1.08*i
        for z,n in [(d+.023,1),(c-.023,-1)]:
            h=F+.48*i
            poly([(x,z,h+.93),(x+1.07,z,h+1.405),(x+1.07,z,h+1.427),(x,z,h+.952)],(0,n,0),0x91d4db,GLASS,1)
            poly([(x,z,h+.38),(x+.035,z,h+.395),(x+.035,z,h+.94),(x,z,h+.925)],(0,n,0),0xcfe8ec,GLASS,1)
    block(b,10.45,c,d,F,top,IVORY)
    plane(b,10.45,c,d,top+.009,0xdca866,WOOD)
    for i in range(6):
        x=b+.25+1.76*i
        panel(x,x+1.55,F+.32,top-.38,d+.01,0x9acac1,GLASS)
        panel(x+.03,x+1.52,top-.36,top-.325,d+.02,CREAM,LAMP,1)
    beam((10.45,c,top+1.09),(10.45,d,top+1.09),.055,TRIM)
    for z in [3.45,4.25]:
        post(10.45,z,.03,top,top+1.09,TRIM,5)


def skylight():
    # The opening in the main roof admits light above the lobby. The
    # internal and external skins have different finishes.
    a,b,c,d = -20.4,-10.8,-2.8,5.1
    block(a,b,c,d,H-.15,H+.53,TRIM,METAL,cap=False)
    plane(a,b,c,d,H+.5,0x59849b,GLASS)
    plane(a,b,c,d,H+.35,0xc6dbda,DIFFUSER,down=True)
    for i in range(9):
        x=a+(b-a)*i/8
        block(x-.052,x+.052,c,d,H+.49,H+.59,EDGE,METAL)
        beam((x,c,H-.03),(x,d,H-.03),.13,TRIM)
    for i in range(4):
        z=c+(d-c)*i/3
        beam((a,z,H+.545),(b,z,H+.545),.07,TRIM,METAL,1)
        beam((a,z,H-.11),(b,z,H-.11),.17,PEARL)
    for a,b in [(-38,-24.5),(4,18),(25,36)]:
        for x in [a+1,b-2.6]:
            block(x,x+1.6,-5.21,3.51,H+.8,H+1.04,EDGE,METAL)
            for j in range(12):
                z=-5.03+j*.71
                plane(x+.06,x+1.54,z,z+.31,H+1.05,TRIM,METAL,1)
        for j in range(6):
            x=a+3.15+(b-a-6.3)*j/5
            plane(x,x+.052,-6,4.1,H+.812,TRIM,METAL,1)
        for z in [-4,1.7]:
            block(a+.44,b-.44,z,z+.14,H+.811,H+.913,PEARL,METAL,1)
    for a,b in [(-43,-21),(-17.95,15.1),(17.4,43)]:
        beam((a,8.603,H+.135),(b,8.603,H+.135),.047,PEARL,METAL,1)


def forecourt():
    def deck(z):
        return F+max(z-16.2,0)*GRADE
    plane(-43,43,13.84,16.2,F+.008,0xb4b5af)
    for x in range(-42,43,2):
        plane(x-.016,x+.016,13.84,16.2,F+.014,0x838684,MAT,1)
    for z in [14.02,15.15,16.13]:
        plane(-43,43,z-.026,z+.026,F+.015,TRIM,METAL,1)
    for i in range(1,6):
        x=-21+13*i/6
        poly([(x-.025,16.2,F+.007),(x+.025,16.2,F+.007),
              (x+.025,25,deck(25)+.007),(x-.025,25,deck(25)+.007)],(0,0,1),TRIM,MAT,1)
    # Two contrasting diagonal footpaths on the right lawn.
    for i,(a,b) in enumerate([(-6.7,12.45),(12.45,-6.7)]):
        h=.013+i*.008
        poly([(a-1.25,16.2,F+h),(a+1.25,16.2,F+h),
              (b+1.25,25,deck(25)+h),(b-1.25,25,deck(25)+h)],(0,0,1),0xd6d6cf)
    # Two narrow flush luminaires at the entrance and concealed strips
    # at the foot of the inclined wall.
    for x in [-19.7,-13]:
        plane(x-.079,x+.079,13.8,16.1,F+.021,EDGE,METAL)
        plane(x-.041,x+.041,13.89,16.01,F+.024,CREAM,LAMP)
    for a,b in [(-43,-21),(-11,15.1),(17.4,43)]:
        plane(a,b,13.88,14.04,F+.021,EDGE,METAL)
        for i in range(int((b-a)/3.14)):
            x=a+.54+3.14*i
            plane(x,x+1.62,13.925,13.98,F+.027,CREAM,WARM)
    for x,z in [(-21.7,21),(-12.4,15.35),(1.9,17.18),(15.8,15.1),(32,15.2)]:
        h=deck(z)
        post(x,z,.055,h,h+.77,DARK,6)
        block(x-.13,x+.13,z-.078,z+.078,h+.76,h+.83,EDGE,METAL)
        block(x-.11,x+.11,z-.071,z+.071,h+.68,h+.765,CREAM,LAMP,cap=False)
    # Low white chairs grouped off the footpaths. The perforated back and
    # splayed metal legs use separate profiles for close shots.
    for x,z,s in [(-6.6,20.8,1),(-5.28,21.36,-1),(-4.24,20.27,-1),(9.42,20.73,1),(10.7,21.23,-1)]:
        y=deck(z)
        block(x-.28,x+.28,z-.28,z+.28,y+.415,y+.467,IVORY,METAL,under=True)
        for dx in [-1,1]:
            for dz in [-1,1]:
                beam((x+.263*dx,z+.268*dz,y),(x+.22*dx,z+.21*dz,y+.421),.027,IVORY)
        for dz in [-.253,.253]:
            beam((x+s*.23,z+dz,y+.44),(x+s*.304,z+dz,y+.94),.032,IVORY)
        for i in range(4):
            h=y+.93-.073*i
            u=x+s*(.3-.011*i)
            beam((u,z-.263,h),(u,z+.263,h),.044,IVORY,METAL,1 if i else 0)


def compile_parts():
    data=[]
    for (fine,mat),(vertices,faces,colours) in parts.items():
        mesh=bpy.data.meshes.new('Detailed' if fine else 'Standard')
        mesh.from_pydata(vertices,[],faces)
        if mesh.validate(verbose=True):
            raise ValueError('Invalid museum geometry')
        mesh.update()
        obj=bpy.data.objects.new('Museum '+str(mat),mesh)
        bpy.context.collection.objects.link(obj)
        paint=mesh.color_attributes.new('Finish','BYTE_COLOR','CORNER')
        p=[]; n=[]; ink=[]; idx=[]
        for face,colour in zip(mesh.polygons,colours):
            x,y,z=face.normal
            normal=[x,z,-y]
            if face.area<.000004:
                raise ValueError('Degenerate face in '+str((fine,mat)))
            start=len(ink)
            for loop in face.loop_indices:
                x,y,z=mesh.vertices[mesh.loops[loop].vertex_index].co
                p+= [x,z,-y]
                n+=normal
                paint.data[loop].color_srgb=[((colour>>a)&255)/255 for a in (16,8,0)]+[1]
                ink.append(colour)
            for i in range(1,len(face.vertices)-1):
                idx.extend([start,start+i,start+i+1])
        data.append((fine,mat,p,n,ink,idx))
    return data



entry()
promenade()
overlook()
skylight()
forecourt()
print('MuseumGeometry '+json.dumps(compile_parts(),separators=(',',':')))
