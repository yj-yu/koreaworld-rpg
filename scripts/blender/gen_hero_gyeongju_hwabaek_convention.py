"""Blender exterior for HICO, the Gyeongju Hwabaek Convention Center.

Run node scripts/gen-gyeongbuk10-details.mjs gyeongju-hwabaek-convention.
The existing footprint, loading bay and end walls stay with the site builder.
The curtain wall, roof and pergola are modelled in metres, Z up in Blender.
The day and evening photos at https://www.hico.or.kr/img_new/main01.jpg,
https://www.hico.or.kr/img_new/main02.jpg and https://www.hico.or.kr/img_new/main03.jpg
show a folded glass wall, pale strips on the dark blades, an open colonnade
and a dipping copper parapet. Spans, blade spacing, colours, the flowing
motif, roof equipment and lighting are estimates. No photos are embedded.
"""

import bisect
import json
import math
from pathlib import Path
import sys

import bpy
from mathutils import Vector


class Panels:
    """Build the model in Blender, then send faces to KO-OP's two-level packer."""

    def __init__(self, name):
        self.name = name
        self.points = []
        self.faces = []
        self.paints = []

    def add(self, paint, *points, glow=False):
        self.faces.append(tuple(range(len(self.points), len(self.points)+len(points))))
        self.points.extend((x, -z, y) for x, z, y in points)
        self.paints.append((paint, glow))

    def bake(self):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.points, [], self.faces)
        mesh.update()
        if mesh.validate():
            raise ValueError('Review invalid faces in '+self.name)
        obj = bpy.data.objects.new(self.name, mesh)
        bpy.context.collection.objects.link(obj)
        colours = mesh.color_attributes.new(name='Tint', type='BYTE_COLOR', domain='CORNER')
        for poly, (rgb, lit) in zip(mesh.polygons, self.paints):
            colour = tuple(((rgb >> shift) & 255)/255 for shift in (16, 8, 0))+(1,)
            for j in poly.loop_indices:
                colours.data[j].color_srgb = colour
        # Loop triangles preserve Blender's split of the curved cladding.
        mesh.calc_loop_triangles()
        result = []
        for face in mesh.loop_triangles:
            if face.area < .00004:
                raise ValueError((self.name, face.polygon_index, face.area))
            hex_colour, lit = self.paints[face.polygon_index]
            pts = []
            for idx in face.vertices:
                x, y, z = mesh.vertices[idx].co
                pts.append([round(x, 5), round(z, 5), round(-y, 5)])
            result.append((2 if lit else 0, hex_colour, *pts))
        return result


# A dark vertical mullion with a narrow, backlit pattern. Use continuous
# strokes in arc length, then cut them against each individual blade.
# The left side of the plaza view starts at the northern corner.
STROKES = [
    [(0,.92,.065), (.065,.92,.064), (.105,.82,.05), (.13,.61,.028)],
    [(.125,.48,.034), (.15,.32,.065), (.178,.29,.07), (.207,.34,.055),
     (.265,.61,.055), (.30,.66,.044), (.341,.91,.03), (.376,.97,.012)],
    [(.11,.018,.023), (.215,.17,.039), (.289,.29,.058), (.331,.68,.062),
     (.394,.76,.03), (.43,.745,.012)],
    [(.202,.01,.014), (.273,.03,.093), (.338,.18,.18), (.379,.39,.117),
     (.378,.56,.078), (.423,.67,.045), (.454,.676,.014)],
    [(.26,.012,.027), (.361,.31,.143), (.417,.303,.112), (.474,.485,.069),
     (.523,.622,.059), (.57,.64,.045), (.611,.505,.02)],
    [(.389,.23,.13), (.442,.185,.055), (.532,.42,.025)],
    [(.491,.012,.028), (.56,.28,.085), (.619,.321,.077), (.662,.204,.039)],
    [(.533,.031,.023), (.607,.125,.04), (.67,.66,.129), (.706,.795,.142),
     (.79,.883,.052), (.842,.816,.019)],
    [(.656,.666,.065), (.738,.628,.047), (.815,.64,.03), (.856,.587,.016)],
    [(.691,.493,.038), (.746,.414,.049), (.828,.49,.02)],
    [(.694,.851,.022), (.773,.966,.048), (.842,.924,.054), (.925,.643,.04),
     (.966,.622,.06), (1,.71,.056)],
    [(.75,.018,.022), (.827,.093,.054), (.91,.141,.047), (.987,.24,.049), (1,.303,.022)],
]


