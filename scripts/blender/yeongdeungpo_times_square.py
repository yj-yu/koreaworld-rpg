"""Times Square, Yeongdeungpo. Blender 4.3, fonts-noto-cjk, metres, GLB +Y up.

node scripts/fit-yeongdeungpo.mjs
blender -b -t 1 --python-exit-code 1 -P scripts/blender/yeongdeungpo_times_square.py
node scripts/compress-heroes.mjs public/models/heroes/yeongdeungpo-times-square.glb
node scripts/watermark-assets.mjs --file public/models/heroes/yeongdeungpo-times-square.glb --id models/heroes/yeongdeungpo-times-square.glb

The source Seoul polygon (OpenStreetMap contributors and Overture, ODbL)
and its maximum height are shared with times_square_plan.py. Observations:
https://www.timessquare.co.kr/web/www/introduce
https://www.timessquare.co.kr/ts-theme/pc/images/sub/img_bg_timessquare_introduction.png
  North plaza, tower order, tower A sign, round skylight, facade and roof steps.
https://www.timessquare.co.kr/documents/20119/56031/img_about_list_03.png
  Rooftop garden with a circular paved path, stepped flower beds and a shelter.
https://www.kyungbang.co.kr/images/bus_retail.jpg
  Curved light veil and canopy, glazed corner gallery, sloped terrace, hotel bays.
  The 7 m volume and baked stair entry in front of the hotel are retained.
  The additional bays flanking that doorway are a fit to the game footprint.
https://www.marriott.com/en-us/hotels/selcy-courtyard-seoul-times-square/photos/
https://cache.marriott.com/content/dam/marriott-renditions/SELCY/selcy-exterior-0038-hor-clsc.jpg
  Dusk view of hotel curtains, stepped crown, suspended veil and glazing.
  Lit escalators in the eastern gate and blue rails on the central atrium.
https://commons.wikimedia.org/wiki/File:경방타임스퀘어_외관_2025.jpg
  Silver mullions, cool spandrels, tilted awnings and horizontal louvre screens.
https://commons.wikimedia.org/wiki/File:Times_Square,_Seoul.jpg
  Warm gallery lights and curving rails behind the rotunda glass.

Roof heights below the original maximum, bay counts, service faces, interior
silhouettes, planting and lighting are estimates. Original geometry and colours,
no photo textures, billboard copies, tenant branding, runtime fonts or lights.
"""

from math import cos, sin, pi, hypot
from pathlib import Path
from random import Random
import sys

import bpy
from mathutils import Vector, geometry

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts/blender'))
from sky_hyperion import Plane, Surface, linear
from times_square_light import light, tiles, vestibule
from times_square_plaza import plaza
from times_square_plan import (ID, RING, ENTRANCE, PODIUM, A, B, HOTEL, CINEMA, RETAIL,
                               EAST, EAST_H, ATRIUM, AX, AZ, EAVE, DOME_H)

OUT = ROOT / 'public/models/heroes' / (ID + '.glb')
stone = Surface('Limestone_and_bronze', .69, .045)
metal = Surface('Brushed_metal', .38, .47)
glass = Surface('Cool_laminated_glass', .235, .31)
lamps, reflections, suites, rooms, retail, galleries, washes, roofs = tiles
white, warm, cool, dim, pewter, cyan, brass, steel = lamps
FINISHES = stone, metal, glass, light
INK, DARK, SLATE = 0x182631, 0x314553, 0x4d6874
SILVER, ZINC, CREAM = 0xc1c8c6, 0x818c90, 0xe4daca
BRASS, PALE, HONEY = 0xb5986c, 0xf9f3e7, 0xffd797
MASON, SEAM, CAP = 0xad9f8e, 0x716860, 0xd2c6b7


def world(x, y, z):
    return x, y, z


def frame(q):
    return Plane(world, q.x, q.z, cos(q.yaw), -sin(q.yaw))


def elevations(q):
    base = frame(q)
    for u,v in ((-1,0), (0,-1), (1,0), (0,1)):
        yield Plane(base, -v*q.width/2, u*q.depth/2, u,v), q.width if u else q.depth


def edges(poly):
    # Use right-handed wall planes. Positive d points out of the building.
    for (x,z),(a,b) in zip(poly, poly[1:]+poly[:1]):
        w = hypot(x-a, z-b)
        yield Plane(world, a, b, (x-a)/w, (z-b)/w), w


def roof(poly, y, color):
    for tri in geometry.tessellate_polygon([[Vector(q) for q in poly]]):
        # The source footprint includes intermediate collinear corners.
        a,b,c = (Vector(poly[i]) for i in tri)
        if abs((b-a).cross(c-a)) > 1e-6:
            stone.add([(poly[i][0],y,poly[i][1]) for i in tri[::-1]], color)


def pane(p, mat, l, r, y, top, d, low, high, k=1):
    """Baked sky/ceiling gradient, including a darker side reveal."""
    p.panel(mat,l,r,y,top,d,low)
    mat.colors[-4:] = [linear(col,gain*k) for col,gain in
                       ((low,.77), (low,1), (high,1.05), (high,.94))]


def fin(p, x, y, top, back, d, w=.095, color=SILVER):
    # Three visible sides. Root sits inside the backing, with ends under rails.
    l, r = x-w/2, x+w/2
    p.panel(metal,l,r,y,top,d,color)
    for u,a,b in ((l,back,d), (r,d,back)):
        metal.add([p(u,y,a),p(u,y,b),p(u,top,b),p(u,top,a)],color,.55)


def blade(p, mat, l, r, y, t, back, d, color, gain=1):
    """A ledge with both the weather face and the shadowed soffit."""
    p.panel(mat,l,r,y,y+t,d,color,gain)
    for h,a,b,k in ((y,back,d,.60),(y+t,d,back,1.04)):
        mat.add([p(l,h,a),p(r,h,a),p(r,h,b),p(l,h,b)],color,gain*k)


def vent(p, x, y, pitch):
    # A tilted top-hung sash with two triangular returns and a shaded underside.
    l, r = x-pitch*.41, x+pitch*.41
    b, a = y+.62, y+1.54
    glass.add([p(l,b,.44),p(r,b,.44),p(r,a,.07),p(l,a,.07)],SLATE)
    for u,s in ((l,1),(r,-1)):
        metal.add([p(u,b,.05),p(u,b,.44),p(u,a,.07)][::s],INK)
    metal.add([p(l,b,.04),p(r,b,.04),p(r,b,.44),p(l,b,.44)],INK)
    p.panel(metal,l,r,b,b+.075,.443,SILVER)


def louvres(p, w, y, h, fields, slats):
    step = (w-.8)/fields
    for field in range(fields):
        l = -w/2+.61+field*step
        r = l+step-.42
        p.panel(metal,l,r,y,y+h,.21,0x36434a)
        for i in range(slats):
            b = y+.06+i*h/slats
            # The lower edges project and show the blade angle from below.
            metal.add([p(l,b,.44),p(r,b,.44),p(r,b+h/slats*.48,.28),
                       p(l,b+h/slats*.48,.28)],SILVER,.76 if i%4 else .98)
        for x in (l+.32,(l+r)/2,r-.32):
            p.panel(metal,x-.048,x+.048,y,y+h,.45,ZINC)


