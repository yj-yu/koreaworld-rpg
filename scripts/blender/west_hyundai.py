"""Hyundai Department Store Sinchon, 83 Sinchon-ro. Inline cladding.

Run in the project root with Blender 4.3, Pillow and fonts-noto-cjk.
nice -n 19 blender -b -t 1 --factory-startup --python-exit-code 1 -P scripts/blender/west_hyundai.py -- raw.glb
node_modules/.bin/gltfpack -i raw.glb -o sinchon-dept-store.glb -km -vpi -vp 16 -vt 13 -vn 8

node scripts/validate-assets.mjs --file sinchon-dept-store.glb --kind landmark

Public asset, plain glTF with KHR_mesh_quantization. Use the same position
grid on the interlocking glass and stone layers. The shared indexed palette
atlas contains the upper shadow joint, tile courses and repeated louvres.

Sources viewed 2026-12-16. Photographs used for visual checks only.
- public/chunks/c_-8_2.bin, building 106, OSM / V-World game footprint,
  27 perimeter points, h=57. The existing block supplies walls, pavement shops,
  roof and collision. Its geodetic anchor is the vertex mean, not area centroid.
- https://www.ehyundai.com/newPortal/DP/DP000000_V.do?branchCd=B00127000
  Official southeast photo, undated. Arched glass, three progressively narrower
  rows, rounded corner, recessed observation lift and off-white tile grid.
- https://www.ehyundai.com/newPortal/DP/FG/FG000000_V.do?branchCd=B00127000
  Official store directory, main building 1F to 12F, basements B1 to B4.
- https://english.visitkorea.or.kr/svc/contents/contentsView.do?vcontsId=147911
  https://tong.visitkorea.or.kr/cms/resource/33/4020233_image2_1.jpg
  Korea Tourism Organization, undated street elevation, Sinchon-ro entrance.
  Black outer portal, square fasteners on the inner frame, four mirrored strips.
- https://commons.wikimedia.org/wiki/File:Sinchon_rotary_2020-03.jpg
  March 2020 aerial. Projecting middle of the restaurant windows, entrance depth,
  display, cylindrical lift and pavement. The display changes with the season.
- https://commons.wikimedia.org/wiki/File:Heavy_snow_in_Seoul,_4_Jan._2010_-_the_road.jpg
  2010-01-04 view from east. Paired east recesses, square accents and roof title.

Approximate dimensions and facade. A solid game chunk fills the real corner
recess, so the lift wraps its outside edge under an extended soffit. No interior.
Rear, west, fine mullion pitch, light levels and lighting patterns are estimates.
The adjacent rear block hides the lower north wall. The game supplies the shops
below this skin and the last two metres below the roof. Original atlas, display
artwork and standard type. The high sign uses the generic in-game name.
No photographic textures or corporate emblems.
"""
import json
from math import cos, hypot, pi, sin
from pathlib import Path
import subprocess
import sys
import tempfile

import bpy
from mathutils import Vector
from PIL import Image, ImageDraw, ImageFont

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path.cwd() / 'scripts/blender'))
from station_coex import Layer, UV, SIZE

stone = Layer('Sinchon_porcelain', .57, .09)
light = Layer('Sinchon_glow', .26, .24, 1)
W, H = 512, 1024
TOP, CUT, LIFT = 54.87, 52.68, 47.32


def footprint():
    code = """
    import fs from 'node:fs';
    import {decodeChunk} from './src/chunk-decode.js';
    const raw=fs.readFileSync('public/chunks/c_-8_2.bin');
    const b=decodeChunk(new Uint8Array(raw).buffer).buildings;
    const matches=b.filter(x=>Math.abs(x.h-57)<.1 && x.pts.length===54);
    if (matches.length!==1) throw Error('Check Sinchon footprint');
    console.log(JSON.stringify([...matches[0].pts]));
    """
    data = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', code]))
    x, z = sum(data[::2])/27, sum(data[1::2])/27
    pts = [(u-x, v-z) for u, v in zip(data[::2], data[1::2])]
    corner = max(range(27), key=lambda i: pts[i][1])
    # Follow the street from southwest to southeast independent of OSM winding.
    step = 1 if pts[(corner-1)%27][0] < pts[(corner+1)%27][0] else -1
    pts = [pts[(corner+(i-6)*step)%27] for i in range(27)]
    assert pts[6][1] == max(q[1] for q in pts) and -40.1 < pts[5][0] < -39.9
    return pts


