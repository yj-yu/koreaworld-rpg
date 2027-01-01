"""순천종합버스터미널. 주차장 현관에서 승강장까지. Blender 4.3.2.
From the repository root: node scripts/gen-terminal-suncheon.mjs

Reference only: https://namu.wiki/w/순천종합버스터미널
The three photos 순천터미널, 순천터미널입구 and 순천터미널승강장
show the five-bay pale front, a central glazed entrance below a low dark
fascia, and light curved sheets on cantilever beams over the brick walk.
The upper service strip, external equipment, shop shade and split roofs
refer to the yard view and Esri World Imagery at 34.947591,127.491374.
The photographs, logos and business names are not part of the asset.
The exact interior, doorway spacing, curb heights, ramp and night lighting
are estimates for gameplay. No dates, gate assignments or brands are implied.
The 9 November 2012 ticket office and boarding photos by 안우석 show red
linked seats and a low lit ceiling. Seating location and count are estimates.
https://ko.wikipedia.org/wiki/파일:Suncheon-B-M.JPG
https://ko.wikipedia.org/wiki/파일:Suncheon-B-G.JPG
공개 사진은 형태 확인에만 사용했다. 실제 측량 자료가 없어서 통로, 경사로 배치,
창호 치수, 색, 단수와 야간 배광은 추정했다. 원본 사진과 상호는 포함하지 않는다.
"""
import json
import math
import sys
from pathlib import Path

import bpy

source, target = map(Path, sys.argv[sys.argv.index("--") + 1:])
plan = json.loads(source.read_text())
datum, floor, apron = plan["ground"], plan["floor"], plan["apron"]
bpy.ops.wm.read_factory_settings(use_empty=True)
groups = ([], [])
solids, platforms = [], []
STONE, MINT, GLASS, WINDOW, VAULT = range(1, 6)
STEEL, STEP, SEAL, WOOD, SOFFIT = range(6, 11)
OCHRE, CONCRETE, CHAIR = 16, 17, 18
LOBBY, LIGHT, CONDENSER, BRICK, PORCELAIN = range(11, 16)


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
    solids.append([l, r, p, q, hi] + ([] if lo is None else [None, lo]))



def side(mat, x, p, q, lo, hi, tint=7, near=False):
    panel(mat, [(x, lo, p), (x, lo, q), (x, hi, q), (x, hi, p)], tint, near)


def paving(mat, l, r, p, q, h=floor):
    if mat == BRICK:
        # Keep the paving modules short so the joints stay human-sized even
        # on the long boarding apron. All tiles share the same walk plane.
        nx, nz = math.ceil((r-l)/3.55), math.ceil((q-p)/2.1)
        for i in range(nx):
            for j in range(nz):
                cap(mat, l+(r-l)*i/nx, l+(r-l)*(i+1)/nx, h,
                    p+(q-p)*j/nz, p+(q-p)*(j+1)/nz)
    else:
        cap(mat, l, r, h, p, q)
    platforms.append(dict(pts=[(l,p), (r,p), (r,q), (l,q)], h=h))


def slope(l, r, start, run, drop, rise=0):
    end = start+run
    pts = [(l,start), (r,start), (r,end), (l,end)]
    platforms.append(dict(pts=pts, h=floor, z=start, grade=-drop/run, rise=rise))


def trim(mat, x, p, q, bottom, top, r=.04, tint=7, near=False):
    box(mat, x-r, x+r, bottom, top, p, q, tint, near)


def band(mat, l, r, p, q, bottom, top, tint=7, near=False):
    # Shallow external lintel with soffit and end returns.
    face(mat, l, r, bottom, top, q, tint, near)
    for x, a, b in [(l,p,q), (r,q,p)]:
        side(mat, x, a, b, bottom, top, tint, near)
    cap(mat, l, r, top, p, q, tint, near)
    cap(mat, l, r, bottom, q, p, tint, near)


