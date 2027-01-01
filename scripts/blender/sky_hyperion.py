"""Blender build of Mokdong Hyperion A, B, C and the department store façade. Metres, +Y up in the GLB.

blender -b -t 1 --python-exit-code 1 -P scripts/blender/sky_hyperion.py
node scripts/compress-heroes.mjs public/models/heroes/hyperion.glb

Requires fonts-noto-cjk. No bitmaps, live fonts, scene lights or animation.
OSM contributors, ODbL (ways 254298829, 254298828, 254298830). The saved
tower frames, podium bounds, five metre skirts and three metre aerials
come from HYPERION_TOWERS and the original landmark builder.

https://www.skyscrapercenter.com/complex/216 (heights, storeys and roof view)
https://commons.wikimedia.org/wiki/File:Mok-dong_Hyperion.jpg (trusses and crowns)
https://www.ehyundai.com/newPortal/DP/DP000000_V.do?branchCd=B00142000
(Mokdong branch photo, corner entrance, arches, residential glazing and stone).
The folded plan, division into floors, entries and lighting are estimates.
The separate department store façade covers the existing map building.
https://www.ehyundai.com/newPortal/DP/FG/FG000000_V.do?branchCd=B00142000 (7F guide)
Its course heights are estimates. Korean lettering and the sunrise panel
are original, fixed interpretations of the visible signage and screen.
"""
import json
import math
from pathlib import Path
import random

import bpy

ROOT = Path(__file__).resolve().parents[2]
META = ROOT / "public/data/landmarks-meta.json"
OUTPUT = ROOT / "public/models/heroes/hyperion.glb"
LEVELS = (69, 63, 54)

STONE = 0xe0d4c7
PALE = 0xf2eee4
SHADE = 0xa39991
BRONZE = 0x756252
FRAME = 0x263943
BLUE = 0x5f8792
LIGHT = 0xbad6d8


def linear(color, gain):
    def channel(shift):
        c = ((color >> shift) & 255)/255
        return min(1, gain*(c/12.92 if c <= .04045 else ((c+.055)/1.055)**2.4))

    return (channel(16), channel(8), channel(0), 1)


class Surface:
    """One vertex-coloured mesh per finish, shared across all three towers."""
    def __init__(self, name, rough, metal, emission=None):
        self.name = name
        self.rough = rough
        self.metal = metal
        self.emission = emission
        self.points, self.faces, self.colors = [], [], []

    def add(self, vertices, color, gain=1):
        first = len(self.points)
        self.points.extend((x, -z, y) for x, y, z in vertices)
        self.faces.append(tuple(range(first, len(self.points))))
        self.colors.extend([linear(color, gain)]*len(vertices))

    def emit(self):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.points, [], self.faces)
        mesh.update()
        attr = mesh.color_attributes.new(name="Color", type="BYTE_COLOR", domain="POINT")
        for v, color in zip(attr.data, self.colors):
            v.color = color
        mat = bpy.data.materials.new(self.name)
        mat.use_backface_culling = True
        mat.use_nodes = True
        tree = mat.node_tree
        bsdf = tree.nodes.get("Principled BSDF")
        col = tree.nodes.new("ShaderNodeVertexColor")
        col.layer_name = attr.name
        tree.links.new(col.outputs["Color"], bsdf.inputs["Base Color"])
        bsdf.inputs["Metallic"].default_value = self.metal
        bsdf.inputs["Roughness"].default_value = self.rough
        if self.emission:
            bsdf.inputs["Emission Color"].default_value = (*self.emission, 1)
            bsdf.inputs["Emission Strength"].default_value = 1
        mesh.materials.append(mat)
        bpy.context.collection.objects.link(bpy.data.objects.new(self.name, mesh))
        mesh.calc_loop_triangles()
        return len(mesh.loop_triangles)


