"""Dundun Dongdaemun (formerly Lotte Fitin), opposite the DDP.

blender -b -t 1 --python-exit-code 1 -P scripts/blender/block_dundun.py -- public/models/heroes/dundun-dongdaemun.glb
node scripts/compress-heroes.mjs public/models/heroes/dundun-dongdaemun.glb
node scripts/watermark-assets.mjs --file public/models/heroes/dundun-dongdaemun.glb

The June 2024 view across the DDP shows the folded metal screen, projecting
window grid, twin stair towers and an empty LED panel. The earlier street
view shows its ribbons of light and the thin canopy above the shops.
https://commons.wikimedia.org/wiki/File:20240601_144028_Dongdaemun_Design_Plaza,_Seoul_08.jpg
https://commons.wikimedia.org/wiki/File:Lotte_Fitin.jpg

Original geometry and graphics. The tenants, lights and screen content may
change. Do not restore old store lettering from these historic views.
Heights and offsets are estimates fitted to the 67.7 m game building.
Keep the live roof and omit aerials above it.
"""
from math import hypot, pi, sin
from pathlib import Path
import sys

import bpy
from PIL import ImageDraw

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from ddp_street import Skin, footprint, maps, ANODIZED, CHARCOAL, COVE, DUSK, PEARL, STEEL, STONE


def silks():
    """A night display of folded silk on dark glass, no borrowed pixels."""
    day,night = maps(264, bright=True)
    # Behind dark glass by day. At night a broad silk ribbon turns over
    # itself. Keep the bright seam legible through mipmaps in long views.
    for dark,image in enumerate((day,night)):
        d = ImageDraw.Draw(image)
        d.rectangle((0,192,196,255),'#1b152a' if dark else '#161c25')
        for i in range(3):
            for t in range(30):
                k = t/29
                gain = .56+.44*sin(pi*(k*.72+.24))**2
                color = ((140+93*k,94+91*k,172+35*k) if i==1 else
                         (66+63*k,49+70*k,148+85*k)) if dark else (30,42,58)
                ink = tuple(round(c*gain) for c in color)
                line=[]
                for x in range(197):
                    u = x/194
                    h = (5+9*sin(pi*(u+.36*i))**2)*(k-.5)
                    y = 222+13*sin(.035*x+i*1.7)+7*sin(.062*x+k*.8)+h+4*i
                    line.append((x,y))
                d.line(line,ink,2)
            if dark:
                d.line(line,'#f2c798' if i==1 else '#a0bddb',1)
    return day,night


LED = [(.34,1),(.64,.692),(.75,.793),(1.13,.615),(1.23,.506),(1.6,.684),
       (1.71,.791),(2.09,.611),(2.27,1),(2.38,1.107),(2.20,1.482),
       (2.09,1.61),(1.70,1.79),(1.60,1.68),(1.30,1.97),(1.105,1.614),
       (.747,1.788),(.64,1.683),(.267,1.506),(.444,1.131)]


def outside_display(a,b):
    # Cut the folded screen at the polygonal casing. Keeping bright ribs
    # just behind the LED makes their edges flash through it at oblique angles.
    # Starting at an arbitrary x outside the casing, count crossings of the
    # segment's line. Handle vertices on that line as half-open intersections.
    x,y = a
    dx,dy = b[0]-x,b[1]-y
    def side(p):
        return dx*(p[1]-y)-dy*(p[0]-x)
    hits = []
    for i,q in enumerate(LED):
        p = LED[i-1]
        l,r = side(p),side(q)
        if (l>0)!=(r>0):
            u = l/(l-r)
            axis = int(abs(dy)>abs(dx))
            hits.append((p[axis]+(q[axis]-p[axis])*u-a[axis])/(dy if axis else dx))
    last = 0
    hits.sort()
    for i in range(0,len(hits),2):
        yield last,min(hits[i],1)
        last = max(0,hits[i+1])
    yield last,1


def weave(wall, periods, bias, main):
    """A repeat of eight joints. Fold each narrow face along its bright ridge.

    Trim beams at the returns in the local wall plane. The underlying pane
    is unbroken. Real gaps between the beams retain parallax along the street.
    """
    lo,hi = 5.48,38.38
    dx,dy = wall.w/periods,(hi-lo)/3.07
    def beam(a,b,l,r):
        # Clip the unit pattern in x and y before turning it into a folded bar.
        for u,v,bound in zip(a,b,(periods,3.07)):
            low,high = sorted((-u/(v-u),(bound-u)/(v-u)))
            l,r = max(l,low),min(r,high)
        if l>=r:
            return
        def pos(t):
            return dx*(a[0]+(b[0]-a[0])*t), hi-dy*(a[1]+(b[1]-a[1])*t)
        u,y = pos(l)
        v,h = pos(r)
        length = hypot(v-u,h-y)
        if length < .22:
            return
        nx,ny = (y-h)/length,(v-u)/length
        def stripe(w,d):
            return [wall(x+nx*w,t+ny*w,d) for x,t in ((u,y),(v,h))]
        left = stripe(-.462,.31)
        for w,d,color in ((-.462,.804,ANODIZED),(-.24,1.038,0xfff9ed),
                          (.414,.93,0xe3e1dd),(.462,.864,0xa5a9ac),(.462,.31,DUSK)):
            right = stripe(w,d)
            wall.frame.add([*left,right[1],right[0]],color,1 if nx>0 else .91)
            left = right

    for i in range(-2,6):
        for j in range(4):
            k = i+bias
            a,b,c,d,e,f,g,h = [(k+x,j+y) for x,y in
                                ((0,0),(.106,.105),(.49,.283),(.598,.173),
                                 (-.177,.611),(-.069,.506),(.307,.684),(.416,.791))]
            for u,v in ((a,b),(b,c),(c,d),(d,(k+1,j)),(e,f),(f,g),(g,h),(h,(e[0]+1,e[1])),
                        (b,f),(c,g),(c,(e[0]+1,e[1])),(d,(f[0]+1,f[1])),
                        (e,(k,j+1)),(g,(k,j+1)),(h,(b[0],b[1]+1)),(h,(d[0],d[1]+1))):
                for left,right in (outside_display(u,v) if main else [(0,1)]):
                    beam(u,v,left,right)


