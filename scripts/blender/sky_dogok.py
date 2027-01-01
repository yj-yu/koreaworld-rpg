"""Tower Palace Three, Tower G. Procedural Blender facade in the existing game envelope.
blender -b -t 1 --python-exit-code 1 -P scripts/blender/sky_dogok.py
Blender 4.3, Pillow and Node. The caller compresses and marks the resulting GLB.

https://www.skyscrapercenter.com/building/tower-palace-three-tower-g/733
The three exterior photographs (overall, overal2, lookup) show serrated bays,
white piers, blue-green glass, dark vent strips and uneven wing tops. The
listing gives 263.7 m to the tip, 262 m helipad and 250 m highest occupied
floor. The game keeps its rounded 264 m height and TOWER_PALACE_SPEC steps,
including their approximate symmetry. No apartment count is inferred from
the glazing. The door locations, glazing divisions, rooftop service plant,
pad markings and evening lighting are visual estimates. Original textures.
"""
import json
import math
import random
import subprocess
import sys
import tempfile
from pathlib import Path

import bpy
from mathutils import Vector
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
sys.dont_write_bytecode = True
sys.path.insert(0, str(ROOT / 'scripts/blender'))
from facade_batch import Batch, beam, rgb, shade

OUT = ROOT / 'public/models/heroes/tower-palace.glb'
SPEC = json.loads((ROOT / 'public/data/landmarks-meta.json').read_text())['specs']['TOWER_PALACE_SPEC']
SKIRT = SPEC['skirt']
TAU = math.tau
UP = Vector((0,1,0))
WHITE = (.765,.729,.662)
SILVER = (.432,.472,.493)
GREY = (.269,.303,.324)
DARK = (.071,.096,.103)
BRONZE = (.305,.203,.127)
AMBER = (.999,.714,.423)
BLUE = (.657,.834,.971)
RED = (.99,.038,.021)


def local(k, u, y, v):
    a = SPEC['a0'] + k*TAU/3
    c,s = math.cos(a),math.sin(a)
    return Vector((u*c-v*s,y,u*s+v*c))


def ground():
    """Extract the engine's own triangulation, only in the dodecagonal forecourt.
    Slope changes across the site are large compared with the entrance height.
    No terrain fitting, height map or asset builder is sent to the browser.
    """
    return json.loads(subprocess.check_output(['node','--input-type=module','-e',"""
import {readFileSync as read} from 'node:fs';
import {decodeTerrainTile, quadFlip} from './src/chunk-format.js';
import {sampleTri} from './src/streamer.js';
const site = JSON.parse(read('public/data/world-static.json')).heroLandmarks.find(v => v.id === 'tower-palace');
const {origin} = JSON.parse(read('public/chunks/manifest.json'));
const cx = (site.lon-origin.lon)*origin.kx, cz = (origin.lat-site.lat)*origin.kz;
const t = decodeTerrainTile(read('public/chunks/height_6_8.bin'),1);
const {n,x0,z0,cell,heights:H,cover} = t;
const y0 = sampleTri(H,n,n,x0,z0,cell,cx,cz,cover);
const triangles = [];
for (let j=0; j<n-1; ++j) for (let i=0; i<n-1; ++i) {
    const x = x0+i*cell-cx, z = z0+j*cell-cz;
    if (Math.abs(x+cell/2)>41+cell/2 || Math.abs(z+cell/2)>41+cell/2) continue;
    const a = n*j+i, p = [x,H[a]-y0,z], q = [x+cell,H[a+1]-y0,z];
    const r = [x,H[a+n]-y0,z+cell], s = [x+cell,H[a+n+1]-y0,z+cell];
    if (quadFlip(H,cover,a,n)) triangles.push([p,r,s], [p,s,q]);
    else triangles.push([p,r,q], [q,r,s]);
}
console.log(JSON.stringify(triangles));
"""],cwd=ROOT))


