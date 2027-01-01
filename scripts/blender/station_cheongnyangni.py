"""Cheongnyangni Station, north-west plaza frontage in game metres.

blender -b -t 1 --python-exit-code 1 -P scripts/blender/station_cheongnyangni.py
(or run the file with the bpy 5.3 module)
node scripts/compress-heroes.mjs public/models/heroes/cheongnyangni-station.glb

Blender 4.3, fonts-noto-cjk. Pass -- output.glb to stage the file elsewhere.
The rail station and commercial wing share one existing map building.
No independent floor, collider or interior. The roof plan follows the satellite
photograph, see roofscape(). Other geometry is an estimate.

Visual references only, west approach, Wikimedia Commons:
File:Cheongnyangni_Station.jpg (2010-05-09), stone portal, green glazing,
staggered roofs and the exposed Warren truss above the main station name.
File:Korail-Cheongnyangni-station-building-20191023-105204.jpg (2019-10-23),
screen location, canopy braces and bilingual letters. Original panel art.

The chunk treats the station as a solid 50 m block. Preserve the through
paths and exit 1. The stepped canopies hang above the mapped pavement,
the headhouse is a relief against the shared mass and the high cladding
is illustrative. The external stair flight is omitted as it would
occupy an active path and lead into the map's solid wall. No shop names.
"""
import math
from pathlib import Path
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from sky_hyperion import Plane as FacePlane, Surface


class Plane(FacePlane):
    """Façade frame with open-backed members and a font that ships with bpy."""
    def fin(self, surface, x, y, w, h, near, far, color):
        # Vertical rib. Its ends die into sills, so only three faces show.
        a, b = x-w/2, x+w/2
        self.panel(surface, a, b, y, y+h, far, color)
        surface.add([self(a,y,near), self(a,y,far), self(a,y+h,far), self(a,y+h,near)], color, .84)
        surface.add([self(b,y,far), self(b,y,near), self(b,y+h,near), self(b,y+h,far)], color, .8)

    def rail(self, surface, a, b, y, h, near, far, color):
        # Horizontal band with the top and underside that the street sees.
        self.panel(surface, a, b, y, y+h, far, color)
        surface.add([self(a,y+h,far), self(b,y+h,far), self(b,y+h,near), self(a,y+h,near)], color, 1.05)
        surface.add([self(a,y,near), self(b,y,near), self(b,y,far), self(a,y,far)], color, .6)

    def letters(self, surface, text, width, y, d, color=0xf2eee4):
        curve = bpy.data.curves.new("Name", "FONT")
        font = Path("/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc")
        if not font.exists():
            font = Path(bpy.utils.system_resource("DATAFILES"))/"fonts/Noto Sans CJK Regular.woff2"
            curve.offset = .009
        curve.font = bpy.data.fonts.load(str(font), check_existing=True)
        curve.body, curve.fill_mode, curve.resolution_u = text, "FRONT", 2
        curve.space_character = 1.21
        obj = bpy.data.objects.new(curve.name, curve)
        bpy.context.collection.objects.link(obj)
        evaluated = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
        mesh = evaluated.to_mesh()
        mesh.calc_loop_triangles()
        xs, ys = zip(*[(v.co.x, v.co.y) for v in mesh.vertices])
        cx, cy = (max(xs)+min(xs))/2, (max(ys)+min(ys))/2
        scale = width/(max(xs)-min(xs))
        points = [self((u-cx)*scale, y+(v-cy)*scale, d) for u, v in zip(xs, ys)]
        for tri in mesh.loop_triangles:
            surface.add([points[i] for i in tri.vertices], color)
        evaluated.to_mesh_clear()
        bpy.data.objects.remove(obj, do_unlink=True)
        bpy.data.curves.remove(curve)

OUTPUT = Path(__file__).resolve().parents[2] / 'public/models/heroes/cheongnyangni-station.glb'