def pane(l, r, lo, hi, z, mat=WINDOW, tint=7, near=False):
    # Recessed sash, flashing below and reveal at each jamb. Reverse the
    # endpoints to face the platforms.
    d = .127 if l < r else -.127
    face(mat, l, r, lo, hi, z, tint, near)
    cap(STONE, l, r, lo, z-.01, z+d, 6, near)
    for x, a, b in [(l,z+d,z), (r,z,z+d)]:
        side(STONE, x, a, b, lo, hi, 6, near)


def front():
    # A pale five-bay end with a set-back upper strip above the band.
    for l, r in [(9,22), (27,40)]:
        face(MINT, l, r, -2.4, 8.42, 9.75)
        face(STONE, l, r, -2.4, 2.49, 9.762, 4)
    face(MINT, 22, 27, 4.5, 8.42, 9.75)
    face(MINT, 9, 40, 8.42, 12.53, 9.4)
    band(STONE, 8.94, 40.08, 9.38, 10.17, 8.32, 9.22)
    band(STONE, 8.97, 40, 9.38, 9.83, 11.42, 12.38)
    for i in range(6):
        x = 9.22+6.112*i
        trim(STONE, x, 9.73, 10.09, -1.8, 8.32, .205)
        wall(round(x-.206,3), round(x+.206,3), 9.73, 10.1, 8.32)
    for x in [12.28, 24.5, 36.72]:
        pane(x-2.63, x+2.63, 5.68, 7.72, 9.784)
        trim(STONE, x, 9.8, 9.905, 5.68, 7.72, .055, near=True)
    for x in [12.27, 18.39, 36.72]:
        pane(x-2.62, x+2.62, 3.34, 4.14, 9.787, tint=6)
    for x in [12.2, 18.4, 21.68, 35.4]:
        pane(x-.96, x+.96, 9.41, 10.89, 9.432, GLASS, 6)
        trim(STONE, x, 9.44, 9.515, 9.41, 10.89, .035, near=True)
    # The vertical rainwater leader and its horizontal return.
    trim(STEEL, 38.94, 10.18, 10.29, 1.1, 9.86, .056, 6, True)
    box(STEEL, 24.18, 38.99, 8.51, 8.62, 10.18, 10.29, 6, True)
    for x in [25, 29, 33, 37]:
        trim(SEAL, x, 10.16, 10.3, 8.48, 8.65, .04, 7, True)
    # Dark fascia and glazed return alongside the passenger doors.
    pane(34.1, 37.97, 1.49, 3.13, 9.8, LOBBY, 5)
    band(SEAL, 34.1, 38.02, 9.76, 10.29, 3.17, 3.72, 6)
    for x in [35.36, 36.62]:
        trim(STEEL, x, 9.81, 9.93, 1.49, 3.13, .039, 6, True)


def long_wing():
    # Retain the 49 m wing on its mapped plan and the service windows,
    # removing fictitious concessions and guessed shop lettering.
    face(MINT, -40, 9, -4.95, 11.65, 7.9, 6)
    face(STONE, -40, 9, -4.95, .96, 7.924, 4)
    band(STONE, -40.05, 9.04, 7.89, 8.29, 7.84, 8.22)
    for i in range(10):
        x = -37.55+4.9*i
        pane(x-1.83, x+1.83, 2.1, 3.29, 7.961, tint=(5+i%3))
        pane(x-1.72, x+1.72, 5.3, 6.76, 7.959, tint=(7-i%3))
        if i not in (3, 8):
            pane(x-.96, x+1.43, 8.78, 10.35, 7.95, tint=6)
        trim(STONE, x-2.32, 7.89, 8.18, -4.35, 7.83, .128, 6)
        if i in (2, 5, 7):
            band(STONE, x-1.4, x-.29, 7.88, 8.43, 4.49, 5.13, 6)
            face(CONDENSER, x-1.36, x-.32, 4.53, 5.09, 8.452, near=True)
    side(MINT, -40, -7.6, 7.9, -4.95, 11.68, 5)
    side(MINT, 9, 7.9, 9.75, -2.4, 12.54)
    side(MINT, 9, -7.6, 7.9, 11.58, 12.54)
    for x in [7.2, -34.9]:
        trim(STEEL, x, 8.32, 8.42, -1.1, 11.54, .052, 6, True)
    for p in [-6.52, -1.86, 2.8]:
        for lo in (2.46, 5.57):
            side(WINDOW, -40.05, p, p+3.38, lo, lo+1.2, 6)


