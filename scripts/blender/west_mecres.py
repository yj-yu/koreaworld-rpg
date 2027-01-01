"""Hapjeong Mecenatpolis residential towers 101, 102 and 103. Exterior only.

From the repository root, Blender 4.3 with Pillow:
nice -n 12 blender -b -t 1 --factory-startup --python-exit-code 1 -P scripts/blender/west_mecres.py -- raw.glb
cp raw.glb hapjeong-mecenat-homes.glb
node scripts/compress-heroes.mjs hapjeong-mecenat-homes.glb

Visual references checked 2026-12-16. No images or brand artwork used as assets.
- https://www.gsenc.com/Business/ResultView.aspx?CompositionNo=575
  https://www.gsenc.com/FileUpload/Business_New/0112XI_Skd1Arr3.jpg
  Builder's plan, 2012. Three six-unit plans, office and circular court.
- https://www.jerde.com/projects/7849/mecenatpolis
  Architect's undated night aerial into the court. Silver framing, deep glazing,
  amber soffits, horizontal rails, planted garden and curving shopping decks.
- https://commons.wikimedia.org/wiki/File:Hapjeong,_Seoul_(2).jpg
  2020-10-25. Southeast elevation. Split bands, paired dark fins every third
  level on the right, steel vent columns, narrow sashes, rising cyan screen.
  Opposite roof rake over the farther wing of 102, also in the builder view.
- https://commons.wikimedia.org/wiki/File:Seoul_Cityscape_From_the_Sky_Park_(6907573433).jpg
  2012-02-20. Northwest view, lower north tower and separated roof fins.
- https://skyscraperpage.com/cities/?buildingID=84544
  https://skyscraperpage.com/cities/?buildingID=84545
  https://skyscraperpage.com/cities/?buildingID=84546
  39, 39 and 29 levels. Heights 137.4, 137.4 and 102.2 m. Last is unconfirmed.
- https://www.openstreetmap.org/way/299640450
  https://www.openstreetmap.org/way/461258168
  https://www.openstreetmap.org/way/461258169
  OpenStreetMap contributors, ODbL. Check levels only. The OSM polygons are
  displaced from the game. Use existing OSM / V-World chunk c_-12_3 instead.

Approximate dimensions and facade. Reuse the game collision and the roofs,
including their 3 m mechanical boxes. The angled roof screens rise to 6 m. Window
pitches, rear elevations, lighting, louvres and entrance details are estimates.
Existing shops and adjacent podiums 143 and 147 retain the shared lower edges.
The office tower and the shopping complex are separate landmarks.
"""

import json
from math import hypot, sin, pi
from pathlib import Path
from random import Random
import subprocess
import sys
import tempfile

import bpy
from PIL import Image, ImageDraw

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path.cwd() / 'scripts/blender'))
from station_coex import Layer, UV, SIZE

frame = Layer('Mecenat_homes_aluminium', .46, .24)
glass = Layer('Mecenat_homes_glow', .31, .17, 1)
# (index, storeys, nominal roof above ground, roof relative to the shared DEM).
# min(vertexMean, heightAt(vertexMeanXZ)) follows chunk-worker.js.
BLOCKS = [(139, 39, 137.4, 137.55821), (149, 39, 137.4, 137.59904),
          (140, 29, 102.2, 102.46079)]
UP = (0, 1, 0)
DOWN = (0, -1, 0)


def site():
    code = """
    import {readFileSync as read} from 'node:fs';
    import {decodeChunk} from './src/chunk-decode.js';
    const {origin:o}=JSON.parse(read('public/chunks/manifest.json'));
    const x=(126.9137652-o.lon)*o.kx, z=(o.lat-37.5510903)*o.kz;
    const {buildings:b}=decodeChunk(new Uint8Array(read('public/chunks/c_-12_3.bin')).buffer);
    const footprints=[139,149,140].map(i=>{
      const pts=b[i].pts;
      return Array.from({length:pts.length/2},(_,j)=>[pts[2*j]-x,pts[2*j+1]-z]);
    });
    console.log(JSON.stringify(footprints));
    """
    outlines = json.loads(subprocess.check_output(['node','--input-type=module','-e',code]))
    for ring, p, n in zip(outlines, [(24.3,9.8),(-50.2,-11.9),(7,-69.6)], [30,30,26]):
        assert len(ring) == n and hypot(ring[0][0]-p[0],ring[0][1]-p[1]) < .13
        assert ring[15][0] > 20+ring[16][0] and ring[15][1] < ring[16][1]-20
    return outlines


