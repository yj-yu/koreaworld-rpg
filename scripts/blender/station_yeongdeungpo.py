"""Yeongdeungpo Station, Gyeongin-ro elevation and concourse above the tracks.

From repository root (Blender 4.3, fonts-noto-cjk):
blender -b -t 1 --python-exit-code 1 -P scripts/blender/station_yeongdeungpo.py
node scripts/compress-heroes.mjs public/models/heroes/yeongdeungpo-station.glb

See data/transit/rail-station-houses.json, -13,11 #287 and public/rail/s_-2_1.json.
The railway renderer owns the piers and the existing 26.4 to 30.4 m deck.
OSM and Overture data, ODbL. Reference only:
https://commons.wikimedia.org/wiki/File:서울특별시_영등포역.jpg (2025-03-15)
Upper hangul, English and hanja, brushed window reveals, red glazed lintel,
stair bay, perforated truss surround and the four horizontal window strips.
https://commons.wikimedia.org/wiki/File:영등포역사.JPG (an earlier entrance view)
Two staggered rows of circular spots, rolled lining and raised steel trim.
The canopy and claret transom are an interpretation across the two dates.
https://commons.wikimedia.org/wiki/File:Ydpsta04.jpg (paired strip lights and
ribbed lining only, their location and dimensions here are estimates)
The roof garden, pergola, terrace and rear plant slab follow the plan seen in
Esri World Imagery (viewed 2026-12). Their heights and planting are estimates.
The track elevation, both ends, stair bays, louvres, entrances,
hanging signs and east canopy are estimates in a common local idiom, not a survey.
Blue station lettering is set in plain type. Upper heights, returns, east
wing, supports and light positions are estimates. The light panel is original static artwork.
"""
import json
import math
from pathlib import Path
import sys

import bpy

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "scripts/blender"))
from sky_hyperion import Plane, Surface, linear

OUT = ROOT / "public/models/heroes/yeongdeungpo-station.glb"
ORIGIN = -6238, 5562
ANGLE = math.atan2(15.9, 30.6)  # street edge 43 to 44
C, S = math.cos(ANGLE), math.sin(ANGLE)
# Inward v is measured from the plaza. Keep both station approaches clear
# between the three plinths. The closest platform starts beyond v=46 m.
PLINTHS = (
    [(-74,13), (-70,8), (-59,8), (-59,27), (-74,27)],
    [(-34,7), (-22,7), (-21,3), (-18,1), (-11,1), (-11,27), (-34,27)],
    [(10,1), (17,1), (20,4), (21,7), (39,7), (45,12), (45,27), (10,27)],
)
STONE, CAP, JOINT = 0xe6dacc, 0xf6eee1, 0xb9aea0
BRASS, RAIL, INK = 0xc09b69, 0x9aa8ac, 0x24323d
BLUE, GLOW = 0x224589, 0xffe7b0
stone = Surface("Station_tiles", .75, .025)
glass = Surface("Recessed_glass", .23, .32)
metal = Surface("Window_frames", .4, .51)
warm = Surface("Night_Glow_Arcade", .31, .05, (.86,.53,.23))
cool = Surface("Night_Glow_Concourse", .30, .06, (.38,.53,.74))
# The display, circular spots and station names share a cool lamp batch.
# Spend the sixth draw on lower-intensity light behind the glazing.
bounce = Surface("Night_Glow_Bounce", .42, .08, (.14,.094,.052))


def world(u, y, v):
    return C*u+S*v, y, -S*u+C*v


def front(u, v):
    # Viewed from the street, increasing u is to the left.
    return Plane(world, u, v, -1, 0)


def walls(outline):
    for (u0,v0),(u1,v1) in zip(outline, outline[1:]+outline[:1]):
        w = math.hypot(u1-u0, v1-v0)
        yield Plane(world, u1, v1, (u0-u1)/w, (v0-v1)/w), w


def building(outline, bottom, top, color):
    # Tops and bottoms meet the railway deck or the ground and are never seen.
    for p,w in walls(outline):
        p.panel(stone, 0,w,bottom,top,0,color)


def fin(p, x, y, d, w, h, color):
    # Only three faces of a recessed mullion are exposed between the rails.
    a,b = x-w/2,x+w/2
    p.panel(metal,a,b,y,y+h,d+.117,color)
    for u,c,e in ((a,d-.022,d+.117),(b,d+.117,d-.022)):
        metal.add([p(u,y,c),p(u,y,e),p(u,y+h,e),p(u,y+h,c)],color,.67)


def mount(p, surface, x, y, z, w, h, d, color, *, post=False):
    """Fixing against a wall: the hidden back and the two end faces are left out."""
    a,b,e,c = x-w/2,x+w/2,z+d/2,z-d/2
    p.panel(surface,a,b,y,y+h,e,color)
    if post:
        for u,near,far in ((a,c,e),(b,e,c)):
            surface.add([p(u,y,near),p(u,y,far),p(u,y+h,far),p(u,y+h,near)],color,.83)
        return
    for v,near,far,gain in ((y,c,e,.64),(y+h,e,c,1.04)):
        surface.add([p(a,v,near),p(b,v,near),p(b,v,far),p(a,v,far)],color,gain)


def reflected(p, a, b, y, top, d, low, high):
    p.panel(glass,a,b,y,top,d,low)
    glass.colors[-4:] = [linear(c,k) for c,k in ((low,.71),(low,1),(high,1),(high,.92))]


