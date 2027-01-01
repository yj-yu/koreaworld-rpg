"""Shared Blender helpers for the two buildings opposite Dongdaemun Design Plaza.

The game still owns the collision, ground-floor shops and occupied roofs.
Coordinates come from its decoded Seoul chunks, in metres (+X east, +Z south).
Glass and architectural lighting bake into two 256² PNGs in a single draw.
"""
import json
import math
from pathlib import Path
import random
import subprocess
import tempfile

import bpy
from PIL import Image, ImageDraw

from facade_batch import Batch, rgb
from sky_hyperion import Plane, Surface

ROOT = Path(__file__).resolve().parents[2]
STONE, PEARL, DUSK = 0xc7c4bc, 0xe6e6df, 0x878787
STEEL, ANODIZED, CHARCOAL = 0xb6bac0, 0x68737b, 0x223240
# Pixel rects are left, bottom, right, top. Keep a guard texel along each seam.
COVE = (232, 6, 239, 12)
ICE = (246, 6, 253, 12)


def footprint(tz, height, corners):
    read = """
    import { readFileSync } from 'node:fs';
    import { decodeChunk } from './src/chunk-decode.js';
    const [tz, h, n] = process.argv.slice(1).map(Number);
    const ch = decodeChunk(readFileSync('public/chunks/c_5_' + tz + '.bin'));
    const hits = ch.buildings.filter(b => Math.abs(b.h-h) < .05 && b.pts.length === n*2);
    if (hits.length !== 1) throw Error('Check DDP street footprint');
    console.log(JSON.stringify([...hits[0].pts]));
    """
    raw = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', read,'--',
                                              str(tz), str(height), str(corners)], cwd=ROOT))
    x, z = sum(raw[::2])/corners, sum(raw[1::2])/corners
    return [(a-x, b-z) for a,b in zip(raw[::2],raw[1::2])]


