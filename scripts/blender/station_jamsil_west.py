"""West wing of the existing Lotte World Mall complex.

blender -b --factory-startup -t 1 --python-exit-code 1 -P scripts/blender/station_jamsil_west.py
Requires Pillow and the project Node packages. Pass -- --meta PATH for the
matching registration. Apply the project watermark after compression.

The game keeps the 35 m building (#30 in c_21_11.bin). Overture Maps
(d9ee432d in data/gwanghwamun/overture-lotte-mall.json) names the wing and
records 61 m. Treat that as a reference height, not surveyed dimensions.
The generic south return already extends into the tower. Pull the upper
addition back at that join. The ground footprint and tower do not move.

Public reference views, accessed on 2026-12-16, no photos copied.
https://www.kpf.com/project/lotte-world-mall (north, plaza and section)
https://commons.wikimedia.org/wiki/File:Lotte_World_morning_view_7.jpg
https://commons.wikimedia.org/wiki/File:Lotte_World_night_view_2.jpg
    Illuminated cap above folded cladding. Dark striped glazing at the lake.
https://en.wikipedia.org/wiki/File:Lotte_World_Mall_Night_View.jpg
    Short edges of the panels light up beside a recessed vertical screen.
Doors, lighting, glass, panel spacing and rooftop are estimated. The screen
plays no video. Its light motif is an original static illustration.
"""
import json
import math
import random
import subprocess
import sys
import tempfile
from pathlib import Path

import bpy
from mathutils import Vector, geometry
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts/blender'))
from facade_batch import Batch, rgb, shade
from station_jamsil_mall import Edge, ground_floor, xz

