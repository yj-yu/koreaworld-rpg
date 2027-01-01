"""Gangnam-daero 382, Meritz Tower. Two Blender meshes around the live chunk.

blender -b -t 1 --python-exit-code 1 -P scripts/blender/block_meritz.py -- meritz-tower.glb
Follow with node scripts/compress-heroes.mjs meritz-tower.glb and the asset watermark.

https://www.keatingarchitecture.com/meritz-securities-tower
The south street view, exterior and sky window show a glazed street face,
a dark south blade and a broad, folded metal soffit over the upper recess.
https://www.polycor.com/projects/meritz-tower/
The 2022 facade photos (7, 11 in the site gallery filenames) also show
black granite, offset horizontal and punched windows, and a steel canopy.
https://www.skyscrapercenter.com/building/meritz-building/12994
The 2011 aerial helps locate the roof break. The listing gives 143 m and
29 above-ground levels. Keep the 143.3 m game envelope and mapped corners.

The facade and dimensions are estimated. The shared chunk supplies the
office slab, two stone wings and cap from manifest.roofParts. The Blender
model wraps the reveals and folded soffit. Rear elevation, storey heights, canopy depth
and lit rooms are approximations. Original geometry and procedural maps.
"""
import json
import os
from math import hypot
from pathlib import Path
import random
import subprocess
import sys
import tempfile

import bpy
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
sys.dont_write_bytecode = True
sys.path.insert(0, str(ROOT / 'scripts/blender'))
from facade_batch import Batch


def footprint():
    script = """
    import {readFileSync} from 'node:fs';
    import {decodeChunk} from './src/chunk-decode.js';
    const file = readFileSync('public/chunks/c_8_15.bin');
    const chunk = decodeChunk(new Uint8Array(file).buffer);
    const found = chunk.buildings.filter(b => Math.abs(b.h-143.3)<.1 && b.pts.length===8);
    if (found.length!==1) throw Error('Check Meritz Tower footprint');
    console.log(JSON.stringify([...found[0].pts]));
    """
    raw = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', script], cwd=ROOT))
    # NE, SE, SW, NW in the game's east and south coordinates.
    x = sum(raw[::2])/4
    z = sum(raw[1::2])/4
    ring = [(a-x, b-z) for a,b in zip(raw[::2], raw[1::2])]
    assert ring[0][1] == min(p[1] for p in ring) and ring[1][0] == max(p[0] for p in ring)
    return ring


