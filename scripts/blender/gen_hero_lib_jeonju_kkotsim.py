"""전주시립도서관 꽃심, 북측 포치에서 복층 서가까지. Blender 4.3.2.
Regenerate one existing building with node scripts/gen-lib-jeonju-kkotsim.mjs.

Reference photographs, Korea Tourism Organization:
https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=5b58d89a-eca3-4f5a-a3b9-2a6c257cf51a
https://tong.visitkorea.or.kr/cms/resource/62/4055562_image2_1.jpg
https://tong.visitkorea.or.kr/cms/resource/32/3547232_image2_1.jpg
https://tong.visitkorea.or.kr/cms/resource/34/3547234_image2_1.jpg
https://tong.visitkorea.or.kr/cms/resource/63/4055563_image2_1.jpg

The photographs show a level forecourt, dark steel porch with slanted ends,
a double-height reading hall, a stair turning in front of a wall of books,
timber seating, roller shades, a yellow gallery fascia and clusters of pale pendant lights.
The bent wing and solar field were checked against Esri World Imagery.
Viewing references only. No photography, maps or logos are embedded.
The plan connecting these views, measurements, number of steps, arrangement
of seats and night light levels are estimates. Only the entrance and reading
gallery are traversable. The remaining stack floors retain the original shell.

사진으로 확인한 현관과 계단형 열람실을 연결했다. 동선, 치수, 단수, 서가와
조명 배치는 게임을 위한 추정이며 원본 사진과 상표를 사용하지 않았다.
"""
import json
import math
import sys
from pathlib import Path

import bpy

source, target = map(Path, sys.argv[sys.argv.index("--") + 1:])
plan = json.loads(source.read_text())
datum, floor = plan["ground"], plan["floor"]
bpy.ops.wm.read_factory_settings(use_empty=True)
groups = ([], [])
solids, platforms, views = [], [], []
BLUE, LIT, PERFORATED, STEEL, PAVING, PLANK, PLASTER, BOOKS = range(1, 9)
IRON, OAK, SILK, TREAD, WALNUT, DOOR, CEILING = range(9, 16)
STONE, CHROME, YELLOW, RED, LEAF = range(16, 21)
BLIND, SOFFIT = 21, 22
rise, run, count = .17, .32, 11
turn = round(floor+count*rise, 2)
deck = round(turn+count*rise, 2)
ceiling = 8.36

def panel(mat, verts, tint=7, near=False):
    groups[near].append((verts, mat, tint))


def face(mat, l, r, lo, hi, d, tint=7, near=False):
    panel(mat, [(l, lo, d), (r, lo, d), (r, hi, d), (l, hi, d)], tint, near)


def cap(mat, l, r, h, p, q, tint=7, near=False):
    panel(mat, [(l, h, q), (r, h, q), (r, h, p), (l, h, p)], tint, near)


def box(mat, l, r, lo, hi, p, q, tint=7, near=False):
    assert l < r and p < q and hi > lo
    face(mat, l, r, lo, hi, q, tint, near)
    face(mat, r, l, lo, hi, p, tint, near)
    for x, s, t in [(l, p, q), (r, q, p)]:
        panel(mat, [(x, lo, s), (x, lo, t), (x, hi, t), (x, hi, s)], tint, near)
    cap(mat, l, r, hi, p, q, tint, near)
    cap(mat, l, r, lo, q, p, tint, near)


def wall(l, r, p, q, hi, lo=None):
    solids.append([round(t,4) for t in [l,r,p,q,hi]] + ([] if lo is None else [None, round(lo,4)]))



def side(mat, x, p, q, lo, hi, tint=7, near=False):
    panel(mat, [(x, lo, p), (x, lo, q), (x, hi, q), (x, hi, p)], tint, near)


def floor_at(l, r, p, q, h):
    platforms.append(dict(pts=[[l,p],[r,p],[r,q],[l,q]], h=h))