def bands(t):
    # Intersect each segment with a vertical line. Merge overlapping
    # runs before extruding them, to avoid flickering at stroke joins.
    hits = []
    for stroke in STROKES:
        for a,b in zip(stroke,stroke[1:]):
            if min(a[0],b[0]) <= t < max(a[0],b[0]):
                k = (t-a[0])/(b[0]-a[0])
                mid = a[1]+k*(b[1]-a[1])
                rad = 1.135*(a[2]+k*(b[2]-a[2]))
                hits.append((max(.012,mid-rad), min(.986,mid+rad)))
    merged = []
    for lo,hi in sorted(hits):
        if hi-lo < .007:
            continue
        if merged and lo < merged[-1][1]+.014:
            merged[-1][1] = max(hi,merged[-1][1])
        else:
            merged.append([lo,hi])
    return merged


def facade(curve, height, body, trim):
    pts = [Vector(p) for p in curve]
    dist = [0]
    for a,b in zip(pts,pts[1:]):
        dist.append(dist[-1]+(b-a).length)

    # Interpolate the normal at chord boundaries. A constant per-panel
    # offset would leave hairline cracks along the soffit at each bend.
    normals = []
    for j in range(len(pts)):
        delta = (pts[min(j+1,len(pts)-1)]-pts[max(j-1,0)]).normalized()
        normals.append(Vector((-delta.y, delta.x)))

    def at(t, y, d=0):
        s = min(1,max(0,t))*dist[-1]
        i = min(len(pts)-2,bisect.bisect_right(dist,s)-1)
        k = (s-dist[i])/(dist[i+1]-dist[i])
        n = normals[i].lerp(normals[i+1], k).normalized()
        q = pts[i].lerp(pts[i+1], k)+n*d
        return q.x, q.y, y

    # Set the glass in behind the metal screen. The head of the facade
    # leans toward the plaza. Smooth top and bottom lines meet the returns.
    n = 88
    bay = 1/n

    def low(t):
        ramp = min(1, max(0,(t-.61)/.33))
        return 5.15 + 3.6*ramp*ramp*(3-2*ramp)

    def lean(t, y):
        return -.42 + 1.32*max(0,(y-16)/(height-16))*math.sin(math.pi*t)**.65

    def wall(t, h, d=0):
        y = low(t)+(height-low(t))*h
        return at(t,y,lean(t,y)+d)

    def screen(m, col, a, b, h0, h1, d=0, glow=False):
        m.add(col,wall(a,h0,d),wall(b,h0,d),wall(b,h1,d),wall(a,h1,d),glow=glow)

    # The inset glazing meets the south-west return before the last four
    # bays. Stop at that wall and carry only the soffit through the corner.
    last=84*bay
    p=Vector(at(last,0,0)[:2])
    inward=Vector(at(last,0,-1)[:2])-p
    side=Vector((-47.8,34.4))-pts[-1]
    join=(pts[-1]-p).cross(side)/inward.cross(side)
    corner=p+join*inward

    def foot(t):
        recess = .65 + min(1,max(0,(t-.62)/.17))*6.25
        return -recess-max(0,(t-.905)/(last-.905))*(join-6.9)

    def jamb(t,y,d=0):
        if t<=last:
            return at(t,y,foot(t)+d)
        point=corner.lerp(pts[-1], min(1,(t-last)/(1-last)))
        return point.x,point.y,y

    for i in range(n):
        a,b,t = i*bay,(i+1)*bay,(i+.5)*bay
        # Keep the recessed lobby below the curved soffit.
        def sill(t,y,d=0):
            return jamb(t,y,d)
        def pane(m, col,y,Y,d=0,glow=False):
            m.add(col,sill(a,y,d),sill(b,y,d),sill(b,Y,d),sill(a,Y,d),glow=glow)

        door_start=next((j for j in (9,24,41,56) if j<=i<j+4), None)
        door=door_start is not None
        if i<84:
            pane(body,0x535856,-4,.12)
            pane(body,(0x467183,0x517884,0x456879,0x436274)[(i*7)%4],.12,3.45,glow=door)
            pane(body,0x182f3d,3.45,3.79)
            body.add(0x335366,sill(a,3.79),sill(b,3.79),sill(b,low(b)),sill(a,low(a)))
            trim.add(0xbfc5bf,sill(a,.07,.1),sill(a+.056*bay,.07,.1),
                     sill(a+.056*bay,low(a),.1),sill(a,low(a),.1))
            pane(trim,0xa7b5b6,2.73,2.79,.03)
        body.add(0x848784,sill(a,low(a)),sill(b,low(b)),wall(b,0,.28),wall(a,0,.28))
        if door:
            panel=i-door_start
            pane(body,0xe0e6e3,3.15,3.46,.16)
            pane(body,0xffe6b8,3.29,3.39,.18,True)
            if panel in (0,3):
                u=a if panel==0 else b-.125*bay
                v=u+.125*bay
                body.add(0xdfdfdb,sill(u,.03,.15),sill(v,.03,.15),
                         sill(v,3.15,.15),sill(u,3.15,.15))
            pane(trim,0xb3c8c9,1.07,1.12,.095)
            pane(trim,0x213642,.10,.23,.08)
            p = t+(.35 if panel%2==0 else -.35)*bay
            trim.add(0xf7ebce,sill(p,.7,.14),sill(p+.046*bay,.7,.14),
                     sill(p+.046*bay,1.53,.14),sill(p,1.53,.14))
            pane(trim,0xcbd7d8,3.08,3.15,.119)
            pane(trim,0xa8a4a0,.035,.102,.095)

        # Blue glass bands catch different depths of sky. Dark reveals
        # remain readable behind the white running pattern after sunset.
        for j,base in enumerate([0x34515f,0x496d80,0x668c9e,0x91adba]):
            shade = ((17*i+23*j+7*(i//3))%5)*0x030302
            screen(body,base+shade,a,b,j/4,(j+1)/4)
            screen(trim,0x20313a,a,b,j/4,j/4+.007,.042)
            screen(trim,0x77939c,a,b,j/4+.117,j/4+.12,.025)
        screen(body,0x212f35,a,b,.98,1,.05)
        # The cap and metal skirting seal the whole curve, even in the
        # shorter draw range. Daylight shows both sides of the louvers.
        body.add(0xbab8ae,at(a,height+.42,-.85),at(a,height+.42,lean(a,height)+.55),
                 at(b,height+.42,lean(b,height)+.55),at(b,height+.42,-.85))
        body.add(0x8c908d,wall(a,.992,.55),wall(b,.992,.55),
                 at(b,height+.42,lean(b,height)+.55),at(a,height+.42,lean(a,height)+.55))
        screen(body,0x333939,a,b,0,.021,.32)

        # A broken line of light on the ends of the fins. Each run is a
        # separate emissive surface in the shared material, never a light.
        # All strips share the same crease as the leaning glass at 16 m.
        # A straight chord across it would hide the centre of the pale strip.
        l,r=t-.169*bay,t+.169*bay
        d=.63+.12*math.sin(t*9)
        bend=(16-low(t))/(height-low(t))

        def stripe(m,col,x,z,h,k,p,light=False):
            for lo,hi in [(h,min(k,bend)),(max(bend,h),k)]:
                if hi-lo>.0003:
                    screen(m,col,x,z,lo,hi,p,light)

        stripe(body,0x171f26,l,r,.004,.991,d)
        for h,k in bands(t):
            stripe(body,0xfbfaf0,l-.002*bay,r+.002*bay,h,k,d+.026,True)
        for h,k in [(0,bend),(bend,1)]:
            for edge,tint in [(l,0x48545c),(r,0x212c35)]:
                trim.add(tint,wall(edge,h,.006),wall(edge,h,d),wall(edge,k,d),wall(edge,k,.006))
            if i%2==0:
                screen(trim,0x697880,l,l+.031*bay,max(.023,h),min(.964,k),d+.011)

        if i>=60 and (i-60)%5==1:
            x,z,_=at(t,0,-.90)
            post(body,x,z,.37,-4,low(t),0xd9dbda,10)
            for mid in [.35,low(t)-.21]:
                post(trim,x,z,.42,mid-.075,mid+.075,0x707774,10)
            post(trim,x,z,.388,low(t)-.44,low(t)-.32,0xdbdaca,10,True)
    # Opaque closure along the two ends of the cantilever.
    body.add(0x354552,at(0,-4,foot(0)),at(0,-4,.03),
             at(0,low(0),.03),at(0,low(0),foot(0)))

    # Light metal canopy over the pedestrian approach. Wind lobby mullions,
    # diagonal braces and lapped glass are only drawn near the entrance.
    # Align the supports with the solid bays between door groups.
    ends=[2,8.65,18.25,28.4,36.7,45.4,53.1,60.25]
    grid=[]
    for j,(left,right) in enumerate(zip(ends,ends[1:])):
        count=2 if j==6 else 3
        grid.extend((left+(right-left)*k/count)*bay for k in range(count))
    grid.append(ends[-1]*bay)
    for j,(a,b) in enumerate(zip(grid,grid[1:])):
        for f in range(3):
            d=.06+2.27*f
            body.add(0x8b9fa3 if j%3 else 0x9eb1b5,at(a,4.41,d if f else foot(a)),at(a,4.41,d+2.25),
                     at(b,4.41,d+2.25),at(b,4.41,d if f else foot(b)))
        for d in [-.18,2.4,4.66,6.92]:
            body.add(0xdadcd4,at(a,4.22,d),at(b,4.22,d),at(b,4.52,d),at(a,4.52,d))
            trim.add(0xeeebe0,at(a,4.52,d-.105),at(a,4.52,d+.105),
                     at(b,4.52,d+.105),at(b,4.52,d-.105))
            if d==6.92:
                trim.add(0xffedbb,at(a,4.19,d+.025),at(b,4.19,d+.025),
                         at(b,4.25,d+.025),at(a,4.25,d+.025),glow=True)
        for t in [a,(a+b)/2]:
            trim.add(0xe0e0dc,at(t,4.14,foot(t)),at(t,4.14,6.97),at(t,4.52,6.97),at(t,4.52,foot(t)))
        if j%3==0:
            x,z,_=at(a,0,5.78)
            post(body,x,z,.175,-4,4.4,0xd4d3cd)
            trim.add(0xe0e3dd,at(a,3.4,5.78),at(a,4.29,3.9),at(a,4.29,4.11),at(a,3.55,5.83))

    # Emit only points of the actual front and supports. In particular the
    # tapered soffit belongs above pedestrians, not in their path.
    def xz(p):
        return [round(c,2) for c in p[:2]]

    lobby=[xz(jamb(t*bay,0)) for t in (3,6,9,14,19,25,29,33,37,40,43,46,48,50,53,55,57,59,61,63,65,67,69,71,76,80,84)]
    lip=[xz(at(t*bay,0,.34)) for t in (0,6,12,18,24,30,36,40,43,46,48,50,53,56,59,62,65,70,76,82,88)]
    pergola=([xz(at(t,0,6.95)) for t in grid] +
             [xz(at(t,0,foot(t))) for t in reversed(grid)])
    supports=[]
    for i in range(61,n,5):
        t=(i+.5)*bay
        supports.append([*xz(at(t,0,-.90)),.38,round(low(t),2)])
    for t in grid[:-1:3]:
        supports.append([*xz(at(t,0,5.78)),.18,4.41])
    return dict(lobby=lobby,lip=lip,pergola=pergola,supports=supports)


def post(m,x,z,r,b,t,tint,n=8,lit=False):
    def at(j,y):
        a = 2*math.pi*j/n
        return (x+r*math.sin(a),z+r*math.cos(a),y)
    for j in range(n):
        m.add(tint,at(j,b),at(j+1,b),at(j+1,t),at(j,t),glow=lit)

def hall(P, height, service, crown, body, trim):
    """The long copper edge falls and rises with the auditorium roof."""
    a,b,c,d = [Vector(p) for p in P]

    def at(t,u,y):
        p = a.lerp(d,t).lerp(b.lerp(c,t),u)
        return p.x,p.y,y

    def top(t):
        return crown-4.55*math.sin(math.pi*t)**2*(1.16-.41*t)

    # Only the long edges dip. The eastern end rises from the loading
    # bay below the height of the entrance block, the west faces the plaza.
    for i in range(22):
        t,q=i/22,(i+1)/22
        y,z=top(t),top(q)
        body.add(0x555e65,at(t,0,y),at(q,0,z),at(q,1,z),at(t,1,y))
        for u,s,shade,base in [(0,-1,0x956f58,height-.5),(1,1,0xaba8a3,service)]:
            tint=shade+((i*7+2)%5)*0x020202
            lo,hi=t,q
            if u==1:
                lo,hi=q,t
            body.add(tint,at(lo,u,base),at(hi,u,base),at(hi,u,top(hi)+.39),at(lo,u,top(lo)+.39))
            trim.add(0x554c45,at(lo,u+s*.001,base),at(lo+.0007,u+s*.001,base),
                     at(lo+.0007,u+s*.001,top(lo)+.39),at(lo,u+s*.001,top(lo)+.39))
            for j in range(1,12):
                h = base+j*1.72
                if h>.11+min(y,z)-.22:
                    break
                trim.add(0x665d56,at(lo,u+s*.001,h),at(hi,u+s*.001,h),
                         at(hi,u+s*.001,h+.037),at(lo,u+s*.001,h+.037))
            body.add(0xd0c7b6,at(lo,u+s*.004,top(lo)+.3),at(hi,u+s*.004,top(hi)+.3),
                     at(hi,u+s*.004,top(hi)+.5),at(lo,u+s*.004,top(lo)+.5))
            body.add(0x878784,at(lo,u+s*.005,top(lo)+.5),at(lo,u-s*.012,top(lo)+.5),
                     at(hi,u-s*.012,top(hi)+.5),at(hi,u+s*.005,top(hi)+.5))

        # Narrow glass photovoltaic rows on the stepped upper roof.
        for j in range(4):
            l,r=.044+.23*j,.26+.23*j
            body.add(0x283847+(i%3)*0x030504,at(t+.003,l,y+.105),at(q-.002,l,z+.105),
                     at(q-.002,r,z+.105),at(t+.003,r,y+.105))
            for f in [.28,.54,.79]:
                v=l+f*(r-l)
                trim.add(0x697787,at(t,v,y+.126),at(q,v,z+.126),at(q,v+.0017,z+.126),
                         at(t,v+.0017,y+.126))

    for end in [0,1]:
        side=1 if end else -1
        start,stop=(0,1) if end else (1,0)
        y=top(end)
        body.add(0xaca79d,at(end,start,height-.53),at(end,stop,height-.53),
                 at(end,stop,y+.45),at(end,start,y+.45))
        for j in range(1,17):
            u=j/17
            trim.add(0x85847e,at(end+.00065*side,u,height-.51),at(end+.00065*side,u+.0018,height-.51),
                     at(end+.00065*side,u+.0018,y+.45),at(end+.00065*side,u,y+.45))
        for j in range(1,9):
            h=height+j*1.35
            trim.add(0x8b827b,at(end+.00065*side,start,h),at(end+.00065*side,stop,h),
                     at(end+.00065*side,stop,h+.053),at(end+.00065*side,start,h+.053))
        body.add(0xd0c7ba,at(end,start,y+.46),at(end-side*.007,start,y+.46),
                 at(end-side*.007,stop,y+.46),at(end,stop,y+.46))

    # The official 2015 building photographs show its short public name on
    # both walls at the north corner. Plain strokes drawn to fit the panels.
    for face in range(2):
        def label(x, y):
            if face:
                return at(-.0018, .214-x/(b-a).length, height+7.17+y)
            return at(.029+x/(d-a).length, -.0031, height+7.17+y)

        def stroke(x0, x1, y0, y1):
            body.add(0xf5f2ec,label(x0,y0),label(x1,y0),label(x1,y1),label(x0,y1),glow=True)

        for x in (0, 1.53, 2.55):
            stroke(x, x+.39, 0, 2.45)
        stroke(.39, 1.53, 1.03, 1.41)
        for x, gap in [(4.56, .74), (7.12, 0)]:
            def oval(j, inset):
                theta = gap+(2*math.pi-2*gap)*j/16
                return label(x+(1.04-inset)*math.cos(theta), 1.23+(1.26-inset)*math.sin(theta))
            for j in range(16):
                body.add(0xf6f5f1,oval(j,0),oval(j+1,0),oval(j+1,.415),oval(j,.415),glow=True)

    # Perforations in the copper screen. Keep sparse pairs in the distant
    # mesh so the finish is still recognisable above the coarser glass.
    for i in range(49):
        t=.014+.0145*i
        for j in range(5):
            h=height+.96+.744*j+.30*math.sin(12*t+j*.4)
            if ((23*i+j*7+j*i)%17 < 4+j*2) or h>top(t)-.65:
                continue
            m = body if (j+i)%3==0 else trim
            u=-.002; gap=.0013 if j<3 else .00094
            m.add(0xffe6ab,at(t-gap,u,h),at(t,u,h-.118),
                  at(t+gap,u,h),at(t,u,h+.118),glow=True)

    # Coarse roof strips keep a landing close to the
    # actual PV panels, including the low point near the middle.
    spans=[]
    for i in range(11):
        lo,hi=i/11,(i+1)/11
        if top(lo)>top(hi):
            lo,hi=hi,lo
        high=[Vector(at(hi,u,0)[:2]) for u in (0,1)]
        low=[Vector(at(lo,u,0)[:2]) for u in (1,0)]
        cross=(high[1]-high[0]).normalized()
        run=sum(abs(cross.cross(p-high[0])) for p in low)/2
        spans.append(dict(pts=[[round(v,2) for v in p] for p in high+low],
                          h=round(top(hi)+.105,2),low=height-.5,
                          fall=[round(top(hi)-top(lo),3),round(run,2)]))
    return spans


bpy.ops.wm.read_factory_settings(use_empty=True)
param,out=sys.argv[sys.argv.index('--')+1:]
config=json.loads(param)
b=Panels('HICO exterior')
d=Panels('HICO close detail')
front=facade(config['curve'],config['height'],b,d)
ridges=hall(config['hall'],config['height'],config['service'],config['crown'],b,d)
Path(out).write_text(json.dumps([b.bake(),d.bake(),front,ridges],separators=(',',':')))