def office(q):
    """One lit suite runs across adjacent panes, with interrupted blinds."""
    rng = Random(411 if q is A else 742)
    t, w, d = q.top, q.width, q.depth
    crown = t-4.06
    levels = 15 if q is A else 13
    rise = (crown-PODIUM)/levels
    root = frame(q)
    root.box(glass,0,PODIUM-.55,0,w,crown-PODIUM+.55,d,DARK)
    for j,(p,span) in enumerate(elevations(q)):
        end = span/2
        n = round(span/1.59)
        pitch = span/n
        for floor in range(levels):
            y = PODIUM+floor*rise
            # Alternating translucent spandrels and vision glass. The faint
            # sloped wash in the reflections follows the curtain wall as a whole.
            pane(p,roofs[7],-end,end,y,y+rise,.032,0x9eaaa7,0xc0ccc7,.74+floor/levels*.32)
            p.panel(metal,-end,end,y+rise-.095,y+rise,.078,INK)
            offices = {}
            shift = rng.randrange(3)
            late = rng.random() < .21
            # Long fluorescent rows just above the plaza are visible through
            # office A in the operator's night view. Keep a broken rhythm on B.
            row = q is A and j in (0, 3) and floor in (3, 5, 6, 10)
            for i in range(n):
                bay = (i+shift)//4
                if bay not in offices:
                    sample = rng.uniform(0,.145) if row else rng.random()
                    offices[bay] = (cool if sample < (.12 if row else .58 if late else .077) else
                                    warm if sample < (.64 if late else .132) else
                                    dim if sample < (.74 if late else .215) else glass)
                mat = offices[bay]
                x = -end+i*pitch
                gain = (.75+.24*floor/levels+.20*sin(i*.28+floor*.18+j*.61))*rng.uniform(.91,1.12)
                lo,hi = (0x3c5062,0x899fac) if j%2 == 0 else (0x374e58,0x8aa8a6)
                if mat is warm:
                    lo,hi = 0x655e5a,0xb6af9d
                elif mat is cool:
                    lo,hi = 0x4b636f,0xa7b6b9
                b = y+rise*.29
                field = (suites[i%3] if mat is cool else suites[3+i%3] if mat is warm else
                         suites[6+i%2] if mat is dim else reflections[(i+floor//3+j)%8])
                pane(p,field,x,x+pitch,b,y+rise-.13,.059,lo,hi,gain)
                if mat in (cool,warm):
                    # Short blinds vary in each suite.
                    if rng.random() < (.13 if row else .35):
                        p.panel(glass,x+.02,x+pitch-.02,b,b+rng.uniform(.38,1.47),.105,SLATE,.82)
                elif i%4 == 1 and floor >= 4 and rng.random() < .18:
                    vent(p,x+pitch/2,b,pitch)
            if row:
                p.panel(white,-end+.3,end-.32,y+rise-.43,y+rise-.28,.12,0xc5cfbe)
        for i in range(n+1):
            x = -end+i*pitch
            fin(p,x,PODIUM,crown,.02,.239 if i%4 == 0 else .185,
                .105 if i%4 == 0 else .077,ZINC if i%4 else SILVER)
            if i < n and i%4 == 1:
                # The slim ventilator panel related to the occasional open sash.
                u = x+pitch*.87
                p.panel(metal,u-.038,u+.038,PODIUM,crown,.093,INK)
        if (q is A and j in (0,1,3)) or (q is B and j == 2):
            louvres(p,span,PODIUM+.2,9.9,round(span/8.8),21)
        blade(p,metal,-end,end,crown-.14,.24,-.05,.34,SILVER)
        # Frosted illuminated screen returning on all four roof edges.
        for i in range(n):
            x = -end+i*pitch
            p.panel(roofs[3 if i%3 else 4],x,x+pitch,crown,t-.18,-.18,0xb1c1c5)
        if q is A and j == 0:
            p.panel(steel,-10.66,18.85,crown+.38,t-.38,.081,0x516671)
        for i in range(n+1):
            x = -end+i*pitch
            fin(p,x,crown,t-.12,-.205,.055,.105,SILVER)
        for y in (crown+.48,t-.57):
            p.panel(white,-end,end,y,y+.18,.103,CREAM)
        blade(p,metal,-end-.15,end+.15,t-.17,.17,-1.2,.18,SILVER)
        # The official photo shows the name offset to the right on A.
        if q is A and j == 0:
            Plane(p,4.08).letters(white,'TIMES SQUARE',28.6,t-2.0,.31,PALE)
    root.box(stone,0,crown-.03,0,w-.45,.18,d-.45,0x55585a)
    root.box(metal,0,crown+.12,0,w*.67,t-crown-.49,d*.59,0x414b4f)
    root.box(stone,0,t-.38,0,w*.69,.17,d*.61,0x737775)


def hotel():
    """Two heights, alternating teal slabs and warm curtains behind dark glass."""
    rng = Random(715)
    q = HOTEL
    base = frame(q)
    y0, rise, n = 31.5, 3.29, 9
    lip = y0+n*rise
    base.box(glass,0,PODIUM-.55,0,q.width,lip-PODIUM+.56,q.depth,DARK)
    for j,(p,w) in enumerate(elevations(q)):
        l,r = -w/2,w/2
        count = round(w/3.47)
        pitch = w/count
        pane(p,roofs[5],l,r,PODIUM-.28,y0,.025,0x3e6c70,0xc1c3a9)
        for i in range(count):
            x = l+i*pitch
            fin(p,x,PODIUM-.15,y0,0,.23,.22,SILVER)
            if i%3 == 0:
                p.panel(warm,x+.16,x+pitch-.18,y0-1.13,y0-.51,.08,0x9f9889)
        blade(p,metal,l,r,y0-.25,.29,-.19,.43,SILVER)
        p.panel(white,l,r,y0-.32,y0-.23,.32,CREAM)
        for floor in range(n):
            b = y0+floor*rise
            pane(p,roofs[6],l,r,b,b+rise,.053,0x6e9190,0x9cb8b6,.82+floor*.03)
            p.panel(metal,l,r,b+rise-.105,b+rise,.108,INK)
            for i in range(count):
                x = l+i*pitch
                k,jamb = rng.random(), rng.uniform(.10,.41)*pitch
                low,high = b+1.06,b+rise-.13
                glazed = j in (0,2) and (i%5 != 1 or floor%2)
                mat = warm if glazed and k < .185 else dim if glazed and k < .48 else glass
                tint = (0x6c5951,0xc2a991) if mat is warm else (0x385457,0x8ca8ac)
                field = (rooms[(floor+i)%4] if mat is warm else rooms[4+i%2] if mat is dim
                         else rooms[6+i%2] if glazed else reflections[(i+j+floor//4)%8])
                pane(p,field,x,x+pitch,low,high,.082,*tint,
                     .75+floor*.035+sin(i*.52-floor*.16)*.16)
                if mat != glass:
                    curtain = 0x857570 if mat is warm else 0x596775
                    p.panel(pewter,x,x+jamb*.74,low,high,.126,curtain)
                    p.panel(steel,x+pitch-jamb*.43,x+pitch,low,high,.127,curtain,.8)
                    if k < .07:
                        p.panel(white,x+jamb,x+pitch-jamb*.56,high-.15,high,.129,HONEY)
                elif not glazed and (j%2 or i%3):
                    p.panel(steel,x+.08,x+pitch*.63,low,high,.112,0x5b838c,.85)
        for i in range(count*2+1):
            x = l+i*pitch/2
            d = .32 if j == 0 and i > count*1.55 and not i%2 else .175
            fin(p,x,y0,lip,0,d,.079 if i%2 == 0 else .045,DARK)
        blade(p,metal,l,r,lip-.065,.11,0,.22,ZINC)
        # Thin parapet caps the low eastern wing.
        p.panel(dim,l,r,lip,lip+1.16,-.11,0x77989b)
        p.panel(white,l,r,lip+.71,lip+.96,-.075,0x819da1)
        for i in range(count*2+1):
            x = l+i*pitch/2
            p.panel(metal,x-.046,x+.046,lip,lip+1.16,0,INK)
        blade(p,metal,l,r,lip+1.13,.13,-.37,.13,ZINC)

    # In the street photo the taller glazed section steps down at the west
    # end. Its three lit belt courses continue around the short ends.
    for k in range(3):
        half = 27.9-k*2.03
        h = 1.9
        u = -9.6+k*1.64
        z = .38+k*.32
        dep = q.depth-1.42-k*.71
        y = lip+h*k
        base.box(glass,u,y,z,half*2,h,dep,0x578293)
        for sign in (-1,1):
            p = Plane(base,u,z+sign*dep/2,sign,0)
            p.panel(roofs[5],-half,half,y,y+h-.1,.04,0x94b2b9)
            p.panel(white,-half,half,y+.08,y+.32,.071,CREAM)
            for i in range(1,round(half/1.48)):
                x = -half+2*half*i/round(half/1.48)
                p.panel(metal,x-.071,x+.071,y,y+h,.087,SLATE)
            side = Plane(base,u+sign*half,z,0,-sign)
            side.panel(white,-dep/2,dep/2,y+.08,y+.24,.15,CREAM)
    base.box(metal,-6.3,q.top-.39,1,48,.39,17.75,0x444e53)


def doorway(p, w, y, head):
    """Closed glazed entry on the original outline, with bronze pull handles."""
    pitch = w/6
    p.panel(metal,-w/2,w/2,y-.32,head,.143,INK)
    for i in range(6):
        a = i*pitch-w/2
        b = a+pitch
        pane(p,vestibule[i],a,b,y-.24,y+3.16,.163,
             0x42555b,0xa4b7b7 if i in (2,3) else 0xc1baa4)
        p.panel(dim if i in (2,3) else brass,a+.14,b-.14,y+2.71,y+2.82,.179,0x9cabaa)
        p.panel(steel,a+.165,a+.228,y+.64,y+2.69,.18,0x797d79)
        p.panel(galleries[3+i%3],a+.08,b-.07,y+3.18,head-.2,.193,0xae9c7d)
        p.panel(metal,a+.076,b-.071,y+3.49,y+3.54,.231,BRASS)
        p.panel(white,a+.19,b-.19,head-.43,head-.32,.239,CREAM)
        p.panel(pewter,a,b,y+.93,y+1.18,.202,0x8a9da3)
        p.panel(metal,a,b,y+.12,y+.22,.209,ZINC)
        fin(p,a,y-.12,head,.147,.245,.074,SILVER)
        grip = a+.21 if i%2 else b-.21
        fin(p,grip,y+.75,y+1.81,.196,.321,.057,BRASS)
    fin(p,w/2,y-.12,head,.147,.245,.074,SILVER)
    blade(p,metal,-w/2,w/2,y+3.02,.15,.142,.302,ZINC)
    p.panel(white,-w/2,w/2,y+2.955,y+3.032,.277,PALE)


def storefront(p, l, r, head, grade, seed, lit=True):
    """Recessed display niches. Several bays share one lit shop."""
    w = r-l
    n = max(1,round(w/3.25))
    pitch = w/n
    for i in range(n):
        a,b = l+i*pitch,l+(i+1)*pitch
        # Follow the outer pavement, which climbs almost three metres at
        # the south-west corner. Elevations sampled from heightAt at 1/8
        # intervals, 25 cm in front of each shop, relative to the DEM anchor.
        if isinstance(grade,tuple):
            s = (i+.5)/n*(len(grade)-1)
            j = int(s)
            y = grade[j]+(s-j)*(grade[j+1]-grade[j])
        else:
            y = grade
        k = (seed*7+i//3*5)%11
        gain = .89+.14*sin(i+seed)
        face = retail[(k+i%2)%4] if lit and k < 8 else retail[6+k%2]
        shade,top = ((0x574f48,0xd2bf94), (0x42575e,0x90b1b8),
                     (0x584646,0xbfabb0), (0x3f515b,0x7c959d))[k%4]
        pane(p,face,a,b,-.87,head,.154,shade,top,gain)
        if lit:
            # A slim transom, a hanging rail, pools of display light and
            # irregular-height plinths, without invented tenant signs.
            y0 = head-.86
            p.panel(warm if k%4 else cool,a+.08,b-.08,y0-.37,y0,.19,0xa69784)
            p.panel(metal,a,b,head-.71,head-.54,.208,INK)
            if k%3:
                # A row of ceiling downlights visible in reflection. Vary the
                # shelf spacing between shops sharing the same display case.
                level = head-1.64-.17*(k%3)
                p.panel(brass,a+.27,b-.27,level,level+.081,.211,BRASS)
                for j in (1, 2):
                    x = a+pitch*j/3
                    p.panel(white,x-.116,x+.116,level-.11,level+.055,.216,CREAM)
            if k < 8 and i%5 != 1:
                q = a+pitch*.15
                h = min(head-2.56,y+1.16+.38*cos(i*.75+seed))
                p.panel(washes[7],q,b-.24,-.49,h,.186,0x66574d,.71)
                p.panel(brass,q+.13,b-.35,h-.27,h-.19,.206,BRASS)
                p.panel(dim,q,b-.24,h,h+.14,.197,CAP)
                for j in range(2):
                    x = q+.16+j*pitch*.32
                    mat = warm if (i+seed+j)%5 == 0 else dim if j else steel
                    height = .41+.49*abs(sin(i*2+j+seed))
                    # Sculpted, tapered display stands behind the glass.
                    u = x+pitch*.19
                    c = STONE_TINT[(seed+j+i)%4]
                    mat.add([p(x,h+.14,.193),p(u,h+.14,.193),p(u-.11,h+height,.193),
                             p(x+.11,h+height,.193)],c)
                    p.panel(brass,x+.05,u-.05,h+height,h+height+.073,.198,CAP)
            x = a+pitch*.51
            p.panel(metal,x-.04,x+.04,-.49,head,.22,INK)
        fin(p,a,-.62,head,.13,.268,.137,ZINC if (i+seed)%3 else SILVER)
    fin(p,r,-.62,head,.13,.268,.13,ZINC)
    if lit:
        blade(p,metal,l,r,head-.33,.28,.09,.335,INK)
        p.panel(warm,l,r,head-.385,head-.327,.29,HONEY)


STONE_TINT = (0xa49274, 0xc0bdb0, 0x70524a, 0x44545f)


def portal_light(p, w, y, d):
    # Abstract blue/green blocks above the entrance lintel in the hotel's
    # exterior photograph. Only the fixed, verified place name is lettered.
    p.box(metal,0,y,d,w,.98,.32,INK)
    p.letters(white,'TIMES SQUARE',w*.76,y+.51,d+.188,PALE)
    for i in range(17):
        x = (i-8)*w/17
        h = y+1.1+(.5+.5*sin(i*.72))*.55
        color = 0x388ba8 if i < 10 else 0x4da99b
        p.panel(glass,x-.39,x+.39,h-.11,h+.29,d,color)
        p.panel(cool,x-.29,x+.29,h-.07,h+.035,d+.031,0x91bed1)
        if i%2:
            p.panel(metal,x-.13,x+.13,h-.29,h+.57,d+.039,color)


def gate_one(p, w):
    # The tall glazed stair hall between department store and hotel. Separate
    # floor plates behind the glass and crosswise escalator silhouettes.
    end = w/2
    pane(p,galleries[6],-end,end,-.43,27.92,.117,0x718184,0xc5cec8)
    for i in range(5):
        y = 5.54+4.38*i
        pane(p,galleries[6],-end,end,y+.44,y+4.3,.142,0x667c85,0xb1bdba,.89)
        p.panel(warm,-end,end,y,y+.32,.153,CREAM)
        p.panel(metal,-end,end,y+.32,y+.49,.165,ZINC)
        a,b = (-5.6,5.6) if i%2 == 0 else (5.6,-5.6)
        for offset,thick,mat,c in ((.46,.55,pewter,0xb3aa97), (1.02,.115,cool,PALE),
                                   (1.75,.093,metal,INK)):
            coords = [(a,y+offset), (b,y+3.66+offset), (b,y+3.66+offset+thick),
                      (a,y+offset+thick)]
            mat.add([p(x,h,.187) for x,h in coords][::1 if i%2 == 0 else -1],c)
    for i in range(8):
        x = -end+i*w/7
        fin(p,x,5.47,28.1,.09,.32,.109,ZINC)
    for i in range(10):
        y = 6.35+2.14*i
        p.panel(metal,-end,end,y,y+.077,.244,SLATE)
    blade(p,metal,-end,end,28.02,.42,-.48,.58,SILVER)
    doorway(p,10.4,.29,5.43)
    for sign in (-1,1):
        fin(p,sign*5.46,.05,5.63,.11,.36,.32,SILVER)
    p.box(metal,0,5.1,1.32,11.65,.19,2.53,SILVER)
    for j in range(-3,4):
        p.box(metal,j*1.8,5.32,1.26,.08,.19,2.46,ZINC)
    p.box(white,0,5.025,2.51,11.48,.076,.079,PALE)
    portal_light(p,9.2,5.35,2.32)


def ribbon(p, w):
    """The hotel veil bends forward through a quarter circle into an awning."""
    end = min(5.94,w*.464)
    # The hotel wall sits 2.6 m behind the veil. Its dark framed recess and
    # mast continue above the upper edge of the suspended screen.
    p.panel(glass,-end,end,28.84,55.15,-1.45,DARK)
    for j in range(6):
        x = -end+.25+j*(2*end-.5)/6
        right = x+(2*end-.5)/6-.08
        pane(p,reflections[j],x,right,49.53,54.67,-1.39,DARK,SLATE)
        if j in (1,2,4):
            p.panel(rooms[4+j%2],x,right,50.23,52.16,-1.29,0x8a8f82)
        p.panel(metal,x,right,52.21,52.38,-1.22,ZINC)
    p.box(metal,0,54.68,-1.92,end*2,.53,1.13,INK)
    for sign in (-1,1):
        p.box(metal,sign*(end-.18),28.2,-1.78,.36,26.9,1.12,INK)
    p.box(metal,-end*.65,48.22,-1.14,.51,6.74,.54,SILVER)

    # Use ten ribs connected by tight transverse seams and warm node lamps.
    radius, knee, setout = 3.98, 11.36, .79
    curve = [(knee-radius*sin(i*pi/16),setout+radius*(1-cos(i*pi/16))) for i in range(8,-1,-1)]
    profile = [(7.38,9.46),*curve]+[(knee+i*2.385,setout) for i in range(1,17)]
    def span(mat, l, r, a, b, color, dz=0, dy=0, gain=1):
        y,d = a
        t,f = b
        mat.add([p(l,y+dy,d+dz),p(r,y+dy,d+dz),p(r,t+dy,f+dz),p(l,t+dy,f+dz)],color,gain)

    pitch = 2*end/9
    for i,(a,b) in enumerate(zip(profile,profile[1:])):
        # The normal shifts from forward to upward. The reverse skin is seen
        # beneath the ribbed soffit when walking under the canopy.
        y,d = a
        t,f = b
        length = hypot(t-y,d-f)
        outer = (t-y)/length
        up = (d-f)/length
        color = 0x98a6ae if i < 9 or i >= 16 else 0x536a70
        span(roofs[1 if i in (9, 10, 14, 15, 16) else 2],-end,end,a,b,color,
             gain=.93+.12*cos(i*.35))
        if i < 10:
            span(metal,end,-end,a,b,ZINC,-outer*.09,-up*.09)
        if i < 16:
            # Fragmented highlights across the darker reflected storefronts.
            start = (y+(t-y)*.58,d+(f-d)*.58)
            stop = (y+(t-y)*.66,d+(f-d)*.66)
            for j in range(9):
                if (i*11+j*17)%7 < 2:
                    x = j*pitch-end
                    span(brass if i%3 else cyan,x+.14,x+pitch*.78,start,stop,
                         0x678075,.029*outer,.029*up)
        step = (y+(t-y)*.047,d+(f-d)*.047)
        span(metal,-end,end,a,step,DARK,.022*outer,.022*up)
        for j in range(10):
            x = j*pitch-end
            span(metal,x-.055,x+.055,a,b,SILVER,.058*outer,.058*up)
            if i >= 9 or i%2 == 0:
                start = (y+(t-y)*.28,d+(f-d)*.28)
                stop = (y+(t-y)*.42,d+(f-d)*.42)
                span(white if j%3 else warm,x-.072,x+.072,start,stop,HONEY,.079*outer,.079*up)
    for side in (-1,1):
        x = side*end
        fin(p,x,knee-.03,49.61,.12,setout+.19,.17,ZINC)
    hotel_entrance()


def hotel_entrance():
    # A separate low map volume shares edges 58, 59 and 60 with the podium.
    # Keep all three street-facing sides, the existing step, central door
    # and little rain canopy. Bring the hotel fascia to the actual street.
    for wall,(edge,w) in enumerate(edges(ENTRANCE)):
        if wall < 3:
            continue
        p = Plane(edge,w/2)
        l,r = -w/2,w/2
        if wall != 4:
            storefront(p,l,r,5.91,.14,wall+6)
            p.panel(metal,l,r,5.85,7.35,.127,0x777d7b)
            p.panel(roofs[2],l,r,5.97,7.04,.19,0x869594)
            p.panel(warm,l,r,5.89,6.035,.27,HONEY)
            blade(p,metal,l,r,7.16,.19,-.27,.37,SILVER)
            for i in range(5):
                x = l+i*w/4
                fin(p,x,5.76,7.36,.09,.30,.12,SILVER)
            continue

        # The baked central stair portal is 3.54 m wide. Centre the two
        # glazed bays on either side of its brick pilasters, on the same wall.
        p.panel(steel,-1.86,1.86,-.17,5.95,.046,0x405156)
        for side in (-1,1):
            x = side*1.93
            p.panel(brass,x-.047,x+.047,.56,5.79,.417,0xc3ab7e)
            center = side*(w/4+1.01)
            door = Plane(p,center)
            span = w/2-2.35
            doorway(door,span,.30-.1*side,5.81)
            for x in (side*1.93,side*(r-.131)):
                fin(p,x,.01,6.12,.01,.39,.257,SILVER)
        p.panel(metal,l,r,5.89,7.36,.13,0x747f7e)
        p.panel(roofs[2],l,r,6.07,7.14,.17,0x899396)
        for j in range(10):
            x = (j/9-.5)*w
            fin(p,x,6.06,7.24,.08,.36,.171,SILVER)

        # The returning canopy floats above the retained 7 m solid. Its
        # metal soffit clears the ground and the original small projection.
        p.box(metal,0,6.15,.83,w+.1,1.12,2.72,0x8e9697)
        p.box(metal,0,7.199,-3.11,w+.1,.143,10.7,0x637778)
        p.box(metal,0,6.39,2.22,w+.21,.14,.15,SILVER)
        p.box(metal,0,6.055,1.14,w-.43,.11,2.02,INK)
        for i in range(-4,5):
            x = i*w/9
            p.box(metal,x,5.979,1.14,.066,.09,2.02,ZINC)
            for d in (.42,1.81):
                p.box(warm,x,5.954,d,.19,.112,.18,PALE)
        p.box(white,0,6.004,2.15,w-.39,.071,.106,CREAM)
        p.panel(white,l+.24,r-.24,6.41,6.66,2.314,0xd6d5cc)
        p.panel(brass,l+.24,r-.24,6.28,6.41,2.307,0xa09582)
        p.panel(roofs[2],l+.11,r-.11,6.69,7.12,2.25,0x798b92)
        for j in range(10):
            x = (j/9-.5)*(w-.38)
            p.panel(metal,x-.045,x+.045,6.66,7.14,2.31,ZINC)
        for side in (-1,1):
            x = side*(r-.14)
            p.box(metal,x,.04,.279,.35,6.08,.31,SILVER)
            for u in (x-.105,x+.105):
                metal.add([p(u,4.94,.27),p(u,6.13,2.02),p(u,6.14,1.47),
                           p(u,5.3,.27)][::1 if u < x else -1],SILVER)


def gallery(p, w, index):
    # The atrium screen follows the source arc one edge at a time. Lit interior
    # fascias, slender guards and diagonal braces sit *behind* the blue grid.
    for j in range(5):
        y = 5.61+4.72*j
        k = (index+2*j)%9
        pane(p,galleries[k%6],0,w,y,y+4.72,.125,
             0x58727a,0xb8c4b9,.89+.13*cos(k))
        p.panel(warm,0,w,y+.07,y+.67,.157,0xc8b898,.95)
        p.panel(brass,0,w,y+.63,y+.84,.196,0x718480)
        p.panel(white,0,w,y+.84,y+.94,.188,0xd6c5ae)
        p.panel(white if k%3 else warm,.125,w-.125,y+3.88,y+4.08,.169,CREAM)
        p.panel(metal,0,w,y+1.73,y+1.794,.189,0xa1a89e)
        for x in (w*.22,w*.81):
            p.panel(metal,x-.034,x+.034,y+.83,y+1.75,.195,BRASS)
        if 4 <= index <= 7:
            # Sloping inner railing visible between the outer horizontal rails.
            a,b = ((index-4)*.61, (index-3)*.61)
            if j%2:
                a,b = 2.44-a,2.44-b
            for step,height,mat,c in ((.68,.27,brass,0xa2947e),
                                      (1.54,.084,dim,0x877a60)):
                mat.add([p(0,y+a+step,.206),p(w,y+b+step,.206),
                         p(w,y+b+step+height,.206),p(0,y+a+step+height,.206)],c)
        if index in (0,1,2,8,9,10) and j != 4:
            a,b = (0,w) if (index+j)%2 == 0 else (w,0)
            metal.add([p(a,y+.16,.222),p(b,y+4.14,.222),p(b,y+4.42,.222),
                       p(a,y+.44,.222)][::1 if a < b else -1],0x889892)
        for h in (y+.22,y+2.61):
            p.panel(metal,-.025,w+.025,h,h+.108,.268,DARK)
            p.panel(cool,.008,w-.008,h+.113,h+.268,.284,0x7bbdda)
    fin(p,0,5.6,EAVE,.111,.37,.119,0x617879)
    p.panel(metal,w/2-.027,w/2+.027,5.6,EAVE,.245,ZINC)
    blade(p,metal,0,w,EAVE-.43,.34,-.14,.56,SLATE)
    p.panel(cool,0,w,EAVE-.55,EAVE-.437,.32,0xace1f6)


def rotunda():
    # Full-height northern arc, returns and a low drum behind the mall parapet.
    for i,(p,w) in enumerate(edges(ATRIUM)):
        lo = -.44 if i < 13 else PODIUM-.44
        pane(p,glass,-.02,w+.02,lo,EAVE,.094,0x314d5a,0x789fa1)
        if i < 13:
            gallery(p,w,i)
            if 4 <= i <= 9:
                for k in (0,1):
                    x = k*w/2
                    pane(p,vestibule[(2*i+k+4)%6],x,x+w/2,-.11,3.52,
                         .146,0x40565c,0xc2c4ae)
                    fin(p,x,.02,5.63,.11,.27,.089,SILVER)
                    p.panel(pewter,x,x+w/2,1.14,1.31,.19,0x92aaac)
                    p.panel(metal,x,x+w/2,.13,.22,.23,BRASS)
                    grip = x+.12 if k else x+w/2-.12
                    fin(p,grip,.95,1.9,.18,.32,.061,BRASS)
                    p.panel(galleries[3+(k+i)%3],x+.067,x+w/2-.067,3.64,5.32,.178,0xc6ac7b)
                    p.panel(white,x+.143,x+w/2-.143,5.02,5.13,.214,PALE)
                p.panel(metal,0,w,3.32,3.62,.24,0x637072)
                p.panel(white,0,w,3.31,3.38,.261,PALE)
            else:
                storefront(p,0,w,5.65,.07,i)
        else:
            p.panel(galleries[7],0,w,PODIUM+.41,EAVE-.85,.14,0x4f6868)
            fin(p,0,PODIUM,EAVE,.091,.23,.11,ZINC)
            blade(p,metal,-.04,w+.04,EAVE-.28,.21,-.1,.36,SLATE)
    # Dot-like light rails below an illuminated curved place name.
    def arc(u, y, d):
        a = -u/21
        return AX+sin(a)*(21+d), y, AZ-cos(a)*(21+d)
    Plane(arc).letters(white,'TIMES SQUARE',23.1,30.97,.63,PALE)

    # Radial laminated awning with downlights and a hanging entry sign.
    for j in range(-4,4):
        a,b = j*1.94-.05,(j+1)*1.94+.05
        for y,d,f,mat,c in ((5.56,-.73,3.37,metal,0x737f81), (5.96,3.37,-.73,glass,0x65939e)):
            mat.add([arc(a,y,d),arc(b,y,d),arc(b,y,f),arc(a,y,f)],c)
        p = Plane(arc)
        p.panel(metal,a,b,5.56,5.96,3.37,0x495a5e)
        p.panel(white,a,b,5.58,5.74,3.409,CREAM)
        p.box(metal,a,5.45,1.29,.124,.30,4.04,SILVER)
        p.box(warm,(a+b)/2,5.51,2.75,.49,.061,.15,PALE)
    # Removable light installation, abstract colour bars.
    for i in range(-12,13):
        x = i*.50
        b = 6.21+.15*(i%4)
        h = .91+.31*sin(i*.76)
        Plane(arc).panel(glass,x-.25,x+.25,b,b+h,1.17,0x318a90 if i < 0 else 0x3d7aa5)
        Plane(arc).panel(cyan,x-.185,x+.185,b+.19,b+.41,1.21,0x7cb5ce)
    dome()


def dome():
    # Slightly asymmetric glazing fans down to the existing polygon. Reflections
    # change with each ring. Dark meridian bars return to a raised circular cap.
    def point(xz, r, y):
        x,z = xz
        # The rim follows the site cut-out. Converge to a round top oculus.
        shift = min(1, (1-r)*1.3)
        reach = r*(1-shift+shift*20.46/hypot(x-AX,z-AZ))
        return AX+(x-AX)*reach, y, AZ+(z-AZ)*reach
    rings = [(1.,EAVE),(.81,35.16),(.61,36.84),(.41,38.01),(.205,38.73)]
    for i,(p,q) in enumerate(zip(ATRIUM,ATRIUM[1:]+ATRIUM[:1])):
        w = hypot(p[0]-q[0],p[1]-q[1])
        r = (p[0]+(q[0]-p[0])*.174/w,p[1]+(q[1]-p[1])*.174/w)
        for j,((a,y),(b,t)) in enumerate(zip(rings,rings[1:])):
            # Plan is clockwise viewed in X,Z. The weather face looks up.
            roofs[0].add([point(p,a,y),point(p,b,t),point(q,b,t),point(q,a,y)],
                      (0x69969f,0x528296,0x7299a0,0x87a6ad)[j],.87+.17*sin(i*.49+j))
            metal.add([point(p,a,y+.105),point(p,b,t+.105),point(r,b,t+.105),
                       point(r,a,y+.105)],INK)
            f = .057
            metal.add([point(p,a,y+.052),point(p,a+(b-a)*f,y+(t-y)*f+.052),
                       point(q,a+(b-a)*f,y+(t-y)*f+.052),point(q,a,y+.052)],DARK)
        c = point(p,.205,38.73)
        d = point(q,.205,38.73)
        a = point(p,.208,DOME_H)
        b = point(q,.208,DOME_H)
        metal.add([d,c,a,b],SLATE)
        metal.add([a,(AX,DOME_H,AZ),b],0x424e54)


def stair_terrace(p, w):
    """Folded dark fascia over the sloped clerestory under office A."""
    def high(u):
        return 30.6 + 5.1 * min(1, max(0, (u/w-.29)/.38))
    # The source edge kinks inwards at the western end. Shorten the rear
    # eave to keep it inside the service-street edge.
    def rear(u):
        return u*(w-2.20)/w
    n = 21
    grid = w/n
    for i in range(n):
        l,r = i*grid,(i+1)*grid
        a,b = high(l),high(r)
        mat = galleries[7] if i in (1,5,8,10,11,12,13,14,15,16,17) else roofs[7]
        mat.add([p(l,PODIUM-.14,-.02),p(r,PODIUM-.14,-.02),p(r,b,-.02),p(l,a,-.02)],
                0x759497 if i%3 else 0x89a3a2)
        for j in (.12,.58):
            h = PODIUM+(a-PODIUM)*j
            t = PODIUM+(b-PODIUM)*j
            glass.add([p(l,h,.08),p(r,t,.08),p(r,t+.12,.08),p(l,h+.12,.08)],DARK)
        fin(p,l,PODIUM-.04,a+.06,-.075,.22,.16,SILVER)
        for bottom,top,d,c in ((-.15,.48,1.51,0x55555b), (.48,.71,1.6,0x8c9390)):
            metal.add([p(l,a+bottom,d),p(r,b+bottom,d),p(r,b+top,d),p(l,a+top,d)],c)
        # An overhead folded ledge and returning roof towards the office.
        metal.add([p(l,a-.15,-.23),p(r,b-.15,-.23),p(r,b-.15,1.51),p(l,a-.15,1.51)],ZINC,.59)
        metal.add([p(l,a+.71,1.59),p(r,b+.71,1.59),p(rear(r),b+.71,-12.6),
                   p(rear(l),a+.71,-12.6)],0x515961)
        (warm if 8 <= i <= 16 else cool).add([p(l,a-.5,.15),p(r,b-.5,.15),
                                              p(r,b-.24,.15),p(l,a-.24,.15)],CREAM)
        if i in (0,n-1):
            u,h = (r,b+.69) if i else (l,a+.69)
            glass.add([p(u,PODIUM,1.53),p(rear(u),PODIUM,-12.6),p(rear(u),h,-12.6),
                       p(u,h,1.53)][::1 if i else -1],DARK)
        metal.add([p(rear(r),PODIUM-.2,-12.58),p(rear(l),PODIUM-.2,-12.58),
                   p(rear(l),a+.7,-12.58),p(rear(r),b+.7,-12.58)],DARK)


def art_screen(p, x, w, y, h, seed):
    """Abstract enamel inserts in the advertising recesses, no campaign art."""
    a,b = x-w/2,x+w/2
    p.panel(metal,a-.18,b+.18,y-.21,y+h+.21,.27,INK)
    kind = seed%4
    pane(p,washes[4+kind%2],a,b,y,y+h,.31,0x152e40,0x568192)
    if kind == 0:
        # Interlaced ribbons in the proportions of the tall recessed displays.
        for i in range(12):
            l = a+w*(i+.12)/12
            r = l+w*.059
            t = i/11
            low = y+h*(.14+.21*(1+sin(t*5+seed*.64)))
            high = y+h*(.74+.16*cos(t*4.23))
            pane(p,brass if i%3 == 0 else washes[5],l,r,low,high,.349,0x70504a,0xc7ad87)
    elif kind == 1:
        for i in range(11):
            u = w*(.15+.22*(i%4)/3)
            b0 = y+h*(.15+i*.061)
            v = h*(.021+.1*(i%3))
            mat = steel if i%3 == 0 else brass
            mat.add([p(x-u,b0,.349),p(x+.67*u,b0+v,.349),
                     p(x+u,b0+v+h*.028,.349),p(x-.69*u,b0+h*.034,.349)],0x96694d)
    else:
        # A fan of glazed ceramic forms around a small luminous disk.
        cy = y+h*(.61 if kind == 2 else .39)
        for j in range(12):
            c = 2*pi*j/12+.14
            def point(t, r, d):
                return p(x+w*r*cos(t),cy+h*.58*r*sin(t),d)
            mat = cyan if kind == 2 and j%4 == 0 else brass
            mat.add([point(c,.11,.361),point(c+.14,.39,.361),
                     point(c+.32,.22,.361)],0xa9c2b2)
        white.add([p(x,cy-.37,.39),p(x+.37,cy,.39),p(x,cy+.37,.39),p(x-.37,cy,.39)],CAP)
    p.panel(warm,a+.07,b-.07,y+h-.19,y+h-.03,.35,HONEY)


def slit(p, center, w, y, top, seed):
    l,r = center-w/2,center+w/2
    p.panel(metal,l-.102,r+.102,y,top,.166,INK)
    pane(p,reflections[seed%8],l,r,y,top,.202,0x3c5055,0x708886)
    if seed%3 != 1:
        low = top-6.86 if seed%2 else top-9.23
        p.panel(rooms[4+seed%2],l,r,low,low+4.36,.222,0x978677)
        p.panel(warm,l+.058,r-.058,low+3.88,low+4.18,.245,0xceb081)
    for i in range(1,7):
        h = y+i*(top-y)/7
        p.panel(metal,l,r,h,h+.083,.252,ZINC)
    n = max(1,round(w/.99))
    for i in range(n+1):
        x = l+i*w/n
        p.panel(metal,x-.047,x+.047,y,top,.27,ZINC if i%2 else SILVER)


def plaza_bays(p, w, i):
    b = 5.61
    p.panel(stone,-.025,w+.025,b,PODIUM+.82,.13,0x847c72)
    # Narrow split panes alternating with polished stone piers.
    n = max(1,round(w/8.9))
    span = w/n
    for j in range(n):
        a,l = j*span,(j+1)*span
        x = a+span*.5
        color = (0xb1a695,0xa59b8d,0xb4aca3)[(i+j)%3]
        pane(p,washes[(j+i)%4],a+.04,l-.04,b,26.52,.147,color,0x958c82,.96)
        for u in (.25,.50,.75):
            v = a+u*span
            p.panel(stone,v-.013,v+.013,b,26.52,.163,SEAM)
        if (i,j) in ((56,1),(35,0),(35,n-1)):
            art_screen(p,x,span*.69,b+2.11,17.56,(2 if i == 56 else j*3))
        elif (i,j) == (35,1):
            # A tall illuminated display with two active floor bands.
            pane(p,galleries[5],a+.28,l-.22,b,25.84,.192,0x485451,0x768484)
            for k in (0,1):
                start = b+k*5.98
                p.panel(metal,a+.24,l-.24,start,start+.45,.218,INK)
                p.panel(warm,a+.4,l-.4,start+4.98,start+5.41,.23,0xc9ac8a)
                for m in range(5):
                    u = a+.43+m*(span-.86)/5
                    p.panel(stone,u,u+span*.115,start+.55,start+2.75,.242,
                            STONE_TINT[(m+k)%4],1.04)
            for t in range(1,4):
                fin(p,a+span*t/4,b,25.84,.18,.301,.084,ZINC)
        else:
            slit(p,x,span*(.431 if j%3 == 0 else .207),b,26.45,i+j)
            # A narrow wall wash above the fascia.
            p.panel(brass,a+.25,a+span*.22,b+.49,b+.71,.188,0x887967)
            p.panel(warm,a+.28,a+span*.2,b+.35,b+.56,.263,HONEY)
    for j in range(1,10):
        y = b+(26.52-b)*j/10
        p.panel(stone,0,w,y,y+.033,.165,SEAM)
    blade(p,metal,-.04,w+.04,b-.04,.28,.092,.395,0x68594b)
    p.panel(warm,0,w,b-.115,b-.045,.328,PALE)
    pane(p,glass,0,w,26.53,28.24,.176,0x425b62,0x739193)
    p.panel(metal,0,w,28.23,28.53,.225,DARK)
    if i == 35:
        stair_terrace(p,w)
    elif i in (56,57,62):
        # One setback lounge floor between the hotel and limestone base.
        for j in range(n):
            x = j*span
            for k in range(4):
                left = x+span*k/4
                right = left+span/4-.049
                pane(p,retail[4+(j+k+i)%4] if j%2 else galleries[7],
                     left,right,26.64,31.08,.237,0x304d56,0xa3b4ae)
                p.panel(metal,left-.05,left+.04,26.61,31.06,.282,SLATE)
            fin(p,x,26.53,31.17,.13,.38,.277,SILVER)
        p.panel(metal,0,w,27.56,27.73,.302,ZINC)
        blade(p,metal,0,w,31.04,.28,-2.75,.52,SILVER)
        p.panel(white,0,w,30.84,31.01,.418,PALE)


def department_store():
    # Preserve the bends rather than wrapping the east corner in a rectangle.
    roof(EAST,EAST_H,0x666965)
    for i,(p,w) in enumerate(edges(EAST)):
        p.panel(stone,-.025,w+.025,PODIUM-.1,EAST_H,0,0xb0a496)
        p.panel(metal,-.03,w+.03,EAST_H-.49,EAST_H,.052,0x6a6762)
        if w < 4.6:
            continue
        pane(p,stone,0,w,28.5,EAST_H-.51,.041,0x9c9287,0xcec0af)
        p.panel(stone,0,w,EAST_H-4.86,EAST_H-4.56,.067,SEAM)
        n = max(1,round(w/4.32))
        for j in range(n):
            a = w*(j+.38)/n
            if j%5 in (0,1):
                for k in (0,1):
                    x = a+k*.72
                    p.panel(glass,x,x+.36,28.85,39.43,.118,0x43535a)
            else:
                p.panel(dim if j%3 else glass,a-.73,a+1.33,34.01,35.79,.112,0x707373)
                p.panel(metal,a-.91,a+1.54,34,34.24,.184,DARK)
        if w > 18:
            blade(p,metal,0,w,40.88,.23,0,.44,CAP)
        if i == 7:
            # The north face of the department store carries the same name.
            Plane(p,w/2).letters(white,'TIMES SQUARE',w*.81,EAST_H-2.54,.283,PALE)
    Plane(world).box(metal,111,46.19,-15,36.6,.5,20,0x454850)


def lower_roofs():
    for q in (CINEMA, RETAIL):
        base = frame(q)
        top = q.top
        base.box(stone,0,PODIUM-.33,0,q.width,top-PODIUM+.33,q.depth,0xa89e91)
        for j,(p,w) in enumerate(elevations(q)):
            e = w/2
            p.panel(stone,-e,e,top-1.77,top,.048,0x797772)
            blade(p,metal,-e,e,top-.25,.32,0,.4,SILVER)
            n = max(3,round(w/5.26))
            for i in range(n):
                a = (-.5+i/n)*w
                fin(p,a,PODIUM,top-1.5,0,.29,.29,CAP)
                if q is RETAIL or j%2 == 0:
                    p.panel(dim if i%5 == 2 else glass,a+.3,a+w/n-.3,top-4.88,
                            top-2.14,.104,DARK)
                if q is CINEMA and j%2:
                    p.panel(metal,a+.5,a+w/n-.5,top-6.59,top-3.07,.044,0x454a4a)
                    for t in range(6):
                        b = top-6.44+t*.55
                        p.panel(metal,a+.5,a+w/n-.5,b,b+.21,.205,ZINC)
        # Two simple service housings and paired exhaust grids on each roof.
        for s in (-1,1):
            u = s*q.width*.237
            base.box(metal,u,top,.08,q.width*.28,.66,q.depth*.39,0x747773)
            for i in range(-3,4):
                base.box(metal,u,top+.655,i*q.depth*.043,q.width*.26,.19,.45,0x414743)


def service_wall(p, w, i):
    # Less glazing along the west service edge. The south side, seen when
    # walking over from the station, has a continuous retail arcade.
    south = i in (0,1,4,5,8,11,13,17)
    head = 6.36 if i in (11,13,17,23,68,73,80) else 5.59
    if w <= 4.8:
        if w >= 1.19:
            pane(p,glass,.09,w-.09,-.6,head,.179,DARK,SLATE)
        return
    color = CREAM if i in (73,80) else 0xc2b29f if south else 0xb8afa1
    if not south and i not in (66,68,73,80):
        pane(p,stone,0,w,head,PODIUM+.21,.149,0x85786d,color)
    blade(p,metal,0,w,head-.23,.3,.09,.365,0x6e685f)
    for y in (head+2.72,14.84,19.92,23.29):
        p.panel(stone,0,w,y,y+.072,.162,0x8f8376)
    n = max(1,round(w/9.2))
    for j in range(n):
        x = (j+.5)*w/n
        if south or i in (66,68,73,80):
            pane(p,washes[2+(j+i)%2],x-w/n*.496,x+w/n*.496,head,PODIUM+.21,.149,0x85786d,color)
        if (i,j) in ((11,2),(11,n-2),(17,4),(80,2),(73,1),(1,0)):
            art_screen(p,x,min(6.61,w/n*.72),head+1.85,16.8,i+j//2)
        elif (i+j)%5 in (0,1,4) or i in (80,73):
            slit(p,x,min(3.26,w/n*.27),head+.53,26.78,i+j)
        else:
            fin(p,x,head,27.47,.13,.307,.34,0xc9bfb0)
        if south or i in (68,73,80):
            p.panel(brass,x-w/n*.422,x-w/n*.309,head+.11,head+.52,.17,0x9b8a72)
            p.panel(white,x-w/n*.42,x-w/n*.31,head+.19,head+.34,.21,PALE)
    if i in (11,17,23):
        x = 64.6 if i == 11 else w*.584
        left = {11: (2.4,2.9,2.6,2.2,.6,-.1,0,0,0),
                17: (.6,.8,1.1,1.3,1.4,1.5,1.2,.7,.3)}
        right = {17: (-.2,-.1,-.1,0,0,.2,.4,.7,.9)}
        storefront(p,0,x-5.31,head,left.get(i,.08),i,south)
        storefront(p,x+5.31,w,head,right.get(i,.08),i+5,south)
        entry = Plane(p,x)
        doorway(entry,10.5,.08,head-.68)
        entry.box(metal,0,head-.87,1.39,11.8,.39,2.75,0x88796b)
        entry.box(warm,0,head-.943,2.41,11.3,.08,.085,PALE)
        for j in range(-3,4):
            entry.box(metal,j*1.73,head-.96,1.36,.12,.11,2.51,SILVER)
        for sign in (-1,1):
            fin(entry,sign*5.2,-.2,head,.12,.365,.31,SILVER)
    elif i in (73,68,80,66,13,5,1):
        grade = {13: (1.3,1.7,2,2.5,1.3,0,0,.1,.1),
                 66: (1.1,.7), 68: 1.5, 73: 1.56,
                 80: (0,0,.8,.5,.5,.7,1,1.5,1.6)}
        storefront(p,0,w,head,grade.get(i,.1),i)
    else:
        pane(p,glass,.42,w-.42,-.56,head-.27,.159,0x394647,0x748083)
        for j in range(max(1,round(w/3.33))):
            x = (j+.5)*w/max(1,round(w/3.33))
            fin(p,x,-.64,head-.23,.134,.265,.134,ZINC)


def podium_skin():
    for i,(edge,w) in enumerate(edges(RING)):
        # The authored finish hides the old crown and bands while leaving the
        # full streamed podium, baked signs and pavement collision in place.
        # The back of the 7 m entry and the two flanking walls coincide.
        base = 6.99 if 58 <= i <= 60 else -.93
        edge.panel(stone,-.035,w+.035,base,PODIUM+1.45,.093,0x928679)
        blade(edge,metal,-.036,w+.036,PODIUM+1.33,.18,-.44,.291,0x827e75)
        if 39 <= i < 52:
            continue
        if i in (35,36,56,57,62):
            plaza_bays(edge,w,i)
            if i == 57:
                # c_-14_10 already has a baked glass awning centred here.
                entry = Plane(edge,w*.5)
                doorway(entry,6.12,.08,5.35)
                storefront(edge,0,w/2-3.12,5.61,.08,i)
                storefront(edge,w/2+3.12,w,5.61,.08,i+4)
            else:
                grade = (.1,0,0,0,.3,1,1.8,2.1,1.8) if i == 35 else .14
                storefront(edge,0,w,5.61,grade,i)
        elif i in (37,38,52,53,54,55):
            # The two covered returns step back from the outer arc.
            if w > 1.7:
                storefront(edge,0,w,5.62,.07,i)
            else:
                pane(edge,retail[7],0,w,-.29,5.62,.156,0x3c4f54,0x7b9293)
                fin(edge,0,-.29,5.62,.143,.26,.15,ZINC)
            for k in range(5):
                y = 5.62+4.72*k
                pane(edge,galleries[7],0,w,y,y+4.72,.156,0x2b4a56,0x789a98)
                edge.panel(metal,0,w,y+.27,y+.78,.204,DARK)
                edge.panel(warm,.04,w-.04,y+4.09,y+4.24,.209,0xc1b191)
                edge.panel(cyan,0,w,y+.2,y+.33,.243,0x98cad8)
            fin(edge,0,5.61,29.26,.143,.26,.14,ZINC)
        elif i == 60:
            ribbon(Plane(edge,w/2),w)
        elif i == 64:
            gate_one(Plane(edge,w/2),w)
        elif i in (63,65):
            storefront(edge,0,w,5.71,.17,i)
            pane(edge,glass,0,w,5.71,27.86,.164,0x344c55,0x7d949b)
            for j in range(8):
                y = 5.92+2.74*j
                edge.panel(metal,0,w,y,y+.143,.236,ZINC)
        else:
            service_wall(edge,w,i)


def roof_garden():
    # Estimated location on the back of the podium, between the glass
    # rotunda, cinema and office B. Low enough to stay beneath the skyline.
    base = Plane(world,-42.8,52.45,cos(.106),sin(.106))
    y = PODIUM+.038
    base.box(stone,0,y-.11,0,43.1,.13,38.6,0x897365)

    def ring(cx, z, inner, outer, b, h, color, n=18, lamp=False):
        def xy(i, r, height):
            t = i*2*pi/n
            return base(cx+r*sin(t),height,z-r*cos(t))

        for i in range(n):
            j = i+1
            t = b+h
            stone.add([xy(i,outer,t),xy(i,inner,t),xy(j,inner,t),xy(j,outer,t)],color)
            mat = brass if lamp and i%3 == 1 else stone
            mat.add([xy(j,outer,b),xy(i,outer,b),xy(i,outer,t),xy(j,outer,t)],color,.77)

    def bush(x, z, b, r, h, tint, seed):
        # Five facets and a low crown, with small deterministic colour shifts.
        for i in range(5):
            t = seed+i*2*pi/5
            f = t+2*pi/5
            a = base(x+r*sin(t),b+h*.46,z-r*cos(t))
            c = base(x+r*sin(f),b+h*.46,z-r*cos(f))
            stone.add([c,a,base(x,b+h,z)],tint,.88+.24*cos(t))
            stone.add([a,c,base(x,b,z)],tint,.55)

    # A ring of pale flower beds, three shallow steps and a dark paved path.
    base.box(stone,.5,y+.024,-1,25.2,.23,25.2,0x87877c)
    for i,r in enumerate((12.5,12.1,11.7)):
        ring(.5,-1,11.23,r,y+.245+.18*i,.18,CAP,lamp=i == 1)
    ring(.5,-1,4.41,11.32,y+.245,.54,0x767771)
    ring(.5,-1,4.05,5.1,y+.759,.34,CREAM)
    base.box(stone,.5,y+.24,-1,6.52,.76,6.35,0x667246)
    for i in range(12):
        a = i*pi/6
        bush(.5+4.16*sin(a),-1+4.16*cos(a),y+1.01,.97,1.12,0xc8c39c,i*.77)
    bush(.5,-1,y+.98,3.04,3.16,0x85914e,.56)
    for side in (-1,1):
        x = side*17.6
        base.box(stone,x,y+.021,0,5.09,.62,34.75,0x5d723c)
        base.box(metal,x+side*2.46,y+.64,0,.13,.67,35.28,SLATE)
        base.box(warm,x-side*2.55,y+.47,0,.066,.084,34.64,HONEY)
        for j in range(11):
            z = (j-5)*3.12
            bush(x+cos(j),z,y+.64,1.6,1.36+abs(sin(j*3.7)),
                 (0x74844b,0x7e8b50,0x4a6a47,0x6a7935,0x9d5853)[(j+side)%5],j*.51)
            if j%3 == 1:
                base.box(metal,x,y+.68,z,.22,2.54,.22,0x685749)
                bush(x,z,y+2.49,1.83,2.48,0x658344,j*.82)
    # Curved shelter and small service doors on the side of the path.
    base.box(stone,-8.9,y+.06,15.31,11.54,2.58,4.28,0xb9a692)
    base.box(metal,-8.9,y+2.61,15.31,12.13,.27,4.85,ZINC)
    p = Plane(base,-8.9,13.11,-1,0)
    p.panel(dim,-3.22,3.22,y+.08,y+2.56,.024,SLATE)
    for i in range(-2,3):
        fin(p,1.59*i,y+.06,y+2.59,0,.107)
    for k in (-1,1):
        base.box(metal,8.96+k*3.61,y+.07,14.9,.18,2.81,.18,INK)
    for i in range(-3,3):
        x,z = 8.96,14.9
        def edge(k, drift):
            return base(x+drift,y+2.89+.61*cos(k*pi/6),z+k*.82)
        glass.add([edge(i+1,-5.17),edge(i+1,5.17),edge(i,5.17),edge(i,-5.17)],0x8a9b9e)
        a = round(y+2.89+.61*cos(i*pi/6),3)
        base.box(metal,x,a,z+i*.82,10.39,.111,.075,SILVER)


def build(output):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    office(A)
    office(B)
    hotel()
    lower_roofs()
    department_store()
    rotunda()
    roof_garden()
    podium_skin()
    plaza(world, metal)
    budget = {batch.name: batch.emit() for batch in FINISHES}
    print('Times Square', budget, sum(budget.values()), 'triangles')
    bpy.ops.export_scene.gltf(
        filepath=str(output), export_format='GLB', export_yup=True,
        export_normals=True, export_texcoords=True, export_tangents=False,
        export_materials='EXPORT', export_attributes=True, export_animations=False,
        export_lights=False, export_cameras=False)


if __name__ == '__main__':
    build(Path(sys.argv[sys.argv.index('--')+1]) if '--' in sys.argv else OUT)