def tiles(mat, l, r, p, q, h, nx, nz, near=False):
    for i in range(nx):
        for j in range(nz):
            cap(mat, l+(r-l)*i/nx, l+(r-l)*(i+1)/nx, h,
                p+(q-p)*j/nz, p+(q-p)*(j+1)/nz, near=near)


def slopebar(mat, a, b, height, width, tint=7, near=False):
    # Inclined rails and the diagonal blades supporting the entrance roof.
    x, y, z = a
    u, v, w = b
    length = math.hypot(u-x,w-z)
    dx, dz = .5*width*(w-z)/length, .5*width*(x-u)/length
    base = [(x-dx,y,z-dz), (u-dx,v,w-dz), (u+dx,v,w+dz), (x+dx,y,z+dz)]
    top = [(i,j+height,k) for i,j,k in base]
    panel(mat, base, tint, near)
    panel(mat, top[::-1], tint, near)
    for i in range(4):
        j = (i+1)%4
        panel(mat,[base[j],base[i],top[i],top[j]],tint,near)


def bookcase(x, z, size, bays, rows, bottom, along_z=False, near=False):
    # Use shallow returns, shelf shadows, spacers and a lit header.
    # Faces look towards -z, or towards +x along the west end wall.
    def at(a,h,d):
        return (x+d,h,z+a) if along_z else (x+a,h,z-d)

    height = bottom+.12+rows*.358
    def plane(material, a, b, low, high, d, tint=7, trim=False):
        panel(material,[at(a,low,d),at(b,low,d),at(b,high,d),at(a,high,d)],tint,near or trim)

    step = size/bays
    plane(OAK,0,size,bottom,height,.03)
    for i in range(bays):
        l, r = step*i, step*(i+1)
        for j in range(rows):
            low = bottom+.095+j*.358
            plane(BOOKS,l+.021,r-.021,low,low+.32,.082,7-(i*23+j*17)%3,True)
            if i==0:
                panel(OAK,[at(0,low,.03),at(size,low,.03),
                           at(size,low,.155),at(0,low,.155)],6,True)
                plane(OAK,0,size,low-.033,low,.155,7,True)
    for i in range(bays+1):
        a = i*step
        plane(OAK,a-.022,a+.022,bottom,height,.16,7,0<i<bays)
        for d in (-.022,.022):
            panel(OAK,[at(a+d,bottom,.03),at(a+d,bottom,.16),
                       at(a+d,height,.16),at(a+d,height,.03)],6,True)
    plane(OAK,0,size,height-.09,height,.16)
    plane(SILK,.03,size-.03,height-.102,height-.072,.17,5,True)


