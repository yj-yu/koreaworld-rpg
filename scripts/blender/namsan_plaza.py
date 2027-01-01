"""Plaza and stair details for the N Seoul Tower mesh.

Coordinates are in metres east and south of the existing game anchor. The outer
corners, the north stair centre line and the two paved approaches use OpenStreetMap
ways 1214950316, 383097726, 1214950315 and 1214950319 (ODbL). The widths, risers,
portal depth, terraces, materials and lighting are estimates. See the source notes
in gen_hero_namsan_tower.py. No reference photography is embedded.
"""
import json
import math
import subprocess

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from shapely import constrained_delaunay_triangles
from shapely.geometry import LineString, Polygon, box
from shapely.geometry.polygon import orient

from hero_pbr import ROOT, rgb
from landmark_site import sync_site


ROOF = 11.
OUTLINE = [(-34.1, .6), (-25, 31), (33.3, 15), (32.6, 10.5), (37.7, 9.3), (34.1, -11), (25.2, -8.9),
           (23.1, -17.4), (25, -17.9), (21.5, -31.3), (17.4, -30.4), (13.6, -44.4), (-21.4, -35.1),
           (-25.2, -34.1), (-20.9, -19.6), (-17.5, -6.5), (-24.7, -4.4), (-24, -1.9)]


def unit(v):
    return v / np.linalg.norm(v)


# A flight replaces the strip of wall and roof between the mapped endpoints.
# Use the same cut in the slab, wall collision and walking surface.
S = np.array(OUTLINE[12])
ACROSS = unit(np.array(OUTLINE[11]) - S)
FLIGHT = np.array((-19.1, -27.6)) - S
HALF = 2.65
COUNT = 30
ENTRY = 5.61
LOW = .13
RISE = (ROOF - ENTRY - 2*LOW) / (COUNT - 3)


def level(i):
    return ENTRY + min(i, 2)*LOW + max(i-2, 0)*RISE


def stair(u, step):
    return tuple(S + u * ACROSS + FLIGHT * (step / COUNT))


LIP = [stair(HALF, 0), stair(HALF, COUNT), stair(-HALF, COUNT), stair(-HALF, 0)]
PLAN = OUTLINE[:12] + LIP + OUTLINE[13:]
END_WALL = 13
STAIR_WALLS = {12, 14}

# The east facade is on the lower of the two paved approaches.
EAST = 4
SIDE = np.array(OUTLINE[EAST+1])-OUTLINE[EAST]
WIDE = np.linalg.norm(SIDE)
RIGHT = unit(SIDE)
OUT = np.array((-RIGHT[1], RIGHT[0]))
MIDDLE = np.array(OUTLINE[EAST]) + SIDE / 2
THRESHOLD = 1.73
RISER = .16
TREAD = .32
DOOR = 3.08
LANDING = .96
STEPS = 5
FOOT = LANDING + TREAD * STEPS

# The sampled terrain crosses both doorways on a side slope. Let the uphill
# ends return into the pavement at a joint, keeping each stone tread level.
# Each row gives the actual exposed width, shared by the mesh and the walk.
EAST_ENDS = (-1.92, -.72, .49, 1.70, DOOR)
NORTH_STARTS = (.43, -1.13) + (-HALF,) * (COUNT-2)


def lower_outline():
    return [stair(HALF, 0), stair(HALF, 2),
            stair(NORTH_STARTS[1], 2), stair(NORTH_STARTS[1], 1),
            stair(NORTH_STARTS[0], 1), stair(NORTH_STARTS[0], 0)]


def east(u, v):
    return tuple(MIDDLE + u*RIGHT + v*OUT)


def quad(at, u0, u1, v0, v1):
    return [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)]