def apron(stone, triangles):
    # The former builder used a 12-sided plinth with a +15 degree vertex
    # offset before the -a0 world rotation. Keep the skirt at exactly -5 m.
    normals = [Vector((math.cos(a),0,math.sin(a)))
               for a in (j*TAU/12-SPEC['a0'] for j in range(12))]
    bound = 40.2*math.cos(TAU/24)
    for triangle in triangles:
        poly = [Vector(p)+UP*.055 for p in triangle]
        # Clip each actual DEM facet, preserving its slope and diagonals.
        for normal in normals:
            if not poly:
                break
            clipped = []
            for a,b in zip(poly,poly[1:]+poly[:1]):
                u,v = a.dot(normal)-bound,b.dot(normal)-bound
                if (u>0)!=(v>0):
                    clipped.append(a.lerp(b,u/(u-v)))
                if v<=0:
                    clipped.append(b)
            poly = clipped
        if len(poly)<3:
            continue
        for i in range(1,len(poly)-1):
            tri = (poly[0],poly[i],poly[i+1])
            if (tri[1]-tri[0]).cross(tri[2]-tri[0]).length < .0001:
                continue
            stone.faces.append(tuple(stone.vertex(v,shade(.79)) for v in tri))
            stone.uvs.extend([(v.x/8,v.z/8) for v in tri])
        for a,b in zip(poly,poly[1:]+poly[:1]):
            if any(max(abs(n.dot(a)-bound),abs(n.dot(b)-bound))<.0001 for n in normals):
                stone.panel([Vector((a.x,SKIRT,a.z)),Vector((b.x,SKIRT,b.z)),b,a],
                            0,(b-a).length/8,0,(a.y-SKIRT)/8)


def grade(triangles, p):
    for tri in triangles:
        a,b,c = map(Vector,tri)
        d,e,f = b-a,c-a,p-a
        area = d.x*e.z - d.z*e.x
        u,v = (f.x*e.z-f.z*e.x)/area,(f.z*d.x-f.x*d.z)/area
        if min(u,v,1-u-v)>=-.00001:
            return a.y+u*d.y+v*e.y
    raise ValueError('Missing terrain at '+str(p))


def tiles():
    base = Image.new('RGB',(256,256),'#737781')
    draw = ImageDraw.Draw(base)
    rng = random.Random(203)
    for j in range(16):
        for i in range(9):
            x,y = 32*i-16*(j%2), 16*j
            c = rgb((181,177,168),rng.uniform(.918,1.034))
            draw.rectangle((x+1,y+1,x+31,y+15),c)
            draw.line((x+1,y+1,x+31,y+1),rgb(c,1.072))
            for _ in range(12):
                draw.point((x+rng.randint(1,31),y+rng.randint(1,15)),rgb(c,.896))
    return base


