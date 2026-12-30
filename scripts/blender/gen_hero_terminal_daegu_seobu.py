"""대구 서부정류장 | Daegu Seobu terminal. Blender 4.3.
node scripts/gen-daegu-civic-details.mjs terminal-daegu-seobu

https://commons.wikimedia.org/wiki/File:Daegu_Seobu_terminal.jpg
The 2007 evening view shows the five Korean characters on dark blue below
five small lamps, two tall upper windows and short grille windows below.
The short-end placement is inferred from the subway approach in that view.
Esri World Imagery, 35.836714,128.557834, inspected only: retain the original
three offset red roofs, street annexes, grey projecting apron and coach lane.
No photographs are sampled into the asset. This is not a measured plan.
The public passage, door widths, lamps, seating, equipment, kerb and grades
are estimates. Commercial banners and unverified bay numbers are omitted.
사진과 항공영상은 외관 확인에만 사용했다. 통로와 출입구 위치, 마감, 차양 세부,
가구와 바닥 높이는 게임 동선을 위한 추정이다. 현재 운행 정보는 표시하지 않는다.
"""
import json
import sys
from pathlib import Path

import bpy

source, target = map(Path, sys.argv[sys.argv.index("--") + 1:])
plan = json.loads(source.read_text())
a, b = plan["axis"]
floor = plan["floor"]
groups = ([], [])
solids, platforms = [], []
bpy.ops.wm.read_factory_settings(use_empty=True)

IVORY, NAVY, GLASS, METAL, CEILING = range(1, 6)
TILE, STONE, INK, WOOD, SHEET = range(6, 11)
LIT, LIGHT, FAN, BASE, BRAILLE = range(11, 16)
RED, YELLOW, SEAT, DOTS = 16, 17, 18, 19


def panel(slot, vertices, tone=7, close=False):
    groups[close].append((vertices, slot, tone))


def face(m, l, r, lo, hi, z, tone=7, close=False):
    panel(m, [(l, lo, z), (r, lo, z), (r, hi, z), (l, hi, z)], tone, close)


def side(m, x, p, q, lo, hi, tone=7, close=False):
    panel(m, [(x, lo, p), (x, lo, q), (x, hi, q), (x, hi, p)], tone, close)


def cap(m, l, r, y, p, q, tone=7, close=False):
    panel(m, [(l, y, q), (r, y, q), (r, y, p), (l, y, p)], tone, close)


def box(m, l, r, lo, hi, p, q, tone=7, close=False):
    assert r > l and q > p and hi > lo
    face(m, l, r, lo, hi, q, tone, close)
    face(m, r, l, lo, hi, p, tone, close)
    side(m, l, p, q, lo, hi, tone, close)
    side(m, r, q, p, lo, hi, tone, close)
    cap(m, l, r, hi, p, q, tone, close)
    cap(m, l, r, lo, q, p, tone, close)


def barrier(l, r, p, q, top, low=None):
    solids.append([l, r, p, q, top, low])


def deck(l, r, p, q):
    platforms.append(dict(pts=[(l,p), (r,p), (r,q), (l,q)], h=floor))


