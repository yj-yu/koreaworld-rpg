"""Two Hanyang city gates. Run once per asset with Blender 4.3, Pillow and gltfpack.

blender -b -t 1 --python-exit-code 1 -P scripts/blender/gen_hanyang_gates.py -- sungnyemun
blender -b -t 1 --python-exit-code 1 -P scripts/blender/gen_hanyang_gates.py -- heunginjimun

Position, heading, clearances and wall footprints follow HANYANG_GATE_SPECS.
Surface colours, lettering, night lighting and architectural details are original
interpretations. References on Wikimedia Commons, not embedded in the assets:
Sungnyemun_Gate,_front,_2013.jpg, Sungnyemun_Signboard_May_2013.jpg,
서울_흥인지문_야경.jpg, Heunginjimun_Signboard,_Seoul,_Korea.jpg,
Heunginjimun_Gate,_side_view,_Seoul,_Korea.jpg.
"""
import json
import math
from pathlib import Path
import random
import sys

import numpy as np
from PIL import Image, ImageDraw

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
import gen_gwanghwamun_gate as gate
from gen_gwanghwamun_gate import solid, stone, wood, gilt, UP


def plaque(east):
    """Original brush paths. South reads down 崇禮門. East has two columns."""
    w,h = (400,400) if east else (224,472)
    ink,board = ('#272436','#e2d4b6') if east else ('#efdfbf','#221c21')
    im = Image.new('RGB',(w,h),'#4f241d' if east else '#175449')
    d = ImageDraw.Draw(im)
    for i,c in [(3,'#c9a351'),(9,'#232e40'),(26,'#be8746'),(30,'#181527')]:
        d.rectangle((i,i,w-1-i,h-1-i),outline=c,width=4)
    for sx in (16,w-17):
        for y in range(22,h-18,30):
            d.regular_polygon((sx,y,9),6,fill='#e1bb8c' if east else '#83a379')
            d.ellipse((sx-4,y-4,sx+4,y+4),fill='#873524' if east else '#1a3835')
    for y in (17,h-18):
        for x in range(32,w-24,26):
            d.polygon([(x-9,y),(x,y-7),(x+9,y),(x,y+7)],fill='#ecc788')
    d.rectangle((34,34,w-35,h-35),fill=board)
    # Pressure and taper vary along each stroke. Coordinates are in a
    # 100-unit square so both layouts can use the same final character.
    strokes = {
        '崇': [
            [(51,5),(50,23)],[(23,11),(23,24),(76,20)],[(77,9),(76,24)],
            [(45,27),(52,34)],[(16,35),(10,47)],[(18,36),(80,32),(90,36),(82,44)],
            [(32,48),(70,45)],[(18,61),(81,56)],[(51,61),(51,91),(39,84)],
            [(34,69),(24,79),(8,88)],[(67,69),(78,72),(87,83)]],
        '禮': [
            [(13,6),(23,14)],[(5,28),(32,21),(22,39),(11,51),(2,56)],
            [(19,45),(18,93)],[(24,44),(34,56)],
            [(43,16),(44,39)],[(44,17),(88,13),(86,37)],
            [(46,27),(86,24)],[(43,39),(86,36)],[(57,6),(57,37)],[(73,5),(72,36)],
            [(36,51),(96,46)],[(46,59),(47,72)],[(47,59),(86,56),(83,70)],
            [(47,73),(84,70)],[(52,78),(58,87)],[(79,75),(70,86)],[(35,92),(96,87)]],
        '門': [
            [(13,11),(11,91)],[(13,13),(41,7),(40,43)],
            [(17,27),(39,24)],[(13,43),(41,39)],[(58,10),(57,43)],
            [(58,12),(89,7),(89,85),(85,93),(71,81)],[(59,27),(86,24)],[(58,43),(88,39)]],
        '興': [
            [(22,10),(12,18),(14,64)],[(15,33),(24,30)],[(14,48),(24,45)],
            [(33,12),(33,61)],[(34,12),(64,10),(63,60)],[(38,24),(59,21)],
            [(43,34),(42,49),(54,48),(54,34),(43,34)],
            [(73,15),(86,12),(84,60)],[(72,30),(84,28)],[(74,46),(83,43)],
            [(5,65),(95,59)],[(36,72),(21,86),(10,91)],[(64,73),(79,80),(89,90)]],
        '仁': [
            [(37,7),(31,19),(20,33),(4,45)],[(23,33),(22,91)],
            [(49,27),(83,23)],[(34,76),(95,71)]],
        '之': [
            [(42,8),(55,20)],[(16,36),(79,29),(65,42),(46,56),(22,67)],
            [(6,75),(20,66),(36,71),(57,81),(75,81),(95,76)]],
    }

    def draw_char(ch,x0,y0,size):
        weight = .052 if ch in '禮興' else .081 if east else .108
        for line in strokes[ch]:
            pts = [(x0+(x-.025*y)*size/100,y0+y*size/100) for x,y in line]
            for (x,y),(u,v) in zip(pts,pts[1:]):
                for i in range(33):
                    t = i/32
                    xx,yy = x+(u-x)*t,y+(v-y)*t
                    r = size*weight*(.48+.07*math.sin(t*math.pi))
                    d.ellipse((xx-r,yy-r*.78,xx+r,yy+r*.78),fill=ink)
            x,y = pts[0]
            d.polygon([(x-r,y-1.6*r),(x+1.8*r,y),(x-r,y+r)],fill=ink)

    if east:
        for ch,x,y in [('之',43,42),('興',203,42),('門',43,202),('仁',203,202)]:
            draw_char(ch,x,y,150)
        return im.resize((168,168),Image.Resampling.LANCZOS)
    for i,ch in enumerate('崇禮門'):
        draw_char(ch,49,39+132*i,129)
    return im.resize((168,334),Image.Resampling.LANCZOS).transpose(Image.Transpose.ROTATE_90)