def forecourt():
    # Chamfer the corner inside the existing 38 m support radius.
    p, q = -16.1, -12.35
    tiles(PAVING,-7.8,32.8,p,q,floor,14,1)
    panel(PAVING,[(32.8,floor,q),(35.2,floor,q),(35.2,floor,-13.91),
                  (32.8,floor,p)])
    face(STONE,32.8,-7.8,-1.25,floor,p)
    side(STONE,-7.8,p,q,-1.25,floor)
    side(STONE,35.2,q,-13.91,-1.25,floor)
    panel(STONE,[(35.2,-1.25,-13.91),(32.8,-1.25,p),
                 (32.8,floor,p),(35.2,floor,-13.91)])
    platforms.append(dict(pts=[[-7.8,p],[32.8,p],[35.2,-13.91],[35.2,q],[-7.8,q]],
                          slope=[floor,0,0,0,0]))

    # Return walls and floating soffit of the steel porch. The two inclined
    # blades share a continuous low stone return with the end post.
    box(STEEL,-2.39,10.81,4.24,4.79,-15.16,-12.31)
    wall(-2.39,10.81,-15.16,-12.31,4.79,4.07)
    for l,r in [(.46,1.29),(9.38,10.8)]:
        box(STEEL,l,r,floor,4.25,-15.11,-12.34)
        wall(l,r,-15.11,-12.34,4.26)
        for i in range(4):
            face(CHROME,l+.04,r-.04,1.47+i*.72,1.484+i*.72,-15.119,3,True)
    for z in (-14.89,-12.80):
        slopebar(IRON,(-1.93,floor,z),(.48,4.21,z),.29,.27)
        for i in range(2):
            x = -1.61+i*1.2
            wall(round(x-.49,3),round(x+.49,3),z-.17,z+.17,2.83+1.47*i,1.02+1.48*i)
    for x in (2.05,4.23,6.48,8.65):
        cap(CEILING,x-.93,x+.93,4.23,-12.62,-15.02)
        for z in (-13.04,-14.74):
            cap(SILK,x-.34,x+.34,4.212,z+.035,z-.035,6,True)
    box(IRON,-2.43,10.87,4.78,4.88,-15.2,-15.01,7,True)
    for x in [1.38,2.91,5.31,5.65,8.05,9.32]:
        box(IRON,x-.056,x+.056,floor,4.245,-12.58,-12.375)
        face(CHROME,x+.024,x-.025,floor,3.55,-12.59,5,True)
    # Fixed sidelights and the two open passages share a continuous transom.
    for a,b in [(1.21,2.91),(5.31,5.65),(8.05,9.45)]:
        face(DOOR,b,a,floor,3.51,-12.526)
        wall(a-.084,b+.084,-12.833,-12.32,3.6)
        for y in (floor,3.49):
            box(IRON,a,b,y,y+.07,-12.56,-12.4,6,True)
    wall(1.14,9.52,-12.72,-12.04,ceiling,3.39)
    for i in range(6):
        face(BLUE,1.23+1.37*(i+1),1.23+1.37*i,3.51,4.3,-12.51,6)
    box(IRON,1.26,9.46,3.44,3.57,-12.636,-12.37)
    for x,s in [(2.88,-1),(8.07,1)]:
        # Leaves parked against the fixed glass.
        face(DOOR,x+s*1.14,x,1,3.44,-12.675,6,True)
        for t in [x,x+s*1.14]:
            box(STEEL,t-.026,t+.026,.99,3.44,-12.71,-12.65,7,True)
        k=x+s*.14
        box(CHROME,k-.022,k+.022,1.62,2.37,-12.81,-12.761,7,True)
        for h in (1.64,2.32):
            box(CHROME,k-.018,k+.018,h,h+.035,-12.78,-12.65,5,True)
    for x in (4.1,6.85):
        for j in range(6):
            a=x-.9+.3*j
            cap(YELLOW,a,a+.292,.908,-13.43,-13.16,7,True)
            for k in range(3):
                c=a+.045+k*.09
                cap(CHROME,c,c+.052,.914,-13.36,-13.31,5,True)
        cap(STEEL,x-1.12,x+1.12,.909,-12.85,-12.23,5,True)