class Plane:
    """A local façade frame from left to right as seen from the street."""
    def __init__(self, parent, x=0, z=0, tx=1, tz=0):
        self.parent = parent
        self.x, self.z, self.tx, self.tz = x, z, tx, tz

    def __call__(self, u, y, d):
        return self.parent(self.x+u*self.tx-d*self.tz, y, self.z+u*self.tz+d*self.tx)

    def panel(self, surface, left, right, base, top, depth, color, gain=1):
        surface.add([self(left,base,depth), self(right,base,depth),
                     self(right,top,depth), self(left,top,depth)], color, gain)

    def box(self, surface, x, y, z, w, h, d, color, gain=1):
        a, b = x-w/2, x+w/2
        c, e = z-d/2, z+d/2
        self.panel(surface, a, b, y, y+h, e, color, gain)
        self.panel(surface, b, a, y, y+h, c, color, gain*.91)
        for u, near, far in ((a,c,e), (b,e,c)):
            surface.add([self(u,y,near), self(u,y,far), self(u,y+h,far),
                         self(u,y+h,near)], color, gain*.83)
        for height, near, far in ((y,c,e), (y+h,e,c)):
            surface.add([self(a,height,near), self(b,height,near), self(b,height,far),
                         self(a,height,far)], color, gain*(.64 if height==y else 1.04))

    def letters(self, surface, text, width, y, d, color=PALE):
        # Bake individual glyph contours into the same mesh as the canopy lamps.
        curve = bpy.data.curves.new("Portal", "FONT")
        curve.font = bpy.data.fonts.load("/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc",
                                         check_existing=True)
        curve.body, curve.fill_mode, curve.resolution_u = text, "FRONT", 2
        curve.space_character = 1.21
        obj = bpy.data.objects.new(curve.name, curve)
        bpy.context.collection.objects.link(obj)
        evaluated = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
        mesh = evaluated.to_mesh()
        xs, ys = zip(*[(v.co.x, v.co.y) for v in mesh.vertices])
        cx, cy = (max(xs)+min(xs))/2, (max(ys)+min(ys))/2
        scale = width/(max(xs)-min(xs))
        points = [self((u-cx)*scale, y+(v-cy)*scale, d) for u, v in zip(xs, ys)]
        for tri in mesh.loop_triangles:
            surface.add([points[i] for i in tri.vertices], color)
        evaluated.to_mesh_clear()
        bpy.data.objects.remove(obj, do_unlink=True)
        bpy.data.curves.remove(curve)


def entrance(p, threshold, finishes):
    stone, glass, metal, warm, cool, _ = finishes
    # Pivot doors, inner transom, bronze jambs and lettering beneath
    # a projecting canopy. The entire entrance stays inside its podium.
    p.panel(glass, -7, 7, -.05, 7.46, -2.44, 0x273e4b)
    p.box(stone, 0, threshold+6.52, -1.26, 13.99, max(.1,.95-threshold), 1.54, STONE)
    for sign in (-1,1):
        p.box(stone, sign*6.6, threshold-.2, -1.38, .72, 6.71, 2.17, PALE)
        p.box(metal, sign*6.6, threshold-.2, -.27, .79, .46, .17, BRONZE)
        p.box(metal, sign*5.44, threshold+.54, -2.13, .13, 4.46, .31, BRONZE)
        p.panel(warm, sign*5.44-.093, sign*5.44+.093, threshold+1.4, threshold+4.2,
                -1.955, PALE)
    for i in range(-4,4):
        x = (i+.5)*1.25
        p.panel(glass, x-.6, x+.6, threshold+.13, threshold+3.47, -2.36,
                0x36596a if i%2 else 0x416676)
        p.panel(warm, x-.58, x+.58, threshold+3.6, threshold+4.83, -2.36, 0x79979c)
        p.box(metal, x-.625, threshold+.06, -2.29, .075, 4.94, .12, FRAME)
        if -2<=i<=1:
            p.box(metal, x+(.46 if i%2==0 else -.46), threshold+.86, -2.16,
                  .067, 1.18, .14, 0xceb590)
    p.box(stone, 0, -.07, -1.24, 12.58, threshold+.15, 2.36, SHADE)
    for x in (-5.06,5.06):
        p.box(metal, x, threshold+.07, -2.27, .18, 4.85, .18, BRONZE)
    for i in range(-4,5):
        p.panel(cool, i*1.24-.31, i*1.24+.31, threshold+3.13, threshold+3.19,
                -2.27, LIGHT)
    for i in range(-3,4):
        p.box(metal, i*1.72, threshold+4.88, -1.19, .06, .08, 2.04, BRONZE)
    p.box(metal, 0, threshold+3.45, -2.28, 10.1, .15, .2, FRAME)
    p.box(metal, 0, threshold+4.96, -1.27, 13.8, 1.39, 2.38, FRAME)
    p.box(metal, 0, threshold+6.34, -1.23, 14.1, .18, 2.40, BRONZE)
    p.letters(cool, "하이페리온", 5.93, threshold+5.65, -.035)
    for d in (-.55,-1.86):
        p.box(warm, 0, threshold+4.91, d, 11.4, .06, .11, PALE)