def narrow_end():
    x, (p, q) = plan["first"], plan["ends"]
    side(IVORY, x, p, q, -2, plan["upper"])
    side(BASE, x-.04, p, q, -2, .84)
    box(RED, x-.39, x+.1, 3.75, 3.92, p-.18, q+.18)
    box(IVORY, x-.33, x+.1, 3.58, 3.75, p-.17, q+.17)
    for m, centres, lo, hi, half, bars in [
            (GLASS, [-1.2, 2.6], 4.29, 7.12, .87, 2),
            (LIT, [-3.04, .70, 4.44], 1.23, 2.47, 1.44, 4)]:
        for v in centres:
            side(m, x-.036, v-half, v+half, lo, hi, 6)
            for z in [v-half, v+half]:
                box(IVORY, x-.21, x, lo-.12, hi+.13, z-.07, z+.07, 6, True)
            box(METAL, x-.26, x, lo-.12, lo, v-half-.12, v+half+.12, 6, True)
            for i in range(1, bars):
                z = v-half+i*2*half/bars
                side(INK, x-.07, z-.039, z+.039, lo, hi, 7, True)
            y = hi-(.62 if bars == 2 else .33)
            side(INK, x-.086, v-half, v+half, y-.042, y+.042, 7, True)
            if bars == 2:
                side(INK, x-.047, v-half, v+half, y+.04, hi, 5, True)
            else:
                side(METAL, x-.092, v-half, v+half, lo+.36, lo+.4, 6, True)
    # Printed board and slim metal return, the repository draws its own letters.
    box(INK, x-.39, x-.17, 7.46, 9.68, p-.07, q+.07)
    side(NAVY, x-.416, p, q, 7.52, 9.62)
    for y in [7.46, 9.62]:
        side(METAL, x-.423, p-.08, q+.08, y, y+.056, 6, True)
    # A thin back plate and folded aluminium sides support the raised frame.
    for z in [p-.07, q+.07]:
        box(METAL, x-.437, x-.17, 7.46, 9.67, z-.032, z+.032, 6, True)
    for z in (p+.48, p+3.64, q-3.64, q-.48):
        box(INK, x-.24, x-.16, 7.59, 9.61, z-.056, z+.056, 6, True)
        panel(METAL, [(x-.17,8.93,z), (x+1.69,8.58,z),
                      (x+1.69,8.5,z), (x-.17,8.83,z)], 6, True)
    for i in range(5):
        v = p+(i+.5)*(q-p)/5
        box(INK, x-.998, x-.21, 9.72, 9.79, v-.04, v+.04, 6, True)
        box(INK, x-.37, x-.28, 9.49, 9.78, v-.05, v+.05, 6, True)
        box(METAL, x-1.13, x-.77, 9.69, 9.91, v-.22, v+.22, 7, True)
        panel(LIGHT, [(x-1.09,9.675,v-.19), (x-1.09,9.675,v+.19),
                      (x-.78,9.56,v+.19), (x-.78,9.56,v-.19)], 7, True)
    barrier(x-.49, x+.03, p-.1, q+.1, 9.75, 7.39)


def front_and_rear(z, direction):
    l, r = plan["entry"]
    h = 3.90 if direction == 1 else 3
    inside = z-direction*.31
    z0, z1 = sorted((inside, z))
    barrier(-6.6, l, z0, z1, h)
    barrier(r, 3, z0, z1+.192 if direction == 1 else z1, h)
    barrier(l, r, z0, z1, h, 2.61)
    for start, end, n in [(-6.6, l, 1), (r, 3, 3)]:
        for i in range(n):
            u = start+i*(end-start)/n
            v = start+(i+1)*(end-start)/n
            face(LIT if i != 2 else GLASS, u, v, floor, 2.66, (z+inside)*.5, 6+i%2)
            for depth in (z, inside):
                face(METAL, u, v, floor, .34, depth, 6)
                face(IVORY, u, v, 1.12, 1.18, depth, 6, True)
                face(INK, u, v, 2.32, 2.38, depth, 6, True)
            for x in [u, v]:
                if x == u and i > 0:
                    continue
                box(METAL, x-.05, x+.05, floor, 2.68, z0, z1, 6)
            # Recessed door pockets either side of a 3.3 m clear opening.
            if u == r or v == l:
                x = (l-.18 if v == l else r+.18)
                for depth in (z-.05, z+.05):
                    face(INK, x-.032, x+.032, .91, 1.56, depth, 7, True)
                box(METAL, x-.025, x+.025, .87, 1.59, z-.088, z+.088, 7, True)
    # Return panels below the header and the recessed runner for the open door.
    for x, d in [(l,-1), (r,1)]:
        outer = x+.038*d
        side(INK,outer,z0,z1,floor,2.63,6,True)
        side(METAL,outer-.012*d,z0+.055,z1-.055,floor,2.63,6,True)
    for depth in (z, inside):
        face(INK, -6.6, 3, 2.63, h, depth)
        face(METAL, -6.6, 3, 2.61, 2.73, depth+direction*.014, 6, True)
        if direction == 1:
            for i in range(6):
                u = -6.55+i*1.59
                face(LIT if i==1 else GLASS, u, u+1.5, 2.81, 3.63, depth+.028, 5+i%3, True)
    if direction == 1:
        # Inset strips and a thickened right corner leave an actual daytime
        # shadow across the outer pane. No second doorway in this glazing.
        box(BASE, 2.74, 2.99, floor, 3.35, 14.17, 14.39, 6)
        face(IVORY, 2.78, 2.96, .46, 3.34, 14.406, 7, True)
        box(METAL, r+.056, 2.76, .34, .417, 14.14, 14.31, 5, True)
        box(BASE, r+.066, 2.76, 2.56, 2.69, 14.164, 14.397, 5, True)
        box(INK, r+.093, 2.75, 2.52, 2.56, 14.173, 14.359, 4, True)
        box(METAL, -5.06, -1.74, floor-.024, floor+.005, 14.06, 14.151, 6, True)
    cap(METAL, -6.6, 3, 2.62, z1, z0, 6)
    cap(LIGHT, l+.11, r-.11, 2.60, z1-.06, z0+.06, 7, True)