def atlas():
    """Draw a common day and emission atlas. Authored here, entirely procedural."""
    image = Image.new('RGB', (SIZE,SIZE), '#182831')
    draw = ImageDraw.Draw(image)
    rng = Random(201206)
    UV.clear()

    def tile(k,x,y,w,h):
        UV[k] = (x+.5,y+.5,w-1,h-1)

    def rect(a,b,c,d,k):
        draw.rectangle((a,b,c,d),'#'+k)

    def pane(x,y,u,v,c):
        rect(x,y,u,v,c)
        rect(x,y,u,y,'384d5a')
        rect(x,y+1,u,y+1,'536a77')
        rect(x,y+2,x,v,'425e69')
        rect(u,y+1,u,v,'92a7af')

    # Face coordinates increase from right to left when viewed from outdoors.
    # Two separate sheets correspond to the river/front and the return bays.
    for main in [True,False]:
        name = 'view' if main else 'wing'
        x0, width = (2,676) if main else (686,332)
        tile(name,x0,2,width,648)
        bars = ([0,31,64,91,141,189,206,224,263,298,354,382,397,412,455,469,
                 507,550,565,594,624,651,676] if main else
                [0,34,69,85,125,168,183,200,227,244,271,300,332])
        vents = [64,565] if main else [244]
        mirror = ['829ea9','849fa9','88a4ae','7e9ba7','7b97a5','859da6','7e96a0']
        dark = ['495e6b','536e7a','587181','576d7c','637d8b','485f6b']
        for r in range(18):
            y = 2+36*r
            rect(x0,y,x0+width-1,y+35,'6a8392')
            for i,(a,b) in enumerate(zip(bars,bars[1:])):
                x,u = x0+a,x0+b-1
                if a in vents:
                    rect(x,y,u,y+35,'9c9693')
                    rect(x+2,y,u-2,y+34,'c8b9ad')
                    rect(x+2,y+1,u-2,y+4,'615f60')
                    rect(x+4,y+5,u-5,y+32,'c2b6af')
                    if rng.random()<.54:
                        rect(x+2,y+6,u-2,y+24,'2c3540')
                        for j in range(8,25,3):
                            rect(x+3,y+j,u-3,y+j,'5d636a')
                    else:
                        rect(x+6,y+17,x+9,y+21,'777477')
                        rect(x+9,y+22,x+15,y+22,'837878')
                        rect(x+6,y+16,x+11,y+16,'e5dbcf')
                    rect(x,y+34,u,y+35,'9d9895')
                    continue
                deep = a < 64 or a>593 if main else a<34 or a>270
                sash = b-a < 21
                sky = rng.choice(dark if deep else mirror)
                pane(x,y,u,y+34,sky)
                rect(x+1,y+1,u-1,y+6,'677e8e' if not deep else '3d5665')
                rect(x+1,y+7,u-1,y+7,'b4bdbe')
                rect(x+1,y+8,u-1,y+8,'647985')
                rect(x+2,y+23,u-1,y+33,'7b96a2' if not deep else '445f6d')
                rect(x,y+23,u,y+23,'afbcbf')
                rect(x,y+24,u,y+24,'576d7a')
                rect(x,y+34,u,y+34,'c7cecb')
                rect(x,y+35,u,y+35,'8899a1')
                if sash:
                    rect(x+2,y+8,u-2,y+23,rng.choice(['303c48','3e515d','566574','596972']))
                    rect(x+2,y+8,u-2,y+9,'2d3c49')
                    if rng.random()<.36:
                        rect(x+2,y+9,u-2,y+22,'19212d')
                        rect(x+3,y+11,u-3,y+21,'243342')
                        draw.polygon([(x+3,y+9),(u-3,y+9),(u-3,y+14),(x+3,y+11)],'#526775')
                    rect(u-1,y+7,u-1,y+24,'cbd0cd')
                elif not deep and rng.random()<.25:
                    rect(x+2,y+10,u-1,y+13,'8ca5ab')
                rect(x,y,x,y+35,'b9c4c3')
            # Only the lower sheet reflects a dark neighbouring silhouette.
            if r>=11:
                for a,b in zip(bars,bars[1:]):
                    if a in vents or b-a<20: continue
                    x,u=x0+a+3,x0+b-3
                    lip=12+(a//90)%4
                    if r>=lip:
                        top=10 if r>lip else 15+(a//30)%4
                        rect(x,y+top,u,y+22,'506976' if r>lip else '64818c')
                        rect(x,y+25,u,y+33,'556e7b')
                        if a%3: rect(x+3,y+top,x+4,y+22,'5e7883')
                        if a%2: rect(x,y+12 if r>lip else y+20,u,y+13 if r>lip else y+21,'5b7682')
            if main:
                rect(x0+297,y,x0+299,y+35,'52636d')
                rect(x0+300,y,x0+303,y+35,'c2cecf')
                rect(x0+304,y,x0+305,y+35,'93a6a8')
        # Gutter texels avoid pulling the black night map through vertical seams.
        image.paste(image.crop((x0,2,x0+width,3)),(x0,1))
        image.paste(image.crop((x0,649,x0+width,650)),(x0,650))

    # Occupied windows span adjacent rooms. Vary pattern by block, face and run.
    rect(0,653,1023,948,'000000')
    for n in range(8):
        if n<4:
            x,y = (n%3)*340+3,656+(n//3)*148
            tile('lights'+str(n),x,y,338,144)
            rooms = [(46,95),(112,148),(154,191),(206,227),(235,275)]
            bars=[70,131,177,254]
        else:
            x,y = 343+170*(n-4),804
            tile('side'+str(n),x,y,166,144)
            rooms = [(18,34),(43,84),(100,121),(136,150)]
            bars=[62,113]
        for r in range(9):
            tint = rng.choice(['f1cc8a','cf9756','e5b476','e5e9c6','fdce7b','accbcb'])
            for a,b in rooms:
                if rng.random()>.19: continue
                c = rng.choice([tint,tint,'926c48','926c48','a5b3a2'])
                y0 = y+r*16+4
                rect(x+a+1,y0,x+b-1,y0+5,c)
                if rng.random()<.25:
                    rect(x+a+1,y0+2,x+b-1,y0+5,'503b31')
                rect(x+a+1,y0,x+b-1,y0,'f2d694' if c==tint else 'ac9067')
                for bar in bars:
                    if a<bar<b:rect(x+bar,y0,x+bar,y0+6,'141617')
                rect(x+a+1,y0+7,x+b-1,y0+8,'30251e')

    # Brushed rails, blue frit, an open screen and shop glass.
    for ix,(key,color) in enumerate({
        'snow':'dce1df','edge':'c6d0d1','steel':'9bacaf','grey':'89949b',
        'reveal':'596873','graphite':'324450','gasket':'17282f','blade':'172027',
        'metal':'b1a59a','stone':'b8ad99','teal':'437485','ice':'83dadd',
        'red':'d54835','dark':'000000','gold':'ffcb82','amber':'a97c51'
    }.items()):
        a=ix*40
        rect(a,989,a+39,1023,color)
        UV[key]=(a+20,1006,0,0)

    # Fine staggered stone, fluted bronze and the green glass balustrade.
    tile('limestone',2,953,257,32)
    tile('flutes',269,953,218,32)
    tile('rail',495,953,140,32)
    rect(0,951,261,987,'af9f89')
    for j in range(8):
        v=953+j*4
        for a in range(-7 if j%2 else 0,261,17):
            c=rng.choice(['d8c9b2','cec0ab','dbccb5','ddceb7'])
            rect(max(a,0),v,min(a+15,261),v+2,c)
    rect(0,953,260,953,'ece0d2')
    rect(0,983,260,985,'aa9278')
    rect(267,951,490,987,'886d59')
    for a in range(268,487,5):
        rect(a,953,a+2,984,'ceb99c')
        rect(a+1,953,a+1,984,'e4ceb0')
        rect(a+4,953,a+4,984,'675240')
    rect(493,951,638,987,'435d61')
    rect(493,955,638,984,'5a8080')
    rect(494,956,638,972,'6d9995')
    rect(494,977,638,980,'648887')
    rect(494,954,638,955,'bfc9c0')
    for a in range(494,637,23):
        rect(a,956,a+1,985,'abbdb3')
    tile('foyer',642,954,186,68)
    tile('foyerLight',834,954,186,68)
    rect(641,951,829,1023,'263944')
    rect(832,951,1023,1023,'000000')
    # One six-bay lobby panorama and its night mask in the original tiles.
    # Keep the sign band clear of mullions and lit trim at eye level.
    for j in range(6):
        a=643+31*j
        def pane_pair(x,y,u,v,day,night='000000'):
            rect(a+x,954+y,a+u,954+v,day)
            rect(a+x+192,954+y,a+u+192,954+v,night)
        pane_pair(0,0,30,22,'1a2c35')
        pane_pair(0,2,30,5,'2c3e48')
        pane_pair(0,23,30,23,'747e7c')
        pane_pair(0,24,30,66,'3d5261','272221')
        pane_pair(1,25,29,31,'50646f','674b36')
        pane_pair(2,26,28,26,'7f8984','a07442')
        for x in (6,21):
            pane_pair(x,29,x+3,29,'e2c9a2','ffd797')
        pane_pair(1,32,29,34,'2c4151','483122')
        pane_pair(1,35,29,55,'455b68','715038')
        pane_pair(1,56,29,56,'233947')
        pane_pair(1,57,29,63,'40525c','48352a')
        pane_pair(1,64,29,66,'203846')
        # Lit timber fins at the ends, recessed niches, two planters.
        if j in (0,5):
            for x in range(3,29,4):
                pane_pair(x,34,x+1,56,'927957','83502e')
            pane_pair(7,38,23,51,'2a414b','38281d')
            pane_pair(8,39,22,49,'8a8d85','c79456')
        elif j in (1,4):
            pane_pair(5,34,23,55,'324651','3c2f27')
            pane_pair(7,35,7,54,'928674','d69449')
            pane_pair(17,41,17,54,'182831')
            for x,y in [(15,41),(10,45),(16,47),(21,43),(19,46)]:
                pane_pair(x-2,y-1,x+2,y+2,'223c3b','211d16')
            pane_pair(13,53,21,59,'243342')
            pane_pair(13,53,21,53,'727e7f','67462c')
        else:
            pane_pair(1,37,29,46,'65707a','8b6343')
            pane_pair(1,48,29,49,'ada88f','ba8e57')
            pane_pair(1,50,29,59,'273847','3d3026')
            pane_pair(1,58,29,58,'60554b','a06934')
        # Glints and dark gaskets under the slab.
        pane_pair(0,24,0,66,'899c9f')
        pane_pair(1,24,1,66,'152737')
        pane_pair(29,24,29,66,'192c37')

    return image.convert('P',palette=Image.Palette.ADAPTIVE,colors=128,dither=Image.Dither.NONE)


def unit(a,b):
    dx,dz=b[0]-a[0],b[1]-a[1]
    w=hypot(dx,dz)
    return dx/w,dz/w


def mitre(ring, depth):
    """A closed skin outside the worker's 0.2 m projecting apartment spandrels."""
    for a,b,c in zip(ring[-1:]+ring[:-1],ring,ring[1:]+ring[:1]):
        tx,tz=unit(a,b)
        ux,uz=unit(b,c)
        d=depth/(1+tx*ux+tz*uz)
        yield b[0]+(tz+uz)*d,b[1]-(tx+ux)*d


class Edge:
    """Counterclockwise XZ outline. Distance a increases to the viewer's left."""
    def __init__(self,a,b):
        self.x,self.z=a
        self.dx,self.dz=unit(a,b)
        self.w=hypot(a[0]-b[0],a[1]-b[1])
        self.normal=(self.dz,0,-self.dx)
        self.inner=(-self.dz,0,self.dx)
        self.right=(-self.dx,0,-self.dz)
        self.left=(self.dx,0,self.dz)

    def p(self,a,y,t=0):
        return (self.x+a*self.dx+t*self.dz,y,self.z+a*self.dz-t*self.dx)

    def facing(self,a,b,y0,y1,t,key,lit=None,u=(0,1),v=(0,1),night=None):
        layer=glass if lit else frame
        uv=[(u[0],v[0]),(u[1],v[0]),(u[1],v[1]),(u[0],v[1])]
        layer.panel([self.p(a,y0,t),self.p(b,y0,t),self.p(b,y1,t),self.p(a,y1,t)],
                    self.normal,key,uv,lit,night)

    def flat(self,a,b,y,t0,t1,key,up=True):
        frame.panel([self.p(a,y,t0),self.p(b,y,t0),self.p(b,y,t1),self.p(a,y,t1)],
                    UP if up else DOWN,key)

    def end(self,a,y0,y1,t0,t1,sign,key):
        frame.panel([self.p(a,y0,t0),self.p(a,y1,t0),self.p(a,y1,t1),self.p(a,y0,t1)],
                    self.left if sign else self.right,key)

    def beam(self,a,b,y0,y1,t,key,side='reveal',t0=-.01,lit=None,ends=True):
        self.facing(a,b,y0,y1,t,key,lit)
        self.flat(a,b,y1,t0,t,key)
        self.flat(a,b,y0,t0,t,side,False)
        if ends:
            self.end(a,y0,y1,t0,t,False,side)
            self.end(b,y0,y1,t0,t,True,side)

    def slant(self,a,b,yA,yB,t0,t1,h,key,lit=None):
        p=self.p
        layer=glass if lit else frame
        layer.panel([p(a,yA,t1),p(b,yB,t1),p(b,yB+h,t1),p(a,yA+h,t1)],
                    self.normal,key,lit=lit)
        frame.panel([p(a,yA,t0),p(b,yB,t0),p(b,yB+h,t0),p(a,yA+h,t0)],
                    self.inner,'graphite')
        for y,normal,tone in [(0,DOWN,'reveal'),(h,UP,'steel')]:
            frame.panel([p(a,yA+y,t0),p(a,yA+y,t1),p(b,yB+y,t1),p(b,yB+y,t0)],normal,tone)
        self.end(a,yA,yA+h,t0,t1,False,'steel')
        self.end(b,yB,yB+h,t0,t1,True,'steel')


def windows(e,i,block,y0,y1,count,u0,u1,cut):
    """Keep floor lines aligned across all 26 or 30 stepped corners."""
    is_main = u0 is not None
    tile = 'view' if is_main else 'wing'
    if not is_main:
        n=i+block
        sw=min(1,max(.067,e.w/15.4))
        u0=(1-sw) * (.0,.28,.37,.52,.74,1)[n%6]
        u1=u0+sw
    if e.w<1.04:
        e.facing(0,e.w,max(y0,cut),y1,0,'reveal')
        return
    rate=(y1-y0)/count
    first = 0
    while first<count:
        rows=min(9,count-first)
        tone=(i+2*block+first//9)%4
        day=0 if first==0 else 9 if first==9 else 5 if first==18 else 8
        trim=max(0,(cut-y0)/rate-first)
        coords=((day+trim)/18,(day+rows)/18)
        lit='lights'+str(tone) if is_main else 'side'+str(4+tone)
        # Night UV is independent of the day data. Crossing a half-floor would
        # place light on a spandrel. Use the same floor boundaries for both maps.
        v0,v1 = trim/9,rows/9
        if e.w<3.3 or i in (1,3,4,5,7,9,10,12,14,16,18):
            lit='dark'
        e.facing(0,e.w,y0+(first+trim)*rate,y0+(first+rows)*rate,0,tile,lit,
                 (u0,u1),coords,[(u0,v0),(u1,v0),(u1,v1),(u0,v1)])
        first+=rows


def gallery(e,width,level,deck,first):
    """A shallow bow facing the court, below the residential window line."""
    top=deck-.18 if level==2 else (first,9.51)[level]
    lo=top-1.28
    n=min(6,max(3,round(width/3.2)))
    # Keep the first bow behind the perpendicular sign blades (.43 m).
    toe,bow=(.085,.21) if level==0 and first>5 else (.127,.46)
    points=[(j*width/n,toe+bow*sin(pi*j/n)**2) for j in range(n+1)]
    for j,((a,t),(b,r)) in enumerate(zip(points,points[1:])):
        p=e.p
        front=[p(a,lo,t),p(b,lo,r),p(b,top,r),p(a,top,t)]
        key='flutes' if 0<j<n-1 and level==1 else 'limestone'
        frame.panel(front,e.normal,key)
        frame.panel([p(a,lo,t),p(b,lo,r),p(b,lo,0),p(a,lo,0)],DOWN,'graphite')
        frame.panel([p(a,top,t),p(b,top,r),p(b,top,0),p(a,top,0)],UP,'stone')
        if level<2:
            frame.panel([p(a,top,t),p(b,top,r),p(b,top+.56,r),p(a,top+.56,t)],e.normal,'rail')
        glass.panel([p(a,lo,t+.018),p(b,lo,r+.018),p(b,lo+.065,r+.018),p(a,lo+.065,t+.018)],
                    e.normal,'metal',lit='amber')
    e.end(0,lo,top,0,toe,False,'metal')
    e.end(width,lo,top,0,toe,True,'metal')


def lobby(e,i,block,start,top,shopline):
    """Retail plinth, a pair of broad stone fascias and spaced recessed doors."""
    if start>=top:
        return
    w=e.w
    # A shallow trough at the foot of the west wall of 103 falls by 4.1 cm.
    foot=-.047 if block==2 and i==19 else start
    # The map assigns real tenants here. Their projecting sign faces sit
    # .145 m or more out from the footprint, up to local y=4.37. Recess
    # just this low plinth and keep the bowed balcony above that band.
    # These are clearances for the game, not surveyed balcony heights.
    shops = not start and (block==1 and 8<=i<=13 or block==2 and i in (15,17,19))
    first = 5.85 if shops else 4.65
    # Each arcade shares mitred corners. Individual offsets would leave
    # little blades in the passage between adjacent entrances.
    inset = block==1 and shops or block==2 and 18<=i<=23
    if inset:
        lo,hi,recess=(8,13,.188-.052) if block==1 else (18,23,.087-.026)
        a,b=shopline[i:i+2]
        if i==lo:
            x,_,z=e.p(0,0,-recess)
            a=x,z
            e.end(0,foot,top,-recess,0,True,'reveal')
        if i==hi:
            x,_,z=e.p(w,0,-recess)
            b=x,z
            e.end(w,foot,top,-recess,0,False,'reveal')
        sill=Edge(a,b)
        frame.panel([e.p(0,top),e.p(w,top),sill.p(sill.w,top),sill.p(0,top)],DOWN,'reveal')
        e,w=sill,sill.w
    # On 101 the map's balconies start above head height. Keep their
    # outer screen there, but step back the glazing along the actual paths.
    passage=block==0 and i in (17,21,22,23,27,28)
    if passage:
        a,b=shopline[i:i+2]
        if i in (17,21,27):
            x,_,z=e.p(0,0,-.252)
            a=x,z
            e.end(0,0,2.81,-.252,0,True,'reveal')
        if i in (17,23,28):
            x,_,z=e.p(w,0,-.252)
            b=x,z
            e.end(w,0,2.81,-.252,0,False,'reveal')
        entry=Edge(a,b)
        frame.panel([e.p(0,2.81), e.p(w,2.81), entry.p(entry.w,2.81),entry.p(0,2.81)],DOWN,'reveal')
        foot=2.81
        sections=max(1,round(entry.w/8.6))
        for j in range(sections):
            entry.facing(entry.w*j/sections,entry.w*(j+1)/sections,0,foot,0,'foyer','foyerLight',v=(0,.64))
    levels=[foot]+[c for c in (first,9.51) if start<c-.2]+[top]
    for y0,y1 in zip(levels,levels[1:]):
        rise=y1-y0
        h=min(.76,rise*.27)
        segments=max(1,round(w/8.6))
        for j in range(segments):
            a,b=w*j/segments,w*(j+1)/segments
            if b-a<1.15:
                e.facing(a,b,y0,y1-h,.0,'reveal')
            else:
                # Crop and phase the upper storeys. Only ground floor shops
                # need a blank fascia behind the mapped lettering.
                span=min(1,(b-a)/7.6)
                phase=(i+j+block+round(y0))%3
                if y0>0:
                    span=min(span,2/3)
                u=phase*(1-span)/2
                v=(0,1 if shops and y0<=0 else .64)
                if passage and y0==foot:
                    v=(.38,.59)
                e.facing(a,b,y0,y1-h,0,'foyer','foyerLight',(u,u+span),v)
        e.facing(0,w,y1-h,y1-.12,.024,'stone')
        e.facing(0,w,y1-.12,y1,.052,'edge')
        e.flat(0,w,y1-h,-.04,.052,'reveal',False)
        e.flat(0,w,y1,-.04,.066,'steel')
        if w>3:
            e.facing(0,w,y1-h-.08,y1-h-.015,.062,'metal','amber')
    if w>3:
        for j in range(max(1,round(w/4.48))):
            x=(j+.15)*w/max(1,round(w/4.48))
            e.beam(x-.12,x+.12,foot,top,.032 if shops or inset else .096,
                   'graphite' if shops else 'steel','gasket',ends=True)
            if passage:
                x=x*entry.w/w
                entry.facing(x-.065,x+.065,0,foot,.018,'steel')
    if i in ((0,23,25,27),(11,13,15),(15,17,19))[block] and start==0:
        end=w
        if block==2 and i==15: end=w-4
        if block==2 and i==19: end=w*.43
        for level in range(3):
            gallery(e,end,level,top,first)
    if i not in (11,15,17,23,27) or start>.01 or w<6:
        return
    # Abstract lobby with transom, dark head, portals and pull handles.
    c=w*.5
    detail = i in (11,15)
    drop=.50 if shops else 0
    slim=passage or (block==2 and inset)
    for a in [c-2.25,c+1.87]:
        e.beam(a,a+.38,foot if passage else 0,3.35 if shops else 4.32,
               .034 if slim else .149,'stone')
    e.beam(c-2.48,c+2.48,3.45-drop,3.75-drop,.19,'graphite','metal')
    e.beam(c-2.52,c+2.52,3.75-drop,3.85-drop,.213,'edge')
    e.facing(c-1.94,c+1.94,3.43-drop,3.48-drop,.199,'edge','gold')
    if passage:
        e=entry
        c=e.w*.5
    for j in range(-1,2):
        x=c+j*1.25
        e.facing(x-.58,x+.58,0,2.63,.012 if slim else .07,'foyer','foyerLight',(.34+.16*j,.49+.16*j),(0,.64))
        e.facing(x-.61,x+.61,2.64,3.37-drop,.068,'graphite')
        e.facing(x-.61,x+.61,2.57,2.67,.119,'steel')
        e.facing(x-.64,x-.57,0,3.37-drop,.035 if slim else .135,'edge')
        if detail:
            e.facing(x+.41,x+.45,.90,1.65,.159,'snow')
    e.facing(c+1.83,c+1.9,0,3.38-drop,.035 if slim else .135,'steel')


def crown(e,bottom,roof,u0,u1,rising):
    """Paired blades, narrow gaps, an exposed truss and cyan coping."""
    w,p=e.w,e.p
    def z(a):
        s=u0+(u1-u0)*a/w
        if not rising: s=1-s
        return roof+.17+5.54*s

    a,b=z(0),z(w)
    # Low edge is only a coping above the main roof. Keep the tower silhouette open.
    e.facing(0,w,bottom,roof+.11,.009,'graphite')
    e.flat(0,w,roof+.11,-.06,.06,'grey')
    frame.panel([p(0,roof-.01,-.056),p(w,roof-.01,-.056),
                 p(w,roof+.11,-.056),p(0,roof+.11,-.056)],e.inner,'reveal')
    # Fritted glass and a fan of progressively shorter sunshades.
    frame.panel([p(0,bottom,.045),p(w,bottom,.045),p(w,b,.045),p(0,a,.045)],
                e.normal,'teal')
    members=max(1,round(w/2.34))
    for n in range(members+1):
        x=.083+(w-.166)*n/members
        e.beam(x-.061,x+.061,bottom,z(x),.12,'steel','graphite',-.097)
        if n%3==0 and z(x)>roof+.65:
            frame.panel([p(x-.061,roof,-.102),p(x-.061,z(x),-.102),
                         p(x+.061,z(x),-.102),p(x+.061,roof,-.102)],e.inner,'grey')
    for n in range(13):
        v=bottom+.12+n*.568
        if v+.093>=max(a,b):break
        lo,hi=0,w
        if v+.093>min(a,b):
            cross=w*(v+.093-a)/(b-a)
            if a>b: hi=cross
            else: lo=cross
        if hi-lo <.12:continue
        e.beam(lo,hi,v,v+.088,.224,'steel','graphite',.047,ends=False)
    # The illuminated outer edge traces the real inclined blade.
    e.slant(0,w,a,b,-.098,.24,.134,'steel')
    glass.panel([p(0,a-.072,.267),p(w,b-.072,.267),p(w,b+.119,.267),p(0,a+.119,.267)],
                e.normal,'ice',lit='ice')
    if max(a,b)>roof+5.5:
        # Open back bracing is visible from the pedestrian bridge and rooftops.
        if w>22:
            first=1.3 if a>b else w-12.3
            for j in range(3):
                u=first+3.58*j
                v=u+3.42
                e.slant(u,v,roof+.12,z(v)-.13,-.31,-.16,.112,'reveal')
                e.slant(u,v,z(u)-.13,roof+.12,-.49,-.34,.104,'grey')
        x=.44 if a>b else w-.44
        e.beam(x-.1,x+.1,z(x)+.14,z(x)+.255,.12,'red','red',-.05,lit='red')


def fascia(e,y0,y1,n,start,end,reverse,lights):
    """Facade accents from the southeast view, continued around the west blade."""
    w=e.w
    def to_x(f):
        return (f-start)*w/(end-start)
    for centre,t,depth,tone in [(.093,.105,.12,'edge'),(.136,.108,.18,'edge'),
                                (.444,.28,.265,'snow'),(.839,.094,.12,'edge'),
                                (.878,.11,.14,'edge')]:
        x=to_x(centre)
        if x-t*.5<0 or x+t*.5>w:continue
        e.beam(x-t*.5,x+t*.5,y0,y1,depth,tone,'reveal')
    # Narrow dark fins over just one half of the elevation, not floor slabs.
    left,right=(.556,.999) if reverse else (.001,.444)
    a,b=max(.015,to_x(left)),min(w-.015,to_x(right))
    pitch=(y1-y0)/n
    if b-a>.25:
        for j in range(n,0,-3):
            level=y0+pitch*j
            for dy in [-.24,-1.30]:
                e.beam(a,b,level+dy,level+dy+.138,.407,'blade','gasket',.006)
    if lights:
        # Short return grille at the outer corner of the river elevation.
        for j in range(10):
            h=y1-.34-.505*j
            e.beam(.896*w,w-.018,h,h+.085,.211,'steel','graphite',ends=False)
        for j in range(8,n,12):
            x=w*.94
            level=y0+j*pitch-.18
            e.beam(x-.18,x+.18,level-.08,level+.08,.19,'steel')
            e.facing(x-.125,x+.125,level-.055,level+.055,.204,'red','red')


def tower(block,ring,spec):
    b,storeys,h,roof=spec
    # The apartment worker gives 101 its own 20 cm ledge. Other towers are glass.
    corners=list(mitre(ring,{139:.278,149:.188,140:.087}[b]))
    # Cut back acute mitres. Continuing a pair of parallel offsets to their
    # intersection would put a narrow point up to a metre into the footway.
    links=list(zip(corners,corners[1:]+corners[:1]))
    left,right=list(corners),list(corners)
    for j,((x,z),(a,c)) in enumerate(zip(corners,ring)):
        if hypot(x-a,z-c)<.49:
            continue
        ux,uz=unit(*links[j])
        vx,vz=unit(*links[j-1])
        trim=(a-x)*ux+(c-z)*uz-.31
        if trim<=0:
            continue
        left[j]=(x-trim*vx,z-trim*vz)
        right[j]=(x+trim*ux,z+trim*uz)
        tip=Edge(left[j],right[j])
        low=13.48 if b==149 and 16<=j<=19 else 0
        tip.facing(0,tip.w,low,roof+.11,0,'steel')
    edges=[Edge(a,c) for a,c in zip(right,left[1:]+left[:1])]
    west=[19,21,23] if b!=140 else [19]
    lengths=sum(edges[k].w for k in west)
    # Register window widths across the two one-metre steps on 101 and 102.
    sides={15:(0,1)}
    offset=0
    for k in west:
        step=edges[k].w/lengths
        sides[k]=(offset,offset+step)
        offset+=step
    deck=14.54+roof-h
    top=roof-1.26
    n=storeys-3
    shopline=list(mitre(ring,.052 if b==149 else .026))
    if b==140:
        # The acute point of 103 would project the mitre 12.5 cm into
        # the footway. Keep this one corner within its adjacent fins.
        x,z=ring[19]
        a,c=shopline[19]
        k=min(1,.055/hypot(a-x,c-z))
        shopline[19]=x+(a-x)*k,z+(c-z)*k
    for i,e in enumerate(edges):
        base=0.
        if b==149:
            if i<=8 or i>=25: base=19.25
            elif 15<=i<=21: base=13.48
            elif i==23: base=5.26
            # Partial party walls: retain the remaining shop bays and doors.
            exposed={8:(.86,e.w,0.),15:(0.,25.,0.),21:(7.36,e.w,5.26),25:(0.,4.13,0.)}
            if i in exposed:
                a,c,start=exposed[i]
                first=e.p(a,0)
                last=e.p(c,0)
                part=Edge((first[0],first[2]),(last[0],last[2]))
                lobby(part,i,block,start,min(base,deck),shopline)
        lobby(e,i,block,base,deck,shopline)
        u0,u1=sides.get(i,(None,None))
        sill=max(base,deck)
        windows(e,i,block,deck,top,n,u0,u1,sill)
        if u0 is not None:
            fascia(e,deck,top,n,u0,u1,i in west,i==15)
            crown(e,top,roof,u0,u1,i in west or (b==149 and i==15))
        else:
            compact = i in (8,11,13,25,27,29) if b!=140 else i in (8,11,13,21,23,25)
            if compact:
                low,high={11:(.92,.68),13:(.66,.40)}.get(i,(.46,.77))
                crown(e,top,roof,low,high,True)
            else:
                e.facing(0,e.w,top,roof+.96,0,'wing',u=(0,min(e.w/16,1)),v=(14/18,14.8/18))
                e.flat(0,e.w,roof+.96,-.12,.08,'steel')
                e.facing(0,e.w,roof+.74,roof+.97,.05,'edge')
        if e.w>.92:
            e.beam(.028,.139,sill,top,.12,'steel')
        if e.w>3.8 and u0 is None:
            e.beam(e.w-.20,e.w-.044,sill,top,.16,'edge','graphite')
        if e.w>5.5 and u0 is None:
            at=e.w*.73
            e.beam(at,at+.117,sill,top,.205,'steel')
            for v in range(2):
                x=e.w*.19
                y=top+v*.82
                e.beam(x-.56,x+.56,y+.18,y+.30,.28,'reveal','gasket',ends=False)
        e.beam(0,e.w,sill-.08,sill+.15,.145,'steel','graphite',ends=False)


def build(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    rings=site()
    atlas_png=atlas()
    for i,(ring,spec) in enumerate(zip(rings,BLOCKS)):
        tower(i,ring,spec)
    tris=sum(len(f)-2 for layer in (frame,glass) for f in layer.faces)
    print('Mecenatpolis homes',tris,'triangles')
    assert tris < 16000
    with tempfile.TemporaryDirectory(dir=out.parent) as tmp:
        png=Path(tmp)/'Mecenatpolis_homes.png'
        atlas_png.save(png,optimize=True)
        print('atlas bytes',png.stat().st_size)
        texture=bpy.data.images.load(str(png))
        for layer in [frame,glass]:
            layer.build(texture)
        texture.pack()
        bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_yup=True,
                                  export_animations=False,export_cameras=False,export_lights=False)


if __name__=='__main__':
    build(Path(sys.argv[sys.argv.index('--')+1]).resolve())
