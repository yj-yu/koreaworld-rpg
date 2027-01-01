"""마포 한강 2차 푸르지오, 합정동. Podium, 201동 and 202동.

Blender 4.3, Pillow, Noto Sans CJK Bold (OFL). Run from the repo root.
blender -b -t 1 --factory-startup --python-exit-code 1 -P scripts/blender/west_prugio2.py -- raw.glb
cp raw.glb hapjeong-mapohangang-2.glb
node scripts/compress-heroes.mjs hapjeong-mapohangang-2.glb
The companion coll.json has two local east/south rings. The chunk retains
all lower collision. World origin 37.5510686, 126.9119094, yOff -1.743.

Geometry and textures generated here. Public evidence reviewed 2026-12-16.
https://www.openstreetmap.org/way/342411423
https://www.openstreetmap.org/way/342411422
https://www.openstreetmap.org/way/300802159
OpenStreetMap contributors (ODbL), apartment plans dated 2025-08-23.
Two 36-storey towers, 118 m, 99 homes each. Fit these shapes to the existing
62-vertex game pedestal by moving 201 by (+3.80,+7.05) metres and 202 by
(+2.82,-1.88) metres. Over 1.5 m bearing margin at both narrow ends.
https://www.prugio.com/brand/record.aspx?page=1&gbn=&srchText=마포
Builder's completion record, July 2016. 198 apartments and 448 officetels.
https://www.hankyung.com/article/201311052201e
https://www.hankyung.com/article/201503263043e
Public search excerpts dated 2013-11-05 and 2015-03-26 distinguish the
36-storey apartment pair from two 34-storey officetels. The latter lack
confirmed tower positions and are outside these apartment footprints.
https://commons.wikimedia.org/wiki/File:Hapjeong,_Seoul.jpg
2020-07-15 Yanghwa Bridge skyline. Southern towers partly mask this block.
https://www.haeahn.com/en/project/detail.do?prjctSeq=918
https://www.haeahn.com/upload/prjctmain/20150709143350746839.jpg
https://www.haeahn.com/upload/prjctmain/20150709143350756841.jpg
https://www.haeahn.com/upload/prjctmain/20150709143350761842.jpg
Neighbouring first-phase elevations and gallery, uploaded July 2015.
Use as a local architectural reference for inset blue glazing, white
screens, alternating balconies, copper gallery folds and silver bands.
Approximation (approxDims, approxFacade): 12.6 m commercial base, 33
residential levels and split roof blades, equipment, shop bays and lighting.
No source artwork, branding, private interiors or tenant information.
"""
import json
from math import hypot, ceil
from pathlib import Path
import random
import subprocess
import sys
import tempfile

import bpy
from mathutils import Vector
from mathutils.geometry import tessellate_polygon
from PIL import Image, ImageDraw, ImageFont

sys.dont_write_bytecode = True
ROOT = Path.cwd()
sys.path.insert(0, str(ROOT / 'scripts/blender'))
from west_roofs import landing
from station_coex import Layer, UV, SIZE, FONT  # noqa: E402

LAT, LON, OFFSET = 37.5510686, 126.9119094, -1.743
DECK, FIRST, ROOF, TOP = 12.6, 13.35, 112.35, 118.2
LAYERS = 33
FLOOR = (ROOF - FIRST) / LAYERS
WIDTH, HEIGHT = 1024, 2048


def podium_plan():
    """Exact chunk coordinates relative to the landmark pivot."""
    query = """
    import {readFileSync} from 'node:fs';
    import {decodeChunk} from './src/chunk-decode.js';
    const {origin:o} = JSON.parse(readFileSync('public/chunks/manifest.json'));
    const [lat,lon] = process.argv.slice(1).map(Number);
    const x=(lon-o.lon)*o.kx, z=(o.lat-lat)*o.kz;
    const file=readFileSync('public/chunks/c_-12_3.bin');
    const {buildings}=decodeChunk(new Uint8Array(file).buffer);
    const p=buildings[384].pts;
    console.log(JSON.stringify(Array.from({length:p.length/2},(_,i)=>[p[i*2]-x,p[i*2+1]-z])));
    """
    points = json.loads(subprocess.check_output(
        ['node', '--input-type=module', '-e', query, str(LAT), str(LON)], cwd=ROOT))
    points = points[:1] + points[:0:-1]
    assert len(points) == 62
    for i, x, z in [(0, -50.839, -51.714), (19, 40.961, 9.486), (23, 8.161, -13.114)]:
        assert hypot(points[i][0]-x, points[i][1]-z) < .015
    return points


# Tangent order follows each surveyed way. The lower facade uses the
# opposite winding. Preserve the short joints at the rear stair shafts.
TOWERS = (
    [
        (-34.795, -37.618), (-28.698, -38.872), (-29.042, -40.525),
        (-18.409, -42.711), (-15.868, -30.429), (-26.783, -28.177),
        (-27.136, -29.808), (-30.683, -29.142), (-36.966, -15.883),
        (-50.131, -22.152), (-43.654, -35.322), (-50.484, -44.431),
        (-48.781, -45.696), (-43.672, -49.324),
    ],
    [
        (-19.848, 19.844), (-13.751, 18.59), (-14.095, 16.937),
        (-3.463, 14.751), (-0.921, 27.034), (-11.836, 29.275),
        (-12.198, 27.655), (-15.736, 28.321), (-22.019, 41.579),
        (-35.193, 35.31), (-28.707, 22.13), (-35.537, 13.032),
        (-33.834, 11.767), (-28.725, 8.128),
    ],
)

