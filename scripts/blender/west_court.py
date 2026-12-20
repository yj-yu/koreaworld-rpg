"""Hapjeong, Seoul. Mecenatpolis Sunken Plaza, with its summer umbrella installation.

blender -b -t 1 --python-exit-code 1 -P scripts/blender/west_court.py -- out/court.glb
node scripts/compress-heroes.mjs out/court.glb

Elevation at plaza level follows the game terrain, not an excavation.
OSM 306812803 and the circular roof in c_-12_3/138 define the site. The old
extrusion closed off three pedestrian approaches. A curved west shop remains
in the chunk. All pillars are clear of the mapped walking routes.
GS E&C night photograph, 2012 project, accessed 2026-12-16:
https://www.gsenc.com/Business/ResultView.aspx?CompositionNo=575
https://www.gsenc.com/FileUpload/Business_New/0112XI_Skd1Arr3.jpg
JERDE, Mecenatpolis. Photos 3, 4 and gallery, accessed 2026-12-16:
https://www.jerde.com/projects/7849/mecenatpolis
The two galleries, frosted parapets, suspended parasols, sweep of the
limestone wall, radiating inlay and glowing upper ring follow the photographs.
The exact sections, finishes, bay spacing and seasonal rig are estimates.
Geometry and atlases are original. Noto Sans CJK Bold (SIL OFL 1.1).
"""
import json
from math import cos, sin, pi, radians, sqrt, tau
from pathlib import Path
from random import Random
import sys
import tempfile

import bpy
from mathutils import Vector
from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, str(Path.cwd() / 'scripts/blender'))
from station_coex import Layer, UV, SIZE, FONT, UP

STONE = Layer('Travertine and porcelain', .64, .04, .24)
STEEL = Layer('Steel and bronze', .32, .42)
LIGHT = Layer('Etched glass and shop lighting', .23, .14, 1.35)
SILK = Layer('Silk canopies', .48, .015, .66)
PALETTE = [(247, 48, 116), (250, 102, 24), (250, 202, 14), (0, 156, 94),
           (139, 202, 41), (9, 158, 188), (218, 33, 60)]
FLOOR = .28
PIERS = (8, 74, 110, 228, 282, 317, 345)
PILLAR_RADIUS = .47
PILLAR_RING = 14.64


def tint(rgb, f):
    return tuple(max(0, min(int(x*f), 255)) for x in rgb)