def podium(base, w, d, index, finishes):
    stone, glass, metal, warm, cool, _ = finishes
    # Original ground envelope [-(w+5)/2, +(w+5)/2] x [-(d+5)/2, +(d+5)/2].
    # The site drops over four metres along the east edge of tower C.
    base.box(stone, 0, -5, 0, w+5, 4.93, d+5, 0x777371)
    # Recess the door plane behind the canopy, with stone returns to the
    # surrounding storefronts. The ground map stays a solid rectangle.
    door_side = -1 if index == 0 else 1
    base.box(stone, 0, -.07, -door_side*1.14, w+4.02, 7.53, d+1.74, STONE)
    cheek = (w+4.02-14)/2
    for sign in (-1,1):
        base.box(stone, sign*(7+cheek/2), -.07, door_side*(d/2+.87),
                 cheek, 7.53, 2.28, STONE)
    base.box(stone, 0, 7.46, 0, w+4.02, 10.16, d+4.02, STONE)
    base.box(stone, 0, 17.62, 0, w+5, .38, d+5, PALE)
    base.box(stone, 0, 18, 0, w+2.8, .32, d+2.8, SHADE)
    for j, (tx,tz) in enumerate(((1,0),(0,-1),(-1,0),(0,1))):
        span, depth = (w+5,d+5) if tx else (d+5,w+5)
        p = Plane(base,-tz*depth/2,tx*depth/2,tx,tz)
        main = j == (2 if index==0 else 0)
        end = span/2-.3
        # Vertical fluted window fields and narrow stone joints.
        for height, thickness in ((7.38,.29), (8.07,.13), (16.87,.19)):
            p.box(stone, 0, height, -.26, span-.34, thickness, .47, PALE)
        for y in (9.53,11.08,12.63,14.18,15.73):
            p.panel(stone, -end, end, y, y+.045, -.415, SHADE)
        for sign in (-1,1):
            near = 7.6 if main else .86
            far = end-1.32
            count = 4 if main else 6
            for i in range(count):
                width = (far-near)/count
                u = sign*(near+(i+.5)*width)
                a, b = u-width*.44, u+width*.44
                p.panel(glass, a, b, .10, 3.61, -.35, 0x35586a, .83+.09*(i%3))
                if (i+j)%3:
                    p.panel(warm, a+.13, b-.13, 3.68, 6.8, -.20, 0x547684)
                else:
                    p.panel(glass, a, b, 3.61, 7.34, -.35, FRAME)
                p.panel(metal, u-.06, u+.06, .10, 7.34, -.086, FRAME)
                if (i+j+index)%4 == 1:
                    for y in (9,14):
                        p.panel(metal, a+.28, b-.28, y, y+1.63, -.32, FRAME)
                        for k in range(5):
                            p.panel(metal, a+.28, b-.28, y+.13+.3*k, y+.23+.3*k, -.23, SHADE)
                else:
                    p.panel(glass, a+.1, b-.1, 8.71, 16.14, -.34, BLUE, .74)
                    p.panel(metal, u-.055, u+.055, 8.74, 16.14, -.23, LIGHT)
                    for y in (11.33,13.69):
                        p.panel(metal, a+.1, b-.1, y, y+.18, -.20, LIGHT)
            for u in (near,far):
                p.box(stone, sign*u, -.06, -.26, .47, 17.53, .46, PALE)
            for y in (1.16,3.47,6.82):
                a, b = sorted((sign*(near+.2), sign*(far-.2)))
                p.panel(metal, a, b, y, y+.14, -.063, BRONZE)
        if main:
            entrance(p, (.02,.19,.99)[index], finishes)
            for j in range(-4,5):
                u = j*1.46
                p.panel(glass, u-.62, u+.62, 12.52, 15.6, -.27, BLUE, .73+.07*(j%4))
                p.panel(metal, u-.62, u+.62, 14, 14.11, -.18, BRONZE)
            p.box(stone, 0, 12.26, -.29, 13.74, .26, .49, PALE)
            p.box(stone, 0, 15.65, -.29, 13.74, .17, .49, PALE)