def corridor():
    for start, stop, top in [(-6.4,6.2,3.84), (6.2,14.2,3.9)]:
        side(IVORY, -6.6, start, stop, -2, top)
        if start < 6.2:
            side(IVORY, 3, stop, start, -2, top)
        else:
            side(IVORY, 3, 14.2, 14, -2, top)
    barrier(-6.6, -6.31, 6.2, 14.2, 4.4)
    barrier(2.71, 3, 6.2, 14.2, 4.4)
    barrier(-6.6, 3, 6.2, 14.2, 4.4, 3.16)
    barrier(-6.6, 3, -6.4, 6.2, 9, 3.16)
    for l, r in [(-6.6, -6.31), (2.71, 3)]:
        for z in [6.21,14.2]:
            face(IVORY, l, r, -2, 3.9, z)
    side(BASE, -6.624, 6.17, 14.2, -2, .72)
    for z in [7.1, 9.47, 11.84]:
        side(GLASS, -6.646, z, z+1.51, 1.61, 2.74, 5)
        box(METAL, -6.81, -6.63, 1.53, 1.61, z-.07, z+1.58, 5, True)
        side(METAL, -6.67, z+.725, z+.785, 1.61, 2.74, 7, True)
    # Both sides have reveals and a dark skirting board.
    for x, sign in [(-6.31,1), (2.71,-1)]:
        side(IVORY, x, 14.15, -6.33, floor, 3.48, 6)
        side(BASE, x+sign*.016, 14.15, -6.33, floor, .34)
        side(WOOD, x+sign*.016, 14.15, -6.33, .35, 1.05, 6, True)
        side(INK, x+sign*.026, 14.15, -6.33, 1.04, 1.098, 6, True)
    # Interior reveals corresponding to the three west grille windows.
    for z in (7.1, 9.47, 11.84):
        side(GLASS, -6.296, z+1.51, z, 1.61, 2.74, 7, True)
        box(IVORY,-6.31,-6.2,1.52,1.61,z-.07,z+1.58,7,True)
        side(METAL,-6.272,z+.79,z+.72,1.61,2.74,6,True)
        for s in [z-.061,z+1.51]:
            box(BASE,-6.31,-6.237,1.59,2.76,s,s+.061,7,True)
    for i in range(5):
        z = -6.4+i*4.12
        for l,r in [(-6.4,-1.85),(-1.85,2.76)]:
            cap(TILE, l, r, floor, z, z+4.12, 7-i%2)
            cap(CEILING, l, r, 3.42, z+4.12, z)
        box(BASE, -6.33, 2.73, 3.17, 3.47, z+.03, z+.24, 7, True)
        box(IVORY,-6.36,-6.236,floor,3.22,z+.03,z+.24,6,True)
        side(BASE,-6.219,z+.24,z+.03,.154,.49,6,True)
        for x in (-4.7,-2.28,1.34):
            box(METAL, x-.14, x+.14, 3.344, 3.42, z+.78, z+3.33, 5, True)
            cap(LIGHT, x-.087, x+.087, 3.333, z+3.28, z+.83, 7, True)
        cap(BRAILLE, -3.55, -3.25, floor+.011, z, z+4.12, 7, True)
    deck(-6.6, 3, -6.4, 14.2)
    front_and_rear(14.2, 1)
    front_and_rear(-6.4, -1)
    # Recessed counter against the solid side. No text or branding.
    barrier(1.31, 2.78, -.67, 5.77, 3.19)
    box(WOOD, 1.49, 2.74, floor, 1.11, -.62, 5.72)
    box(BASE, 1.31, 2.77, 1.11, 1.21, -.66, 5.76)
    box(INK, 1.54, 2.77, 2.55, 3.32, -.66, 5.76)
    for i in range(3):
        z = -.62+i*2.11
        side(LIT, 1.73, z, z+2.11, 1.18, 2.61, 5+i)
        side(METAL, 1.51, z, z+2.12, 2.61, 2.71, 6, True)
        box(METAL, 1.61, 1.75, 1.21, 2.6, z-.05, z+.05, 6, True)
        # Low metal sill with a counter recess, dark transaction tray
        # and two panes divided by the pass-through opening.
        box(METAL, 1.304, 1.77, 1.20, 1.232, z+.21, z+1.91, 6, True)
        cap(INK,1.361,1.69,1.241,z+.757,z+1.369,7,True)
        for offset in (.709,1.37):
            box(METAL,1.344,1.76,1.22,1.27,z+offset,z+offset+.048,7,True)
        side(INK,1.71,z+.69,z+1.42,1.224,1.45,6,True)
        box(METAL,1.626,1.72,1.45,1.489,z+.69,z+1.42,6,True)
        for offset in (.16,1.94):
            side(METAL,1.689,z+offset,z+offset+.036,1.226,2.51,6,True)
        side(INK,1.477,z+.06,z+2.04,.31,1.03,5,True)
        side(WOOD,1.466,z+.131,z+1.96,.371,.96,7,True)
        side(METAL,1.298,z,z+2.054,1.118,1.163,5,True)
        side(BASE,1.527,z+.055,z+2.038,2.68,3.13,4,True)
        side(LIGHT,1.517,z+.055,z+2.038,2.715,2.769,4,True)
        cap(LIGHT, 1.54, 1.64, 2.534, z, z+2.05, 6, True)
    for z in (-.62,5.72):
        face(IVORY, 1.54, 2.76, 1.15, 2.57, z)
    # Seating set back from both sight lines to the platforms.
    for z in [-4.91, 7.48]:
        barrier(1.84,2.72,z,z+3.41,1.21)
        box(INK, 2.09, 2.23, .34, .54, z, z+3.41)
        for i in range(5):
            p=z+.04+i*.68
            box(SEAT,1.86,2.55,.52,.62,p,p+.60,6+i%2,True)
            panel(SEAT,[(2.44,.6,p), (2.44,.6,p+.6), (2.58,1.19,p+.6), (2.58,1.19,p)],6,True)
        for x in (z+.31,z+3.08):
            box(METAL,2.07,2.26,floor,.49,x-.046,x+.046,5,True)


