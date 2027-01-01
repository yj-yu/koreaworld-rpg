"""North of Gangnam Station, common stone, signage, roofs and shop fittings."""
import json
from math import cos, pi, sin
from random import Random
import subprocess

from PIL import Image, ImageDraw

from station_facades import Building, Layer, gradient, mix, panel, region, scale
from station_gangnam_crossing import GLASS, details, lettering, windows
from station_roofs import fan_tile, plant_room
from station_storeys import fit_rooms, vestibule


# Set backing behind the flush glass at 0.196 m. Leave enough depth for
# the largest block's vertex quantization, including its service returns.
BACKING = .118


def north_block(name, panes, labels, design, decorate=None, screens=False, finishes=None, roof=plant_room):
    lots = json.loads(subprocess.check_output(['node','scripts/fit-gangnam-crossing.mjs','--plan']))
    scene = Building('gangnam-'+name, light=1.03)
    if screens:
        scene.extra.append(Layer('Station screens',.48,.04,1.29))
    tex = scene.tex
    fan_tile(tex)
    assert len(panes)<=6
    GLASS.update(panes)
    for k,lot in enumerate(panes):
        windows(tex,k,lot)
    if finishes is None or finishes.intersection({'cream', 'pewter', 'rose', 'river'}):
        details(tex)
    lettering(tex,labels)
    fit_rooms(tex,extended=True,south=True)
    if name in ('monaco','greits'):
        vestibule(tex, labels)
    # A strip of stone tiles below the portrait displays.
    for k,(key,color) in enumerate([
        ('umber',(98,62,60)), ('ivory',(230,226,219)), ('basalt',(64,68,74)),
        ('titanium',(134,125,110)), ('sand',(194,178,160)), ('cedar',(161,105,76)),
    ]):
        if finishes is not None and key not in finishes:
            continue
        cladding(tex,key,870+76*(k%2),312+108*(k//2),color)
    if decorate:
        decorate(tex)
    for index,build in design.items():
        site = lots[str(index)]
        build(scene,site)
        roof(scene,site,index)
        scene.hosts.append((labels[index],site['ring'],min(site['street'])-1.2,site.get('referenceTop',site['top'])))
    scene.export()


def cladding(tex,key,x,y,color):
    d = ImageDraw.Draw(tex)
    rng = Random(x*y)
    for j in range(6):
        for i in range(4):
            u,v = x+i*18,y+j*17
            tint = scale(color,rng.uniform(.945,1.05))
            for a in range(18):
                for b in range(17):
                    d.point((u+a,v+b),scale(tint,rng.uniform(.936,1.072)))
            d.line((u,v+16,u+17,v+16),scale(color,.68))
            d.line((u,v,u,v+16),scale(color,.76))
    region(key,x,y,72,102,.5)


def shutters(b,w,lot,base,cap,n,spacing=.24,frame='steel',thick=.1,extent=.29):
    """Recess a glazing band between stone spandrels at every actual floor."""
    for k in range(n):
        y = base+(cap-base)*k/n
        step = (cap-base)/n
        row = k%GLASS[lot][2]
        low,high = [(row+a)/GLASS[lot][2] for a in (.03,.97)]
        w.face(b.glass,lot,y,y+step,.196,-lot,start=low,stop=high)
        w.shelf(b.stone,frame,y,step*spacing,extent,.181)
        w.shelf(b.trim,'zinc',y+step*spacing,thick,extent+.037,.18)
    w.shelf(b.trim,frame,cap-.17,.17,extent+.012)


def lintel(b,w,y,width,key,depth=.94):
    """Slim shelter. Supports return to the wall under the leading edge."""
    p = w.p
    b.trim.box(0,y,depth/2,width,.192,depth,key,p,wall=True)
    b.trim.box(0,y-.082,depth,width+.06,.294,.137,'steel',p)
    for x in (-.45,.45):
        b.trim.box(x*width,y-.21,.48*depth,.13,.21,depth,'nickel',p,wall=True)
    b.lamp.box(0,y-.036,.81*depth,width-.42,.045,.082,'lamp',p)


def lantern(b,p,x,y,w,h,v,r=0):
    """Wall light with a metal case, frosted shade and end pieces."""
    b.trim.box(x,y,v,w+.084,h+.186,.32,'coal',p,wall=True)
    b.lamp.box(x,y+.078,v+.167,w,h,.073,'lamp',p,wall=True)
    for i in range(r):
        b.trim.box(x,y+h*(i+1)/(r+1),v+.213,w+.08,.035,.04,'steel',p)


def artwork(tex,key,x,y,w,h,kind):
    """Original illustrations for both frames of the local LED loop."""
    for j in range(2):
        tile = Image.new('RGB',(w*3,h*3))
        d = ImageDraw.Draw(tile)
        a,f = tile.size
        rng = Random(528+kind*13+j)
        if kind==0:
            # Waves of silk in a tall window.
            base,glint = [((35,13,45),(255,162,124)),((9,37,48),(117,240,199))][j]
            gradient(d,(0,0,a-1,f-1),base,mix(base,glint,.23))
            for k in range(4):
                for i in range(64):
                    t = i/63
                    ink = mix(base,glint,.12+.87*sin(pi*t)**3)
                    pts = []
                    for n in range(61):
                        v = n/60
                        u = .46+.32*sin(6*v-2.1*t+k*.98+j)+.16*cos(9*v+4*t+k)
                        pts.append((a*u,f*(v+.28*k-.25)))
                    d.line(pts,ink,width=2)
        else:
            # Concentric dusk landscape in the wide window.
            left,right = [((54,38,117),(245,117,105)),((28,79,113),(76,223,198))][j]
            gradient(d,(0,0,a-1,f-1),left,right)
            cx,cy = a*.41,.45*f
            for i in range(12):
                r = (.49-.027*i)*f
                d.ellipse((cx-r,cy-r,cx+r,cy+r),fill=mix(right,(255,237,189),i/11))
            for i in range(5):
                ridge = [(x,f*(.5+i*.094+.124*sin(.017*x+i+j)+.057*sin(.027*x-.51*i)))
                         for x in range(0,a+6,4)]
                d.polygon(ridge+[(a,f),(0,f)],mix(right,left,.25+i*.175))
            for _ in range(105):
                x,v = rng.randrange(a),rng.randrange(f//3)
                if abs(x-cx)>.52*f:
                    d.point((x,v),(243,249,255))
        for v in range(1,f,6):
            d.line((0,v,a,v),mix(left,right,.65) if kind else base,width=1)
        z = y+j*(h+5)
        tex.paste(tile.resize((w,h),Image.Resampling.LANCZOS),(x,z))
        region(key+str(j),x,z,w,h,1.5)