ID = 'lotte-world-mall-west'
OUT = ROOT / f'public/models/heroes/{ID}.glb'
HEIGHT = 61
SPRING = 7
LEDGE = 49.6
ATLAS = {
    'screen':(0,0,192,208), 'stone':(192,0,160,144), 'crown':(192,144,160,64),
    'slats':(352,0,160,208), 'arcade':(0,208,512,128), 'glass':(0,336,384,176),
}
INK = {
    'silver':('#c4cbd2','#3a4351'), 'edge':('#747b85','#121826'),
    'night':('#27374a','#080f19'), 'shadow':('#1c2935','#030709'),
    'opal':('#e9dfcc','#ffdda5'), 'reveal':('#696374','#443352'),
    'sky':('#819aa9','#172231'), 'darkglass':('#314e62','#17212e'),
    'opalglass':('#c2b6c0','#a457a8'), 'steel':('#eeefef','#484d5c'),
    'lamp':('#c4beb8','#bbe3ff'), 'roof':('#758698','#101821'),
}
for i,key in enumerate(INK):
    ATLAS[key] = (384+64*(i%2),336+28*(i//2),64,28)


def site():
    code = """
import assert from 'node:assert/strict';
import { readFileSync as read } from 'node:fs';
import { decodeChunk } from './src/chunk-decode.js';
import { heightAt } from './scripts/bake-props.mjs';
const {origin} = JSON.parse(read('public/chunks/manifest.json'));
const {pts,h} = decodeChunk(Uint8Array.from(read('public/chunks/c_21_11.bin')).buffer).buildings[30];
const p = Array.from({length:pts.length/2},(_,i)=>[pts[2*i],pts[2*i+1]]);
assert.ok(p.length===21 && h===35 && Math.abs(p[3][0]-10883.7)<.01 && Math.abs(p[0][1]-6038.8)<.01);
const mean = q=>q.reduce((a,b)=>a+b,0)/q.length;
const cx = mean(p.map(v=>v[0])), cz=mean(p.map(v=>v[1])),cy=heightAt(cx,cz);
assert.ok(Math.hypot(cx-10931.96,cz-5945.124)<.01 && Math.abs(cy-18.451)<.01);
const grades = p.map(([x,z],i)=>{
 const [u,v] = p[(i+1)%p.length], n = Math.max(1,Math.round(Math.hypot(u-x,v-z)/4.45));
 return Array.from({length:n+1},(_,j)=>heightAt(x+(u-x)*j/n,z+(v-z)*j/n)-cy);
});
console.log(JSON.stringify({cx,cy,cz,loc:p.map(([x,z])=>[x-cx,0,z-cz]),grades,
                           lat:origin.lat-cz/origin.kz,lon:origin.lon+cx/origin.kx}));
"""
    return json.loads(subprocess.check_output(['node','--input-type=module','-e',code],cwd=ROOT))


def folded(day,night):
    d,n = ImageDraw.Draw(day),ImageDraw.Draw(night)
    for j in range(144):
        for i in range(160):
            x,y = i/160,j/144
            top = (1-x)**2*(1-y)**2
            seam = .83 if i%40 in (0,1) or j%36 in (0,1) else 1
            tilt = .17*max(0,1-x-y)
            sun = rgb((213,208,202),(.89+tilt-.04*x+.037*math.sin(x*3))*seam)
            d.point((i+192,j),sun)
            # Edge light caught by the adjacent facets. Let it die away
            # before the opposite corner of each panel.
            a = .57*math.exp(-x*14-1.4*y)+.67*math.exp(-y*14-1.4*x)
            c = (.131+.11*top+a)*seam
            n.point((i+192,j),rgb((201,195,235),c))
    for i in range(6):
        # Raised edges brighten two sides of the panel at night.
        n.line((192+i,0,192+i,115-i*5),'#d3caff')
        n.line((192,i,328-i*5,i),'#99c8ff')
    for j in range(144,208):
        f = 1 if j%8 else .79
        d.line((192,j,351,j),rgb((219,221,222),f))
        n.line((192,j,351,j),rgb((220,220,221),f*.79))
    for i in range(192,352,20):
        d.line((i,144,i,207),'#949ca8')
        n.line((i,144,i,207),'#716874')


def light_art(day,night,rng):
    """Light trails behind the dark mullions. An original still for the screen."""
    d,n = ImageDraw.Draw(day),ImageDraw.Draw(night)
    for y in range(208):
        for x in range(192):
            u,v = x/191,y/207
            shift = .15*math.sin(v*4.76)
            t = .48+shift
            f = math.exp(-((u-t)/.30)**2)*(.71+.29*math.sin(v*9.7))
            d.point((x,y),rgb((65,94,118),1.08-.35*v+.15*f))
            n.point((x,y),(round(44+113*f),round(30+45*f),round(74+135*f)))
    for i in range(78):
        p = rng.random()*6.28
        for j in range(4,205,3):
            r = (204-j)/204
            x = round(94+(25+72*r)*math.sin(p+.027*j)*rng.uniform(.35,1.21))
            if not 1<x<188:
                continue
            a = rng.choice((0,0,1,1,1,2))
            n.rectangle((x,j,x+a,j+a),rng.choice(('#e6c2ff','#ae73c9','#fff8e6','#a2b2f6')))
    for i in range(140):
        y = rng.randint(1,207)
        x = round(rng.gauss(95,2.8+10.1*(1-y/207)))
        n.line((x,y,x,min(207,y+rng.randint(1,9))),rng.choice(('#feefff','#da8de7','#e7b5f2')))
    for j in range(0,208,5):
        d.line((0,j,191,j),'#668293')
        n.line((0,j,191,j),'#433750')
    for i in range(0,192,24):
        d.line((i,0,i,207),'#293e4c',2)
        n.line((i,0,i,207),'#432f4b',2)


def glazing(day,night,rng):
    d,n = ImageDraw.Draw(day),ImageDraw.Draw(night)
    for i in range(20):
        x = 352+8*i
        f = rng.uniform(.78,1)
        d.rectangle((x,0,x+7,207),rgb((62,85,102),f))
        n.rectangle((x,0,x+7,207),rgb((32,45,59),f))
        for j in range(8):
            y = 26*j
            d.rectangle((x,y,x+7,y+8),rgb((122,145,156),f))
            n.rectangle((x,y,x+7,y+4),rgb((192,190,170),rng.uniform(.22,.44)))
            for k in (0,4,8,22):
                d.line((x,y+k,x+7,y+k),'#303e4b')
                n.line((x,y+k,x+7,y+k),'#0d111a')
        d.line((x,0,x,207),'#192937')
        n.line((x,0,x,207),'#0a1019')
    for i in range(24):
        x = i*16
        f = .89+.12*math.sin(9.2*i/24)+rng.uniform(-.07,.06)
        for k in range(176):
            y = 336+k
            t = k/176
            d.line((x,y,x+15,y),rgb((124,170,194),f*(.77+.18*math.sin(t*3)-.23*t**4)))
            n.line((x,y,x+15,y),rgb((45,66,89),f*(.29+.61*t)))
        # A soft, bent skyline reflection across the lowest levels.
        y = rng.randint(449,492)
        d.rectangle((x,y,x+15,511),rgb((59,92,109),f))
        for j in range(y+2,511,7):
            d.line((x,j,x+14,j),'#476e82')
        for j in range(8):
            y = 336+22*j
            if j>2 and rng.random()<.81:
                n.rectangle((x,y+5,x+15,y+15),rgb((228,177,133),rng.uniform(.31,.74)))
                n.line((x,y+3,x+15,y+3),'#ccbd9c',2)
                for b in (4,11):
                    n.rectangle((x+b,y+7,x+b+2,y+8),'#ebd6b2')
            d.line((x,y,x+15,y),'#485e6b')
            n.line((x,y,x+15,y),'#0a1a26')
        d.line((x,336,x,511),'#375265')
        d.line((x+1,336,x+1,511),'#b6c9d1')
        n.line((x,336,x,511),'#101c22')


def textures():
    day = Image.new('RGB',(512,512),'#788d9d')
    night = Image.new('RGB',day.size,'#0f1724')
    rng = random.Random(21030)
    folded(day,night)
    light_art(day,night,rng)
    glazing(day,night,rng)
    a,b = ImageDraw.Draw(day),ImageDraw.Draw(night)
    ground_floor(a,b,rng)
    for key,(c,d) in INK.items():
        x,y,w,h = ATLAS[key]
        a.rectangle((x,y,x+w-1,y+h-1),c)
        b.rectangle((x,y,x+w-1,y+h-1),d)
    lin = night.point(lambda v:round(v*v/255))
    dim = lin.resize((256,256),Image.Resampling.BOX).point(lambda v:round(math.sqrt(255*v)))
    return day.quantize(144),dim.quantize(144)


class Skin(Batch):
    def __init__(self):
        super().__init__('Jamsil_West',.34,.26)

    def face(self,points,key,uv,light=1):
        x,y,w,h = ATLAS[key]
        if key in INK:
            uv = [(.5,.5)]*len(points)
        ids = []
        for i,(p,(u,v)) in enumerate(zip(points,uv)):
            ids.append(self.vertex(p,shade(light if isinstance(light,(int,float)) else light[i])))
            self.uvs.append(((x+1.25+u*(w-2.5))/512,1-(y+1.25+(1-v)*(h-2.5))/512))
        self.faces.append(tuple(ids))

    def quad(self,points,key,u=0,v=1,a=0,b=1,light=1):
        self.face(points,key,[(u,a),(v,a),(v,b),(u,b)],light)


def entry_bay(e,lo,hi,a,b,ix):
    # Face the street. Reverse both grade and U with the vertex order.
    def rise(h):
        return b+h,a+h

    u,v = ix/8,(ix+1)/8
    e.wall(hi,lo,-4,rise(.06),.04,'night')
    e.wall(hi,lo,rise(.06),rise(2.76),.04,'arcade',v,u,.23,.72)
    e.wall(hi,lo,rise(2.76),SPRING,.04,'arcade',v,u,.72,1)
    e.wall(hi,lo,rise(-.14),rise(.074),.053,'steel')

    def cap(h,d,f,key):
        e.m.quad([e.p(lo,a+h,d),e.p(hi,b+h,d),e.p(hi,b+h,f),e.p(lo,a+h,f)],key)

    cap(.074,.035,.053,'steel')
    e.wall(hi,lo,rise(2.71),rise(2.84),.052,'edge')
    cap(2.71,.052,.034,'edge')
    cap(2.84,.034,.052,'edge')

    # The back of every bar meets the glazing. Cap both ends of the pulls.
    def bar(f,w,pull=False):
        t,y = lo+(hi-lo)*f,a+(b-a)*f
        left,right = t-w/e.width,t+w/e.width
        low,high = (y+.73,y+1.76) if pull else (y-.13,SPRING)
        e.wall(right,left,low,high,.063,'steel')
        e.side(left,low,high,.063,.034,'edge')
        e.side(right,low,high,.034,.063,'edge')
        if pull:
            e.sill(left,right,low,.063,.034,'steel')
            e.sill(left,right,high,.034,.063,'steel')

    # Share the centre jamb. Align pulls to the two painted atlas strokes.
    for f in ((0,.5,1) if ix else (0,.5)):
        bar(f,.037 if f == .5 else .061)
    for column in (29,36):
        bar((column+64*ix-1.25)*8/509.5-ix,.026,pull=True)


def entry_canopy(e):
    half = min(.465,7.2/e.width)
    a,b = .5-half,.5+half

    # Anchor to the mitred glazing, then project straight out. Following the
    # two corner mitres all the way out pushes the lip sideways on short walls.
    def p(t,y,d):
        return e.p(t,y,.04)+e.n*(d-.04)

    def band(u,v,y,d,h,f,key):
        e.m.quad([p(u,y,d),p(v,y,d),p(v,h,f),p(u,h,f)],key)

    def side(t,y,h,d,f,key):
        e.m.quad([p(t,y,d),p(t,y,f),p(t,h,f),p(t,h,d)],key)

    band(a,b,5.36,1.88,5.36,.025,'edge')
    band(a,b,5.72,.025,5.72,1.88,'sky')
    for y,h,key in ((5.36,5.42,'edge'),(5.42,5.62,'opal'),(5.62,5.72,'silver')):
        band(b,a,y,1.88,h,1.88,key)
    side(a,5.36,5.72,1.88,.025,'edge')
    side(b,5.36,5.72,.025,1.88,'edge')

    # The opal panels have a silver rim meeting the underside on four sides.
    count = round((b-a)*e.width/2.2)
    for j in range(count):
        u = a+(b-a)*j/count+.095/e.width
        v = a+(b-a)*(j+1)/count-.095/e.width
        band(u,v,5.305,1.69,5.305,.19,'opal')
        band(u,v,5.305,.19,5.37,.19,'silver')
        band(v,u,5.305,1.69,5.37,1.69,'silver')
        side(u,5.305,5.37,1.69,.19,'silver')
        side(v,5.305,5.37,.19,1.69,'silver')


def arcade(e,i,grade):
    # The existing southern return reaches into the tower's envelope. Leave
    # the entire lower join as delivered. Keep the metal framing under 7 cm.
    if i>=17:
        return
    n = len(grade)-1
    entry = i in (3,9,12,14)
    cuts = [j/n for j in range(n+1)]
    if entry:
        # Centre the two door bays even on a wall with an odd number of bays.
        cuts = [t for t in cuts if abs(t-.5)>1/n+1e-8]
        cuts = sorted(cuts+[.5-1/n,.5,.5+1/n])

    def level(t):
        j = min(n-1,int(t*n))
        return grade[j]+(grade[j+1]-grade[j])*(t*n-j)

    for lo,hi in zip(cuts,cuts[1:]):
        a,b,mid = level(lo),level(hi),(lo+hi)/2
        if entry and abs(mid-.5)<1/n:
            entry_bay(e,lo,hi,a,b,int(mid>=.5))
            continue
        ix = 2+(i+int(mid*n))%6
        e.wall(hi,lo,-4,(b-.26,a-.26),.039,'night')
        e.wall(hi,lo,(b-.26,a-.26),SPRING,.04,'arcade',(ix+1)/8,ix/8)
        t = lo+.14/e.width
        e.wall(t+.17/e.width,t,min(a,b)-.2,SPRING,.061,'steel')
    e.wall(1,0,SPRING-.04,SPRING+.37,.62,'darkglass')
    e.sill(0,1,SPRING+.37,.03,.62,'silver')
    e.sill(0,1,SPRING-.04,.62,.03,'shadow')
    if entry:
        entry_canopy(e)


def tiles(e,a,b,first):
    """Each panel has a lifted corner and a dark return on two sides."""
    count = max(1,round((b-a)*e.width/6.3))
    e.wall(a,b,SPRING+.29,LEDGE,.145,'shadow')
    for i in range(count):
        u = a+(b-a)*i/count+.031/e.width
        v = a+(b-a)*(i+1)/count-.031/e.width
        for j in range(6):
            y = SPRING+.33+(LEDGE-SPRING-.33)*j/6
            h = y+(LEDGE-SPRING-.33)/6
            q = [e.p(u,y,.168),e.p(v,y,.168),e.p(v,h-.034,.168),e.p(u,h-.034,.168)]
            # The folds run in pairs. Each L shape lights only two edges.
            k = 2*((first+i+j)%2)
            p = q[k]
            q = q[k:]+q[:k]
            q[0] = p+e.n*.83
            # A shallow ridge between the adjacent inside corners.
            e.m.face(q[:3],'stone',[(0,1),(1,1),(1,0)],(1,.91,.765))
            e.m.face([q[2],q[3],q[0]],'stone',[(1,0),(0,0),(0,1)],(.765,.88,1))
            for side in (1,-1):
                e.m.face([q[0],p,q[side]],'reveal',[(0,0),(0,1),(1,1)])
    return first+count


# Vertical opening in the stone around the station-facing screen.
OPEN = {2:(.44,1,0,.31), 3:(0,1,.31,.78), 4:(0,.44,.78,1)}


def station(e,i,col):
    # The fold in the Overture outline is centred near x=10890, z=5943.
    # Keep the streamed footprint and set the screen behind the facets.
    if i not in OPEN:
        return tiles(e,0,1,col)
    a,b,left,right = OPEN[i]
    if a:
        col = tiles(e,0,a,col)
    if b<1:
        col = tiles(e,b,1,col)
    e.wall(a,b,7.21,46.72,.14,'screen',left,right)
    e.wall(a,b,46.72,LEDGE,.14,'slats',0,1,0,.14)
    e.fascia(a,b,46.57,46.9,.12,.48,'darkglass')
    if i!=3:
        t = a if i==2 else b
        e.side(t,7.25,LEDGE,.13,1.16,'opalglass')
        for y in (9.4,17,24.6,32.2,39.8):
            e.side(t, y, y+.42, .16, 1.2, 'lamp')
            e.wall(t-.032,t+.032,y,y+.41,1.15,'opalglass')
    return col


def crown(e,i,roof):
    # The illuminated cap steps back from the central screen. Keep the
    # light box out of this opening when looking up from the street.
    base = LEDGE
    e.sill(0,1,base,-1.25,.195,'sky')
    e.wall(0,1,base-.19,base+.38,.19,'night')
    def cornice(a,b,depth):
        n = max(1,round(e.width*(b-a)/18))
        for j in range(n):
            lo,hi = a+(b-a)*j/n,a+(b-a)*(j+1)/n
            e.wall(lo,hi,base-.12,HEIGHT,depth,'crown' if depth>-2 else 'night')
        e.fascia(a,b,HEIGHT-.24,HEIGHT,depth-.01,depth+.21,'steel')
        e.wall(a,b,HEIGHT-.93,HEIGHT,depth-.17,'edge')
        e.sill(a,b,HEIGHT,depth-.18,depth+.01,'silver')
        roof.append(e.p(a,HEIGHT-.92,depth-.17))
    if i not in OPEN:
        cornice(0,1,-1.25)
        return
    a,b = OPEN[i][:2]
    inner = -8.25
    if a:
        cornice(0,a,-1.25)
        roof.append(e.p(a,HEIGHT-.92,-1.42))
        e.side(a,base,HEIGHT,inner-.17,-1.25,'edge')
    cornice(a,b,inner)
    e.sill(a,b,base,inner,-1.25,'roof')
    if b<1:
        roof.append(e.p(b,HEIGHT-.92,inner-.17))
        e.side(b,base,HEIGHT,inner-.17,-1.25,'edge')
        cornice(b,1,-1.25)


def inner(e,i):
    # A quieter band of curtain wall towards the tower and the concave
    # public walk. The final three faces begin on the existing lower roof.
    low = 34.46 if i>=17 else 7.28
    e.wall(0,1,low,LEDGE,.151,'glass',i%2,1-i%2,max(0,(low-7.28)/(LEDGE-7.28)),1)
    if i>=17:
        return
    for j in range(3):
        a,b = j/3+.012,(j+1)/3-.012
        y = 9.1+4.27*((i+j)%5)
        h = 33+3.27*((2*i+j)%5)
        d = .35+.114*((i+j)%3)
        e.wall(a,b,y,h,d,'glass',1-a,1-b,(y-7.28)/(LEDGE-7.28),(h-7.28)/(LEDGE-7.28))
        e.sill(a,b,y,.145,d,'shadow')
        e.sill(a,b,h,.145,d,'steel')
        for t in (a,b):
            e.side(t,y,h,.14,d,'night')
        e.wall(a,b,y,y+.17,d+.008,'night')


def end_wall(e,i):
    # Upper striated glass visible from Seokchon Lake. An illuminated
    # corner slab ties the horizontal louvers to the pale rooftop lantern.
    low = 7.26
    e.wall(0,1,low,LEDGE,.154,'slats',0,1,(low-7.26)/(LEDGE-7.26),1)
    a,b = (0,.165) if i==20 else (.827,1)
    e.wall(a,b,low,LEDGE,.345,'crown')
    for t in (a,b):
        e.side(t,low,LEDGE,.145,.35,'edge')
    for j in range(1,8):
        y = 7.28+j*(LEDGE-7.28)/8
        if y>low:
            e.fascia(b if i==20 else 0,1 if i==20 else a,y,y+.22,.141,.25,'edge')


def model(s):
    skin = Skin()
    ring = [Vector(q) for q in s['loc']]
    # Retain the old walls at grade, but keep the new roof edge safely
    # west of the tower's bounding square where the two outlines intersect.
    ring[19] = Vector((10946.4-s['cx'],0,6002.2-s['cz']))
    ring[20] = ring[20].lerp(ring[0],(10946.4-s['cx']-ring[20].x)/(ring[0].x-ring[20].x))
    col = 0
    roof = []
    for i,grades in enumerate(s['grades']):
        e = Edge(skin,ring,i)
        arcade(e,i,grades)
        if i<=9:
            col = station(e,i,col)
        elif i in (10,20):
            end_wall(e,i)
        else:
            inner(e,i)
        crown(e,i,roof)
    for face in geometry.tessellate_polygon([roof]):
        pts = [roof[i] for i in face]
        skin.face(pts,'roof',[(0,0),(1,0),(.5,1)])
    return skin,ring,roof


def registration(s,ring,roof):
    ledge = [xz(Edge(None,ring,i).p(0,0,-.29)) for i in range(len(ring))]
    # Keep the two flat landing surfaces aligned to the visible roof.
    # The station recess has only the lower shelf in front of the screen.
    coll = [dict(pts=ledge,h=LEDGE),dict(pts=[xz(p) for p in roof],h=HEIGHT-.92)]
    meta = dict(id=ID,name='롯데월드몰 서측',gu='송파구',inline=True,
                lat=round(s['lat'],10),lon=round(s['lon'],10),h=HEIGHT,
                r=102,near=830,pre=171,ev=455,far=True,approxDims=True,
                approxFacade=True,glb='models/heroes/'+ID+'.glb',walkableRoof=True,coll=coll)
    def slab(x,z,w,d,yaw,h):
        return ['b',round(x-s['cx'],3),-3,round(z-s['cz'],3),w,round(h+3,2),d,yaw,0xc7c1bd]
    far = [slab(10918,5949,49,46,0,60.4),slab(10922,5992,25,63,.435,60.1),
           slab(10948,5907,82,30,.39,60.8)]
    return dict(meta=meta,far=far,y=round(s['cy'],3))


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = site()
    skin,ring,roof = model(s)
    with tempfile.TemporaryDirectory() as folder:
        folder = Path(folder)
        skin.emit(folder,textures(),1.30)
        temp = folder / OUT.name
        bpy.ops.export_scene.gltf(filepath=str(temp),export_format='GLB',export_yup=True,
                                  export_vertex_color='ACTIVE',export_all_vertex_colors=False,
                                  export_animations=False,export_cameras=False,export_lights=False)
        subprocess.run(['node','scripts/compress-heroes.mjs',temp],cwd=ROOT,check=True)
        OUT.parent.mkdir(parents=True,exist_ok=True)
        OUT.write_bytes(temp.read_bytes())
    if '--meta' in sys.argv:
        path = Path(sys.argv[sys.argv.index('--meta')+1])
        path.write_text(json.dumps(registration(s,ring,roof),ensure_ascii=False),encoding='utf-8')
    print(ID,len(skin.faces),'faces',OUT.stat().st_size,'bytes')


if __name__ == '__main__':
    main()