def shell():
    # Retain the garden wing and stairs at its junction. The former full
    # building box is now split around the occupied lower two floors.
    solids.extend([
        dict(pts=[[-7.8,-12.4],[-24.3,11.6],[-12.5,20.3],[.8,1.1]],h=17.9),
        [1,6.6,1,4.6,2.7],
        dict(pts=[[-7.8,-12.4],[1.26,-12.46],[1.26,1.09],[.8,1.1]],h=17.9),
        dict(pts=[[1.22,-12.44],[35.2,-12.6],[35.2,.9],[1.22,1.1]],h=17.9,low=ceiling),
    ])
    wall(9.36,35.22,-12.69,-12.02,8.5)
    wall(34.72,35.22,-12.69,.95,8.5)
    wall(1.19,35,.36,1.1,8.5)
    # Light timber floor under the two-storey reading room. Its platform
    # stays continuous below the gallery, which has a separate support.
    tiles(PLANK,1.18,34.89,-12.35,.61,floor,8,4)
    platforms.append(dict(pts=[[1.18,-12.35],[34.89,-12.35],[34.89,.61],[1.18,.61]],
                          slope=[floor,0,0,0,0]))
    side(PLASTER,1.254,.5,-12.4,floor,ceiling)
    face(PLASTER,34.94,1.22,floor,ceiling,.49)
    face(PLASTER,9.35,34.89,floor,ceiling,-12.16)
    side(PLASTER,34.81,-12.42,.53,floor,ceiling)
    face(PLASTER,1.2,9.45,3.55,ceiling,-12.146)
    for a,b,n,z in [(1.27,9.45,5,-12.123),(21.13,34.8,9,-12.123)]:
        for i in range(n):
            x=a+(b-a)*i/n
            for h in [4.58,6.46]+([1.21,2.89] if a>10 else []):
                end=x+(b-a)/n-.039
                top=h+(1.82 if h>4 else 1.63)
                if a>10 and (h>1.5 or i%3):
                    # Roller shades on the inner face. The unchanged outer
                    # curtain wall reflects sky above a dark sill.
                    sill=h+.12+.07*((i+int(2*h))%4)
                    face(BLIND,x,end,sill,top,z,7-i%2)
                    face(BLUE,x,end,h,sill,z,5)
                else:
                    face(BLUE,x,end,h,top,z)
            box(IRON,x-.021,x+.014,4.55 if a<10 else 1.2,8.31,z-.008,z+.041,6,True)
    for y in (2.86,4.54,6.42):
        face(IRON,21.09,34.79,y,y+.13,-12.095)
    # Reading rail against the far window.
    for i in range(8):
        x=13.2+2.42*i
        face(BLUE,x+2.31,x,1.38,3.82,.439,6)
        face(BLUE,x+2.31,x,5.04,8,.439,7)
    for i in range(6):
        a=-11.96+1.99*i
        side(BLUE,34.767,a,a+1.92,1.21,4.04)
        side(BLUE,34.767,a,a+1.92,4.91,8.18)
    tiles(CEILING,1.19,34.9,.59,-12.37,ceiling,13,5)
    box(PLASTER,16.74,34.84,4.075,deck,-5.08,.5)
    wall(16.74,34.84,-5.08,.5,deck,4.075)
    floor_at(16.74,34.84,-5.08,.5,deck)
    tiles(PLANK,16.82,34.81,-5.065,.44,deck+.008,5,2)
    face(YELLOW,34.8,19,4.17,4.52,-5.09,7)
    tiles(SOFFIT,16.8,34.81,.42,-5.04,4.065,7,2,True)
    for x in (24.92,32.29):
        box(PLASTER,x-.215,x+.215,floor,ceiling,-4.99,-4.54)
        wall(x-.215,x+.215,-4.99,-4.54,ceiling)


def rail(a, b, n):
    # A continuous black top rail is part of the distance mesh. Flat slats
    # keep the close mesh economical even in the tall double-height hall.
    x,y,z = a
    u,v,w = b
    slopebar(IRON, (x,y+.99,z), (u,v+.99,w), .062, .073)
    for i in range(n+1):
        t=i/n
        p,q,d = x+(u-x)*t,y+(v-y)*t,z+(w-z)*t
        s = .022 if i%4==0 else .011
        detail = i%8!=0 and i!=n
        if x==u:
            side(IRON,p,d-s,d+s,q-.11,q+1,7,detail)
        else:
            face(IRON,p-s,p+s,q-.11,q+1,d,7,detail)


