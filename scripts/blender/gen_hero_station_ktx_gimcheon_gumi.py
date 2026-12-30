"""Gimcheon (Gumi) station. Blender 4.3, positive Y up in the exported GLB.

    node scripts/gen-daegu-outer-details.mjs station-ktx-gimcheon-gumi

Local frame, six footprints and the covered walks follow the existing mapped
site (OSM way 469064373, aerial layout in the previous station.mjs). Visual
references only, no external artwork, images, typefaces or logos in this file.
https://commons.wikimedia.org/wiki/File:김천구미역2023.jpg (Keeteria, June 2023)
https://namu.wiki/w/김천(구미)역 (opening-day front view and design perspective)

The photos show blue raised letters above an open frame, glass turning
the corner, yellow paired supports, lower trusses and the curved return
to the pavement. Bay spacing, roof sections, unphotographed rear and
platform elevations, door offsets and night lighting are estimates.
"""
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ID = "station-ktx-gimcheon-gumi"
ANGLE = -.3571
C, S = math.cos(ANGLE), math.sin(ANGLE)
LEFT, RIGHT = -24.6, 5.1
FRONT, BACK = -23.4, 22.4
CENTRE = (LEFT + RIGHT) / 2
# Day colour, roughness, metalness, evening light. Panels and glazing
# share the same texel layout at both distances.
ALLOY, LINER, EDGE, SHADE, PANE, ROOM, HALL, TRUSS = range(8)
SKIN, STONE, PANEL, LOUVRE, LAMP, BLUE, DOOR, DECK = range(8, 16)
FINISHES = (
    ('dededb', .47, .29, '202229'), ('bcbdb8', .58, .19, '181712'),
    ('929ca2', .49, .44, '151411'), ('313c47', .43, .31, '060708'),
    ('82a3b8', .19, .28, '182733'), ('8fa7b0', .2, .24, 'ddc391'),
    ('7894a3', .21, .27, '869d9d'), ('f6bc31', .45, .27, 'ad731a'),
    ('d7d9d9', .55, .28, '121416'), ('969795', .76, .04, '08090a'),
    ('d5d5d2', .52, .17, '181818'), ('595f65', .48, .32, '000000'),
    ('fff1ca', .38, .04, 'fff2ce'), ('244885', .31, .22, '487dd6'),
    ('577787', .22, .24, 'b3c1bc'), ('d4d2ce', .69, .11, '302e24'),
)


def rgb(h):
    return tuple(n/255 for n in bytes.fromhex(h))