def glazing():
    """One static pair of maps. Rooms within one bay share their evening
    light, curtains, blind height and temperature, with occasional dark panes.
    The last 64 pixels are an independent lobby and vestibule strip.
    """
    rng = random.Random(2604)
    day = Image.new('RGB',(1024,1024),'#627884')
    night = Image.new('RGB',day.size,'#0c151e')
    d,n = ImageDraw.Draw(day),ImageDraw.Draw(night)
    for row in range(80):
        y = (79-row)*12
        for i in range(128):
            x = 8*i
            if i%4==0:
                lit = rng.random() < (.287 if row<65 else .22)
                lamp = rng.choice(((248,187,108),(244,198,148),(255,222,187),
                                   (222,226,219),(161,212,243)))
                amt = rng.uniform(.47,.967)
                blinds = rng.choice((0,0,1,3,5))
            bright = lit and rng.random() > .172
            tint = rng.choice(((68,125,137),(77,131,143),(70,127,138),(87,145,146)))
            k = .95 + .108*math.sin(i*.654) + .064*math.cos(row*.41 + i*.37)
            glass = rgb(tint,k)
            d.rectangle((x,y,x+7,y+11),glass)
            d.line((x,y,x+7,y),rgb((194,202,201),k))
            d.line((x,y+8,x+7,y+8),rgb(glass,.7))
            d.line((x,y+10,x+7,y+10),rgb((137,159,170),k))
            if bright:
                c = rgb(lamp,amt*rng.uniform(.84,1.07))
                n.rectangle((x+1,y+1,x+7,y+8),c)
                n.line((x+1,y+1,x+7,y+1),rgb(lamp,amt*1.31))
                if blinds:
                    n.rectangle((x+1,y+1,x+7,y+blinds),rgb(c,.51))
                    d.rectangle((x+1,y+1,x+7,y+blinds),rgb(glass,1.13))
                if i%4==0 or i%4==3:
                    n.rectangle((x+1,y+1,x+2,y+8),rgb(c,.49))
                if rng.random() < .52:
                    n.line((x+3,y+7,x+6,y+7),rgb(c,.62))
            else:
                n.rectangle((x,y+1,x+7,y+9),rgb((23,41,55),k))
            d.line((x,y,x,y+11),'#a1aaa9')
            n.line((x,y,x+7,y),'#3d4655')
    for i in range(32):
        x=32*i
        for j in range(64):
            k=.42+.43*(1-j/64)+.1*math.sin(j*.271)
            d.line((x,960+j,x+31,960+j),rgb((89,132,145),k))
            n.line((x,960+j,x+31,960+j),rgb((241,191,136),k*(.51 if i>=24 else .807+.123*math.sin(i*.854))))
        for h in (961,983,1004,1021):
            d.line((x,h,x+31,h),'#96a8ac')
            n.line((x,h,x+31,h),'#453834')
        for col in (0,16):
            d.line((x+col,960,x+col,1023),'#303c42',2)
            n.line((x+col,960,x+col,1023),'#252832',2)
        for j in (966,993):
            n.line((x+4,j,x+27,j),'#ffdfaa',2)
        if i>=24:
            d.rectangle((x,961,x+31,982),'#335161')
            d.line((x+15,960,x+15,1023),'#202d37',2)
            d.rectangle((x,991,x+31,995),'#839b9f')
            n.rectangle((x,991,x+31,995),'#987652')
    return day.quantize(128),night.quantize(128)


def prism(batch, corners, color):
    # Four-vertex horizontal section, four sides and two caps.
    lo,hi = corners[:4],corners[4:]
    batch.quad(lo[::-1],color)
    batch.quad(hi,color)
    for j in range(4):
        batch.quad((lo[j-1],lo[j],hi[j],hi[j-1]),color)


def box(batch, k, u0,u1, h0,h1, v0,v1, color):
    prism(batch,[local(k,u,y,v) for y in (h0,h1)
                 for u,v in ((u0,v0),(u0,v1),(u1,v1),(u1,v0))],color)


def loop(batch, path, y0,y1, color, cap=False):
    for a,b in zip(path,path[1:]+path[:1]):
        batch.quad((a+UP*y0,b+UP*y0,b+UP*y1,a+UP*y1),color)
    if cap:
        ring = [batch.vertex(p+UP*y1,color) for p in path]
        centre = batch.vertex(UP*y1,color)
        for i in range(len(ring)):
            batch.faces.append((ring[i-1],ring[i],centre))


def panel(glass, a, b, bottom, top, u0,u1, v0,v1, tint):
    glass.quad([a+UP*bottom,b+UP*bottom,b+UP*top,a+UP*top],tint)
    glass.uvs.extend(((u0,v0),(u1,v0),(u1,v1),(u0,v1)))


