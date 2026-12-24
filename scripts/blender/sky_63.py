"""Yeouido 63 Building, Seoul. MIT. See sky_63.md for evidence and estimates.
blender -b -t 1 --python-exit-code 1 -P scripts/blender/sky_63.py
Requires gltfpack and Pillow.

Third pass. Esri World Imagery (looked at only, nothing stored) shows the
roof from above, the whole south-west end wall and the long annex beside it.
A daylight photograph (63_Building.jpg on Wikimedia Commons, looked at only)
shows the long side as an even peach gold skin: one thin dark joint a floor,
fine mullions, a blue window band and a dark slot under the crown, dark
bronze corners, and end walls with dark, copper and blue strips upright in a
recess. So the joints of the shaft are painted into the glass sheet, where
the mipmaps blend them with distance. Only the two floors over the
lobby, which a visitor sees from close by, carry raised mullions and transoms. The broad change
of tone from storey to storey sits in the vertex colours.

Measured on the satellite picture, scaled to the 52 m of the game: roof
25.2 m deep, recess about two fifths of the end wall, long sides straight
from the crown to about half height and flaring from there to the ground.
The flare reaches 16 m from the axis to stay inside the collider. The real
base seems about a metre wider on each side.
Estimates: depth of the recess and troughs, the lowest louvre pair (36 and
40 m), every roof machine, mullion section, base piers and doors, and of the
annex its height (17 m above its yard), storeys, windows and roof plant.
The deck stays flush with the 249.6 m collider. On the real roof it seems to
stand a few metres above the parapet.
"""
from functools import cache
from pathlib import Path
import math
import random
import subprocess
import sys
import tempfile

import bpy
from mathutils import Vector
from PIL import Image, ImageDraw

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from station_coex import Layer, frame, direction, UV, UP

OUT = Path('public/models/heroes/63-building.glb')
TURN = .669
GLASS = Layer('Gold reflective glass',.46,.4,1.48)
METAL = Layer('Champagne anodized fins',.32,.42)
STONE = Layer('Stone, louvres and machinery',.67,.09)
ENTRY = Layer('Vestibules and lighting',.28,.04,1.45)
rng = random.Random(1985)


def dye(rgb,k=1):
    return tuple(min(255,round(t*k)) for t in rgb)