# Q20417, 37.58059 N 127.04823 E. Local +X east, +Z south and +Y up.
# c_12_-4 building 236, vertices 2 through 29. The returns around
# exit 1 and the access drive are kept. Do not bridge those openings.
EDGE = (
    (-125.21,33.19), (-121.71,26.29), (-110.01,32.89), (-104.71,25.29),
    (-116.41,18.19), (-112.11,11.59),
    (-112.51,11.09), (-104.61,-1.81), (-103.61,-1.11), (-87.01,-27.91),
    (-85.81,-27.21), (-85.51,-28.41), (-84.51,-31.41), (-82.01,-36.41),
    (-76.71,-42.71), (-72.31,-46.01), (-67.61,-48.71), (-55.91,-51.91),
    (-53.81,-52.41), (-45.01,-57.21), (-41.61,-59.01), (-30.51,-72.81),
    (-28.41,-75.01), (-27.51,-76.01), (-26.81,-76.81), (-25.41,-77.21),
    (-19.61,-77.71), (-13.01,-87.21),
)
# The chunk roof is 71.844 m, the DEM at Q20417 is 21.470 m.
TOP = 50.374
ZINC, IVORY, BASE, SEAM = 0xdcdfdc, 0xebe8df, 0x86898c, 0x636e71
TUBE, ALLOY, DARK, SHADE = 0xbbcdd1, 0x8fa3a7, 0x3a4c54, 0x1c333d
FRAME, PANE = 0x566c73, 0x8fbcbd
# Lit rooms look like drawn blinds by day. The warm finish glows at night.
BLIND = 0xa3b0aa
BLUE, CYAN, WHITE, LAMP = 0x104b91, 0x73c1cd, 0xf8faf1, 0xffe4af


def beam(p, a, b, width, color=TUBE):
    """A square steel member with mitred-looking joints in an arbitrary plane."""
    a, b = Vector(a), Vector(b)
    direction = (b-a).normalized()
    ref = Vector((0,0,1)) if abs(direction.z) < .9 else Vector((0,1,0))
    u = direction.cross(ref).normalized()*(width/2)
    v = direction.cross(u)
    offsets = (-u-v, u-v, u+v, -u+v)
    ends = [[p(*(pt+d)) for d in offsets] for pt in (a,b)]
    metal.add(ends[0][::-1], color, .7)
    metal.add(ends[1], color)
    for j in range(4):
        metal.add([ends[0][j-1], ends[0][j], ends[1][j], ends[1][j-1]],
                  color, (.78, 1, .93, .66)[j])


def rim(points, offset):
    # A mitred, open-ended strip parallel to the original polygon.
    normals = []
    for (x,z),(u,v) in zip(points,points[1:]):
        length = math.hypot(u-x,v-z)
        normals.append(((v-z)/length,(x-u)/length))
    result = []
    for i,(x,z) in enumerate(points):
        a,b = normals[max(0,i-1)]
        c,d = normals[min(i,len(normals)-1)]
        step = offset/(1+a*c+b*d)
        result.append((x+(a+c)*step,z+(b+d)*step))
    return result


def skin():
    outer, inner = rim(EDGE,.17), rim(EDGE,-.31)
    for i in range(len(EDGE)-1):
        x,z = outer[i+1]
        u,v = outer[i]
        w = math.hypot(x-u,z-v)
        p = Plane(lambda a,b,c: (a,b,c), x,z,(u-x)/w,(v-z)/w)
        # Side returns keep the viewer from seeing under the fascia at a
        # corner or down through the gap between fascia and existing roof.
        edge = i+2
        base = 8.41 if edge<8 else .05
        p.panel(stone,0,w,base,TOP+.31,0,SEAM)
        if edge<8:
            b, a = inner[i+1],inner[i]
            metal.add([p(w,base,0),p(0,base,0),
                       (b[0],base,b[1]),(a[0],base,a[1])],BASE)
        if edge==8:
            bx,bz=inner[i]
            stone.add([p(w,base,0),(bx,base,bz),(bx,8.41,bz),p(w,8.41,0)],BASE)
        for a,(bx,bz) in [(0,inner[i+1]),(w,inner[i])]:
            if (i==0 and a==w) or (i==len(EDGE)-2 and not a):
                face = [p(a,base,0), (bx,base,bz), (bx,TOP+.31,bz), p(a,TOP+.31,0)]
                stone.add(face if a else face[::-1],BASE)
        a,b = inner[i],inner[i+1]
        metal.add([p(0,TOP+.31,0),p(w,TOP+.31,0),
                   (a[0],TOP+.31,a[1]),(b[0],TOP+.31,b[1])], ALLOY)
        metal.add([(a[0],TOP-.06,a[1]),(b[0],TOP-.06,b[1]),
                   (b[0],TOP+.31,b[1]),(a[0],TOP+.31,a[1])],BASE)
        if edge == 10:
            headhouse(p,w)
        elif edge == 8:
            lantern(p,w)
        elif edge >= 12:
            wing(p,w,edge-8)
        elif edge < 8:
            # Continue the parapet above exit 1. Nothing at ground level.
            cladding(p,w,10.76)
            p.panel(metal,0,w,8.44,10.75,.053,DARK)
            p.panel(warm,0,w,8.51,8.605,.079,WHITE)
            for y in (15.35,20.36,25.37,30.38):
                p.panel(glass,0,w,y,y+1.61,.097,0x55808b)
                for j in range(round(w/1.22)):
                    u=w*j/round(w/1.22)
                    p.panel(metal,u,u+.073,y,y+1.61,.141,ALLOY)
        yield edge,w