def stairs():
    # First climb west along the window, then turn left at the tall stacks.
    # The tread polygons, 170 mm nosings and the quantised support planes
    # use a common rise, run and landing. A chair bank closes the other side.
    for i in range(count):
        x=22.8-i*run
        h=floor+rise*(i+1)
        cap(TREAD,x-run,x,h,-10.8,-8.6)
        side(TREAD,x,-8.6,-10.8,h-rise,h,5)
        face(PLASTER,x-run,x,floor,h,-8.6)
        cap(CHROME,x-.021,x-.001,h+.004,-10.8,-8.6,5,True)
        z=-8.6+i*run
        h=turn+rise*(i+1)
        cap(TREAD,17.04,19.28,h,z,z+run)
        face(TREAD,19.28,17.04,h-rise,h,z,5)
        side(PLASTER,19.28,z+run,z,floor,h)
        cap(CHROME,17.04,19.28,h+.004,z,z+.02,5,True)
    cap(TREAD,17.04,19.28,turn,-10.8,-8.6)
    floor_at(17.04,19.28,-10.8,-8.6,turn)
    platforms.extend([
        dict(pts=[[19.28,-10.8],[22.8,-10.8],[22.8,-8.6],[19.28,-8.6]],
             slope=[round(floor+rise,2),0,0,-rise/run,-22.8,rise]),
        dict(pts=[[17.04,-8.6],[19.28,-8.6],[19.28,-5.08],[17.04,-5.08]],
             slope=[round(turn+rise,2),rise/run,8.6,0,0,rise]),
    ])
    rail((22.76,floor+.11,-8.62),(19.26,turn+.11,-8.62),23)
    rail((19.26,turn+.11,-8.62),(19.26,deck+.11,-5.03),23)
    wall(19.195,22.81,-8.69,-8.54,3.98)
    wall(19.18,19.35,-8.67,-5.04,5.88)
    rail((19.26,deck,-5.03),(34.79,deck,-5.03),94)
    rail((16.85,deck,-5.03),(16.85,deck,.48),33)
    wall(19.18,34.84,-5.11,-4.96,5.74,4.56)
    wall(16.74,16.95,-5.12,.5,5.74,4.02)
    # Timber steps with cushions, inside the stair's window-side boundary.
    for i in range(6):
        x=22.84-.89*i
        h=floor+rise*(1+2*i)
        box(WALNUT,x-.89,x,floor,h,-12.2,-10.8)
        cap(OAK,x-.89,x,h+.012,-12.2,-10.8,5,True)
        if i%2==0:
            box(RED if i==2 else STONE,x-.74,x-.19,h+.015,h+.087,-11.69,-11.04,6,True)
    box(WALNUT,17.02,17.50,floor,turn,-12.2,-10.8)
    wall(17.01,22.88,-12.2,-10.77,3.04)
    # Hall-side steps sit against a tall wall of books, visible from the
    # upper gallery, from the stair and from the first reading alcove.
    box(PLASTER,16.55,16.85,floor,ceiling,-12.32,-5.09)
    wall(16.43,17.07,-12.27,-4.98,ceiling)
    bookcase(16.855,-12.17,7.02,7,14,2.75,True)
    side(STONE,16.53,-12.3,-5.18,1.12,ceiling,5)
    box(OAK,22.39,23.02,floor,3.83,-7.41,-5.83)
    wall(22.39,23.17,-7.41,-5.82,3.83)
    bookcase(23.005,-7.38,1.5,2,7,floor,True)
    # A shelf's top light sits above the last run of books.
    cap(SILK,22.34,23.14,3.838,-7.47,-5.81,6,True)