def shop_end():
    # The warm end wall and striped awning visible across the yard.
    side(STONE, 40, 9.75, -7.6, -2.4, 12.49, 5)
    side(OCHRE, 40.035, 9.69, -7.53, 5.16, 12.33)
    for z in (-6.18, -2.6, .83, 4.48, 7.91):
        trim(STEEL, 40.117, z-.037, z+.037, 7.45, 8.57, .088, 4, True)
    for h in [7.67, 8.4]:
        box(SEAL, 40.173,40.211,h,h+.045,-6.28,8.19,5,True)
    for i in range(6):
        p = -7.52+2.84*i
        side(LOBBY, 40.04, p+2.8, p+.06, 1.6, 4.38, 4+i%3)
        trim(SEAL, 40.077, p+.005, p+.085, 1.4, 4.5, .068)
    box(WOOD, 40, 40.24, 4.3, 5.96, -7.58, 9.73)
    for i in range(4):
        p = -6.79+3.92*i
        panel(BRICK, [(40.18,5.78,p+3.66), (41.11,5.39,p+3.66),
                      (41.11,5.39,p), (40.18,5.78,p)])
        side(BRICK, 41.11, p+3.66, p, 5.21, 5.39)
        cap(SEAL, 40.01, 41.11, 5.22, p+3.66, p, 5)
    wall(40, 41.11, -6.81, 8.82, 5.8, 5.2)


def portal(x, z, sign):
    # Clear width 3.12 m. The two fixed sidelights run up to the lintel.
    l, r = x-2.5, x+2.5
    p, q = sorted([z, z-.62*sign])
    for a, b in [(l, x-1.56), (x+1.56, r)]:
        box(SEAL, a, b, floor, 4.55, p, q)
        for at, winding in [(p-.013, -1), (q+.013, 1)]:
            u, v = (a+.058,b-.058) if winding>0 else (b-.058,a+.058)
            face(LOBBY, u, v, floor+.19, 4.39, at)
            face(STONE, u, v, floor+1.18, floor+1.235, at+.011*winding, 6, True)
        for u in (a+.021, b-.021):
            trim(STEEL, u, p-.036, q+.036, floor, 4.48, .037, 6)
        # Metal side-door handles and short brackets on the two glazed panels.
        u = a+.16 if a>x else b-.16
        front = z+.112*sign
        trim(STEEL, u, front-.021, front+.021, 2.32, 3.33, .021, 7, True)
        for h in (2.41, 3.24):
            trim(STEEL, u, min(z,front), max(z,front), h, h+.031, .025, 7, True)
        wall(a,b,p-.14,q+.14,4.55)
    box(STEEL, l, r, 4.4, 4.75, p-.052, q+.052, 5)
    cap(LIGHT, l+.8, r-.8, 4.38, q-.18, p+.18)
    wall(l, r, p-.16, q+.16, 4.76, 4.38)
    cap(STEEL, l, r, floor+.008, p+.16, q-.16, 6, True)