def site():
    # A projection onto the normal of the first riser handles the slight skew.
    normal = np.array((-ACROSS[1], ACROSS[0]))
    def slope(i, rise):
        x, z = stair(0, i)
        grad = normal * (rise*COUNT / np.dot(FLIGHT, normal))
        return [level(i), grad[1], -z, grad[0], -x, rise]
    start = east(0, FOOT)
    grade = -OUT * (RISER / TREAD)
    treads = [east(-DOOR, LANDING), east(-DOOR, FOOT)]
    for i, end in enumerate(EAST_ENDS):
        treads.extend([east(end, FOOT-i*TREAD), east(end, FOOT-(i+1)*TREAD)])
    floors = [
        dict(pts=PLAN, h=ROOF),
        dict(pts=lower_outline(), slope=slope(0, LOW)),
        dict(pts=quad(stair, -HALF, HALF, 2, COUNT), slope=slope(2, RISE)),
        dict(pts=quad(east, -DOOR, DOOR, 0, LANDING), h=THRESHOLD),
        dict(pts=treads,
             slope=[THRESHOLD - STEPS*RISER, grade[1], -start[1], grade[0], -start[0], RISER]),
    ]
    # One continuous rail, open only across the staircase landing. The
    # underside is above street level so it cannot block the approaches.
    rim = LineString(PLAN[END_WALL+1:] + PLAN[:END_WALL+1])
    rail = rim.buffer(.12, cap_style='flat', join_style='mitre')
    assert rail.geom_type == 'Polygon' and not rail.interiors
    walls = [
        dict(pts=quad(east, -3.54, -3.08, 0, 1.06), h=4.42),
        dict(pts=quad(east, 3.08, 3.54, 0, 1.06), h=4.42),
        dict(pts=quad(east, 3.73, 5.79, 0, 1.22), h=12.46),
        dict(pts=list(rail.exterior.coords)[:-1], low=ROOF-.15, h=ROOF+1.4),
    ]
    return floors, walls


def apply_bounds(row, _shapes):
    floors, walls = site()
    if len(row['coll']) not in (3, 3+len(walls)) or len(row.get('plat', [])) not in (1, len(floors)):
        raise ValueError('Unexpected tower footprints. Check before replacing them.')
    row['plat'] = floors
    row['walkSlope'] = True
    row['coll'][0]['pts'] = PLAN
    row['coll'][3:] = walls


def sync(write=False):
    sync_site('namsan-tower', apply_bounds, write)


# The stone size, tone and joints are estimates. The deck to the south
# and the paths through the trees are outside these mapped boundaries.
def paving(m):
    """Cut the paving on the game's 10 m grid and the diagonal of each cell."""
    query = """
    import './scripts/lib/world-static.mjs';
    import { NAMSAN_PAVING as site } from './public/props/hill-cover.js';
    import { SEOUL_HERO_LANDMARKS, SEOUL_ORIGIN } from './src/districts.js';
    import { heightAt } from './scripts/bake-props.mjs';
    const {lat,lon}=SEOUL_HERO_LANDMARKS.find(l=>l.id==='namsan-tower');
    const o=SEOUL_ORIGIN, x=(lon-o.lon)*o.kx, z=(o.lat-lat)*o.kz;
    const y=heightAt(x,z), ox=Math.floor(x/10)*10, oz=Math.floor(z/10)*10;
    const rows=Array.from({length:14}, (_,j)=>Array.from({length:14}, (_,i)=>
      heightAt(ox+(i-6)*10,oz+(j-10)*10)-y));
    if (Math.hypot(site.x-x,site.z-z)>.001) throw Error('Namsan paving origin changed');
    console.log(JSON.stringify([ox-x-60,oz-z-100,rows,site]));
    """
    x0,z0,grid,site_plan = json.loads(subprocess.check_output(
        ['node','--input-type=module','-e',query], cwd=ROOT))
    # Leave the raised part of the entrance to the stone treads. Cover the
    # unstepped corners at the foot of the north stair with the same pavers.
    floors,_ = site()
    lower = Polygon(site_plan['east']).difference(Polygon(floors[3]['pts']).union(Polygon(floors[4]['pts'])))
    upper = Polygon(site_plan['north']).union(Polygon(quad(stair,-HALF,HALF,0,2)).difference(Polygon(lower_outline())))
    area = lower.union(upper)
    laid = 0.
    for j in range(len(grid)-1):
        for i in range(len(grid[j])-1):
            x,z = x0+i*10, z0+j*10
            if not area.intersects(box(x,z,x+10,z+10)):
                continue
            a,b,c,d = (x,z), (x+10,z), (x,z+10), (x+10,z+10)
            h,k = grid[j][i:i+2]
            l,n = grid[j+1][i:i+2]
            for corners,base,dx,dz in [((a,b,c),h,k-h,l-h), ((b,c,d),k+l-n,n-l,n-k)]:
                tile = Polygon(corners).intersection(area)
                for tri in constrained_delaunay_triangles(tile).geoms:
                    if tri.area < 1e-6:
                        continue
                    pts = list(orient(tri,sign=-1).exterior.coords)[:3]
                    uv = [((u-x)/10, (v-z)/10) for u,v in pts]
                    # One paving skin, clear of the ground by less than two
                    # centimetres. Walking continues on the same height field.
                    m.face([(u,base+dx*s+dz*t+.016,v) for (u,v),(s,t) in zip(pts,uv)],
                           'deck', [(s,1-t) for s,t in uv], shade=.88)
                    laid += tri.area
    if abs(laid-area.area) > .01:
        raise ValueError('Incomplete plaza coverage')