def entrance():
    # Low projecting sheet roof, tapered brackets, two downlights at the seam.
    barrier(-6.65, 3.02, 14.19, 15.64, 3.93, 3.01)
    box(IVORY, -6.65, 3.02, 3.29, 3.59, 14.18, 15.62)
    box(RED, -6.72, 3.07, 3.54, 3.79, 15.47, 15.69)
    face(METAL, -6.69, 3.05, 3.69, 3.74, 15.71, 7, True)
    for u in [-6.33, -1.52, 2.63]:
        for x in (u-.08, u+.08):
            panel(METAL, [(x,3.01,14.2), (x,3.25,15.5), (x,3.3,15.5), (x,3.3,14.2)], 5, True)
        panel(METAL, [(u-.08,3.01,14.2), (u+.08,3.01,14.2),
                      (u+.08,3.25,15.5), (u-.08,3.25,15.5)], 6, True)
    for u in (-6.63,-1.8):
        cap(CEILING, u, u+4.82, 3.27, 15.62, 14.2, 7, True)
        for x in (u+.6, u+2.76):
            cap(LIGHT, x, x+1.36, 3.25, 15.04, 14.89, 7, True)
    # The 10 m terrain triangle changes across the width of the ramp. Two
    # shallow planes share the same longitudinal grade and meet that edge
    # with a 7 mm dressed return. Heights are relative, not survey levels.
    toe = 17.7
    profile = [(-6.57, -.010), (-1.581, -.055), (-.23, -.049)]
    grade = -.078
    for (l,left), (r,right) in zip(profile, profile[1:]):
        cross = (right-left)/(r-l)

        def lip(u):
            return left+(u-l)*cross

        def start(u):
            return toe+(floor-lip(u))/grade

        def ramp(u,v):
            return lip(u)+(v-toe)*grade

        p,q = start(l),start(r)
        platforms.append(dict(pts=[(l,14.2),(r,14.2),(r,q),(l,p)],h=floor))
        platforms.append(dict(pts=[(l,p),(r,q),(r,toe),(l,toe)],h=left,
                              grade=grade,start=toe,cross=cross,u=l))
        panel(STONE,[(l,floor,p),(r,floor,q),(r,floor,14.2),(l,floor,14.2)])
        panel(STONE,[(l,left,toe),(r,right,toe),(r,floor,q),(l,floor,p)])
        panel(BASE,[(l,-.18,toe),(r,-.18,toe),(r,right,toe),(l,left,toe)])
        x = l if l < -3 else r
        side(BASE,x,14.2,start(x),-.18,floor)
        panel(BASE,[(x,-.18,start(x)),(x,-.18,toe),
                    (x,lip(x),toe),(x,floor,start(x))])
        # The ribs and the dot tile have their own closed returns. Their
        # direction continues through the hall without a gap at the slope.
        if l < -3:
            def strip(k,x0,x1,a0,a1,b0,b1,flat=False):
                y0,y1 = (floor,floor) if flat else (ramp(x0,a0),ramp(x1,a1))
                h0,h1 = (floor,floor) if flat else (ramp(x0,b0),ramp(x1,b1))
                panel(k,[(x0,h0+.011,b0),(x1,h1+.011,b1),
                         (x1,y1+.011,a1),(x0,y0+.011,a0)],7,True)
                for u,v,y,h,t in [(x0,a0,y0,h0,b0),(x1,a1,y1,h1,b1)]:
                    panel(YELLOW,[(u,h-.02,t),(u,h+.011,t),
                                  (u,y+.011,v),(u,y-.02,v)],7,True)
                if k == DOTS:
                    for v,y,h in [(a0,y0,y1),(b0,h0,h1)]:
                        panel(YELLOW,[(x0,y-.02,v),(x1,h-.02,v),
                                      (x1,h+.011,v),(x0,y+.011,v)],7,True)

            left_start,right_start = start(-3.55),start(-3.25)
            strip(BRAILLE,-3.55,-3.25,14.2,14.2,left_start,right_start,True)
            strip(BRAILLE,-3.55,-3.25,left_start,right_start,toe-.54,toe-.54)
            strip(DOTS,-3.79,-3.01,toe-.54,toe-.54,toe,toe)
        spans = [(l+.21,-3.79),(-3.02,r)] if l < -3 else [(l,r-.21)]
        for a0,a1 in spans:
            for i in range(3):
                v = 15.97+.1*i
                panel(METAL, [(u,ramp(u,t)+.008,t) for u,t in
                              [(a0,v+.033),(a1,v+.033),(a1,v),(a0,v)]],4,True)
    face(BASE, -.23, 3, -.22, floor, 14.207)