def curtain(p, x, y, w, h, d, nx, ny, *, lit=False, west=False):
    """Set glass back from the outer frame and split the coloured transoms."""
    pitch, rise = w/nx,h/ny
    mount(p,metal,x,y,d-.075,w+.12,h,.12,INK)
    for i in range(nx):
        u = x-w*.5+i*pitch
        for j in range(ny):
            b = y+j*rise
            k = i*17+j*23+round(x+y)
            pane = (0x53717b,0x405e6a,0x67838a,0x506671)[k%4]
            surf = glass
            # Adjacent panes share an interior rather than lighting one by one.
            zone = (i//3+round(x*3)+j*j*11+round(y)*3)%9
            if lit and (zone in (0,1,5) or (ny == 1 and zone == 7)):
                surf = cool if zone == 5 else warm
                if i%3 == 2 and zone != 5:
                    surf = bounce
                pane = 0x72878c if zone == 5 else 0x807f73
            if surf is glass:
                reflected(p,u,u+pitch,b,b+rise,d,pane,0x9bb0be)
            else:
                p.panel(surf,u,u+pitch,b,b+rise,d,pane)
                # Glare at the ceiling, with shaded partitions beyond the glass.
                stop = b+rise*(.14+.086*(k%4))
                reflected(p,u,u+pitch,b,stop,d+.022,INK,0x496069)
                if zone%2:
                    p.panel(bounce,u,u+pitch*.23,stop,b+rise*.73,d+.03,0x4b5d61)
                if zone == 0:
                    p.panel(bounce,u,u+pitch,b+rise*.47,b+rise*.62,d+.04,0x728187)
                if k%3 == 0:
                    p.panel(metal,u+.16,u+pitch*.65,b+.25,stop+.37,d+.057,INK)
            reflected(p,u,u+pitch,b+rise*.72,b+rise,d+.028,0x334b5b,0x71848f)
            if west:
                # Dark inner gaskets behind the broad exterior alloy fins.
                p.panel(metal,u+.077,u+.114,b,b+rise,d+.061,INK)
                p.panel(metal,u,u+pitch,b+rise*.53,b+rise*.55,d+.067,INK)
                if i%3 == 1:
                    p.panel(metal,u+.51*pitch,u+.54*pitch,b,b+rise,d+.063,INK)
                if ny > 1 and (j+i//3)%3 == 0:
                    p.panel(bounce,u+.13,u+pitch-.06,b+.84,b+rise*.52,d+.049,0x6b7679)
                if k%5 in (1,3):
                    p.panel(cool,u+.16,u+pitch-.19,b+rise*.67,b+rise*.7,d+.082,0x9aa9ae)
        fin(p,u,y,d,.093 if i%3==0 else .048,h,RAIL if i%3==0 else INK)
    fin(p,x+w/2,y,d,.093,h,RAIL)
    for j in range(ny):
        b = y+j*rise
        mount(p,metal,x,b,d+.057,w,.094,.17,RAIL)
        mount(p,metal,x,b+.72*rise,d+.055,w,.047,.092,INK)
    mount(p,metal,x,y+h-.12,d+.062,w,.14,.19,RAIL)


def tile(p, w, base, top):
    # Thin joints keep the pale ceramic courses legible at street level.
    count = max(1,round(w/1.1))
    for j in range(1,count):
        u = w*j/count
        p.panel(stone,u-.015,u+.015,base,top,.032,JOINT)
    for j in range(1,math.ceil((top-base)/1.05)):
        y = base+j*1.05
        p.panel(stone,0,w,y-.013,y+.013,.038,JOINT)


def frame(p, left, right, bottom, top, d):
    for u in (left,right):
        p.box(metal,u,bottom,d,.18,top-bottom,.28,RAIL)
    for y in (bottom,top):
        p.box(metal,(left+right)/2,y,d,right-left,.14,.36,RAIL)


def downlight(p, x, y, d, slope):
    """Flush circular spot, with a dark rim against the bright steel."""
    def rim(radius, lift):
        pts = []
        for k in range(10):
            a = 2*math.pi*k/10
            u,v = radius*math.cos(a),radius*math.sin(a)
            pts.append(p(x+u, y+lift+v*slope, d+v))
        return pts

    # Winding points down, towards the traveller.
    metal.add(rim(.225,-.041),INK)
    metal.add(rim(.177,-.056),RAIL)
    cool.add(rim(.135,-.066),CAP)


def marquee(p):
    # Rolled metal soffit and end cheeks below the media bay.
    # The low lip is still above the subway shelter roofs.
    for j in range(8):
        a,b = [.5*math.pi*i/8 for i in (j,j+1)]
        za,zb = 1.45+2.57*math.sin(a),1.45+2.57*math.sin(b)
        ya,yb = 7.08+1.28*(1-math.cos(a)),7.08+1.28*(1-math.cos(b))
        metal.add([p(-12.36,ya,za),p(12.36,ya,za),p(12.36,yb,zb),p(-12.36,yb,zb)],
                  0x9d9f9c, .67+j*.035)
        for x in (-12.36,12.36):
            pts = [p(x,ya,za),p(x,yb,zb),p(x,8.39,zb),p(x,8.39,za)]
            metal.add(pts if x<0 else pts[::-1],RAIL)
        p.box(metal,0,ya-.035,za,24.79,.056,.065,RAIL)
        # Narrow longitudinal seams follow the rolled centre of the lining.
        for i in range(-6,7):
            x = i*1.76
            metal.add([p(x-.034,ya-.024,za),p(x+.034,ya-.024,za),
                       p(x+.034,yb-.024,zb),p(x-.034,yb-.024,zb)],INK,.78)
    p.box(metal,0,7.08,.11,24.78,1.31,2.72,0x7e898e)
    p.box(metal,0,8.36,1.4,25.2,.18,5.55,CAP)
    for i in range(-6,7):
        x = i*1.76
        metal.add([p(x-.034,7.055,-.05),p(x+.034,7.055,-.05),
                   p(x+.034,7.055,1.47),p(x-.034,7.055,1.47)],INK)
        # Slender brackets set back from the cap below the media panel.
        p.box(metal,x,8.54,3.78,.096,.46,.13,RAIL)
        p.panel(metal,x-.04,x+.04,8.51,8.96,3.85,INK)
    for i in range(-3,4):
        downlight(p,i*3.52,7.129,2.19,.149)
    for i in range(-3,3):
        downlight(p,(i+.5)*3.52,7.08,.87,0)
    p.box(cool,0,8.28,4.04,24.83,.08,.075,0xc9ecee)
    p.box(metal,0,8.89,3.79,24.34,.113,.20,RAIL)
    p.box(metal,0,8.54,3.67,24.41,.36,.063,0x647783)

    # Red glazed strip above the marquee in the street elevation. Keep the
    # existing name, railway slab and all ground-level approaches untouched.
    p.box(metal,0,8.52,.65,16.41,1.77,1.12,INK)
    for i in range(14):
        a = (i-7)*1.16
        reflected(p,a,a+1.136,8.58,10.25,1.237,0x662b37,
                  (0x8e4446,0xae5247,0x9b4544)[i%3])
        fin(p,a,8.55,1.25,.058,1.74,RAIL)
        if i%4 in (0,1):
            p.panel(bounce,a+.09,a+.39,8.62,10.07,1.263,0x974038)
    p.box(metal,0,9.35,1.282,16.48,.05,.113,RAIL)
    for x in (-12.23,12.23):
        for u in (x-.067,x+.067):
            metal.add([p(u,5.86,.21),p(u,7.18,3.04),p(u,7.22,2.73),
                       p(u,6.09,.21)][::1 if u < x else -1],RAIL)
        metal.add([p(x-.067,5.86,.21),p(x+.067,5.86,.21),
                   p(x+.067,7.18,3.04),p(x-.067,7.18,3.04)],INK)


def strip_lights(p, x, d, width, piers):
    """One recess per uninterrupted run of four separately lit diffusers."""
    pitch = width/4
    start = None
    for i in range(5):
        left = x - width/2 + i*pitch
        if i == 4 or any(left-.7 < px < left+pitch+.7 and abs(d-pz)<.84 for px,pz in piers):
            if start is not None:
                p.box(metal,(start+left)/2,9.027,d,left-start,.13,.38,INK)
                start = None
            continue
        if start is None:
            start = left
        a,b = left+.06,left+pitch-.06
        cool.add([p(a,9.014,d-.126), p(b,9.014,d-.126),
                  p(b,9.014,d+.126), p(a,9.014,d+.126)],0xd0e2e3)


def undercroft(p, w, v, piers):
    """Carry the arcade ceiling back under the existing deck, clear of the tracks."""
    # The deck soffit is 26.40 m above datum (9.28 m local). Limit the
    # lining, frames and lights to its first 40 cm. The nearest platform
    # starts past v=46. Keep the route open under the beams.
    start, end = 15.36, 40 - v
    length = end - start
    middle = -(start + end) / 2
    bays = round(length / 4.6)
    step = length / bays
    span = w / 3
    p.box(metal,0,9.17,middle,w,.04,length,0x777978)
    # Crosswise aluminium slats stop against the three longitudinal bays.
    for i in range(bays):
        z = -start - (i+.5)*step
        for j in range(10):
            d = z + (j-4.5)*step/10
            for x in (-span,0,span):
                c = 0xc6c5be if j%2 else 0xd1d0cc
                a, b = x-span*.5, x+span*.5
                r = step/20-.016
                metal.add([p(a,9.145,d-r), p(b,9.145,d-r),
                           p(b,9.145,d+r), p(a,9.145,d+r)], c)
        # Two rows of recessed fittings per bay. Omit short sections
        # where the railway renderer places a pier, including its corners.
        for d in (z-.5,z+.5):
            for x in (-span,0,span):
                strip_lights(p,x,d,span-.58,piers)
    for i in range(bays+1):
        z = -start - i*step
        p.box(metal,0,8.979,z,w,.234,.242,0x797e83)
        p.box(metal,0,8.941,z,w,.06,.36,RAIL)
    for i in range(4):
        x = (i-1.5)*(w-.35)/3
        p.box(metal,x,8.922,middle,.331,.295,length+.35,0x697071)
        p.box(metal,x,8.895,middle,.367,.054,length+.35,0xa1a59f)


def concourse(u, v, w, text, columns):
    p = front(u,v)
    piers = [(u-x,v-z) for x,z in columns if abs(x-u) < w/2+1 and v-1 < z < 41]
    p.box(stone,0,5.0,-.8,w,4.29,2.04,STONE)
    p.box(stone,0,5.0,-8,w,.19,14.7,0xf0ece2)
    p.box(metal,0,4.87,-.32,w,.13,1.2,BRASS)
    p.box(warm,0,4.86,.28,w-.3,.076,.062,GLOW)
    # Cream tile lintel, with deep cut lines behind the original blue name.
    for i in range(-9,10):
        a = i*(w/19)
        p.panel(stone,a-.021,a+.021,5.01,7.16,.246,JOINT)
    p.panel(stone,-w/2,w/2,5.96,5.999,.25,JOINT)
    p.letters(metal,text,7.51,5.91,.30,INK)
    p.letters(cool,text,7.51,5.98,.39,BLUE)
    for i in range(-5,6):
        a = i*w/11
        p.panel(bounce,a-.79,a+.79,6.957,7.039,.287,CAP)
    # Long lines of downlights and exposed rafters above the open walk.
    for t in range(7):
        z = -.9-t*2.28
        mount(p,stone,0,4.81,z,w,.19,.18,0xa9afad)
        p.panel(stone,w/2,-w/2,4.81,5.0,z-.09,0xa9afad,.9)
        for j in range(4):
            x = w*(j-1.5)/4
            if any(abs(x-px)<1.65 and abs(z-pz)<.82 for px,pz in piers):
                continue
            p.box(warm,x,4.77,z,1.87,.07,.23,GLOW)
    undercroft(p,w,v,piers)
    capitals(columns,u,v,w)


def capitals(columns, u, v, w):
    # The railway layer draws 90 cm square piers on the map axes. These drop
    # panels stay in the 40 cm ceiling zone and hang from the lining, so they
    # never float if a pier gives way to a road.
    east = Plane(lambda x,y,z: (x,y,z))
    for a,b in columns:
        if abs(a-u) > w/2-1 or not v+16.4 < b < 39:
            continue
        x,_,z = world(a,0,b)
        for y,h,size,color in ((8.99,.19,1.42,0x8f979a),(8.9,.09,1.22,RAIL)):
            east.box(metal,x,y,z,size,h,size,color)
        for sx,sz in ((1,0),(-1,0),(0,1),(0,-1)):
            q = Plane(lambda x,y,z: (x,y,z),x+sx*.71,z+sz*.71,sz,-sx)
            q.panel(warm,-.55,.55,9.03,9.08,.02,GLOW)


def doorway(p, x, w, *, steps=False, label=None):
    """Automatic glazed pair with side lights in a projecting steel portal."""
    r = min(w*.40,1.72)
    p.panel(glass,x-r,x+r,.45,2.94,.292,0x1d2c35)
    for sign in (-1,1):
        # Two sliding leaves, fixed side lights, rails and pull bars.
        a,b = sorted((x+sign*.035,x+sign*r*.56))
        reflected(p,a+.05,b-.05,.62,2.6,.33,0x49636d,0x8fa6ae)
        p.panel(cool,a+.05,b-.05,2.61,2.67,.335,0xa9babd)
        for u in (a+.025,b-.025):
            fin(p,u,.47,.28,.05,2.17,RAIL)
        p.box(metal,(a+b)/2,.47,.33,b-a,.14,.06,RAIL)
        p.box(metal,x+sign*.13,1.02,.40,.035,.92,.05,CAP)
        p.panel(metal,a+.05,b-.05,1.50,1.56,.338,CAP)
        c,d = sorted((x+sign*r*.60,x+sign*r))
        reflected(p,c+.03,d-.03,.55,2.72,.31,0x3c545f,0x7f969f)
        p.box(metal,x+sign*(r+.09),-.9,.31,.18,4.22,.52,0xb9c1c3)
    p.box(metal,x,2.70,.36,2*r,.17,.17,0x59656b)
    p.box(stone,x,2.94,.52,2*r+.4,.38,.98,0x8d989c)
    p.box(metal,x,3.32,.52,2*r+.52,.06,1.08,RAIL)
    for i in (-1,1):
        u = x+i*r*.5
        cool.add([p(u-.32,2.935,.62),p(u+.32,2.935,.62),
                  p(u+.32,2.935,.82),p(u-.32,2.935,.82)],CAP)
    p.box(metal,x,.40,.36,2*r+.3,.07,.40,0xb3b0a8)
    # The ground floor sits about 45 cm above the paving outside.
    if steps:
        p.box(stone,x,-1.1,.55,2*r+1.1,1.33,1.0,0xa9a59c)
    p.box(stone,x,-1.1,.38,2*r+.8,1.51,.66,0xbcb7ad)
    for y,d in ((.19,1.052),(.37,.712)):
        if steps or d < 1:
            p.panel(metal,x-r-.35,x+r+.35,y,y+.035,d,0xcab56a)
    if label:
        Plane(p,x).letters(cool,label,1.5,3.13,1.02,CAP)


def corner(p, w):
    """Stone quoins on the short, unglazed facets of the three plinths."""
    y = .45
    while y < 9.2:
        p.panel(stone,0,w,y-.012,y+.012,.02,JOINT)
        y += .84
    for i in range(1,max(2,round(w/1.2))):
        u = i*w/max(2,round(w/1.2))
        p.panel(stone,u-.012,u+.012,.45,9.2,.024,JOINT)
    p.box(stone,w/2,4.42,.095,w,.32,.39,CAP)
    p.box(stone,w/2,.39,.06,w,.13,.24,BRASS)
    if w > 1.8:
        # A slim up and down wall lamp marks each corner.
        p.box(metal,w/2,2.35,.12,.17,.62,.20,INK)
        p.box(warm,w/2,2.29,.12,.12,.05,.14,GLOW)
        p.box(warm,w/2,2.98,.12,.12,.05,.14,GLOW)


def canopy(p, w):
    """Shallow steel and glass canopy over the east passage, an estimate."""
    n = 12
    for i in range(n+1):
        x = (i/n-.5)*w
        # Tapered outriggers, both sides and the lower flange.
        for u,flip in ((x-.05,1),(x+.05,-1)):
            metal.add([p(u,7.42,.28),p(u,7.78,2.95),p(u,7.90,2.95),p(u,7.90,.28)][::flip],0x808b90)
        metal.add([p(x-.05,7.42,.28),p(x+.05,7.42,.28),p(x+.05,7.78,2.95),p(x-.05,7.78,2.95)],0x707a7f)
        if i == n:
            continue
        a,b = x+.06,x+w/n-.06
        glass.add([p(a,7.915,.28),p(a,7.915,2.95),p(b,7.915,2.95),p(b,7.915,.28)][::-1],0x7f98a0)
        glass.add([p(a,7.90,.28),p(a,7.90,2.95),p(b,7.90,2.95),p(b,7.90,.28)],0x93a9ae)
        p.panel(stone,x-.013,x+.013,8.0,9.1,.25,JOINT)
        if i%2:
            c = (a+b)/2
            p.box(metal,c,7.70,1.65,.5,.15,.5,INK)
            cool.add([p(c-.19,7.69,1.46),p(c+.19,7.69,1.46),p(c+.19,7.69,1.84),p(c-.19,7.69,1.84)],CAP)
    p.box(metal,0,7.74,3.0,w+.16,.24,.12,RAIL)
    p.box(cool,0,7.70,2.98,w,.035,.06,0xd6ecee)
    p.box(metal,0,7.86,.33,w+.16,.12,.14,RAIL)


def wayfinding(p):
    """Suspended direction boards. The lowest edge clears 3.8 m."""
    for d,rows in ((-3.6,(("타는 곳 Tracks",-1),("맞이방",1))),(-12.6,(("타는 곳",-1),("나가는 곳",1)))):
        for text,side in rows:
            x = side*3.9
            p.box(metal,x,3.86,d,6.1,.72,.2,0x20303c)
            for u in (x-2.3,x+2.3):
                p.box(metal,u,4.58,d,.06,.24,.06,RAIL)
            # Yellow arrow field, white lettering. Same board on the far side.
            for q in (Plane(p,x,d),Plane(p,x,d,-1))[:2 if d < -9 else 1]:
                q.panel(stone,-2.97,-2.37,3.94,4.5,.106,0xf2b81e)
                q.panel(metal,-2.70,-2.64,4.02,4.3,.112,INK)
                metal.add([q(-2.85,4.24,.112),q(-2.49,4.24,.112),q(-2.67,4.44,.112)],INK)
                Plane(q,.35).letters(cool,text,.43*len(text),4.22,.108,CAP)


def vestibule(p, x, w, active):
    # Remain on the plinth itself, with no new geometry in the walking gaps.
    l,r = x-w*.416,x+w*.416
    p.panel(metal,l,r,3.14,3.29,.279,INK)
    p.panel(bounce,l,r,3.29,3.42,.257,0x707f82)
    p.panel(glass,l,r,1.23,1.36,.24,0x88979b)
    if active:
        for sign in (-1,1):
            u = x+sign*w*.12
            fin(p,u,.85,.224,.068,1.07,BRASS)
        p.panel(cool,l+.12,r-.12,3.02,3.10,.29,0xa9babd)
    for h in (5.09,7.04):
        p.panel(metal,l,r,h,h+.088,.128,RAIL)
    for m in range(-1,2):
        x0 = x+m*w*.24
        p.panel(metal,x0-.041,x0+.041,5.1,8.74,.157,INK)
    if active:
        p.panel(bounce,l+.14,x,5.19,6.99,.106,0x646e73)
        p.panel(warm,l+.16,x-.02,6.81,6.92,.143,0xa39179)


def arcade():
    for outline in PLINTHS:
        building(outline,-2.35,9.29,0xbdb1a3)
        for p,w in walls(outline):
            p.box(stone,w/2,-2.39,.04,w,2.81,.12,0x70685e)
            if w<5:
                corner(p,w)
                continue
            # Set metal ribs between the window reveals. No invented shops.
            n = math.ceil(w/4.7)
            bay = w/n
            for i in range(n):
                x = bay*(i+.5)
                curtain(p,x,.45,bay-.38,3.76,.14,3,1,lit=True)
                mount(p,metal,x,.39,.19,bay-.26,.13,.38,BRASS)
                mount(p,warm,x,4.3,.22,bay-.33,.082,.1,GLOW)
                mount(p,stone,x-bay/2,-2.36,.095,.32,11.65,.26,STONE,post=True)
                reflected(p,x-bay*.42,x+bay*.42,5,8.74,.09,0x344856,0x617488)
                if p.tx < -.68 or abs(p.tz) > .95:
                    vestibule(p,x,bay,(i+round(p.x))%3 != 0)
                if n > 1 and i == n//2 and p.tx < -.68:
                    doorway(p,x,bay,steps=True)
                elif abs(p.tz) > .95 and p.x in (-59,-34,-11,10) and 7 < p.z+x*p.tz < 10.6:
                    # The paving drops towards the tracks, so enter near the street.
                    doorway(p,x,bay,label="맞이방")
            p.box(stone,w*.5,4.42,.095,w,.32,.39,CAP)
    tile = json.loads((ROOT / "public/rail/s_-2_1.json").read_text())
    deck = next(row for row in tile["h"]["-7,5"] if row[0][:2] == [-61841,57097])
    assert deck[2] == 264
    cols = deck[4]
    columns = []
    for i in range(0,len(cols),2):
        x,z = cols[i]/10-ORIGIN[0], cols[i+1]/10-ORIGIN[1]
        columns.append((x*C-z*S,x*S+z*C))
    concourse(-46.5,6.68,25.02,"영등포역",columns)
    marquee(front(-46.5,6.68))
    concourse(-.5,.35,21.02,"영등포역",columns)
    canopy(front(-.5,.35),20.4)
    wayfinding(front(-46.5,6.68))
    wayfinding(front(-.5,.35))


def poster(p):
    """Framed art with a night train passing the Han at sunset."""
    for y in (13.44,22.8,26.64):
        p.box(metal,0,y,.84,10.42,.25,1.84,INK)
    p.box(metal,0,13,1.86,11.24,14.4,.36,0x827567)
    frame(p,-5.66,5.66,13,27.4,2.03)
    # A fine triangulated screen wraps the luminous centre.
    for j in range(11):
        for i in range(8):
            if 0<i<7 and 0<j<10:
                continue
            x,y = -5.58+i*1.395,13+j*1.3
            p.panel(bounce,x+.05,x+1.33,y+.04,y+1.26,2.051,0xaca08c)
            for x0,x1 in ((x,x+.67),(x+1.34,x+.67)):
                metal.add([p(x0,y,2.07),p(x0+.05,y,2.07),
                           p(x1+.05,y+1.3,2.07),p(x1,y+1.3,2.07)],0xc7b395)
            p.panel(metal,x,x+1.38,y,y+.061,2.09,0xb9afae)
            p.panel(metal,x+.31,x+.352,y,y+1.30,2.072,0xc2b096)
            p.panel(metal,x+1.06,x+1.102,y,y+1.30,2.072,0xc2b096)
    # Connect the perforated frame back to its supports, visible from below.
    for j in range(-4,5):
        x = j*1.37
        p.box(metal,x,12.946,1.17,.084,.108,1.76,RAIL)
        p.box(metal,x,13.07,2.102,.055,14.19,.051,0xb1a48e)
    for side in (-1,1):
        x = side*5.46
        for i in range(7):
            y = 13.1+2.01*i
            metal.add([p(x,y,.24),p(x,y+.13,.24),p(x,y+1.48,1.7),
                       p(x,y+1.34,1.7)][::side],RAIL)
    frame(p,-4.3,4.3,14.42,26,2.24)
    p.panel(glass,-4.24,4.24,14.43,26,2.21,0x162842)
    for i,col in enumerate((0xdb7661,0xcf635b,0x9e4f56,0x783d60,0x5d3657,
                            0x493a67,0x363661,0x2b345c,0x23345a,0x1c355e)):
        y = 17.92+i*.8
        p.panel(glass,-4.24,4.24,y,y+.81,2.23,col)
    for i in range(36):
        a,b = i*math.pi/18,(i+1)*math.pi/18
        warm.add([p(1.34,21.6,2.26)]+[p(1.34+1.93*math.cos(t),21.6+1.93*math.sin(t),2.26)
                                       for t in (a,b)],0xffdc73)
    for i in range(18):
        x = -4.25+i*.472
        h = (7*i%11)*.177+18.44
        p.panel(glass,x,x+.473,17.88,h,2.31,0x202944)
        for j in range(2):
            y = h-.19-j*.33
            p.panel(warm if i%3 else cool,x+.07,x+.25,y,y+.08,2.36,GLOW)
    for i in range(3):
        y = 14.74+.41*i
        p.panel(glass,-4.24,4.24,y,y+.19,2.27,0x264361)
    for i in range(6):
        x,y = 1.19+.1*math.sin(i*3),16.31+i*.225
        w = .42+.17*i
        p.panel(warm,x-w,x+w,y,y+.06,2.35,0xfbaf66)
    p.panel(metal,-4.25,4.25,17.87,18.06,2.37,0x8c9ca6)
    p.panel(cool,-4.25,4.25,18.14,18.78,2.41,0xe6edf5)
    for i in range(16):
        x = -4.12+i*.52
        p.panel(glass,x,x+.35,18.36,18.62,2.46,0x1d3457)
    p.panel(bounce,-4.24,4.24,17.68,17.83,2.32,0xaf7354)
    for i in range(8):
        x = 1.29+.14*math.cos(i*2.3)
        y = 14.58+.29*i
        w = .33+.073*i
        p.panel(bounce,x-w,x+w,y,y+.109,2.315,0x836577)
    p.letters(cool,"서울",1.8,24.71,2.33,CAP)
    p.letters(cool,"SEOUL",1.6,23.98,2.33,CAP)


ROOF = 37.16


def inset(pts, d):
    from shapely.geometry import Polygon
    ring = list(Polygon(pts).buffer(-d,join_style=2).exterior.coords)[:-1]
    # Keep the clockwise order that walls() expects.
    area = sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(ring,ring[1:]+ring[:1]))
    base = sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(pts,pts[1:]+pts[:1]))
    return ring if area*base > 0 else ring[::-1]