def paint_plaza(a):
    """Use the free rectangles in the existing 1024 px atlas."""
    # Wood fins, brushed metal, illuminated guide strips and stair nosing.
    r = a.region('wood', 232, 802, 52, 222, (.22, 4)).fill('#9c5835', .51)
    rng = np.random.default_rng(2016)
    r.shade(1 + rng.normal(0, .078, (1, r.w)) + .038*np.sin(r.X*198+r.Y*1.5))
    r.light(.15, '#ffd4a5')
    r = a.region('silver', 284, 802, 52, 140, (.95, 3)).fill('#c6c9c6', .34, .24)
    r.shade(.95 + .05*np.sin(r.X*58))
    r.light(.22, '#fff0d9')
    a.region('amber', 284, 942, 52, 40, (1, 1)).fill('#fff5dc', .35).glow[:] = rgb('#ffdfab')
    a.region('violet', 284, 982, 52, 42, (1, 1)).fill('#725373', .36).glow[:] = rgb('#e16cb7')
    r = a.region('tread', 336, 802, 296, 42, (5.3, .32)).fill('#acaaa3', .78)
    r.shade(.94+rng.normal(0, .043, r.X.shape))
    for x in np.arange(0, 5.3, 1.06):
        r.paint(x, 0, x+.016, .32, '#757572', -.008)
    for y in (.04, .07):
        r.paint(0, y, 5.3, y+.013, '#56585b', -.005)
    r.light(.13, '#ffeed5')
    # The glazed lift cage. Each storey has a darker recess and two steel tracks.
    r = a.region('lift', 336, 844, 108, 180, (2.06, 3.)).fill('#204052', .105, .22)
    t = r.Y/3.
    r.shade(.9+.38*t+.15*np.cos(4*r.X+2*r.Y))
    r.light(.68 + .2*t, '#c9ebff')
    for x in (.02, .45, 1.03, 1.6, 2.04):
        r.paint(x-.036, 0, x+.036, 3, '#526369', .015, .4, .4, '#31353b')
    for y in (0, 2.87):
        r.paint(0, y, 2.06, y+.13, '#3e484b', .025, .46, .54, '#1b1f21')
    for y in (.25, 2.58):
        r.paint(.46, y, 1.60, y+.056, '#948297', .005, .29, .32, '#ff74dd')
    # Closed glass doors. Perspective lines run to a warm, recessed passage.
    r = a.region('entry', 444, 844, 188, 180, (2.5, 2.48)).fill('#1a2b32', .14, .18)
    x, y = r.X-1.23, r.Y-.89
    radius = np.hypot(x, y)
    wall = np.maximum(np.abs(x), .01)
    r.glow[:] = rgb('#0f1820')
    for j, tone in enumerate(('#385460','#342e32','#53616c','#724839','#354451','#302a27')):
        panel = (wall > .10+j*.18) & (wall < .26+j*.18) & (y < .17+wall*.94) & (y > -.11-wall*.6)
        r.color[panel] = rgb(tone)
        trim = panel & (np.abs(y+wall*.47) < .021)
        r.glow[trim] = rgb('#dbc5a0')
        r.color[trim] = rgb('#dfd3b0')
    for u in ((.25,.31),(.47,.51),(.72,.74),(.77,.87),(1.14,1.20)):
        for sign in [-1,1]:
            col = (x*sign>u[0]) & (x*sign<u[1]) & (y<.21+wall*.7) & (y>-.06-wall*.35)
            tone = rng.choice(['#d99758','#68a3ac','#cb735e','#fdd8ac'])
            r.color[col] = rgb(tone)*.56
            r.glow[col] = rgb(tone)*.75
    for j in range(5):
        k = .31+j*.16
        arc = (np.abs(radius-k)<.017) & (y>wall*(.85+.45*np.cos(32*x)))
        r.color[arc],r.glow[arc] = rgb('#ffdb90'),rgb('#ffd7a8')
    floor = y<-.14-wall*.58
    r.color[floor] = rgb('#746559')*(.8+.18*np.cos(21*x[floor]))[:,None]
    r.glow[floor] = r.color[floor]*.52
    reflection = np.clip(1-2.7*np.abs(x+.37*y-.59),0,1)
    r.color[:] += rgb('#57778c')*reflection[...,None]*.52
    r.paint(0,.01,2.5,.065,'#60686b',.025,.24,.4,'#322e2b')
    r.paint(.25,.76,2.25,.795,'#a4aaac',.007,.23,.11,'#3a4851')
    for u in (.14, 1.25, 2.36):
        r.paint(u-.022, 0, u+.022, 2.48, '#1b2227', .028, .4, .38, '#222832')
    for u in (1.17, 1.33):
        r.paint(u-.014, .74, u+.014, 1.33, '#cfd4d1', .068, .24, .5, '#846d4d')
    # The lettering is typeset here from the place name.
    r = a.region('portal', 632, 880, 392, 55, (5.8, .60)).fill('#dededc', .52, .1)
    ink = Image.new('L', (r.w, r.h))
    draw = ImageDraw.Draw(ink)
    label = 'SEOUL TOWER PLAZA'
    font = ImageFont.load_default(size=29)
    width = sum(draw.textlength(c, font=font) for c in label)
    dx = (r.w - width - 36) / (len(label)-1)
    cursor = 18.
    for char in label:
        draw.text((cursor, 6), char, font=font, fill=255, stroke_width=1)
        cursor += draw.textlength(char,font=font) + dx
    mask = np.asarray(ink, dtype=np.float32)/255.
    r.color[:] *= 1-.96*mask[...,None]
    r.height[:] = .012*mask
    r.glow[:] = rgb('#8f8b81') * (1-.92*mask[...,None])
    # Padlocks on the terrace rail. Preserve visible posts and the metal handrail.
    r = a.region('locks', 632, 935, 392, 89, (5.8, 1.1)).fill('#40464a', .51, .3)
    for i in range(840):
        x = rng.uniform(0,5.8)
        y = rng.uniform(.07,.93) * (.83+.15*math.sin(5*x))
        tone = rng.choice(['#be4760','#ec899b','#efba52','#c7d1c8','#94b9b6','#db5f52','#a63243'])
        r.paint(x-.008, y, x+.009, y+.108, '#bcbfc0', .018, .35, .6)
        r.paint(x-.04, y, x+.04, y+.065, tone, .035, .53, .18)
    for x in np.linspace(.02,5.78,5):
        r.paint(x-.02, 0, x+.02, 1.1, '#b7baba', .044, .36, .54)
    r.paint(0,1.015,5.8,1.1,'#c3c7c7',.047,.35,.5)
    r.light(.28, '#ffede2')