def floors(base, w, d, height, index, finishes):
    stone, glass, metal, warm, cool, _ = finishes
    # The two broad glazed faces sit back behind the canted corner bays.
    # The narrower faces turn back again into a deeper service recess.
    half = [(-.34,.825), (.34,.825), (.53,1), (1,.54), (1,.25), (.75,.13),
            (.75,-.13), (1,-.25), (1,-.54), (.53,-1)]
    ring = [(x*w/2,z*d/2) for x,z in half+[(-x,-z) for x,z in half]]
    top = height-10
    count = LEVELS[index]-5
    pitch = (top-19.3)/count
    rng = random.Random(254298829+index)
    for i, (x,z) in enumerate(ring):
        x1,z1 = ring[(i+1)%len(ring)]
        length = math.hypot(x1-x,z1-z)
        tx,tz = (x1-x)/length, (z1-z)/length
        p = Plane(base, x, z, tx, tz)
        broad = i%10 == 0
        shaft = i%10 == 5
        bevel = i%10 in (2,8)
        # Continue the roof to the exact profile, including the recesses.
        stone.add([base(0,top,0),base(x,top,z),base(x1,top,z1)], SHADE)
        margin = 1.45 if shaft else (.57 if bevel else .41)
        left, right = margin, length-margin
        panes = 2 if shaft else round((right-left)/1.6)
        # Tile the skin exactly. A window offset a few centimetres over a
        # solid wall would fight that wall in the depth buffer at 1-2 km.
        for a,b in ((0,left), (right,length)):
            p.panel(stone, a,b,18.32,top,0,STONE,.74 if shaft else 1)
        start = 18.32
        for j in range(count):
            y = 18.32+j*pitch
            # The profile photo shows 19 storeys above A's upper truss.
            truss = j in (count-20,count-39) and not broad
            inset = .98 if shaft and not truss else .48
            bottom, high = y+inset, y+pitch-inset
            p.panel(stone,left,right,start,bottom,0, PALE if truss else STONE,
                    .74 if shaft else 1)
            start = high
            if truss:
                p.panel(glass, left,right,bottom,high,0, 0x253139)
                for sign in (-1,1):
                    mid = (left+right)*.5
                    x0 = mid+sign*(right-left)*.41
                    x1 = mid+sign*(right-left)*.16
                    p0 = .38 if bevel else .21
                    stone.add([p(x0-p0,bottom,.32),p(x0+p0,bottom,.32),
                               p(x1+p0,high,.32),p(x1-p0,high,.32)], PALE)
                p.panel(stone, 0,length, y-.52,bottom,.33,PALE)
                p.panel(stone, 0,length, high,y+pitch+.49,.33, PALE)
                if bevel:
                    p.panel(warm, left,right,high-.105,high,.29,LIGHT)
                continue
            if shaft:
                p.panel(glass,left,right,bottom,high,0,FRAME)
                continue
            # Lower transom and opening panes share boundaries with the
            # glazing. Partial curtains use the same method at night.
            if j < 9 or broad or bevel:
                p.panel(glass,left,right,bottom,bottom+.64,0,0x41626f)
                if j < 9:
                    p.panel(metal,left,right,bottom+.58,bottom+.69,.18,0x9da9a8)
                bottom += .64
            n = 2 if broad or bevel else 1
            for k in range(n):
                a,b = left+(right-left)*k/n,left+(right-left)*(k+1)/n
                tint = rng.random()
                mat = warm if tint<.21 else cool if tint<.304 else glass
                color = (0x6c999d,0x497881,0x385d6a,0x619397)[rng.randrange(4)]
                gain = .95 if bevel else 1.14 if broad else .79
                if mat is not glass and rng.random() < .73:
                    split = (a+b)/2
                    if rng.random() < .5:
                        p.panel(glass, a,split,bottom,high,0, color,gain*.77)
                        a = split
                    else:
                        p.panel(glass, split,b,bottom,high,0, color,gain*.81)
                        b = split
                p.panel(mat,a,b,bottom,high,0,color,gain)
        p.panel(stone, left,right,start,top,0,STONE)
        if not shaft:
            for k in range(1,panes):
                u = left+(right-left)*k/panes
                p.panel(metal,u-.053,u+.053,18.45,top-.86,.225,0xb1bebb)
        # Narrow returns on the faceted corners catch light at a grazing angle.
        for u in (left-.14,right+.14):
            p.panel(stone,u-.14,u+.14,18.32,top,.18,PALE,.94)
        p.panel(metal,0,length,top-.99,top-.82,.23,SHADE)