def curtain(p,x0,x1,y0,y1,d,cols,rows,entry=False):
    """Grid of dark spandrels, reflected sky panels and lit concourse bays."""
    dx,dy = (x1-x0)/cols,(y1-y0)/rows
    colors = (0x5b8f97,0x689da3,0x6fa3a6,0x78a8a9,0x739f9f)
    p.panel(metal,x0,x1,y0,y1,d-.03,FRAME)
    for i in range(cols):
        x=x0+dx*i
        for j in range(rows):
            y=y0+dy*j
            k=(i*7 + j*13 + (i//3)*5 + (j//2)*3)%17
            color=colors[(i//4+j//3+k//6)%len(colors)]
            finish=glass
            if j%4==0:
                color=0x4b727b
            elif (i+j//4)%7==1 and j%4==2:
                finish=warm
            elif (entry and j==1) or (k in (2,5,8,14) and j%4):
                finish,color=aqua,PANE
            gain=.74+.26*(j+1)/rows+.06*(i%4)
            p.panel(finish,x+.035,x+dx-.035,y+.035,y+dy-.035,d,color,gain)
            if finish is warm or finish is aqua:
                # Interior blinds and shaded spandrels interrupt the bright
                # panels. Do not imply that any particular room is occupied.
                p.panel(glass,x+.04,x+dx-.04,y+.03,y+dy*(.28 if i%3 else .41),
                        d+.018,0x456f79)
                p.panel(glass,x+.04,x+dx-.04,y+dy*(.86 if k%3 else .73),
                        y+dy-.03,d+.018,0x6d9fa1)
                if k%2:
                    p.panel(metal,x+dx*.54,x+dx*.54+.045,y+.04,y+dy-.04,d+.028,FRAME)
            if j%4==2:
                p.panel(metal,x+.04,x+dx-.04,y+dy*.82,y+dy*.82+.045,d+.025,ALLOY)
            if k in (0,4,7):
                p.panel(glass,x+.04,x+dx-.04,y+dy*.55,y+dy-.04,d+.023,0x93b8b6,.9)
    for i in range(cols+1):
        # Every fourth mullion is a deep cap that shades the glazing.
        big = i%4==0
        p.fin(metal,x0+dx*i,y0,.15 if big else .075,y1-y0,d-.03,d+(.3 if big and d>.161 else .1),
              ALLOY if big else FRAME)
    for i in range(rows+1):
        p.rail(metal,x0,x1,y0+i*dy-.04,.08,d-.03,d+(.15 if i%4==0 else .085),ALLOY if i%4==0 else FRAME)


def caption(p,x,y,z,ko,en,color,glow):
    stamp = Plane(p,x,z)
    for text,width,h in (('청량리역',ko,y), ('Cheongnyangni Station',en,y-ko*.15)):
        Plane(stamp,.038,-.07).letters(metal,text,width,h-.075,0,SHADE)
        stamp.letters(glow,text,width,h,0,color)


def entry(p,x,w,base,d):
    # Dark gasket and handle details sit very close to the existing
    # collision line. No part projects into the mapped access paths.
    p.panel(glass,x-w/2,x+w/2,.1,base+3.25,d-.045,SHADE)
    for i in range(4):
        u = x+(i-2)*w/4
        p.panel(glass,u+.04,u+w/4-.04,.12,base+2.71,d,0x6b98a3 if i in (1,2) else 0x7aa5ab)
        for y in (base+.81,base+.99):
            p.panel(metal,u+.04,u+w/4-.04,y,y+.04,d+.026,IVORY)
        if i in (1,2):
            p.panel(aqua,u+.04,u+w/4-.04,base+2.13,base+2.44,d+.024,CYAN)
            p.box(metal,x+(i-1.5)*.34,base+.68,d+.051,.044,.91,.054,TUBE)
    for i in range(5):
        p.box(metal,x+(i-2)*w/4,.12,d+.021,.074,base+2.62,.068,ALLOY)
    p.panel(warm,x-w/2,x+w/2,base+2.79,base+3.09,d,LAMP)
    p.box(metal,x,base+3.1,d,w,.15,.12,DARK)


def canopy(p):
    # Three stepped glass awnings. Eaves and Y-braces clear the walking
    # line. Keep supports cantilevered so the crossing stays open.
    for i in range(3):
        y=7.45-i*.72
        d=1.9+i*1.84
        for k in range(7):
            p.box(glass,1.58+k*1.18,y,d+.1,1.12,.09,2.13,0x5aa3a9)
        for k in range(8):
            x=.99+k*1.18
            p.box(metal,x,y-.13,d+.15,.091,.16,2.56,TUBE)
        p.box(metal,5.12,y-.32,d+.98,8.43,.18,.16,ALLOY)
        p.box(warm,5.12,y-.335,d+.99,8.16,.022,.07,WHITE)
        for x in (1.55,8.67):
            beam(p,(x,5.09,.17),(x,y-.27,d+.76),.14,ALLOY)
    for x in (1.55,8.67):
        beam(p,(x,10.75,.19),(x,6.1,6.37),.073,DARK)
        beam(p,(x,10.75,.19),(x,7.54,2.86),.073,DARK)
        p.box(metal,x,10.33,.15,.34,.59,.32,ALLOY)


def truss(p,w):
    # The plaza-facing V truss and overhanging translucent roof read as
    # an independent silhouette against a recessed band of black louvers.
    p.panel(metal,0,w,29.18,35.14,.05,SHADE)
    for j in range(18):
        p.panel(metal,0,w,29.65+j*.29,29.70+j*.29,.105,0x425960)
    for k in range(20):
        x=(k+.5)*w/20
        p.box(glass,x,33.93,2.12,w/20-.055,.085,4.34,0x8bb5ba)
    for i in range(11):
        x=w*i/10
        p.box(metal,x,33.71,2.09,.115,.214,4.41,TUBE)
        if i%2==0:
            beam(p,(x,29.34,.51),(x,33.77,4.18),.176,TUBE)
    for z in (.61,4.13):
        p.box(metal,w/2,33.54,z,w+.16,.22,.23,TUBE)
        p.box(metal,w/2,30.66,z,w+.16,.22,.23,ALLOY)
        for k in range(5):
            x=w*k/5
            for a in (x,x+w/5):
                beam(p,(a,33.63,z),(x+w/10,30.76,z),.19,TUBE)
            beam(p,(x+w/10,30.76,z),(x+w/10,33.64,z),.11,ALLOY)
    p.box(warm,w/2,33.54,4.28,w,.064,.046,WHITE)
    for k in range(10):
        a,b=k*w/10,(k+1)*w/10
        h,j=(30.77,33.62) if k%2 else (33.62,30.77)
        aqua.add([p(a,h-.04,4.24),p(b,j-.04,4.24),
                  p(b,j+.04,4.24),p(a,h+.04,4.24)],TUBE)


def screen(p,x,y):
    """An original railway motif rising into the hills, inlaid in the sign."""
    p.box(metal,x,y,.38,10.68,5.46,.27,DARK)
    p.panel(navy,x-5.18,x+5.18,y+.14,y+5.32,.55,BLUE)
    # A rising moon is cut by a distant ridge.
    for k in range(24):
        t,u=math.tau*k/24,math.tau*(k+1)/24
        warm.add([p(x+2.1,y+3.44,.59),
                  p(x+2.1+.97*math.cos(t),y+3.44+.97*math.sin(t),.59),
                  p(x+2.1+.97*math.cos(u),y+3.44+.97*math.sin(u),.59)],LAMP)
    for k in range(36):
        a,b=k/36,(k+1)/36
        def ridge(t):
            return p(x+10.36*(t-.5),y+2.01+.57*math.cos(t*12)+.21*math.sin(t*22),.63)
        aqua.add([p(x+10.36*(a-.5),y+.14,.63),p(x+10.36*(b-.5),y+.14,.63),
                  ridge(b),ridge(a)],CYAN)
        for shift in (-.12,.12):
            def line(t,delta):
                return p(x+10.36*(t-.5),y+.85+shift+.34*math.sin(t*7)+delta,.675)
            warm.add([line(a,0),line(b,0),line(b,.08),line(a,.08)],WHITE)


def cladding(p,w,y):
    cols=max(1,round(w/1.42))
    rows=max(1,round((TOP-y)/4.29))
    for i in range(cols):
        left,right=w*i/cols,w*(i+1)/cols
        for j in range(rows):
            low=y+(TOP-y)*j/rows
            high=y+(TOP-y)*(j+1)/rows
            p.panel(stone,left+.019,right-.019,low+.027,high-.027,.034,ZINC,
                    .91+.03*((j*17+i*43)%5))
    # Raised cover strips at the panel joints and a drip course per storey.
    if w>1.2:
        for i in range(cols+1):
            p.fin(stone,w*i/cols,y,.1 if i%4 else .22,TOP-2.2-y,.03,.15 if i%4 else .27,IVORY)
        for j in range(1,rows):
            p.rail(stone,0,w,y+(TOP-y)*j/rows-.08,.16,.03,.2,IVORY)
    p.box(metal,w/2,TOP-.26,.048,w,.42,.14,ALLOY)
    if w>2:
        for i in range(6):
            p.panel(metal,0,w,TOP-2.14+.29*i,TOP-1.94+.29*i,.08,DARK)


def headhouse(p,w):
    cladding(p,w,35.14)
    p.panel(glass,0,w,.12,10.88,.05,FRAME)
    for j in range(6):
        entry(p,2.6+j*5.2,4.85,1.53,.132)
    curtain(p,.09,w-.09,5.1,9.86,.19,20,3,True)
    p.box(metal,w/2,9.94,.159,w,1.19,.44,SHADE)
    p.box(warm,w/2,10.08,.39,w-.4,.12,.067,LAMP)
    curtain(p,.1,w-.1,11.16,29.34,.164,22,9)
    for x in (.16,w-.16):
        p.box(metal,x,10.43,.45,.24,19.01,.93,ALLOY)
    p.box(metal,w/2,29.3,.35,w,.25,.88,TUBE)
    # Backing board same finish as the glazed spandrels.
    p.box(stone,w/2,23.49,.2,w-14.18,4.78,.34,IVORY)
    caption(p,w/2,26.74,.61,10.29,15.12,BLUE,navy)
    screen(p,w-7.91,15.01)
    # Ribbed soffit over the public frontage.
    p.box(metal,w/2,10.82,1.35,w,.21,2.96,ALLOY)
    for i in range(9):
        p.box(metal,w/2,10.76,.21+i*.32,w,.08,.066,DARK)
    for i in range(15):
        x=(i+.5)*w/15
        p.box(warm,x,10.71,1.57,.39,.058,.52,LAMP)
    p.box(aqua,w/2,10.89,2.85,w,.089,.057,CYAN)
    for i in range(3):
        x=13.42+6.71*i
        beam(p,(x,12.21,.12),(x,10.96,2.62),.087)
    # Stone clad columns between the six door sets, under a transom beam.
    for j in range(7):
        x=min(max(5.2*j,.4),w-.4)
        p.fin(stone,x,.05,.56,4.95,.05,.29,IVORY)
        p.fin(stone,x,.05,.62,.5,.05,.318,BASE)
        p.panel(stone,x-.28,x+.28,2.6,2.645,.302,BASE)
    p.rail(stone,0,w,4.86,.34,.05,.5,IVORY)
    canopy(p)
    truss(p,w)


def lantern(p,w):
    cladding(p,w,34.62)
    # The right lantern sits proud of the green headhouse curtain wall.
    p.panel(stone,0,w,.05,11.96,.09,IVORY)
    p.panel(glass,2.18,w-2.04,.1,8.32,.115,0x587f86)
    entry(p,w/2,6.1,.92,.16)
    curtain(p,2.31,w-2.31,4.29,8.29,.16,5,2,True)
    for x in (1.12,w-1.12):
        p.box(stone,x,.08,.13,2.13,8.63,.16,IVORY)
        for i in range(1,6):
            p.panel(stone,x-1.06,x+1.06,1.8*i,1.8*i+.04,.23,BASE)
    for k in range(3):
        for i in range(6):
            p.box(stone,(i+.5)*w/6,8.51+1.18*k,.18,w/6-.027,1.14,.19,IVORY)
    p.box(metal,w/2,8.27,.61,w,.23,1.31,ALLOY)
    p.box(warm,w/2,8.21,1.12,w-.49,.082,.13,LAMP)
    curtain(p,.15,w-.15,12.05,34.43,.37,6,9)
    for x in (.17,w-.17):
        p.box(metal,x,11.99,.43,.31,22.64,.91,DARK)
    for i in (0,3,6,9):
        p.box(metal,w/2,12+i*2.49,.53,w,.21,.28,ALLOY)
    p.box(stone,w/2,26.24,.53,w-.8,3.69,.36,BLUE)
    caption(p,w/2,28.42,.83,9.29,12.81,WHITE,warm)
    p.box(metal,w/2,34.51,.73,w,.24,1.66,DARK)
    p.box(aqua,w/2,34.53,1.57,w,.12,.04,CYAN)
    for i in range(5):
        x=(i+.5)*w/5
        beam(p,(x-w/10,32.31,.64),(x,34.48,.64),.094)
        beam(p,(x,34.48,.64),(x+w/10,32.31,.64),.094)


def shopfront(p,w,i):
    """Street storey of the commercial wing. Below 4.8 m it stays within 0.5 m."""
    p.panel(stone,0,w,.05,10.76,.055,BASE)
    if w<2.4:
        p.panel(stone,0,w,.6,9.96,.1,IVORY)
        p.rail(metal,0,w,9.96,.71,.05,.3,DARK)
        return
    p.panel(glass,0,w,.16,9.96,.1,0x4e7580)
    parts=max(1,round(w/6.2))
    for k in range(parts):
        a,b=w*k/parts,w*(k+1)/parts
        lo,hi=a+.42,b-.42
        n=max(2,round((hi-lo)/1.45))
        step=(hi-lo)/n
        for u,v in ((a,lo),(hi,b)):
            p.fin(stone,(u+v)/2,.05,v-u,9.91,.05,.29,IVORY)
            p.fin(stone,(u+v)/2,.05,v-u+.06,.82,.05,.318,BASE)
            for y in (2.4,4.75,7.1):
                p.panel(stone,u,v,y,y+.045,.302,BASE)
        doors=(i+k)%2==0
        mid=n//2
        for j in range(n):
            x=lo+step*j
            glazed=doors and j in (mid-1,mid)
            if not glazed:
                p.rail(stone,x,x+step,.1,.56,.1,.25,BASE)
            else:
                # Leaf rails, pull bar and closer head, clear of the pavement.
                for y,h in ((.12,.24),(2.52,.12)):
                    p.rail(metal,x,x+step,y,h,.1,.24,TUBE)
                u=lo+step*mid+(.16 if j==mid else -.16)
                p.fin(metal,u,.85,.05,1.15,.1,.3,TUBE)
                p.panel(warm,x+.05,x+step-.05,2.72,3.05,.16,LAMP)
            lit=(i*3+k*5+j)%4
            p.panel(warm if lit==1 else aqua,x+.06,x+step-.06,3.62,4.18,.13,
                    BLIND if lit==1 else PANE)
            p.panel(glass,x+.06,x+step-.06,5.95,9.8,.125,(0x6f9fa6,0x7fabae,0x638f98)[(i+j)%3])
            if (i+j+k)%3==0:
                p.panel(aqua,x+.1,x+step-.1,6.1,7.7,.14,PANE)
        for j in range(n+1):
            p.fin(metal,lo+step*j,.12,.08,9.84,.1,.2,FRAME)
        for y in (3.15,7.85):
            p.rail(metal,lo,hi,y,.1,.1,.22,ALLOY)
        # Blank tenant fascia under a shallow cantilevered glass awning.
        p.rail(stone,lo,hi,4.4,.98,.1,.27,IVORY)
        p.rail(warm,lo+.1,hi-.1,4.32,.06,.1,.285,WHITE)
        p.box(glass,(lo+hi)/2,5.48,.92,hi-lo,.07,1.5,0x8bb5ba)
        p.box(metal,(lo+hi)/2,5.42,1.66,hi-lo+.1,.17,.07,TUBE)
        for j in range(0,n+1,2):
            p.box(metal,lo+step*j,5.36,.9,.07,.12,1.5,ALLOY)
    p.rail(metal,0,w,9.96,.71,.05,.42,DARK)
    p.panel(warm,0,w,10.49,10.57,.45,IVORY)


def wing(p,w,i):
    # Retain the map's curved commercial mass. Horizontal lines continue
    # across the changing number and widths of bays on every facet.
    cladding(p,w,10.76)
    shopfront(p,w,i)
    n=max(1,round(w/1.64))
    for y in (19.83,33.12,45.37):
        p.panel(glass,0,w,y,y+1.83,.29,0x55808b)
        for low,far in ((y-.16,.52),(y+1.83,.44)):
            p.rail(metal,0,w,low,.16,.03,far,TUBE)
        for k in range(n):
            x=w*k/n
            if (k*3+i*5+round(y))%8==2:
                p.panel(warm,x+.09,x+w/n-.09,y+.1,y+1.67,.31,BLIND)
            p.fin(metal,x+.04,y,.075,1.83,.29,.41,ALLOY)
    if w>1:
        p.box(metal,.137,10.67,.24,.19,37.12,.32,ALLOY)
        p.panel(aqua,.13,.19,10.79,47.62,.42,CYAN)


# Roof plan in the frame of EDGE, read from the satellite photograph (Esri World
# Imagery, viewed only, 2026-12) after taking out the lean of the block. The photo
# shows the car deck and the south terrace lower than the main roof. The map block is
# flat, so everything stands on one level here. Heights above the roof are estimates.
PAVE, SOIL, SLATE, DECK, STRIPE = 0x94765f, 0x55693a, 0x3d4144, 0xa7a8a3, 0xdad8cb
TEAL = (0x79c3bd, 0x8dcfc8, 0x6db5b1)


def at(px, py):
    # The tall plaza side leans most in the photograph, the railway side hardly at all.
    f = min(1, max(0, 1-((px-470)*.872+(py-275)*.489)/470))
    return (px-600+68*f)*.3, (py-600+36*f)*.3


def slab(surface, pts, lo, hi, color, side=None):
    """A prism on the roof. No underside, as it always rests on something."""
    if sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(pts, pts[1:]+pts[:1])) > 0:
        pts = pts[::-1]
    surface.add([(x,TOP+hi,z) for x,z in pts], color)
    if hi-lo > .1:
        for k,((x,z),(u,v)) in enumerate(zip(pts, pts[1:]+pts[:1])):
            surface.add([(x,TOP+lo,z),(u,TOP+lo,v),(u,TOP+hi,v),(x,TOP+hi,z)],
                        side or color, (.92,.8,.88,.76)[k%4])


def quad(a, b, c, d):
    return [at(*p) for p in (a,b,c,d)]


def lerp(a, b, t):
    return tuple(m+(n-m)*t for m,n in zip(a,b))


def roofscape():
    # Clay paved garden with planted corners.
    slab(stone, [at(*p) for p in ((548,335),(790,468),(808,515),(648,788),(345,610))], 0, .16, PAVE)
    for c,r in (((700,505),20),((605,690),17),((770,560),16),((560,350),14),((390,615),15),((560,725),14),((640,590),11)):
        ring = [at(c[0]+r*math.cos(k*math.tau/8), c[1]+r*math.sin(k*math.tau/8)) for k in range(8)]
        slab(stone, ring, .06, .55, SOIL, IVORY)
        for k in (0,3,5):
            x,z = lerp(at(*c), ring[k], .5)
            leaf = [(x+1.5*math.cos(j*math.tau/6), z+1.5*math.sin(j*math.tau/6)) for j in range(6)]
            slab(stone, leaf, .5, 2.4+.4*(k%2), 0x46602f)
    # Long dark roofed hall, its low ridge along the building.
    a,b,c,d = quad((620,432),(674,458),(536,700),(480,668))
    e,f = lerp(a,b,.5), lerp(d,c,.5)
    for (p,q,r,t) in ((a,e,f,d),(e,b,c,f)):
        # Counterclockwise from above in a frame where +Z runs south.
        h = (6.4,7.5,7.5,6.4) if p is a else (7.5,6.4,6.4,7.5)
        stone.add([(v[0],TOP+y,v[1]) for v,y in list(zip((p,q,r,t),h))[::-1]], SLATE)
    for (p,q) in ((a,d),(d,c),(c,b),(b,a)):
        stone.add([(p[0],TOP,p[1]),(q[0],TOP,q[1]),(q[0],TOP+6.4,q[1]),(p[0],TOP+6.4,p[1])], IVORY, .86)
    for (p,q,m) in ((a,b,e),(c,d,f)):
        stone.add([(q[0],TOP+6.4,q[1]),(p[0],TOP+6.4,p[1]),(m[0],TOP+7.5,m[1])], IVORY, .86)
    # Round drum and the square pavilion between the hall and the plaza front.
    for r,lo,hi,color in ((12,0,6.2,ZINC),(10.6,6.2,6.5,SLATE)):
        x,z = at(473,510)
        slab(stone, [(x+r*math.cos(k*math.tau/24), z+r*math.sin(k*math.tau/24)) for k in range(24)], lo, hi, color, ZINC)
    slab(stone, quad((420,535),(478,570),(442,632),(383,597)), 0, 5.2, ZINC, IVORY)
    for px,py in ((655,522),(575,655),(790,490),(608,790)):
        slab(stone, quad((px-17,py-14),(px+14,py+3),(px+1,py+25),(px-30,py+8)), 0, 4.4, ZINC, IVORY)
    # Plant rows beside the north corner.
    for k in range(9):
        p = lerp((492,408),(580,462),k/8)
        slab(metal, quad(p,(p[0]+9,p[1]+5),(p[0]-3,p[1]+27),(p[0]-12,p[1]+22)), 0, 1.9, ALLOY)
    # Open louvre frame that carries the plaza front up past the roof edge.
    a,b = at(478,305),at(326,556)
    for k in range(15):
        x,z = lerp(a,b,k/14)
        slab(metal, [(x-.25,z-.35),(x+9.4,z+4.9),(x+9.1,z+5.5),(x-.55,z+.25)], 2.9, 3.5, ZINC)
    for off in (0,1):
        d = (9.2*off,5.2*off)
        slab(metal, [(a[0]+d[0]-.3,a[1]+d[1]-.2),(a[0]+d[0]+.3,a[1]+d[1]+.2),
                     (b[0]+d[0]+.3,b[1]+d[1]+.2),(b[0]+d[0]-.3,b[1]+d[1]-.2)], 2.8, 3.7, ZINC)
        for k in range(0,15,2):
            x,z = lerp(a,b,k/14)
            slab(metal, [(x+d[0]+u*.22,z+d[1]+v*.22) for u,v in ((-1,-1),(1,-1),(1,1),(-1,1))], 0, 2.9, ALLOY)
    # Pale green glazed roof along the railway side.
    a,b,c,d = (812,520),(880,556),(716,832),(650,792)
    slab(metal, quad(a,b,c,d), 0, 1.1, ALLOY, IVORY)
    for i in range(14):
        for j in range(3):
            p = [lerp(lerp(a,b,u),lerp(d,c,u),v) for u,v in
                 ((j/3+.01,i/14+.006),((j+1)/3-.01,i/14+.006),((j+1)/3-.01,(i+1)/14-.006),(j/3+.01,(i+1)/14-.006))]
            slab(glass, [at(*q) for q in p], 1.1, 1.28, TEAL[(i*2+j)%3])
    # Two light boxes on the south terrace, with garden beds in front.
    slab(stone, quad((325,692),(397,733),(357,797),(288,753)), 0, 4.6, ZINC, IVORY)
    slab(stone, quad((560,838),(622,872),(588,930),(524,892)), 0, 4.6, ZINC, IVORY)
    slab(stone, quad((290,800),(560,960),(530,1012),(262,850)), 0, .14, DECK)
    slab(stone, quad((440,880),(520,925),(490,975),(410,930)), .1, .3, PAVE)
    # Rooftop car park in the north-east. Its plan needs no lean correction.
    def park(px,py):
        return (px-600)*.3,(py-600)*.3
    slab(stone, [park(*p) for p in ((612,290),(660,205),(735,166),(800,170),(1030,302),(915,488),(745,392))], 0, .14, DECK)
    along,across = (.866,.5),(-.52,.854)
    for row,(px,py,n) in enumerate(((715,205,24),(690,255,24),(672,290,12),(850,395,9))):
        x,z = park(px,py)
        for k in range(n):
            u,v = x+along[0]*2.6*k, z+along[1]*2.6*k
            slab(stone, [(u,v),(u+.18,v+.1),(u+.18+across[0]*5,v+.1+across[1]*5),(u+across[0]*5,v+across[1]*5)], .1, .24, STRIPE)
    for px,py in ((835,262),(800,340)):
        x,z = park(px,py)
        slab(stone, [(x+a*along[0]+b*across[0],z+a*along[1]+b*across[1]) for a,b in ((-6,-4),(6,-4),(6,4),(-6,4))],
             0, 3.6, ZINC, IVORY)


def build(output):
    global stone, glass, metal, warm, aqua, navy
    bpy.ops.wm.read_factory_settings(use_empty=True)
    finishes = (
        Surface("ZincAndGranite", .74, .07),
        Surface("PlazaGlazing", .23, .32),
        Surface("BrushedAluminium", .42, .49),
        Surface("Night_Glow_Concourse", .45, .13, (.73,.53,.32)),
        Surface("Night_Glow_Jade", .27, .19, (.019,.129,.146)),
        Surface("Night_Glow_Blue", .36, .14, (.012,.096,.46)),
    )
    stone, glass, metal, warm, aqua, navy = finishes
    widths=dict(skin())
    roofscape()
    assert 31.1 < widths[10] < 32 and 14.7 < widths[8] < 15.7
    stats={batch.name:batch.emit() for batch in finishes}
    print('Cheongnyangni',stats,sum(stats.values()),'triangles')
    bpy.ops.export_scene.gltf(
        filepath=str(output), export_format='GLB', export_yup=True,
        export_normals=True, export_texcoords=False, export_tangents=False,
        export_materials='EXPORT', export_attributes=True, export_animations=False,
        export_lights=False, export_cameras=False)


if __name__=='__main__':
    build(Path(sys.argv[sys.argv.index('--')+1]) if '--' in sys.argv else OUTPUT)