def curtain_tiles(d):
    UV.update(glass=(0,0,432,840),office=(432,0,432,840))
    # The day sheet has its own generator. The unused draws from rng keep
    # the lit office runs of the first version.
    day = random.Random(249)
    for _ in range(24):
        rng.randint(40,166)
    lamps = [(255,210,150),(164,212,255),(228,238,249),(255,192,110)]
    for row in range(60):
        y = row*14
        v = 1-row/59
        # Stretches of the same room share light, separated by unoccupied
        # bays. Keep long dark floors between busier ones. The top dining
        # band has its own amber downlights. Nothing runs per frame.
        run = 0
        occupied = rng.random() < .38
        busy = rng.choice([0,2,5,8,12,16]) if row>2 else [0,16,7][row]
        ribbon = row in (16,40)
        for col in range(36):
            x,a = col*12,col*12+432
            # Coated sheets, nearly even. Thin joints are painted, so they
            # fade into the pane colour instead of flickering far away.
            rng.randrange(-2,3)
            tint = dye((228,176,120),1+day.choice((-.035,-.015,0,0,.015,.03)))
            d.rectangle((x,y,x+11,y+13),fill=tint)
            d.rectangle((x,y+2,x+11,y+4),fill=dye(tint,.93))
            d.line((x,y,x,y+13),fill=dye(tint,.66))
            d.line((x,y,x+11,y),fill=dye(tint,.50))
            d.line((x,y+1,x+11,y+1),fill=dye(tint,.80))
            # Clear sky blue on the tinted glazing at night. The sill and the
            # ceiling cove span each run, without a checkerboard of lamps.
            d.rectangle((a,y,a+11,y+13),fill='#070e1c')
            d.rectangle((a+1,y+2,a+11,y+12),fill=dye((19,32,58),.68+.35*v))
            if run==0:
                occupied = not occupied
                length = busy if occupied else 21-busy
                run = rng.randint(1+length//2,3+length)
                tone = rng.choice(lamps[:3]) if row>2 else lamps[3]
                k = rng.choice([.52,.83,1])
            run -= 1
            if ribbon:
                tone,k = lamps[2],1
            if ribbon or (busy and occupied and (row!=1 or 4<=col<=31)):
                lit = k*rng.choice([.86,1,1,1])
                floor = rng.choice([6,7,8])
                d.rectangle((a+1,y+3,a+11,y+11),fill=dye(tone,.23*lit))
                d.line((a+2,y+2,a+10,y+2),fill=dye(tone,.39*lit))
                d.rectangle((a+1,y+3,a+11,y+floor),fill=dye(tone,.72*lit))
                d.line((a+1,y+4,a+11,y+4),fill=dye(tone,lit))
                d.line((a+3,y+5,a+9,y+5),fill=dye(tone,1.4*lit))
                d.line((a+2,y+10,a+11,y+10),fill=dye(tone,.37*lit))
                if rng.randrange(3)==0:
                    d.rectangle((a+4,y+7,a+8,y+9),fill='#202941')
                    d.line((a+6,y+9,a+6,y+10),fill='#202941')
                if col%3==1:
                    d.line((a+1,y+6,a+1,y+10),fill=dye(tone,.55*lit))
                if run%4==0:
                    d.line((a+10,y+4,a+10,y+10),fill=dye(tone,.31*lit))


def hardware_tiles(d):
    # Ribbed vertical service core and mechanical grilles on both ends.
    UV['core'] = 865,1,58,597
    UV['blue'] = 928,1,26,597
    for i in range(60):
        u = abs(i-30)
        d.line((864+i,0,864+i,599),fill='#8d6a50' if u in (10,24) else '#4a3a38' if u>10 else '#33303a')
    d.rectangle((926,0,955,599),fill='#6d8ba2')
    for i in range(60):
        d.line((864,10*i,923,10*i),fill='#594740')
        d.rectangle((926,10*i,955,10*i+1),fill='#4c6477')
    d.line((941,0,941,599),fill='#5d788d')
    UV['grille'] = 957,2,65,70
    for j in range(17):
        d.line((956,4*j,1023,4*j),fill='#d9c8a2',width=2)
        d.line((956,4*j+2,1023,4*j+2),fill='#7d6a4c',width=2)
    UV['fans'] = 958,80,64,128
    d.rectangle((956,78,1023,210),fill='#bbb9b1')
    for y in (112,176):
        for radius,col in ((30,'#464956'),(26,'#999ca4'),(24,'#292b35')):
            d.ellipse((990-radius,y-radius,990+radius,y+radius),fill=col)
        for j in range(8):
            a=j*45
            d.pieslice((969,y-21,1011,y+21),a,a+24,fill='#5d606b')
        for radius in (6,11,16,21,28):
            d.ellipse((990-radius,y-radius,990+radius,y+radius),outline='#93949a')
        d.ellipse((984,y-6,996,y+6),fill='#b7b5af')
        for x in (962,1018):
            for h in (-27,27):
                d.rectangle((x-1,y+h-1,x+1,y+h+1),fill='#4c505b')
        d.line((958,y-31,1022,y-31),fill='#666876')
    UV['granite'] = 958,606,63,231
    for j in range(16):
        for i in range(3):
            u,v = 956+i*23,604+j*15
            b = rng.randrange(-8,9)
            d.rectangle((u,v,u+22,v+14),fill=(180+b,174+b,160+b))
            d.line((u,v,u+22,v),fill='#4d4e50')
            d.line((u,v,u,v+14),fill='#888583')
            d.line((u+1,v+1,u+22,v+1),fill='#e7e2d9')
    for i,(key,col) in enumerate({
        'bronze':'#7b5134','copper':'#bd8659','silver':'#c0b8aa','dark':'#252331',
        'gold':'#ffd288','white':'#f6f1df','red':'#a4352e','lamp':'#ff3b23',
        'stone':'#c4b5a1','black':'#121829','duct':'#7f838c','frame':'#46332d',
        'lining':'#f9d899','floor':'#716b62','steel':'#6c6061','slate':'#50697d',
        'fin':'#cfa27a','finShade':'#9a7355','sill':'#a27c5e','soffit':'#a98364',
        'roofing':'#8f908b','wall':'#c9c7bf','pipe':'#a9adac','yellow':'#d8a62c','corner':'#4d3d38','violet':'#7f72a6','rib':'#b0845c',
    }.items()):
        x,y = 956+(i%3)*22,292+(i//3)*34
        d.rectangle((x,y,x+21,y+33),fill=col)
        UV[key] = x+11,y+17,0,0


def entrance_tiles(im,d):
    # Brushed metal returns mirror the light of the inner vestibule.
    # The canopy cuts across the lower half of each full-height panel.
    for night in (0,1):
        y = 601 + 120*night
        UV['pierLit' if night else 'pier'] = 866,y+1,87,116
        for x in range(92):
            k = x/91
            for j in range(118):
                c = .68 + .15*math.sin(14*k) + .17*math.cos(6*k+j*.012)
                if x%23 < 2 or j in (17,40,58,85,114):
                    c *= .71
                if night:
                    c *= min(1,max(.13,(j-48)/29))*max(.18,1-k*k)
                d.point((864+x,y+j),fill=dye((147,106,71) if night else (183,192,199),c))
    # The main entrance spans two bays. A single perspective covers both,
    # with the ceiling, fluted piers and their reflection under one canopy.
    # The outer windows have their own cooler, more reflective treatment.
    for night in (0,1):
        x = 352*night
        UV['foyerLit' if night else 'foyer'] = x+2,846,236,176
        UV['sideLit' if night else 'side'] = x+242,846,108,176
        def tone(day,warm):
            return warm if night else day
        slate = tone('#304355','#231e24')
        wall = tone('#91a1aa','#b69777')
        silver = tone('#bbc9ce','#d3b494')
        trim = tone('#6f8294','#725647')
        glow = tone('#ecede0','#ffe7bd')
        pane = Image.new('RGB',(240,176),slate)
        g = ImageDraw.Draw(pane)
        for y in range(176):
            g.line((0,y,239,y),fill=dye(tone((102,134,152),(55,48,49)),1.2-y/180))
        # Vanishing point close to eye height. The bottom transom is real
        # geometry outside the glass. Keep it clear of the painted lights.
        g.rectangle((0,76,239,144),fill=wall)
        g.polygon([(0,76),(239,76),(169,114),(71,114)],fill=trim)
        for y in (77,88,99,107):
            w = 120-(y-76)*2
            g.line((120-w,y,120+w,y),fill=slate)
            g.line((122-w,y+1,118+w,y+1),fill=silver)
        for x0 in (8,38,76,104,136,164,202,232):
            x1 = 120+round((x0-120)*.34)
            g.line((x0,76,x1,114),fill=glow,width=2)
            g.line((x0+1,76,x1+1,114),fill=wall)
        g.rectangle((72,115,167,144),fill=slate)
        for i in range(6):
            u=74+i*16
            g.rectangle((u,117,u+12,142),fill=trim)
            g.rectangle((u,117,u+12,123),fill=wall)
            g.line((u,116,u+12,116),fill=glow,width=2)
        for u,w,y in ((30,17,88),(74,9,107),(166,9,107),(210,17,88)):
            g.rectangle((u-w//2,y,u+w//2,144),fill=slate)
            for j in range(-w//2+2,w//2):
                k = (j+w//2)/w
                g.line((u+j,y,u+j,144),fill=dye(tone((173,179,177),(177,149,118)),
                                                    .58+.8*math.exp(-((k-.43)/.23)**2)))
            g.line((u-w//2,144,u+w//2,144),fill=glow)
        reflected = pane.crop((0,90,240,145)).transpose(Image.Transpose.FLIP_TOP_BOTTOM)
        reflected = Image.blend(reflected.resize((240,31)),Image.new('RGB',(240,31),trim),.53)
        pane.paste(reflected,(0,145))
        for u in range(-100,341,55):
            g.line((120+round((u-120)*.46),145,u,175),fill=trim)
        for i in range(8):
            u = 30*i
            g.line((u,0,u,75),fill=slate,width=2)
            g.line((u+2,0,u+2,75),fill=silver)
            g.rectangle((u+3,58,u+28,68),fill=trim)
            g.line((u+6,61,u+24,61),fill=wall)
        for y in (36,73):
            g.line((0,y,239,y),fill=slate,width=3)
            g.line((0,y+2,239,y+2),fill=silver)
        im.paste(pane,(x,846))
        x += 240
        d.rectangle((x,844,x+111,1023),fill=slate)
        for j in range(4):
            a=x+28*j
            d.rectangle((a+1,847,a+26,1019),fill=trim)
            d.rectangle((a+2,855,a+26,963),fill=slate)
            d.rectangle((a+2,957,a+26,978),fill=wall)
            d.line((a+2,901,a+26,901),fill=wall,width=2)
            d.line((a+2,937,a+26,937),fill=glow,width=2)
            d.line((a+2,941,a+26,941),fill=silver,width=1)
            d.line((a+3,960,a+3,998),fill=silver,width=2)
            d.line((a,951,a+27,951),fill=slate,width=2)
            d.line((a,1007,a+27,1007),fill=slate,width=2)
    # A little bounced light on the polished treads, strongest under the
    # lintel. UV1 covers the full flight once, without any dynamic lamps.
    UV['paving'] = 958,216,63,14
    UV['riser'] = 958,233,63,15
    UV['spill'] = 958,252,63,32
    for y in range(32):
        stone = '#aaa69e' if y<12 else '#cdc7b8' if y<16 else '#a29e93'
        d.line((958,216+y,1021,216+y),fill=stone)
        for i in range(64):
            k = (1-.78*y/31)*(.42+.58*math.sin(math.pi*i/63))
            d.point((958+i,252+y),fill=dye((135,102,74),k))
        for x in range(958,1022,8):
            d.point((x,216+y),fill='#666263')


def roof_tiles(d):
    # The landing deck in plan, ten texels per metre, with worn paint.
    UV['deck'] = 708,846,312,110
    d.rectangle((704,844,1023,981),fill='#8f908b')
    d.rectangle((704,844,1023,958),fill='#dcdcd6')
    for x in range(708,1020,30):
        for y in range(846,956,22):
            b = rng.randrange(-4,5)
            d.rectangle((x+1,y+1,x+29,y+21),fill=(205+b,206+b,202+b))
    for _ in range(26):
        x,y = rng.randrange(710,990),rng.randrange(848,950)
        d.line((x,y,x+rng.randrange(8,30),y),fill='#cfcfc9')
    d.rectangle((710,848,1017,953),outline='#d8a62c',width=2)
    cx,cy = 925,901
    d.ellipse((cx-50,cy-50,cx+50,cy+50),fill='#a9afab',outline='#fbfaf3',width=5)
    d.rounded_rectangle((cx-31,cy-31,cx+31,cy+31),9,outline='#f7f6ee',width=4)
    d.rectangle((cx-19,cy-19,cx+19,cy-14),fill='#f7f6ee')
    d.rectangle((cx-19,cy+14,cx+19,cy+19),fill='#f7f6ee')
    d.rectangle((cx-3,cy-19,cx+3,cy+19),fill='#f7f6ee')
    UV['dome'] = 707,986,314,34
    d.rectangle((704,983,1023,1023),fill='#101420')
    for x in range(706,1010,20):
        d.rectangle((x,988,x+17,1018),fill='#433432')
        d.rectangle((x,992,x+17,997),fill='#c5986e')
        d.line((x+3,995,x+12,995),fill='#ffe49f')
        d.line((x,1010,x+17,1010),fill='#805539')


# The deck ends on row 956 and the observation slot starts on row 986.
# Keep gutters on both sides and leave the tower's indexed palette intact.
def museum_tiles(sheet):
    colors = sheet.getpalette()

    @cache
    def nearest(rgb):
        return min(range(256),key=lambda i: sum((colors[3*i+j]-v)**2 for j,v in enumerate(rgb)))

    # Eight translucent flutes. Paint their curved highlights into the
    # sheet so they filter together at a distance, including the backlight.
    for x0,night,key in ((720,False,'frost'),(880,True,'frostLit')):
        UV[key] = x0,964.5,128,12
        for i in range(-4,132):
            x = ((i%16+.5)/16-.5)*1.375/.8
            z = math.sqrt(1-x*x)
            k = .50+.47*z+.11*x if night else .60+.35*z-.12*x
            if i%16==0:
                k *= .79
            for j in range(-2,15):
                v = max(0,min(12,j))/12
                shade = .84+.16*v if night else 1-.09*v
                tint = (113,110,106) if night else (236,245,248)
                sheet.putpixel((x0+i,964+j),nearest(dye(tint,k*shade)))


def atlas():
    """One 1024 PNG. 36 bays x 60 storeys, with a second UV for night."""
    im = Image.new('RGB',(1024,1024),'#423e40')
    d = ImageDraw.Draw(im)
    curtain_tiles(d)
    hardware_tiles(d)
    entrance_tiles(im,d)
    roof_tiles(d)
    # Retain small warning lights and the smooth warm stair falloff when
    # compressing the sheet to an indexed PNG. No additional GPU texture.
    palette = im.quantize(223,dither=Image.Dither.NONE)
    colors = palette.getpalette()[:223*3] + [255,59,35]
    for i in range(32):
        colors.extend(dye((135,102,74),i/31))
    palette.putpalette(colors)
    sheet = im.quantize(palette=palette,dither=Image.Dither.NONE)
    museum_tiles(sheet)
    return sheet


def face(layer,p,a,b,y,h,r,key,lit=None):
    layer.panel([p(a,y,r),p(b,y,r),p(b,y+h,r),p(a,y+h,r)],direction(p),key,lit=lit)


# Half depth of the straight upper shaft.
TOP = 12.6


def depth(y):
    return TOP + 3.4 * max(0,1-(y-8)/152)**1.35


def rect(xa,xb,y0,y1):
    return [(xa,y0),(xb,y0),(xb,y1),(xa,y1)]


def rect3(xa,xb,za,zb,y):
    return [(xa,y,zb),(xb,y,zb),(xb,y,za),(xa,y,za)]


def vertical(s,u,base,top,wide=.05,proud=.05):
    """Two angled returns catch the sun on every raised mullion."""
    for t in (-1,1):
        def edge(y,d):
            return (u+d*t*wide,y,s*(depth(y)+proud-d*(proud+.02)))
        METAL.panel([edge(base,0),edge(base,1),edge(top,1),edge(top,0)],(t,0,s),'rib')


# Half width and depth of the upright recess in both end walls.
SLOT,BACK = 5.2,1.4


def relief():
    """Raised mullions and transoms for the two floors above the lobby.
    Higher up the painted joints take over."""
    for s in (-1,1):
        for i in range(1,36):
            vertical(s,-26+52*i/36,8,16)
    for y in (12,16):
        low,top = y-.09,y+.03
        q = depth(y)
        for s in (-1,1):
            z = s*(q+.07)
            METAL.panel([(-25.7,low,z),(25.7,low,z),(25.7,top,z),(-25.7,top,z)],(0,0,s),'sill')
            METAL.panel([(-25.7,low,z),(25.7,low,z),(25.7,low,s*(q-.04)),(-25.7,low,s*(q-.04))],
                        (0,-1,0),'soffit')


def main_glazing():
    # Split the glass, side grilles and observation slot along their real
    # edges. Stacked planes flicker at the river viewing distance.
    service = (36,40,80,84,152,156)
    levels = {8+i*16 for i in range(15)} | {235.2,249.2}
    levels = sorted(levels | set(service) | {y+2 for y in service})
    for s in (-1,1):
        def curtain(a,b,y,h):
            points = [(a*s,y,s*depth(y)),(b*s,y,s*depth(y)),
                      (b*s,h,s*depth(h)),(a*s,h,s*depth(h))]
            u,r = .5+a/52,.5+b/52
            v,w = (y-8)/240,min(1,(h-8)/240)
            GLASS.panel(points,(0,0,s),'glass',rect(u,r,v,w),'office',
                        rect(u,r,v,w) if s>0 else rect(1-u,1-r,v,w))

        def wide(y,h):
            for i in range(4):
                curtain(-26+13*i,-13+13*i,y,h)

        for y,h in zip(levels,levels[1:]):
            if y<232:
                wide(y,h)
            # The ends curve away from a deep upright bronze spine.
            for t in (-1,1):
                def section(k):
                    return [(s*26,k,t*SLOT),(s*26,k,t*depth(k))]
                pts = section(y)+section(h)[::-1]
                if y in service or y==232:
                    STONE.panel(pts,(s,0,0),'slate' if y==232 else 'grille')
                    continue
                start = (.0 if s>0 else .5)+(.25 if t>0 else .0)
                finish = start+8/36
                v,w = (y-8)/240,min(1,(h-8)/240)
                GLASS.panel(pts,(s,0,0),'glass',rect(start,finish,v,w),'office',
                            rect(1-start,1-finish,v,w))

        for y,h in ((235.2,238.5),(240.5,249.2)):
            wide(y,h)
        curtain(-26,-20.5,238.5,240.5)
        curtain(20.5,26,238.5,240.5)
        p = frame(0,s*TOP,0 if s>0 else math.pi)
        face(METAL,p,-26,26,232,3.2,0,'slate')
        face(ENTRY,p,-20.5,20.5,238.5,2,-.24,'dome')
        for t in (-1,1):
            x = t*20.5
            y = 239.5-t
            METAL.panel([p(-20.5,y),p(20.5,y),p(20.5,y,-.24),p(-20.5,y,-.24)],
                        (0,t,0),'dark')
            METAL.panel([p(x,238.5),p(x,240.5),p(x,240.5,-.24),p(x,238.5,-.24)],
                        (-t*s,0,0),'dark')

        p = frame(26*s,0,math.pi*.5*s)
        # The end wall is two glazed leaves with a broad glazed recess in
        # between. A second, narrow service groove runs up its middle.
        face(STONE,p,-1.3,1.3,8,241.2,-BACK-.8,'core')
        face(METAL,p,-SLOT,SLOT,246.2,3,-.42,'finShade')
        METAL.panel([p(-SLOT,246.2,-.42),p(SLOT,246.2,-.42),p(SLOT,246.2,-2.2),p(-SLOT,246.2,-2.2)],
                    (0,-1,0),'soffit')
        for t in (-1,1):
            start = .25+.3*(s>0)+.12*(t>0)
            for y,h in ((8,128),(128,248)):
                v,w = (y-8)/240,(h-8)/240
                for m,n,key,c in ((1.3,2.9,'glass',1),(2.9,SLOT,'blue',2)):
                    GLASS.panel([p(t*m,y,-BACK),p(t*n,y,-BACK),p(t*n,h,-BACK),p(t*m,h,-BACK)],
                                direction(p),key,rect(start,start+c/36,v,w) if c==1 else rect(0,1,v,w),
                                'office',rect(start,start+c/36,v,w))
            # Bright metal lines on the lips, dark returns inside them.
            METAL.panel([p(t*SLOT,8,.05),p(t*SLOT,8,-BACK),p(t*SLOT,249.2,-BACK),p(t*SLOT,249.2,.05)],
                        (0,0,-t),'finShade')
            face(METAL,p,t*(SLOT+.1)-.1,t*(SLOT+.1)+.1,8,249.2,.06,'fin')
            METAL.panel([p(t*1.3,8,-BACK),p(t*1.3,8,-BACK-.8),p(t*1.3,249.2,-BACK-.8),
                         p(t*1.3,249.2,-BACK)],(0,0,-t),'frame')
            face(METAL,p,t*2.9-.09,t*2.9+.09,8,246.2,-BACK+.06,'finShade')
            # Small red markers sit on the outer corners in the night
            # views at five elevations.
            for y in (30,75,120,165,210):
                z = t*depth(y)
                ENTRY.panel([(s*26.01,y,z-t*.22),(s*25.79,y,z+t*.16),
                             (s*25.79,y+.28,z+t*.16),(s*26.01,y+.28,z-t*.22)],
                            (s,0,t),'lamp')

        STONE.panel([p(-SLOT,8,-2.3),p(SLOT,8,-2.3),p(SLOT,TROUGH,-2.3),p(-SLOT,TROUGH,-2.3)],
                    (-s,0,0),'black')
    # The renderer excludes emissive glazing from shadow maps. Keep the
    # opaque shell inward facing so the depth buffer sees the opposite
    # wall instead of a second, nearly coplanar surface behind the glass.
    # It uses the storeys of the glass, so that it stays inside the flare.
    shell = [8,24,40,56,72,88,104,120,136,160,TROUGH-.1]
    for y,h in zip(shell,shell[1:]):
        for s in (-1,1):
            # A folded dark bronze cover closes each corner of the tower. Both
            # edges touch the glass, or the shell shows as black flecks.
            for t in (-1,1):
                def corner(k,m):
                    e = depth(k)
                    return ((s*25.66,k,t*(e+.01)),(s*26.1,k,t*(e+.1)),(s*26.01,k,t*(e-.62)))[m]
                METAL.panel([corner(y,0),corner(y,1),corner(h,1),corner(h,0)],(0,0,t),'finShade')
                METAL.panel([corner(y,1),corner(y,2),corner(h,2),corner(h,1)],(s,0,0),'corner')
                def edge(k):
                    return [(s*25.2,k,t*SLOT),(s*25.2,k,t*(depth(k)-2.6))]
                STONE.panel(edge(y)+edge(h)[::-1],(-s,0,0),'black')
                # Cut the corner. A wall meeting the glass there would
                # fight with it for depth along the outline of the tower.
                def cut(k):
                    return [(s*25.2,k,t*(depth(k)-2.6)),(s*23.4,k,t*(depth(k)-.6))]
                STONE.panel(cut(y)+cut(h)[::-1],(-s,0,-t),'black')
            def span(k):
                return [(-23.4,k,s*(depth(k)-.6)),(23.4,k,s*(depth(k)-.6))]
            STONE.panel(span(y)+span(h)[::-1],(0,0,-s),'black')


def steps(s,count,first):
    """Two landings fitted to the local game terrain. Keep the original
    collision footprint, the forecourt on the east and the west passage."""
    p = frame(0,s*16.48,0 if s>0 else math.pi)
    for j in range(count):
        r = -.3*j
        top = first+.16*j
        low = top-.16 if j else -3
        back = r-.30 if j<count-1 else -2.43
        def span(h,z):
            return [p(-6.45,h,z),p(6.45,h,z)]
        ENTRY.panel(span(low,r)+span(top,r)[::-1],direction(p),'riser',lit='spill',
                    uv2=rect(0,1,j/(count+1),(j+1)/(count+1)))
        face(METAL,p,-6.43,6.43,top-.04,.032,r+.009,'copper')
        ENTRY.panel(span(top,r)+span(top,back)[::-1],UP,'paving',lit='spill',
                    uv2=rect(0,1,j/count,(j+1)/count))
        for t in (-1,1):
            x = t*6.45
            STONE.panel([p(x,low,r),p(x,top,r),p(x,top,-2.43),p(x,low,-2.43)],(t*s,0,0),'stone')
    if count<3:
        return
    for j in (0,count//2,count-1):
        r = -.15-.30*j
        y = first+.16*j
        face(METAL,p,-.042,.042,y,.98,r,'bronze')
        for t in (-1,1):
            METAL.panel([p(t*.042,y,r),p(t*.042,y,r-.08),p(t*.042,y+.98,r-.08),
                         p(t*.042,y+.98,r)],(t*s,0,0),'bronze')
    # Rails follow the nosing line up to the level landing.
    def rail(x,i,h):
        return p(x,first+.16*i+h,-.15-.3*i)
    n = count-1
    for u in (-.045,.045):
        METAL.panel([rail(u,0,.93),rail(u,n,.93),rail(u,n,1.03),rail(u,0,1.03)],
                    (1 if u>0 else -1,0,0),'gold')
    METAL.panel([rail(-.045,0,1.03),rail(-.045,n,1.03),rail(.045,n,1.03),rail(.045,0,1.03)],
                UP,'gold')


def lobby():
    # Both doorways are recessed into the base. Keep the side buildings,
    # the 2.5 m passage on the north-west and the existing corner awning.
    STONE.box(0,-6,0,53.94,6.35,28.02,'stone')
    for s in (-1,1):
        for t in (-1,1):
            STONE.box(16.71*t,-6,15.24*s,20.52,6.35,2.46,'stone')
        for p,n,step in [(frame(0,16.5*s,0 if s>0 else math.pi),9,3),
                         (frame(27*s,0,s*math.pi*.5),5,3.3)]:
            for j in range(-n,n):
                if n==9 and -2<=j<2:
                    continue
                a = 6.45 if n==9 and j==2 else j*step
                b = -6.45 if n==9 and j==-3 else (j+1)*step
                face(STONE,p,a,b,-6,6.35,0,'granite')
    steps(-1,2,.28)
    steps(1,8,-.08)
    STONE.box(0,.35,0,51.32,7.56,27.95,'black')
    METAL.box(0,7.65,0,52.2,.35,32.2,'bronze')
    for s in (-1,1):
        p = frame(0,s*15.4,0 if s>0 else math.pi)
        threshold = .44 if s<0 else 1.04
        inset = -1.26
        face(ENTRY,p,-6.45,6.45,threshold,7.73-threshold,inset,'foyer','foyerLit')
        face(METAL,p,-6.45,6.45,4.12,.18,inset+.08,'silver')
        for i in (-4,-3,-2,1,2,3):
            face(ENTRY,p,i*6.45,(i+1)*6.45,.35,7.38,0,'side','sideLit')
            face(METAL,p,i*6.45,(i+1)*6.45,4.12,.18,.08,'copper')
        # Stone clad piers carry the flared wall. The shop glass sits half
        # a metre behind them, in a real reveal under the lintel.
        for i in (-4,-3,-2,2,3,4):
            x = i*6.45-(.32 if i==4 else -.32 if i==-4 else 0)
            METAL.panel([p(x-.44,.35,.02),p(x-.32,.35,.5),p(x-.32,7.65,.5),p(x-.44,7.65,.02)],
                        (-s,0,0),'finShade')
            METAL.panel([p(x+.44,.35,.02),p(x+.32,.35,.5),p(x+.32,7.65,.5),p(x+.44,7.65,.02)],
                        (s,0,0),'finShade')
            for y,h in ((.35,1.1),(1.49,2.6),(4.13,3.5)):
                face(STONE,p,x-.32,x+.32,y,h,.5,'stone')
            face(METAL,p,x-.32,x+.32,1.45,.04,.49,'frame')
            face(METAL,p,x-.32,x+.32,4.09,.04,.49,'frame')
        for t in (-1,1):
            # Low stone stall riser and head rail of the shop windows.
            METAL.box(t*16.1,.35,.17,18.9,.42,.3,'stone',p,ends=True)
            METAL.box(t*16.1,7.1,.14,18.9,.5,.24,'frame',p,ends=True)
        for i in range(-8,9):
            x = i*3.225
            z = inset+.12 if abs(i)<2 else .11
            for t,col in ((-1,'bronze'),(1,'gold')):
                METAL.panel([p(x,.35,z+.12),p(x+t*.1,.35,z-.12),
                             p(x+t*.1,7.65,z-.12),p(x,7.65,z+.12)],direction(p),col)
        for t in (-1,1):
            # The inner face of each reveal catches the hall. Backs,
            # tops and feet are concealed by the glass, lintel and slab.
            face(METAL,p,6.45*t-.16,6.45*t+.16,.35,7.3,.255,'silver')
            for sign in (-1,1):
                x = (6.45+sign*.16)*t
                wall = [p(x,.35,inset-.055),p(x,.35,.255),p(x,7.65,.255),p(x,7.65,inset-.055)]
                if sign<0:
                    ENTRY.panel(wall,(-t*s,0,0),'pier',lit='pierLit')
                else:
                    METAL.panel(wall,(t*s,0,0),'silver')
            # Brushed piers with a bright chamfer and a deep central slot.
            for u,col in ((6.24,'silver'),(6.32,'bronze'),(6.4,'gold')):
                x = t*u
                face(METAL,p,x-.04,x+.04,.35,7.27,.31,col)
            post = t*5.91
            foot = .24 if s<0 else -.11
            METAL.box(post,foot,.37,.25,4.64-foot,.26,'steel',p)
            face(METAL,p,post-.106,post+.106,foot,4.27-foot,.51,'silver')
            face(METAL,p,post-.076,post+.076,foot,4.27-foot,.52,'frame')
            METAL.box(post,4.16,-.1,.35,.2,1.97,'gold',p)
            # Paired leaves with stiles, kick plates and long pull handles.
            for x in (.12,1.56,1.66,3.10,3.36,4.80,4.90,6.22):
                face(METAL,p,t*x-.05,t*x+.05,threshold,2.62,inset+.16,'bronze')
            for a,b in ((.12,1.56),(1.66,3.10),(3.36,4.80),(4.90,6.22)):
                q0,q1 = min(t*a,t*b),max(t*a,t*b)
                face(METAL,p,q0,q1,threshold,.26,inset+.15,'steel')
                face(METAL,p,q0,q1,threshold+2.52,.1,inset+.15,'bronze')
            for x in (1.42,1.80,4.66,5.04):
                METAL.box(t*x,threshold+.75,inset+.26,.045,1.05,.07,'gold',p,ends=False)
        METAL.box(0,4.28,(1+inset)*.5,15.32,.5,1.07-inset,'steel',p)
        ENTRY.panel([p(-6.25,4.27,.975),p(6.25,4.27,.975),p(6.25,4.27,inset),p(-6.25,4.27,inset)],
                    (0,-1,0),'riser',lit='spill',uv2=rect(0,1,.04,.63))
        face(METAL,p,-7.68,7.68,4.31,.37,1.05,'frame')
        face(METAL,p,-7.69,7.69,4.685,.083,1.062,'silver')
        face(ENTRY,p,-7.47,7.47,4.325,.046,1.071,'lining')
        ENTRY.box(0,4.24,.62,14.56,.06,.12,'lining',p)
        ENTRY.panel([p(-5.9,4.24,-.75),p(5.9,4.24,-.75),p(5.9,4.24,-.66),p(-5.9,4.24,-.66)],
                    (0,-1,0),'lining')
        q = frame(s*25.8,0,s*math.pi*.5)
        for i in range(-3,3):
            face(ENTRY,q,i*5.13,(i+1)*5.13,.35,7.38,0,'side','sideLit')
            face(METAL,q,5.13*i-.10,5.13*i+.10,.35,7.38,.06,'copper')
        face(METAL,q,-15.4,15.4,4.12,.18,.11,'gold')


TROUGH = 246.4
DECK = (-20,11.2,-4.4,6.6)


def machine(x,z,w,d,h,side='grille',top='pipe',y=TROUGH):
    """Louvred plant box without its hidden underside."""
    for t in (-1,1):
        face(STONE,frame(x,z+t*d/2,0 if t>0 else math.pi),-w/2,w/2,y,h,0,side)
        face(STONE,frame(x+t*w/2,z,t*math.pi/2),-d/2,d/2,y,h,0,side)
    STONE.panel([(x-w/2,y+h,z-d/2),(x-w/2,y+h,z+d/2),(x+w/2,y+h,z+d/2),(x+w/2,y+h,z-d/2)],UP,top)


def roof():
    # Parapet with a real thickness around a sunken plant level.
    for s in (-1,1):
        for p,half,q in ((frame(0,(TOP+.1)*s,0 if s>0 else math.pi),26.1,25.55),
                         (frame(26.1*s,0,s*math.pi*.5),TOP+.1,TOP-.45)):
            face(METAL,p,-half,half,249.2,.4,0,'fin')
            STONE.panel([p(-half,249.6),p(half,249.6),p(q,249.6,-.55),p(-q,249.6,-.55)],UP,'wall')
            STONE.panel([p(-q,TROUGH,-.55),p(q,TROUGH,-.55),p(q,249.6,-.55),p(-q,249.6,-.55)],
                        direction(p)*-1,'wall')
    STONE.panel(rect3(-25.55,25.55,.45-TOP,TOP-.45,TROUGH),UP,'roofing')

    # Landing deck on a louvred plant room, slab edge proud all round.
    a,b,c,e = DECK
    STONE.panel(rect3(a,b,c,e,249.6),UP,'deck')
    for p,lo,hi in ((frame(0,e,0),a,b),(frame(0,c,math.pi),-b,-a),
                    (frame(b,0,math.pi/2),-e,-c),(frame(a,0,-math.pi/2),c,e)):
        face(STONE,p,lo,hi,249.18,.42,0,'wall')
        STONE.panel([p(lo,249.18,0),p(hi,249.18,0),p(hi,249.18,-.9),p(lo,249.18,-.9)],
                    (0,-1,0),'steel')
        n = max(1,round((hi-lo)/3.9))
        for i in range(n):
            u,v = lo+.9+(hi-lo-1.8)*i/n,lo+.9+(hi-lo-1.8)*(i+1)/n
            face(STONE,p,u,v,TROUGH,2.78,-.9,'grille')
            METAL.panel([p(u-.09,249.2,-.05),p(u+.09,249.2,-.05),p(u+.09,247.3,-.86),p(u-.09,247.3,-.86)],
                        direction(p),'steel')

    # North-west trough: pipe runs, a tank and the stair up to the deck.
    for z,y in ((-11.1,247.0),(-10.55,247.0),(-10,247.25)):
        METAL.box(-2.5,y,z,42,.3,.32,'pipe',ends=True)
    for x in (-22,-15,-8,-1,6,13):
        METAL.box(x,TROUGH,-10.55,.16,.6,1.7,'steel')
    machine(-23.4,-9,3,4.6,2.6,'wall')
    for j in range(8):
        y = TROUGH+.4*(j+1)
        METAL.panel([(1.2+.42*j,y,-6.5),(1.2+.42*j,y,-5.2),(1.66+.42*j,y,-5.2),(1.66+.42*j,y,-6.5)],UP,'pipe')
        METAL.panel([(1.2+.42*j,y-.4,-6.5),(1.2+.42*j,y-.4,-5.2),(1.2+.42*j,y,-5.2),(1.2+.42*j,y,-6.5)],
                    (-1,0,0),'steel')
    STONE.panel(rect3(4.56,6.6,-6.5,-4.4,249.6),UP,'pipe')
    machine(5.4,-8.2,3.6,3,3.1,'wall','wall')

    # South-east trough: cooling units in line, trunking and header pipe.
    for x in (-20.4,-15.4,-10.4,-5.4,2,7,12):
        machine(x,9.1,4,2,2.45,'grille','fans')
    machine(17.2,9,3.6,3.4,2.9,'wall')
    METAL.box(-3.2,TROUGH,11.2,43,.55,.6,'duct')
    for x in (-17.9,-7.9,-1.7,9.5):
        METAL.box(x,TROUGH,9.1,.5,1.5,1.2,'pipe')

    # East bay beside the mast, with cabins and duct bends.
    machine(14.4,-2.2,3.4,4,2.9,'duct','fans')
    machine(14.4,3,3,3.2,2.2,'wall')
    machine(17.3,-8,5.2,3,2.6,'grille','fans')
    machine(21,0,3.3,3.3,3.2,'wall','wall')

    # Solid head over each recess carries the cradle rails.
    for s in (-1,1):
        machine(s*24.4,0,2.3,10.9,3.2,'wall','wall')

    # Window cradles parked over the recess at either end.
    for s in (-1,1):
        for z in (-1.7,1.7):
            METAL.box(s*26.2,250.35,z,5.6,.26,.24,'pipe')
            METAL.box(s*24,249.6,z,.26,.8,.26,'steel')
            METAL.box(s*25.85,249.6,z,.3,.8,.3,'steel')
            METAL.box(s*28.3,248.1,z,.05,2.3,.05,'dark')
        METAL.box(s*28.9,250.35,0,.22,.26,3.64,'pipe')
        METAL.box(s*28.3,247.1,0,.9,1.05,4.2,'yellow')

    # Four open faces of the mast. The last sections taper to a whip.
    for i in range(8):
        y,h = 249.6+2.7*i,2.7
        r = 1.4-i*.15
        color = 'red' if i%2 else 'white'
        for j in range(4):
            p = frame(21,0,math.pi*j/2)
            def node(u,v):
                a = r-.15*v
                return p(u*a,y+h*v,a)
            for t in (-1,1):
                METAL.panel([node(t,0),node(t*.83,0),node(t*.83,1),node(t,1)],direction(p),color)
                METAL.panel([node(t*.83,.03),node(t*.63,.03),node(-t*.83,.97),node(-t*.63,.97)],
                            direction(p),color)
            face(METAL,p,-r,r,y,.12,r+.01,color)
        if i in (1,3,5):
            METAL.box(21,y-.11,0,2.65*r,.18,2.65*r,'steel')
    METAL.box(21,271.2,0,.23,2.4,.23,'dark')
    ENTRY.box(21,273.6,0,.4,.4,.4,'lamp')


# The long annex beyond the south-west end, in the same turned frame.
ANNEX = (-64,-33.5,-77,66)


def museum_skin(p,half,panes,west,roof,wall):
    """Street frontage and short returns of the renovated annex.
    See Wilmotte's Centre Pompidou Hanwha project and Facade Insight,
    article 173713620. 104 nominal 1.375 m panels fit the game's 143 m.
    The two returns, end profiles and the rear elevation are estimates."""
    # Allow for 5.46 m and 6.346 m courses under the two edge flashings.
    trim = (wall-7.4-5.46-6.346)/2
    face(METAL,p,-half,half,7.4,trim,.196,'silver')
    face(METAL,p,-half,half,wall-trim,trim,.196,'silver')
    # Opaque return for the shadow pass. Keep the existing roof and the
    # shop windows beneath, including the soffit of the overhang.
    STONE.panel([p(-half,7.4,-.5),p(half,7.4,-.5),p(half,roof,-.5),p(-half,roof,-.5)],
                -direction(p),'wall')
    pitch = 2*half/panes
    radius = .8
    edge = math.sqrt(radius**2-(pitch*.5)**2)

    def section(q):
        x = -half+pitch*q
        t = q%1
        r = .18+edge-math.sqrt(radius**2-((t-.5)*pitch)**2)
        return [p(x,7.4,r),p(x,wall,r)]

    # Use real concave sections around the two street corners and the
    # middle of the long frontage. The same texture continues between them.
    if panes==104:
        detail = {0,1,50,51,52,53,102,103}
    else:
        detail = {0,1} if west else {panes-2,panes-1}
    i = 0
    while i<panes:
        if i in detail:
            cuts = [j/4 for j in range(5)]
            n = 1
        else:
            end = min((j for j in detail if j>i),default=panes)
            n = min(8,end-i)
            cuts = [0,n]
        for left,right in zip(cuts,cuts[1:]):
            lo,hi = section(i+left)
            base,top = section(i+right)
            ENTRY.panel([lo,base,top,hi],direction(p),'frost',rect(left/8,right/8,0,1),'frostLit')
        i += n


def link_canopy(edge):
    # The annex windows sit 40 cm behind their wall and the tower glass
    # is at -25.8 m. Seat both ends behind the panes, clear of the path.
    a,b = edge-.46,-25.74
    STONE.box((a+b)*.5,6.6,0,b-a,.4,9,'white')
    for z in (-4.36,-1.45,1.45,4.36):
        def fold(layer,z0,h0,z1,h1,key):
            layer.panel([(a,h0,z+z0),(b,h0,z+z0),(b,h1,z+z1),(a,h1,z+z1)],
                        (0,z0-z1,h1-h0),key)
        # Metal edge, chamfered reflector and a thin recessed diffuser.
        fold(METAL,-.14,6.6,-.14,6.36,'gold' if z<0 else 'bronze')
        fold(METAL,-.14,6.36,-.04,6.42,'silver')
        fold(ENTRY,-.04,6.42,.04,6.42,'lining')
        fold(METAL,.04,6.42,.14,6.36,'silver')
        fold(METAL,.14,6.36,.14,6.6,'gold' if z>0 else 'bronze')


def annex():
    a,b,c,e = ANNEX
    mid,cen = (a+b)/2,(c+e)/2
    roof,wall = 18.4,19.3
    for x,z,turn,half,n in ((b,cen,math.pi/2,(e-c)/2,12),(a,cen,-math.pi/2,(e-c)/2,12),
                            (mid,e,0,(b-a)/2,3),(mid,c,math.pi,(b-a)/2,3)):
        p = frame(x,z,turn)
        side = Vector(p(1,0,0))-Vector(p(0,0,0))
        face(STONE,p,-half,half,-4,7.4,0,'stone')
        rear = x==b
        if rear:
            for y,h in ((7.4,1.6),(11.4,2.0),(15.6,wall-15.6)):
                face(STONE,p,-half,half,y,h,0,'wall')
        else:
            museum_skin(p,half,104 if x==a else 22,x==a or z==e,roof,wall)
        # Retain all three ribbon windows along the passage to the tower.
        bands = ((3.4,7.4),(9,11.4),(13.4,15.6)) if rear else ((3.4,7.4),)
        for y,h in bands:
            for i in range(n):
                u,v = -half+2*half*i/n,-half+2*half*(i+1)/n
                k = (i*5%28)/36
                GLASS.panel([p(u,y,-.4),p(v,y,-.4),p(v,h,-.4),p(u,h,-.4)],direction(p),'blue',
                            rect(0,1,.2,.2+(h-y)/240),'office',rect(k,k+8/36,.45,.45+4/240))
            for k,t in ((y,1),(h,-1)):
                outer = .18 if not rear and t<0 else 0
                STONE.panel([p(-half,k,outer),p(half,k,outer),p(half,k,-.4),p(-half,k,-.4)],(0,t,0),'steel')
        head = wall if rear else 7.4
        for i in range(n+1):
            u = -half+2*half*i/n
            u += .45 if i==0 else -.45 if i==n else 0
            face(STONE,p,u-.45,u+.45,3.4,head-3.4,.18,'wall')
            for t in (-1,1):
                STONE.panel([p(u+t*.45,3.4,.18),p(u+t*.45,3.4,-.4),p(u+t*.45,head,-.4),p(u+t*.45,head,.18)],
                            side*t,'wall')
        STONE.panel([p(-half,wall,.18),p(half,wall,.18),p(half,wall,-.5),p(-half,wall,-.5)],UP,'wall')
        STONE.panel([p(-half,roof,-.5),p(half,roof,-.5),p(half,wall,-.5),p(-half,wall,-.5)],
                    direction(p)*-1,'wall')
    # Fold the cladding across the four 18 cm offsets. Otherwise the
    # tower shows through the corners when viewed from across the road.
    for x,s in ((a,-1),(b,1)):
        for z,t in ((c,-1),(e,1)):
            METAL.panel([(x+s*.18,3.4,z),(x,3.4,z+t*.18),
                         (x,wall,z+t*.18),(x+s*.18,wall,z)],(s,0,t),'silver')
    # Dark plant yard on the north-west, pale membrane on the south-east.
    STONE.panel(rect3(a+.5,b-.5,c+.5,-6,roof),UP,'roofing')
    STONE.panel(rect3(a+.5,b-.5,-6,e-.5,roof),UP,'wall')
    for x,z,w,d,h in ((-57,-66,6,8,2.6),(-46,-68,9,5,2.2),(-56,-50,8,6,3),(-45,-52,5,9,2.4),
                      (-57,-32,5,10,2.4),(-46,-33,8,6,2.8),(-54,-15,9,5,2.2)):
        machine(x,z,w,d,h,'grille','fans' if w>d else 'pipe',roof)
    # Glazed gallery along the edge that faces the tower.
    lo,hi = b-4.3,b-.8
    GLASS.panel([(lo,roof+2,-4),(lo,roof+2,e-2),(hi,roof+.5,e-2),(hi,roof+.5,-4)],(1,2,0),'blue',
                rect(0,1,.2,.9),'office',rect(0,1,.45,.45+4/240))
    STONE.panel([(lo,roof,-4),(lo,roof,e-2),(lo,roof+2,e-2),(lo,roof+2,-4)],(-1,0,0),'wall')
    STONE.panel([(hi,roof,-4),(hi,roof,e-2),(hi,roof+.5,e-2),(hi,roof+.5,-4)],(1,0,0),'wall')
    for z,t in ((-4,-1),(e-2,1)):
        STONE.panel([(lo,roof,z),(hi,roof,z),(hi,roof+.5,z),(lo,roof+2,z)],(0,0,t),'wall')
    for i in range(12):
        z = -3.7+(e-2-.3+3.7)*i/11
        STONE.panel([(lo,roof+2.05,z-.3),(lo,roof+2.05,z+.3),(hi,roof+.55,z+.3),(hi,roof+.55,z-.3)],(1,2,0),'white')
    for i in range(6):
        machine(-41.5,14+5*i,3.2,2.6,1.3,'violet','violet',roof)
    machine(-55,40,10,14,2.6,'wall','wall',roof)
    link_canopy(b)


# Eight bit normals, float positions and texture coordinates on fine grids,
# meshopt streams without filters (the watermark tool rewrites them in place).
PACK = '''
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS,EXTMeshoptCompression} from '@gltf-transform/extensions';
import {quantize,reorder} from '@gltf-transform/functions';
import {MeshoptEncoder} from 'meshoptimizer';
await MeshoptEncoder.ready;
const [from,to] = process.argv.slice(-2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({'meshopt.encoder':MeshoptEncoder});
const doc = await io.read(from);
const snap = (a,n,keep=[]) => {
  const v = a.getArray();
  for (let i=0;i<v.length;i++)
    if (!keep.some(k => Math.abs(v[i]-k)<1e-3)) v[i] = Math.round(v[i]*n)/n;
};
for (const mesh of doc.getRoot().listMeshes()) for (const p of mesh.listPrimitives())
  for (const key of p.listSemantics())
    if (key==='POSITION') snap(p.getAttribute(key),512,[249.6]);
    else if (key.startsWith('TEXCOORD')) snap(p.getAttribute(key),8192);
await doc.transform(quantize({pattern:/^(NORMAL|COLOR_0)$/,quantizeNormal:8,quantizeColor:8}),
                    reorder({encoder:MeshoptEncoder,target:'size'}));
doc.createExtension(EXTMeshoptCompression).setRequired(true)
  .setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.QUANTIZE});
await io.write(to,doc);
'''


def shade(mesh):
    """Broad tones on the glass: a darker, browner foot where the coating
    mirrors the town, a paler crown, and soft bands several storeys high."""
    layer = mesh.color_attributes.new('Color','FLOAT_COLOR','POINT')
    for vert,out in zip(mesh.vertices,layer.data):
        x,z,y = vert.co.x,-vert.co.y,vert.co.z
        if x<-30 or y<8:
            out.color = (1,1,1,1)
            continue
        v = (y-8)/241
        k = .80+.15*min(1,v*2.4)+.022*math.sin(y*.105+.6)+.025*math.sin(x*.085+(1.2 if z>0 else 3.4)-v)
        out.color = (min(1,k*1.02),min(1,k*(.955+.045*v)),min(1,k*(.88+.12*v)),1)
    mesh.color_attributes.active_color = layer


def export(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    with tempfile.TemporaryDirectory() as tmp:
        tex = Path(tmp)/'coated-glass.png'
        atlas().save(tex,optimize=True)
        image = bpy.data.images.load(str(tex))
        lobby()
        main_glazing()
        relief()
        roof()
        annex()
        for layer in (METAL,STONE,GLASS,ENTRY):
            print(layer.name,len(layer.faces)*2,'triangles')
            layer.build(image)
        # A broad reflected sky on the coated pane. Bend shading normals
        # skywards as a lighting approximation. Keep the vertical ribs,
        # collisions, sill positions and the physical profile untouched.
        mesh = bpy.data.objects[GLASS.name].data
        shade(mesh)
        normals = []
        for poly in mesh.polygons:
            n = poly.normal.copy()
            for i in poly.vertices:
                point = mesh.vertices[i].co
                normal = n.copy()
                if n.y > .9:
                    # The cool river elevation needs a little returned sky
                    # light when the sun is low behind the building. Keep it
                    # small: the coating is glossy now and would glare.
                    normal.z += .22 + .12*point.z/250
                    normal.x += .004*point.x
                else:
                    normal.z += .14 + .16*point.z/250
                normal.normalize()
                normals.append(normal)
        mesh.normals_split_custom_set(normals)
        # The collision and the far model already carry this bearing. Bake it
        # once here. The engine receives a world-aligned GLB with no meta.ry.
        for obj in bpy.context.scene.objects:
            obj.rotation_euler.z = TURN
        model = Path(tmp)/'model.glb'
        bpy.ops.export_scene.gltf(filepath=str(model),export_format='GLB',export_yup=True,
                                  export_vertex_color='ACTIVE',
                                  export_animations=False,export_cameras=False,export_lights=False)
        # The roof, skirt and mast heights must survive together. A single
        # integer position grid across 280 m rounds the 249.6 m deck height.
        # Keep float positions, snapped to 2 mm so they pack well.
        flat = Path(tmp)/'flat.glb'
        subprocess.run(['node_modules/.bin/gltfpack','-i',model,'-o',flat,'-km','-noq'],check=True)
        subprocess.run(['node','--input-type=module','-e',PACK,flat,Path(out).resolve()],check=True)


if __name__=='__main__':
    export(sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else OUT)