def rooftop(base, w, d, h, index, finishes):
    stone, glass, metal, warm, cool, beacon = finishes
    top = h-10
    size = (14.8,13.82,11.65)[index]
    base.box(stone, 0, top, 0, size, 8.35, d*.62, STONE)
    base.box(stone, 0, h-1.84, 0, size+2.2, 1.84, d*.71, PALE)
    for sign in (-1,1):
        p = Plane(base,0,sign*d*.31,sign,0)
        p.panel(glass, -size*.46,size*.46,top+.91,h-2,.06, FRAME)
        for y in (top+1,top+3.63,top+6.6):
            p.panel(stone, -size*.46,size*.46,y,y+.31,.19,STONE)
        # Tapered supports flare out under the cap in the skyline photo.
        for i in range(6):
            u = size*.177*(i-2.5)
            x0,x1 = u-.45,u+.45
            lower,upper = top+.14,h-1.82
            stone.add([p(x0,lower,.5),p(x1,lower,.5),p(x1,upper,1.89),
                       p(x0,upper,1.89)],PALE)
            for x,seq in ((x0,False),(x1,True)):
                points = [p(x,lower,0),p(x,lower,.5),p(x,upper,1.89),p(x,upper,0)]
                stone.add(points[::-1] if seq else points,STONE,.71)
        p.box(warm,0,h-2.15,1.72,size+.95,.31,.24,PALE)
        for j in range(-2,3):
            u = size*.177*j
            p.panel(warm,u-.47,u+.47,top+1.5,top+2.68,.35,LIGHT)
        p.box(metal,0,h-1.71,1.92,size+2.28,.22,.25,BRONZE)
        side = Plane(base,sign*size/2,0,0,-sign)
        side.panel(glass,-6.38,6.38,top+2.0,top+6.7,.1,FRAME)
        for j in range(8):
            y = top+2.16+.56*j
            side.panel(metal,-6.38,6.38,y,y+.18,.18,0x84837f)
        # Roof plant and protected upstands on both sides.
        side.box(metal,0,top,4.66,12.4,1.4,5.12,0x727d83)
        for j in range(-3,4):
            side.box(metal,j*1.61,top+1.4,4.66,1.04,.42,4.34,0xa6afa9)
    # Open service gantry on the eastern edge of the tallest tower.
    if index==0:
        for x in (11.8,15.16):
            for z in (-3.1,.26):
                base.box(metal,x,top+1.33,z,.31,8.7,.31,FRAME)
        for j in range(3):
            for nx,nz in ((1,0),(-1,0),(0,1),(0,-1)):
                lattice = Plane(base,13.48+nx*1.68,-1.42+nz*1.68,nz,-nx)
                for sign in (-1,1):
                    a, b = sign*1.58, -sign*1.58
                    y = top+1.43+j*2.9
                    metal.add([lattice(a-.11,y,.06),lattice(a+.11,y,.06),
                               lattice(b+.11,y+2.63,.06),lattice(b-.11,y+2.63,.06)],BRONZE)
            base.box(metal,13.48,top+4+j*2.9,-1.42,5.6,.42,5.6,0x626d73)
    base.box(metal, 0, h, 0, .34, 2.57, .34, FRAME)
    base.box(beacon, 0, h+2.57, 0, .53, .43, .53, 0xd83e33)


# Mokdong branch exterior. The existing seven-storey map building still
# supplies the roof, equipment and collision. These are the five supporting
# corners of its eleven-point outline in the same local frame as the towers.
# A small offset bridges two notches at the diagonal entrance. OSM 254292805.
OUTLINE = ((73.84,26.22), (65.74,72.82), (64.04,72.52), (63.84,74.02),
           (48.04,84.72), (46.54,84.42), (46.34,85.92), (12.74,79.22),
           (-13.06,74.02), (-1.26,12.02), (12.74,14.62))
CORNERS = (0, 1, 6, 8, 9)
STORE = tuple(OUTLINE[i] for i in CORNERS)
ROOF = 36.15345


def store_edges(offset, outline=STORE):
    lines = []
    for (x,z),(bx,bz) in zip(outline, outline[1:]+outline[:1]):
        length = math.hypot(x-bx,z-bz)
        nx,nz = (bz-z)/length,(x-bx)/length
        lines.append((nx,nz,nx*x+nz*z+offset))
    # Intersect consecutive offset lines so the bevels and roof ledges
    # share their mitres, including at the two ends of the entrance.
    result = []
    for i,(a,b,c) in enumerate(lines):
        d,e,f = lines[i-1]
        det = a*e-b*d
        result.append(((c*e-b*f)/det, (a*f-c*d)/det))
    return result