def stones(im,box,course,lengths,tone,spread,rng,old):
    """Coursed granite. Small tone steps, mineral grain, run-off marks and soft joints."""
    x0,y0,x1,y1 = box
    w,h = x1-x0,y1-y0
    seed = np.random.default_rng(rng.randrange(1<<30))

    def cloud(cx,cy):
        grid = Image.fromarray(seed.random((max(2,h//cy),max(2,w//cx))).astype(np.float32))
        return np.asarray(grid.resize((w,h),Image.Resampling.BICUBIC))-.5

    light = np.ones((h,w),np.float32)
    warm = np.zeros((h,w),np.float32)
    for row in range(math.ceil((h-6)/course)):
        top,end = round(3+row*course),min(h-3,round(3+(row+1)*course))
        x = 3
        while x < w-3:
            length = rng.randint(*lengths)
            if row%2 and x==3:
                length //= 2
            if x+length > w-3-lengths[0]*.65:
                length = w-3-x
            block = (slice(top,end),slice(x,x+length))
            k = max(-1.8,min(1.8,rng.gauss(0,1)))
            light[block] = 1+spread*k
            if rng.random() < old:
                light[block] *= .92
                warm[block] = 1
            # A worn arris: bright upper edge, dark bed and end joint.
            light[top+1,x+1:x+length] *= 1.06
            light[end-2,x:x+length] *= .93
            light[top,x:x+length] *= .70
            light[top:end,x] *= .72
            x += length
    light *= 1+.12*cloud(46,34)+.16*cloud(9,60)+.12*cloud(5,5)+.10*cloud(2,2)
    # Edges repeat into the gutter so that the bays join.
    rgb = np.array(tone,np.float32)*light[...,None]*(1-warm[...,None]*np.array((0,.025,.075),np.float32))
    out = np.clip(rgb,0,255).astype(np.uint8)
    out[:3],out[-3:] = out[3],out[-4]
    out[:,:3],out[:,-3:] = out[:,3:4],out[:,-4:-3]
    im.paste(Image.fromarray(out),(x0,y0))


def paint(east):
    im = gate.artwork()
    d = ImageDraw.Draw(im)
    rng = random.Random(1869 if east else 1398)
    plate = plaque(east)
    im.paste(plate,(0,256))
    gate.UV['plaque'] = (3,259,plate.width-6,plate.height-6)
    # The restored wall is paler than the historic central pier, yet still granite.
    gate.UV['restored'] = (345,259,164,162)
    stones(im,(342,256,512,424),21,(30,52),(197,191,180),.045,rng,.06)
    # Older dressings have differently sized and weathered blocks. Do not
    # stretch a single stone over a wall or repeat identical courses in a bay.
    # Photographs show neighbours close in tone, with a few tea-brown blocks.
    stones(im,(0,0,512,256),31.25,(44,106),(186,181,170) if east else (191,182,166),.045,rng,.075)
    # Untinted footings and copings: the same stone, not the pink of the palace set.
    for k,c in [('stone','#bdb6a8'),('grey','#a39d90')]:
        x,y,_,_ = gate.UV[k]
        d.rectangle((x-13,y-11,x+18,y+16),fill=c)
    # Brick parapet and slotted crenellation on the side walls.
    for key,fill in [('rail','#bcb2a1'),('grille','#a89f91')]:
        x,y,w,h = gate.UV[key]
        d.rectangle((x-3,y-3,x+w+2,y+h+2),fill='#d3cbba')
        for j in range(9):
            v = y+j*h/9
            for i in range(13):
                u = x+(i-(j%2)*.5)*w/12
                d.rectangle((max(x,u),v,min(x+w,u+w/12-2),v+h/9-2),fill=fill)
        if key=='grille':
            for a,b in ([(25,39),(61,39),(97,39)] if east else [(32,39),(88,39)]):
                d.rectangle((x+a-5,y+b-6,x+a+5,y+b+7),fill='#352c25')
    # Two decorated upper shutter leaves per swatch, with the white spiral
    # apertures of Sungnyemun, or the framed red and green motif of Dongdaemun.
    for i in range(2):
        x = 256+128*i
        for j,c in [(0,'#391b19'),(6,'#a54230'),(11,'#754232' if east else '#982f20')]:
            d.rectangle((x+j,424+j,x+127-j,551-j),fill=c)
        u,v = x+64,488
        if east:
            d.rectangle((x+14,438,x+113,537),outline='#689478',width=7)
        d.ellipse((u-40,v-40,u+40,v+40),fill='#332723',outline='#c59559',width=3)
        pts = []
        for k in range(56):
            a = k*.133
            r = 34-.56*k
            pts.append((u+r*math.sin(a),v+r*math.cos(a)))
        d.line(pts,fill='#a1bfa2' if east else '#f6e7ce',width=13,joint='curve')
    return im


def parapet(a,b,y,z):
    """Square capstones and dark arrow openings between lime mortar courses."""
    count = math.ceil((b-a)/2.35)
    width = (b-a)/count
    for i in range(count):
        x = a+width*(i+.5)
        stone.box(x,y,z,width-.10,.91,.75,'grille')
        solid.box(x,y+.91,z,width-.04,.14,.86,'stone')


def wings(spec):
    # New pale masonry on the two restored wall arms tapers down at the ends.
    half = spec['baseW']/2
    for wing in spec['wings']:
        sign,length = wing['dir'],wing['len']
        for i in range(5):
            left = half-.2 + (length-3.6 + .9*(i-1) if i else 0)
            right = half-.2 + length-3.6+.9*i
            a,b = sorted([left*sign,right*sign])
            y = spec['baseTop']-1.45-i*1.12
            gate.wall(a,b,-3.8,2.2,y,swatch='restored')
            solid.box((a+b)/2,y-.045,-.8,b-a,.16,6.03,'stone')
            if i==0:
                parapet(a,b,y+.08,1.83)


def ongseong(spec):
    """Match both bounding radii of the existing north opening, including taper."""
    og = spec['ongseong']
    radius,depth,y,n = og['r'],og['thick'],og['h'],og['segs']

    def arc(t,r,h):
        ang = og['a0']+(og['a1']-og['a0'])*t/n
        return (r*math.cos(ang),h,spec['baseD']/2+r*math.sin(ang))

    for i in range(n):
        a,b = i,i+1
        angle = og['a0']+(og['a1']-og['a0'])*(i+.5)/n
        normal = (math.cos(angle),0,math.sin(angle))
        for s,rad in [(1,radius),(-1,radius-depth)]:
            out = tuple(s*k for k in normal)
            for j in range(2):
                lower,upper = -2.5+(y+2.5)*j*.5,-2.5+(y+2.5)*(j+1)*.5
                r = rad-.125*j
                u = (i%3)/3
                stone.panel([arc(a,r,lower),arc(b,r,lower),arc(b,r-.125,upper),arc(a,r-.125,upper)],
                            'granite',out,[(u,0),(u+1/3,0),(u+1/3,1),(u,1)])
        r = radius-.25
        solid.panel([arc(a,r,y),arc(a,r-depth,y),arc(b,r-depth,y),arc(b,r,y)],'vault',UP)
        # Each parapet block follows the tangent. Keep a narrow visible return.
        for lower,h,ro,ri,style,dx in [(y,.68,r,r-.82,'grille',.028),
                                       (y+.68,.13,r+.07,r-.90,'stone',.012)]:
            lo,hi = a+dx,b-dx
            for rad,sign in [(ro,1),(ri,-1)]:
                stone.panel([arc(lo,rad,lower),arc(hi,rad,lower),arc(hi,rad,lower+h),arc(lo,rad,lower+h)],
                            style,tuple(k*sign for k in normal))
            for t,sign in [(lo,-1),(hi,1)]:
                stone.panel([arc(t,ro,lower),arc(t,ri,lower),arc(t,ri,lower+h),arc(t,ro,lower+h)],
                            'grey',(-normal[2]*sign,0,normal[0]*sign))
            solid.panel([arc(lo,ro,lower+h),arc(lo,ri,lower+h),
                         arc(hi,ri,lower+h),arc(hi,ro,lower+h)],'stone',UP)
    for t,direction in [(0,-1),(n,1)]:
        angle = og['a0'] if t==0 else og['a1']
        out = (-math.sin(angle)*direction,0,math.cos(angle)*direction)
        stone.panel([arc(t,radius,-2.5),arc(t,radius-depth,-2.5),
                     arc(t,radius-depth-.25,y),arc(t,radius-.25,y)],'granite',out)


def base(spec):
    w,d,r = spec['baseW']/2,spec['baseD']/2,spec['passW']/2
    top = max(spec['baseTop'],spec['passH']+.84)
    gate.portal(0,r,spec['passH']-r,top=top,dep=d,bosses=False)
    solid.box(0,-.6,0,2*r+.1,.85,2*d+.4,'vault')
    for s in (-1,1):
        a,b = sorted((s*r,s*w))
        gate.wall(a,b,-d,d,top)
        solid.box((a+b)/2+s*.2,-.6,0,b-a+.4,.95,2*d+.7,'grey')
        z = s*(d-.24)
        solid.box(0,top-.02,z,2*w-.30,1.04,.52,'grey')
        solid.box(0,top+.98,z,2*w-.20,.10,.63,'cap')
        for i in range(8):
            x = (i-4)*w/4
            Z = s*(d+.04)
            stone.panel([(x,top,Z),(x+w/4,top,Z),(x+w/4,top+1,Z),(x,top+1,Z)],'rail',(0,0,s))
        for x in (-w*.72,-w*.26,w*.26,w*.72):
            stone.box(x,top-.37,z,.33,.26,1.35,'grey')
            solid.box(x,top-.31,z+.68*s,.16,.13,.04,'shadow')
        for x in (-w+.32,w-.32):
            stone.box(x,top-.13,z,.67,1.38,.69,'stone')
            solid.box(x,top+1.2,z,.76,.15,.83,'cap')
    solid.box(0,top-.05,0,2*w,.16,2*d,'stone')
    if spec['ongseong']:
        ongseong(spec)
    else:
        wings(spec)


def pavilion(level,roof,upper,east,floor=0):
    y,hx,hz = max(level['y'],floor),level['w']/2,level['d']/2
    lintel = roof['y']-.57
    solid.box(0,y-.20,0,hx*2+.69,.29,hz*2+.64,'dark')
    if upper:
        solid.box(0,y,0,2*hx,lintel-y,2*hz,'dark')
    else:
        # The lower gallery is open behind the columns. The upper storey
        # is enclosed with paired spiral shutters between its five bays.
        solid.box(0,y,0,hx*1.72,lintel-y,.26,'dark')
        for x in (-.6*hx,-.2*hx,.2*hx,.6*hx):
            wood.rod((x,y,0),(x,lintel,0),'red',.24,10)
    for short in (False,True):
        bays = 2 if short else level['cols']-1
        w,d = (hz,hx) if short else (hx,hz)
        span = 2*w/bays
        for s in (-1,1):
            front = (s,0,0) if short else (0,0,s)

            def pt(u,h,v):
                return (s*v,h,u) if short else (u,h,s*v)

            def bar(u,h,v,a,b,c,key):
                wood.box(*pt(u,h,v),c if short else a,b,a if short else c,key)

            for j in range(bays+1):
                u = -w+j*span
                if not short or 0<j<bays:
                    wood.rod(pt(u,y,d),pt(u,lintel,d),'red',.25 if upper else .30,10)
                    bar(u,y,d,.59,.24,.59,'stone')
                if j==bays:
                    continue
                for k in range(2):
                    v = u+k*span/2
                    for key,lo,hi in [('lattice',y+.09,lintel-1.23),
                                      ('beam',lintel-1.22,lintel-.84),('beam',lintel-.84,lintel)]:
                        if not upper and key=='lattice':
                            continue
                        wood.panel([pt(v,lo,d+.05),pt(v+span/2,lo,d+.05),
                                    pt(v+span/2,hi,d+.05),pt(v,hi,d+.05)],key,front)
            bar(0,lintel-1.26,d+.11,2*w+.35,.13,.29,'jade')
            bar(0,lintel-.23,d+1.05,2*w+.80,.22,.40,'barge')
            for j in range(3*bays+1):
                u = -w+j*span/3
                bar(u,lintel-1.12,d+.29,.48,.29,.45,'lotus')
                for k in range(3):
                    h = lintel-.86+k*.276
                    bar(u,h,d+.30+.17*k,.27,.19,.88+.36*k,'barge')
                    bar(u,h+.19,d+.59+.30*k,.56+.18*k,.09,.24,'red' if k==1 else 'mint')
    gate.roof(roof['y'],roof['w']/2,roof['d']/2,
              roof['h']-1.80 if upper else roof['h']-.75,
              hx*.65 if upper else hx-.92,0 if upper else hz-.98,
              inner=(hx+.15,hz+.15),rows=(9,5) if upper else (10,5),figures=7 if east else 5)


def build(spec):
    east = bool(spec['ongseong'])
    base(spec)
    pavilion(spec['l1'],spec['roof1'],False,east,spec['passH']+.96)
    pavilion(spec['l2'],spec['roof2'],True,east)
    # The vertical south tablet and square east tablet hang at an angle
    # from the top bracket. Face +Z locally, then rotate with the collision.
    y = spec['roof2']['y']-.58
    h,w = (1.93,.98) if east else (2.54,.66)
    z = spec['l2']['d']/2+1.57
    p = [(-w,y-h,z),(w,y-h,z),(w,y,z+.31),(-w,y,z+.31)]
    # Rotate the vertical tablet on the atlas to avoid blurry mip levels.
    uv = None if east else [(1,0),(1,1),(0,1),(0,0)]
    gilt.panel(p,'plaque',(0,0,1),uv)
    for i in range(4):
        a,b = p[i-1],p[i]
        solid.panel([a,b,(b[0],b[1],b[2]-.35),(a[0],a[1],a[2]-.35)],'dark',
                    [(-1,0,0),(0,-1,0),(1,0,0),UP][i])
    wood.box(0,y-.23,z+.05,2*w+.48,.17,.31,'barge')


if __name__=='__main__':
    key = sys.argv[sys.argv.index('--')+1]
    specs = json.loads((gate.ROOT/'public/data/landmarks-meta.json').read_text())['specs']['HANYANG_GATE_SPECS']
    spec = specs[key]
    gate.export(model=lambda:build(spec),paint=lambda:paint(bool(spec['ongseong'])),
                output=gate.OUT.with_name(key+'.glb'),yaw=spec['ry'])