def apartments(k, level, glass, metal, lamps):
    y0,y1,L,width,_ = SPEC['tiers'][level]
    start = y0 if level else (8,10.12,13.2)[k]
    # Three folded nose bays separated by broad white piers. The core-facing
    # notch is a dark channel between glass returns. Local u runs outwards.
    a,b = max(4.1, width*.58), width/2
    face = [(a,-b*.84), (L*.56,-b*.92), (L*.605,-b*.827),
            (L*.638,-b), (L*.809,-b), (L*.816,-b*.91), (L,-b),
            (L+.22,-b*.612), (L+1.66,-b*.326), (L+.46,0),
            (L+1.66,b*.326), (L+.22,b*.612), (L,b),
            (L*.816,b*.91), (L*.809,b), (L*.638,b),
            (L*.605,b*.827), (L*.56,b*.92), (a,b*.84)]
    path = [local(k,x,0,z) for x,z in face]
    for i,(p,q) in enumerate(zip(path,path[1:])):
        # Individual bays, chosen from different horizontal ranges in the
        # same atlas, keep the three elevations independent at night.
        span = max(1, round((q-p).length/1.52))
        first = ((k*31 + i*7 + level*11) % 28)*4
        value = .52 if i in (1,2,15,16) else .88 if i in (0,17) else 1
        sky = (.912,1,1) if i%3==0 else (1,1,.963)
        tint = tuple(value*v for v in sky)
        panel(glass,p,q,start,y1,first/128,(first+span)/128,
              (64+12*round((start-8)/3.59)+.5)/1024,
              (64+12*round((y1-8)/3.59)-.5)/1024,tint)
        # Separate copings and their undersides cast an edge shadow at each
        # retreat. The glow is a narrow recessed light, never a solid slab.
        d = UP.cross(q-p).normalized()*.29
        p1,q1 = p+d,q+d
        metal.quad((p+UP*(y1-.31),q+UP*(y1-.31),q1+UP*(y1-.31),p1+UP*(y1-.31)),GREY)
        metal.quad((p1+UP*(y1-.31),q1+UP*(y1-.31),q1+UP*y1,p1+UP*y1),WHITE)
        if i in (3,5,7,8,9,10,12,14):
            beam(lamps,p1+UP*(y1-.38),q1+UP*(y1-.38),.118,.141,AMBER)
        # Horizontal floor-edge reveals and two deep service belts.
        for y in (62,118):
            if start<y<y1:
                metal.quad([p1+UP*y,q1+UP*y,q1+UP*(y+2.38),p1+UP*(y+2.38)],DARK)
                for j in range(6):
                    h=y+.26+j*.386
                    r,s = p+d*1.22,q+d*1.22
                    metal.quad([r+UP*h,s+UP*h,s+UP*(h+.086),r+UP*(h+.086)],SILVER)
        if i in (1,2,15,16):
            metal.quad([p1+UP*start,q1+UP*start,q1+UP*y1,p1+UP*y1],DARK)
            for j in range(round((y1-start)/3.59)):
                h=start+1.2+j*3.59
                r,s = p+d*1.11,q+d*1.11
                metal.quad([r+UP*h,s+UP*h,s+UP*(h+.26),r+UP*(h+.26)],SILVER)
    for i,(u,v) in enumerate(face):
        wide = i in (3,4,6,8,10,12,14,15)
        r = .282 if wide else .124
        box(metal,k,u-r,u+r,start,y1+.426,v-r,v+r,WHITE if wide else SILVER)
        if wide:
            # Joint shadows across the aluminium cladding at residential
            # floor intervals, not additional windows or interior floors.
            for j in range(1,round((y1-start)/3.59)):
                y=start+j*3.59
                z = v+math.copysign(r+.013,v)
                metal.quad([local(k,x,h,z) for x,h in
                            ((u-r,y),(u+r,y),(u+r,y+.076),(u-r,y+.076))],GREY)
    # Glazed walls are non-shadow casters in the landmark renderer. Opaque
    # backing and stepped terrace slabs belong to the structural mesh.
    box(metal,k,a*.78,L-.28,start,y1-.41,-b*.766,b*.766,GREY)
    metal.faces.append(tuple(metal.vertex(p+UP*y1,GREY) for p in reversed(path)))
    if level==0:
        metal.faces.append(tuple(metal.vertex(p+UP*start,DARK) for p in path))
    # Railings and parapets are set back from the chamfered nose.
    for j in range(2):
        r = b*(.65 if j else -.65)
        beam(metal,local(k,L-3.8,y1+.94,r),local(k,L-.78,y1+.94,r),.092,.088,SILVER)
        for offset in (.78,2.29,3.8):
            beam(metal,local(k,L-offset,y1,r),local(k,L-offset,y1+.94,r),.082,.086,GREY)
    for offset in (0, .91):
        a0,b0 = local(k,L-.78,y1+offset,-b*.65),local(k,L-.78,y1+offset,b*.65)
        beam(metal,a0,b0,.089,.089,SILVER)