def artwork(draw, x, y):
    """Original seasonal display, camellias below a crescent of mountain mist."""
    def path(points,c):
        draw.polygon([(x+round(a), y+round(b)) for a,b in points], '#'+c)

    def line(points,c,w=1):
        draw.line([(x+round(a), y+round(b)) for a,b in points], '#'+c, width=w)

    def oval(a,b,r,c):
        draw.ellipse((x+a-r, y+b-r, x+a+r, y+b+r), '#'+c)

    for i,c in enumerate(['102c42','133a50','194257','194e60','205b69','286773']):
        path([(0,12*i),(111,12*i),(111,143),(0,143)],c)
    oval(73,40,26,'e2975a')
    oval(73,39,25,'ffd989')
    for j in range(8):
        a,b = (6+j*19)%84,10+7*j
        line([(a,b),(a+15,b),(a+19,b-2),(a+26,b-2)],'bfaf87')
        line([(a+6,b+2),(a+18,b+2)],'869182')
    for i,c in enumerate(['459197','29747c','105363','0c3e4b']):
        ridge = [(k, 56+i*12+7*sin(k*.079+i)+4*cos(k*.17+i)) for k in range(0,112,3)]
        path(ridge+[(111,ridge[-1][1]),(111,143),(0,143)],c)
    for a,b in [(35,37),(23,27),(45,25),(55,32)]:
        line([(a-4,b-2),(a-2,b-2),(a,b+1),(a+2,b-1),(a+5,b-2)],'fff1ca')
    for dx in (0,2):
        line([(8+dx,143),(25+dx,111),(29+dx,87),(20+dx,70),(7+dx,58)],'423239',2)
        line([(25+dx,111),(49+dx,114),(77+dx,95),(96+dx,62)],'473a35',2)
    leaves = [(5,94,1.35,29),(31,79,1.24,36),(32,133,2.55,37),(30,106,1.22,39),
              (56,107,.87,28),(65,86,.20,43),(56,117,-.2,41),(60,123,-.49,29),
              (77,93,1.33,27),(84,87,.89,36),(15,111,2.04,23),(24,63,2.0,27),
              (45,125,-.98,18),(40,118,1.5,21),(68,109,-.29,42),(10,47,1.39,29)]
    for i,(a,b,ang,length) in enumerate(leaves):
        def point(u,v):
            return (a+length*(u*cos(ang)+v*sin(ang)), b-length*(u*sin(ang)-v*cos(ang)))
        path([point(u,v) for u,v in [(0,0),(.21,-.16),(.6,-.21),(1,0)]],
             ['75ae79','377e5b','3d9275'][i%3])
        path([point(u,v) for u,v in [(0,0),(.35,.18),(.77,.12),(1,0)]],'16554b')
        line([point(.08,0),point(.74,0)],'a5af6e')
    for a,b,r in [(33,77,22),(80,113,17),(17,125,11),(93,74,8),(11,54,8)]:
        for j in range(7):
            ang = j*2*pi/7
            def petal(u,v):
                return (a+r*(u*cos(ang)-v*sin(ang)),b+r*(u*sin(ang)+v*cos(ang)))
            path([petal(u,v) for u,v in [(0,0),(.6,-.38),(.89,-.29),(1,0),(.83,.39),(.36,.43)]],
                 ['ae2640','d64340','f06554','ec5245'][j%4])
            line([petal(.54,-.26),petal(.89,-.14),petal(.93,0)],'fa9462')
        for j in range(5):
            ang = .4+j*2*pi/5
            oval(a+round(.34*r*cos(ang)),b+round(.34*r*sin(ang)),max(2,r//3),
                 ['c02e36','db3736','f26151'][j%3])
        for j in range(6):
            ang = j*pi/3
            oval(a+round(.27*r*cos(ang)),b+round(.27*r*sin(ang)),max(1,r//10),'ffeaa4')
        oval(a,b,max(1,r//6),'d7903d')


def atlas():
    image = Image.new('RGB',(W,H),'#13181e')
    d = ImageDraw.Draw(image)

    def tile(name,x,y,w,h):
        UV[name] = ((x+.5)*SIZE/W,(y+.5)*SIZE/H,(w-1)*SIZE/W,(h-1)*SIZE/H)

    def rect(x,y,w,h,c):
        d.rectangle((x,y,x+w-1,y+h-1),fill='#'+c)

    # Upper restaurant glass. One panorama per row, giving a continuous
    # horizon and thin silver jambs even over the projected centre arc.
    for row,num in enumerate((16,12,8)):
        y = 5 + row*37
        for shift,lit in [(0,False),(256,True)]:
            x = shift+8
            tile(('room' if lit else 'glass')+str(row),x,y,15*num,31)
            rect(x-4,y-2,15*num+8,35,'0c1116' if lit else '384a4f')
            for i in range(num):
                a = x+i*15
                if lit:
                    if '1100111001100111'[(i+row*3)%16]=='0':
                        rect(a+1,y+2,14,28,'0d1d29')
                        continue
                    cool = (i//3+row)%5==2
                    rect(a+1,y+2,14,27,'75878b' if cool else 'b99364')
                    rect(a+1,y+3,14,3,'aac6c9' if cool else 'eed49b')
                    rect(a+1,y+5,14,1,'fce7bc')
                    rect(a+1,y+14,14,15,'384452' if cool else '5f4841')
                    if i%4:
                        rect(a+3,y+19,7,10,'282932')
                    if (i+row)%4==0:
                        rect(a+10,y+6,2,23,'392c2c')
                else:
                    k=(i+row*3)//2%5
                    primary=['386471','407784','538995','629ba1','82b4b3'][k]
                    rect(a,y,15,31,primary)
                    rect(a,y+2,15,2,'365d66')
                    rect(a,y+4,15,6,['438696','538995','629ba1','7aadaf','97bfb6'][k])
                    if i%5 in (0,2):
                        rect(a+3,y+12,1,17,'6f9b9e')
                        rect(a+12,y+8,2,19,'51858a')
                    rect(a+1,y+27-i%4,14,4+i%4,'376775')
                    rect(a,y,15,2,'253c49')
                    rect(a,y,1,31,'c0c5bf')
                    rect(a+1,y+1,1,30,'35525d')
                    rect(a,y+30,15,1,'232c37')

    # Porcelain coursing in real metres, continuous across different wall
    # heights. The dark cornice and its glint are aligned across every miter.
    tile('tile',292,120,210,300)
    rect(288,116,224,308,'e7dfd2')
    for i in range(35):
        for j in range(75):
            x,y=292+i*6,120+j*4
            rect(x,y,6,4,['e8e0d5','e8e0d5','e5ddcf','ebe3d8'][(i*j+i*3+j)%4])
            rect(x,y,6,1,'d9d0c2')
            rect(x,y,1,4,'d8cfc2')
            rect(x+1,y+1,5,1,'ede5db')
    seam=120+round((TOP-CUT)/.195)
    rect(291,seam-2,215,1,'f4efe4')
    rect(291,seam-1,215,2,'343237')
    rect(291,seam+1,215,1,'c9bdac')

    # Shared stone band linking two tiers of windows and lighter centre.
    tile('belt',144,82,20,26)
    rect(140,78,28,34,'d6c6ac')
    rect(140,91,28,8,'e8e0d5')
    rect(140,90,28,1,'ece4d9')
    rect(140,99,28,1,'a39686')
    for a in [144,157,163]:
        rect(a,82,1,26,'bbad99')

    # The lift has a continuous curved curtain wall. Hoop spacing is
    # independent of the storey height in the reference photographs.
    for k in [0,1]:
        x,y = 8+142*k,123
        tile('cab' if k else 'drum',x,y,128,288)
        rect(x-5,y-4,138,297,'0b1016' if k else '1d303e')
        if k:
            for i in range(8):
                rect(x+8+15*i,y,3,288,'233840' if i%3 else '111b24')
            for i in range(9):
                a,b = x+5,y+32*i
                rect(a,b+21,118,2,'695b45' if i%3 else '282632')
                if i==6:
                    rect(x+43,b+2,42,23,'826745')
                    rect(x+45,b+4,38,2,'fff1c7')
                    rect(x+47,b+7,18,16,'30272b')
        else:
            for i,c in enumerate(['142c39','1f3f4f','275063','315d6f','447c8a','3c707f','325762','192e3c',
                                  '162931','1e454e','2d6670','335766','264759','1e3748','152939','14242c']):
                rect(x+8*i,y,8,288,c)
            for i in range(5):
                a=x+38+i*13
                rect(a,y,2,288,'233947')
                rect(a+2,y,1,288,'50808a')
            for i in range(9):
                a,b=x+18,y+32*i
                rect(a,b+23,72,2,'243943')
                d.polygon([(a,b+19),(a+14,b+12),(a+38,b+10),(a+62,b+16),(a+36,b+14),(a+15,b+15)],'#325463')
            for i in range(18):
                b=y+i*16
                rect(x,b,128,1,'0f212e')
                rect(x,b+1,128,1,'c0c6bd')
                rect(x,b+2,128,1,'47535b')
                for a in (x+16,x+112):
                    rect(a,b,1,16,'153443')
            # Wider metal ring immediately above the bronze base.
            rect(x,y+272,128,2,'d9d6c7')
            rect(x,y+274,128,1,'384756')
        rect(x,y,128,2,'0e151c' if k else '17222e')

    # Deep entry glazing. The doors themselves are drawn by the street chunk.
    for k in (0,1):
        x,y = 8+k*256,438
        tile('vestibule' if not k else 'lobby',x,y,240,104)
        rect(x-4,y-4,248,112,'17171d' if k else '2b3944')
        for col in range(12):
            a=x+col*20
            rect(a,y,19,103,('3a302e' if k else ['425765','39505d','35454d','273843'][col%4]))
            if k:
                rect(a,y+13,19,4,'ceb184' if col%4 else 'fff1c7')
                rect(a+1,y+18,17,68,'76614a' if col%3 else '553d31')
                rect(a+4,y+43,6,38,'292831')
                rect(a+12,y+62,5,18,'38292c')
            else:
                rect(a,y+3,19,7,'2b3740')
                rect(a+1,y+13+col%3,18,13,'637886')
                rect(a+1,y+75-col%3*6,18,19,'233343')
                rect(a,y,1,103,'8b969b')
            for j in (0,34,68,102):
                rect(a,y+j,20,2,'1d252d' if not k else '181617')
        for i in (0,1,2):
            rect(x+i*3,y,3,104,['11171c','1e252d','243441'][i])
            rect(x+237-i*3,y,3,104,['11171c','1e252d','243441'][i])
    artwork(d,6,561)
    tile('poster',6,561,112,144)
    # Two different UV crops of a single original textile pattern.
    tile('banner',9,568,23,131)
    for x,key in [(133,'blade'),(179,'bladeLit')]:
        tile(key,x,560,36,146)
        cols = (['1e2d32','526372','96aaae','dfdfcc','738c93','405660','304958','748c98','cad2ce']
                if x==133 else ['060e18','172323','33433e','6f775d','273238','1e2928','1c2c31','394443','696f64'])
        for i,c in enumerate(cols):
            rect(x+4*i,560,4,146,c)
        for i in range(12):
            rect(x,560+12*i,36,1,'43545e' if x==133 else '151c26')

        # Fold over the tips of the bright vertical strips.
        for rim,tip in ((560,567),(705,698)):
            d.polygon([(x,rim),(x+35,rim),(x+18,tip)],
                      '#aeb4b0' if x==133 else '#293438')
            d.polygon([(x,rim),(x+18,tip),(x,tip)],'#526372' if x==133 else '#151c26')
            d.polygon([(x+35,rim),(x+18,tip),(x+35,tip)],'#233947' if x==133 else '#151c26')

    for i,key in enumerate(['lunette','lunetteLit']):
        x,y=231,565+i*72
        tile(key,x,y,270,53)
        rect(x-4,y-3,278,60,'172128' if i else '2a4853')
        for j in range(15):
            a=x+j*18
            if i:
                rect(a+1,y,17,52,'86674e' if j%4 in (1,2) else '18252d')
                rect(a+1,y+21,17,3,'bc9362' if j%4 in (1,2) else '343535')
            else:
                rect(a,y,18,52,['2d687d','447d8b','438899','5a9caa'][(j//2)%4])
                rect(a,y,18,17,'426c7e')
                rect(a,y,1,52,'d8d5c9')
                rect(a+1,y,1,52,'2d454b')
            rect(a,y+16,18,2,'181919' if i else '365260')

    # Plain text in Noto Sans CJK (SIL OFL 1.1), with no brand glyphs.
    font = ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc',45,index=1)
    d.fontmode='1'
    for i,key in enumerate(['name','nameLit']):
        x=256*i
        rect(x,716,256,62,'0a0d11' if i else 'e7dfd2')
        tile(key,x+5,722,246,52)
        if not i:
            d.text((x+131,751),'신촌백화점',font=font,anchor='mm',fill='#ac9f8f')
        d.text((x+128,748),'신촌백화점',font=font,anchor='mm',fill='#ffe4b3' if i else '#333941')

    # Entrance inscription over the recessed door line.
    font = ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc',17,index=1)
    tile('branch',389,81,111,27)
    rect(386,77,120,34,'201e25')
    d.text((445,95),'신 촌 점',font=font,anchor='mm',fill='#f2dfc2')

    # Perforated stone portal, service louvres, entry soffit and lamps.
    tile('entry',5,788,108,108)
    rect(0,783,118,118,'dbd4c9')
    for i in range(5):
        for j in range(5):
            x,y=5+27*i,788+27*j
            rect(x,784,1,117,'b4a99d')
            rect(1,y,117,1,'b4a99d')
            rect(x-1,y-1,4,4,'eee9db')
            rect(x-1,y-1,3,3,'48413d')
    tile('vent',126,786,68,108)
    rect(122,783,76,116,'252935')
    for j in range(18):
        rect(126,786+6*j,68,2,'74706a')
        rect(126,788+6*j,68,1,'453f3f')
    for i,key in enumerate(['soffit','spots']):
        x=206+152*i
        tile(key,x,786,144,108)
        rect(x-3,783,150,116,'0b0d13' if i else '47423e')
        for col in range(4):
            for row in range(2):
                a,b=x+36*col,786+54*row
                if not i:
                    rect(a,b,35,53,'67605a')
                for r,c in [(7,'1a2028'),(5,'cb9e70'),(3,'fff7d8')]:
                    d.ellipse((a+18-r,b+27-r,a+18+r,b+27+r),'#'+c)

    # Three coffered panels with narrow tile courses between them.
    tile('squares',6,910,32,108)
    rect(0,907,135,117,'e5ded3')
    for j in range(3):
        y=910+40*j
        rect(6,y,32,28,'d2c4b0')
        rect(12,y+6,20,16,'e5ddd2')
        for k in range(7):
            rect(6,y+4*k,32,1,'bdaf9d')
        for k in range(5):
            rect(6+6*k,y,1,28,'b9ad9e')
    # Service grilles, grouped into pairs and four-wide registers.
    tile('pair',46,910,28,108)
    for y in (910,973):
        rect(46,y,28,45,'252935')
        for j in range(15):
            rect(46,y+3*j,28,1,'74706a')
    tile('grilles',82,912,216,40)
    rect(78,907,225,50,'e6ded3')
    for k in range(4):
        x=82+56*k
        rect(x,912,48,40,'252935')
        for j in range(13):
            rect(x,912+3*j,48,1,'74706a')
    colours = dict(shell='e8e0d5', highlight='f3ede2', lip='d6c6ac', shade='a39686',
                   black='24222a', trim='343237', deep='151920', reveal='69615e',
                   nickel='aaa9a2', silver='d9d6c7', bronze='74554a', rail='56606a',
                   lamp='ffdda1', amber='d6aa74', dark='213241', dusk='17232c')
    for j,(key,tone) in enumerate(colours.items()):
        x,y = 82+(j%8)*53,960+(j//8)*32
        rect(x,y,53,32,tone)
        tile(key,x+26,y+16,1,1)
    return image.quantize(colors=160,dither=Image.Dither.NONE)


def uvrect(a=0,b=1,c=0,d=1):
    return [(a,c),(b,c),(b,d),(a,d)]


class Edge:
    """Game-space x and z, local x to a viewer's right, depth outward."""
    def __init__(self,A,B):
        self.x,self.z = A
        dx,dz = B[0]-self.x,B[1]-self.z
        self.w = hypot(dx,dz)
        self.c,self.s = dx/self.w,dz/self.w

    def pt(self,x,y,d):
        return (self.x+x*self.c-d*self.s, y, self.z+x*self.s+d*self.c)

    def panel(self,pts,n,key,night=None,uv=None):
        batch = light if night else stone
        normal = Vector(self.pt(*n))-Vector(self.pt(0,0,0))
        batch.panel([self.pt(*q) for q in pts],normal,key,uv,night)

    def wall(self,l,r,b,t,d,key,night=None,uv=None):
        self.panel([(l,b,d),(r,b,d),(r,t,d),(l,t,d)],(0,0,1),key,night,uv)

    def side(self,x,b,t,d,e,sign,key):
        self.panel([(x,b,d),(x,b,e),(x,t,e),(x,t,d)],(sign,0,0),key)

    def shelf(self,l,r,y,d,e,up,key,night=None,uv=None):
        self.panel([(l,y,d),(r,y,d),(r,y,e),(l,y,e)],(0,up,0),key,night,uv)

    def frame(self,l,r,b,t,d,e,key,night=None,uv=None,*,lid=True):
        self.wall(l,r,b,t,e,key,night,uv)
        if e-d<.19:
            return
        self.side(l,b,t,d,e,-1,'reveal')
        self.side(r,b,t,d,e,1,'reveal')
        self.shelf(l,r,b,d,e,-1,'black')
        if lid:
            self.shelf(l,r,t,d,e,1,'nickel')

    def curve(self,start,end,b,t,key,night=None,uv=None):
        a,d=start
        c,e=end
        self.panel([(a,b,d),(c,b,e),(c,t,e),(a,t,d)],(d-e,0,c-a),key,night,uv)

    def tile(self,l,r,b,t,d):
        self.wall(l,r,b,t,d,'tile',uv=porcelain(r-l,b,t))


def porcelain(width,b,t):
    assert width <= 51.45 and 0 <= b < t <= TOP
    return uvrect(0,width/51.45,1-(TOP-b)/58.5,1-(TOP-t)/58.5)


def envelope(edges):
    """Miter the skin even at the short rounded corners of the footprint."""
    def cut(a,b):
        return (a.s*b.c-a.c*b.s)/(1+a.c*b.c+a.s*b.s)

    # Tops of shops from the near chunk worker and height_-4_1.bin,
    # relative to the landmark datum with yOff=-1. Leave the signs clear.
    bottoms = [3.02,2.98,2.98,2.98,2.98,3.47,4.88,4.88,4.88,4.88,4.88,
               5.39,5.39,5.39,5.39,5.39,5.46,13.39,13.39,13.39,
               13.39,13.39,13.39,13.39,3.27,3.02,2.98]
    # Block 107 shares the back wall, wraps over 13 m along the west side
    # and meets the final metre of the angled east service wall.
    starts,ends=bottoms.copy(),bottoms.copy()
    starts[24]=ends[16]=13.39
    for i,f in enumerate(edges):
        a,b=edges[i-1],edges[(i+1)%len(edges)]
        d=.35
        # Project intersections of adjacent offset lines onto this edge.
        l=-d*cut(a,f)
        r=f.w+d*cut(f,b)
        f.left,f.right=l,r
        # The under and top faces meet at the same bisectors as the skin.
        # This matters most at the tiny chamfers of the back elevation.
        def cap(u,v,y,up):
            p=.02*cut(a,f) if u==l else u
            q=f.w-.02*cut(f,b) if v==r else v
            # Split the outer rim at the hood and trims. Quantized triangles
            # then meet at one shared coordinate even on the longest diagonal.
            rim={5:[f.w-12.6,f.w-7.2],6:[7.2,12.6]} if up>0 else {
                 1:[0,f.w],5:[9.32,37.78],6:[7.4,f.w],11:[0,f.w],24:[13.4,f.w-.65]}
            nodes=[u]+[x for x in rim.get(i,[]) if u+.002<x<v-.002]+[v]
            interior=[p+(q-p)*(x-u)/(v-u) for x in nodes]
            for j,(c,e) in enumerate(zip(nodes,nodes[1:])):
                f.panel([(interior[j],y,-.02),(interior[j+1],y,-.02),(e,y,d),(c,y,d)],
                        (0,up,0),'reveal' if up<0 else 'shade')

        y=bottoms[i]
        if i in (5,6):
            # The corner has a dark backing behind the rounded lift.
            x=f.w-7.26 if i==5 else 7.26
            h,j=(l,x) if i==5 else (x,r)
            f.tile(h,j,y,TOP,d)
            h,j=(x,r) if i==5 else (l,x)
            f.wall(h,j,y,LIFT,d,'dark')
            f.tile(h,j,LIFT,TOP,d)
        elif i in (16,24):
            x=8.18 if i==16 else 13.4
            f.tile(l,r,13.39,TOP,d)
            f.tile(l if i==16 else x,x if i==16 else r,y,13.39,d)
            cap(l,x,starts[i],-1)
            cap(x,r,ends[i],-1)
            f.side(x,y,13.39,-.02,d,1 if i==16 else -1,'reveal')
        else:
            f.tile(l,r,y,TOP,d)
        if i not in (16,24):
            cap(l,r,y,-1)
        cap(l,r,TOP,1)
        if starts[i]!=ends[i-1]:
            lo,hi=sorted((starts[i],ends[i-1]))
            p=.02*cut(a,f)
            f.panel([(l,lo,d),(p,lo,-.02),(p,hi,-.02),(l,hi,d)],
                    (-1 if starts[i]<ends[i-1] else 1,0,0),'reveal')


def strip(f,x,b,t,w=1.32):
    """A folded mirror with mitred ends against the porcelain face."""
    left,right=x-w/2,x+w/2
    low=(left,b,.35),(x,b+.26,.67),(right,b,.35)
    high=(left,t,.35),(x,t-.26,.67),(right,t,.35)
    for i,sign in enumerate((-1,1)):
        f.panel([low[i],low[i+1],high[i+1],high[i]],(sign,0,1),
                'blade','bladeLit',uvrect(i*.5,(i+1)*.5))
    f.panel([low[0],low[2],low[1]],(0,-1,0),'black')
    f.panel(high,(0,1,0),'nickel')


def restaurants(f):
    # 16, 12 and 8 panes. The central eight are bowed in plan, including
    # the opaque courses that run between the tiers of glazing.
    x0=22.68
    def arc(x):
        return .64+.95*max(0,1-(x/8.52)**2)**1.6

    for i,num in enumerate((16,12,8)):
        radius = num*1.065
        lo,hi=44.70-i*4.84,47.91-i*4.84
        nodes=[-8.52+2.13*j for j in range(9)]
        for j in range(2-i):
            v=8.52+4.26*(j+1)
            nodes=[-v]+nodes+[v]
        for seg,(a,b) in enumerate(zip(nodes,nodes[1:])):
            d,e=arc(a),arc(b)
            l,r=x0+a,x0+b
            uv=uvrect(.5+a/(2*radius),.5+b/(2*radius))
            f.curve((l,d-.15),(r,e-.15),lo,hi,'glass'+str(i),'room'+str(i),uv)
            # True-depth sill and soffit. Between adjacent tiers only one
            # opaque face spans the lower sill, centre course and upper lip.
            for y,up,tint in [(lo,1,'nickel'),(hi,-1,'reveal')]:
                f.panel([(l,y,d-.15),(r,y,e-.15),(r,y,e),(l,y,d)],(0,up,0),tint)
            if i==0:
                f.curve((l,d),(r,e),hi,hi+.54,'lip')
                f.panel([(l,hi+.54,.34),(r,hi+.54,.34),(r,hi+.54,e),(l,hi+.54,d)],
                        (0,1,0),'shell')
            outer=i==2 or max(abs(a),abs(b)) > radius-4.25
            h=(1.32 if i==2 else 1.09) if outer else 1.63
            # Mirror each strip to share the exact UV of the boundary vertices.
            a_uv=seg%2
            f.curve((l,d),(r,e),lo-h,lo,'belt',uv=uvrect(a_uv,1-a_uv,1/3 if outer else 0,1))
            if outer:
                f.panel([(l,lo-h,.34),(r,lo-h,.34),(r,lo-h,e),(l,lo-h,d)],
                        (0,-1,0),'shade')
        for sign in [-1,1]:
            x=x0+sign*radius
            a,b=sorted([x,x+sign*.84])
            f.side(x,lo,hi,.49,.64,-sign,'reveal')
            f.wall(a,b,lo-1.09,hi+.54,.64,'lip')
            f.side(x+sign*.84,lo-1.09,hi+.54,.34,.64,sign,'reveal')
            f.shelf(a,b,lo-1.09,.34,.64,-1,'shade')
    # Segmental fanlight with its small central return below the spring line.
    def crown(u):
        return 49.76+2.49*(1-(2*u-1)**2)
    for i in range(12):
        a,b=i/12,(i+1)/12
        l,r=x0+(a-.5)*21.4,x0+(b-.5)*21.4
        pts=[(l,49.76,.44),(r,49.76,.44),(r,crown(b),.44),(l,crown(a),.44)]
        uv=[(a,0),(b,0),(b,(crown(b)-49.76)/2.49),(a,(crown(a)-49.76)/2.49)]
        if i==0:
            pts.pop()
            uv.pop()
        elif i==11:
            pts.pop(2)
            uv.pop(2)
        f.panel(pts,(0,0,1),'lunette','lunetteLit',uv)
        f.panel([(l,crown(a),.44),(r,crown(b),.44),(r,crown(b)+.105,.46),
                 (l,crown(a)+.105,.46)],(0,0,1),'reveal')
    f.wall(x0-.75,x0+.75,48.92,49.76,.45,'lunette','lunetteLit',uvrect(.46,.54,0,.3))


def entrance(f):
    """The black surround, recessed glazing and square stone portal."""
    # The worker's shop signs reach 3.36 m. All three soffits end at one
    # height above them, including the small returns under the bevels.
    foot,brow,bevel,head=3.44,9.95,10.19,11.64
    down=(0,-1,0)
    # One atlas tile covers the full depth of the inner jamb. Crop the
    # shallower sections so both light maps meet along the same edges.
    u,v,h=[(depth-.04)/(1.72-.04) for depth in (.84,1.48,1.09)]
    # Match the upper course and pin spacing across the lintel and jambs.
    stone_uv=uvrect(0,.5,1-(7.97-foot)/(2*3.46),1)
    for outer,rim,glass,jamb,door,sign in [
            (9.32,10.86,11.1,13.79,17.74,1),
            (37.78,36.24,36,33.31,29.36,-1)]:
        f.side(outer,foot,head,.04,1.09,-sign,'reveal')
        f.panel([(outer,foot,1.09),(rim,foot,1.09),(rim,bevel,1.09),(outer,head,1.09)],
                (0,0,1),'black')
        f.panel([(rim,foot,1.09),(glass,foot,.84),(glass,brow,.84),(rim,bevel,1.09)],
                (sign,0,1),'rail')
        f.panel([(outer,foot,.04),(rim,foot,.04),(rim,foot,1.09),(outer,foot,1.09)],
                down,'soffit','spots',uvrect(0,1,0,h))
        f.panel([(rim,foot,.04),(jamb,foot,.04),(jamb,foot,.84),(glass,foot,.84)],
                down,'soffit','spots',uvrect(1,0,0,u))
        f.panel([(rim,foot,.04),(rim,foot,1.09),(glass,foot,.84)],
                down,'soffit','spots',[(1,0),(1,h),(1,u)])

        f.wall(min(jamb,door),max(jamb,door),foot,7.97,1.72,'entry',uv=stone_uv)
        f.side(jamb,foot,7.97,.84,1.72,-sign,'reveal')
        f.side(door,foot,4.51,1.48,1.72,sign,'bronze')
        # Split at both adjoining soffit depths to keep a shared edge on
        # the quantized grid and a single continuous pattern of downlights.
        f.panel([(jamb,foot,.04),(door,foot,.04),(door,foot,1.48),(jamb,foot,.84)],
                down,'soffit','spots',[(0,0),(1,0),(1,v),(0,u)])
        f.panel([(jamb,foot,.84),(door,foot,1.48),(door,foot,1.72),(jamb,foot,1.72)],
                down,'soffit','spots',[(0,u),(1,v),(1,1),(0,1)])

    f.shelf(9.32,37.78,head,.35,1.09,1,'nickel')
    f.panel([(10.86,bevel,1.09),(36.24,bevel,1.09),(37.78,head,1.09),(9.32,head,1.09)],
            (0,0,1),'black')
    f.panel([(11.1,brow,.84),(36,brow,.84),(36.24,bevel,1.09),(10.86,bevel,1.09)],
            (0,-1,1),'reveal')
    f.wall(11.1,36,foot,brow,.84,'vestibule','lobby')
    # Every second pane has a folded mullion between the sill and bevel.
    tip=brow+(.94-.84)*(bevel-brow)/(1.09-.84)
    for i in range(1,6):
        x=11.1+i*24.9/6
        for sign,key in [(-1,'nickel'),(1,'rail')]:
            a=x+sign*.075
            f.panel([(a,7.97,.84),(x,7.97,.94),(x,tip,.94),(a,brow,.84)],(sign,0,1),key)

    f.shelf(13.79,33.31,7.97,.84,1.72,1,'nickel')
    for i,x in enumerate((17.74,23.55)):
        f.wall(x,x+5.81,4.51,7.97,1.72,'entry',uv=uvrect(0,.75,.5,1))
        f.shelf(x,x+5.81,foot,.04,1.48,-1,'soffit','spots',uvrect(1-i,i,0,v))
    f.shelf(17.74,29.36,4.51,1.48,1.72,-1,'bronze')
    f.wall(17.74,29.36,foot,3.53,1.48,'lamp','amber')
    f.wall(17.74,21.53,3.53,4.51,1.48,'deep')
    f.wall(21.53,25.57,3.53,4.51,1.48,'branch','branch')
    f.wall(25.57,29.36,3.53,4.51,1.48,'deep')


def portal(f):
    b=3.47
    f.frame(0,45.22,b,6.05,.35,.51,'trim')
    f.wall(.04,45.19,b,b+.14,.55,'rail')
    f.wall(.04,45.19,5.88,6.03,.56,'black')
    for a,r in [(.38,9.3),(37.84,44.89)]:
        for i in range(2):
            step=(r-a)/2
            x=a+i*step+.5
            f.frame(x,x+step-1,3.69,4.28,.52,.59,'vent')
            f.wall(x,x+step-1,4.41,4.50,.57,'nickel','amber')
    entrance(f)
    f.frame(18.48,28.64,15.00,28.37,.35,.55,'trim')
    f.wall(18.66,28.46,15.18,28.19,.59,'poster','poster')
    f.frame(7.86,10.75,15.06,33.01,.35,.54,'shade')
    f.wall(7.98,10.63,15.19,32.89,.56,'banner','banner')
    for i,(x,lo,hi) in enumerate([(5.42,10.4,32.93),(12.74,15,28.52),
                                  (34.1,15,28.52),(40.79,10.4,32.93)]):
        strip(f,x,lo,hi,1.44 if i in (0,3) else 1.26)


def corner(f,east):
    """Recessed drum at the southeast junction of Sinchon-ro and the side lane."""
    R=f.w
    # Round the eave over the cylinder and turn its black shadow joint.
    dot=f.c*east.c+f.s*east.s
    turn=f.c*east.s-f.s*east.c
    join=(R-.35*turn/(1+dot),.35)

    def lane(x,d):
        return R+x*dot-d*turn,x*turn+d*dot

    path=[((R-12.6,.415),(R-12.6,.35)),((R-7.20,1.55),(R-7.2,.35))]
    for j in range(5):
        a=j*pi/8
        path.append(((R+.55+sin(a),.55+cos(a)),join))
    path += [(lane(7.2,1.55),lane(7.2,.35)),(lane(12.6,.415),lane(12.6,.35))]
    for (p,a),(q,b) in zip(path,path[1:]):
        w=hypot(q[0]-p[0],q[1]-p[1])
        f.curve(p,q,LIFT,TOP,'tile',uv=porcelain(w,LIFT,TOP))
        section=(p,q,a) if a==b else (p,q,b,a)
        for y,k in [(LIFT,-1),(TOP,1)]:
            f.panel([(x,y,d) for x,d in section],(0,k,0),'reveal' if k<0 else 'shade')
    # Join the soffit to the two walls, following the curved bronze jambs.
    # A fixed inner radius leaves a view up to the roof on either side.
    wings=[]
    for side in (False,True):
        wing=[]
        def pair(x,d):
            return (R+d,-x) if side else (R-x,d)

        def section(p,q,b,t,key,night=None,uv=None):
            a,c=pair(*p),pair(*q)
            if not side:
                a,c=c,a
            f.curve(a,c,b,t,key,night,uv)

        # Narrow vertical glass behind a rounded, cream-clad jamb.
        section((3.52,.42),(7.24,.42),4.9,LIFT,'drum','cab',uvrect(0,.15))
        for x,r,depth in [(4.39,.74,.69),(7.06,.46,.50)]:
            curve=[(x-r*cos(i*pi/5),.43+depth*sin(i*pi/5)) for i in range(6)]
            wing.append((pair(x,.34),[pair(*p) for p in curve]))
            for p,q in zip(curve,curve[1:]):
                section(p,q,4.90,6.36,'bronze')
                section(p,q,6.36,LIFT,'tile',uv=uvrect(.003,.011,0,.70))

        wings.append((*wing,pair(curve[-1][0],.34)))

    # The solid game shell passes behind the 45 degree point of the arc.
    # Keep radial clearance above the quantization tolerance.
    def drum(a,r=3.05):
        return R-1.72+r*sin(a), -1.72+r*cos(a)

    steps=14
    for i in range(steps):
        a=-.70+(pi/2+1.4)*i/steps
        b=-.70+(pi/2+1.4)*(i+1)/steps
        p,q=drum(a),drum(b)
        f.curve(p,q,4.90,LIFT,'drum','cab',uvrect(i/steps,(i+1)/steps))
        u,v=drum(a,3.13),drum(b,3.13)
        f.curve(u,v,4.90,5.33,'bronze')
        f.panel([(x,5.33,d) for x,d in (u,v,q,p)],(0,1,0),'reveal')
    arc=[drum(-.70+(pi/2+1.4)*i/steps,3.13) for i in range(steps+1)]
    # Fan each round end from its own rear point, avoiding long slivers
    # between the collinear backs when positions are quantized.
    def soffit(center,chain):
        for p,q in zip(chain,chain[1:]):
            f.panel([(x,4.90,d) for x,d in (center,p,q)],(0,-1,0),'reveal')
    inner=(R+.34,.34)
    soffit(inner,arc)
    for end,((a,first),(b,last),tip) in zip((arc[0],arc[-1]),wings):
        # The first short facet begins behind the drum rim.
        soffit(a,[inner,end,*first[1:],last[0],b])
        soffit(b,[*last,tip])
    # One pier aligned to the first division of the eight live shop cells.
    east.frame(4.38,4.60,0,4.92,.01,.24,'bronze')
    f.frame(R-4.66,R-4.12,3.47,4.90,.36,.84,'bronze',lid=False)
    f.frame(R-7.23,R-6.90,3.47,4.90,.36,.77,'bronze',lid=False)
    f.frame(R-6.89,R-4.67,3.47,4.90,.36,.53,'rail')
    east.wall(4.40,4.45,.24,4.81,.259,'nickel')
    east.wall(.81,7.15,53.13,54.57,1.61,'name','nameLit')


def other_faces(edges):
    east=edges[6]
    for f,start,b in [(east,7.4,4.88),(edges[11],0,5.39),(edges[24],13.4,3.27),(edges[1],0,2.98)]:
        # Stop short of the folded return at the service bay.
        end=f.w-.65 if f is edges[24] else f.w
        f.frame(max(start,f.left),min(end,f.right),b,6.09,.35,.56,'trim')
        f.wall(start,end,b+.05,b+.12,.62,'silver','amber')
        for i in range(3):
            x=start+(i+.5)*(f.w-start)/3
            f.wall(x-1.62,x+1.62,b+.16,min(5.95,b+.72),.60,'vent')
    for x in [10.9,17.55,29.6,34.0]:
        strip(east,x,15.14,30.28,1.28)
    for x in [10.7,21.85,32.95]:
        east.wall(x-1.66,x+1.66,36.55,49.75,.39,'squares')
    f=edges[11]
    for x in (3.68,11.62):
        f.wall(x-.63,x+.63,15,29.9,.44,'blade','bladeLit')
    # On the unobserved service side, repeat the same ceramic panel system.
    # Do not infer retail names or place office windows behind the sales floors.
    for i in (1,19,24):
        f=edges[i]
        for x in [f.w*.15,f.w*.85]:
            f.wall(x-1.65,x+1.65,37.58,50.34,.39,'squares')
        for x in [f.w*.32,f.w*.68]:
            f.wall(x-.63,x+.63,16.25,30.02,.44,'blade','bladeLit')
        f.wall(.23*f.w,.77*f.w,46.75,49.28,.45,'grilles')
    for i in (0,15,16,18,25,26):
        f=edges[i]
        f.wall(.42,f.w-.41,39.2,48.72,.44,'pair')


def smooth_bends(mesh):
    # The drum and central window bays share normals around shallow bends.
    # Keep the soffits, sills and sharp pleats crisply separated.
    at={}
    source=[]
    for poly in mesh.polygons:
        for i in poly.loop_indices:
            q=mesh.vertices[mesh.loops[i].vertex_index].co
            key=tuple(round(n,5) for n in q)
            at.setdefault(key,[]).append(poly.normal.copy())
            source.append((key,poly.normal.copy()))
    normals=[]
    for key,n in source:
        local=[m for m in at[key] if m.dot(n)>.90]
        normals.append(sum(local,Vector()).normalized())
    mesh.normals_split_custom_set(normals)


def build(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    pts=footprint()
    edges=[Edge(a,b) for a,b in zip(pts,pts[1:]+pts[:1])]
    image=atlas()
    envelope(edges)
    restaurants(edges[5])
    portal(edges[5])
    corner(edges[5],edges[6])
    other_faces(edges)
    with tempfile.TemporaryDirectory(dir=out.parent) as tmp:
        path=Path(tmp)/'Sinchon.png'
        image.save(path,optimize=True)
        tex=bpy.data.images.load(str(path))
        for layer in (stone,light):
            layer.build(tex)
            smooth_bends(bpy.data.meshes[layer.name])
        tex.pack()
        bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_yup=True,
                                  export_animations=False,export_cameras=False,export_lights=False)
    print('Sinchon triangles',sum(len(f)-2 for b in (stone,light) for f in b.faces))


if __name__=='__main__':
    build(Path(sys.argv[sys.argv.index('--')+1]).resolve())