def add_stair(m):
    for i in range(COUNT):
        h = level(i)
        left = NORTH_STARTS[i]
        a, b = stair(left, i), stair(HALF, i)
        m.wall(b, a, h-RISE if i>2 else 5.28, h, 'stone', (0,.44), (0,.04), shade=.74)
        m.flat(quad(stair,left,HALF,i,i+1), h, 'tread', shade=(.81,.81,.96,.96))
        if left > -HALF:
            m.wall(a,stair(left, i+1),5.28,h,'stone',(0,.03),(0,.04),shade=.74)
    # The two handrails follow the steps rather than the top of the parapet.
    def point(u, i, height):
        x,z = stair(u, i)
        return (x, level(i) + height, z)

    for side in (1,-1):
        u = side*(HALF-.16)
        m.rod(point(u,0,.90), point(u,2,.90), .047, 'silver')
        m.rod(point(u,2,.90), point(u,COUNT-1,.90), .047, 'silver')
        for i in range(1,COUNT,4):
            m.rod(point(u,i,.90), point(side*HALF,i,.90), .032, 'dark')
            a, b = stair(side*(HALF-.02),i), stair(side*(HALF-.02),i+.57)
            h = level(i)+.34
            m.wall(*( (a,b) if side>0 else (b,a) ), h, h+.08, 'amber')


