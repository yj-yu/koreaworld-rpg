"""Lotte World Mall, eastern wing on the existing Jamsil Station shell.

node scripts/fit-jamsil-walks.mjs --write
blender -b --factory-startup -t 1 --python-exit-code 1 -P scripts/blender/station_jamsil_mall.py
Requires Pillow, Blender 4.3 and installed project dependencies. Follow the
normal hero watermark step after export. Pass -- --meta PATH to also write
the placement, collision and skyline entries to a separate review file.

The original game footprint and 42 m roof remain in c_22_11.bin (#89).
Ground elevations are sampled on that footprint, in the chunk worker frame.
At the eastern facade the original path crossed two walls. The game path
now bends round those buildings. Keep the new cladding above the path.
No terrain, trees or occupied shops are replaced.

Visual references checked on 2026-12-16. All textures are drawn here.
https://www.kpf.com/project/lotte-world-mall
    lotte_world_mall_hero: glass scoop, stepped frames and upper vents.
    Lotte-World-Retail_P1: station side, metal cinema panels, amber shopfronts.
    Lotte-World-Retail_P2_1: rooftop order and relative heights in section.
https://www.kpf.com/project/lotte-concert-hall
    Lotte-Concert-Hall_H: a concave glazed arch under a ribbed metal shell.
https://www.kpf.com/project/lotte-world-tower
    1769_1_000_N276 and N811: lake facade and rooftop garden.
Check east-west placement against Overture a325099d in
data/gwanghwamun/overture-lotte-mall.json. The west department store, tower
and mall plaza are separate. Panel colours, night lighting, interior
views, door positions, upper masses and roof heights are visual estimates.
The 11 storeys in KPF's project description refer to the overall complex.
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
sys.path.insert(0, str(ROOT / 'scripts/blender'))
from facade_batch import Batch, beam, rgb, shade

ID = 'lotte-world-mall'
OUT = ROOT / f'public/models/heroes/{ID}.glb'
YAW = .39
BASE = 42
CINEMA = 75.2
DECK = 42.052
COS, SIN = math.cos(YAW), math.sin(YAW)
UP = Vector((0,1,0))


def site():
    """Decode the game's processed footprint. Assets never depend on a live API."""
    code = """
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {decodeChunk} from './src/chunk-decode.js';
import {heightAt} from './scripts/bake-props.mjs';
const {origin} = JSON.parse(read('public/chunks/manifest.json'));
const {pts,h} = decodeChunk(Uint8Array.from(read('public/chunks/c_22_11.bin')).buffer).buildings[89];
const p = Array.from({length:pts.length/2},(_,i)=>[pts[2*i],pts[2*i+1]]);
assert.ok(p.length===36 && h===42 && Math.abs(p[33][0]-11031.7)<.01 && Math.abs(p[25][1]-5903.5)<.01);
const mean = q=>q.reduce((a,b)=>a+b)/q.length;
const cx = mean(p.map(v=>v[0])), cz=mean(p.map(v=>v[1]));
const cy = heightAt(cx,cz);
assert.ok(Math.abs(cx-11178.19)<.01 && Math.abs(cz-5845.15)<.01);
assert.ok(cy<=mean(p.map(v=>heightAt(...v))), 'host does not rise from its centroid');
const loc = p.map(([x,z])=>[x-cx,0,z-cz]);
const grades = p.map(([x,z],i)=>{
 const [u,v] = p[(i+1)%p.length], n = Math.max(1,Math.round(Math.hypot(u-x,v-z)/4.45));
 return Array.from({length:n+1},(_,j)=>heightAt(x+(u-x)*j/n,z+(v-z)*j/n)-cy);
});
console.log(JSON.stringify({cx,cy,cz,loc,grades,lat:origin.lat-cz/origin.kz,lon:origin.lon+cx/origin.kx}));
"""
    return json.loads(subprocess.check_output(['node','--input-type=module','-e',code],cwd=ROOT))


def local(u, h, v):
    """U runs along Olympic-ro, V toward the lake. Origin is the old box centre."""
    return Vector((u*COS+v*SIN-33.842,h,v*COS-u*SIN+10.103))