def ring(p, mat, u, y, d, radius, color, steps=16, inner=0, arc=math.tau):
    def at(i, r):
        a = i*arc/steps
        return p(u+r*math.cos(a), y+r*math.sin(a), d)
    for i in range(steps):
        pts = [at(i,inner), at(i,radius), at(i+1,radius)]
        if inner:
            pts.append(at(i+1,inner))
        mat.add(pts, color)


def media_panel(p, finishes):
    """Original layered sunrise over the river, independent of the billboard photo."""
    stone, glass, metal, warm, cool, _ = finishes
    p.box(stone,0,16.63,.18,10.09,10.08,.23,SHADE)
    p.panel(metal,-4.84,4.84,16.81,26.52,.31,BRONZE)
    p.panel(glass,-4.62,4.62,17.02,26.32,.34,0xe88a55)
    ring(p,warm,.36,22.96,.38,2.18,0xffd46b,28)
    for j,color in enumerate((0x985975,0x486188,0x104961)):
        def wave(i):
            x = -4.62+i*9.24/18
            return (x,21.7-j*.95+.59*math.cos(x*.87+j*2)-.51*math.sin(x*.38+2*j))
        for i in range(18):
            a,y = wave(i)
            b,z = wave(i+1)
            d = .414+j*.037
            glass.add([p(a,17.02,d),p(b,17.02,d),p(b,z,d),p(a,y,d)],color)
    # Broken reflections running down the river.
    for j in range(9):
        u,y = .35+.49*math.sin(j*1.3),17.27+.251*j
        w = 1.33-.088*j
        p.panel(warm if j%3 else cool,u-w,u+w,y,y+.095,.52,0xffc785)
    for u in (-2.9,-1.9):
        stone.add([p(u-.62,24.26,.53),p(u,24.43,.53),p(u+.51,24.23,.53),
                   p(u,24.63,.53)],PALE)


def store_portal(p, finishes):
    stone, glass, metal, warm, cool, _ = finishes
    # Shallow reveal, paired fluted columns and a clock in the pediment.
    # The grade at the front corner varies from about .64 to .98 metres.
    for sign in (-1, 1):
        u = sign*10.42
        p.box(stone,u,4.36,.17,.52,31.68,.28,PALE)
        for y in (4.62,27.47,34.93):
            p.box(stone,u,y,.22,.94,.38,.42,SHADE)
    p.box(stone,0,35.14,.17,21.95,.52,.36,PALE)
    p.panel(warm,-10.89,10.89,35.01,35.14,.28,PALE)
    p.panel(glass,-9.25,9.25,.57,8.92,.073,0x25404a)
    for i in range(-5,5):
        u = (i+.5)*1.19
        p.panel(glass,u-.53,u+.53,.96,4.21,.15,0x365564 if i%3 else 0x557583)
        p.panel(warm,u-.53,u+.53,4.44,5.33,.16,0x6899a2)
        p.panel(glass,u-.53,u+.53,5.57,8.72,.15,0x547982)
        p.panel(metal,u-.59,u-.53,1.04,8.84,.22,BRONZE)
        p.panel(metal,u+.37,u+.43,1.8,3.1,.23,0xddc396)
    p.box(stone,0,.46,.295,12.9,.60,.48,SHADE)
    p.box(metal,0,4.17,.275,12.72,.24,.48,0x64777b)
    p.panel(warm,-6.09,6.09,4.15,4.24,.55,PALE)
    for u in (-8.79,-6.93,6.93,8.79):
        p.box(stone,u,.43,.29,.78,8.86,.42,PALE)
        for y in (.51,1.28,8.32):
            p.box(stone,u,y,.27,1.07,.41,.55,SHADE if y<1 else STONE)
        for i in range(-2,3):
            x = u+.13*i
            p.panel(stone,x-.028,x+.028,1.72,8.29,.515,SHADE)
    p.box(stone,0,8.75,.26,19.68,1.91,.44,PALE)
    p.panel(metal,-9.5,9.5,8.75,9.06,.50,BRONZE)
    p.letters(warm,"목동점",3.2,9.81,.55,FRAME)
    stone.add([p(-9.8,10.66,.28),p(9.8,10.66,.28),p(0,15.28,.28)],0xbac8c8)
    for sign in (-1,1):
        # Pair of mitred raking cornices.
        for y,depth,color in ((10.38,.34,SHADE),(10.65,.40,PALE),(10.96,.49,BRONZE)):
            pts = [p(sign*9.84,y,depth),p(0,y+4.63,depth),
                   p(0,y+4.91,depth),p(sign*9.84,y+.28,depth)]
            stone.add(pts if sign<0 else pts[::-1],color)
    ring(p,metal,0,12.59,.38,1.31,0x9d8556,24)
    ring(p,glass,0,12.59,.42,1.14,0x242932,24)
    for i in range(12):
        a = math.pi*i/6
        u,y = math.sin(a),12.59+math.cos(a)
        p.panel(warm,u-.048,u+.048,y-.071,y+.071,.46,PALE)
    for x,h in ((-.54,.33),(.70,.55)):
        warm.add([p(-.052,12.59,.51),p(.052,12.59,.51),
                  p(x+.052,h+12.59,.51),p(x-.052,h+12.59,.51)],0xf9d577)
    media_panel(p, finishes)
    p.letters(cool,"현대백화점",10.34,30.75,.23,0x242f38)