def maps(seed, bright=False):
    """A glazed floor, seen through both warm and cool reflected streaks.

    The upper two rows contain eight varied suites. The third, narrower
    panels suggest open stair towers, shadow at slab edges, and rails.
    The bottom row is reserved for the individual building's displays.
    """
    day = Image.new('RGB', (256,256), '#344852')
    night = Image.new('RGB', day.size, '#0d1520')
    d, n = ImageDraw.Draw(day), ImageDraw.Draw(night)
    rng = random.Random(seed)
    palette = [(234,196,150),(179,197,213),(234,204,165),(167,188,201)]
    for i in range(16):
        stair = i >= 8
        w = 32 if stair else 64
        x = i % (256//w)*w
        y = min(i//4,2)*64
        k = rng.uniform(.83,1.1)
        tint = (132,173,196) if stair else ((102,159,181) if bright else (84,140,172))
        reflection = (92,122,134) if bright else (69,94,116)
        lit = rng.choice(palette)
        strength = (.18 if i in (0,5,11,13) else rng.uniform(.52,.94))
        for j in range(64):
            h = 1-j/64
            gray = .67+.37*h+.24*math.exp(-((h-.56)/.19)**2)
            d.line((x,y+j,x+w-1,y+j),rgb(tint,gray*k))
            n.line((x,y+j,x+w-1,y+j),rgb(lit,strength*(.29+.63*h)))
        # Ceilings, half drawn screens, railings and a reflected horizon.
        for t in range(x,x+w,16):
            k = rng.uniform(.67,.99)
            yy = y+rng.randrange(16,43)
            d.rectangle((t,yy,t+14,y+63),rgb(reflection,k))
            n.rectangle((t,yy,t+14,y+63),rgb(lit,strength*k*.23))
            if rng.random() < .5:
                d.line((t,y+10,t+13,y+10),'#82a6ad')
                n.line((t+2,y+10,t+12,y+10),rgb(lit,strength*1.43),2)
            d.line((t,y,t,y+63),'#162f40',2)
            d.line((t+1,y,t+1,y+63),'#7392a1')
            n.line((t,y,t,y+63),'#111621',2)
        if stair:
            a,b = (y+17,y+44) if i%2 else (y+44,y+17)
            d.line((x,a,x+w-1,b),'#607580',5)
            n.line((x,a,x+w-1,b),'#222b30',5)
            n.line((x,a-3,x+w-1,b-3),rgb(lit,strength*.88))
        for j in (0,13,49,62):
            d.line((x,y+j,x+w-1,y+j),'#273b4c',2)
            n.line((x,y+j,x+w-1,y+j),'#171e26',2)
        d.line((x,y+48,x+w-1,y+48),'#9fb5c9')
        n.line((x,y+1,x+w-1,y+1),'#0b1520',4)
    for x,lit in ((228,'#ffcf95'),(243,'#a6c6e2')):
        d.rectangle((x,239,x+12,255),'#ecece1')
        n.rectangle((x,239,x+12,255),lit)
    return day,night


class Skin:
    def __init__(self, label, ring, suites=8):
        self.ring, self.suites = ring,suites
        self.frame = Surface(label+'_Aluminium',.44,.24)
        self.glass = Batch(label+'_Glass_Glow',.26,.08)

    def wall(self, edge):
        return Front(self,self.ring[(edge+1)%len(self.ring)],self.ring[edge])

    def panel(self, points, rect):
        l,b,r,t = rect
        self.glass.panel(points,(l+.5)/256,(r-.5)/256,(b+.5)/256,(t-.5)/256)

    def save(self, out, textures):
        triangles = sum(len(f)-2 for s in (self.frame,self.glass) for f in s.faces)
        print(out.stem, triangles, 'triangles')
        with tempfile.TemporaryDirectory() as tmp:
            self.frame.emit()
            self.glass.emit(Path(tmp),textures,1)
            bpy.data.materials[self.glass.name].use_backface_culling = True
            bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_yup=True,
                                      export_vertex_color='ACTIVE',export_all_vertex_colors=False,
                                      export_cameras=False,export_lights=False,export_animations=False)


class Front(Plane):
    """Positive depth goes towards the observer. Heights are measured from the chunk base."""
    def __init__(self, skin, a, b):
        self.skin, self.frame = skin, skin.frame
        dx,dz = b[0]-a[0],b[1]-a[1]
        self.w = math.hypot(dx,dz)
        super().__init__(lambda x,y,z: (x,y,z),*a,dx/self.w,dz/self.w)

    def coat(self,a,b,lo,hi,d,color,gain=1):
        self.panel(self.frame,a,b,lo,hi,d,color,gain)

    def print(self,a,b,lo,hi,d,rect):
        self.skin.panel([self(a,lo,d),self(b,lo,d),self(b,hi,d),self(a,hi,d)],rect)

    def lip(self,a,b,y,h,d,out,color):
        self.coat(a,b,y,y+h,out,color)
        for u,i,j in ((y,d,out),(y+h,out,d)):
            self.frame.add([self(a,u,i),self(b,u,i),self(b,u,j),self(a,u,j)],color,.49 if u==y else 1.05)

    def rib(self,a,b,lo,hi,d,out,color):
        self.coat(a,b,lo,hi,out,color)
        for x,i,j in ((a,d,out),(b,out,d)):
            self.frame.add([self(x,lo,i),self(x,lo,j),self(x,hi,j),self(x,hi,i)],color,.66)

    def panes(self,a,b,lo,hi,d,cols,rows,stair=False,seed=0):
        dx,dy = (b-a)/cols,(hi-lo)/rows
        for r in range(rows):
            for c in range(cols):
                x = round(seed*19.23 + r*5.34 + c*7.55 + r*c*3.4) % (8 if stair else self.skin.suites)
                tile = 32 if stair else 64
                left = (x%8 if stair else x%4)*tile
                top = 128 if stair else (256 if x<4 else 192)
                self.print(a+c*dx,a+(c+1)*dx,lo+r*dy,lo+(r+1)*dy,d,
                           (left+1,top-64,left+tile,top-1))