def apron():
    v=plan["edge"]
    deck(-13,11,v,-5)
    for i,u in enumerate(plan["columns"]):
        l,r=round(u-2.4,2),round(u+2.4,2)
        mid=v+1.1
        pts=[(l,v),(r,v),(r,v-2.3)]
        platforms.append(dict(pts=pts,h=floor))
        panel(STONE,[(x,floor,z) for x,z in pts])
        panel(YELLOW,[(l,-.4,v),(l,floor,v),(r,floor,v-2.3),(r,-.4,v-2.3)])
        side(BASE,r,v,v-2.3,-.4,floor)
        cap(STONE,l,r,floor,v,-9.3,6+i%2)
        cap(STONE,l,r,floor,-9.3,-6.4,6+i%2)
        panel(YELLOW,[(l,floor+.015,v),(r,floor+.015,v-2.3),
                      (r,floor+.015,v-2.13),(l,floor+.015,v+.17)],7,True)
        cap(YELLOW,l,r,floor+.012,v+.24,v+.31,7,True)
        cap(BRAILLE,l,r,floor+.012,-10.78,-10.49,7,True)
        barrier(u-.27,u+.27,mid-.27,mid+.27,4.35)
        # Round shaft remains the original lathed profile. Bearing block,
        # cantilever haunch and paired steel rafters share its axis.
        box(METAL,u-.285,u+.285,3.81,4.03,mid-.285,mid+.285,5,True)
        for x in (u-.08,u+.08):
            panel(IVORY,[(x,3.79,mid),(x,4.18,-6.36),(x,4.32,-6.36),(x,4.32,mid)],6,True)
            panel(IVORY,[(x,3.79,mid),(x,4.18,-14.36),(x,4.32,-14.36),(x,4.32,mid)],6,True)
        for z in (-6.36,-14.36):
            panel(METAL,[(u-.08,3.79,mid),(u+.08,3.79,mid),
                         (u+.08,4.18,z),(u-.08,4.18,z)],6,True)
        box(METAL,u-.13,u+.13,4.18,4.35,-14.36,-6.36,5,True)
        cap(SHEET,l,r,4.34,-6.4,-14.36,6,True)
        cap(SHEET,l,r,4.647,-14.32,-6.3,5+i%3,True)
        for z in (-8.17,-12.62):
            box(INK,l+.41,u-.36,4.124,4.34,z,z+.19,7,True)
            cap(LIGHT,l+.44,u-.39,4.11,z+.165,z+.025,7,True)
            box(INK,u+.36,r-.41,4.124,4.34,z,z+.19,7,True)
            cap(LIGHT,u+.39,r-.44,4.11,z+.165,z+.025,7,True)
    cap(STONE,-13,-9,floor,-6.4,-5)
    barrier(-13.7,11.7,-14.55,-5.5,4.85,3.77)
    for u in (-13,11):
        side(BASE,u,v,-5,-.4,floor)
    cap(BRAILLE,-3.55,-3.25,floor+.011,-10.48,-6.4,7,True)
    cap(DOTS,-3.72,-3.08,floor+.019,-10.84,-10.37,7,True)
    # Seats pulled up to the wall. Keep a continuous cross-aisle behind
    # the columns instead of modelling boards that float above the grade.
    for l in [-12.26,3.39,7.09]:
        r=l+2.58
        p=-7.62
        barrier(l,r,p,p+.74,1.21)
        box(SEAT,l,r,.53,.625,p,p+.65,6)
        box(SEAT,l,r,.62,1.2,p+.59,p+.74,6)
        for u in (l+.12,r-.12):
            box(METAL,u-.052,u+.052,floor,.53,p+.07,p+.54,5,True)
        for u in (l+.86,l+1.72):
            box(INK,u-.03,u+.03,.61,.77,p+.04,p+.58,7,True)