def cap(outline, y, surface, color, gain=1, holes=()):
    """Upward facing slab. The tessellator does not keep one winding."""
    from mathutils import Vector, geometry
    loops = [outline,*holes]
    flat = [q for loop in loops for q in loop]
    for tri in geometry.tessellate_polygon([[Vector((x,z,0)) for x,z in loop] for loop in loops]):
        a,b,c = (flat[i] for i in tri)
        if (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]) > 0:
            b,c = c,b
        surface.add([world(q[0],y,q[1]) for q in (a,b,c)],color,gain)


def parapet(pts):
    inner = inset(pts,.38)
    cap(pts,38.0,stone,CAP,.96,[inner])
    cap(inner,ROOF,stone,0xa39d91)
    for p,w in walls(inner[::-1]):
        p.panel(stone,0,w,ROOF,38,0,0xb4aa9c)
        # Turned-up waterproofing at the foot of the wall.
        p.panel(stone,0,w,ROOF,ROOF+.27,.02,0x6b7d70)


def skin(p, a, b, y0, y1, tone=STONE, d=0):
    """Ceramic cladding between openings, with thin set-out joints."""
    if b-a < .02 or y1-y0 < .02:
        return
    p.panel(stone,a,b,y0,y1,d,tone)
    n = max(1,round((b-a)/1.36))
    for i in range(1,n):
        u = a+(b-a)*i/n
        p.panel(stone,u-.014,u+.014,y0,y1,d+.012,JOINT)
    for j in range(math.ceil(y0/1.05),math.ceil(y1/1.05)):
        if j*1.05-y0 > .15 and y1-j*1.05 > .15:
            p.panel(stone,a,b,j*1.05-.012,j*1.05+.012,d+.014,JOINT)