def portal(k, triangles, glass, metal, lamps):
    # Each lobby follows the fall of the existing DEM at the point where
    # its wing meets the plaza. A narrow stone reveal hides the sloping sill.
    base = grade(triangles,local(k,37.86,0,0))+.067
    top = (8,10.12,13.2)[k]
    box(metal,k,-.12,37.46,SKIRT,top,-8.34,8.34,GREY)
    for side in (-1,1):
        def wall(x,h,z=8.48):
            return local(k,x,h,z*side)
        for j in range(8):
            x = 8+j*3.68
            floor = grade(triangles,wall(x,0))-.46
            panel(glass,wall(x,0),wall(x+3.68,0),floor,top,j/32,(j+1)/32,.001,.061,shade(.9))
            beam(metal,wall(x,SKIRT),wall(x,top),.342,.416,WHITE)
            beam(metal,wall(x,top-.31),wall(x+3.69,top-.31),.435,.437,WHITE)
            beam(lamps,wall(x,top-.57,8.563),wall(x+3.69,top-.57,8.563),.112,.112,AMBER)
        for z in (4.02,7.98):
            v = side*z
            box(metal,k,37.36,37.944,SKIRT,top,v-.305,v+.305,WHITE)
            box(lamps,k,37.948,37.986,base+.23,base+3.85,v-.058,v+.058,AMBER)
    for i in range(-6,6):
        x = i*1.31
        left,right = local(k,37.76,0,x),local(k,37.76,0,x+1.31)
        in_door = -3<=i<3
        u = (24+(i%4) if in_door else i+6)/32
        floor = base-.47 if in_door else base-1.17
        panel(glass,left,right,floor,base+3.65,u,u+1/32,.001,.061,shade(1))
        panel(glass,left,right,base+3.65,top,(i+6)/32,(i+7)/32,.001,.061,shade(.82))
        beam(metal,left+UP*floor,left+UP*top,.144,.13,BRONZE)
        beam(metal,left+UP*(base+3.65),right+UP*(base+3.65),.22,.282,BRONZE)
        if in_door:
            grip = local(k,37.91,base,x+(.158 if i%2 else 1.158))
            beam(metal,grip+UP*.81,grip+UP*1.62,.068,.092,WHITE)
            beam(lamps,left+UP*(base+3.47),right+UP*(base+3.47),.101,.145,AMBER)
    # Recessed bronze window reveals flanking the paired entrance doors.
    for side in (-1,1):
        for i in range(9):
            z = side*(4.51+i*.35)
            box(metal,k,37.73,37.92,base-.61,base+3.49,z-.047,z+.047,BRONZE)
        box(metal,k,37.71,37.94,base-.29,base+3.63,side*3.91-.138,side*3.91+.138,WHITE)
        box(lamps,k,37.94,37.962,base+.47,base+3.36,side*3.91-.039,side*3.91+.039,AMBER)
    # Warm, recessed lines between slender bronze ribs under the canopy.
    y = base+4.04
    box(metal,k,37.53,39.55,y,y+.365,-5.71,5.71,BRONZE)
    box(metal,k,39.45,39.67,y+.087,y+.388,-5.78,5.78,WHITE)
    box(lamps,k,39.55,39.67,y,y+.087,-5.78,5.78,AMBER)
    for j in range(-6,7):
        v = j*.858
        box(metal,k,37.78,39.5,y-.14,y,v-.043,v+.043,BRONZE)
        if j%2:
            box(lamps,k,37.9,39.43,y-.075,y-.01,v+.38,v+.49,AMBER)
    for j in (-4.81,-2.13,2.13,4.81):
        beam(metal,local(k,39.33,y+.32,j),local(k,37.65,y+1.53,j),.088,.074,SILVER)
    # A plain wing letter, drawn as a raised geometric G. No external sign.
    box(metal,k,39.51,39.677,y-.185,y+.752,-1.04,1.04,DARK)
    def letter(t, r):
        return local(k,39.697,y+.287+r*math.sin(t),-r*math.cos(t))
    for i in range(24):
        a=.63+(TAU-.63)*i/24
        b=.63+(TAU-.63)*(i+1)/24
        lamps.quad([letter(a,.354),letter(b,.354),letter(b,.267),letter(a,.267)],AMBER)
    box(lamps,k,39.68,39.705,y+.227,y+.315,-.354,.013,AMBER)
    return base