def atlas():
    """One texture. UV1 addresses independent dusk lighting on the same sheet."""
    img = Image.new('RGB', (SIZE, SIZE), '#383e40')
    rng = Random(716)
    font = lambda n: ImageFont.truetype(FONT, n, index=1)

    def cell(key, rect):
        x, y, w, h = rect
        canvas = Image.new('RGB', (w, h))
        UV[key] = (x+1, y+1, w-2, h-2)
        def put():
            # Bleed out the edge colours into mip gutters.
            img.paste(canvas, (x, y))
            for a,b in [(0,0), (w-1,0), (0,h-1), (w-1,h-1)]:
                dx,dy = x+a, y+b
                img.paste(canvas.getpixel((a,b)), (dx-3 if a==0 else dx, dy-3 if b==0 else dy,
                                                     dx+1 if a==0 else dx+4, dy+1 if b==0 else dy+4))
            for v,src in [(x-3,0), (x+w,w-1)]:
                img.paste(canvas.crop((src,0,src+1,h)).resize((3,h)), (v,y))
            for v,src in [(y-3,0), (y+h,h-1)]:
                img.paste(canvas.crop((0,src,w,src+1)).resize((w,3)), (x,v))
        return canvas, ImageDraw.Draw(canvas), put

    # A pair of bands with reflected opposite storefronts and a fritted lower half.
    for lit in (False, True):
        im, p, put = cell('ice-lit' if lit else 'ice', (4, 4 + 118*lit, 576, 110))
        for y in range(110):
            c = (161, 203, 199) if not lit else (117, 153, 142)
            f = .67 + .29*sin(pi*(y+18)/140) + .05*cos(y*.13)
            p.line((0,y,575,y), tint(c, f))
        for j in range(6):
            x = 96*j
            for a in range(7):
                b = x + a*14
                h = rng.randrange(12,51)
                colour = rng.choice([(222,185,129), (146,180,174), (92,152,153)])
                p.rectangle((b,h,b+11,h+10), tint(colour, .54 if lit else .91))
            for h in (15,31,50,53,55,77,89):
                p.line((x,h,x+95,h+1), fill=tint((147,188,184), .74 if lit else 1.05))
            p.rectangle((x,0,x+1,109), fill='#537576')
            p.line((x+2,0,x+2,109), '#c8ded8')
            for y in (8,99):
                p.ellipse((x+6,y-1,x+9,y+2), '#304247')
                p.point((x+7,y), '#e2eff0')
        for y,colour in [(0,'#4c6364'), (3,'#c6e2da'), (105,'#527477'), (109,'#284049')]:
            p.line((0,y,575,y), colour, width=2)
        put()

    # A glazed, recessed second floor with dark mullions, solid return jambs
    # and just a few lit bays after dark. The real ground floor comes from OSM.
    for lit in (False, True):
        im, p, put = cell('bay-lit' if lit else 'bay', (4,240+148*lit,576,140))
        p.rectangle((0,0,575,139), '#192632')
        for j in range(6):
            x = j*96
            warm = j in (0,1,3,5)
            a = [(.55 if warm else .36), (1 if warm else .32)][lit]
            c = [(110,151,164), (250,181,106)][warm]
            for y in range(133):
                p.line((x+4,y,x+91,y), tint(c, a*(.37+.56*sin((y+16)/154*pi))))
            for k in range(9):
                f = x+6+k*9
                p.rectangle((f,65+rng.randrange(15),f+7,112), tint(c, a*rng.uniform(.26,.77)))
            for k in [19,46,76]:
                p.ellipse((x+k-4,16,x+k+4,18), '#ffe2af' if warm else '#a8acb0')
            for h in (36,112,131):
                p.rectangle((x+1,h,x+94,h+2), '#172028')
                p.line((x+3,h+3,x+93,h+3), '#59616a')
            p.line((x+3,0,x+3,139), '#77828b',2)
            if not lit:
                p.polygon([(x+5,5),(x+71,5),(x+38,31),(x+5,98)], '#526a75')
                p.polygon([(x+5,5),(x+33,5),(x+5,35)], '#748993')
        put()

    im, p, put = cell('lintel', (4,536,576,139))
    p.rectangle((0,0,575,138), '#454d50')
    for j in range(6):
        for i in range(16):
            x,y = 36*i,23*j
            p.rectangle((x+1,y+1,x+35,y+22), tint((208,190,168),rng.uniform(.91,1.05)))
            p.line((x+1,y+2,x+35,y+2), '#ede0c8')
            for k in range(10):
                u,v = x+rng.randrange(3,32),y+rng.randrange(4,20)
                p.line((u,v,u+rng.randrange(1,4),v), rng.choice(['#ccb9a5','#bbaa96','#dbceb8']))
    put()

    im, p, put = cell('soffit', (4,683,576,84))
    p.rectangle((0,0,575,83), '#463f39')
    for x in range(0,576,8):
        p.rectangle((x+1,0,x+7,83), tint((164,133,103),rng.uniform(.81,1.03)))
        p.line((x+2,0,x+2,83),'#c4ab90')
    for y in (4,38,79):
        p.line((0,y,575,y), '#463f39', 2)
    put()

    for j,c in enumerate(PALETTE):
        # Individual sewn gore with edge binding, ribs, shaded pocket and piping.
        im, p, put = cell(str(j), (4+144*(j%4),776+121*(j//4),135,113))
        for y in range(113):
            p.line((0,y,134,y), tint(c,.75+.32*sin((y+5)/132*pi)))
        for i in range(6):
            p.line((67,2,i*2,111),tint(c,.63+.071*i),3)
            p.line((67,2,134-i*2,111),tint(c,.60+.053*i),3)
        p.line((1,111,67,105,133,111), tint(c,.52),3)
        p.line((5,108,67,102,129,108), tint(c,1.12))
        p.ellipse((59,-5,75,10), tint(c,.55))
        put()

    # Paving in alternating concentric granite bands and a charcoal performance disc.
    im, p, put = cell('stone', (589,4,430,430))
    p.rectangle((0,0,429,429), '#a99d8b')
    def circle(r):
        return 215-r,215-r,215+r,215+r
    for outer,inner,c in [(215,203,(132,128,117)),(203,154,(201,189,170)),
                          (154,127,(86,86,82)),(127,83,(207,199,185)),(83,72,(62,63,65)),
                          (72,0,(53,55,59))]:
        for r in range(outer,inner,-12):
            n = max(6, round(r*.36))
            for s in range(n):
                p.pieslice(circle(r), (s-.5)*360/n, (s+.5)*360/n,
                           tint(c,rng.uniform(.94,1.05)),tint(c,.79))
    for r in (83,127,154,204):
        p.ellipse(circle(r),outline='#af976a')
    put()

    # The mall name on frosted glass. Typeset here, without a logo.
    for lit in (False, True):
        im, p, put = cell('name-lit' if lit else 'name', (590,444+89*lit,428,81))
        for y in range(81):
            p.line((0,y,427,y),tint((189,207,197),(.80 if lit else 1)*(.83+.15*sin(pi*y/81))))
        for x in (0,107,214,321,427):
            p.line((x,0,x,80), '#829990')
        p.text((214,26),'M E C E N A T P O L I S',font=font(26),anchor='mm',
               fill='#fff4d2' if lit else '#394647')
        p.text((214,59),'메 세 나 폴 리 스',font=font(16),anchor='mm',
               fill='#fff4d2' if lit else '#59625f')
        put()

    colours = dict(ash='#c6baaa', nickel='#a0acb1', grout='#50595b', zinc='#73848a',
                   black='#17242d', limestone='#dfd4bf', bronze='#765134', brass='#c49762',
                   white='#fbf5dd', apricot='#ffd591', rail='#9eb9bb', pale='#ede3d1',
                   grey='#8a8173', rim='#4f4a43')
    for i,(k,c) in enumerate(colours.items()):
        im,p,put = cell(k,(589+(i%8)*53,630+(i//8)*53,44,44))
        p.rectangle((0,0,43,43),c)
        # Constant swatches need one lookup point, even on the many steel tubes.
        x,y,w,h = UV[k]
        UV[k] = (x+w/2, y+h/2, 0, 0)
        put()
    # Alternating ribs and two pools of warm light per roof panel,
    # painted into the emission UVs. No scene lights or extra draw calls.
    for lit in (False,True):
        im,p,put = cell('roof-lit' if lit else 'roof',(907+lit*53,683,44,44))
        for y in range(44):
            for x in range(44):
                spot = max(0, 1 - ((x-21.5)/22)**2 - (min(abs(y-8),abs(y-35))/17)**2)
                c = tint((255,215,151), .38+.86*spot) if lit else tint((193,182,157), .79+.21*spot)
                if x in (0,1,2,41,42,43) or y in (0,1,21,22,42,43):
                    c = tint(c,.37)
                p.point((x,y),c)
        for y in (7,36):
            p.ellipse((18,y-3,25,y+3),'#fff4dc' if lit else '#897e6e')
        put()
    # A strip of warm displays behind the real retail wing. No tenant names
    # or hours assumed. The perspective, racks, lights and reflections are baked.
    for i in range(3):
        im, p, put = cell('display'+str(i), (589+145*i,738,137,202))
        colour = [(220,153,86),(184,203,208),(189,136,110)][i]
        for y in range(202):
            f = .38+.39*sin((y+20)*pi/264)
            p.line((0,y,136,y),tint(colour,f))
        p.polygon([(0,0),(136,0),(121,59),(15,59)],tint(colour,.45))
        p.polygon([(0,202),(136,202),(121,157),(15,157)],tint(colour,.6))
        for j in range(6):
            x = j*23
            p.line((x,201,16+x*.76,157), tint(colour,.45))
        for y in (168,181,198):
            p.line((0,y,136,y),tint(colour,.52))
        for y in (22,43,53):
            for x in (26,67,110):
                p.ellipse((x-4,y,x+4,y+2), '#fff3c7')
        if i==0:
            # Stepped, brushed brass display cases and ceramics.
            for y in (85,113,141):
                p.rectangle((17,y,120,y+10),'#654330')
                p.line((18,y+1,119,y+1),'#eac88f',2)
                p.line((18,y+8,119,y+8),'#fcdfa8',2)
                for j in range(6):
                    x=20+j*17
                    c=rng.choice(['#a76f48','#efd7b1','#e89b61','#f9e0aa','#fff0bd'])
                    p.ellipse((x,y-rng.randrange(5,13),x+12,y-1),c)
                    p.line((x+4,y-4,x+5,y-3),'#fff5db')
        if i==1:
            # Racks with a small run of differently cut jackets.
            for x in (26,108):
                p.line((x,73,x,154),'#262937',3)
            p.line((25,73,109,73),'#42464b',4)
            for j,c in enumerate(['#444c67','#c5b59d','#d69c6e','#e4e8e6','#254451']):
                x=32+j*18
                p.line((x,73,x,80,x-12,87,x+12,87,x,80),'#926f47',2)
                p.polygon([(x-6,84),(x-14,92),(x-15,126),(x-7,134),(x+9,134),(x+14,94),(x+4,84)],c)
                p.line((x-6,85,x,99,x+4,84),'#c9bbb4',2)
                p.line((x,98,x,134),'#8d817a')
        if i==2:
            # Gallery case, landscape triptych and pendant shades.
            p.rectangle((12,68,124,120),'#4c3a36')
            for j in range(3):
                x=16+36*j
                p.rectangle((x,71,x+32,117),'#dfc7b1')
                p.ellipse((x+6,77+j*5,x+24,95+j*5),['#d36248','#cc8238','#bf8146'][j])
                p.polygon([(x,116),(x+20,91),(x+32,104),(x+32,116)],'#25536a')
                p.polygon([(x,116),(x,103),(x+26,116)],'#479993')
            p.rectangle((11,131,125,163),'#614535')
            for x in range(13,125,6):
                p.line((x,134,x,161),'#967355',3)
            for x,y in [(26,77),(110,50)]:
                p.line((x,0,x,y),'#151d24')
                p.pieslice((x-10,y-9,x+10,y+9),180,360,'#2f3135')
                p.line((x-9,y,x+9,y),'#fff2c2',2)
        overlay = Image.new('RGBA',im.size)
        v = ImageDraw.Draw(overlay)
        v.polygon([(0,2),(110,0),(37,125),(0,148)],(149,193,228,57))
        v.polygon([(126,20),(136,28),(136,128),(70,148)],(91,148,205,36))
        v.line((2,16,134,7),(181,208,224,113),2)
        im.paste(overlay,mask=overlay.getchannel('A'))
        for x in (0,135):
            p.line((x,0,x,201),'#15212d',4)
        put()
    # An anodised wayfinding plate at each return, under a narrow hood.
    im, p, put = cell('court', (589,948,428,71))
    p.rectangle((0,0,427,70),'#3b4444')
    p.text((210,34),'중앙광장    CENTRAL PLAZA',font=font(24),anchor='mm',fill='#fff2d8')
    put()

    im,p,put = cell('pavers',(436,897,135,113))
    p.rectangle((0,0,134,112),'#938777')
    for i in range(3):
        for j in range(7):
            x,y = i*45,j*16
            p.rectangle((x+1,y+1,x+44,y+15),tint((195,181,157),rng.uniform(.90,1.04)))
            p.line((x+1,y+1,x+44,y+1),'#cfc1aa')
    put()
    return img.quantize(colors=256, dither=Image.Dither.NONE)


def pt(r, deg, y, origin=(0,0)):
    a = radians(deg)
    return origin[0]+r*cos(a), y, origin[1]+r*sin(a)


def rod(a,b,r,key='zinc',sides=4,layer=STEEL):
    a,b = Vector(a),Vector(b)
    d = (b-a).normalized()
    x = d.cross(Vector(UP if abs(d.y)<.98 else (1,0,0))).normalized()*r
    z = d.cross(x)
    def offset(i):
        return x*cos(i*tau/sides)+z*sin(i*tau/sides)
    for i in range(sides):
        e,f = offset(i),offset(i+1)
        layer.panel([a+e,b+e,b+f,a+f],e+f,key)


def face(group, radius, y0, y1, key, first=0, last=360, step=5,
         reverse=False, repeat=1, lit=None, centre=(0,0), upper=None):
    """Arc in clockwise degrees from east. The default face looks into the court."""
    count = round((last-first)/step)
    step = (last-first)/count
    for i in range(count):
        a = first + step*i
        b = a+step
        u,v = (i%repeat)/repeat,(i%repeat+1)/repeat
        r2 = upper if upper is not None else radius
        pts = [pt(radius,a,y0,centre),pt(radius,b,y0,centre),
               pt(r2,b,y1,centre),pt(r2,a,y1,centre)]
        group.panel(pts,pt(1 if reverse else -1,(a+b)/2,0),key,[(u,0),(v,0),(v,1),(u,1)],lit=lit)


def ring(group, r0, r1, y, key, bottom=False, first=0, last=360, step=5, repeat=1, lit=None):
    count = round((last-first)/step)
    step = (last-first)/count
    for i in range(count):
        a = first + step*i
        b = a+step
        u,v = (i%repeat)/repeat,(i%repeat+1)/repeat
        pts = [pt(r0,a,y),pt(r0,b,y),pt(r1,b,y),pt(r1,a,y)]
        group.panel(pts,(0,-1 if bottom else 1,0),key,[(u,0),(v,0),(v,1),(u,1)],lit=lit)


# Short sections of recessed retail behind the open gallery. These are
# architectural bays, not assertions about tenants or indoor navigation.
WINGS = [(270, 318), (346, 394)]
SILL = .267
PAVING = 15.43


def angular(a, distance, direction=1):
    c,s = cos(radians(a)), sin(radians(a))
    return lambda u,h,v: (c*(distance+v)-s*u*direction,h,s*(distance+v)+c*u*direction)


def show_window(a, span, rr, i, outward):
    # Panels sit just in front of the streamed shop wall. Recess the glass
    # behind the frame, with a paired pull handle at the entrance.
    side = 1 if outward else -1
    width = 2*rr*sin(radians(span/2))
    origin = rr*cos(radians(span/2))
    frame = angular(a+span/2, origin, -side)
    n = pt(side,a+span/2,0)
    def screen(key,x,w,y,h,depth=0,lit=None,layer=LIGHT):
        v = side*depth
        layer.panel([frame(x-w/2,y,v),frame(x+w/2,y,v),frame(x+w/2,y+h,v),frame(x-w/2,y+h,v)],
                    n,key,lit=lit)
    STEEL.box(0,-.4,0,width,.65,.096,'grout',frame)
    screen('display'+str(i%3),0,width,.25,3.08,.009)
    screen('lintel',0,width,3.33,.86,.046,layer=STONE)
    # Hard jamb shadows and a bronze rail.
    for x in (-width*.485,width*.485):
        STEEL.box(x,.25,side*.062,.115,3.12,.122,'grout',frame)
    middle = i%3==1
    for x in (-width*.25,width*.25) if not middle else (-.98,0,.98):
        STEEL.box(x,.25,side*.032,.066,3.08,.056,'nickel' if middle else 'grout',frame)
    if middle:
        for x in (-.094,.094):
            rod(frame(x,1.13,side*.111),frame(x,1.88,side*.111),.024,'brass')
            for h in (1.14,1.86):
                rod(frame(x,h,side*.11),frame(x,h,side*.057),.021,'brass')
    STEEL.box(0,2.79,side*.051,width,.073,.109,'grout',frame)
    STEEL.box(0,3.296,side*.09,width,.117,.204,'bronze',frame)
    screen('apricot',0,width,3.28,.044,.198)
    STEEL.box(0,3.97,side*.036,width,.048,.091,'grout',frame)


def returns(a, rr, left, full):
    # Stone piers close off the sides of each gallery. The narrow metal
    # wayfinding plate is mounted only on the two deep, west end walls.
    r1,r2=rr,17.16
    side = -1 if left else 1
    w = r2-r1
    frame = angular(a,(r2+r1)*.5)
    def panel(group,y0,y1,key,width,off):
        def p(x,y):
            return frame(side*off,y,x*side)
        l,r = -width/2,width/2
        group.panel([p(l,y0),p(r,y0),p(r,y1),p(l,y1)],pt(1,a+90*side,0),key)
    # The outward direction of the sign determines the direction of its UVs.
    panel(STONE,-.45,.32,'grey',w,.148)
    panel(STONE,.32,4.23,'lintel',w,.148)
    panel(STEEL,4.13,4.25,'bronze',w,.162)
    panel(STONE,4.25,8.4,'lintel',w,.148)
    panel(LIGHT,3.98,4.06,'apricot',w,.17)
    if full:
        panel(LIGHT,2.29,2.86,'court',3.39,.173)
    for end in (-1,1):
        STONE.box(0,-.4,end*(w-.28)/2,.36,8.81,.28,'ash',frame)
        STEEL.box(side*.181,.38,end*(w-.47)/2,.026,3.54,.058,'brass',frame)


def shops():
    for j in range(6):
        show_window(120+16*j,16,12.995,j,False)
    # The west rear follows the more finely segmented, convex outside wall.
    for j in range(12):
        show_window(120+8*j,8,17.207,j,True)
    face(STONE,17.20,4.18,8.41,'lintel',120,216,4,True,6)
    for a in (120,216):
        returns(a,12.995,a==120,True)
    for start,end in WINGS:
        for j in range(4):
            for out,r in [(False,15.41),(True,17.15)]:
                show_window(start+12*j,12,r,j+1,out)
        face(LIGHT,15.4,4.93,7.92,'bay',start,end,4,repeat=12,lit='bay-lit')
        face(STONE,15.4,7.92,8.4,'lintel',start,end,4,repeat=6)
        face(STONE,17.1,4.19,8.4,'lintel',start,end,4,True,6)
        for a in (start,end):
            returns(a,15.4,a==start,False)


def paving():
    # A shallow outer level keeps the path loop under the stone, with a
    # separate collision surface that follows the same 36 segments.
    face(STONE,PAVING,-.37,SILL,'grey',step=10,reverse=True)
    for a,b in ((8.5,10.8),(10.89,13.12),(13.21,PAVING)):
        ring(STONE,a,b,SILL,'pavers',step=10)
        if b<PAVING:
            ring(STONE,b,b+.09,SILL,'grey',step=10)
    ring(LIGHT,8.86,8.91,SILL+.006,'brass',step=10,lit='apricot')


# The wider south promenades curve between blocks 101, 102 and the cinema.
# Short bridges tie the other three sides to the stores and tower 103.
# Centre lines and portal widths inferred from the overhead and street
# photographs. Keep the arcade open to every mapped pedestrian approach.
BRIDGES = [
    (105,125, [(-15,20),(-5,23),(-23,33),(-11,34),(-23.31,41.18),(-18.08,44.82)], 16),
    (40,60, [(3,22),(14,13),(4,27),(11,20),(9.7,29.34),(14.0,25.37)], 10),
    (275,295, [(7.4,-17),(1.6,-19),(8,-17.6),(2,-19.2),(8.5,-17.83),(2.1,-19.77)], 3),
    (0,20, [(18.8,5.78),(20,.1),(20.8,3.4),(22,-1.6),(21.84,1.65),(26,-3.99)], 5),
    (145,165, [(-20,5),(-18,9),(-21,5.8),(-20,11.8),(-23.27,5.05),(-22.0,11.74)], 4),
]
# Left and right profiles are cubic Beziers at each dock. The far end is
# allowed to penetrate the front of the building slightly to meet the jamb.
SUPPORTS = [(-10.34,21),(-15,32.7),(9.21,18.1)]
WALK = .248


def bezier(a,b,c,d,t):
    u = 1-t
    return tuple(u**3*x + 3*u*u*t*y + 3*u*t*t*z + t**3*w for x,y,z,w in zip(a,b,c,d))


def banks(a,b,controls,count):
    # The first edge at larger angles is to the right, facing the court.
    rows = []
    for i in range(count+1):
        t = i/count
        sides = []
        for angle,guide in ((b,controls[::2]),(a,controls[1::2])):
            origin = pt(16.94,angle,0)[::2]
            sides.append(bezier(origin,*guide,t))
        rows.append(sides)
    return rows


def strip(rows, layer, y, key, repeat=1, bottom=False, lit=None):
    for i,(ab,cd) in enumerate(zip(rows,rows[1:])):
        a,b = ab
        c,d = cd
        u,v = i%repeat/repeat, (i%repeat+1)/repeat
        layer.panel([(x,y,z) for x,z in (a,b,d,c)],(0,-1 if bottom else 1,0),key,
                    [(0,u),(1,u),(1,v),(0,v)],lit=lit)


def ribbon_sides(rows,layer,y0,y1,key,repeat=1,lit=None):
    for i,((a,b),(c,d)) in enumerate(zip(rows,rows[1:])):
        u,v = i%repeat/repeat, (i%repeat+1)/repeat
        for p,q,j in ((a,c,1),(b,d,-1)):
            layer.panel([(p[0],y0,p[1]),(q[0],y0,q[1]),(q[0],y1,q[1]),(p[0],y1,p[1])],
                        ((a[0]-b[0])*j,0,(a[1]-b[1])*j),key,[(u,0),(v,0),(v,1),(u,1)],lit=lit)


def promenade():
    for x,z in SUPPORTS:
        origin = x,z
        face(STONE,.37,-.22,8.435,'limestone',step=30,reverse=True,centre=origin)
        for y in (4.055,8.265):
            face(STEEL,.406,y,y+.148,'bronze',step=30,reverse=True,centre=origin)
            face(LIGHT,.38,y-.049,y,'apricot',step=30,reverse=True,centre=origin)
    for a,b,q,n in BRIDGES:
        rows = banks(a,b,q,n)
        for level in (4.97,9.18):
            floor,ceiling=level+.018,level-.73
            # From the apartment windows the connecting walks form two
            # pale ribbons with amber edging, visible between the towers.
            for a,b,group,colour,glow in [
                (0,.08,STONE,'grey',None), (.08,.112,LIGHT,'apricot',None),
                (.112,.888,LIGHT,'pavers','bronze'), (.888,.92,LIGHT,'apricot',None),
                (.92,1,STONE,'grey',None)
            ]:
                lane = [[(x+(u-x)*f,z+(v-z)*f) for f in (a,b)] for (x,z),(u,v) in rows]
                strip(lane,group,floor,colour,2,lit=glow)
            strip(rows,STONE,ceiling,'soffit',2,True)
            ribbon_sides(rows,STONE,ceiling,level+.47,'lintel',4)
            ribbon_sides(rows,LIGHT,level+.47,level+.538,'apricot')
            ribbon_sides(rows,STEEL,level+.538,level+.61,'bronze')
            ribbon_sides(rows,LIGHT,level+.61,level+1.11,'rail',lit='grout')
            for row,last in zip(rows[1:],rows):
                for (x,z),(u,v) in zip(row,last):
                    rod((x,level+1.11,z),(u,level+1.11,v),.044,'nickel',3)
            if n>8:
                # Concealed linear lights, slightly inset into the soffit.
                for j in range(1,n,2):
                    (u,v),(x,z)=rows[j]
                    xx,zz = (x+u)*.5,(z+v)*.5
                    LIGHT.panel([(xx+dx,ceiling-.009,zz+dz) for dx,dz in
                                 ((-.17,-.17),(.17,-.17),(.17,.17),(-.17,.17))],
                                (0,-1,0),'white')


def paving_rows():
    return [[bezier((-11.4,8.1),(-8.4,18.5),(-19.4,27),(-15.44,41.2),i/16),
             bezier((12.2,8.1),(12,16),(6.14,29),(9.7,44.8),i/16)] for i in range(17)]


def esplanade():
    rows = paving_rows()
    # Split the pavement into paving courses, with a granite border laid
    # along the two principal paths in place of asphalt across the plaza.
    for n in range(8):
        bands = [[(x+(u-x)*f,z+(v-z)*f) for f in (n/8,(n+1)/8)]
                 for (x,z),(u,v) in rows]
        strip(bands,STONE,WALK,'grey' if n in (0,7) else 'pavers')
    ribbon_sides(rows,STONE,-.18,WALK,'grey')
    (x,z),(u,v)=rows[-1]
    STONE.panel([(x,-.22,z),(u,-.22,v),(u,WALK,v),(x,WALK,z)],(0,0,1),'grey')


def survey():
    pillars = []
    for a in PIERS:
        x,_,z = pt(PILLAR_RING,a,0)
        radius = PILLAR_RADIUS
        pillars.append([round(q,3) for q in (x-radius,x+radius,z-radius,z+radius,13.1)])
    pts = [[round(v,3) for v in pt(8.55,i,0)[::2]] for i in range(0,360,10)]
    for start,end in WINGS:
        poly = [pt(15.41,a,0) for a in range(start,end+1,12)]
        poly += [pt(17.15,a,0) for a in range(end,start-1,-12)]
        pillars.append(dict(pts=[[round(x,3),round(z,3)] for x,_,z in poly],h=8.4))
    outer = [[round(v,3) for v in pt(PAVING,i,0)[::2]] for i in range(0,360,10)]
    for x,z in SUPPORTS:
        pillars.append([round(v,3) for v in (x-.37,x+.37,z-.37,z+.37,8.44)])
    rows = paving_rows()
    tile = [u for u,v in rows]+[v for u,v in reversed(rows)]
    platforms = [dict(pts=pts,h=FLOOR),dict(pts=outer,h=SILL),
                 dict(pts=[[round(x,3),round(z,3)] for x,z in tile],h=WALK)]
    return dict(coll=pillars, plat=platforms)


def forecourt():
    # The raised granite inset also hides the old crossings of the path ribbons.
    face(STONE,8.55,-.32,FLOOR,'rim',step=10,reverse=True)
    def uv(p):
        return .5+p[0]/17.1,.5-p[2]/17.1
    for i in range(0,360,10):
        pts = [(0,FLOOR,0),pt(8.55,i,FLOOR),pt(8.55,i+10,FLOOR)]
        STONE.panel(pts, UP, 'stone', list(map(uv,pts)))
    # Reinforced columns with seams and collars. No invisible perimeter wall.
    for a in PIERS:
        centre = pt(PILLAR_RING,a,0)[::2]
        def col(r,y0,y1,key,g=STONE):
            face(g,r,y0,y1,key,step=22.5,reverse=True,centre=centre)
        col(PILLAR_RADIUS,-.48,.49,'grey')
        col(.451,.49,12.27,'pale')
        for y in (.46, 4.1, 8.28, 12.24):
            col(.466,y,y+.073,'zinc',STEEL)
        for y in (4.04,8.22,12.18):
            col(.46,y,y+.063,'apricot',LIGHT)


def arcade(y, top):
    # Two cantilevered promenades. The upper bridge bears the site's name on
    # both sides of the south entrance, readable in opposite directions.
    r = 11.44 if top else 11.91
    far = 16.95
    t,b = y+.97,y-.78
    ring(STONE,r,far,b,'soffit',True,repeat=6)
    ring(STONE,r,far,y,'ash')
    face(STEEL,r,b,b+.082,'grout')
    face(LIGHT,r,b+.082,b+.141,'apricot')
    face(STEEL,r,b+.141,b+.21,'zinc')
    face(LIGHT,r,b+.21,t,'ice',repeat=9,lit='ice-lit')
    face(STEEL,r,t,t+.064,'zinc')
    face(STEEL,r+.10,y,t+.064,'rail',reverse=True)
    ring(STEEL,r,r+.10,t+.064,'nickel')
    face(STONE,far,b,y,'lintel',reverse=True,repeat=9)
    runs = sorted((a,b) for a,b,_,_ in BRIDGES)
    for (_,start),(end,_) in zip(runs,runs[1:]+[(360,360)]):
        if start<end:
            face(LIGHT,far,y,t,'ice',start,end,reverse=True,repeat=6,lit='ice-lit')
    # Independent handrails catch the sky above the pale glass.
    for a in range(0,360,10):
        rod(pt(r+.052,a,t+.06),pt(r+.052,a,t+.38),.025,'zinc')
        rod(pt(r+.052,a,t+.38),pt(r+.052,a+10,t+.38),.035,'nickel')
        # Recessed downlights under the curve, not runtime light sources.
        centre = pt(r+1.05,a,b-.009)
        x,h,z = centre
        LIGHT.panel([(x+u,h,z+v) for u,v in [(-.12,-.12),(.12,-.12),(.12,.12),(-.12,.12)]],
                    (0,-1,0),'white')
    if top:
        face(LIGHT,r-.028,b+.211,t,'name',70,110,repeat=8,lit='name-lit')
        face(LIGHT,far+.031,b+.012,t,'name',75,105,reverse=True,repeat=6,lit='name-lit')
        # Reverse UV only on the outward lettering.
        for buf,k in ((LIGHT.base,'name'),(LIGHT.night,'name-lit')):
            x,_,w,_ = UV[k]
            buf[-24:] = [((2*x+w)/SIZE-u,v) for u,v in buf[-24:]]


def retail():
    # 120 to 216 degrees: the retained shops have a concave facade. The
    # second level follows the window line above them, the top one recedes.
    for r,y in ((12.86,4.97),(13.86,9.18)):
        face(LIGHT,r,y,y+2.78,'bay',120,216,4,repeat=12,lit='bay-lit')
        face(STEEL,r,y+2.78,y+3.37,'grout',120,216,4)
        face(STONE,r-.22,y+2.93,y+3.42,'lintel',120,216,4,repeat=8)
        for a in range(120,217,12):
            rod(pt(r-.083,a,y),pt(r-.083,a,y+2.95),.097,'zinc')
        if y>6:
            face(STONE,16.97,y,y+3.42,'lintel',120,216,4,reverse=True,repeat=8)
            for a in (120,216):
                t = a-90 if a==120 else a+90
                STONE.panel([pt(r,a,y),pt(16.97,a,y),pt(16.97,a,y+3.42),pt(r,a,y+3.42)],
                            pt(1,t,0),'lintel')
            ring(STONE,r-.22,16.97,y+3.42,'grey',first=120,last=216,step=4)


def rim():
    # A lantern-like steel crown with a triangular tension web. Open above
    # the installation to give the towers behind it a clear sky silhouette.
    face(STONE,16.83,12.28,13.44,'lintel',reverse=True,repeat=6)
    ring(STONE,13.25,16.83,12.28,'soffit',True,repeat=6)
    ring(STEEL,13.25,13.48,13.44,'bronze')
    ring(LIGHT,13.48,16.64,13.44,'roof',repeat=2,lit='roof-lit')
    ring(STEEL,16.64,16.83,13.44,'zinc')
    face(LIGHT,16.83,13.44,13.51,'apricot',reverse=True)
    ring(LIGHT,16.64,16.83,13.51,'apricot')
    face(STEEL,16.64,13.44,13.51,'bronze')
    face(STEEL,13.25,12.28,12.43,'bronze')
    face(LIGHT,13.25,12.43,13.33,'ice',lit='ice-lit',repeat=6)
    face(STEEL,13.25,13.33,13.44,'brass')
    ring(LIGHT,13.27,13.68,12.26,'apricot',True)
    for a in range(0,360,5):
        rod(pt(13.06,a,13.57),pt(13.06,a+5,13.57),.083,'zinc')
        rod(pt(13.06,a,12.26),pt(13.06,a+5,12.26),.083,'zinc')
        rod(pt(13.06,a,13.57 if a%10 else 12.26),pt(13.06,a+5,12.26 if a%10 else 13.57),
            .059,'nickel')
        if a%10==0:
            rod(pt(13.06,a,12.26),pt(13.06,a,13.57),.04,'zinc')
            rod(pt(13.06,a,13.52),pt(16.7,a,13.52),.08,'bronze')


def parasol(x,z,y,r,key,twist):
    # Suspended upside of the canopy is convex. Each panel has a sewn radial
    # seam, a second shallower crease and a scalloped edge at its spoke tips.
    centre = (x,z)
    def p(a,rho,h):
        return pt(rho*r, a+twist, y+h*r, centre)
    for a in range(0,360,45):
        edge,tip = p(a,1,-.44),p(a+45,1,-.44)
        l,rh = p(a,.57,-.084),p(a+45,.57,-.084)
        fold = p(a+22.5,.928,-.385)
        SILK.panel([(x,y,z),l,rh],UP,key,[(.5,1),(.22,.49),(.78,.49)])
        SILK.panel([l,rh,fold],UP,key,[(.22,.49),(.78,.49),(.5,.057)])
        SILK.panel([l,edge,fold],UP,key,[(.22,.49),(0,0),(.5,.057)])
        SILK.panel([rh,fold,tip],UP,key,[(.78,.49),(.5,.057),(1,0)])
    rod((x,y+.06,z),(x,y-.73,z),.018,'grout',3)
    # A curved crook below each parasol, modeled as a double-sided leather strip.
    prev = (x,y-.73,z)
    for a in range(45,181,45):
        t = radians(a)
        b = pt(.092*(1-cos(t)),twist,y-.73-.092*sin(t),centre)
        normal = pt(1,twist+90,0)
        def offset(c,u):
            h = radians(twist)
            return (c[0]+.034*cos(u)*cos(h),c[1]+.034*sin(u),c[2]+.034*cos(u)*sin(h))
        SILK.panel([prev,b,offset(b,t),offset(prev,t-pi/4)],normal,'black')
        prev = b


def rig():
    rng = Random(2012)
    for i in range(-5,6):
        z = i*2.07
        half = sqrt(13.06**2 - z**2)
        rod((-half,12.98,z),(half,12.98,z),.017,'grout',3)
        last = -1
        for j in range(-5,6):
            x = (j+.5*(i%2))*2.42
            if x*x + z*z > 11.89**2:
                continue
            height = 11.45 + .42*sin(.26*x+.4*z) + rng.uniform(-.27,.27)
            key = rng.choice([n for n in range(len(PALETTE)) if n!=last])
            last = key
            rod((x,height,z),(x,12.98,z),.009,'grout',3)
            parasol(x,z,height,rng.uniform(.85,1.04),str(key),rng.randrange(360))


def build(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    with tempfile.TemporaryDirectory() as tmp:
        path = Path(tmp)/'Plaza.png'
        atlas().save(path,optimize=True)
        tex = bpy.data.images.load(str(path))
        forecourt()
        paving()
        shops()
        retail()
        arcade(4.97,False)
        arcade(9.18,True)
        rim()
        promenade()
        esplanade()
        rig()
        for layer in (STONE,STEEL,LIGHT,SILK):
            assert all(-1 < v[2] < 13.7 for v in layer.verts), layer.name
            layer.build(tex)
            if layer is SILK:
                bpy.data.materials[layer.name].use_backface_culling = False
        bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_yup=True,
                                  export_animations=False,export_cameras=False,export_lights=False)
    out.with_suffix('.json').write_text(json.dumps(survey(),separators=(',',':'))+'\n')


if __name__=='__main__':
    build(Path(sys.argv[sys.argv.index('--')+1]))