def equipment():
    # Shallow roof equipment, a rainwater collector on the three hipped
    # volumes, and folded sheet flashing at the annex. Sizes inferred.
    for l,r,p,q in [(-31,-9,-5,6.4),(-9,11,-6.4,6.2),(11,33,-5.8,5)]:
        for z in (p-.48,q+.48):
            box(METAL,l,r,7.34,7.49,z-.088,z+.088,5,True)
            for u in (l+.38,r-.37):
                inlet=p-.15 if z<p else q+.15
                box(BASE,u-.061,u+.061,3.74,7.38,inlet-.064,inlet+.064,5,True)
                box(METAL,u-.076,u+.076,7.26,7.36,min(z,inlet)-.05,max(z,inlet)+.05,6,True)
                for h in (4.38,6.8):
                    box(INK,u-.08,u+.08,h,h+.044,inlet-.08,inlet+.08,6,True)
    for u,z,h in [(-5.1,8.14,3.9),(-3.37,8.14,3.9),(7.5,9.93,3.6),(35.05,1.18,3.5)]:
        box(BASE,u,u+1.39,h,h+.18,z,z+1.03,6,True)
        box(IVORY,u+.06,u+1.33,h+.18,h+.98,z+.08,z+.96,6,True)
        face(FAN,u+.1,u+1.27,h+.23,h+.94,z+.98,6,True)
        cap(SHEET,u+.1,u+1.27,h+.996,z+.12,z+.91,6,True)
        side(INK,u+1.341,z+.87,z+.21,h+.34,h+.72,6,True)
    for u in (16.4,27.6):
        barrier(u-.117,u+.117,7.18,7.42,3.1)
    barrier(16,28,5,7.6,3.4,3.08)
    for u,v in [(-26,12),(22,12),(37,9)]:
        barrier(u-.09,u+.09,v-.09,v+.09,6)