def recess(p, a, b, y0, y1, depth):
    """Jambs, soffit and sill of an opening cut into the cladding."""
    for pts,gain in (([(a,y0,0),(a,y0,-depth),(a,y1,-depth),(a,y1,0)],.66),
                     ([(b,y0,-depth),(b,y0,0),(b,y1,0),(b,y1,-depth)],.72),
                     ([(a,y1,-depth),(b,y1,-depth),(b,y1,0),(a,y1,0)],.48),
                     ([(a,y0,0),(b,y0,0),(b,y0,-depth),(a,y0,-depth)],.95)):
        stone.add([p(*q) for q in pts],STONE,gain)


def ribbon(p, a, b, y, h, seed):
    """Deep-set strip window: panes, blinds, mullions, transom and a sill."""
    recess(p,a,b,y,y+h,.42)
    n = max(2,round((b-a)/1.3))
    step = (b-a)/n
    lit = seed%5 == 1
    for i in range(n):
        u,k = a+i*step,(seed*7+i*5)%11
        base = (0x4a636d,0x55707a,0x415a65)[k%3]
        reflected(p,u,u+step,y,y+h*.70,-.40,base,0x8ea5b0)
        reflected(p,u,u+step,y+h*.70,y+h,-.40,0x384f5b,0x748b97)
        if lit:
            p.panel(warm if k%3 else bounce,u+.05,u+step-.05,y+h*.34,y+h*.67,-.385,0x9a917c)
        if k%4 < 2:
            # Roller blinds stop at different heights.
            p.panel(stone,u+.04,u+step-.04,y+h*(.38+.05*k),y+h*.97,-.375,0xcfc9bb,.8)
        fin(p,u if i else u+.05,y,-.40,.07,h,RAIL)
    fin(p,b-.05,y,-.40,.07,h,RAIL)
    for v,t in ((y,.09),(y+h*.70,.06),(y+h-.09,.09)):
        p.panel(metal,a,b,v,v+t,-.27,RAIL)
    mount(p,metal,(a+b)/2,y-.09,.06,b-a+.24,.09,.26,0xa7adad)
    p.panel(metal,a-.1,b+.1,y+h,y+h+.10,.03,0x8b9293)
    # Rain streaks under the two ends of the sill.
    for u in (a+.05,b-.35):
        p.panel(stone,u,u+.30,y-.95,y-.09,.022,0xcfc1b1)
        stone.colors[-4:] = [linear(STONE,1)]*2+[linear(STONE,.70)]*2