def maps():
    """Glazing, granite and louvers. Columns can be cropped to fit any elevation."""
    day = Image.new('RGB', (512,512), '#373a40')
    night = Image.new('RGB', day.size, '#030508')
    d, n = ImageDraw.Draw(day), ImageDraw.Draw(night)
    rng = random.Random(382)

    def room(x, y, width, height, lit):
        if not lit or rng.random() < .16:
            return
        n.rectangle((x,y,x+width,y+height),lit)
        n.line((x,y,x+width,y), '#e9e0bb')
        if rng.random() < .30:
            n.rectangle((x,y+1,x+width,y+3),'#454651')

    def suite():
        return rng.choice((None, None, None, '#8b8180', '#bba07c', '#7f94a3'))

    for j in range(29):
        y = 511 - 16*j - 15
        for i in range(28):
            x = 8*i
            if i % 4 == 0:
                light = suite()
            glass = ['#2d5760','#497b84','#5a959b','#81adaa','#99c3bd'][min(4,(j+i%5)//6)]
            d.rectangle((x,y,x+7,y+15),glass)
            d.line((x,y,x+7,y),'#cbd8d3')
            d.line((x,y+3,x+7,y+3),'#24363c')
            d.line((x,y+13,x+7,y+13),'#26343b')
            d.line((x,y+15,x+7,y+15),'#20313a')
            d.line((x,y,x,y+15),'#1f2b30')
            d.line((x+1,y,x+1,y+15),'#95a3a2')
            room(x+2,y+4,5,8,light)
        for i in range(8):
            x = 224+i*16
            if i%3 == 0:
                light = suite()
            d.rectangle((x,y,x+15,y+15),'#686870')
            d.rectangle((x+2,y+2,x+13,y+12),'#314352','#aab1b4')
            d.line((x+2,y+2,x+13,y+2),'#181b20')
            d.line((x,y+15,x+15,y+15),'#494950')
            d.line((x,y,x,y+15),'#282930')
            room(x+3,y+3,9,8,light)
        for i in range(16):
            x = 352+i*8
            if i%4 == 0:
                light = suite()
            d.rectangle((x,y,x+7,y+15),'#5e5d65')
            d.rectangle((x+1,y+5,x+7,y+11),'#1a252e')
            d.line((x,y+4,x+7,y+4),'#18191e')
            d.line((x,y+12,x+7,y+12),'#595860')
            room(x+1,y+5,6,6,light)
        d.rectangle((480,y,511,y+15),'#55565b')
        d.line((480,y,511,y),'#494950')
        for x in range(480,512,8):
            d.line((x,y,x,y+15),'#4e4e52')

    # Lobby cable net, lower glass canopy and edge lamps.
    for x in range(0,512,16):
        d.rectangle((x,0,x+15,47),'#62757a','#343c40')
        n.rectangle((x+1,1,x+14,45),'#4d453e')
        for y in [8,24,40]:
            d.line((x,y,x+15,y),'#a1a499')
            d.rectangle((x,y-1,x+2,y+1),'#171b23')
            n.line((x,y,x+15,y),'#201e1c')
    d.rectangle((456,8,496,32),'#e2dbc8')
    n.rectangle((456,8,496,32),'#f7da9f')
    # The left strip of the canopy tile holds the brushed roof lining.
    d.rectangle((0,0,198,47),'#cbd8d3')
    n.rectangle((0,0,198,47),'#030508')
    for u in range(0,198,12):
        d.line((u,0,u,47),'#aab1b4')
    for v in range(0,48,4):
        d.line((0,v,198,v),'#95a3a2')
    # Directory on the entrance transom. It stays in the same plane as the
    # doors instead of spanning the open slot at roof level.
    face = ImageFont.truetype(os.getenv('STATION_FONT', 'NotoSansKR-VF.ttf'), 22)
    mask = Image.new('1',(115,36))
    ImageDraw.Draw(mask).text((57,17),'메리츠타워',font=face,anchor='mm',fill=1,stroke_width=0)
    for img,ink,back in ((day,'#e2dbc8','#55565b'), (night,'#f7da9f','#030508')):
        img.paste(back,(337,4,452,40))
        img.paste(ink,(337,4,452,40),mask)
    # Both maps use a deliberately small palette. Keep every RGB value.
    assert day.getcolors(32) and night.getcolors(32)
    return tuple(im.quantize(colors=len(im.getcolors(32))) for im in (day, night))


def linear(code):
    return tuple((c/255)**2.2 for c in bytes.fromhex(code))


class Face:
    """Local x goes right for a viewer on the pavement. Positive z is outward."""
    def __init__(self, start, end, frame, glass):
        self.x, self.z = start
        a, b = end[0]-self.x, end[1]-self.z
        self.w = hypot(a,b)
        self.dx, self.dz = a/self.w, b/self.w
        self.frame, self.glass = frame, glass

    def pt(self, x, y, z):
        return (self.x + x*self.dx - z*self.dz, y, self.z + x*self.dz + z*self.dx)

    def quad(self, points, tint):
        self.frame.quad([self.pt(*p) for p in points], linear(tint))

    def plane(self, l, r, b, t, z, tint):
        self.quad([(l,b,z),(r,b,z),(r,t,z),(l,t,z)], tint)

    def panel(self, l, r, b, t, z, uv):
        a,c,u,v = uv
        self.glass.panel([self.pt(l,b,z), self.pt(r,b,z), self.pt(r,t,z), self.pt(l,t,z)],
                         (a+.3)/512,(c-.3)/512,(u+.3)/512,(v-.3)/512)

    def fin(self, l, r, b, t, z, depth, tint):
        self.plane(l,r,b,t,z+depth,tint)
        self.quad([(l,b,z),(l,b,z+depth),(l,t,z+depth),(l,t,z)],'26292d')
        self.quad([(r,b,z+depth),(r,b,z),(r,t,z),(r,t,z+depth)],'414849')

    def lip(self, l, r, b, t, z, depth, tint):
        self.plane(l,r,b,t,z+depth,tint)
        self.quad([(l,b,z),(r,b,z),(r,b,z+depth),(l,b,z+depth)],'454850')
        self.quad([(l,t,z+depth),(r,t,z+depth),(r,t,z),(l,t,z)],'999c9b')


def canopy(f):
    left, right = 3.2, f.w-4.6
    f.panel(left,right,4.75,10.5,.27,(208,336,464,512))
    for i in range(14):
        x = left+(right-left)*i/13
        f.fin(x-.06,x+.06,4.76,10.46,.28,.18,'657072')
    mid = (left+right)*.5
    f.lip(mid-2.67,mid+2.67,6.02,7.69,.45,.19,'41434a')
    f.panel(mid-2.58,mid+2.58,6.07,7.64,.664,(338,451,473,507))
    # Reflecting cable net contacts at the head of the glazing.
    for i in range(7):
        x = left + i*(right-left)/6
        f.quad([(x,9.77,4.76),(x,11.6,.93),(x,11.76,.93),(x,9.88,4.76)],'343e42')
        f.quad([(x+.07,9.88,4.76),(x+.07,11.76,.93),(x+.07,11.6,.93),(x+.07,9.77,4.76)],'4f595d')
        if i<6:
            cx=x+(right-left)/12
            f.glass.panel([f.pt(cx-.32,9.55,2.65), f.pt(cx+.32,9.55,2.65),
                           f.pt(cx+.32,9.55,3.06), f.pt(cx-.32,9.55,3.06)],
                          464/512,488/512,488/512,499/512)
    # Trussed roof above the existing storefront. Six frames set the bay length.
    f.lip(left,right,10.48,10.93,.25,.67,'41434a')
    f.lip(left,right,9.46,9.76,4.68,.12,'49464a')
    f.panel(left+.1,right-.1,9.5,9.57,4.83,(462,490,486,498))
    for i in range(7):
        x = left + i*(right-left)/6
        f.quad([(x,9.4,.28),(x,9.4,4.82),(x,9.78,4.82),(x,9.78,.28)],'363338')
        f.quad([(x+.18,9.4,4.82),(x+.18,9.4,.28),(x+.18,9.78,.28),(x+.18,9.78,4.82)],'514c4b')
        f.quad([(x,9.4,.28),(x+.18,9.4,.28),(x+.18,9.4,4.82),(x,9.4,4.82)],'383639')
        if i == 6:
            continue
        r = x + (right-left)/6
        f.glass.panel([f.pt(x,9.71,.3), f.pt(r,9.71,.3), f.pt(r,9.71,4.7), f.pt(x,9.71,4.7)],
                      208/512,304/512,466/512,509/512)
        f.quad([(x,9.68,.4),(x+.11,9.68,.4),(r,9.68,4.68),(r-.11,9.68,4.68)],'353338')
        f.quad([(r-.11,9.67,.4),(r,9.67,.4),(x+.11,9.67,4.68),(x,9.67,4.68)],'37353a')


def sky_window(points, frame, glass):
    """The streamer's three solids carry the silhouette and collisions.
    Place the window reveals on each real return and the metal soffit
    under the cap. Never stretch a wall across the opening."""
    # Read the common source. The worker's manifest already has world
    # polygons, so it no longer contains the facade's edge fractions.
    plan = subprocess.check_output(['node','scripts/fit-gangnam-crossing.mjs','--plan'], cwd=ROOT)
    crown = json.loads(plan)['104']['crown']
    east, south, cap = crown['pieces']
    assert crown['deck'] == 119.8 and cap[5] == crown['height']
    assert east[0] > south[2] and east[3] < south[1]
    nw, ne, se, sw = points[-1], points[0], points[1], points[2]

    def at(u, v):
        return tuple((1-v)*((1-u)*a+u*b)+v*((1-u)*d+u*c)
                     for a,b,c,d in zip(nw,ne,se,sw))

    # The narrow slot between the two wings is visible from the crossing.
    # The outside stone continues down the tower and the inward-facing
    # suites have a separate sequence of lights.
    for k, (a,b,c,d,base,top,_) in enumerate((east,south)):
        ring = [at(a,b),at(c,b),at(c,d),at(a,d)]
        for j in range(4):
            f = Face(ring[(j+1)%4],ring[j],frame,glass)
            lit = (k,j) not in ((0,2), (1,1), (1,2))
            length = f.w
            pitch = min(8,max(2,round(length/2.54)))
            uv = (224,224+pitch*16,240+32*k,288+32*k) if lit else (480,512,160,208)
            divisions = max(1,round(length/19))
            for i in range(divisions):
                f.panel(i*length/divisions,(i+1)*length/divisions,base-.04,base+12.58,.056,uv)
            f.panel(0,length,base+12.58,top-.026,.056,(480,512,0,32))
            f.fin(0,.114,base-.04,top-.034,.047,.131,'484a4d')
            if (k,j) in ((0,3), (1,0)):
                f.lip(0,length,base+.055,base+.235,.049,.162,'777d84')

    # Fold along the diagonal. Both edges rise to the cantilever tip.
    # Each panel seam in the atlas runs from the high rim to the low rib.
    ex, sz, high, low = east[0], south[1], cap[4]-.088, 133.14

    def pt(u, v, y):
        x,z = at(u,v)
        return (x,y,z)

    def ceiling(vertices):
        # Counter-clockwise in the x,z plane gives a downward-facing normal.
        glass.quad([pt(*p) for p in vertices], (1,1,1))
        for u,v,y in vertices:
            glass.uvs.append(((1+u*195)/512,(466+v*44)/512))

    ceiling([(0,0,high),(1,0,high),(1,sz,low),(ex,sz,low)])
    ceiling([(0,0,high),(ex,sz,low),(ex,1,low),(0,1,high)])
    ceiling([(ex,sz,low),(1,sz,low),(1,1,low),(ex,1,low)])
    # Close the tucked edges over the slit. The sky remains open below.
    for a,b in [((ex,1),(1,1)),((1,1),(1,sz))]:
        frame.quad([pt(*a,low), pt(*b,low), pt(*b,high), pt(*a,high)], linear('6a7278'))
    for i in range(4):
        f = Face(points[(i+1)%4],points[i],frame,glass)
        f.lip(0,f.w,119.67,119.95,.09,1.02 if i == 2 else .49,'bbc9c7')
        f.lip(0,f.w,140.64,140.98,.025,.132,'b9bdbc')
        if i == 2:
            f.panel(.92,f.w-2.63,119.75,119.85,1.12,(464,488,488,499))


def street(f):
    w = f.w
    l,r = 1.05,w-2.64
    canopy(f)
    f.panel(l,r,10.9,119.84,.66,(0,224,0,400))
    # Narrow rolled mullions and horizontal stainless spandrel noses.
    for i in range(29):
        x = l + i*(r-l)/28
        f.fin(x-.061,x+.061,10.84,119.82,.63,.19,'596163')
    for i in range(1,25):
        y = 10.90 + i*(119.84-10.9)/25
        f.lip(l,r,y-.17,y+.04,.67,.24,'9db1b3')
    for x in (l, r):
        f.fin(x-.17,x+.17,4.8,120,.14,.83,'42434a')
    f.panel(r+.24,w,4.8,119.85,.25,(480,496,0,464))


def north(f):
    w = f.w
    f.panel(0,6.1,4.74,119.85,.25,(480,512,0,464))
    f.panel(6.1,14.4,5,83.8,.26,(352,464,0,288))
    f.panel(6.1,11.6,83.8,119.85,.26,(352,432,176,384))
    f.panel(14.4,17.4,5,83.8,.28,(48,64,0,288))
    f.panel(11.6,17.4,83.8,119.85,.28,(32,64,288,432))
    f.panel(17.4,w-.3,5,119.85,.25,(224,304,0,416))
    f.fin(17.26,17.52,4.75,119.85,.26,.36,'282a2d')
    for j in range(1,27):
        y = 5 + j*4.38
        f.lip(6.05,14.4 if j<=18 else 11.6,y-.14,y+.1,.27,.21,'5d5e65')
    f.fin(w-.38,w,4.75,119.85,.26,.23,'1b1d21')


def south(f):
    f.panel(0,12.85,5,119.85,.23,(224,320,0,464))
    f.panel(12.85,f.w,4.74,119.85,.25,(480,512,0,464))
    f.fin(12.72,13.02,4.74,119.85,.26,.68,'202129')
    f.fin(0,.42,5,119.85,.23,.32,'282930')


def rear(f):
    w = f.w
    f.panel(4,w-5.2,9.62,119.8,.31,(0,224,0,400))
    f.panel(0,4,4.75,119.85,.27,(480,504,0,464))
    f.panel(w-5.2,w,4.75,119.85,.27,(224,272,0,464))
    f.panel(4,w-5.2,4.75,9.7,.35,(208,336,464,512))
    for i in range(15):
        x = 4 + i*(w-9.2)/14
        f.fin(x-.07,x+.07,9.73,119.86,.28,.14,'545b5b')


def build(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    frame = Batch('Meritz_steel',.39,.31)
    glass = Batch('Meritz_Glow',.26,.19)
    points = footprint()
    for i,finish in enumerate([rear,south,street,north]):
        face = Face(points[(i+1)%4],points[i],frame,glass)
        face.panel(-.1,face.w+.1,4.72,119.85,.14,(480,512,0,464))
        finish(face)
    sky_window(points,frame,glass)
    with tempfile.TemporaryDirectory() as folder:
        frame.emit(Path(folder))
        textures = maps()
        glass.emit(Path(folder), textures, .88)
        bpy.data.materials['Meritz_Glow'].name = 'Sky glazing'
        # Lossless PNG. Keep the separate night atlas at its own bit depth.
        for name, image in zip(('day','night'), textures):
            image.save(Path(folder)/('Meritz_Glow-'+name+'.png'), optimize=True)
        bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_yup=True,
                                  export_vertex_color='ACTIVE',export_all_vertex_colors=False,
                                  export_animations=False,export_cameras=False,export_lights=False)
        args = sys.argv[sys.argv.index('--')+1:]
        if len(args) > 1:
            for image in bpy.data.images:
                if image.source == 'FILE':
                    image.pack()
                    image.filepath = '//' + Path(image.filepath).name
            bpy.ops.wm.save_as_mainfile(filepath=str(Path(args[1]).resolve()))
    print('Meritz',sum(len(f)-2 for b in [frame,glass] for f in b.faces),'triangles')


if __name__ == '__main__':
    build(Path(sys.argv[sys.argv.index('--')+1]))