def guard(m, a, b, locked):
    length = math.dist(a,b)
    d = (b-a)/length
    out = np.array((-d[1],d[0]))
    at = lambda u,v: tuple((a+b)/2 + d*u + out*v)
    m.box(at, 0, 0, length+.3, ROOF-.15, ROOF+.3, .32, 'rib', bottom=True, u=(0,.9), v=(0,.4))
    span = 5.8 if locked else 12.
    parts = max(1,math.ceil(length/span))
    for i in range(parts):
        q,w = a+(b-a)*i/parts, a+(b-a)*(i+1)/parts
        for p1,p2 in ((q,w),(w,q)):
            m.wall(p1,p2,ROOF+.3,ROOF+1.4,'locks' if locked else 'rail',(0,length/parts/span))


def portal(m):
    # Closed glass portal under the name band. The curved return and inner
    # reveal are geometry so the ring has thickness in an oblique view.
    centre = -.46
    cy = THRESHOLD + .84
    def at(t, radius, depth):
        x,z = east(centre + math.cos(t)*radius, depth)
        return x, cy+math.sin(t)*radius, z

    angles = np.linspace(-.79, math.pi+.79, 23)
    for lo,hi in zip(angles,angles[1:]):
        m.face([at(lo,1.31,.31),at(hi,1.31,.31),at(hi,1.13,.31),at(lo,1.13,.31)], 'dark', shade=1.25)
        m.face([at(lo,1.31,.31),at(lo,1.31,0),at(hi,1.31,0),at(hi,1.31,.31)], 'steel')
        m.face([at(lo,1.13,.31),at(hi,1.13,.31),at(hi,1.13,.025),at(lo,1.13,.025)], 'dark')
    m.wall(east(centre-1.25,.02), east(centre+1.25,.02), THRESHOLD, THRESHOLD+2.48,'entry')
    for i, end in enumerate(EAST_ENDS):
        y = THRESHOLD-(STEPS-i)*RISER
        d = FOOT-i*TREAD
        m.wall(east(-DOOR,d),east(end,d),y-.26,y,'stone',(0,.51),(0,.042),shade=.74)
        m.flat(quad(east,-DOOR,end,d,d-TREAD),y,'tread')
        m.wall(east(-DOOR,d-TREAD),east(-DOOR,d),.35,y,'stone',(0,.04),(0,.14))
        m.wall(east(end,d),east(end,d-TREAD),.35,y,'stone',(0,.04),(0,.14))
    m.box(east,0,LANDING/2,2*DOOR,THRESHOLD-RISER,THRESHOLD,LANDING,'stone',u=(0,.5),v=(0,.04),top=False)
    m.flat(quad(east,-DOOR,DOOR,0,LANDING),THRESHOLD,'deck',[(0,0),(.52,0),(.52,.08),(0,.08)])
    for u in (-3.31,3.31):
        m.box(east,u,.53,.46,.31,4.04,1.06,'stone',u=(0,.06),v=(0,.42))
        m.box(east,u,1.09,.13,3.48,3.75,.08,'amber',bottom=True)
    m.box(east,0,.84,7.29,3.92,4.48,1.68,'silver',bottom=True)
    m.wall(east(-2.9,1.692),east(2.9,1.692),3.922,4.475,'portal')
    for u in (-2.48,0,2.48):
        m.flat(quad(east,u-.105,u+.105,1.26,1.46),3.914,'amber',up=False)