def louvre(p, a, b, y, h, slats, depth=.30):
    """Air intake with sloping blades over a dark plenum."""
    recess(p,a,b,y,y+h,depth)
    p.panel(metal,a,b,y,y+h,-depth,0x161b1e)
    r = h/slats
    for j in range(slats):
        v = y+j*r
        metal.add([p(a,v+.02,-.03),p(b,v+.02,-.03),p(b,v+r*.86,-depth+.03),p(a,v+r*.86,-depth+.03)],0x9aa1a1,.95)
        p.panel(metal,a,b,v-.01,v+.035,-.028,0xb8bdbb)
    for u in (a+.06,(a+b)/2,b-.06):
        p.panel(metal,u-.05,u+.05,y,y+h,-.018,0x858d8e)


def stairs(p, x, base, top):
    """Projecting escape stair with the flights visible through its glazing."""
    d,w = .95,4.5
    for u0,u1,c0,c1 in ((x-w/2,x-w/2,0,d),(x+w/2,x+w/2,d,0)):
        stone.add([p(u0,base,c0),p(u1,base,c1),p(u1,top,c1),p(u0,top,c0)],STONE,.84)
    q = Plane(p,x,d)
    g = 1.42
    skin(q,-w/2,-g,base,top)
    skin(q,g,w/2,base,top)
    skin(q,-g,g,base,base+1.0)
    skin(q,-g,g,top-1.1,top)
    p.box(metal,x,top,d/2,w+.2,.16,d+.2,CAP)
    lo,hi = base+1.0,top-1.1
    n = round((hi-lo)/2.62)
    r = (hi-lo)/n
    recess(q,-g,g,lo,hi,.34)
    q.panel(glass,-g,g,lo,hi,-.33,0x2b3f4a)
    for j in range(n):
        v = lo+j*r
        reflected(q,-g,g,v+.24,v+r,-.32,0x42606b,0x86a0ab)
        e = 1 if j%2 else -1
        # Stringer and soffit of one flight, with a landing at the floor line.
        poly = [q(-e*g,v+.12,-.30),q(e*g,v+r-.16,-.30),q(e*g,v+r+.05,-.30),q(-e*g,v+.36,-.30)]
        metal.add(poly[::e],0xb9b7ad)
        poly = [q(-e*g,v+1.1,-.29),q(e*g,v+r+.80,-.29),q(e*g,v+r+.85,-.29),q(-e*g,v+1.16,-.29)]
        metal.add(poly[::e],0x7b8587)
        if j%3 != 1:
            q.panel(cool,-.55,.55,v+r-.20,v+r-.13,-.285,CAP)
        q.panel(metal,-g,g,v-.05,v+.05,-.20,RAIL)
    for u in (-g+.05,-g/3,g/3,g-.05):
        fin(q,u,lo,-.32,.07,hi-lo,RAIL)