def circle(r, sides=36):
    return [local(0,r*math.cos(a),0,r*math.sin(a)) for a in (i*TAU/sides for i in range(sides))]


def crown(metal, lamps, glass):
    # The flat roof is a recessed deck, framed by projecting glazed screens,
    # ventilation slats and white blades. Leave sky visible between the fins.
    drum = circle(11.26,24)
    loop(metal,drum,251.72,261.19,DARK,True)
    for y in (252.28,253.09,253.9,254.71,255.52,256.33,257.14,257.95,258.76):
        loop(metal,circle(11.49,24),y,y+.201,SILVER)
    for k in range(3):
        for side in (-1,1):
            for j in range(5):
                x = 9.2+j*1.654
                y = 261.29 - .98*j - (.63 if k==2 else .0)
                r = side*(4.51+.49*(j%2))
                q = side*(4.51+.49*((j+1)%2))
                p0,p1 = local(k,x,0,r),local(k,x+1.654,0,q)
                box(metal,k,x-.18,x+.18,251.94,y+.166,r-.182,r+.182,WHITE)
                panel(glass,p0,p1,252,y,j/32,(j+1)/32,.887,.933,shade(.743))
                beam(lamps,p0+UP*(y-.29),p1+UP*(y-.29),.183,.214,AMBER)
                for i in range(3):
                    h=252.63+i*1.36
                    beam(metal,p0+UP*h,p1+UP*h,.112,.114,SILVER)
            box(metal,k,17.33,17.62,252,256.64,4.39*side-.19,4.39*side+.19,WHITE)
            beam(lamps,local(k,17.54,252,side*4.64),local(k,17.54,256.65,side*4.64),.145,.154,BLUE)
        # A stepped return closes the end of each glazed screen. The
        # serrations line up with the white bay piers on the floors below.
        end = [(17.46,-4.99),(17.8,-3.1),(19.23,-1.67),(18.04,0),
               (19.23,1.67),(17.8,3.1),(17.46,4.99)]
        for j,((u,v),(a,b)) in enumerate(zip(end,end[1:])):
            p,q = local(k,u,0,v),local(k,a,0,b)
            h = 256.93 - .48*(k%2)
            panel(glass,p,q,252,h,.42+j/32,.42+(j+1)/32,.758,.784,shade(.72))
            beam(metal,p+252*UP,p+UP*(h+.131),.244,.31,WHITE)
            beam(lamps,p+UP*h,q+UP*h,.193,.139,BLUE)
            for t in (253.12,254.17,255.22):
                beam(metal,p+UP*t,q+UP*t,.112,.194,SILVER)
        for j in range(6):
            a = TAU*(j+.5)/18
            x,z = 11.6*math.cos(a),11.6*math.sin(a)
            p = local(k,x,252,z)
            beam(metal,p,p+UP*9.26,.291,.27,WHITE)
            q = local(k,x*1.013,253,z*1.013)
            beam(lamps,q,q+UP*6.67,.073,.092,BLUE)
    # Coarse roof plan from the recorded pad level. All markings are baked
    # geometry, with no landing or aviation logic.
    loop(metal,circle(11.9),261.18,262,GREY,True)
    loop(lamps,circle(11.93),261.48,261.79,AMBER)
    inner,outer = circle(6.19),circle(6.72)
    for i in range(len(inner)):
        metal.quad([p+UP*262.038 for p in (inner[i-1],inner[i],outer[i],outer[i-1])],WHITE)
    for a in (-1.83,1.83):
        box(metal,0,a-.34,a+.34,262.012,262.047,-3.26,3.26,WHITE)
    box(metal,0,-1.49,1.49,262.012,262.047,-.37,.37,WHITE)
    for i,p in enumerate(circle(10.89,12)):
        if i%2==0:
            beam(metal,p+UP*262,p+UP*263.57,.137,.135,WHITE)
            beam(lamps,p+UP*263.57,p+UP*264,.268,.261,RED)
        else:
            beam(lamps,p+UP*262,p+UP*262.25,.192,.171,BLUE)