def return_wall(l, r, z, direction):
    # Glazed partition facing the opposite portal. Give the turning space
    # some depth without placing a ticket desk, gate or queue in the path.
    p, q = sorted([z,z+.093*direction])
    for i in range(4):
        x, y = l+i*(r-l)/4, l+(i+1)*(r-l)/4
        a, b = (x+.047,y-.047) if direction>0 else (y-.047,x+.047)
        face(LOBBY if i in (0,1,3) else GLASS, a,b,2.39,4.23,z+.021*direction,6)
        face(WOOD,a,b,floor,2.37,z+.023*direction,6)
        face(STEEL,a,b,3.17,3.206,z+.061*direction,6,True)
    for i in range(5):
        x = l+i*(r-l)/4
        trim(SEAL,x,p,q,floor,4.27,.033,6)
    box(STEEL,l,r,2.33,2.4,p-.027,q+.027,6)
    box(WOOD,l,r,4.23,4.49,p-.044,q+.044,6)
    cap(LIGHT,l+.24,r-.24,4.218,q+.025,p-.025,5,True)
    face(STONE,l if direction>0 else r,r if direction>0 else l,4.5,5.36,z+.023*direction,5)


def hall_joints():
    # Narrow contrasting bands link the two different building axes.
    for u in (17.15,26.35):
        cap(STONE,u,u+.095,floor+.008,-6.45,8.68,5,True)
    for x in (17.65,20.35):
        cap(STEP,x-.08,x+.08,floor+.012,-7.95,-5.42,6)
    for x in (23.15,25.85):
        cap(STEP,x-.08,x+.08,floor+.012,7.04,10.17,6)
    for p in [-5.87,-2.1,1.67,5.44,8.14]:
        for x in [16.55,26.51]:
            box(STONE,x,x+.44,5.268,5.39,p-.24,p+.12,6,True)
        box(STONE,16.5,27,5.33,5.428,p-.22,p+.08,6,True)
    return_wall(21.71,26.81,-6.52,1)
    return_wall(16.71,21.79,8.69,-1)



def linked_seats():
    # Ahn Woo-seok's 2012 ticket-office photo shows joined red shells on
    # black feet. The count and wall location are chosen for this layout.
    # Keep a clear cross aisle beside the boarding door. No UI is added.
    def shell(a, b, profile, center):
        zc, yc = center
        for (z,h), (v,k) in zip(profile,profile[1:]+profile[:1]):
            panel(CHAIR,[(a,floor+h,z),(b,floor+h,z),
                         (b,floor+k,v),(a,floor+k,v)])
            panel(CHAIR,[(b,floor+h,z),(b,floor+yc,zc),(b,floor+k,v)],6)
            panel(CHAIR,[(a,floor+h,z),(a,floor+k,v),(a,floor+yc,zc)],6)

    box(SEAL,22.24,26.11,1.949,2.052,-6.112,-5.933,5)
    for u in (22.58,24.16,25.73):
        trim(SEAL,u,-6.099,-5.967,floor,2.014,.053,5)
        trim(SEAL,u,-6.277,-5.757,floor,floor+.065,.065,4)
        trim(STEEL,u,-6.285,-5.746,floor+.058,floor+.073,.059,3,True)
    for i in range(6):
        u = 22.55 + .647*i
        a, b = u-.308, u+.308
        shell(a,b,[(-6.235,.455),(-6.29,.78),(-6.29,.854),(-6.318,.886),
                   (-6.37,.888),(-6.395,.857),(-6.385,.79),(-6.30,.451)],
              (-6.321,.708))
        shell(a,b,[(-5.68,.398),(-5.672,.441),(-5.70,.46),(-5.8,.465),
                   (-6.147,.435),(-6.251,.466),(-6.302,.452),(-6.25,.383),
                   (-5.79,.383)],(-5.99,.415))
        trim(SEAL,u,-6.198,-5.825,2.031,2.074,.146,4,True)
        for x in (u-.198,u+.198):
            trim(SEAL,x,-6.33,-6.272,2.053,2.221,.028,5,True)
    wall(22.23,26.12,-6.52,-5.66,2.57)


