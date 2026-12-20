"""Nurimaru APEC House, Dongbaekseom. Blender 4.3, dimensions in metres.

Run node scripts/regional-landmarks/build-modern.mjs busan-nurimaru.
GLB +Z (Blender -Y) faces the sea. The island road is at the opposite end.
The 24.6 m height, aluminium skin and twelve slanting piers are documented.
Section, bays, highlights and bridge are visual reconstructions.
"""
from math import sin, cos, tau
from pathlib import Path
from random import Random

import bpy
from mathutils import Vector

GLB = Path(__file__).resolve().parents[2] / "public/models/heroes/busan-nurimaru.glb"
DEG = tau / 360
rng = Random(2005)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.scene.unit_settings.system = "METRIC"


class Finish:
    """One draw per finish, with baked occlusion, panel tones and reflections."""
    def __init__(self, label, roughness, metal, glow=None):
        self.name = label
        self.v, self.f, self.c = [], [], []
        self.mat = bpy.data.materials.new(label)
        self.mat.use_nodes = True
        self.mat.use_backface_culling = True
        tree = self.mat.node_tree
        shader = tree.nodes.get("Principled BSDF").inputs
        colors = tree.nodes.new("ShaderNodeVertexColor")
        colors.layer_name = "Surface"
        tree.links.new(colors.outputs["Color"], shader["Base Color"])
        shader["Roughness"].default_value = roughness
        shader["Metallic"].default_value = metal
        if glow:
            shader["Emission Color"].default_value = (*glow, 1)
            shader["Emission Strength"].default_value = 1

    def panel(self, tint, points):
        self.f.append(tuple(range(len(self.v), len(self.v)+len(points))))
        self.v.extend(points)
        self.c.extend(tint if isinstance(tint, tuple) else [tint]*len(points))

    def wall(self, tint, a, b, lo, hi):
        self.panel(tint, [(*a, lo), (*b, lo), (*b, hi), (*a, hi)])

    def prism(self, tint, points, lo, hi):
        for a, b in zip(points[-1:]+points[:-1], points):
            self.wall(tint, a, b, lo, hi)
        self.panel(tint, [(*p, hi) for p in points])
        self.panel(tint, [(*p, lo) for p in reversed(points)])

    def box(self, tint, x, y, w, d, lo, hi):
        a, b, c, e = x-w/2, x+w/2, y-d/2, y+d/2
        self.prism(tint, [(a,c), (b,c), (b,e), (a,e)], lo, hi)

    def bake(self):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.v, [], self.f)
        assert not mesh.validate()
        mesh.materials.append(self.mat)
        colors = mesh.color_attributes.new(name="Surface", type="BYTE_COLOR", domain="POINT")
        for vert, tint in zip(colors.data, self.c):
            vert.color_srgb = tuple((tint >> k & 255)/255 for k in (16, 8, 0)) + (1,)
        bpy.context.collection.objects.link(bpy.data.objects.new(self.name, mesh))
        print(self.name, len(mesh.loop_triangles), "triangles")


alloy = Finish("Standing seam aluminium", .405, .38)
stone = Finish("Granite and timber", .74, .025)
glass = Finish("Sea glass", .24, .32, (.038, .066, .088))
lamp = Finish("Reception light", .32, .19, (.74, .505, .26))
IVORY, ASH, INK = 0xE7E6DF, 0x949EA5, 0x344453


def strut(a, b, radius, tint=IVORY, sides=6):
    a, b = Vector(a), Vector(b)
    axis = (b-a).normalized()
    u = axis.orthogonal().normalized()
    v = axis.cross(u)
    ring = [radius*(u*cos(tau*i/sides) + v*sin(tau*i/sides)) for i in range(sides)]
    for p, q in zip(ring[-1:]+ring[:-1], ring):
        alloy.panel(tint, [a+p, a+q, b+q, b+p])


def pt(a, r, z, lateral=0):
    """Positive angles turn from the seaward radius toward +X."""
    c, s = cos(a*DEG), sin(a*DEG)
    return (r*s + lateral*c, -r*c + lateral*s, z)


def sector(part, tint, profile, start=-180, end=180, bays=48):
    """Sweep an outside edge bottom to top, or a ledge from outside to inside."""
    for i in range(bays):
        a, b = (start + j*(end-start)/bays for j in (i, i+1))
        for p, q in zip(profile, profile[1:]):
            quad = [pt(a,*p), pt(b,*p), pt(b,*q), pt(a,*q)]
            part.panel(tint, quad)