def swatch(k, x, y, glow):
    base = rgb(FINISHES[k][3 if glow else 0])
    gain = 1
    if k in (PANE, ROOM, HALL, DOOR):
        # As in the plaza view, dark kick plates, a broken reflection
        # of the horizon, then much lighter sky above the transom.
        if x in (0, 1, 62, 63) or y in (0, 1, 62, 63):
            return rgb('080807' if glow else '31424d')
        if glow:
            gain = .32 if y < 13 else (.94 if y > 52 else .78)
            if y in (12, 49):
                gain = .11
        else:
            gain = .53 + .56 * y/64 + .036 * math.sin(x/13)
            if 16 < y < 26 + (x//18)*2:
                gain *= .74
            if y in (12, 49):
                gain *= .47
            if k == DOOR and y in (21, 22):
                return rgb('bac1c0')
    elif k == SKIN:
        gain = (.64, 1.13, .96, .97, 1, .99, 1, .98)[x%8]
    elif k == LOUVRE:
        gain = .6 if y % 4 in (1, 2) else 1.14
    elif k in (PANEL, DECK, STONE):
        gain = .78 if x%16 == 0 or y%16 == 0 else 1
    return tuple(min(v*gain, 1) for v in base)


def material():
    mat = bpy.data.materials.new('Brushed shell, glazing and warm lobby')
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    link = mat.node_tree.links.new

    def texture(name, n, sample, raw=False):
        data = bpy.data.images.new(name, width=n, height=n, alpha=False)
        if raw:
            data.colorspace_settings.name = 'Non-Color'
        data.pixels.foreach_set([v for y in range(n) for x in range(n)
                                 for v in (*sample(x,y), 1)])
        data.update()
        data.pack()
        tex = nodes.new('ShaderNodeTexImage')
        tex.interpolation = 'Closest'
        tex.extension = 'EXTEND'
        tex.image = data
        return tex.outputs['Color']

    def atlas(name, glow):
        return texture(name, 256, lambda x,y:
                       swatch(x//64 + 4*(y//64), x%64, y%64, glow))

    shader = nodes.get('Principled BSDF')
    split = nodes.new('ShaderNodeSeparateColor')
    rm = texture('Station finishes', 4, lambda x,y: (1, *FINISHES[x+y*4][1:3]), True)
    link(rm, split.inputs[0])
    link(split.outputs[1], shader.inputs['Roughness'])
    link(split.outputs[2], shader.inputs['Metallic'])
    link(atlas('Station panels', False), shader.inputs['Base Color'])
    link(atlas('Station windows and lamps', True), shader.inputs['Emission Color'])
    shader.inputs['Emission Strength'].default_value = 1
    return mat


verts, faces, uvs, levels = [], [], [], []
UV = ((0,0), (1,0), (1,1), (0,1))


def face(k, points, detail=False, uv=UV):
    a = len(verts)
    for (x,y,z), (u,v) in zip(points, uv, strict=True):
        # Rotate in station space, then change from Y up to Blender Z up.
        verts.append((4.8 + C*x + S*z, .8 + S*x - C*z, y))
        uvs.append(((64*(k%4)+1.45+61.1*u)/256, (64*(k//4)+1.45+61.1*v)/256))
        levels.append(int(detail))
    faces.append(tuple(range(a, len(verts))))


def wall(k, a, b, z, y, h, detail=False):
    face(k, [(b,y,z), (a,y,z), (a,h,z), (b,h,z)], detail)


def end(k, x, a, b, y, h, detail=False):
    face(k, [(x,y,a), (x,y,b), (x,h,b), (x,h,a)], detail)


def plane(k, a, b, p, q, y, detail=False):
    face(k, [(a,y,q), (b,y,q), (b,y,p), (a,y,p)], detail)


def plate(k, a, b, p, q, y, h, detail=True):
    plane(k,a,b,p,q,h,detail)
    plane(k,a,b,q,p,y,detail)
    end(k,a,p,q,y,h,detail)
    end(k,b,q,p,y,h,detail)
    wall(k,a,b,p,y,h,detail)
    wall(k,b,a,q,y,h,detail)


def beam(k, p, q, r, detail=True, sides=4):
    """A square hollow section, or a round column when sides is larger."""
    p, q = Vector(p), Vector(q)
    t = (q-p).normalized()
    u = t.cross(Vector((0,0,1) if abs(t.z) < .95 else (0,1,0))).normalized()
    v = t.cross(u)
    def point(i):
        a = (i+.5)*math.tau/sides
        return (r/math.cos(math.pi/sides))*(math.cos(a)*u + math.sin(a)*v)
    for i in range(sides):
        a,b = point(i), point(i+1)
        face(k,[p+a,p+b,q+b,q+a],detail)


def bays(a, b, n):
    for i in range(n):
        yield i, a+(b-a)*i/n, a+(b-a)*(i+1)/n


# The rolled leading edge is continuous at each end of the hall, but cut
# away above the two entrance bays to expose the yellow steel trusses.
# Each section lists depth from the station origin and height.
PROFILE = (
    (-23.48,-.38), (-23.48,0), (-24.85,1.72), (-25.8,3.56),
    (-26.26,5.17), (-26.42,6.64), (-26.31,8.32), (-25.96,9.78),
    (-25.36,11.35), (-24.30,13.03), (-22.68,14.85), (-20.30,16.49),
    (-17.38,17.62), (-13.74,18.35), (-9.12,18.674),
    (-3.15,18.65), (4.21,18.23), (12.12,17.50), (22.92,16.37)
)


def shell():
    l, r = LEFT-.8, RIGHT+.8
    def inner(i):
        a = Vector(PROFILE[max(i-1,0)])
        b = Vector(PROFILE[min(i+1,len(PROFILE)-1)])
        d = (b-a).normalized()
        return Vector(PROFILE[i]) + Vector((d.y,-d.x))*1.08

    def sheet(k, u, v, p, q, detail=False):
        face(k,[(u,p[1],p[0]), (v,p[1],p[0]), (v,q[1],q[0]), (u,q[1],q[0])],detail)

    # Cover the crown in long interlocking strips. The framing has a
    # real reveal on either end, visible when approaching along the road.
    for i,(p,q) in enumerate(zip(PROFILE,PROFILE[1:])):
        a,b = inner(i), inner(i+1)
        if i >= 7:
            for _,u,v in bays(l,r,5):
                sheet(SKIN,u,v,p,q)
                sheet(ALLOY,u,u+.043,(p[0],p[1]+.026),(q[0],q[1]+.026),True)
            sheet(LINER,r,l,a,b)
            if i == 7:
                sheet(SHADE,l,r,p,a)
            if i == len(PROFILE)-2:
                sheet(ALLOY,l,r,q,b)
        else:
            for u,v in ((l,l+1.23),(CENTRE-.77,CENTRE+.77),(r-1.23,r)):
                sheet(ALLOY,u,v,p,q)
                sheet(LINER,v,u,a,b)
                for x in (u,v):
                    if x not in (l,r):
                        sheet_end(x,p,q,a,b)
        for x in (l,r):
            sheet_end(x,p,q,a,b)
            d = -.016 if x == l else .016
            line = lambda t: p[t]+.022*(q[t]-p[t])
            face(EDGE,[(x+d,p[1],p[0]),(x+d,line(1),line(0)),
                       (x+d,a.y+.022*(b.y-a.y),a.x+.022*(b.x-a.x)),(x+d,a.y,a.x)],True)

    # Flush glazing at each end of the barrel leaves the curve legible
    # above the lower galleries. The rim overlaps the glass by 18 cm.
    for x in (LEFT,RIGHT):
        sign = 1 if x == RIGHT else -1
        end(STONE,x,FRONT,-16.4,-3,.18)
        for j,z,w in bays(FRONT,-16.4,5):
            end(ROOM if j in (0,3) else PANE,x,z,w,.18,4.88)
            end(HALL if j in (1,2) else PANE,x,z,w,4.88,10.98)
            end(SHADE,x+.071*sign,z,z+.081,.17,10.99,True)
        for y in (1.28,2.16,4.88,6.84,8.07,10.88):
            end(SHADE,x+.048*sign,FRONT,-16.4,y,y+.069,True)
        for i in range(9,len(PROFILE)-1):
            p,q=PROFILE[i:i+2]
            z,w=max(p[0],FRONT),min(q[0],BACK)
            lo=p[1]+(q[1]-p[1])*(z-p[0])/(q[0]-p[0])
            hi=p[1]+(q[1]-p[1])*(w-p[0])/(q[0]-p[0])
            face(PANE,[(x,10.92,z),(x,10.92,w),(x,hi-.85,w),(x,lo-.85,z)])
            for _,t,_ in bays(z,w,max(1,round((w-z)/1.82))):
                end(SHADE,x+sign*.05,t,t+.069,10.91,lo-.82+(hi-lo)*(t-z)/(w-z),True)
        end(SHADE,x+sign*.046,FRONT,BACK,12.01,12.13,True)
    wall(PANEL,RIGHT,LEFT,BACK,-3,15.59)
    wall(HALL,RIGHT-.6,LEFT+.6,BACK+.043,11.96,14.53)
    for _,x,_ in bays(LEFT,RIGHT,16):
        wall(ALLOY,x+.08,x-.08,BACK+.128,11.80,14.60,True)


def sheet_end(x,p,q,a,b):
    face(ALLOY,[(x,p[1],p[0]),(x,q[1],q[0]),(x,b[1],b[0]),(x,a[1],a[0])])


def entry(a,b):
    # A pair of slider banks is set inside the curtain wall. The passable
    # walk-through doors sit on the same axis in rail-entry.js.
    for j,l,r in bays(a,b,8):
        wall(DOOR if j%4 in (1,2) else HALL,l,r,FRONT-.055,.055,3.03)
        wall(ROOM,l,r,FRONT-.09,3.06,3.99,True)
        plate(EDGE,l,l+.058,FRONT-.154,FRONT-.060,.04,3.04)
        if j%4 in (1,2):
            u = l+.19 if j%4 == 2 else r-.19
            beam(ALLOY,(u,.75,FRONT-.193),(u,1.63,FRONT-.193),.025)
    for x in (a,b):
        plate(ALLOY,x-.09,x+.09,FRONT-.30,FRONT-.06,.02,3.97,False)
    wall(SHADE,a,b,FRONT-.158,3.03,3.20)
    wall(LAMP,a+.28,b-.28,FRONT-.187,3.09,3.15,True)
    wall(ALLOY,a,b,FRONT-.160,.045,.16,True)
    for j in (-1,1):
        middle=(a+b)*.5+j*(b-a)*.25
        plate(ALLOY,middle-.84,middle+.84,FRONT-.27,FRONT-.17,2.62,2.85)
        wall(SHADE,middle-.38,middle+.38,FRONT-.278,2.66,2.80,True)
    plate(EDGE,a-.09,b+.09,FRONT-.62,FRONT,3.96,4.17)
    plane(LAMP,a+.21,b-.21,FRONT-.58,FRONT-.43,3.94,True)


def main_hall():
    wall(STONE,LEFT,RIGHT,FRONT,-3,.083)
    for i,a,b in bays(LEFT,RIGHT,10):
        wall(ROOM if i%3 else HALL,a,b,FRONT,.083,5.72)
        wall(PANE if i%4 else HALL,a,b,FRONT,5.72,13.8)
        wall(SHADE,a-.045,a+.045,FRONT-.051,.12,13.82,True)
    for y in (1.19,3.27,5.17,7.36,9.66,11.85):
        wall(SHADE,LEFT,RIGHT,FRONT-.038,y,y+.078,True)
    for midway in (CENTRE-6.85,CENTRE+6.85):
        entry(midway-4.4,midway+4.4)

    plate(EDGE,LEFT-.05,RIGHT+.05,-29.24,FRONT-.02,5.26,5.68,False)
    plane(DECK,LEFT+.05,RIGHT-.05,-29.16,FRONT-.05,5.23)
    for i,u,v in bays(LEFT,RIGHT,12):
        plane(LAMP,u+.35,v-.35,-27.87,-27.57,5.2,True)
        plane(SHADE,u,u+.055,-29.13,FRONT-.05,5.21,True)
    for x in (LEFT+.75,CENTRE,RIGHT-.75):
        beam(EDGE,(x,-.9,-25.02),(x-.14,5.38,-27.06),.34,False,8)
    for lo,hi in ((LEFT+.43,CENTRE-.77),(CENTRE+.77,RIGHT-.43)):
        beam(TRUSS,(lo,6.30,-25.91),(hi,6.30,-25.91),.155,False)
        beam(TRUSS,(lo,9.24,-25.69),(hi,9.24,-25.69),.17,False)
        for i,a,b in bays(lo,hi,8):
            v,w = (a,b) if i%2 else (b,a)
            beam(TRUSS,(v,6.35,-25.91),(w,9.19,-25.69),.119,False)
            if i%2:
                beam(TRUSS,(a,6.34,-25.91),(a,9.19,-25.69),.102)
            beam(EDGE,(a,9.18,-25.54),(a,9.18,FRONT),.081)
    wall(SHADE,LEFT,RIGHT,-25.62,5.77,6.11)


def wing(east):
    # Two ribbed low roofs fall away from the barrel, inside the old
    # 20 m side footprints. Glass goes round the first corner on the west.
    a,b = (RIGHT,24.7) if east else (-45.5,LEFT)
    side = 1 if east else -1
    out = b if east else a
    p,q = -16.4,22
    def fall(x):
        return 10.48 + 1.10 * abs((x-out)/(b-a))

    for i,u,v in bays(a,b,7):
        face(SKIN,[(u,fall(u),q+.16),(v,fall(v),q+.16),
                   (v,fall(v),p-.19),(u,fall(u),p-.19)])
        for z in (p-.19,q+.16):
            face(ALLOY,[(v,9.38,z),(u,9.38,z),(u,fall(u),z),(v,fall(v),z)])
        if i:
            plate(LINER,u-.105,u+.105,p-.19,q+.16,fall(u)-.08,fall(u)+.19)
    end(ALLOY,out,p-.19,q+.16,9.39,10.49)
    wall(STONE,a,b,p,-3,.135)
    wall(PANEL,b,a,q,-3,9.42)
    for i,u,v in bays(a,b,14):
        wall(ROOM if i in (2,3,8) else PANE,u,v,p,.135,4.88)
        wall(HALL if i in (5,6,9) else PANE,u,v,p,4.88,9.41)
        wall(SHADE,u,u+.056,p-.036,.12,9.43,True)
        if not i%2:
            wall(HALL if i%4 else PANE,u+.15,min(b,u+2.62),q+.04,5.29,8.46,True)
    for y in (1.28,2.16,4.88,6.84,8.07):
        wall(SHADE,a,b,p-.065,y,y+.059,True)
    # Platform-side windows run below a deeper concrete spandrel.
    for i,u,v in bays(a+.46,b-.46,6):
        wall(HALL if i == 2 else PANE,v-.125,u+.125,q+.06,.79,3.98)
        wall(EDGE,v,u,q+.079,.62,.79,True)
        mid = (u+v)/2
        wall(EDGE,mid+.051,mid-.051,q+.097,.78,4,True)
    # Dark returns below the wrapped entrance glass.
    end(STONE,out,p,q,-3,.136)
    end(PANEL,out,-2.38,q,.134,9.44)
    for i,u,v in bays(p,-2.38,9):
        end(HALL if i==2 else PANE,out,u,v,.134,9.44)
        end(SHADE,out+side*.061,u,u+.08,.11,9.44,True)
    for y in (1.28,2.16,4.88,6.84,8.07):
        end(SHADE,out+side*.038,p,-2.32,y,y+.061,True)
    for u,v in ((-1.65,2.83),(4.41,16.56),(17.75,21.14)):
        end(PANE,out+side*.036,u,v,6.14,8.46)
        end(EDGE,out+side*.085,u,v,6.02,6.14,True)
        for _,z,_ in bays(u,v,max(1,round((v-u)/1.6))):
            end(ALLOY,out+side*.084,z,z+.078,6.13,8.45,True)
    if east:
        return

    # Open rectangular crown, suspended over the clear corner. The yellow
    # forks are above the glazing and do not protrude into the plaza.
    plate(PANEL,a,b,-19.83,-17.31,10.93,11.36,False)
    for x in (a,b-2.12):
        plate(PANEL,x,x+2.12,-17.31,-13.86,10.93,11.36,False)
    wall(SHADE,a,b,-19.845,11.21,11.25,True)
    for x in (-41.5,-36,-30.5,-26):
        for sign in (-1,1):
            beam(TRUSS,(x,9.40,-16.28),(x+sign*.72,11.06,-17.88),.16,False,6)
    # Two dark posts disappear into the structural spandrel behind the glass.
    for x in (-43.13,-28.11):
        beam(EDGE,(x,9.4,-16.29),(x,11.12,-17.41),.115)


def annexe(a,b,p,q,h):
    # Existing staff and platform blocks. The metro module supplies the
    # moving doors in front of the main hall. These wings stay closed.
    wall(PANEL,a,b,p,-3,h)
    wall(PANEL,b,a,q,-3,h)
    for i,x in enumerate((a,b)):
        s = 1 if i else -1
        end(PANEL,x,p,q,-3,h)
        for j,u,v in bays(p,q,max(3,round((q-p)/4))):
            if j%4 == 3:
                end(LOUVRE,x+.064*s,u+.31,v-.31,1.78,3.63)
            else:
                end(HALL if j%3==1 else PANE,x+.064*s,u+.19,v-.19,.68,3.68)
                end(SHADE,x+.098*s,(u+v)/2-.042,(u+v)/2+.042,.65,3.70,True)
        if h>8:
            end(PANE,x+.04*s,p+.74,q-.74,6.6,9.54)
            for _,u,v in bays(p+.78,q-.78,10):
                end(EDGE,x+.079*s,u,u+.095,6.49,9.63,True)
    for i,u,v in bays(a,b,max(3,round((b-a)/3.3))):
        wall(PANE,u+.18,v-.18,q+.042,.81,3.71)
        if h>8:
            wall(HALL,u+.13,v-.13,q+.042,6.53,9.76)
        if p<0:
            wall(HALL,u+.09,v-.09,p-.042,.31,3.96,True)
    plane(EDGE,a,b,p,q,h-.12)
    for z in (p,q):
        plate(ALLOY,a,b,z-.13,z+.13,h-.39,h,False)
    for x in (a,b):
        plate(ALLOY,x-.13,x+.13,p+.13,q-.13,h-.39,h,False)
    if h>8:
        plane(SKIN,-16,-7,23.4,40.4,h-.1)
    else:
        for _,u,v in bays(p+.8,q-.8,6):
            plane(SHADE,a+.14,b-.14,u,u+.055,h-.1,True)


def covered_walks():
    # Keep the two platform-side walks, benches and the connecting canopy.
    # The exposed ends of the long roofs have a narrow folded drip edge.
    for z in (-52,-40.7):
        a,b = -88.8,28
        plate(DECK,a,b,z-2,z+2,3.6,3.95,False)
        for p in (z-2.02,z+2.02):
            wall(EDGE,a,b,p,3.71,3.86,True)
        for i in range(17):
            x = -87 + 7.1*i
            # The fallback terrain drops 1.24 m at the west end.
            beam(EDGE,(x,-1.4,z),(x,3.63,z),.125,False)
            for d in (-1,1):
                beam(EDGE,(x,2.69,z),(x,3.61,z+d*1.46),.069)
            if i%2:
                plane(LAMP,x+2.4,x+4.6,z-.115,z+.115,3.575)
            if i%3==1:
                for j in range(3):
                    w = z-.22+j*.176
                    plate(STONE,x+1.6,x+3.6,w,w+.15,.425,.50)
                for u in (1.81,3.39):
                    plate(SHADE,x+u-.061,x+u+.061,z-.20,z+.20,-.08,.42)
    plate(DECK,-20.9,-.2,-50,-42.7,3.60,3.95,False)
    for x in (-20.6,-12.6,-4.6):
        plate(ALLOY,x-.5,x+.5,-38.7,-26,3.90,4.2,False)
        for z in (-37,-29):
            beam(EDGE,(x,-1,z),(x,3.96,z),.14,False,6)
    for a,b in ((-20.1,-13.1),(-12.1,-5.1)):
        for i,p,q in bays(-38.69,-26,5):
            plane(PANE,a,b,p,q,4.05)
            plate(ALLOY,a,b,p,p+.108,3.92,4.12)
        for _,u,_ in bays(a,b,4):
            plate(EDGE,u,u+.056,-38.7,-26,3.97,4.13)
        for x in (a+.14,b-.14):
            plane(LAMP,x-.061,x+.061,-37.7,-27.1,3.94,True)


# Our own stroke drawings on a ten by ten grid. The top line has blue
# developed returns and free-standing parentheses, as on both road signs.
KOREAN = {
    '김': [[(1,9),(5,9),(4.3,5.1)],[(8.1,9.8),(8.1,4.7)],
          [(2.1,3.4),(8.1,3.4),(8.1,.6),(2.1,.6),(2.1,3.4)]],
    '천': [[(2,9.7),(4.4,9.7)],[(.7,8.2),(5.6,8.2)],[(3.1,8.1),(3,7),(.6,4.6)],
          [(3,7),(5.5,4.9)],[(6,6.5),(8.1,6.5)],[(8.2,9.8),(8.2,3.4)],
          [(2,3.2),(2,.6),(8.7,.6)]],
    '(': [[(3-math.sin(math.pi*i/10)*2.24,10.7-1.14*i) for i in range(11)]],
    ')': [[(1+math.sin(math.pi*i/10)*2.24,10.7-1.14*i) for i in range(11)]],
    '구': [[(1.7,9),(8.3,9),(8.1,5.36)],[(.45,4.2),(9.55,4.2)],[(5,4.1),(5,.02)]],
    '미': [[(1,8.6),(5.4,8.6),(5.4,2.1),(1,2.1),(1,8.6)],[(8.4,9.8),(8.4,.05)]],
    '역': [[(2.91+2.01*math.cos(i*math.tau/20),7.53+1.99*math.sin(i*math.tau/20))
           for i in range(21)],[(5.36,8.48),(8.43,8.48)],[(5.36,6.56),(8.43,6.56)],
          [(8.4,9.8),(8.4,4.55)],[(1.92,3.29),(8.4,3.29),(8.4,.02)]]
}


def ribbon(line, x, y, z, scale, width, solid):
    points = [Vector((x-u*scale,y+v*scale)) for u,v in line]
    closed = (points[0]-points[-1]).length < .0001
    edges = []
    for i,p in enumerate(points):
        prev = points[i-1] if i else points[-2] if closed else None
        post = points[i+1] if i+1<len(points) else points[1] if closed else None
        u = (p-prev if prev else post-p).normalized()
        v = (post-p if post else p-prev).normalized()
        corner = (u+v)*(width*scale/(1+u.dot(v)))
        offset = Vector((-corner.y,corner.x))
        edges.append(((*tuple(p-offset),z),(*tuple(p+offset),z)))
    for (a,b),(c,d) in zip(edges,edges[1:]):
        face(BLUE,[a,c,d,b],not solid)
        if solid:
            for p,q in ((a,c),(d,b)):
                face(SHADE,[p,q,(*q[:2],z+.12),(*p[:2],z+.12)],True)


def title(x, y, z, h, foot):
    text = '김천(구미)역'
    w = h/10
    start = x+32*w
    for letter in text:
        for line in KOREAN[letter]:
            ribbon(line,start,y,z,w,.63 if letter not in '()' else .49,True)
        start -= (5 if letter in '()' else 11)*w
    # Recess the lattice behind the exposed blue faces to preserve the
    # daylight between the letters even from a shallow angle.
    l,r = x-3*h,x+3*h
    for v in (y+.04*h,y+.53*h,y+.94*h):
        beam(EDGE,(l,v,z+.16),(r,v,z+.16),.033, v > y+.1*h)
    for i,u,v in bays(l,r,6):
        for t in (u,v) if i==5 else (u,):
            beam(EDGE,(t,foot,z+.34),(t,y+.97*h,z+.22),.034, i%2==1 and t<r-.1)
            beam(EDGE,(t,foot,z+.85),(t,y+.93*h,z+.22),.032)
        beam(EDGE,(u,y+.06*h,z+.25),(v,y+.91*h,z+.25),.023)
    subtitle(x,y-.39*h,z+.14,h)


# Polylines for the small romanisation on the support frame.
LATIN = {
    'G':'58492907031040515333',
    'i':'3036 3839', 'm':'0600 0516263530 3546566560',
    'c':'561604021050','h':'0900 0516465550',
    'e':'0343544636160402105061','o':'160402104052544616',
    'n':'0600 0516465550',
    'u':'060210405256','S':'584919070625445351401001',
    't':'38314050 1656','a':'06465550 514010021353',
    ' ': '',
}


def subtitle(x,y,z,h):
    name = 'Gimcheon(Gumi) Station'
    size = h*.033
    pos = x+(len(name)*7.5-1)*size/2
    for letter in name:
        lines = KOREAN[letter] if letter in '()' else [
            [(int(a[i]),int(a[i+1])) for i in range(0,len(a),2)]
            for a in LATIN[letter].split()]
        for line in lines:
            ribbon(line,pos,y,z,size,.714,False)
        pos -= size*7.5


def build():
    if '--' not in sys.argv or len(sys.argv) != sys.argv.index('--')+2:
        raise SystemExit('Supply -- path/to/intermediate.glb or use the Daegu station generator.')
    output = Path(sys.argv[-1])
    bpy.ops.wm.read_factory_settings(use_empty=True)
    shell()
    main_hall()
    wing(False)
    wing(True)
    annexe(-57,-45.1,4.5,21,5.6)
    annexe(30.2,48.8,-25.4,21.6,5.8)
    annexe(-24.2,1.4,22,41.2,11.8)
    covered_walks()
    title(-35.10,12.71,-19.73,2.36,11.33)
    title(-16.85,10.26,-26.70,1.51,9.27)
    mesh = bpy.data.meshes.new('Rolled concourse, trusses and covered walks')
    mesh.from_pydata(verts,[],faces)
    if mesh.validate() or len(mesh.loops) != len(uvs):
        raise RuntimeError('Invalid station surfaces')
    detail = mesh.attributes.new(name='_DETAIL',type='FLOAT',domain='POINT')
    detail.data.foreach_set('value',levels)
    mesh.uv_layers.new(name='Panels').data.foreach_set('uv',[v for uv in uvs for v in uv])
    mesh.materials.append(material())
    obj = bpy.data.objects.new(ID,mesh)
    bpy.context.collection.objects.link(obj)
    print('Triangles at distance and in full', sum(2 for f in faces if not levels[f[0]]),2*len(faces))
    if bpy.ops.export_scene.gltf(filepath=str(output),export_format='GLB',export_yup=True,
                                 export_animations=False,export_cameras=False,export_lights=False,
                                 export_tangents=False,export_apply=True,export_attributes=True) != {'FINISHED'}:
        raise RuntimeError('GLB export failed')


if __name__ == '__main__':
    build()