def downpipe(p, x, y0, y1, d):
    mount(p,metal,x,y0,d+.10,.17,y1-y0,.17,0x8a8f8c,post=True)
    p.box(metal,x,y1,d+.12,.42,.34,.28,0x7d8380)
    for k in range(1,5):
        p.box(metal,x,y0+(y1-y0)*k/5,d+.07,.29,.06,.22,0x6a706e)


def rear(p, w, edge):
    """Track side and both ends, one structural bay at a time."""
    # The railway deck runs on behind edges 18 and 19 up to 13.28 m.
    end = edge == 17
    layout = {17:"WWLW", 18:"WWLWWSWWWLWWSWW", 19:"WLW"}[edge]
    pitch = w/len(layout)
    base,low,attic = 13.33,16.55,34.15
    rows = (17.05,22.55,28.05)
    if end:
        p.box(stone,w*.5,9.14,.028,w,4.36,.25,STONE)
        tile(Plane(p,0,.125),w,9.21,13.4)
    for i,kind in enumerate(layout):
        a,b = i*pitch,(i+1)*pitch
        x,l,r = (a+b)/2,a+.82,b-.82
        seed = i*13+edge
        if kind == "S":
            skin(p,a,b,base,37.8)
            stairs(p,x,base+.02,36.4)
        else:
            # Service level over the deck: doors, intakes and wall lamps.
            skin(p,a,l,base,low); skin(p,r,b,base,low)
            skin(p,l,r,low-.55,low)
            if (i+edge)%3 == 0:
                m = x+.9
                louvre(p,l,m-.5,base+.75,low-.55-base-.75,7)
                skin(p,l,m-.5,base,base+.75)
                skin(p,m-.5,r,base,low-.55)
                q = Plane(p,m+.75,.02)
                q.panel(metal,-.85,.85,base+.02,base+2.32,.03,0x6f7b7f)
                for u in (-.40,.40):
                    q.panel(metal,u-.37,u+.37,base+.06,base+2.22,.05,0x93a0a2)
                    q.panel(metal,u-.20,u+.20,base+.25,base+.75,.06,0x5d686c)
                    q.box(metal,u*.22,base+1.02,.09,.04,.24,.07,INK)
                q.box(metal,0,base+2.42,.38,2.0,.07,.78,0x737d80)
                q.box(warm,0,base+2.62,.08,.42,.14,.14,GLOW)
            else:
                louvre(p,l,r,base+.75,low-.55-base-.75,7)
                skin(p,l,r,base,base+.75)
            openings = [(v,2.75) for v in rows]
            y = low
            for j,(v,h) in enumerate(openings):
                skin(p,a,b,y,v)
                skin(p,a,l,v,v+h); skin(p,r,b,v,v+h)
                if kind == "L":
                    louvre(p,l,r,v,h,8)
                else:
                    ribbon(p,l,r,v,h,seed+j*3)
                y = v+h
            skin(p,a,b,y,attic)
            skin(p,a,l,attic,35.75); skin(p,r,b,attic,35.75)
            louvre(p,l,r,attic,1.6,5)
            skin(p,a,b,35.75,37.8)
        if end:
            # Same strip window at the deck fascia, on its outer face.
            q = Plane(p,x,.16)
            n = 5
            step = (r-l)/n
            for k in range(n):
                u = l-x+k*step
                reflected(q,u,u+step,10.77,12.9,.012,0x4a636d,0x8ea5b0)
                fin(q,u,10.77,0,.07,2.13,RAIL)
            fin(q,r-x,10.77,0,.07,2.13,RAIL)
            for y in (10.70,12.87):
                q.box(metal,0,y,.08,r-l+.2,.1,.2,RAIL)
    # Pilasters tie the bays together. Downpipes run beside every third one.
    for i in range(len(layout)+1):
        x = min(max(i*pitch,.36),w-.36)
        top = 36.55
        p.panel(stone,x-.36,x+.36,base,top,.26,0xd9ccbc)
        for u,c,e in ((x-.36,0,.26),(x+.36,.26,0)):
            stone.add([p(u,base,c),p(u,base,e),p(u,top,e),p(u,top,c)],0xd9ccbc,.76)
        for j in range(1,12):
            p.panel(stone,x-.36,x+.36,base+2.1*j-.014,base+2.1*j+.014,.27,JOINT)
        if i%3 == 1:
            downpipe(p,x+.62,base,33.9,.0)
    # Floor bands, cornice and coping run across the pilasters.
    for y,h,d in ((low-.12,.24,.36),(33.55,.2,.34)):
        p.box(stone,w/2,y,d/2,w,h,d,CAP)
    p.box(stone,w/2,36.55,.24,w,.42,.52,CAP)
    p.panel(stone,0,w,36.40,36.55,.27,JOINT)
    p.box(stone,w*.5,37.81,.04,w,.19,.38,CAP)
    if edge != 17:
        # Foot of the wall where rain splashes back off the deck.
        p.panel(stone,0,w,base,base+.42,.03,0x8d857b)
    # Maintenance guard rail inside the coping.
    n = round(w/2.4)
    for i in range(n+1):
        u = .4+(w-.8)*i/n
        fin(p,u,38,-.24,.06,1.02,RAIL)
        p.panel(metal,u+.03,u-.03,38,39.02,-.262,RAIL,.8)
    for y in (38.5,39.0):
        p.box(metal,w/2,y,-.19,w-.8,.05,.05,RAIL)


def envelope():
    houses = json.loads((ROOT / "data/transit/rail-station-houses.json").read_text())["houses"]
    poly = next(b["P"] for b in houses if b["ck"] == "-13,11" and b["bi"] == 287)
    # The retail frontage spans the two returns of the mapped north outline.
    pts = []
    for i in range(33,52):
        x,z = poly[i*2]-ORIGIN[0],poly[i*2+1]-ORIGIN[1]
        pts.append((x*C-z*S,x*S+z*C))
    assert abs(pts[10][1]-.26) < .05 and abs(pts[11][1]-.26) < .05
    pts.append((-75.38,46.53))
    # The rail geometry is in a different streaming group. The new outer
    # fascia extends below and beyond its edges, not through the track space.
    parapet(pts)
    for i,(p,w) in enumerate(walls(pts)):
        if i in (17,18,19):
            rear(p,w,i)
            continue
        p.panel(stone,0,w,13.33,38,0,STONE)
        p.box(stone,w*.5,9.14,.028,w,4.36,.25,STONE)
        p.box(stone,w*.5,37.81,.04,w,.19,.38,CAP)
        p.panel(stone,0,w,36.94,37.05,.053,JOINT)
        tile(p,w,9.21,37.78)
        if i in (0,1,2,3,4,6,7,8,9,11,12,13,15,16):
            for j in range(5):
                y = 10.3+j*5.34
                p.panel(stone,0,w,y,y+.088,.17,JOINT)
                if i in (1,3,7,12,15):
                    p.panel(glass,w*.36,w*.64,y+.46,y+3.91,.2,0x52727a)
    return pts