def arcade(p, side, length, finishes):
    stone, glass, metal, warm, cool, _ = finishes
    # Five arched bays flank the corner. A projecting keystone, round
    # windows and paired mouldings give the stonework depth at eye level.
    width = 6.1
    mid = side*(length/2-20)
    p.panel(stone,mid-16.1,mid+16.1,5.02,26.43,.075,0xe3e1d8)
    for j in range(5):
        u = mid+width*(j-2)
        for radius,depth,band,color in ((3.03,.16,.64,SHADE),(2.93,.23,.39,PALE)):
            ring(p,stone,u,18.81,depth,radius,color,10,radius-band,math.pi)
        # Thin cove lights sit under the lip rather than filling the blind arch.
        ring(p,warm,u,18.81,.19,2.48,PALE,10,2.404,math.pi)
        p.box(stone,u,21.09,.31,.66,1.18,.34,STONE)
        ring(p,metal,u,18.46,.19,1.25,BRONZE)
        ring(p,glass,u,18.46,.24,1.06,0x154050)
        p.panel(metal,u-1.06,u+1.06,18.39,18.53,.31,LIGHT)
        p.panel(metal,u-.064,u+.064,17.4,19.52,.31,LIGHT)
        for k in range(3):
            x = u+1.92*(k-1)
            p.panel(cool if (k+j)%4==0 else glass,x-.89,x+.89,23.77,25.98,.17,
                    (0x335e72,0x356e79,0x4c8387)[(j+k)%3])
    for j in range(6):
        u = mid+width*(j-2.5)
        p.box(stone,u,4.17,.17,.68,14.56,.25,PALE)
        p.box(stone,u,18.14,.26,1.32,.64,.44,STONE)
    for sign in (-1,1):
        u = mid+16.55*sign
        p.box(stone,u,4.46,.24,.97,22.69,.45,STONE)
        p.box(stone,u,26.59,.23,1.53,.63,.42,SHADE)
    p.panel(warm,mid-15.34,mid+15.34,4.20,4.31,.37,PALE)
    for y in (4.33,23.46,26.04):
        p.box(stone,mid,y,.26,32.07,.22,.46,PALE)
    for j in range(-3,4):
        u = mid+4.3*j
        p.panel(glass,u-1.91,u+1.91,.51,4.27,.11,FRAME)
        p.panel(warm,u-1.67,u+1.67,3.41,4.09,.17,BLUE)
        p.panel(metal,u-.07,u+.07,.54,4.28,.24,BRONZE)