def hall():
    # The two openings are offset, so keep sight lines across the full
    # concourse. The side reveals and floor connect the actual open doors.
    wall(-40,9,-7.6,7.9,12.5)
    wall(9,16.5,-7.6,9.75,13.4)
    wall(27,40,-7.6,9.75,13.4)
    wall(16.5,27,-7.6,9.75,13.4,5.31)
    wall(16.5,22,8.68,9.76,5.31)
    wall(21.5,27,-7.61,-6.5,5.31)
    # Surface equipment already present above the original parapets.
    for l,r,p,q,top in [(11.5,23.5,-1,9.4,15.4), (33,38,-6.6,-2.6,15.3),
                        (-39,-34.5,-3.6,3,14.4), (24.5,35,4.2,5,14)]:
        wall(l,r,p,q,top, 11.55 if l<0 else 12.45)
    paving(PORCELAIN, 16.5, 27, -7.6, 9.75)
    cap(SOFFIT, 16.5, 27, 5.43, 9.75, -7.6)
    for x,sign in [(16.5,1), (27,-1)]:
        side(MINT, x, 8.68 if sign>0 else -6.52, -7.6 if sign>0 else 9.75, floor, 5.46)
        for i in range(5):
            p = -6.5 + i*3.02
            a, b = (p+2.84, p) if sign>0 else (p, p+2.84)
            side(LOBBY if i in (1,3) else GLASS, x+.022*sign, a, b, 2.24, 4.32, 6)
            side(STEEL, x+.05*sign, a, b, 2.14, 2.24, 6)
            for d in [p+.08,p+1.42,p+2.75]:
                trim(STEEL, x+.034*sign, d, d+.05, 2.23, 4.33, .056, 6, True)
    box(STONE, 16.48, 22, floor, 5.43, 8.69, 9.61)
    box(STONE, 21.5, 26.98, floor, 5.43, -7.45, -6.52)
    for i in range(4):
        z = -5.05+3.76*i
        for x in [19.12,24.38]:
            box(STONE, x-1.19,x+1.19,5.35,5.431,z-.22,z+.22,6,True)
            cap(LIGHT, x-1.13,x+1.13,5.34,z+.152,z-.152)
    hall_joints()
    linked_seats()
    portal(24.5,9.75,1)
    portal(19,-7.6,-1)
    # Original entrance names read in the references, set with our stroke
    # font in gen-terminal-suncheon.mjs. No route boards or shop marks.
    box(WOOD, 19.75,29.25,4.57,5.65,9.69,11.42)
    cap(SOFFIT, 19.88,29.12,4.557,11.29,9.78)
    for u in (22.07,26.93):
        trim(STONE,u,9.81,10.33,floor,4.57,.062,6)
        trim(STEEL,u,10.34,10.394,floor+.11,4.55,.058,6,True)
    for x in [21.4,23.47,25.53,27.6]:
        cap(LIGHT,x-.21,x+.21,4.544,11.08,10.89,near=True)
    wall(19.75,29.25,9.69,11.47,5.65,4.54)
    for u in (22.07,26.93):
        wall(round(u-.07,3),round(u+.07,3),9.75,10.4,4.57)
    box(STONE, 27.46,39.75,10.52,12.41,-7.99,-7.58)
    wall(27.46,39.75,-8.04,-7.58,12.41,10.52)