def reading_room():
    # Pale uprights, warm book spines and a low plinth in the lobby.
    bookcase(1.25,-11.89,7.31,8,8,floor,True)
    wall(1.22,1.46,-11.92,-4.57,3.91)
    bookcase(1.73,.41,9.47,10,9,floor)
    wall(1.69,11.22,.22,.51,4.28)
    # Open ends leave the circulation spine and both exits clear.
    box(OAK,10.52,12.84,floor,3.23,-7.78,-7.25)
    bookcase(10.52,-7.775,2.32,3,6,floor)
    wall(10.5,12.86,-7.96,-7.23,3.27)
    cap(SILK,10.47,12.89,3.253,-7.92,-7.19,5,True)
    # At the upper window a long bench leaves a view across the hall.
    box(WALNUT,25.78,31.6,deck,5.03,-.44,.38)
    wall(25.78,31.6,-.44,.38,5.23,deck-.03)
    for i in range(6):
        x=25.89+i*.95
        box(RED if i%3==1 else STONE,x,x+.86,5.032,5.118,-.43,.27,7,True)
    bookcase(17.11,.41,6.77,7,8,deck)
    wall(17.04,23.92,.2,.5,7.66,4.59)
    planter(2.41,-3.86)
    planter(15.73,-5.67)
    planter(26.09,-5.8)
    reading_table(27.31,-10.38,floor,4.23,3)
    reading_table(9.06,-4.96,floor,3.28,2)
    # Opaque fabric shades and their suspended stems are close details.
    for i,(x,z) in enumerate([(26.1,-6.8),(27.3,-7.72),(27,-9.12),
                              (25.2,-8.33),(28.8,-8.51),(28.5,-6.94),
                              (5.6,-6.6),(4.45,-7.24),(6.48,-7.48)]):
        low=5.94+.46*math.sin(i*2.7)
        height=.48+.19*math.sin(i*1.43)
        radius=.31+.053*math.sin(i*3.6)
        for k in range(10):
            x0,z0=x+radius*math.cos(k*math.pi/5), z+radius*math.sin(k*math.pi/5)
            x1,z1=x+radius*math.cos((k+1)*math.pi/5), z+radius*math.sin((k+1)*math.pi/5)
            panel(SILK,[(x0,low,z0),(x1,low,z1),(x1,low+height,z1),(x0,low+height,z0)],7-i%2,True)
            panel(SILK,[(x,low,z),(x0,low,z0),(x1,low,z1)],7,True)
            panel(SILK,[(x,low+height,z),(x0,low+height,z0),(x1,low+height,z1)],5,True)
        face(IRON,x-.014,x+.014,low+height,ceiling,z,7,True)
        side(IRON,x,z-.014,z+.014,low+height,ceiling,7,True)
    # The camera may rise into the pendant group while panning upstairs.
    views.extend([[24.78,29.21,-9.56,-6.33,5.4,7.21],
                  [3.98,6.89,-7.83,-6.21,5.4,7.21]])


def planter(x,z):
    # Low ceramic planters under palm-like leaves beside the books.
    for i in range(9):
        a,b = ((i+j)*2*math.pi/9 for j in (0,1))
        def pt(a,h,r):
            return (x+r*math.cos(a),h,z+r*math.sin(a))
        panel(STONE,[pt(a,floor,.24),pt(b,floor,.24),
                     pt(b,1.5,.33),pt(a,1.5,.33)],6+i%2)
        panel(WALNUT,[(x,1.49,z),pt(a,1.5,.33),pt(b,1.5,.33)],4)
    # Narrow folded fronds. The tip drops beyond the crest of the stem.
    for i in range(9):
        a = i*2.4
        h = 2.16+.47*math.sin(2.2+i*1.2)
        radius = .67-.16*(h-2.2)
        def rib(t,s=0):
            r = .025+radius*t
            y = 1.46+(h-1.46)*t+.39*math.sin(t*math.pi)
            return x+r*math.cos(a)-s*math.sin(a),y-2*s*s,z+r*math.sin(a)+s*math.cos(a)
        for j in range(3):
            p,q = (j/3,(j+1)/3)
            panel(LEAF,[rib(p,-.015),rib(q,-.012),rib(q,.012),rib(p,.015)],6,i>1)
        for j in range(4):
            t = .27+j*.16
            width = .14-.017*j
            for sign in [-1,1]:
                panel(LEAF,[rib(t),rib(t+.11),rib(t+.22,width*sign)],6-j%2,i>1 or j%2!=0)
    wall(round(x-.33,2),round(x+.33,2),round(z-.33,2),round(z+.33,2),2.46)