def bay(part, tint, a, b, ro, lo, rt, hi, inset=.0):
    """A radial slice with an optional reveal at the jambs, in degrees."""
    part.panel(tint, [pt(a+inset,ro,lo), pt(b-inset,ro,lo),
                      pt(b-inset,rt,hi), pt(a+inset,rt,hi)])


def dome():
    # Rolled pans fan out towards the eaves. Each seam has a shaded return,
    # not just a line on the cap. The shallow crown rounds into a steep skirt.
    ribs = 132
    rise = [(3.8,24.51), (10.5,23.94), (15.9,22.98), (19.7,21.75),
            (21.95,20.33), (22.91,18.62)]
    for i in range(ribs):
        a, b = i*360/ribs, (i+1)*360/ribs
        pan = rng.choice([0xBFCAD2, 0xB6C4D2, 0xB9C6D3, 0xC3CCD4])
        alloy.panel(pan, [(0,0,24.6), pt(a,*rise[0]), pt(b,*rise[0])])
        for j, ((r,h), (R,H)) in enumerate(zip(rise,rise[1:])):
            # Radius and height offsets follow the outward roof normal.
            def seam(angle, rad, z, k):
                return pt(angle, rad+.021*k, z+.125-.012*k)
            # The standing seam tapers flush into the crown.
            top = [seam(a,r,h,j), pt(a+.17,r,h), pt(b-.17,r,h), seam(b,r,h,j)]
            if j == 0:
                top[0],top[3] = pt(a,r,h),pt(b,r,h)
            bot = [seam(a,R,H,j+1), pt(a+.17,R,H), pt(b-.17,R,H), seam(b,R,H,j+1)]
            alloy.panel(0x536679, [top[0],bot[0],bot[1],top[1]])
            alloy.panel(pan, [top[1],bot[1],bot[2],top[2]])
            alloy.panel(IVORY, [top[2],bot[2],bot[3],top[3]])
    sector(alloy, IVORY, [(20.4,18.22), (24.5,18.22), (24.5,18.7), (22.45,18.7)])
    sector(glass, 0x455B62, [(20.45,17.05), (20.45,18.24)])
    sector(alloy, 0xBFCABF, [(20.7,16.64), (21.88,16.64), (21.88,17.15), (20.38,17.15)])
    # Stepped overhanging pavilion brackets shelter the clerestory lights.
    for i in range(24):
        a = 15*i
        edge = [(20.4,17.13), (21.95,17.13), (22.12,17.54),
                (22.95,17.68), (23.21,18.25), (20.4,18.25)]
        l, r = ([pt(a,u,v,d) for u,v in edge] for d in (-.2,.2))
        alloy.panel(0xC6C9BF, l)
        alloy.panel(IVORY, r[::-1])
        for j in range(4):
            alloy.panel(IVORY, [l[j],r[j],r[j+1],l[j+1]])
        bay(lamp, 0xBDCCCE, a+6,a+9,20.51,17.3,20.51,18)
    for h in (15.28,16.02):
        seat = 19.5 + (h-11)*.34
        sector(alloy, 0xA6BBC0, [(seat,h), (seat+.74,h), (seat+.74,h+.13), (seat,h+.13)])