def west_wing(pts):
    # The line of the four cantilevered windows follows the mapped west wall,
    # which is not parallel to the entrance near exit 5.
    (u,v),(u2,v2) = pts[5:7]
    span = math.hypot(u2-u,v2-v)
    p = Plane(world,u2,v2,(u-u2)/span,(v-v2)/span)
    curtain(p,4.16,9.31,8.08,26.8,.64,6,8,west=True)
    frame(p,.07,8.23,9.22,36.11,.74)
    for i in range(4):
        b = 10.77+i*6.27
        for x in (9.43,31.7,40.08):
            p.box(metal,x,b,.22,.54,3.3,.21,INK)
            p.panel(glass,x-.19,x+.19,b+.095,b+3.235,.347,0x587181)
        p.box(metal,26.9,b-.1,.62,31.04,3.5,1.05,0x65777e)
        curtain(p,26.9,b,30.92,3.28,1.22,16,1,lit=i in (0,2),west=True)
        frame(p,11.45,42.35,b-.035,b+3.28,1.32)
        p.box(metal,26.9,b-.18,.71,31.23,.18,1.46,INK)
        p.box(warm,26.9,b-.17,1.46,30.65,.06,.09,GLOW)
    sign_plane = Plane(p,20.3,.0)
    sign_plane.letters(metal,"영 등 포 역",13.2,35.96,.17,INK)
    sign_plane.letters(cool,"영 등 포 역",13.2,36.05,.34,BLUE)
    # Lift both lines clear of the top projecting window seen from the road.
    Plane(sign_plane,-1.99).letters(cool,"Yeongdeungpo Station",9.32,34.19,.51,BLUE)
    Plane(sign_plane,4.87).letters(cool,"永登浦驛",3.39,34.24,.51,BLUE)
    poster(Plane(p,21.72,0))
    # The three small front luminaires are visible on the rounded west return.
    for i in range(3):
        x = 38.74+i*1.13
        p.box(metal,x,9.17,.48,.18,.39,.92,INK)
        p.box(metal,x,9.39,.77,.58,.53,.65,0x3f4851)
        cool.add([p(x+.217*math.cos(a*math.pi/5),9.654+.20*math.sin(a*math.pi/5),1.117)
                  for a in range(10)],CAP)


def east_wing(pts):
    u,v = pts[11]
    p = front(u,v)
    # Repeated recessed vertical slots and two double-height curtain bays.
    for x in (8.62,25.76):
        curtain(p,x,10.37,14.21,21.29,.29,8,7,lit=True)
        frame(p,x-7.21,x+7.21,10.31,31.69,.43)
        for j in (1,3,5,7):
            p.box(metal,x-7.2+j*1.8,10.3,.48,.13,21.49,.24,RAIL)
        for y in (16.4,22.5,28.65):
            p.box(stone,x,y,.49,14.44,.37,.92,CAP)
            p.box(cool,x,y-.087,.96,14.21,.077,.069,0xd1e9f4)
    for x in (1.3,17.21,33.02):
        p.box(stone,x,9.4,.34,.48,24.81,.58,CAP)
    p.box(stone,16.78,32.75,.3,32.72,.53,.82,CAP)
    p.panel(stone,1.33,32.68,33.43,35.56,.092,JOINT)
    for i in range(23):
        x = 1.71+i*1.38
        p.panel(stone,x,x+.22,33.43,35.56,.102,CAP)
    wing = front(*pts[15])
    for i in range(4):
        b = 10.77+i*6.27
        curtain(wing,9.5,b,16.9,3.26,.52,10,1,lit=i==0)
        wing.box(metal,9.5,b-.11,.36,17.05,.18,.94,RAIL)
        wing.box(warm,9.5,b-.13,.86,16.85,.077,.063,GLOW)


def fan(p, x, y, z, r):
    """Cowled axial fan: rim, dark throat, blades and guard bars."""
    ring = [(math.cos(k*math.pi/5),math.sin(k*math.pi/5)) for k in range(10)]
    for (a,b),(c,d) in zip(ring,ring[1:]+ring[:1]):
        metal.add([p(x+r*c,y,z+r*d),p(x+r*a,y,z+r*b),p(x+r*a,y+.3,z+r*b),p(x+r*c,y+.3,z+r*d)],0xb4babb,.9)
        metal.add([p(x+r*c,y+.3,z+r*d),p(x+r*a,y+.3,z+r*b),
                   p(x+.86*r*a,y+.3,z+.86*r*b),p(x+.86*r*c,y+.3,z+.86*r*d)],0xcfd4d4)
    metal.add([p(x+.86*r*a,y+.24,z+.86*r*b) for a,b in ring[::-1]],0x15191b)
    for k in range(5):
        t = k*math.pi*.4
        metal.add([p(x,y+.26,z)]+[p(x+.8*r*math.cos(t+e),y+.26,z+.8*r*math.sin(t+e)) for e in (.5,0)],0x59636a)


def tank(p, x, z, w, d, h):
    """Sectional panel water tank on a concrete pad."""
    p.box(stone,x,ROOF,z,w+.5,.3,d+.5,0x9b978e)
    p.box(metal,x,ROOF+.3,z,w,h,d,0xd9d6c4)
    for tx,tz,ex,ez,width in ((1,0,0,d/2,w),(-1,0,0,-d/2,w),(0,1,-w/2,0,d),(0,-1,w/2,0,d)):
        q = Plane(p,x+ex,z+ez,tx,tz)
        for i in range(1,round(width)):
            u = i*width/round(width)-width/2
            q.panel(metal,u-.03,u+.03,ROOF+.3,ROOF+.3+h,.03,0xb4b09e)
        for j in range(1,round(h)):
            q.panel(metal,-width/2,width/2,ROOF+.27+j,ROOF+.33+j,.035,0xb4b09e)
    p.box(metal,x+w/2-.6,ROOF+.3,z+d/2+.16,.42,h+.9,.05,0x858d8e)


def plant_house():
    """Long louvred plant slab at the back of the garden, open cooling bays on top."""
    u,v,w,d,h = -7.5,40.2,85,8.4,4.3
    p = front(u,v)
    top = ROOF+h
    p.box(stone,0,ROOF,0,w,h,d,0xc6c1b6)
    p.box(stone,0,top,0,w+.4,.24,d+.4,0xd8d4ca)
    n = 15
    for i in range(n):
        x = (i-(n-1)/2)*5.5
        # Dark well, cross members and one fan per bay, set to the garden side.
        metal.add([p(x-2.3,top+.27,2.7),p(x+2.3,top+.27,2.7),p(x+2.3,top+.27,-1.5),p(x-2.3,top+.27,-1.5)],0x1d2427)
        fan(p,x,top+.27,.6,1.35)
        for z in (-1.5,2.7):
            p.box(metal,x,top+.24,z,4.75,.42,.14,0x9ba3a3)
        for z in (-2.36,2.36):
            p.box(metal,x+z,top+.24,.6,.14,.42,4.2,0x9ba3a3)
        q = Plane(p,x)
        if i%4 == 3:
            q.panel(metal,-.8,.8,ROOF+.1,ROOF+2.3,d/2+.02,0x6a777b)
            q.box(warm,0,ROOF+2.5,d/2+.12,.4,.14,.2,GLOW)
            continue
        q.panel(metal,-2.3,2.3,ROOF+1.0,top-.5,d/2+.02,0x1a2022)
        for j in range(6):
            y = ROOF+1.05+j*.46
            metal.add([q(-2.3,y,d/2+.2),q(2.3,y,d/2+.2),q(2.3,y+.36,d/2+.05),q(-2.3,y+.36,d/2+.05)],0x8d9698)
    for x in (-w/2+1.5,w/2-1.5):
        p.box(metal,x,top+.2,-2.6,.07,43.5-top-.2,.07,0x9aa3a4)