def reading_table(x,z,h,width,seats):
    # Grouped tables, black reader's chairs and the warm desk lamp. Keep
    # one unobstructed route on each side of the occupied furniture.
    box(OAK,x,x+width,h+.72,h+.79,z-.49,z+.49)
    for post in (x+.14,x+width-.14):
        box(IRON,post-.032,post+.032,h,h+.73,z-.42,z+.42)
    for i in range(seats):
        cx=x+width*(i+.5)/seats
        for side in [-1,1]:
            a=z+.78*side
            box(WALNUT,cx-.24,cx+.24,h+.43,h+.47,a-.21,a+.21,7,True)
            back=a+.19*side
            box(IRON,cx-.24,cx+.24,h+.46,h+.91,back-.03,back+.03,7,True)
            for leg in (cx-.2,cx+.2):
                for dz in [-.17,.17]:
                    face(IRON,leg-.016,leg+.016,h,h+.44,a+dz,6,True)
                    panel(IRON,[(leg,h,a+dz-.016),(leg,h,a+dz+.016),
                                (leg,h+.44,a+dz+.016),(leg,h+.44,a+dz-.016)],6,True)
        if i%2:
            box(RED,cx-.16,cx+.16,h+.79,h+.827,z+.09,z+.31,6,True)
            box(PLASTER,cx-.1,cx+.19,h+.827,h+.857,z+.11,z+.30,6,True)
    for i in (.2,.8):
        post=x+width*i
        box(CHROME,post-.013,post+.013,h+.79,h+1.17,z-.013,z+.013,7,True)
        box(SILK,post-.27,post+.27,h+1.17,h+1.235,z-.067,z+.067,7,True)
    wall(x,x+width,z-1,z+1,h+1.21,h-.035)


forecourt()
shell()
stairs()
reading_room()


def mesh_data(group, name):
    mesh = bpy.data.meshes.new(name)
    points, faces = [], []
    for polygon,slot,tint in group:
        if not 1 <= slot <= SOFFIT or not 0 < tint <= 7:
            raise ValueError("Unknown Kkotsim surface")
        faces.append(tuple(range(len(points),len(points)+len(polygon))))
        points.extend((x,-z,datum+y) for x,y,z in polygon)
    mesh.from_pydata(points,[],faces)
    if mesh.validate(verbose=True):
        raise ValueError("Invalid library mesh")
    mesh.update()
    bpy.context.collection.objects.link(bpy.data.objects.new(name,mesh))
    uv = mesh.uv_layers.new(name="Kkotsim")
    rows = []
    for index,(poly,(_,slot,tint)) in enumerate(zip(mesh.polygons,group)):
        nx,nz,ny = poly.normal
        for j,(s,t) in zip(poly.loop_indices,[(2,61),(61,61),(61,2),(2,2)]):
            x,z,y = mesh.vertices[mesh.loops[j].vertex_index].co
            u,v = 64*(slot%4)+s, 64*(slot//4)+t
            if slot == BOOKS:
                # Different extents, handedness, tint and book heights.
                bias = 13*index+7*poly.index**2
                left,right = bias%17, 61-(bias//5)%13
                if bias%7 in [1,3,6]:
                    left,right = right,left
                u,v = round(left+(right-left)*s/63),128+t
            if slot == BLIND:
                u,v = 2+round(s*.04),t
            elif slot == CEILING or slot == SOFFIT:
                # Two colours of ceiling share one tile of the atlas.
                u,v = 192+s,193+round(t*.462)+(32 if slot == SOFFIT else 0)
            elif slot >= STONE:
                u,v = (17,31,42,50,58)[slot-STONE]+round(s*.057),t
            uv.data[j].uv = (u/255,1-v/255)
            rows.append([x,y,-z,nx,ny,-nz,tint,u,v])
    mesh.calc_loop_triangles()
    if min(t.area for t in mesh.loop_triangles) < 1e-6:
        raise ValueError("Empty face in "+name)
    return rows,[i for t in mesh.loop_triangles for i in t.loops]


meshes = [mesh_data(group,label) for group,label in zip(groups,("Kkotsim reading hall","Close fittings"))]
target.write_text(json.dumps(dict(meshes=meshes,solids=solids,plat=platforms,viewWalls=views),separators=(",",":")))