def curtain(start, count, lower, upper, bottom, top, divisions):
    """Ruled glass surface with darker sills, a reflected horizon and lit bays."""
    def radius(z):
        return lower + (upper-lower)*(z-bottom)/(top-bottom)

    for i in range(count):
        a,b = (start + k*7.5 for k in (i,i+1))
        mid = rng.choice([0x5B8289,0x537883,0x668B95,0x65888A])
        base = rng.choice([0x263D46,0x324E59,0x37545E])
        zenith = rng.choice([0x829DA4,0x77949D,0x8FA6AC])
        occupied = (i//2)%5 == 1 or i%13 == 2
        for j, (low,high) in enumerate(zip(divisions,divisions[1:])):
            p,q = [(base,mid),(mid,zenith),(zenith,mid),(mid,base)][j]
            part = lamp if occupied and j == 1 else glass
            if part == lamp:
                p,q = 0x576963,0x94A69D
            bay(part,(p,p,q,q),a,b,radius(low),low,radius(high),high)
            if j:
                bay(alloy, 0xCCD5D6, a,b, radius(low)+.025,low-.045,
                    radius(low)+.052,low+.045)
        bay(alloy, IVORY, a-.16,a+.16,lower+.044,bottom,upper+.044,top)
        if bottom >= 5.5:
            # Specular ribbons interrupted by the dark jambs.
            h = divisions[2]-.19
            if i%4 != 2:
                bay(lamp if occupied else glass, 0xBACDCD, a+1.3,a+2.3,
                    radius(h)+.036,h,radius(h+.087)+.036,h+.087)
    bay(alloy, IVORY, start+count*7.5-.16,start+count*7.5+.16,lower+.044,bottom,upper+.044,top)


def drum():
    # Upper hall. The two projecting flanks contain the indoor staircases.
    curtain(-180,48,19.5,21.43,11,16.68,[11,12.5,15.22,16,16.68])
    curtain(60,32,17.3,19.5,5.5,11,[5.5,8.3,10,11])
    curtain(-60,16,12.8,12.8,5.5,10.42,[5.5,6.7,9.65,10.42])
    for side in (-1,1):
        a = 60*side
        q = [pt(a,12.8,5.5),pt(a,17.3,5.5),pt(a,19.5,10.4),pt(a,12.8,10.4)]
        stone.panel(0xA8A99D, q[::side])
        for i in range(7):
            # Faint outline of landings and stringers seen through the glass.
            def landing(j, offset):
                h = 5.65+.685*j
                return pt(side*(67.5+j*7.5),17.36+(h+offset-5.5)*.4,h+offset)
            glass.panel(0x9CB8BB,[landing(i,0), landing(i+1,0),
                                  landing(i+1,.31),landing(i,.31)][::side])
    # Paired fan-shaped balconies and their wood-lined soffits.
    for a in (-60,120):
        sector(alloy, 0xCED3CE, [(25.2,10.3),(25.2,11)],a,a+120,24)
        sector(stone, 0x92684B, [(18.95,10.33),(25.2,10.33)],a,a+120,24)
        sector(alloy, ASH, [(25.23,10.55),(25.23,10.69)],a,a+120,24)
        for i in range(24):
            # Alternate radial timber board tones.
            left = a+5*i
            bay(stone,rng.choice([0xB58260,0xB17C58,0xB98460]),left,left+5,
                25.2,11,19.22,11)
        for side in (0,120):
            p = [pt(a+side,19,10.33),pt(a+side,25.2,10.3),
                 pt(a+side,25.2,11),pt(a+side,19.4,11)]
            alloy.panel(IVORY,p[::-1] if side else p)
    sector(stone, 0x855E44, [(8.4,10.4),(19.48,10.4)],-60,60,16)
    sector(alloy, 0xC0C5C8, [(17.3,4.7),(17.3,5.5)])
    sector(stone, 0xAD7D5A, [(17.3,5.5),(12.71,5.5)],-60,60,16)
    sector(stone, 0x99694C, [(8.35,4.7),(17.3,4.7)])
    for i in range(12):
        a = 15+30*i
        strut(pt(a,17.8,0),pt(a,22.25,12.5),.36,IVORY,12)
        strut(pt(a,17.8,0),pt(a,17.99,.53),.54,0xB7B9B8,10)
        alloy.panel(0xBBC4C5,[Vector(pt(a,17.99,.53))+Vector(pt(j*36,.54,0)) for j in range(10)])
        if i%6 in (2,3):
            strut(pt(a,22.08,12.16),pt(a,19.47,12.16),.255,IVORY,8)
        strut(pt(a,19.55,4.94),pt(a,17.18,4.94),.22,IVORY)
        strut(pt(a,21.45,10.3),pt(a,18.5,10.3),.23,IVORY)
        alloy.panel(ASH,[Vector(pt(a,22.25,12.5))+Vector(pt(j*30,.36,0)) for j in range(12)])
        strut(pt(a,11.2,0),pt(a,11.2,4.7),.39,IVORY,10)
        strut(pt(a,11.2,0),pt(a,11.2,.25),.405,ASH,8)


def railing(points):
    """Light stainless stanchions, paired cables and a timber cap."""
    for p in points:
        strut(p, Vector(p)+Vector((0,0,1.09)), .061, IVORY, 4)
    for p,q in zip(points,points[1:]):
        for h,r in ((1.1,.062),(.71,.025),(.35,.025)):
            a,b = (Vector(v)+Vector((0,0,h)) for v in (p,q))
            if h == 1.1:
                strut(a,b,r,0x75432F,4)
            else:
                slab = Vector((0,0,r))
                face = [a-slab,b-slab,b+slab,a+slab]
                alloy.panel(IVORY,face)
                alloy.panel(IVORY,face[::-1])


def terraces():
    for a,b in [(-60,60),(120,169.65),(190.35,240)]:
        n = round((b-a)/5)
        railing([pt(a+(b-a)*i/n,25.05,11) for i in range(n+1)])
    for a in (-60,60,120,240):
        railing([pt(a,r,11) for r in (19.54,22.3,25.05)])
    for a,b in [(-60,5.35),(12,60)]:
        n = round((b-a)/7.5)
        railing([pt(a+(b-a)*i/n,17.16,5.5) for i in range(n+1)])
    for x, z in [(-10,0),(-3.4,2.75)]:
        for i in range(16):
            u,v = x+5*i/16, z+2.75*(i+1)/16
            stone.wall(0x9D9A90, (u,-18.55), (u,-20.75),v-2.75/16,v)
            stone.panel(0xD1CFC7, [(u,-20.75,v),(u+5/16,-20.75,v),
                                     (u+5/16,-18.55,v),(u,-18.55,v)])
        for y in (-20.75,-18.55):
            edge = [(x,y,z-.32),(x+5,y,z+2.43),(x+5,y,z+2.89),(x,y,z+.14)]
            stone.panel(IVORY,edge if y < -19 else edge[::-1])
        stone.panel(ASH, [(x,-18.55,z-.32),(x+5,-18.55,z+2.43),
                          (x+5,-20.75,z+2.43),(x,-20.75,z-.32)])
    stone.box(0xC9C7BE, -4.2,-19.65,1.6,2.2,2.43,2.75)
    stone.box(0xC9C7BE, 2.6,-18.675,2,4.15,5.18,5.512)
    for y in (-20.68,-18.62):
        p = [(x,y,z) for x,z in [(-10,.16),(-7.5,1.54),(-5,2.75),(-3.4,2.91),(-.9,4.28),(1.6,5.5)]]
        if y < -19:
            p.extend([(3.54,y,5.5),(3.54,-16.8,5.5)])
        else:
            p.append((1.66,-17,5.5))
        railing(p)


def approach():
    stone.box(0xABAFAF,0,30.24,9,11.52,10.24,10.975)
    # Transverse wood boards and a tactile strip on the road-side bridge.
    for j in range(43):
        y = 24.5+j*.268
        tint = rng.choice([0xB77D5B,0xBA8361,0xBD8665,0xB67C5F])
        stone.panel(tint,[(-4.5,y,11.012),(4.5,y,11.012),(4.5,y+.26,11.012),(-4.5,y+.26,11.012)])
    for j in range(3):
        x = -2.52+.09*j
        stone.panel(0xD4CBC3,[(x,21,11.022),(x+.052,21,11.022),
                              (x+.052,36,11.022),(x,36,11.022)])
    for sign in (-1,1):
        x = sign*4.42
        railing([(x,24.58+j*1.62,11) for j in range(8)])
        for j in range(3):
            y = 24.65+5.56*j
            strut((x,y,11),(x,y,12.3),.154,IVORY)
            lamp.box(0xFFF3D3,x,y,.18,.18,12.25,12.38)
        strut((sign*3.54,28.6,-8),(sign*3.54,28.6,10.28),.42,ASH,8)
    # Deeply shadowed entry vestibule, bronze frames and doors.
    stone.box(0xADAEA9,0,20.3,10.3,3.7,14.65,15.36)
    for s in (-1,1):
        stone.box(0xB6B7B5,4.82*s,20.34,.68,3.62,11,14.7)
        alloy.box(0x885C35,s*4.36,21.1,.27,1.65,11,14.75)
    alloy.box(0x9A7047,0,21.1,8.51,1.65,14,14.66)
    for j in range(6):
        x = (j-3)*1.42
        tone = 0x62818B if j%2 else 0x4B6C79
        glass.wall((0x253341,0x253341,tone,tone),(x+1.42,21.53),(x,21.53),11,13.15)
        glass.wall((tone,tone,INK,INK),(x+1.42,21.53),(x,21.53),13.15,14)
        glass.wall(0x889FA7,(x+.28,21.57),(x+.22,21.57),11.17,13.87)
        alloy.box(0x78583B,x+.71,21.55,1.42,.07,11,11.13)
        alloy.box(0xA48A65,x,21.56,.08,.08,11,14)
        if j in (2,3):
            u = (.17 if j == 3 else -.17)
            strut((u,21.66,11.82),(u,21.66,12.54),.04,IVORY)
            for k in (11.92,12.44):
                strut((u,21.53,k),(u,21.66,k),.024,ASH,4)
        lamp.box(IVORY,x+.71,21.64,.26,.24,13.935,14.03)
        alloy.box(0x777970,x+.71,22.155,.024,.017,14.65,15.36)
    # Brushed stone jambs with bronze information plates.
    for s in (-1,1):
        x = 4.82*s
        alloy.box(0x3A4246,x,22.175,.46,.054,12.14,12.98)
        for k in range(4):
            h = 12.83-.096*k
            alloy.wall(0xD2B686,(x+.16,22.209),(x-.16,22.209),h,h+.033)
        for j in range(4):
            h = 11.78+j*.77
            alloy.wall(0x717D81,(x+.34,22.151),(x-.34,22.151),h,h+.018)


def portico():
    # Ring of open piloti facing the water, behind it a glazed stair lobby.
    curtain(60,26,15.5,15.5,0,4.7,[0,2.55,3.32,4.03,4.7])
    for a in (60,255):
        q = [pt(a,8.36,0), pt(a,15.5,0),pt(a,15.5,4.7),pt(a,8.36,4.7)]
        stone.panel(0xCCC7BE,q if a == 60 else q[::-1])
    sector(stone, 0xBBB7AF, [(8.5,0),(8.5,4.72)],-105,60,22)
    sector(alloy, 0x777976, [(8.55,0),(8.55,.39)],-105,60,22)
    for a in (-40,10):
        glass.wall(0x30434A,pt(a-12,8.81,0)[:2],pt(a+12,8.81,0)[:2],0,2.9)
        for side in (-1,1):
            u = a+12*side
            q = [pt(u,8.4,0),pt(u,8.81,0),pt(u,8.81,2.9),pt(u,8.4,2.9)]
            alloy.panel(ASH,q[::-side])
        strut(pt(a,8.7,0),pt(a,8.7,2.9),.055,IVORY,4)
        strut(pt(a-12,8.82,2.91),pt(a+12,8.82,2.91),.11,ASH,4)
    for j in range(16):
        a = -97.5+j*10
        bay(lamp,0xF8F0D6, a-.7,a+.7,14.23,4.675,14.52,4.675)
        bay(stone,0x733C26,a-.15,a+.15,8.4,4.688,17.2,4.688)
    sector(stone,0x958B81,[(25,-8),(25,0)])
    for j in range(48):
        a = j*7.5
        stone.panel(0xA8A59D,[(0,0,0),pt(a,8.6,0),pt(a+7.5,8.6,0)])
        for i,(r,R) in enumerate(((8.6,12),(12,14.75),(14.75,17),(17,22.6),(22.6,25))):
            tint = [0xA8A59E,0xBAB9B2,0x8C8D89,0xD3CFC8,0xB8A997][i]
            inner = [0x817E77,0xA8A59E,0x8C8D89,0xBAB7B2,0xB8A997][i]
            bay(stone,(tint,tint,inner,inner),a,a+7.5,R,0,r,0)
    stone.box(0xBEBCB2,0,-24.5,8,1,-8,.012)
    for offset,base in [(25,0),(30,-2.38)]:
        for i in range(14):
            y = -offset-4*i/14
            z = base-i*.17
            stone.wall(0xA6A397,(-4,y),(4,y),z-.17,z)
            stone.panel(0xD2CFC4,[(-4,y-4/14,z-.17),(4,y-4/14,z-.17),(4,y,z-.17),(-4,y,z-.17)])
        for sign in (-1,1):
            x = 4*sign
            for i in range(14):
                y,z = -offset-4*i/14, base-.17*(i+1)
                stone.panel(0xA6A39B,[(x,y,-8),(x,y-4/14,-8),
                                       (x,y-4/14,z),(x,y,z)][::-sign])
    stone.box(0xC7C4BC,0,-29.5,8,1,-8,-2.38)
    stone.wall(0xA6A39B,(-4,-34),(4,-34),-8,-4.76)
    for sign in (-1,1):
        x = 3.92*sign
        railing([(x,-s,h) for s,h in [(25,0),(27,-1.19),(29,-2.38),
                                       (30,-2.38),(32,-3.57),(34,-4.76)]])


dome()
drum()
terraces()
approach()
portico()
for finish in (stone, glass, lamp, alloy):
    finish.bake()
bpy.ops.export_scene.gltf(filepath=str(GLB), export_yup=True, export_vertex_color="ACTIVE",
                          export_extras=True, export_animations=False)