def assemble():
    # Opaque wings flank the waiting room. Upper floors bridge the passage.
    for rect in [(-31,-9,-5,6.4,9),(-9,-6.31,-6.4,6.2,9),(2.71,11,-6.4,6.2,9),
                 (11,33,-5.8,5,9),(3,12,6.2,14,4.1),(33,41,-5.8,4,4)]:
        barrier(*rect)
    narrow_end()
    corridor()
    entrance()
    apron()
    equipment()


def mesh_data(group, name):
    mesh = bpy.data.meshes.new(name)
    points, faces = [], []
    for vertices, slot, tone in group:
        assert 1 <= slot <= 19 and 1 <= tone <= 7
        faces.append(tuple(range(len(points),len(points)+len(vertices))))
        points.extend((a*u-b*v,-(b*u+a*v),y) for u,y,v in vertices)
    mesh.from_pydata(points,[],faces)
    if mesh.validate(verbose=True):
        raise ValueError("Invalid Seobu mesh")
    mesh.update()
    bpy.context.collection.objects.link(bpy.data.objects.new(name,mesh))
    uv = mesh.uv_layers.new(name="Seobu")
    rows = []
    for poly,(vertices,slot,tone) in zip(mesh.polygons,group):
        nx,nz,ny = poly.normal
        for j,(s,t) in zip(poly.loop_indices, [(2,61),(61,61),(61,2),(2,2)]):
            x,z,y = mesh.vertices[mesh.loops[j].vertex_index].co
            u,v = 64*(slot%4)+s, 64*(slot//4)+t
            if slot in (BRAILLE, DOTS):
                u = 192+s
                v = 192+round(t*.41)+(2 if slot == BRAILLE else 35)
            elif slot >= RED:
                u,v = 18+16*(slot-RED)+round(s*.17), t
            uv.data[j].uv = (u/255,1-v/255)
            rows.append([x,y,-z,nx,ny,-nz,tone,u,v])
    mesh.calc_loop_triangles()
    if min(t.area for t in mesh.loop_triangles) < 1e-6:
        raise ValueError("Empty face in "+name)
    return rows,[i for t in mesh.loop_triangles for i in t.loops]


assemble()
meshes = [mesh_data(group,label) for group,label in zip(groups,("Seobu hall","Close fittings"))]
target.write_text(json.dumps(dict(meshes=meshes,solids=solids,platforms=platforms),separators=(",",":")))