def apron_walk():
    # Central forecourt: two exposed red treads plus the last 16 cm riser
    # down to the car park. A separate 8% slope shares the top landing.
    l, mid, r, start = 17, 20.12, 28.18, 12.15
    paving(BRICK, l, r, 9.75, start)
    slope(mid, r, start, .72, .32, .16)
    for i in range(2):
        z, h = start+i*.36, floor-i*.16
        face(BRICK, mid, r, h-.16, h, z)
        cap(STEP, mid, r, h-.16, z, z+.36)
    face(BRICK, mid, r, .72, 1.36, start+.72)
    end, toe = start+6, floor-.48
    slope(l,mid,start,6,.48)
    panel(STEP, [(l,toe,end),(mid,toe,end),(mid,floor,start),(l,floor,start)])
    for x in [l,mid]:
        panel(STONE,[(x,.73,start),(x,.73,end),(x,toe,end),(x,floor,start)])
        # The inside handrail separates the descending ramp and steps.
        for i in range(6):
            z = start+i*1.16
            h = floor-.08*(z-start)
            trim(STEEL,x,z-.033,z+.033,h-.55,h+.92,.031,6)
        for y in (.49,.93):
            for d in (-.031,.031):
                panel(STEEL,[(x+d,floor+y-.03,start),(x+d,toe+y-.03,end),
                             (x+d,toe+y+.03,end),(x+d,floor+y+.03,start)],7,y<.8)
            panel(STEEL,[(x-.032,toe+y+.03,end),(x+.032,toe+y+.03,end),
                         (x+.032,floor+y+.03,start),(x-.032,floor+y+.03,start)],7,y<.8)
        wall(x-.044,x+.044,start,end,2.61)
    for x, outer in [(l,start+.015),(r,start+.719)]:
        box(STONE,x-.09,x+.09,.65,2.24,9.72,outer,5)
        box(STONE,x-.114,x+.114,2.24,2.33,9.7,outer+.015,7)
        wall(x-.114,x+.114,9.7,round(outer+.015,3),2.33)
    # Raised brick walk under the central bays, a continuous apron between
    # coaches with painted, slanted dividers.
    l, r = -10.8, 20.55
    paving(BRICK,l,r,-11.63,-7.6)
    paving(CONCRETE,l,r,-23.72,-11.63,apron)
    face(STONE,r,l,1.01,floor,-11.63,5)
    face(STONE,r,l,1.03,apron,-23.72,5)
    for x in [l,r]:
        box(STONE,x-.072,x+.072,.7,floor+.68,-11.63,-7.58,6)
        wall(round(x-.075,3),round(x+.075,3),-11.63,-7.58,floor+.68)
        side(STONE,x,-23.72,-11.63,1.01,apron,5)
    for i in range(7):
        x = -5.9 + i*4.4
        u = x - plan["skew"]*11.64
        cap(STONE,x-.33,x+.33,apron+.013,-12.16,-12.08)
        panel(STONE,[(x-.06,apron+.015,-11.73),(x+.06,apron+.015,-11.73),
                     (u+.06,apron+.015,-23.37),(u-.06,apron+.015,-23.37)],6)