def lower_plaza(m):
    # Four levels above the lower approach. Bands separate the stairs in
    # front of the recessed curtain wall, with an enclosed lift to its right.
    w = WIDE/2
    for y0,y1 in ((0,4.22),(4.22,6.52),(6.52,8.8),(8.8,ROOF)):
        m.wall(east(-w,0),east(w,0),y0,y1,'glass',(0,.99),shade=.89)
    portal(m)
    for u in (-9.56,-6.81,8.51):
        m.box(east,u,.31,.18,-.25,4.22,.62,'steel')
    # Door frames underneath the canopy.
    for u in (-2.71,-1.79,1.1,2.0,2.78):
        m.box(east,u,.056,.072,THRESHOLD,3.94,.088,'steel')
    m.box(east,0,.06,6.13,3.78,3.88,.12,'steel')

    for x0,x1,d,height in [(-w,-3.65,1.1,4.22),(-w,3.62,1.46,6.52),(-6.9,3.62,1.26,8.8),
                            (-.4,3.62,1.25,10.89),(5.91,w,.88,4.22),(5.91,w,.88,6.52),(5.91,w,.88,8.8)]:
        m.box(east,(x0+x1)/2,d/2,x1-x0,height-.16,height+.09,d,'silver',bottom=True)
        if height<10:
            # Smoked glass fills only the bottom half of each open gallery.
            m.wall(east(x0,d),east(x1,d),height+.09,height+.94,'rail',(0,(x1-x0)/15))
            m.box(east,(x0+x1)/2,d,x1-x0,height+.93,height+.99,.065,'silver',bottom=True)
    for u in (-9.26,-6.83,-.4,2.58,7.25,9.98):
        m.box(east,u,.71,.13,4.21,ROOF,.15,'silver')
    for section in (-9.9,-5.62,-.27,9.12):
        for i in range(4):
            m.box(east,section+i*.245,.54,.122,4.24,10.97,.41,'wood',sides='wse',top=False)
    # The stair flights are seen beyond the balcony rail. The dark reveal
    # below the stringer is visible on the approach from the service walk.
    for start,stop,low,high in [(-4.6,2.7,4.48,6.53),(-7.45,.6,6.59,8.86),(-7.12,-.40,8.88,10.95)]:
        for i in range(12):
            a,b = start+(stop-start)*i/12, start+(stop-start)*(i+1)/12
            h = low+(high-low)*(i+1)/12
            m.flat(quad(east,a,b,.06,.85),h,'steel')
            m.wall(east(a,.85),east(b,.85),h-.27,h,'silver')
            m.wall(east(a,.06),east(a,.85),h-(high-low)/12,h,'steel')
        def pt(u,y):
            x,z = east(u,.85)
            return x,y,z
        for f in np.linspace(.05,.96,6):
            u,h = start+(stop-start)*f, low+(high-low)*f
            m.rod(pt(u,h-.15),pt(u,h+.75),.033,'steel')
        m.rod(pt(start,low+.75),pt(stop,high+.75),.055,'silver')
        m.rod(pt(start,low-.12),pt(stop,high-.12),.098,'silver')
    # Tall glazed return, visible from the northeast corner.
    levels = [1.2,4.21,6.52,8.8,11,12.35]
    for a,b in zip(levels,levels[1:]):
        m.box(east,4.76,.61,2.06,a,b,1.22,'lift',sides='wse',top=False)
    m.box(east,4.76,.61,2.13,12.35,12.46,1.29,'steel')
    for u in (3.74,5.78):
        m.box(east,u,1.23,.095,1.5,12.36,.072,'steel')
    for lo,hi in ((-w,3.53),(5.96,w)):
        for h in (6.15,8.47,10.72):
            m.wall(east(lo,.045),east(hi,.045),h,h+.046,'violet')


def galleries(m, a, b, north=False):
    # Timber sunscreen at the corners of the upper plaza, with posts,
    # projecting soffits and downlights. The downhill wing has a lower sill.
    length = math.dist(a,b)
    d = (b-a)/length
    side = np.array((-d[1],d[0]))
    def at(u,v):
        return tuple(a+d*u+side*v)

    spans = max(1, round(length/5.45))
    pitch = length/spans
    start = 5.95 if north else 4.2
    for level in (start,7.24,10.74):
        m.box(at,length/2,.4,length,level-.18,level+.04,.8,'silver',bottom=True)
    for i in range(spans):
        u = (i+.5)*pitch
        for x in (u-.58,u-.32,u-.06):
            m.box(at,x,.27,.13,start,10.71,.40,'wood',top=False,sides='wse')
        m.box(at,u+.16,.28,.16,start,10.75,.17,'silver',top=False)
        for h in (7.16,10.66):
            m.wall(at(u+.38,.813),at(u+1.06,.813),h-.04,h,'amber')
        if i%2==0:
            m.wall(at(i*pitch,.55),at((i+1)*pitch,.55),7.29,8.22,'rail',(0,pitch/12))
            m.box(at,u,.55,pitch,8.21,8.26,.076,'silver')