def display(p):
    # Follow the surrounding joints rather than cutting a rectangle in the grille.
    dx,dy = p.w/3.56,(38.38-5.48)/3.07
    def edge(d):
        return [p(x*dx,38.38-y*dy,d) for x,y in reversed(LED)]
    base,front = edge(.31),edge(1.058)
    p.frame.add(front,0xdeddda)
    for i in range(len(front)):
        p.frame.add((base[i-1],base[i],front[i],front[i-1]),DUSK)
    a,b,lo,hi = .645*dx,2.077*dx,38.38-1.585*dy,38.38-.855*dy
    p.coat(a-.135,b+.135,lo-.15,hi+.15,1.09,CHARCOAL)
    # Recessed black band across the lower rim and two short light slots.
    for x in (a,b):
        p.rib(x-.055,x+.055,lo-.108,hi+.108,1.132,1.223,ANODIZED)
    p.lip(a-.09,b+.09,lo-.158,.085,1.096,1.208,ANODIZED)
    p.lip(a-.09,b+.09,hi+.067,.064,1.096,1.208,PEARL)
    p.print(a,b,lo,hi,1.128,(2,2,191,62))


def street(p, bays, main=False):
    # Two distinct glazing systems. Upper windows sit behind deep aluminium
    # blades. The lower wall is veiled by the folded lattice and has thin rails.
    a,w = (3.72 if main else 0),p.w
    p.panes(0,w,5.12,34.76,.204,bays+1,6)
    p.panes(a,w,34.76,65.81,.233,bays,6,seed=bays)
    if main:
        p.rib(0,a,34.71,65.72,.12,.45,STONE)
        p.coat(a*.5-.031,a*.5+.031,34.76,65.77,.473,DUSK)
    for i in range(bays+1):
        x = a+i*(w-a)/bays
        p.rib(x-.137,x+.137,34.69,65.68,.22,.77,STEEL)
        p.coat(x-.125,x-.065,34.84,65.46,.795,PEARL)
    for i in range(7):
        y = 34.7+i*5.112
        p.lip(0,w,y-.07,.35,.154,.84,STEEL)
        p.coat(0,w,y+.17,y+.258,.85,PEARL)
        if i < 6:
            p.lip(0,w,5.29+4.89*i,.17,.103,.37,ANODIZED)
            if i:
                y = 5.91 + 4.89*i
                p.coat(0,w,y,y+.062,.345,CHARCOAL)
                p.coat(0,w,y+.22,y+.297,.345,STEEL)
    p.lip(-.11,w+.11,65.53,.68,.054,1.17,STONE)
    p.coat(0,w,65.60,65.67,1.190,ANODIZED)
    p.lip(-.11,w+.11,66.21,.17,.069,1.25,PEARL)
    p.coat(-.07,w+.07,66.38,66.76,.23,ANODIZED)
    p.lip(-.08,w+.08,5.06,.31,.015,1.43,ANODIZED)
    p.lip(-.09,w+.09,5.37,.12,.057,1.50,PEARL)
    p.print(0,w,5.13,5.22,1.46,COVE)
    weave(p,3.56 if main else w/9.85,.284 if main else .18,main)
    if main:
        display(p)


def stairs(skin, start, end):
    # The live chunk includes two irregular polygonal end towers. Retain
    # its faceting and align every stair landing to the same rolled rim.
    for i in range(start,end):
        p = skin.wall(i)
        p.panes(-.13,p.w+.13,5.24,66.37,.168,1,13,stair=True,seed=i)
        p.rib(-.136,.113,5.19,66.71,.02,.339,STEEL)
        for j in range(14):
            y = 5.15+4.71*j
            p.lip(-.23,p.w+.23,y,.23,.104,.469,STONE)
        p.lip(-.33,p.w+.33,66.48,.34,.043,.768,0x90989e)
        p.coat(-.23,p.w+.23,66.67,66.78,.787,PEARL)


def build(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    skin = Skin('Dundun',footprint(0,67.7,41))
    assert 35 < skin.wall(6).w < 35.5 and 13 < skin.wall(9).w < 14
    for i,bays in ((1,2),(6,7),(9,3)):
        street(skin.wall(i),bays,i==6)
    # Narrow facets at the turns of the glass screen.
    for i in (0,2,3,4,5,7,8):
        p = skin.wall(i)
        p.rib(-.13,p.w+.13,5.1,66.34,.087,.32,STEEL)
        p.rib(-.041,.043,5.13,66.34,.307,.494,PEARL)
        for j in range(13):
            p.coat(-.22,p.w+.22,5.14+j*5.04,5.33+j*5.04,.533,ANODIZED)
    stairs(skin,10,21)
    stairs(skin,29,41)
    skin.save(out,silks())


if __name__ == '__main__':
    build(Path(sys.argv[sys.argv.index('--')+1]))