def department_store(finishes):
    stone, glass, metal, warm, cool, _ = finishes
    shell = store_edges(.44)
    cap = store_edges(.75)
    # Cover the seam at the actual roof, leaving the mapped equipment in place.
    inner = store_edges(-.12, OUTLINE)
    for i, (x,z) in enumerate(shell):
        j = (i+1)%len(shell)
        bx,bz = shell[j]
        span = math.hypot(bx-x,bz-z)
        end = span/2
        p = Plane(lambda u,y,v: (u,y,v), (x+bx)/2, (z+bz)/2, (x-bx)/span, (z-bz)/span)
        p.panel(stone,-end,end,-1.2,4.4,0,0x898285)
        p.panel(stone,-end,end,4.4,ROOF+.11,0,0xddd8d2)
        # Closed, continuous mitred rim around the original roof.
        a,b = cap[i],cap[j]
        def at(pt,h):
            return pt[0],h,pt[1]
        stone.add([at(b,ROOF-.23),at(a,ROOF-.23),at(a,ROOF+.57),at(b,ROOF+.57)],PALE)
        # The inner lip follows all eleven points to bridge the two short
        # returns in the original roof. Pair its vertices with the nearest
        # point on the outer edge, which is straight across the entrance.
        dx,dz = b[0]-a[0], b[1]-a[1]
        v = a
        end_index = CORNERS[j] if j else len(OUTLINE)
        for k in range(CORNERS[i],end_index):
            left, right = inner[k], inner[(k+1)%len(inner)]
            t = ((right[0]-a[0])*dx + (right[1]-a[1])*dz)/(dx*dx+dz*dz)
            u = b if k+1==end_index else (a[0]+dx*t,a[1]+dz*t)
            stone.add([at(u,ROOF+.57),at(v,ROOF+.57),at(left,ROOF+.57),at(right,ROOF+.57)],SHADE)
            stone.add([at(left,ROOF),at(right,ROOF),at(right,ROOF+.57),at(left,ROOF+.57)],STONE)
            v = u
        for k in range(17):
            y = 4.62+1.84*k
            p.panel(stone,-end,end,y,y+.04,.042,0xb2ada8)
        if i == 1:
            store_portal(p, finishes)
            continue
        for y,depth,h in ((4.48,.22,.41),(27.18,.34,.56),(29.26,.24,.33),(35.31,.39,.32)):
            p.box(stone,0,y,depth/2,span-.06,h,depth,PALE)
        p.panel(warm,-end+.24,end-.24,27.04,27.17,.29,PALE)
        bays = round(span/6.13)
        for k in range(1,bays):
            u = span*k/bays-end
            p.panel(stone,u-.42,u+.42,29.62,35.22,.08,0xc5bbae)
        if i in (0,2):
            side = -1 if i==0 else 1
            arcade(p,side,span,finishes)
            left,right = sorted((side*(end-37.5),-side*(end-.81)))
        else:
            left,right = -end+.95,end-.95
        # Quieter service elevations with recessed horizontal window slots.
        n = max(1,round((right-left)/5.1))
        pitch = (right-left)/n
        for k in range(n):
            u = left+pitch*(k+.5)
            p.panel(stone,u-.12,u+.12,4.92,26.92,.11,SHADE)
            for f in range(5):
                y = 5.68+f*4.28
                mat = warm if (k*7+f*3+i)%11==0 else glass
                p.panel(mat,u-pitch*.45,u+pitch*.45,y,y+1.43,.18,0x415564)
                p.panel(metal,u-.08,u+.08,y,y+1.43,.22,LIGHT)


def build(output=OUTPUT):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    finishes = (
        Surface("Pale_granite", .71, .03),
        Surface("Teal_glass", .22, .36),
        Surface("Metal_frames", .37, .55),
        Surface("Night_Glow_Home", .31, .07, (.57,.35,.16)),
        Surface("Night_Glow_Cool", .28, .08, (.30,.41,.57)),
        Surface("Night_Glow_Aerial", .30, .04, (1,.03,.01)),
    )
    specs = json.loads(META.read_text())["specs"]["HYPERION_TOWERS"]
    for index, (x,z,w,d,h,dy,ry) in enumerate(specs):
        base = Plane(lambda u,y,v: (u,dy+y,v), x, z, math.cos(ry), -math.sin(ry))
        podium(base, w,d,index,finishes)
        floors(base, w,d,h,index,finishes)
        rooftop(base, w,d,h,index,finishes)
    department_store(finishes)
    budget = {batch.name: batch.emit() for batch in finishes}
    print("Hyperion", budget, sum(budget.values()), "triangles")
    bpy.ops.export_scene.gltf(
        filepath=str(output), export_format="GLB", export_yup=True,
        export_normals=True, export_texcoords=False, export_tangents=False,
        export_materials="EXPORT", export_attributes=True, export_animations=False,
        export_lights=False, export_cameras=False)


if __name__ == "__main__":
    build()