def bays():
    # The canopy is supported from above the doors. Leave the walkway
    # clear of columns. Closing both faces of each sheet also keeps the
    # sky from showing through when passengers look up from the apron.
    for l, r in [(-40,16.5), (21.5,40)]:
        face(MINT, r, l, -4.95, 4.51, -7.6, 6)
        face(STONE, r, l, -4.95, 2.12, -7.62, 4)
    face(MINT, 40, -40, 4.51, 11.67, -7.6, 6)
    face(MINT, 40, 9, 11.67, 12.46, -7.6, 6)
    wall(-40,40,-7.92,-7.58,12.5,4.49)
    band(STONE, 40, -40, -7.58, -7.85, 5.03, 5.39, 6)
    band(STONE, 40, -40, -7.58, -7.87, 8.94, 9.21)
    pane(16.36,13.55,2.23,4.49,-7.653,LOBBY,6)
    for i in range(18):
        x = -37.4+4.4*i
        if i not in (12,13):
            pane(x+1.88,x-1.88,2.22,4.47,-7.64,LOBBY if i%3 else GLASS,5+i%3)
            trim(STEEL,x,-7.82,-7.62,2.14,4.55,.046,6)
            face(STEEL,x+1.88,x-1.88,2.219,2.28,-7.69,6,True)
            face(SEAL,x+1.88,x-1.88,4.34,4.46,-7.69,6,True)
            if i%3 == 1:
                for sign in (-1,1):
                    u = x+sign*.17
                    trim(STEEL,u,-7.83,-7.787,2.41,3.63,.024,7,True)
                    for h in (2.45,3.55):
                        trim(STEEL,u,-7.8,-7.63,h,h+.031,.019,6,True)
            else:
                for sign in (-1,1):
                    trim(STEEL,x+sign*.96,-7.72,-7.63,2.18,4.45,.036,6,True)
            trim(STONE,x-2.105,-7.91,-7.58,1,5.08,.14,6)
        pane(x+1.72,x-1.72,6.91,8.42,-7.637,WINDOW,5+i%2)
        if i%3 != 1:
            box(STONE,x-.63,x+.67,7.05,7.8,-8.29,-7.59,5,True)
            face(CONDENSER,x+.62,x-.6,7.09,7.78,-8.314,near=True)
        if i not in (2,6,11,13,15,17):
            face(GLASS,x+1.23,x-1.45,9.67,10.94,-7.63,5)
    wall(-39.68,39.68,-11.39,-7.59,6.92,5.49)
    segments = 8
    for i in range(18):
        x = -37.4+4.4*i
        def arch(k):
            t = 2*k/segments - 1
            return x+t*2.2, 5.98+.88*(1-t*t)
        for k in range(segments):
            a, ya = arch(k)
            b, yb = arch(k+1)
            panels = [(a,ya,-7.6),(b,yb,-7.6),(b,yb,-11.28),(a,ya,-11.28)]
            panel(VAULT,panels,7-(i+k//3)%2)
            panel(VAULT,[(u,h-.028,v) for u,h,v in reversed(panels)],6+i%2)
            face_edge = [(b,yb-.074,-11.32),(a,ya-.074,-11.32),
                         (a,ya+.052,-11.32),(b,yb+.052,-11.32)]
            panel(STONE,face_edge)
            panel(STEEL,[(u,h,-9.56) for u,h,_ in face_edge],6,True)
            panel(STONE,[(u,h,-11.26) for u,h,_ in reversed(face_edge)],6,True)
        # Centre rail and a slim cross brace visible through the eaves.
        for sign in (-1,1):
            u = x+sign*.98
            y = 6.57
            cap(STEEL,u-.031,u+.031,y,-7.63,-11.24,5,True)
            panel(STEEL,[(x-sign*2.12,5.913,-11.095),(u,y-.02,-8.89),
                         (u,y+.02,-8.89),(x-sign*2.12,5.948,-11.095)],5,True)
        if i%2==1:
            cap(LIGHT,x-.69,x+.69,5.51,-8.26,-8.42)
            box(STONE,x-.77,x+.77,5.54,5.66,-8.48,-7.61,6,True)
    for i in range(19):
        x = -39.6+i*4.4
        for u in (x-.074,x+.074):
            panel(STONE,[(u,5.5,-7.6),(u,5.78,-11.36),(u,6.032,-11.32),(u,6.032,-7.6)],7)
        panel(STONE,[(x-.075,5.5,-7.6),(x-.075,5.78,-11.36),
                     (x+.075,5.78,-11.36),(x+.075,5.5,-7.6)],6)
        cap(STEEL,x-.074,x+.074,6.04,-11.36,-7.59,6)
        face(STONE,x+.076,x-.076,5.78,6.04,-11.36,7)


def coach_running_gear():
    # Keep the inclined alignment of the two original coaches. Turn their
    # flat tyre profiles into solids, retaining the contact height.
    angle = math.atan(plan["skew"])
    c, s = math.cos(angle), math.sin(angle)
    count = 12

    def point(center, depth, z, up):
        return center + depth*c + (z+11.6)*s, apron+up, -11.6 - depth*s + (z+11.6)*c

    for x in plan["coaches"]:
        # Continuous shaded lower window band and polished belt strip.
        for side_sign in (-1, 1):
            for i in range(4):
                z = -23.31+2.828*i
                def outer(z0, y0, lift=.01):
                    return point(x, side_sign*(1.242+lift), z0, y0)
                panel(GLASS, [outer(z,1.63),outer(z+2.74,1.63),
                              outer(z+2.74,2.64),outer(z,2.64)],6+i%2,True)
                panel(STEEL, [outer(z,1.49),outer(z+2.78,1.49),
                              outer(z+2.78,1.54),outer(z,1.54)],6,True)
            for center_z in (-14.1, -21.1):
                def vertex(depth, radius, index):
                    t = side_sign*2*math.pi*index/count
                    return point(x, side_sign*depth, center_z+radius*math.sin(t), .5+radius*math.cos(t))
                for i in range(count):
                    panel(SEAL, [vertex(.97,.5,i), vertex(.97,.5,i+1),
                                 vertex(1.263,.5,i+1), vertex(1.263,.5,i)], 4)
                    panel(SEAL, [vertex(.97,0,i), vertex(.97,.5,i+1), vertex(.97,.5,i)], 3)
                    panel(SEAL, [vertex(1.263,.5,i), vertex(1.263,.5,i+1),
                                 vertex(1.263,.268,i+1), vertex(1.263,.268,i)], 4)
                    panel(STEEL, [vertex(1.263,.268,i), vertex(1.263,.268,i+1),
                                  vertex(1.286,0,i)], 4+(i%3))
                    if i%2 == 0:
                        panel(SEAL, [vertex(1.28,.18,i), vertex(1.28,.18,i+.58),
                                     vertex(1.286,.12,i+.25)], 4, True)


front()
long_wing()
shop_end()
hall()
apron_walk()
bays()
coach_running_gear()


def mesh_data(group, name):
    mesh = bpy.data.meshes.new(name)
    points, faces = [], []
    for polygon,slot,tint in group:
        if not 1 <= slot <= 18 or not 0 < tint <= 7:
            raise ValueError("Unknown Suncheon material")
        faces.append(tuple(range(len(points),len(points)+len(polygon))))
        points.extend((x,-z,datum+y) for x,y,z in polygon)
    mesh.from_pydata(points,[],faces)
    if mesh.validate(verbose=True):
        raise ValueError("Invalid terminal mesh")
    mesh.update()
    bpy.context.collection.objects.link(bpy.data.objects.new(name,mesh))
    uv = mesh.uv_layers.new(name="Suncheon")
    rows = []
    for poly,(vertices,slot,tint) in zip(mesh.polygons,group):
        nx,nz,ny = poly.normal
        for j,(s,t) in zip(poly.loop_indices,[(2,61),(61,61),(61,2),(2,2)]):
            x,z,y = mesh.vertices[mesh.loops[j].vertex_index].co
            u,v = 64*(slot%4)+s, 64*(slot//4)+t
            if slot == OCHRE:
                u,v = 19+round(s*.29),2+round(t*.92)
            elif slot == CONCRETE:
                u,v = 39+round(s*.13),2+round(t*.92)
            elif slot == CHAIR:
                u,v = 50+round(s*.165),23+round(t*.28)
            uv.data[j].uv = (u/255,1-v/255)
            rows.append([x,y,-z,nx,ny,-nz,tint,u,v])
    mesh.calc_loop_triangles()
    if min(t.area for t in mesh.loop_triangles) < 1e-6:
        raise ValueError("Empty face in "+name)
    return rows,[i for t in mesh.loop_triangles for i in t.loops]


meshes = [mesh_data(group,label) for group,label in zip(groups,("Suncheon approaches","Close fittings"))]
target.write_text(json.dumps(dict(meshes=meshes,solids=solids,plat=platforms),separators=(",",":")))