# Game terrain samples along each wall at intervals of up to five metres,
# relative to the mean vertex datum. Storefront sills follow these steps.
GRADES = (
    (-0.19, 0.21, 0.69, 0.77),  # 0
    (0.77, 0.55, 0.39),  # 1
    (0.39, 0.13, -0.13, -0.4, -0.88, -1.45, -1.91, -2.05, -2.09, -2.05, -1.94, -1.69),  # 2
    (-1.69, -1.48, -0.91, -0.3, 0.25),  # 3
    (0.25, 0.53, 0.83, 1.08, 1.22, 1.01),  # 4
    (1.01, 0.57, 0.34, -0.36, -1.02),  # 5
    (-1.02, -0.77, -0.81, -0.85, -0.89),  # 6
    (-0.89, -0.99, -0.95, -0.92),  # 7
    (-0.92, -0.92),  # 8
    (-0.92, -0.92),  # 9
    (-0.92, -0.92, -0.92),  # 10
    (-0.92, -0.92, -0.92, -0.92),  # 11
    (-0.92, -0.92, -0.92),  # 12
    (-0.92, -0.92, -0.92, -0.92),  # 13
    (-0.92, -0.89, -0.85, -0.62),  # 14
    (-0.62, -0.72, -0.66),  # 15
    (-0.66, -0.74),  # 16
    (-0.74, -0.63, -0.59),  # 17
    (-0.59, -0.41),  # 18
    (-0.41, -0.28, -0.15, -0.25, -0.35, -0.48, -0.62, -0.77, -0.69),  # 19
    (-0.69, 0.5, 1.72, 1.83, 1.65, 1.48),  # 20
    (1.48, 1.71, 1.88),  # 21
    (1.88, 1.87),  # 22
    (1.87, 1.81, 1.17, 0.3, -0.82, -0.97),  # 23
    (-0.97, -0.96),  # 24
    (-0.96, -0.92, -0.92, -0.92),  # 25
    (-0.92, -0.92),  # 26
    (-0.92, -0.92, -0.92),  # 27
    (-0.92, -0.92),  # 28
    (-0.92, -0.92, -0.92),  # 29
    (-0.92, -0.92),  # 30
    (-0.92, -0.92),  # 31
    (-0.92, -0.92, -0.92),  # 32
    (-0.92, -0.92),  # 33
    (-0.92, -0.92),  # 34
    (-0.92, -0.95),  # 35
    (-0.95, -1.0),  # 36
    (-1.0, 0.39),  # 37
    (0.39, 0.42, 0.23),  # 38
    (0.23, 1.56),  # 39
    (1.56, 1.31, 1.06),  # 40
    (1.06, 0.97, 0.9),  # 41
    (0.9, 0.88, 0.87),  # 42
    (0.87, 0.94, 0.91),  # 43
    (0.91, 0.92, 0.93),  # 44
    (0.93, 0.96, 0.99),  # 45
    (0.99, 0.89),  # 46
    (0.89, 0.86, 0.83),  # 47
    (0.83, 0.89, 0.95),  # 48
    (0.95, 0.97),  # 49
    (0.97, 1.14, 1.33),  # 50
    (1.33, 1.18, 1.21, 1.34, 1.2, 1.01, 0.81),  # 51
    (0.81, 0.82, 0.8, 0.77, 0.76, 0.74, 0.61),  # 52
    (0.61, 0.75, 0.89, 0.88),  # 53
    (0.88, 0.87, 0.85, 1.02),  # 54
    (1.02, 1.03, 0.88),  # 55
    (0.88, 0.83),  # 56
    (0.83, 0.9, 0.88),  # 57
    (0.88, 0.82, 0.83, 0.82, 0.79, 0.87),  # 58
    (0.87, 0.96, 0.47, -0.08, -0.16),  # 59
    (-0.16, -0.19, -0.03),  # 60
    (-0.03, -0.19),  # 61
)

stone = Layer('Mapo2_structure', .60, .08)
metal = Layer('Mapo2_guard_glass', .31, .33)
light = Layer('Mapo2_windows', .29, .16, 1)