def shrub(u, v, y, r, h, color, turn):
    """One faceted crown. Seven sides are enough at 38 m above the street."""
    rings = []
    for f,k in ((0,.55),(.38,1),(.76,.68)):
        ring = []
        for i in range(7):
            a = turn+i*math.tau/7
            e = r*k*(1+.16*math.sin(i*2.4+turn*5+f*7))
            ring.append((u+e*math.cos(a),y+h*f,v+e*math.sin(a)))
        rings.append(ring)
    tip = (u+.12*r,y+h,v-.1*r)
    for low,high,gain in ((rings[0],rings[1],.74),(rings[1],rings[2],.95)):
        for i in range(7):
            j = (i+1)%7
            stone.add([world(*q) for q in (low[j],low[i],high[i],high[j])],color,gain)
    for i in range(7):
        stone.add([world(*q) for q in (rings[2][(i+1)%7],rings[2][i],tip)],color,1.12)


def roof(pts):
    """Public roof garden, read from the satellite photograph.

    Esri World Imagery (viewed December 2026) shows planting along the curved
    street wall, a rounded paved terrace, a reddish slatted pergola to the west,
    a pale stair head, a dividing wall before the east lawn and a long plant
    slab behind. Sizes scaled from that image, heights and species are estimates.
    """
    from shapely.geometry import Point, Polygon, box
    deck = Polygon(inset(pts,.9))

    def bed(shape, color, kerb=0xb9b2a5, lift=.34):
        shape = shape.intersection(deck)
        if shape.is_empty:
            return shape
        ring = list(shape.exterior.coords)[:-1]
        if not shape.exterior.is_ccw:
            ring.reverse()
        cap(ring,ROOF+lift,stone,color)
        for (a,b),(c,d) in zip(ring,ring[1:]+ring[:1]):
            stone.add([world(a,ROOF,b),world(a,ROOF+lift+.1,b),
                       world(c,ROOF+lift+.1,d),world(c,ROOF,d)],kerb)
        return shape

    # Paving joints on the walks between the beds.
    for v in (12,18,24,30):
        a,_,b,_ = deck.intersection(box(-90,v-.05,90,v+.05)).bounds
        front(0,v).box(stone,-(a+b)/2,ROOF,0,b-a,.02,.1,0x827d73)
    street = deck.difference(deck.buffer(-5.2)).intersection(Polygon([(-72,-2),(17,-2),(17,16),(-72,16)]))
    parts = list(street.geoms) if hasattr(street,'geoms') else [street]
    planted = [bed(max(parts,key=lambda q: q.area),0x667047)]
    planted.append(bed(Polygon([(-31,23),(12,23),(12,34),(-31,34)]),0x5c6843))
    lawn = bed(Polygon([(22,3),(59,3),(59,31),(22,31)]).buffer(-1.6).buffer(1.6),0x7b7f4d)
    # The rounded terrace, with a paler rim.
    terrace = Point(0,0).buffer(1,6)
    for r,color,lift in ((1.0,0xd8cfc0,.05),(.88,0xc79d7a,.08)):
        cap([(1+10.5*r*x,16.6+5.1*r*z) for x,z in list(terrace.exterior.coords)[:-1]],
            ROOF+lift,stone,color)
    for i in range(7):
        a = math.pi*(.12+i*.127)
        p = front(1+9.1*math.cos(a),16.6+4.2*math.sin(a))
        p.box(stone,0,ROOF+.08,0,1.7,.46,.55,0x8a6a4e)
    # Slatted timber pergola over its decking.
    p = front(-51.5,26)
    p.box(stone,0,ROOF,0,22,.16,12.6,0x8d745f)
    for x in (-10.4,-3.5,3.5,10.4):
        for z in (-5.7,0,5.7):
            p.box(stone,x,ROOF+.16,z,.24,2.84,.24,0x7d5a48)
    for z in (-5.7,0,5.7):
        p.box(stone,0,ROOF+3.0,z,21.8,.26,.2,0x7d5a48)
    for i in range(28):
        p.box(stone,(i-13.5)*.78,ROOF+3.26,0,.2,.17,12.8,0x9c7866)
    for z in (-3,3):
        for x in (-7,0,7):
            p.box(stone,x,ROOF+.16,z,2.2,.72,1.1,0x7d5b46)
    # Stair and lift head beside the street planting.
    p = front(-28,17.5)
    p.box(stone,0,ROOF,0,13.5,3.3,4.6,0xddd6c9)
    p.box(stone,0,ROOF+3.3,0,14,.22,5.1,CAP)
    q = Plane(p,0,0,-1)
    q.panel(glass,-4.6,4.6,ROOF+.1,ROOF+2.7,2.33,0x516e7b)
    for x in range(-3,4):
        q.box(metal,x*1.5,ROOF+.1,2.35,.07,2.6,.08,RAIL)
    q.box(warm,0,ROOF+2.76,2.36,9.2,.07,.07,GLOW)
    # Low wall between the terrace and the east lawn, lamps along the walk.
    front(19.4,20).box(stone,0,ROOF,0,.4,1.5,24,0xcdc6b8)
    for u,v in ((-66,24),(-37,21),(-14,20.5),(13.8,21),(20.6,30.5),(20.6,12)):
        p = front(u,v)
        p.box(metal,0,ROOF,0,.1,3.1,.1,0x59636a)
        p.box(warm,0,ROOF+3.1,0,.34,.3,.34,GLOW)
    greens = (0x4c6137,0x5b6f3d,0x71753f,0x465a3a,0x7c6f42)
    k = 0
    for shape,pitch,size in ((planted[0],3.1,1.35),(planted[1],4.0,2.0),(lawn,6.6,2.0)):
        a,b,c,d = shape.bounds
        inside = shape.buffer(-min(size*.7,1.3))
        for i in range(int((c-a)/pitch)+1):
            for j in range(int((d-b)/pitch)+1):
                u = a+(i+.5+.27*math.sin(i*4.1+j*2.3))*pitch
                v = b+(j+.5+.27*math.cos(i*1.7+j*5.1))*pitch
                k += 1
                if not inside.contains(Point(u,v)) or (shape is lawn and k%3 == 0):
                    continue
                r = size*(.72+.17*(k*7%4))
                tree = k%3 != 1
                y = ROOF+.3+(1.15 if tree else 0)
                if tree:
                    front(u,v).box(stone,0,ROOF+.3,0,.17,1.6,.17,0x5d5044)
                shrub(u,v,y,r if tree else r*.62,r*(1.75 if tree else .8),greens[k*3%5],k*1.3)
    plant_house()
    tank(front(42,39.6),0,0,5,4,2.8)


def build(output):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    pts = envelope()
    west_wing(pts)
    east_wing(pts)
    arcade()
    roof(pts)
    budget = {batch.name: batch.emit() for batch in (stone,glass,metal,warm,cool,bounce)}
    print("Yeongdeungpo",budget,sum(budget.values()),"triangles")
    bpy.ops.export_scene.gltf(
        filepath=str(output), export_format="GLB", export_yup=True,
        export_normals=True, export_texcoords=False, export_tangents=False,
        export_materials="EXPORT", export_attributes=True, export_animations=False,
        export_lights=False, export_cameras=False)


if __name__ == "__main__":
    build(Path(sys.argv[sys.argv.index('--')+1]) if '--' in sys.argv else OUT)