# One texture pair. Atlas rectangles are in top-left pixel coordinates.
TILE = {
    'atrium':(0,0,448,208), 'arch':(448,0,576,208),
    'arcade':(0,208,512,128), 'screen':(512,208,384,160),
    'ceiling':(896,208,128,96), 'bronze':(0,336,256,176),
    'terrace':(256,336,256,176), 'shell':(512,368,256,144),
    'louvre':(768,368,256,144),
}
FACES = {
    'silver':('#c3ccd1','#242f41'), 'bronzed':('#998572','#3b291f'),
    'ceramic':('#ebeff0','#8a7b69'), 'night':('#3a4855','#070d14'),
    'shadow':('#253445','#04060a'), 'sky':('#799caf','#243243'),
    'opal':('#eae7dc','#ffe4b7'), 'light':('#c4d4d8','#98c3e0'),
    'edge':('#808e96','#161d29'), 'glass':('#506f80','#302c25'),
    'deck':('#856d59','#291b16'), 'green':('#4a6337','#0b170d'),
    'planter':('#b0a18f','#544032'), 'shadowglass':('#334854','#0b0f18'),
    'inset':('#908c8a','#231d1b'), 'steel':('#d1d9dc','#272a31'),
}
for i,face in enumerate(FACES):
    TILE[face] = (896+32*(i%4),304+16*(i//4),32,16)


def rect(p,x,y,w,h,c):
    p.rectangle((x,y,x+w-1,y+h-1),c)


def glazing(d,n,field,rng):
    """Cool glass, mullions, upper vents and a skyline broken up by reflections."""
    x0,_,w,h = TILE[field]
    arch = field=='arch'
    nx,ny = (36,8) if arch else (16,8)
    width,height = w//nx,h//ny
    for col in range(nx):
        x = x0+col*width
        k = .96+.12*math.cos(7*col/nx) + .06*math.sin(21*col/nx)
        for row in range(ny):
            y = row*height
            # Low iron glass goes from blue to pearl at the skyline.
            tint = (129,175,215) if arch else (150,186,203)
            value = k*rng.uniform(.94,1.033)
            for j in range(height):
                t = (y+j)/h
                level = .78+.29*math.sin(t*math.pi)-.15*t**6
                d.line((x,y+j,x+width-1,y+j),rgb(tint,value*level))
            # Dark bays get the same dim blue sky rather than black holes.
            # Much of the wide upper glazing on the concert hall is unlit.
            lit = not arch or row>4 or (row in (3,4) and abs(col-17+row*2)<8)
            strength = .78+.21*math.sin(.74*col+.53*row)
            warm = (245,197,133) if arch or row>3 else (165,202,218)
            power = strength*rng.uniform(.57,.85)
            if arch:
                power *= .93+.07*math.cos(col*.8)
            if not lit:
                power = .185+.07*math.cos(col/4)
                warm = (108,167,215)
            rect(n,x,y,width,height,rgb((58,100,136),.21+power*.31))
            rect(n,x+1,y+3,width-2,15,rgb(warm,.83*power))
            if lit:
                bar = rng.choice((1,2,2,3))
                rect(n,x+1,y+2,width-2,bar,rgb(warm,power*1.27))
                if row>=2:
                    for i in range(4,width-2,8):
                        rect(n,x+i,y+4,3,2,'#ffe5b5')
                        if rng.random()<.65:
                            rect(d,x+i,y+4,3,1,'#edd8b7')
                rect(n,x,y+13,width,2,rgb(warm,power*.37))
                if rng.random()<.52:
                    rect(n,x+4,y+8,2,10,rgb(warm,power*.26))
            if not arch:
                rect(d,x,y+17,width,8,rgb(tint,.85*value))
                rect(d,x,y+18,width,2,rgb(tint,.71*value))
                if row==1 and col%4!=2:
                    for j in (4,10,16,22):
                        rect(d,x+j,y+4,3,16,'#273c49')
                        rect(n,x+j,y+4,3,16,'#090e17')
    # Uneven parapets and pencil-thin muted reflections, not more retail floors.
    x = x0
    while x<x0+w-12:
        span = min(x0+w-x-1,rng.randint(9,42))
        top = rng.randrange(161 if arch else 145,196)
        angle = rng.choice((.018,.041,.085,.126))
        value = rng.uniform(.63,.88)
        tint = (97,136,155) if arch else (121,158,174)
        for i in range(span):
            a = value*.73 if i>span*.71 else value
            t = int(top+abs(i-span*.7)*angle)+rng.choice((0,0,0,1))
            d.line((x+i,t,x+i,207),rgb(tint,a))
            if i%6==2:
                d.line((x+i,t,x+i,207),rgb(tint,a*1.23))
        if span>23:
            for i in range(top+6,206,7):
                d.line((x,i+2,x+span*.7,i),rgb(tint,value*1.18))
        x += span+rng.randint(0,5)
    if arch:
        # Dim reflections above a softly lit timber lobby. Let the lights
        # recede toward the glazed ends rather than repeat every office floor.
        for j in range(w):
            t = (j+.5)/w
            x = x0+j
            r = abs(2*t-1)
            y = round(64+29*math.cos(5*t+.32)**2+8*math.sin(t*18))
            power = .35+.38*math.sin(math.pi*t)**.9
            tint = (230,159,87)
            slot = (.78,.87,1,1,.93,.87)[j%6]
            for k in range(y,170):
                level = (.4+.46*math.exp(-((k-y-4)/21)**2)+
                         .28*math.exp(-((k-148)/14)**2))
                n.point((x,k),rgb(tint,level*power*slot))
            n.line((x,y-1,x,y+1),rgb((244,204,154),.89*power))
            rail = int(151-26*math.sin(5.74*t+.75))
            n.line((x,rail,x,rail+6),'#332c26')
            n.line((x,rail+6,x,rail+8),rgb((244,208,156),power))
            if (j%63)<6:
                n.line((x,rail+9,x,178),'#322d28')
            if (j%18)<4:
                n.line((x,rail+10,x,rail+11),rgb((248,217,164),power))
            # Warmer light near the foyer floor, quieter at the sides.
            for k in (181,188):
                if j%14<6 and r<.89:
                    n.line((x,k,x,k+1),'#f0cf91')
    for col in range(nx):
        x = x0+col*width
        rect(d,x,0,1,208,'#415f73')
        rect(n,x,0,1,208,'#102032')
        if col%3==0:
            rect(d,x+1,0,1,208,'#bdcdd3')
            rect(n,x+1,0,1,208,'#32343a')
    for y in range(0,h,height):
        rect(d,x0,y,w,1,'#547280')
        rect(n,x0,y,w,1,'#121820')


def ground_floor(d,n,rng):
    """Recessed entrance leaves, clothing rails, stone counters and a tea bar."""
    for i in range(8):
        x = 64*i
        night = ((245,204,149),(245,204,149),(181,187,176),(203,156,111),
                 (255,223,163),(246,184,116),(168,189,201),(249,217,181))[i]
        pale = (143,172,187) if i not in (3,4,5) else (170,163,139)
        for j in range(128):
            y = 208+j
            k = .38+.48*math.exp(-((j-43)/49)**2)
            d.line((x,y,x+63,y),rgb(pale,.96*k))
            n.line((x,y,x+63,y),rgb(night,k))
        for p,warm,dark,mid in ((d,'#f6e7bf','#29414e','#857c70'),
                                (n,'#ffedcc','#221c19','#695442')):
            for y in (211,220,228):
                rect(p,x,y,64,1,dark)
                for u in (9,27,45):
                    rect(p,x+u,y+3,9,2,warm)
            rect(p,x,245,64,3,dark)
            rect(p,x+1,248,62,2,warm)
            rect(p,x,309,64,3,dark)
            for u in (2,20,44,58):
                rect(p,x+u,223,2,23,mid)
            if i in (0,1):
                # Receding vestibule. Leave the reflections between the doors.
                rect(p,x+9,255,46,46,dark)
                rect(p,x+12,258,40,42,mid)
                rect(p,x+13,259,38,4,warm)
                rect(p,x+13,295,38,2,warm)
                for u in (1,31,61):
                    rect(p,x+u,239,2,74,dark)
                for u in (28,35):
                    rect(p,x+u,267,2,24,'#c7b799')
                for y in (303,320,331):
                    rect(p,x,y,64,2,dark)
            elif i in (2,7):
                # Raised displays and a shallow backdrop, viewed through glass.
                rect(p,x+4,253,56,49,mid)
                rect(p,x+5,254,54,47,dark)
                rect(p,x+6,255,52,2,warm)
                rect(p,x+9,265,46,1,warm)
                for j in range(5):
                    u = x+11+9*j
                    p.line((u+2,265,u+2,269),mid)
                    p.polygon([(u-2,272),(u+2,268),(u+7,272),(u+6,277),
                               (u+5,277),(u+5,287+j%3),(u,287+j%3),(u,277),(u-2,277)],
                              (mid,'#a47554','#ddd3ba','#768c94','#8e664e')[(i+j)%5])
                rect(p,x+5,298,54,9,mid)
                rect(p,x+5,297,54,1,warm)
            elif i in (3,6):
                # Staggered rows of linear ceiling lights and an escalator.
                for y in (252,259,265):
                    rect(p,x+3,y,58,1,warm)
                for j in range(14):
                    rect(p,x+4*j+4,274+j*2,5,4,mid)
                for start in (269,277):
                    p.line((x+4,start,x+60,start+29),dark,2)
                p.line((x+5,271,x+60,300),warm,1)
                for u in (3,17,43,58):
                    rect(p,x+u,235,2,74,dark)
            else:
                # Stone counter, bakery shelves and hanging lights.
                for j in (268,280,292):
                    rect(p,x+2,j,26,3,dark)
                    for u in (4,10,15,22):
                        h = rng.randint(3,8)
                        rect(p,x+u,j-h,4,h,rng.choice((dark,mid,'#ab7951','#845139')))
                for u in (34,53):
                    rect(p,x+u,239,1,21,dark)
                    p.polygon(((x+u-4,265),(x+u-2,259),(x+u+2,259),(x+u+4,265)),mid)
                    rect(p,x+u-3,265,7,2,warm)
                rect(p,x+31,290,30,16,mid)
                rect(p,x+30,288,34,3,dark)
                rect(p,x+32,292,30,1,warm)
            rect(p,x,208,2,128,dark)
            rect(p,x+62,208,2,128,dark)
            rect(p,x,323,64,13,dark)
            rect(p,x+1,317,62,2,mid)
        # A hairline cool highlight runs along one glass edge.
        rect(d,x+2,232,1,83,'#ccd6db')


def cinema(d,n,rng):
    """Alternating metal cassettes. End joints step from column to column."""
    for i in range(6):
        x = 512+64*i
        y = 208
        for j in range(13):
            h = min(368-y, rng.choice((8,12,15)) if not j else rng.choice((14,19,22)))
            if h<=0:
                break
            value = rng.choice((.73,.81,.89,.94))
            tint = (174,183,192) if j%3 else (211,213,212)
            rect(d,x,y,64,h,rgb(tint,value))
            rect(n,x,y,64,h,rgb((104,112,136),value*.375))
            for k in range(1,h-1,3):
                rect(d,x,y+k,64,1,rgb(tint,value*.87))
            rect(d,x,y,64,1,'#505e68')
            rect(n,x,y,64,1,'#111722')
            if j%2==0 and h>3:
                rect(d,x+3,y+1,58,1,'#e0e2dc')
                rect(n,x+4,y+1,56,1,'#ffdeb0')
            y += h
        rect(d,x,208,2,160,'#5e6874')
        rect(d,x+2,208,1,160,'#e2e3df')
        rect(n,x,208,2,160,'#111925')
        for j in (17,33,49):
            rect(d,x+j,208,1,160,'#8794a2')


def atlas():
    """One pair of original, opaque periodic maps. No sign artwork or photos."""
    day = Image.new('RGB',(1024,512),'#94a8b2')
    night = Image.new('RGB',day.size,'#111722')
    d,n = ImageDraw.Draw(day),ImageDraw.Draw(night)
    rng = random.Random(229089)
    glazing(d,n,'atrium',rng)
    glazing(d,n,'arch',rng)
    ground_floor(d,n,rng)
    cinema(d,n,rng)
    # Soft pools of upward light on horizontal bronze rainscreen panels.
    for y in range(176):
        t = y/175
        for x in range(256):
            k = (1-abs((x+64)%128-64)/64)**.91
            factor = .68+.23*t+.06*math.sin((x-30)/94)
            if y%6==0:
                factor *= .57
            elif y%6==1:
                factor *= 1.18
            if (x+(y//6%2)*31)%62==0:
                factor *= .78
            d.point((x,336+y),rgb((164,146,129),factor))
            n.point((x,336+y),rgb((236,165,95),.078+.65*t**3.1*k if y%6 else .064))
            # Terrace boards and an intermittent stone joint.
            a = 1 if (x%7 and y%44) else .83
            d.point((256+x,336+y),rgb((133,114,96),a))
            n.point((256+x,336+y),rgb((106,72,47),a*(.09+.34*(1-t)**2)))
    for y in range(144):
        k = (.49,.69,.81,.86,.89,.91,.94,.95,1)[y%9]
        rect(d,512,368+y,256,1,rgb((205,213,219),k))
        rect(n,512,368+y,256,1,rgb((123,145,182),k*.49))
        k = .44 if y%6==0 else .94
        rect(d,768,368+y,256,1,rgb((129,139,143),k))
        rect(n,768,368+y,256,1,rgb((49,51,59),k))
    for i in range(0,256,36):
        rect(d,512+i,368,1,144,'#8997a4')
    for y in range(96):
        for x in range(128):
            k = min(x%16,15-x%16,y%16,15-y%16)
            f = (.18,.61,.79,.91,.96,1,1,1)[k]
            d.point((896+x,208+y),rgb((223,216,197),f))
            n.point((896+x,208+y),rgb((244,199,140),f))
    for face,(sun,moon) in FACES.items():
        rect(d,*TILE[face],sun)
        rect(n,*TILE[face],moon)
    # Half-resolution emissive map. Preserve light energy while filtering small LED bands.
    linear = night.point(lambda value: round(value*value/255))
    dim = linear.resize((512,256),Image.Resampling.BOX).point(lambda value: round(math.sqrt(255*value)))
    return day.quantize(144),dim.quantize(128)


class Skin(Batch):
    """Share one day and night material, including glass, stone and metal."""
    def __init__(self):
        super().__init__('Jamsil_Mall',.31,.24)

    def face(self, points, key, st, k=1):
        x,y,w,h = TILE[key]
        ids = []
        if key in FACES:
            st = [(.5,.5)]*len(points)
        for i,(p,(s,t)) in enumerate(zip(points,st)):
            ids.append(self.vertex(p,shade(k if isinstance(k,(int,float)) else k[i])))
            self.uvs.append(((x+1.5+s*(w-3))/1024,1-(y+1.5+(1-t)*(h-3))/512))
        self.faces.append(tuple(ids))

    def quad(self, points, key, u0=0, u1=1, v0=0, v1=1, k=1):
        self.face(points,key,((u0,v0),(u1,v0),(u1,v1),(u0,v1)),k)


def end(y,i):
    return y[i] if isinstance(y,tuple) else y


class Edge:
    """Outset panels meet on shared mitres, including the concave plaza."""
    def __init__(self,mesh,ring,i):
        self.m = mesh
        self.a,self.b = a,b = ring[i],ring[(i+1)%len(ring)]
        self.width = (b-a).length
        def normal(p,q):
            r = q-p
            return Vector((r.z,0,-r.x)).normalized()
        def mitre(s,t):
            return (s+t)/(1+s.dot(t))
        self.n = normal(a,b)
        self.first = mitre(normal(ring[i-1],a),self.n)
        self.last = mitre(self.n,normal(b,ring[(i+2)%len(ring)]))

    def p(self,t,y,d):
        return self.a.lerp(self.b,t)+self.first.lerp(self.last,t)*d+UP*y

    def wall(self,a,b,y,h,d,key,*uv):
        self.m.quad([self.p(a,end(y,0),d),self.p(b,end(y,1),d),
                     self.p(b,end(h,1),d),self.p(a,end(h,0),d)],key,*uv)

    def sill(self,a,b,y,inside,outside,key,*uv):
        self.m.quad([self.p(a,y,inside),self.p(b,y,inside),
                     self.p(b,y,outside),self.p(a,y,outside)],key,*uv)

    def side(self,t,y,h,inner,outer,key):
        self.m.quad([self.p(t,y,inner),self.p(t,y,outer),
                     self.p(t,h,outer),self.p(t,h,inner)],key)

    def fascia(self,a,b,y,h,d,e,key):
        self.wall(a,b,y,h,e,key)
        self.sill(a,b,h,d,e,'silver')
        self.sill(a,b,y,d,e,'shadow')

    def extrusion(self,a,b,y,h,d,e,key,*uv):
        self.wall(a,b,y,h,e,key,*uv)
        for t in (a,b):
            self.side(t,y,h,d,e,'shadowglass')
        self.sill(a,b,h,d,e,'steel')
        self.sill(a,b,y,d,e,'night')


def promenade(e,i,grade):
    # Keep the east-side pedestrian clearance in front of the cinema.
    # Elsewhere the skin fits inside the existing collision clearance.
    n = len(grade)-1
    if 10<=i<=15:
        return
    for j,(g,h) in enumerate(zip(grade,grade[1:])):
        a,b = j/n,(j+1)/n
        entry = i in (6,17,24,25,27,29,31,33) and j in (n//2-1,n//2)
        ix = (j-n//2+1)%2 if entry else 2+(i*3+j)%6
        e.wall(a,b,-5,(g-.21,h-.21),.041,'night')
        e.wall(a,b,(g-.21,h-.21),6.8,.042,'arcade',ix/8,(ix+1)/8)
        # Stop a mullion short of the mitre to stay inside the 7 cm
        # difference between the body silhouette and its movement radius.
        t = a+.135/e.width
        e.wall(t,t+.105/e.width,min(g,h)-.34,6.8,.061,'steel')
        if entry:
            for t in (a+(b-a)*.29, a+(b-a)*.71):
                e.wall(t,t+.044/e.width,g+.81,g+1.82,.059,'bronzed')
    e.sill(0,1,6.8,.028,.23,'night')
    # Canopies cantilever over the existing entry band. No new columns on
    # the pavement or across the real stair, bus and arcade approaches.
    if i in (6,17,25,27,29,31,33):
        a,b = .5-min(.45,8.8/e.width),.5+min(.45,8.8/e.width)
        e.sill(a,b,5.85,.04,1.64,'ceiling')
        e.wall(a,b,5.85,6.12,1.64,'steel')
        e.wall(a,b,5.84,5.92,1.665,'opal')
        e.sill(a,b,6.12,.04,1.64,'edge')
        for t in (a,b):
            e.side(t,5.85,6.12,.04,1.64,'silver')


def gallery(e,i):
    # Plaza facade. A few projected window frames, mixed lengths, over a
    # continuous light-blue curtain wall. Keep the upper vents unobstructed.
    e.wall(0,1,6.78,42.53,.17,'atrium',i%2,1-i%2)
    for j in range(1,5):
        t = j/5
        e.extrusion(t,t+.093/e.width,6.8,42.49,.16,.263,'silver')
    for j in range(3):
        a,b = j/3+.008,(j+1)/3-.008
        y = 7.4+3.61*((i+2*j)%4)
        h = 25.1+2.06*((2*i+j)%3)
        d = .43+.088*((i+j)%3)
        # Use a different glass angle on the projecting frame to catch light
        # along the walk. Offer a thicker metal reveal at the outer corners.
        u,v = (1-a,1-b) if (i+j)%2 else (a,b)
        e.extrusion(a,b,y,h,.16,d,'atrium',u,v,(y-6.8)/35.73,(h-6.8)/35.73)
        e.wall(a,b,y,y+.24,d+.01,'night')
        e.wall(a,a+.165/e.width,y,h,d+.01,'night')
        e.wall(a,b,h-.12,h,d+.01,'silver')
    for j in range(20):
        if j%5!=4:
            t = (j+.3)/20
            e.wall(t,t+.020,34.44,37.53,.205,'night')
    e.fascia(0,1,6.72,6.93,.038,.38,'edge')


def station(e):
    # The broad street wall is clad in long narrow panels, with chunky
    # overhanging blocks. Stack the warm glazed floors above the entrance.
    north = e.width>100
    n = 16 if north else 8
    gate = n//2
    for j in range(n):
        a,b = j/n,(j+1)/n
        atrium = j in ((gate-1,gate) if north else (gate-1,gate+2))
        if atrium:
            u = .24+.25*(j%2)
            e.wall(a,b,6.79,30.7,.16,'arch',u,u+.25,.06,.42)
            for t in (a,b):
                e.side(t,6.79,30.7,.16,.61,'night')
            for y in (12.42,18.87,25.2):
                e.fascia(a,b,y,y+.28,.16,.45,'steel')
        else:
            left = .5*(j%2)
            e.wall(a,b,6.79,30.7,.16,'bronze',left,left+.5)
            # Interlocking heights, deep side shadows and a thin metallic lip.
            first = j if j<gate else j-gate-1
            y = (19.32,19.32,13.33,13.33,13.33,23.07,23.07)[first%7]
            d = .69 if first in (2,3,4) else .48
            e.extrusion(a+.004,b-.004,y,30.63,.155,d,'bronze',left,left+.5,.13,.75)
            e.wall(a,b,y-.16,y,.175,'shadow')
            e.wall(a,b,y,y+.083,d+.015,'silver')
            if first in (2,5):
                e.wall(a,a+.48/e.width,max(y-4,8.22),y,.195,'shadow')
                e.side(a,max(y-4,8.22),y,.16,.44,'night')
        # Continue the upper row of galleries over the revealed panels.
        x = .25*(j%4)
        e.wall(a,b,30.65,42.54,.16,'atrium',x,x+.25,.33,.66)
        e.side(a,30.65,42.54,.16,.34,'edge')
    e.fascia(0,1,6.72,7.25,.04,.65,'bronzed')
    e.wall(0,1,6.64,6.73,.647,'opal')
    for y in (30.48,36.41):
        e.fascia(0,1,y,y+.41,.16,.45,'edge')


def theatre(e,i):
    # The rounded cinema is an extension of the real eastern footprint.
    # Vertical joints and alternating offsets keep the panels distinct under
    # grazing light. Narrower glazed end bays face the lake and station.
    n = max(1,round(e.width/8))
    for j in range(n):
        a,b = j/n,(j+1)/n
        left = ((i+j)%6)/6
        front = i in (6,17) and j in (n//2,n//2-1)
        glass = front or i==12 and j in (1,n-2)
        low = (38.5 if front else 26.7) if glass else 6.79
        if glass:
            e.wall(a,b,6.74,low,.154,'arch',j/n,(j+1)/n,.09,.89)
            if front:
                e.wall(a,b,7.14,7.47,.195,'light')
                for t in (a,a+(b-a)/2):
                    e.extrusion(t,t+.113/e.width,6.95,low,.146,.295,'edge')
            e.fascia(a,b,6.72,7.06,.035,.38,'edge')
        e.wall(a,b,low,CINEMA,.168,'screen',left,left+1/6,(low-6.79)/(CINEMA-6.79),1)
        d = .279 + .071*((i+j)%3)
        e.extrusion(a+.004,b-.004,low,CINEMA-.28,.156,d,'screen',
                    left,left+1/6,(low-6.79)/(CINEMA-6.79),1)
    e.fascia(0,1,CINEMA-.29,CINEMA,.165,.476,'steel')


def body(m,pts,grades):
    for i,grade in enumerate(grades):
        e = Edge(m,pts,i)
        promenade(e,i,grade)
        if i<=22:
            theatre(e,i)
            continue
        if 26<=i<=32:
            gallery(e,i)
        elif i in (25,33):
            station(e)
        elif i in (23,34):
            e.wall(0,1,6.7,42.55,.16,'louvre')
        else:
            e.wall(0,1,6.7,42.55,.16,'atrium')
        # The existing roof lip is 1 m high. Carry the outer frame over it.
        e.fascia(0,1,42.48,43.14,.14,.305,'silver')
        e.sill(0,1,43.14,-.285,.145,'steel')
    # Return across the inner side of the cinema above the shopping floors.
    ring = pts[:24]
    rear = Edge(m,ring,23)
    for j in range(5):
        a,b = j/5,(j+1)/5
        rear.wall(a,b,41.8,CINEMA,.167,'screen',a,b,.45,1)
        rear.side(a,42,CINEMA,.167,.312,'night')
    rear.fascia(0,1,CINEMA-.29,CINEMA,.16,.48,'steel')
    centre = sum(ring,Vector())/len(ring)+UP*(CINEMA-.62)
    for i in range(len(ring)):
        e = Edge(m,ring,i)
        a,b = e.a+UP*(CINEMA-.62),e.b+UP*(CINEMA-.62)
        inner_a,inner_b = a.lerp(centre,.09),b.lerp(centre,.09)
        m.quad([a,b,inner_b,inner_a],'edge',0,1,0,1,(.57,.57,.75,.75))
        roof = [inner_a,inner_b,centre]
        uv = [(.5+((p.x+33.842)*COS-(p.z-10.103)*SIN-72)/81,
               .5+((p.z-10.103)*COS+(p.x+33.842)*SIN-3)/105) for p in roof]
        m.face(roof,'louvre',uv,(.74,.75,1))
        e.wall(0,1,CINEMA-.64,CINEMA,.002,'silver')
        e.sill(0,1,CINEMA,0,.179,'steel')


SPRING = 45.65
BOW = .79
COURSES = (-43.7,-41,-38,-35,-32,-31,-29,-26,-22,-17,-12,-7,-2,
           2,5,7,8,11,14,16.5,18.5,20.1,21.1,21.65,21.98)


def vault(u):
    """A soft barrel above a short straight knee, rounded over the east end."""
    t = (u+43.7)/65.7
    rise = math.sin(math.pi*t)
    round_end = math.sqrt(1-(max(0,u-5)/17)**2)
    return (-4.6+6*t,(28.2+6.8*rise)*round_end,(22.6+1.42*rise)*round_end)


def portal(u):
    return 10*math.sqrt(max(0,1-((u+12)/20)**2))


def vault_point(u,f,r,side):
    # The main glazed end bows in. The metal skin meets that same curve.
    v,width,height = vault(u)
    x = u + 3.6*(1-r*r)*max(0,1-(u+43.7)/11)
    return local(x,SPRING+f*height,v+side*width*r)


def section(u):
    _,_,height = vault(u)
    start = math.asin((portal(u)/height)**(1/BOW))
    points = []
    for i in range(25):
        a = start+(math.pi-2*start)*i/24
        points.append(vault_point(u,math.sin(a)**BOW,abs(math.cos(a))**BOW,
                                  -1 if i<12 else 1))
    return points


def arch(m,outline,into,lateral,base,height,width):
    """Recess the glass behind the continuous pale stone reveal."""
    rows = []
    mid = (outline[0]+outline[-1])/2
    for edge in outline:
        r = (edge-mid).dot(lateral)/width
        f = max(0,(edge.y-SPRING)/height)
        trim = edge-lateral*(1.14*r)-UP*(1.22*f)
        top = trim+into*.86
        low = top-UP*(top.y-base)
        rows.append((edge,trim,top,low,.5+.497*r,(top.y-base)/(SPRING+height-base)))
    for i,((a,b,c,d,u,s),(e,f,g,h,v,t)) in enumerate(zip(rows,rows[1:])):
        m.quad([a,e,f,b],'ceramic')
        m.quad([b,f,g,c],'shadowglass')
        m.face([d,h,g,c],'arch',[(u,0),(v,0),(v,t),(u,s)])
        if width<22 and min(u,v)>.33 and max(u,v)<.68:
            # The side lobby is set into the reveal. Its short canopy is on
            # the terrace and stops before the metal frame of the arch.
            a0,b0 = d-into*.107,h-into*.107
            q = UP*3.23
            m.quad([a0,b0,b0+q,a0+q],'arcade',0,.248,.043,.74)
            m.quad([a0+q,b0+q,b0+q-into*1.27,a0+q-into*1.27],'ceiling')
            m.quad([a0+q-into*1.27,b0+q-into*1.27,b0+q-into*1.27+UP*.27,
                    a0+q-into*1.27+UP*.27],'night')
            m.quad([a0+q+UP*.27,b0+q+UP*.27,b0+q-into*1.27+UP*.27,
                    a0+q-into*1.27+UP*.27],'edge')
            for a1 in (a0,b0):
                beam(m,a1,a1+q,.095,.103,'steel')
        # A recessed line follows the pale rim. Keep the front face itself
        # much quieter than the glow caught on the shadowed return.
        r0,r1 = b.lerp(a,-.025),f.lerp(e,-.025)
        m.quad([r0+into*.33,r1+into*.33,r1+into*.56,r0+into*.56],'light')
        if i%2==1:
            beam(m,d-into*.072,c-into*.072,.074,.087,'edge')
    for edge,trim,top,low,_,_ in (rows[0],rows[-1]):
        drop = UP*(edge.y-base)
        m.quad([edge,trim,trim-drop,edge-drop],'ceramic')
        m.quad([trim,top,low,trim-drop],'shadowglass')


def concert(m):
    rows = [section(u) for u in COURSES]
    for i,(a,b) in enumerate(zip(rows,rows[1:])):
        for j in range(24):
            q = [a[j],b[j],b[j+1],a[j+1]]
            # Keep the aluminium bands horizontal even above the side cuts.
            uv = [((u+43.7)/65.7, (p.y-SPRING)/24.2)
                  for u,p in zip([COURSES[i],COURSES[i+1],COURSES[i+1],COURSES[i]],q)]
            m.face(q,'shell',uv,.86+.12*math.sin(math.pi*(j+.5)/24))
        if not (-32 <= COURSES[i] < 8):
            for j in (0,-1):
                p,q = a[j],b[j]
                m.quad([p,q,q-UP*(q.y-41.84),p-UP*(p.y-41.84)],'louvre')
    # A neat vertical seam at the far return, above the shopping roof.
    end_row = rows[-1]
    c = (end_row[0]+end_row[-1])/2
    for p,q in zip(end_row,end_row[1:]):
        m.face([p,q,c],'silver',[(0,0),(1,0),(.5,1)])
    m.quad([end_row[0],end_row[-1],end_row[-1]-UP*3.86,end_row[0]-UP*3.86],'silver')
    u_axis = Vector((COS,0,-SIN))
    v_axis = Vector((SIN,0,COS))
    arch(m,rows[0],u_axis,v_axis,41.97,22.6,28.2)
    for side in (-1,1):
        outline = [row[-1 if side>0 else 0] for u,row in zip(COURSES,rows) if -32<=u<=8]
        arch(m,outline,-side*v_axis,u_axis,41.97,10,20)
        # Raised courses stand proud of the shell, casting thin dark reveals
        # under the eight bands. The fine folds stay in the same atlas.
        for h in (2.9,5.6,8.6,11.35,14.23,17.03,19.77,21.45):
            last = None
            for u in COURSES:
                H = vault(u)[2]
                if h<portal(u)+.27 or h>=H:
                    last = None
                    continue
                f = h/H
                p = vault_point(u,f,(1-f**(2/BOW))**(BOW/2),side)
                if last is not None:
                    q = side*v_axis*.194+UP*.084
                    m.quad([last,p,p+q,last+q],'steel')
                    m.quad([last,p,p+q-UP*.13,last+q-UP*.13],'edge')
                    m.quad([last+q,p+q,p+q-UP*.13,last+q-UP*.13],'silver')
                last = p


def terrace(m):
    # The public roof at the lake end, including flush planters. Keep every
    # addition above the mall shell and back from the parapet.
    def p(x,z,y=DECK):
        return local(x,y,z)
    def bed(x,z,w,d,h,key):
        q = [p(x,z),p(x+w,z),p(x+w,z+d),p(x,z+d)]
        for i,a in enumerate(q):
            b = q[i-1]
            m.quad([a-UP*.32,b-UP*.32,b+UP*h,a+UP*h],key)
        m.quad([a+UP*h for a in q],'green')
    for i in range(6):
        a,b = -36+10*i,-26+10*i
        m.quad([p(a,35),p(b,35),p(b,62),p(a,62)],'terrace')
        bed(a+.6,57.6,8.86,2.58,.41,'planter')
        bed(a+.45,38.6,9.1,2.12,.36,'edge')
        beam(m,p(a,60.8,43.31),p(b,60.8,43.31),.076,.085,'silver')
        for j in range(4):
            x = a+2.5*j
            beam(m,p(x,60.8),p(x,60.8,43.31),.083,.096,'edge')
    for i in range(6):
        a,b = -36+9.7*i,-26.3+9.7*i
        m.quad([p(a,-42),p(b,-42),p(b,-23),p(a,-23)],'terrace')
        bed(a+.24,-41.72,9.15,1.64,.38,'edge')
    for i in range(4):
        a,b = -95+11*i,-84+11*i
        m.quad([p(a,-41),p(b,-41),p(b,-18),p(a,-18)],'terrace')
        bed(a+.4,-36,10.2,2.65,.36,'planter')
    # The front terrace curls around the same indent as the street. Its
    # perimeter stays on the retained roof, not over the people below it.
    m.quad([p(-51,-41),p(-36,-41),p(-36,-18),p(-51,-18)],'terrace')
    border = [(-95,-18),(-84,-12),(-73,-5),(-63,.5),(-56,7),(-51,13),
              (-48,19),(-46,23),(-43,28),(-38,35)]
    for (x,z),(u,v) in zip(border,border[1:]):
        a,b,c,d = p(x,z),p(u,v),p(-36,v),p(-36,z)
        m.quad([a,b,c,d],'terrace',0,(v-z)/10,0,min(1,(c-b).length/10),(.65,.65,.93,.91))
        # Low amber slot below the coping. The timber and planter shade
        # the lower edges, with no separate light or transparent material.
        along = (b-a).normalized()
        side = Vector((along.z,0,-along.x))
        edge = [a,b,b+side*1.12,a+side*1.12]
        for j in (0,2):
            s,t = edge[j],edge[j+1]
            m.quad([s,t,t+UP*.44,s+UP*.44],'night')
            m.quad([s+UP*.29,t+UP*.29,t+UP*.36,s+UP*.36],'opal')
        m.quad([a+UP*.45 for a in edge],'green')
        beam(m,a+UP*1.35,b+UP*1.35,.072,.071,'silver')
        beam(m,a,a+UP*1.35,.11,.11,'edge')

    rng = random.Random(357)
    def clipped(x,z,r,height):
        top = p(x,z,DECK+height+.36)
        ring = [p(x+r*math.cos(i*math.pi*.4),z+r*math.sin(i*math.pi*.4),DECK+.36)
                for i in range(5)]
        shoulder = [a.lerp(top,rng.uniform(.09,.31))+UP*height*.35 for a in ring]
        for i,b in enumerate(ring):
            a,c,d = ring[i-1],shoulder[i],shoulder[i-1]
            m.quad([a,b,c,d],'green',0,1,0,1,(.47,.47,.95,.9))
            m.face([d,c,top],'green',[(0,0),(.75,.12),(.5,1)],(.9,.95,1.48))
    for z,start,n,span in ((59,-34,20,57),(39.7,-34,21,57),(-34.8,-94,15,42),(-40.93,-35,11,55)):
        for k in range(n):
            x = start+span*k/(n-1)
            tall = k%6==2
            clipped(x,z,rng.uniform(.68,1.11),rng.uniform(2.36,3.58) if tall else rng.uniform(.5,.91))
    for (x,z),(u,v) in zip(border,border[1:]):
        for j in (.2,.44,.69,.8):
            clipped(x+j*(u-x)+.37,z+j*(v-z)-.4,.56,.44+rng.random()*.43)


def xz(p):
    return [round(p.x,3),round(p.z,3)]


def registration(s,ring):
    # Every additional collision is confined to the original host. Nested
    # non-landable tiers protect the curved roof. Do not add a ground box.
    centre = sum(ring[:24],Vector())/24
    coll = [dict(pts=[xz(p.lerp(centre,.004)) for p in ring[:24]],h=CINEMA)]
    for f,high,limit in ((.06,55,21.85),(.40,61.7,20),(.70,66.5,16),(.9,69.7,10)):
        line = []
        for side in (-1,1):
            course = [-43.49,-32,-14,5,limit]
            for u in course[::(-side)]:
                h = max(f,portal(u)/vault(u)[2])
                p = vault_point(u,h,(1-h**(2/BOW))**(BOW/2),side)
                line.append(xz(p))
        coll.append(dict(pts=line,h=high))
    # Fit the existing batched skyline to the station and lake. The low
    # ledges extend into the host so nothing hangs over a shorter HLOD cell.
    def slab(a,b,c,d):
        x,z = xz(local((a+b)/2,0,(c+d)/2))
        return ['b',x,-4,z,b-a,45.9,d-c,YAW,0x91a5ae]
    far = [slab(-102,23,-43,-18),slab(-38,25,-18,62),slab(-68,-38,-18,-2)]
    x,z = xz(local(72,0,3))
    far.append(['f',x,-4,z,33,46,33,46,CINEMA+4,8,YAW,0x9ea7b1])
    x,z = xz(local(-11,0,-2))
    for lo,hi,a,b,cap in ((41,55,34,32,False),(55,65,32,24,False),(65,69.7,24,10,True)):
        far.append(['f',x,lo,z,a,a,b,b,round(hi-lo,2),10,YAW,0xc2cdd6,0,0,cap])
    meta = dict(id=ID,name='롯데월드몰과 롯데콘서트홀',gu='송파구',inline=True,
                lat=round(s['lat'],10),lon=round(s['lon'],10),h=CINEMA,
                r=158,near=1070,pre=121,ev=495,far=True,approxDims=True,
                approxFacade=True,glb='models/heroes/'+ID+'.glb',coll=coll)
    return dict(meta=meta,far=far,y=round(s['cy'],3))


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = site()
    ring = [Vector(q) for q in s['loc']]
    model = Skin()
    body(model,ring,s['grades'])
    concert(model)
    terrace(model)
    with tempfile.TemporaryDirectory() as folder:
        folder = Path(folder)
        model.emit(folder,atlas(),1.42)
        temp = folder / OUT.name
        bpy.ops.export_scene.gltf(filepath=str(temp),export_format='GLB',export_yup=True,
                                  export_vertex_color='ACTIVE',export_all_vertex_colors=False,
                                  export_animations=False,export_cameras=False,export_lights=False)
        subprocess.run(['node','scripts/compress-heroes.mjs',temp],cwd=ROOT,check=True)
        OUT.parent.mkdir(parents=True,exist_ok=True)
        OUT.write_bytes(temp.read_bytes())
    if '--meta' in sys.argv:
        path = Path(sys.argv[sys.argv.index('--meta')+1])
        path.write_text(json.dumps(registration(s,ring),ensure_ascii=False),encoding='utf-8')
    print(ID,len(model.faces),'faces',OUT.stat().st_size,'bytes')


if __name__ == '__main__':
    main()