def atlas():
    """One indexed sRGB sheet. The second UV set samples only lit openings."""
    UV.clear()
    img = Image.new('RGB', (WIDTH, HEIGHT), '#172532')
    pen = ImageDraw.Draw(img)
    rng = random.Random(201607)

    def tile(key, x, y, w, h):
        UV[key] = x*SIZE/WIDTH, y*SIZE/HEIGHT, w*SIZE/WIDTH, h*SIZE/HEIGHT

    def fill(x, y, w, h, c):
        pen.rectangle((x,y,x+w-1,y+h-1), '#'+c)

    # Housing window modules. The texture contains the glazing, curtain
    # folds, transom and outer sill. The reveals and overhangs are modelled.
    kinds = ('wide','slim','bay','stair')
    for j, key in enumerate(kinds):
        w,n = ((224,4),(118,2),(224,3),(82,2))[j]
        for row in range(6):
            y = 5 + 88*row
            for night in (False, True):
                x = 8 + j*256
                if night:
                    y += 534
                tile(key+str(row)+('N' if night else ''), x, y, w, 78)
                fill(x,y,w,78,'080c12' if night else '182d3e')
                if not night:
                    fill(x+2,y+2,w-4,74,'a8b7c1')
                    fill(x+2,y+1,w-4,3,'e1e2da')
                    fill(x+2,y+73,w-4,3,'eff2f3')
                pitch = (w-8)//n
                for i in range(n):
                    s = x+5+i*pitch
                    width = pitch-3
                    high = 44 if j==2 else 49
                    if night:
                        if row < 2:
                            continue
                        if row == 2 and i < n//2 or row == 3 and i > n//2:
                            continue
                        warm = row in (2,4,5)
                        fill(s,y+6,width,high,'c9a777' if warm else '91acbe')
                        fill(s,y+6,width,11,'f6d7a0' if warm else 'b2d1d6')
                        fill(s+6,y+10,width-12,4,'ffeac4' if warm else 'cae9f6')
                        fill(s,y+high+10,width,61-high,'5a4a36' if warm else '304351')
                        if row==4:
                            fill(s,y+25,width,high-19,'7a6045')
                        if i%2:
                            fill(s+2,y+9,8,high-4,'816947' if warm else '526776')
                    else:
                        tone = ('477087','315568','537b90','5a8193','537689','7292a4')
                        tint = tone[(i+row*2+j)%6]
                        fill(s-1,y+4,width+1,68,'1e3246')
                        fill(s,y+6,width,high,tint)
                        fill(s,y+6,width,6,'2f4d5c')
                        fill(s+1,y+11,width-1,2,'7795a6')
                        fill(s,y+high+10,width,61-high,'315161')
                        fill(s,y+high+7,width,2,'ccd3d1')
                        if (row+i)%5 == 3:
                            fill(s+2,y+15,width//2,high-9,'86969a')
                            for a in range(s+4,s+width//2,6):
                                fill(a,y+15,2,high-9,'6f7d82')
                        elif (row+i+j)%4==1:
                            for dy in range(9,24,3):
                                fill(s,y+dy,width,2,'788f9a')
                        if j==2:
                            for dy in (61,65,69):
                                fill(s,y+dy,width,1,'7e9198')

    for j, (key,tone,shade,shine) in enumerate((
        ('white','dfdfd9','bdc5c3','efefe6'), ('pearl','cfd6d8','a6b2be','e2e8e8'),
        ('slate','617d91','4e6679','718f9e'), ('navy','315269','1b354a','3d617b'),
        ('fog','a7b4bd','84939e','bac5ce'), ('rear','8d9ca9','72838d','a8b8c5'),
        ('limestone','a8b3b6','778993','d0d7da'), ('concrete','889599','59686d','a5b1b4'),
        ('bronze','a07160','684d46','ce9078'), ('bluegrey','708a98','536977','96a5aa'),
        ('enamel','bcc8ce','84909a','e3e8e8'), ('basalt','475258','303c43','6c7b7f')
    )):
        # Fit into the empty area of the second and fourth housing columns.
        u = 398 if j<6 else 877
        v = 6+(j%6)*174
        tile(key,u,v,106,164)
        fill(u-4,v-3,114,171,tone)
        for y in range(v,v+164,41):
            fill(u,y,106,1,shade)
            fill(u,y+1,106,1,shine)
            for x in range(u+14,u+104,36):
                fill(x,y,1,41,shade)

    # Street-level laminated glass. Reflections and abstract shop depth are
    # continuous over an eight-panel run. Doors receive raised jambs in 3D.
    for night in (False, True):
        x0 = 8+512*night
        for j in range(3):
            y = 1074+j*163
            key = ('shop','loft','door')[j]+('N' if night else '')
            tile(key,x0,y,496,154)
            for i in range(8):
                x = x0 + 62*i
                def behind_glass():
                    # Faint reflected kerbs, ceiling runners and shelves.
                    # Painted in the glazing rather than any real interior.
                    if j==2:
                        return
                    dark='362d27' if night else '304552'
                    bright='dfc69a' if night else 'afa88e'
                    sheen='9e825a' if night else '758887'
                    for h in (53,60):
                        fill(x+8,y+h,47,1,sheen)
                    if j==0 and i%3==1:
                        for h in (82,96,110,124):
                            fill(x+9,y+h,44,2,dark)
                            fill(x+10,y+h-1,42,1,bright)
                            for k in range(4):
                                dx=x+11+10*k
                                lift=4+(h//2+3*i+5*k)%7
                                fill(dx,y+h-lift-1,6,lift,sheen if k%2 else dark)
                    elif j==0 and i%3==2:
                        for dx in (18,43):
                            fill(x+dx,y+46,1,26,dark)
                            fill(x+dx-4,y+69,9,4,bright)
                            fill(x+dx-7,y+73,15,2,sheen)
                        fill(x+11,y+111,43,3,dark)
                        fill(x+12,y+110,40,1,sheen)
                        for dx in (15,50):
                            fill(x+dx,y+114,2,20,dark)
                    elif i%3==0:
                        for h in range(61,89,5):
                            fill(x+8,y+h,47,1,sheen)
                    if not night:
                        # A sky reflection broken by the vertical glazing bar.
                        for dx in range(5,57):
                            fill(x+dx,y+38+((dx+62*i)//7)%37,1,2,'849ca2')
                if night:
                    fill(x,y,62,154,'091219')
                    if i%6 == 5 and j!=2:
                        continue
                    warm = (i+2*j)%5<3
                    fill(x+5,y+7,54,31,'493c2c' if warm else '263942')
                    fill(x+5,y+43,54,103,'987145' if warm else '476678')
                    fill(x+5,y+44,54,27,'cdae7e' if warm else '819da5')
                    fill(x+14,y+50,38,4,'fff0c5' if warm else 'dce8eb')
                    fill(x+5,y+118,54,28,'413932' if warm else '26363f')
                    if (i+j)%3:
                        fill(x+10,y+80,35,38,'70573f' if warm else '364e5e')
                    behind_glass()
                    if j==2:
                        fill(x,y+93,62,5,'1f2b2f')
                    continue
                tint = ('354f5b','4f6d79','526d75','436471','617d84')[(i+2*j)%5]
                fill(x,y,62,154,'132635')
                fill(x+5,y+5,54,33,'263e4a')
                fill(x+5,y+43,54,103,tint)
                fill(x+5,y+44,54,10,'25383e')
                fill(x+5,y+54,54,12,'40575c')
                fill(x+7,y+62,51,2,'809391')
                fill(x+17,y+58,30,2,'d1bea2')
                fill(x+5,y+126,54,20,'2f4651')
                fill(x+5,y+138,54,8,'253e47')
                fill(x+5,y+108,54,7,'798989')
                fill(x+7,y+76,7,51,'445862')
                if j!=2:
                    fill(x+10,y+116,16,20,'314351')
                    fill(x+30,y+116,17,20,'3a515d')
                    if i%4==0:
                        for dx in range(0,33,5):
                            fill(x+5+dx,y+68,4,51,'77878b')
                    if i%3==1:
                        fill(x+46,y+70,5,33,'64777b')
                        fill(x+45,y+69,7,3,'d39d75')
                else:
                    fill(x+5,y+93,54,5,'b7c5c3')
                    fill(x+(11 if i%2 else 49),y+88,3,24,'d4d7d2')
                    fill(x+5,y+102,54,1,'bcc8c6')
                behind_glass()
                for dy in (3,40,149):
                    fill(x,y+dy,62,1,'9ca9aa')
                    fill(x,y+dy+1,62,1,'304452')
                fill(x+1,y,1,154,'7f969d')
                fill(x+4,y,1,154,'43616c')
                fill(x+60,y,1,154,'2f4050')

    # Closely spaced louvres at the crown, folded copper plates, glass caps
    # and repetitive shadows under the gallery ceiling.
    for i, key in enumerate(('louvre','guard','copper','screen')):
        x, y = 6+256*i, 1568
        tile(key,x,y,244,92)
        if key=='louvre':
            fill(x,y,244,92,'132635')
            for t in range(y+2,y+91,8):
                fill(x,t,244,3,'455964')
                fill(x,t+1,244,1,'74848a')
            for s in range(x,x+244,60):
                fill(s,y,3,92,'7e8b92')
        if key=='guard':
            for j in range(4):
                s = x+61*j
                fill(s,y,61,92,'668898' if j%3 else '7b98a2')
                fill(s+2,y+3,56,56,'8ba6ad' if j%3 else '7899a8')
                fill(s,y+8,61,3,'3c555d')
                fill(s,y,61,4,'dbe4df')
                fill(s,y+80,61,7,'3e5965')
                fill(s+7,y+67,6,10,'657676')
                fill(s,y,2,92,'bac6c3')
        if key=='copper':
            for j in range(8):
                s = x+30*j
                fill(s,y,30,92,rng.choice(('9a695a','a07160','a47160','af8272')))
                fill(s,y,2,92,'583d3a')
                fill(s+2,y,1,92,'e6a78c')
                fill(s+4,y,3,92,'926658')
            fill(x,y+85,244,6,'694b43')
        if key=='screen':
            fill(x,y,244,92,'4f4b44')
            for t in range(y+2,y+87,6):
                fill(x,t,244,3,'bbad94')
                fill(x,t,244,1,'e4d7ba')
                fill(x,t+3,244,1,'827562')
            for s in range(x,x+244,48):
                fill(s,y,3,92,'645548')
    for i,key in enumerate(('soffit','soffitN','duct','roof')):
        x, y = 6+256*i, 1672
        tile(key,x,y,244,88)
        if key.startswith('soffit'):
            fill(x,y,244,88,'04070a' if i else '926955')
            if not i:
                for s in range(x+1,x+243,11):
                    fill(s,y,2,88,'493e36')
                    fill(s+2,y,1,88,'b48562')
            for j in range(2):
                s = x+61+122*j
                fill(s-19,y+17,38,9,'433a2d' if not i else '846d43')
                fill(s-17,y+18,34,6,'f5deaa' if not i else 'fff4ce')
        if key=='duct':
            fill(x,y,244,88,'5c6e72')
            for t in range(y,y+85,7):
                fill(x,t,244,4,'364b53')
                fill(x,t,244,1,'aab7b4')
            for s in range(x,x+243,48):
                fill(s,y,3,88,'94a4a6')
        if key=='roof':
            for row in range(4):
                for col in range(10):
                    s,t=x+24*col,y+22*row
                    fill(s,t,24,22,rng.choice(('788483','7c8889','747f80')))
                    fill(s,t,24,1,'687576')
                    fill(s,t,1,22,'616d6c')
    # Plain wayfinding labels. No pictograms or tenant identities.
    for i, (txt,key) in enumerate((('딜라이트스퀘어','mall'),('합정동 주민센터','civic'),
                                   ('201','201'),('202','202'))):
        x = (6 if i==0 else 416 if i==1 else 818+102*(i-2))
        w = 396 if i<2 else 94
        for j in range(2):
            y=1774+80*j
            tile(key+('N' if j else ''),x,y,w,66)
            fill(x,y,w,66,'091018' if j else '253946' if i<2 else 'e0e1d9')
            tone = '#e2d4b9' if j else '#ebe9df' if i<2 else '#304d5e'
            font = ImageFont.truetype(FONT,48 if i<2 else 39,index=1)
            pen.text((x+w/2,y+30),txt,tone,font,anchor='mm')
    colors = dict(chalk='f3f2eb',silver='b2bfc1',stone='c8ced0',dark='233949',
                  gray='839198',base='353d44',rail='cdd2ce',cream='deded4',
                  hole='152838',soot='17232b',shadow='55626c',copperedge='b38171',
                  teak='754f42',glint='d2e5e4',top='68787c',slab='556571',
                  amber='ffd6a1',brass='c29e73',dim='70563f',darkblue='355464',
                  blue='447187',frost='91a9b3',pale='dfded7',lip='74939e')
    for i,(key,c) in enumerate(colors.items()):
        x,y=84*(i%12),1936+56*(i//12)
        fill(x,y,84,56,c)
        tile(key,x+42,y+28,0,0)
    return img.convert('P', palette=Image.Palette.ADAPTIVE, colors=220, dither=Image.Dither.NONE)


def grid(l=0,r=1,b=0,t=1):
    return [(l,b),(r,b),(r,t),(l,t)]


def normal(a,b):
    x,z = b[0]-a[0], b[1]-a[1]
    w = hypot(x,z)
    return -z/w,x/w


def miter(a,b,c):
    x,z = normal(a,b)
    u,v = normal(b,c)
    den = 1+x*u+z*v
    return (x+u)/den,(z+v)/den


class Edge:
    def __init__(self, plan, i, reverse=False):
        a,b,c,d = (plan[j%len(plan)] for j in range(i-1,i+3))
        if reverse:
            a,b,c,d = d,c,b,a
        self.i = i
        self.x,self.z = b
        self.nx,self.nz = normal(b,c)
        self.n = (self.nx,0,self.nz)
        self.w = hypot(c[0]-b[0],c[1]-b[1])
        self.ends = (miter(a,b,c),miter(b,c,d))

    def p(self,u,h,d):
        return (self.x+u*self.nz+d*self.nx,h,self.z-u*self.nx+d*self.nz)

    def q(self,u,h,d):
        if u==0 or u==self.w:
            x,_,z = self.p(u,h,0)
            dx,dz = self.ends[int(u>0)]
            return x+dx*d,h,z+dz*d
        return self.p(u,h,d)

    def rect(self,l,r,b,t,d,key,mat=stone,uv=None,lit=None,uv2=None,join=False):
        p = self.q if join else self.p
        mat.panel([p(l,b,d),p(r,b,d),p(r,t,d),p(l,t,d)],self.n,key,uv,lit,uv2)

    def wrap(self,b,t,d,key,mat=stone,uv=None):
        self.rect(0,self.w,b,t,d,key,mat,uv,join=True)

    def ledge(self,l,r,y,d,e,up,key,mat=stone,uv=None,lit=None,join=False):
        p = self.q if join else self.p
        mat.panel([p(l,y,d),p(r,y,d),p(r,y,e),p(l,y,e)],
                  (0,up,0),key,uv,lit)

    def side(self,u,b,t,d,e,s,key,mat=stone):
        mat.panel([self.p(u,b,d),self.p(u,b,e),self.p(u,t,e),self.p(u,t,d)],
                  (s*self.nz,0,-s*self.nx),key)

    def trim(self,l,r,b,t,d,e,key,sides='gray',mat=stone,cap=True):
        self.rect(l,r,b,t,e,key,mat)
        self.side(l,b,t,d,e,-1,sides,mat)
        self.side(r,b,t,d,e,1,sides,mat)
        if cap:
            self.ledge(l,r,t,d,e,1,'silver',mat)
            self.ledge(l,r,b,d,e,-1,'shadow',mat)


def flat(plan,y,key):
    verts = [Vector((x,z,0)) for x,z in plan]
    for tri in tessellate_polygon([verts]):
        pts = [plan[k] for k in tri]
        stone.panel([(x,y,z) for x,z in pts],(0,1,0),key)


def add_box(f, l,r,b,t,d,e,key,mat=stone,*,coll=None):
    mat.box((l+r)/2,b,(d+e)/2,r-l,t-b,e-d,key,f.p)
    if coll is not None:
        coll.append(landing(f.p, l, r, d, e, ROOF, t, OFFSET))


def apartment(w, lo, hi, kind, salt):
    """One vertical bank, with an independent night mask per dwelling."""
    width = hi-lo
    rng = random.Random(5209*salt + w.i*801 + round(lo*100))
    if not kind:
        return
    if kind=='bay':
        reveal, head, step = .20, 2.68, .21
    elif kind=='wide':
        reveal, head, step = .90, 2.40, max(.46,.204*width)
    elif kind=='stair':
        reveal, head, step = 1.24, 2.10, max(.32,.267*width)
    else:
        reveal, head, step = 1.05, 2.23, max(.38,.265*width)
    a,b=lo+step,hi-step
    assert b-a>.50
    for j in range(LAYERS):
        y = FIRST+j*FLOOR
        lit = rng.choices((0,1,2,3,4,5), weights=(37,33,10,6,8,6))[0]
        tint = rng.randrange(6)
        w.rect(a,b,y+reveal,y+head,.021,kind+str(tint),
               light,lit=kind+str(lit)+'N')
        if kind=='bay':
            # A white drip sill with a real return at the large glass bays.
            w.ledge(a,b,y+head,.01,.135,-1,'stone',metal)
        elif kind=='wide' and width>4.9 and w.i in (7,13):
            w.ledge(a,b,y+reveal,.01,.14,-1,'silver',metal)


def stripes(w, columns, seed):
    x=0
    for width,key,kind in columns:
        r=x+w.w*width
        for j in range(3):
            lo,hi = FIRST+33*j,FIRST+33*(j+1)
            w.rect(x,r,lo,hi,0,key)
        apartment(w,x,r,kind,seed)
        x=r
    assert abs(x-w.w)<.001


def balcony(w, x, wide, bulky=False):
    """Stepped shelter, a pale solid cheek and a recessed glass rail."""
    a,b=x-wide/2,x+wide/2
    assert a>.03 and b<w.w-.03
    depth=1.05 if bulky else .83
    for j in range(1,LAYERS,2):
        y=FIRST+FLOOR*j
        d=depth
        # Solid slab, nosing, soffit and upper floor line.
        w.trim(a,b,y-.19,y+.04,-.07,d,'chalk','stone')
        if bulky:
            l,r=(a+.05,b-.60) if j%4==1 else (a+.60,b-.05)
            w.trim(l,r,y+.04,y+FLOOR-.13,0,d-.04,'pearl','gray')
            w.trim(a,b,y+FLOOR-.13,y+FLOOR+.045,0,d,'chalk','stone')
            # Back wall behind an open vertical slot.
            side=a if j%4==1 else b-.56
            w.rect(side,side+.56,y+.18,y+2.80,.055,'louvre',metal)
        else:
            w.trim(a+.07,b-.07,y+.04,y+.82,d-.17,d-.02,'cream','stone')
            w.rect(a+.07,b-.07,y+.82,y+1.22,d-.06,'guard',metal)
            w.rect(a+.07,b-.07,y+1.22,y+1.27,d-.055,'rail',metal)
            for u,s in ((a+.07,-1),(b-.07,1)):
                w.side(u,y+.04,y+1.22,.04,d-.07,s,'guard',metal)


# Proportions of individual wall planes. The plan has three unequal wings
# and the narrow stair joints require site-specific window widths.
BACK = {
    0: ((.36,'rear','stair'),(.64,'slate','wide')),
    1: ((1,'fog',None),),
    2: ((.38,'white','slim'),(.25,'pearl','stair'),(.37,'rear','wide')),
    4: ((.28,'slate','wide'),(.31,'pearl','wide'),(.41,'white','slim')),
    5: ((1,'rear',None),),
    6: ((1,'slate','slim'),),
    7: ((.14,'white','stair'),(.36,'white','wide'),(.25,'slate','wide'),(.25,'fog','wide')),
    9: ((.26,'fog','wide'),(.29,'pearl','wide'),(.24,'white','slim'),(.21,'pearl',None)),
    10: ((.34,'white','slim'),(.37,'rear','wide'),(.29,'white','slim')),
    11: ((1,'rear',None),),
    12: ((.43,'pearl',None),(.25,'white','stair'),(.32,'slate','slim')),
    13: ((.18,'white','slim'),(.37,'fog','wide'),(.29,'slate','wide'),(.16,'white','stair'))
}


def crown(w, height, coll):
    """Open mechanical screen with projecting pale fins and a deep soffit."""
    width=w.w
    # An inset grille between two free-standing pale end wings.
    w.rect(.04,width-.04,ROOF+.82,height-.32,-.75,'louvre',metal)
    # The roof-facing side remains visible to elevated players.
    p = w.p
    metal.panel([p(.03,ROOF+.84,-.84),p(width-.03,ROOF+.84,-.84),
                 p(width-.03,height-.32,-.84),p(.03,height-.32,-.84)],
                (-w.nx,0,-w.nz),'louvre')
    for j in range(1,3):
        y = ROOF+.85+(height-ROOF-1.17)*j/3
        w.trim(.24,width-.24,y-.07,y+.08,-.76,-.21,'silver','stone',metal)
    for x in (width*.33,width*.67):
        w.trim(x-.05,x+.05,ROOF+.82,height-.32,-.74,-.17,'silver','shadow',metal)
    for x in (.32,width-.32):
        add_box(w,x-.30,x+.30,ROOF+.77,height-.32,-1.32,.55,'chalk')
    add_box(w,.02,width-.02,height-.32,height,-1.34,.57,'cream',coll=coll)
    w.ledge(.62,width-.62,height-.326,-1.30,.51,-1,'shadow')
    # Narrow blue slots on both side returns under the top cap.
    for x,s in ((.025,-1),(width-.025,1)):
        w.side(x,ROOF+1,height-.40,-1.31,-.51,s,'duct',metal)


def roof_core(w, coll):
    # Stair overrun, mechanical grille and roof access hood inside the
    # eastern blade. Align all equipment with the actual apartment wing.
    add_box(w,2.65,9.85,ROOF-.02,ROOF+2.47,-9.15,-4.72,'concrete')
    add_box(w,2.50,10.0,ROOF+2.47,ROOF+2.64,-9.28,-4.61,'silver',metal,coll=coll)
    w.rect(3.02,9.38,ROOF+.51,ROOF+2.02,-4.70,'duct',metal)
    w.side(9.87,ROOF+.10,ROOF+2.1,-8.38,-7.17,1,'dark',metal)
    for i in range(3):
        x=3.20+1.64*i
        add_box(w,x,x+1.34,ROOF+2.64,ROOF+3.41,-7.62,-6.48,'stone',coll=coll)
        w.rect(x+.06,x+1.28,ROOF+2.76,ROOF+3.32,-6.46,'duct',metal)
    for x in (2.89,9.64):
        add_box(w,x,x+.12,ROOF+2.6,ROOF+3.8,-8.9,-8.78,'gray',metal)
        add_box(w,x-.03,x+.15,ROOF+3.8,ROOF+3.93,-8.93,-8.75,'amber',light,coll=coll)


def tower(plan, label, coll):
    walls=[Edge(plan,i,True) for i in range(len(plan))]
    flat(plan,ROOF,'roof')
    for w in walls:
        width=w.w
        w.wrap(DECK-.18,FIRST,0,'slab')
        w.wrap(DECK+.16,DECK+.34,.04,'rail',metal)
        w.wrap(ROOF,ROOF+.86,0,'pearl')
        w.wrap(ROOF+.86,ROOF+.95,.034,'silver',metal)
        w.ledge(0,width,ROOF+.95,-.32,.05,1,'silver',metal,join=True)
        # Two edges are already covered by their projecting screens.
        if w.i in BACK:
            coll.append(landing(w.q, 0, width, -.32, .05, ROOF, ROOF+.95, OFFSET))
        # Return facing the flat roof.
        p=w.q
        stone.panel([p(0,ROOF,-.32),p(width,ROOF,-.32),p(width,ROOF+.95,-.32),
                     p(0,ROOF+.95,-.32)],(-w.nx,0,-w.nz),'gray')
        if w.i in BACK:
            stripes(w,BACK[w.i],label)
            w.trim(.012,.18,FIRST-.14,ROOF+.90,-.02,.12,'cream')
            if w.i in (2,4,7,9,13):
                x = width*BACK[w.i][0][0]
                w.trim(x-.085,x+.085,FIRST,ROOF+.39,-.03,.22,'chalk')
            if w.i in (1,5,11):
                for j in range(11):
                    y=FIRST+j*9
                    w.rect(.35,width-.35,y+.52,y+8.76,.038,'louvre',metal)
            if w.i in (9,12):
                balcony(w,width-1.48 if w.i==9 else 1.48,2.58,True)
            if w.i==7:
                balcony(w,2.96,2.18)
            continue
        # The east and southwest wings have wide glazed end bays. One
        # articulates the centre line and one emphasises the corner.
        stripes(w,((.11,'white',None),(.25,'navy','bay'),(.28,'slate','bay'),
                   (.25,'navy','bay'),(.11,'white',None)),label)
        for x in (.36*width,.64*width):
            w.trim(x-.10,x+.10,FIRST,ROOF+.86,-.06,.18,'silver','shadow',metal)
        for x in (.056*width,.944*width):
            size=.052*width
            w.trim(x-size,x+size,FIRST-.35,ROOF+.93,-.11,.42,'cream','stone')
        balcony(w,width*(.50 if w.i==8 else .76),2.44)
        crown(w,TOP if w.i==8 else TOP-1.32,coll)
    # Distinguish each house number with plain dark numerals on a return.
    f=walls[11]
    f.trim(.01,f.w-.01,ROOF-10.42,ROOF-7.98,0,.18,'cream')
    f.rect(.06,f.w-.06,ROOF-9.87,ROOF-8.49,.205,str(label))
    f=walls[8]
    add_box(f,2.92,8.15,ROOF-.06,ROOF+1.95,-7.25,-5.15,'silver',coll=coll)
    f.rect(3.04,8.03,ROOF+.25,ROOF+1.70,-5.129,'duct',metal)
    for u in (3.4,5.42,7.45):
        add_box(f,u,u+.3,ROOF,ROOF+.33,-10.24,-7.14,'rail',metal,coll=coll)
    roof_core(walls[3],coll)


def sign(w,x,y,key,width,height,d):
    l,r=x-width/2,x+width/2
    w.trim(l-.07,r+.07,y-.08,y+height+.08,.12,d-.04,'dark','teak',metal)
    w.rect(l,r,y,y+height,d,key,light,lit=key+'N')


def entry(w,x,floor,lintel,caption=None):
    """Inset double doors, bronze reveals, lintel and overhead glass awning."""
    a,b=x-1.65,x+1.65
    # Keep the actual door plane close to the collision edge.
    w.rect(a,b,floor-.10,lintel,.111,'door',light,grid(0,.5),'doorN')
    for i in range(5):
        u=a+.825*i
        side=i in (0,4)
        r=.08 if side else .036
        w.trim(u-r,u+r,floor-.10,lintel,.10,.178 if side else .144,
               'silver' if side else 'dark','dark',metal,False)
    for u in (x-.16,x+.16):
        w.trim(u-.024,u+.024,floor+.80,floor+1.43,.11,.195,'brass','dark',metal)
    y=floor+2.54
    w.trim(a,b,y,y+.09,.11,.19,'silver','dark',metal)
    w.trim(a,b,floor-.17,floor+.04,.10,.18,'gray','slab')
    if caption:
        sign(w,x,lintel+.055,caption,5.84,.88,.57)
        # Folded copper portal marks the principal doors, away from the
        # walking surface. Thin metal edges catch daylight below the cap.
        for side in (-1,1):
            u=x+side*2.64
            w.trim(u-.20,u+.20,floor-.12,lintel+.99,.076,.245,'copper','teak',metal)
            w.trim(u-.16,u+.16,lintel-.06,lintel+.96,.235,.48,'copper','teak',metal)
            w.trim(u-.13,u+.13,floor+.16,lintel-.12,.21,.259,'silver','dark',metal)
        w.trim(x-3.02,x+3.02,lintel+.96,lintel+1.04,.08,.62,'brass','teak',metal)
    # Bolted trusses are above head height even on uphill approaches.
    a,b=x-2.48,x+2.48
    y=max(floor+3.14,lintel-.17)
    w.trim(a,b,y,y+.092,.14,1.48,'silver','gray',metal)
    w.rect(a,b,y-.044,y+.018,1.495,'amber',light)
    w.ledge(a,b,y-.038,.22,1.35,-1,'soffit',light,lit='soffitN')
    for u in (a+.12,x,b-.12):
        w.trim(u-.064,u+.064,y-.116,y,.16,1.55,'rail','gray',metal)
    for u in (a+.13,b-.13):
        # Two folded brackets, each with an upper tie, sloped soffit and
        # two visible sides. They stand clear of the glass doors below.
        p=w.p
        for face in (-1,1):
            loc=u+face*.047
            metal.panel([p(loc,y-.53,.21),p(loc,y-.09,1.41),
                         p(loc,y-.01,1.41),p(loc,y-.41,.21)],
                        (face*w.nz,0,-face*w.nx),'silver')
        metal.panel([p(u-.047,y-.53,.21),p(u+.047,y-.53,.21),
                     p(u+.047,y-.09,1.41),p(u-.047,y-.09,1.41)],
                    (w.nx,-1,w.nz),'dark')
        w.trim(u-.09,u+.09,y-.58,y-.35,.085,.224,'brass','dark',metal)


def storefront(w):
    """Vary bay count with wall length and sill heights with local grade."""
    i,width=w.i,w.w
    grades=GRADES[i]
    civic = 48<=i<=55
    court = 32<=i<=47
    shop = i in (4,5,6,7,10,11,12,13,14,15,17,19,21,23,25,27,29) or court
    count=len(grades)-1
    doors = (6,11,14,19,23,25,40,42,44,51,52)
    entry_pos=.54 if i==19 else .50
    # Temper steep uphill steps with several short independent modules.
    lintel = max(3.48,max(grades)+3.32)
    for j in range(count):
        l,r=width*j/count,width*(j+1)/count
        low=min(grades[j:j+2])-.25
        centre=(grades[j]+grades[j+1])*.5
        n=max(1,min(8,round((r-l)/1.16)))
        crop=((j*7+i)%(9-n))
        uv=grid(crop/8,(crop+n)/8)
        if shop or civic and i in (50,51,52):
            w.rect(l,r,low,lintel,.075,'shop',light,uv,'shopN',join=True)
            w.rect(l,r,low-.28,centre+.115,.095,'basalt',join=True)
            if r-l>2.8 and (i not in doors or abs(l+.25-width*entry_pos)>1.96):
                x=l+.25
                w.trim(x-.10,x+.10,low,lintel,.068,.156,'silver','dark',metal,False)
            # Thin continuous bronze sill and the dark return of the
            # transom sit behind the real double door when it crosses a bay.
            transom=low+(lintel-low)*.73
            w.rect(l,r,transom-.045,transom+.04,.097,'dark',metal,join=True)
            w.rect(l,r,centre+.106,centre+.153,.102,'silver',metal,join=True)
        else:
            w.rect(l,r,low-.15,lintel,.073,'limestone',join=True)
            w.rect(l,r,low-.16,centre+.46,.112,'basalt',join=True)
            if r-l>2.2:
                w.rect(l+.34,r-.34,centre+.87,lintel-.46,.102,
                       'loft' if i%3 else 'duct',metal,uv)
                w.trim(l+.27,r-.27,centre+.74,centre+.88,.08,.174,'gray')
        # Banks of glass behind the upper gallery. Window masks are
        # separate on both levels so lighting does not repeat vertically.
        for floor,(y,t) in enumerate(((lintel+.42,8.77),(8.77,12.45))):
            a=((floor*3+j*4+i)%(9-n))
            if shop or civic:
                w.rect(l,r,y,t,.075,'loft',light,uv,'loftN',
                       grid(a/8,(a+n)/8),join=True)
            else:
                w.rect(l,r,y,t,.077,'limestone',join=True)
                if r-l>2.20:
                    w.rect(l+.31,r-.31,y+.52,t-.69,.107,'loft',light,uv,'loftN')
    for y,t,e,key in ((lintel,lintel+.48,.117,'dark'),(8.33,8.97,.125,'dark'),
                      (12.37,12.72,.15,'silver')):
        w.wrap(y,t,e,key,metal)
        w.ledge(0,width,y,.042,e,-1,'hole',metal,join=True)
    if shop:
        w.wrap(lintel+.04,lintel+.115,.16,'copperedge',metal)
    # A slim bright return closes each joint without extending onto roads.
    if width>2:
        w.trim(.03,.16,min(grades)-.21,12.62,.058,.167,
               'gray' if i%2 else 'silver','shadow',metal,False)
    if i in doors:
        door_map={6:'mall',14:'mall',19:'mall',42:'mall',52:'civic'}
        fraction=entry_pos
        j=min(count-1,int(count*fraction))
        f=count*fraction-j
        y=grades[j]*(1-f)+grades[j+1]*f
        entry(w,width*fraction,y,lintel,door_map.get(i))


def gallery(w):
    """Three-storey copper and pale stone retail gallery around the court."""
    i,width=w.i,w.w
    curved=32<=i<=46
    copper = curved or i in (6,7,11,12,13,14,19,23,25,50,51)
    if width<3:
        return
    count=max(1,round(width/(4.7 if copper else 6.2)))
    lintel=max(3.48,max(GRADES[i])+3.32)
    for j in range(count):
        l,r=width*j/count,width*(j+1)/count
        # Hold the volume up on V-fold bronze piers. Keep all pedestrian
        # space below the fascia clear including the lower south shortcut.
        if copper:
            x=l+.26
            e=.64 if curved else .42
            w.trim(x-.12,x+.12,lintel+.48,12.65,.08,e,
                   'copper','teak',metal)
        for tier,(bottom,cap) in enumerate(((lintel+.51,lintel+1.53),(8.39,9.64))):
            d=.76 if curved else .53 if copper else .25
            if i in (6,11,14,19,23,25,40,42,44,51,52) and not tier:
                bottom,cap=lintel+1.06,lintel+1.95
            # Projecting ribbons with separate raised sill and internal
            # ceiling lights, then a dark horizontal seam at the top.
            a,b=l+.026,r-.026
            key='copper' if copper and (curved or tier or j%3==1) else 'limestone'
            if key=='copper' and curved:
                # Sloping outer faces rise towards the concave court.
                lower=d+.12
                upper=d-.16
                p=w.p
                metal.panel([p(a,bottom,lower),p(b,bottom,lower),p(b,cap,upper),p(a,cap,upper)],
                            w.n,key)
                for x,s in ((a,-1),(b,1)):
                    stone.panel([p(x,bottom,.08),p(x,bottom,lower),p(x,cap,upper),p(x,cap,.08)],
                                (w.nz*s,0,-w.nx*s),'teak')
            else:
                lower=upper=d
                w.rect(a,b,bottom,cap,d,key)
                for x,s in ((a,-1),(b,1)):
                    w.side(x,bottom,cap,.086,d,s,'teak' if key=='copper' else 'gray')
            w.ledge(a,b,bottom,.082,lower,-1,'soffit',light,lit='soffitN')
            w.ledge(a,b,cap,.082,upper,1,'gray')
            w.rect(a,b,cap-.065,cap+.037,upper+.035,'rail',metal)
            if curved:
                w.rect(a,b,cap+.022,cap+.69,upper-.042,'guard',metal)
                w.rect(a,b,cap+.68,cap+.73,upper-.036,'silver',metal)
                if not tier and j%2==0:
                    w.rect(a+.26,b-.14,cap+.79,8.03,.32,'screen',metal)
        if copper:
            # Slats distinguish enclosed upper galleries from open runs.
            if i in (6,11,14,19,23,25,51) and (j+i)%3==0:
                w.rect(l+.42,r-.18,9.72,11.81,.22,'screen',metal)
                w.trim(l+.37,r-.12,9.66,9.74,.08,.27,'silver','dark',metal)
            w.trim(l+.018,r-.018,11.98,12.59,.093,.32,'limestone','dark')
            w.rect(l+.018,r-.018,12.68,13.15,.127,'guard',metal)
            w.rect(l+.018,r-.018,13.14,13.21,.132,'rail',metal)


def service_terrace(w):
    # Set the low intake grilles and equipment back from World Cup-ro,
    # leaving the procedural parapet, tank and condenser positions free.
    for left in (5.1,20.0):
        right=left+9.4
        add_box(w,left,right,DECK-.04,DECK+.19,-11,-6,'gray')
        add_box(w,left+.22,right-.22,DECK+.19,DECK+1.57,-10.7,-6.3,'concrete')
        add_box(w,left+.11,right-.11,DECK+1.56,DECK+1.70,-10.8,-6.2,'silver',metal)
        w.rect(left+.52,right-.52,DECK+.45,DECK+1.34,-6.275,'duct',metal)
        for x in (left+1.4,left+4.4,left+7.4):
            add_box(w,x-.12,x+.12,DECK,DECK+.29,-14.6,-10.6,'rail',metal)
        for x in (left+.63,left+2.82,left+5.01):
            add_box(w,x,x+1.78,DECK-.01,DECK+1.04,-16.14,-14.4,'stone')
            w.rect(x+.04,x+1.74,DECK+.15,DECK+.92,-14.38,'duct',metal)
            w.ledge(x+.14,x+1.64,DECK+1.067,-16,-14.53,1,'louvre',metal)


def build(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    pixels=atlas()
    collision=[dict(pts=plan,h=round(ROOF+OFFSET,3)) for plan in TOWERS]
    for label,plan in enumerate(TOWERS,201):
        tower(plan,label,collision)
    print('Apartment triangles',sum(len(f)-2 for m in (stone,metal,light) for f in m.faces))
    podium=podium_plan()
    for i in range(len(podium)):
        wall=Edge(podium,i)
        storefront(wall)
        gallery(wall)
    service_terrace(Edge(podium,19))
    with tempfile.TemporaryDirectory(dir=out.parent) as folder:
        png=Path(folder)/'Mapo2.png'
        pixels.save(png,optimize=True)
        texture=bpy.data.images.load(str(png))
        for layer in (stone,metal,light):
            layer.build(texture)
            print(layer.name,sum(len(f)-2 for f in layer.faces),'triangles')
        texture.pack()
        bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_yup=True,
                                  export_animations=False,export_cameras=False,export_lights=False)
    out.with_name('coll.json').write_text(json.dumps(collision)+'\n',encoding='utf-8')


if __name__=='__main__':
    build(Path(sys.argv[sys.argv.index('--')+1]).resolve())