def materials(glass, metal, lights, stone, folder):
    glass.emit(folder,glazing(),1.39)
    metal.emit(folder)
    # A palette permits warm soffits, red beacons and cooler roof lighting
    # in one draw without relying on vertex colors for glTF emission.
    palette = Image.new('RGB',(24,4))
    for index, color in enumerate(((255,199,127),(158,193,234),(255,26,21))):
        palette.paste(color,(index*8,0,(index+1)*8,4))
    for face in lights.faces:
        for v in face:
            r,g,b,_ = lights.colors[v]
            lights.uvs.append(((2.5 if g<.1 else 1.5 if b>r else .5)/3,.5))
    lights.emit(folder,(Image.new('RGB',palette.size,'white'),palette),1.64)
    stone.emit(folder,(tiles(),))


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    glass = Batch('Dogok_Apartments',.255,.29)
    metal = Batch('Dogok_Structure',.38,.255)
    lamps = Batch('Dogok_Reveals',.32,.17)
    stone = Batch('Dogok_Granite',.826,.046)
    terrain = ground()
    apron(stone,terrain)
    for k in range(3):
        print('Lobby',k,portal(k,terrain,glass,metal,lamps))
        for stage in range(len(SPEC['tiers'])):
            apartments(k,stage,glass,metal,lamps)
    for lo,hi,radius in ((13.25,166,15.97),(166,206,15.42),
                         (206,234,14.93),(234,252,12.77)):
        ring = circle(radius,18)
        loop(metal,[p*.941 for p in ring],lo,hi,DARK,True)
        for j in range(18):
            panel(glass,ring[j-1],ring[j],lo,hi,j/18,(j+1)/18,
                  (.5+64+12*round((lo-8)/3.59))/1024,
                  (-.5+64+12*round((hi-8)/3.59))/1024,shade(.618))
            beam(metal,ring[j]+UP*lo,ring[j]+UP*hi,.251,.246,SILVER)
    crown(metal,lamps,glass)
    with tempfile.TemporaryDirectory() as folder:
        materials(glass,metal,lamps,stone,Path(folder))
        OUT.parent.mkdir(parents=True,exist_ok=True)
        bpy.ops.export_scene.gltf(filepath=str(OUT),export_format='GLB',export_yup=True,
                                  export_vertex_color='ACTIVE',export_all_vertex_colors=False,
                                  export_animations=False,export_cameras=False,export_lights=False)
        print('Tower Palace Three',OUT.stat().st_size,'bytes')


if __name__ == '__main__':
    main()
