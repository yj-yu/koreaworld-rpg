"""Samseong Station, Parnas Tower and Grand InterContinental Seoul Parnas.

Run Blender from the repository root with station_parnas.py. See
station_parnas.md for views, placement, sources and the inferred details.
The daylight and evening regions share a single small, local RGB atlas.
"""
import math
from math import sin, exp
from pathlib import Path
import random
import subprocess
import sys
import tempfile

import bpy
from PIL import Image, ImageDraw, ImageFont, ImageOps

sys.path.insert(0, str(Path(__file__).resolve().parent))
from station_coex import Layer, UV, SIZE, FONT
from station_access import Ground, SITE, rect

# The sign and the lit rooms occupy separate UVs within the same image.
# Colours are authored in sRGB. Blender exports one copy of the atlas.
silver = Layer('Parnas trims and fins', .33, .25)
tower = Layer('Low iron glazing', .193, .04, 2.41)
ceramic = Layer('Travertine and portico', .47, .07, 1.85)
rng = random.Random(521)
black = (3, 6, 10)


def tone(col, k):
    return tuple(min(255, max(0, round(c*k))) for c in col)


def mix(a, b, t):
    return tuple(round(x + (y-x)*t) for x, y in zip(a, b))


def hotel_room(d, x, y, w, h, light, blind):
    """Vertical curtain pleats and the small light behind them."""
    k = rng.uniform(.9, 1.05)
    d.rectangle((x,y,x+w-1,y+h-1),tone(light,.63*k))
    d.rectangle((x+1,y+1,x+w-2,y+2),tone(light,k))
    if blind:
        d.rectangle((x,y,x+w-1,y+blind),tone(light,.4))
        for j in range(0,blind,2):
            d.line((x,y+j,x+w-1,y+j),tone(light,.56))
    for i in (0, 1):
        n = rng.randint(1, w//3)
        b = x+i*(w-n)
        d.rectangle((b,y,b+n-1,y+h-1),tone(light,.23))
        for j in range(0,n,3):
            d.line((b+j,y+1,b+j,y+h-1),tone(light,.47))
    d.ellipse((x+w//2-2,y+3,x+w//2+1,y+6),tone(light,1.34))


def office_after_dark(side):
    """Two different tenant layouts at roughly the aspect seen from the avenue."""
    im = Image.new('RGB', (192,432), (5,11,19))
    d = ImageDraw.Draw(im)
    # An independent stream keeps the hotel curtains and lobby unchanged.
    lamps = random.Random(17609 + side*12281)
    for j in range(36):
        y = j*12
        hue = lamps.choice([(254,227,172), (222,239,250), (249,241,211), (248,224,182)])
        probability = lamps.uniform(.035,.36)
        # The cover cap picks up a narrow strip of reflected streetlight.
        # Clear glazing in the upper half. Darker spandrels face the hotel.
        edge = .38+.34*math.exp(-((j-10)/10)**2)
        if side:
            edge *= .72
        d.line((0,y+10,191,y+10),tone((87,119,154),edge))
        d.line((0,y+11,191,y+11),(6,10,15))
        if j in (0,1,2,14,35):
            # The illuminated crown reads against dark mechanical floors.
            for a in range(0,12,3):
                d.line((0,y+a,191,y+a),(28,40,55))
            continue
        if j in ((3,8,20,26,33) if side else (3,9,19,23,30)):
            probability = .68
        run = 0
        for col in range(32):
            x = col*6
            if not run:
                run = lamps.randint(2,7)
                tenant = lamps.random() < probability
                colour = hue if lamps.random() < .78 else lamps.choice([(247,163,80),(210,233,255)])
            run -= 1
            c = (9,17,25) if lamps.random() < .73 else (18,25,34)
            sky = math.exp(-((j-10)/11)**2)
            glint = sky*math.exp(-((col+3)/14)**2) if not side else .07
            c = mix(c,(181,141,125),glint*.31)
            d.line((x+5,y,x+5,y+9),tone((57,81,111),edge))
            d.rectangle((x,y+1,x+4,y+8),c)
            if not (tenant and lamps.random() > .18 or lamps.random() < .045):
                continue
            k = lamps.uniform(.74,1.31)
            h = lamps.choice([2,2,2,3,3])
            d.rectangle((x,y+1,x+4,y+8),tone(colour,.12*k))
            d.rectangle((x,y+1,x+4,y+h),tone(colour,k))
            d.line((x+1,y+2,x+4,y+2),tone(colour,1.45*k))
            if lamps.random()<.45:
                # A low partition and the small blue light of a monitor.
                d.line((x+1,y+6,x+2,y+6),tone((116,169,210),.77*k))
                d.line((x+1,y+7,x+2,y+7),tone(colour,.085))
            if lamps.random()<.24:
                for a in range(3,8,2):
                    d.line((x,y+a,x+4,y+a),tone(colour,.24))
            d.line((x+2,y,x+2,y+9),tone(colour,.042*k))
            d.line((x,y+9,x+4,y+9),tone(colour,.12*k))
    return im


def glazing(use):
    # Keep the two occupancies independent when the office layout changes.
    rng.seed(521 if use=='office' else 22203)
    office = use=='office'
    columns, floors, width, height = (32, 36, 15, 12) if office else (24, 20, 20, 11)
    day = Image.new('RGB', (columns*width, floors*height))
    a = ImageDraw.Draw(day)
    if not office:
        night = Image.new('RGB', day.size, black)
        e = ImageDraw.Draw(night)
    # Broken reflections of the podiums and nearby towers. The actual sky
    # highlight continues to move with the camera via the PBR material.
    skyline = [rng.uniform(.15,.34) for _ in range(9)]
    reflected = [rng.randrange(100) for _ in range(9)]
    for j in range(floors):
        h = (floors-j-.5)/floors
        loft = j in (0, 1, 14, 35) if office else j in (0, 3, 19)
        threshold = rng.uniform(.16,.54) if not office else None
        run = 0
        for i in range(columns):
            x, y = i*width, j*height
            u = (i+.5)/columns
            sky = mix((87,140,176),(186,223,245),h**.65) if office else mix((85,87,102),(155,160,173),h)
            # Dark cross street, sunlight in the gap, a taller neighbour
            # and a narrow reflection of its bright edge on the curtain wall.
            band = int(u*9)
            ridge = skyline[band] + (.31 if .56<u<.73 else .17 if u<.23 else 0)
            base = sky
            if h < ridge:
                cool = reflected[band] % 2
                shade = (49,81,118) if cool else (103,98,109)
                base = mix(shade, sky, .17+.09*sin(u*26))
            elif abs(u-.74)<.06 and h<.66:
                base = mix(base,(247,227,206),.58)
            elif .235<u<.57 and h<.54:
                base = mix(base,(245,221,195),.66*exp(-((h-.404-u*.12)/.126)**2))
            if not office:
                base = mix(base, (187,168,151) if (i+j)%4==1 else (85,100,115), .24)
            pane = tone(base,rng.uniform(.95,1.09)*(.965+.048*sin(i*.51+h*2.9)))
            if office:
                # A low-reflectance blue coating between narrow, pale cover caps.
                # Avoid a double sky reflection when the PMREM is bright at dusk.
                pane = tone(pane, .591+.046*sin((j+i)*1.9))
                if j<=2: pane = tone(pane,.69)
            if not office:
                if not run:
                    run = rng.randint(1, 2)
                    illuminated = not loft and rng.random()<threshold
                    if illuminated:
                        light = tone((242,165,94),rng.uniform(.55,1.04))
                    else:
                        light = tone((26,32,41),rng.uniform(.72,1.2))
                run -= 1
            a.rectangle((x,y,x+width-1,y+height-1),pane)
            if h<ridge:
                # Distorted, discontinuous storeys in the reflected street.
                shift = (i+reflected[band])%3
                stride = 3+reflected[band]%4
                for v in range(shift,height,stride):
                    a.line((x,y+v,x+width-1,y+v),tone(pane,1.31))
                    a.line((x+shift+1,y+v,x+width-4,y+v),tone(pane,1.56))
                for v in range(shift+1,width,5):
                    a.line((x+v,y+1,x+v,y+height-3),tone(pane,.73))
            if not office or (not loft and ((j*17+i*13)%29<3)):
                shade = 2+(i*3+j)%max(2,width//2)
                start = x if (i+j)%3 else x+width-shade
                a.rectangle((start,y+1,start+shade-1,y+height-3),tone(mix(pane,(206,190,176),.33),.88))
                for r in range(0,shade,3):
                    a.line((start+r,y+1,start+r,y+height-3),tone(pane,.74))
            if not loft:
                a.line((x+2,y+1,x+width-2,y+1),tone(pane,1.24))
                # The street and hotel reflect differently on adjacent modules.
                if not office or rng.random() < .18:
                    a.rectangle((x+2,y+2,x+4,y+height-3),tone(pane,.69))
                if not office:
                    if illuminated:
                        hotel_room(e,x+1,y+1,width-2,height-3,light,rng.choice([0,0,0,1,2,4]))
                    else:
                        e.rectangle((x+1,y+1,x+width-2,y+height-3),light)
            else:
                for v in range(y,y+height,3):
                    a.line((x,v,x+width-1,v),tone(pane,.72))
                    if not office:
                        e.line((x,v,x+width-1,v),tone((62,87,113),.66))
            trims = [(a,pane,1)]
            if not office:
                trims.append((e,light,.4))
            for d, c, f in trims:
                d.line((x,y,x,y+height-1),tone(c,.53*f))
                d.line((x+width-1,y,x+width-1,y+height-1),tone(c,1.22*f))
                if office:
                    d.line((x+width//2,y,x+width//2,y+height-2),tone(c,.74*f))
                d.line((x,y+height-2,x+width-1,y+height-2),tone(c,.57*f))
                d.line((x,y+height-1,x+width-1,y+height-1),tone(c,1.29*f))
            if not office:
                # The hotel mirrors the darker mass across the side street.
                a.line((x,y+height-2,x+width-1,y+height-2),tone(pane,.32))
            if office and not loft:
                a.line((x,y+height-1,x+width-1,y+height-1),tone(pane,.22))
                a.line((x,y+height-2,x+width-1,y+height-2),tone(pane,1.66))
                a.line((x,y+height-3,x+width-1,y+height-3),tone(pane,.34))
                a.line((x+1,y+3,x+1,y+height-4),tone(pane,.51))
                # Distinct lines over the panels, especially on a glancing view.
                a.line((x+width//2,y+1,x+width//2,y+height-4),tone(pane,.51))
    if office:
        return day, office_after_dark(0), office_after_dark(1)
    return day.point(lambda v:round(.745*v)), night.point(lambda v:round(.81*v))



def lobby(night):
    """Two levels beneath the tower and the hotel porte cochere."""
    im = Image.new('RGB',(360,176))
    d = ImageDraw.Draw(im)
    for y in range(176):
        f = y / 175
        if f < .46:
            glow = 1-.37*f/.46
            color = (201,160,106) if night else (79,103,114)
        elif f < .88:
            glow = .37+.63*math.exp(-((f-.72)/.13)**2)
            color = (213,143,75) if night else (84,89,87)
        else:
            glow = 1.2-(f-.88)*4.
            color = (71,47,28) if night else (75,84,85)
        d.line((0,y,359,y),tone(color,glow))
    # Receding lines in the ceiling, a mezzanine and vertical flutes.
    steel = (11,13,14) if night else (46,58,62)
    brass = (250,205,137) if night else (199,176,126)
    for x in range(-138, 500, 35):
        d.line((x,0,(x+260)*.4,75),steel,2)
    for y in (14,41,57):
        for x in range(3,363,45):
            d.rounded_rectangle((x,y,x+22,y+3),1,brass)
    for x in range(0,360,6):
        d.line((x,76,x,151),tone(steel,1.8))
    for x in (33,150,260):
        d.rectangle((x-18,68,x+18,155),tone(steel,1.5))
        d.rectangle((x-9,82,x+9,137),tone(brass,.59))
        d.line((x-9,82,x+9,82),brass,3)
    d.rectangle((0,52,359,65),tone(steel,1.2))
    d.line((0,53,359,53),brass,2)
    d.rectangle((82,124,228,154),tone(steel,2))
    d.line((82,124,228,124),brass,3)
    for x in range(8,360,37):
        d.rectangle((x,0,x+2,175),steel)
        d.line((x+3,0,x+3,175),tone(brass,.54))
        if (x//37)%3==1:
            d.line((x+15,69,x+15,152),steel,2)
            d.line((x+20,69,x+20,152),steel,2)
        d.line((x,156,x+36-rng.randint(0,9),156),tone(brass,.6),1)
    return im


def artwork():
    """An original folded silk pattern. The display content changes in real life."""
    im = Image.new('RGB',(96,296),(18,32,61))
    d = ImageDraw.Draw(im)
    # Pearl and saffron folds run the full height of the real corner screen.
    for y in range(296):
        d.line((0,y,95,y),tone((54,103,159),.24+.7*math.cos(y/57)**4))
    for j in range(118):
        p = j/117
        c = mix((74,183,225),(255,186,79),p)
        c = mix(c,(255,253,240),.89*math.exp(-((p-.64)/.32)**2))
        k = .71+.64*math.sin(p*math.pi*4.3)**2
        pts = []
        for y in range(-3,300,2):
            x = 44+34*math.cos(y*.021+1.13*p)+(p-.5)*(58+51*math.sin(y*.044))
            pts.append((round(x),y))
        d.line(pts,tone(c,k),3)
    for j in range(760):
        x = j*43%95
        y = j*169%295
        d.point((x,y),mix(im.getpixel((x,y)),(246,245,234),.68*(x/95)**2))
    for y in range(8,296,9):
        for x in range(96):
            d.point((x,y),tone(im.getpixel((x,y)),.68))
    return im


def lightbox(w,h,kind):
    """Original screen artwork. Colour and luminance vary on each elevation."""
    im = Image.new('RGB',(w,h))
    for y in range(h):
        v = y/(h-1)
        for x in range(w):
            u = x/(w-1)
            if kind==0:
                # A field of amber silk, with the LED cabinets visible up close.
                a = .5+.5*sin(10*v+2.43*u+.9*sin(9*u-13*v))
                b = .5+.5*math.cos(v*7-u*2)
                c = mix((210,92,24),(255,239,163),.29*a+.71*b)
                c = tone(c, (.96+.10*math.cos(u*23))*(.38 if y%16 in (0,1) else 1))
            elif kind==1:
                c = mix((13,19,45),(235,246,254),math.exp(-((v-.3-.21*math.cos(u*7))/.14)**2))
                c = mix(c,(255,168,77),.8*math.exp(-((v-.77+.32*u)/.073)**2))
            else:
                # A pale fan of paper panels beneath the high ribbon.
                phi = math.atan2(u-.55,1.1-v)
                c = mix((110,197,220),(255,250,237),.57+.42*math.cos(phi*25+1.4*v))
                c = tone(c,1.15-.33*(v>.87))
            im.putpixel((x,y),tone(c,.56 if x%26==0 else .88 if y%3==0 else 1))
    return im


def court_atlas(place):
    """The well, granite joints and contact lighting use separate UVs."""
    r = random.Random(519)
    for sign in (0,1):
        well = Image.new('RGB',(108,106))
        for i in range(108):
            for j in range(106):
                x,z = (i-53.5)/10,(j-52.5)/10
                a = math.hypot(x,z)
                # Recessed square lights beneath a steel glass grid.
                p, q = (x+.35*z)%1.86,(z-.35*x)%1.86
                f = min(p,1.86-p,q,1.86-q)
                if a>4.79:
                    col = (25,24,19) if sign else (66,75,79)
                elif a>4.58:
                    col = (94,79,57) if sign else (150,136,113)
                elif f<.087:
                    col = (22,20,19) if sign else (54,67,73)
                else:
                    light = .66+.35*exp(-((p-.85)**2+(q-.92)**2))
                    if sign:
                        col = tone((209,193,149),light*(1.32 if a>4.22 else 1))
                    else:
                        col = mix((57,100,115),(197,218,212),light*.73)
                well.putpixel((i,j),tone(col,r.uniform(.96,1.04)))
        place('well'+str(sign),well,792+116*sign,447)
    slab = Image.new('RGB',(108,106))
    for j in range(106):
        for i in range(108):
            n = i//9+19*(j//6)
            k = 160+round(6*sin(n*8.7))+r.choice((-4,-2,0,2,4))
            if i%9==0 or j%6==0: k -= 17
            if i%36==0 or j in (0,54,105): k -= 22
            if i%9==1: k += 5
            slab.putpixel((i,j),(k+2,k+1,k))
    place('granite',slab,792,561)
    glow = Image.new('RGB',slab.size)
    # The non-repeating window wash follows the actual tower turn. The
    # stone repeats below it independently across the terrain seams.
    for j in range(106):
        for i in range(108):
            x, z = 132*i/107-59,105*j/105-22
            def pool(a,b,w,h):
                return exp(-((x-a)/w)**2-((z-b)/h)**2)
            light = sum(.86*pool(63,v,3.4,3.9) for v in range(-21,9,7))
            light += sum(.75*pool(u,14,3.5,5.2) for u in range(26,61,7))
            light += sum(.78*pool(u,56,4.8,5.2) for u in range(-41,3,9))
            light += .52*pool(24,26,3.5,10)+.24*pool(44,17,26,10)
            light += .71*pool(12,43,7,6)+.85*pool(-50,43,6,6)
            white = .78*pool(54,55,7.5,7)+.24*pool(72,8,4.2,21)
            white += .19*pool(57,70,9,12)+.15*pool(-8,73,21,7)
            dot = sum(.55*pool(u,v,1.9,1.7) for u,v in BED_LIGHTS)
            glow.putpixel((i,j),tuple(min(255,round(9+w*light+t*white+b*dot))
                                      for w,t,b in [(169,164,138),(112,179,101),(49,189,56)]))
    place('court-glow',glow,908,561)
    # Distinct sun and shadow at the edge of the raised beds. The dapple
    # is shared with the broad pine crowns above the passenger garden.
    for i,key in enumerate(('soil','foliage','pines')):
        leaf = Image.new('RGB',(110,30))
        for x in range(110):
            for y in range(30):
                col = [(82,69,53),(70,94,51),(60,91,62)][i]
                light = r.uniform(.6,1.28)*(.89+.25*sin(.23*x+.53*y))
                if i:
                    light *= 1.27-y*.022
                    if r.random()<.04: col = (125,143,72)
                leaf.putpixel((x,y),tone(col,light))
        place(key,leaf,372+120*i,941)
    roof = Image.new('RGB',(262,37),'#344459')
    d = ImageDraw.Draw(roof)
    for x in range(262):
        c = tone((85,107,123),.78+.15*sin(x*.091)+.1*sin(x*.031))
        d.line((x,0,x,36),c)
        if x%11==0: d.line((x,0,x,36),'#36434b')
        if x%11==1: d.line((x,0,x,36),'#8393a0')
    for y in range(1,37,9):
        d.line((0,y,261,y),'#343b47')
        d.line((0,y+1,261,y+1),'#8295a0')
    place('canopy',roof,747,982)


def atlas():
    dst = Image.new('RGB',(SIZE,SIZE),black)

    def place(name,im,x,y,grid=None):
        w,h = im.size
        # Four duplicated edge pixels for each region keep the mullions
        # and the office light map together through the first mip levels.
        tile = ImageOps.expand(im,4)
        for i in range(4):
            tile.paste(im.crop((0,0,1,h)),(i,4))
            tile.paste(im.crop((w-1,0,w,h)),(4+w+i,4))
            tile.paste(tile.crop((0,4,w+8,5)),(0,i))
            tile.paste(tile.crop((0,h+3,w+8,h+4)),(0,h+4+i))
        assert x>=4 and y>=4 and x+w+4<=SIZE and y+h+4<=SIZE
        dst.paste(tile,(x-4,y-4))
        UV[name]=(x+.5,y+.5,w-1,h-1)
        if grid:
            cols,rows=grid
            UV[name]=(x,y,w,h)
            assert w%cols==0 and h%rows==0

    for use,y,grid in [('office',5,(32,36)),('hotel',447,(24,20))]:
        for i,im in enumerate(glazing(use)):
            x = 5 if not i else 495+(i-1)*208
            if use=='hotel' and i:
                # Twelve samples per night window leave space for the
                # forecourt. The original daytime mullions remain intact.
                im = im.resize((288,220),Image.Resampling.LANCZOS)
            place(use+str(i),im,x,y,grid)
    court_atlas(place)
    place('lantern',lightbox(108,226,0),909,5)
    place('silkband',lightbox(108,58,1),909,239)
    place('paper',lightbox(108,124,2),909,305)
    place('lobby',lobby(False),5,677)
    place('welcome',lobby(True),375,677)
    place('ribbon',artwork(),746,677)
    # A narrow glazing channel continued into the plinth and crown.
    for i,(a,b) in enumerate([((52,86,115),(131,171,202)),((14,24,34),(36,60,83))]):
        slit = Image.new('RGB',(71,296))
        for y in range(296):
            for x in range(71):
                u = x/70
                k = .55 if x%7==0 or y%12==0 else 1
                if .32<y/296<.37 or .67<y/296<.72: k *= .78
                if x%7==1: k *= 1.34
                slit.putpixel((x,y),tone(mix(a,b,.5*u+.5*(1-y/295)),k))
        # Amber reveal high above the avenue. The 14 ledges correspond to
        # the adjacent office modules. The dark crown holds the sign above.
        if i:
            d = ImageDraw.Draw(slit)
            for j in range(14):
                y=round(j*296/14)
                d.rectangle((0,y,70,y+20),(10,14,19))
                for bay in range(7):
                    x=bay*10
                    active = 2 <= j <= 12 and (j*11+bay*5)%23 not in (0,6,7,8,9,17)
                    warm = (255,182,91) if j<9 else (244,207,142)
                    scale = (.91 if j in (3,6,10) else .64) if active else .09
                    d.rectangle((x+1,y+1,x+9,y+16),tone(warm,scale*.49))
                    d.rectangle((x+1,y+2,x+9,y+6),tone(warm,scale))
                    d.line((x+1,y+5,x+8,y+5),tone(warm,scale*1.5))
                    if active and (bay+j)%3:
                        d.rectangle((x+2,y+11,x+6,y+14),tone(warm,scale*.2))
                d.line((0,y+17,70,y+17),(38,47,56))
        else:
            slit = slit.point(lambda v:round(.61*v))
        place('recess'+str(i),slit,852+82*i,677)
    # Two signs near the crown. Plain raised lettering, with the glass
    # retained between the strokes. Use the hotel panels only for artwork.
    for i in (0,1):
        m = Image.new('L',(1440,264))
        d = ImageDraw.Draw(m)
        f = ImageFont.truetype(FONT,229)
        for j,c in enumerate('PARNAS'):
            d.text((123+237*j,119),c,245,font=f,anchor='mm')
        m=m.resize((360,66),Image.Resampling.LANCZOS)
        base = (57,88,112) if not i else (8,15,20)
        im = Image.new('RGB',m.size,base)
        d=ImageDraw.Draw(im)
        for x in range(0,360,18):
            d.line((x,0,x,65),tone(base,.55),2)
            d.line((x+2,0,x+2,65),tone(base,1.36))
        for y in range(7,66,18):
            d.line((0,y,359,y),tone(base,1.34),2)
        im.paste((19,30,42), (3,4),m)
        im.paste((242,241,226) if not i else (255,255,254), (0,0),m)
        place('name'+str(i),im,5+370*i,862)

    shades = dict(steel='#7e96a6',shadow='#28363f',iron='#484b50',
                  brass='#a6895e',dark='#151f29',stone='#b9afa5',
                  brown='#60524c',refl='#aac0ca',silk='#f9cb87',
                  warm='#834c23',mist='#556e81',gray='#87888b',
                  void=black,cream='#faf2dd',salt='#96a3aa',amber='#b48049')
    for n,(key,col) in enumerate(shades.items()):
        place(key,Image.new('RGB',(14,30),col),5+22*n,941)
        x,y,w,h = UV[key]
        UV[key] = (x+w*.5,y+h*.5,0,0)
    for i in (0,1,2):
        mm = Image.new('RGB',(236,37))
        d = ImageDraw.Draw(mm)
        for y in range(37):
            if i==0:
                c = (48,58,62) if y%4==0 else (101,114,117)
            elif i==1:
                c = (69,54,45) if y%5==0 else (132,109,82)
            else:
                c = tone((148,159,161),.83+.17*math.cos(y*.35))
            d.line((0,y,235,y),c)
        for x in range(1,236,26):
            d.line((x,0,x,36),(46,49,52))
        place(['louver','batten','tile'][i],mm,5+245*i,982)
    return dst


def frame(x,z,nx,nz):
    """Positive u runs to the right as viewed from the street."""
    return lambda u,y,d:(x + nz*u + nx*d, y, z - nx*u + nz*d)


def face(layer,p,left,right,bottom,top,d,key,lit=None,uv=None,uv2=None):
    a,b,c = p(0,0,1)
    x,_,z = p(0,0,0)
    layer.panel([p(left,bottom,d),p(right,bottom,d),p(right,top,d),p(left,top,d)],
                (a-x,b,c-z),key,uv=uv,lit=lit,uv2=uv2)


def crop(a,b,c,d):
    return [(a,c),(b,c),(b,d),(a,d)]


def solid_ring(layer,x,z,a,b,w,h,y,key):
    for sign in (-1,1):
        layer.box(x,y,z+sign*(b-w/2),2*a,h,w,key)
        layer.box(x+sign*(a-w/2),y,z,w,h,2*b-2*w,key)


def portal(p,x,y,w,h,d=0):
    """Thin stainless reveals, recessed glass and paired doors."""
    for s in (-1,1):
        silver.box(x+s*w*.5,y,.15+d,.14,h,.44,'shadow',p)
    silver.box(x,y+h-.19,.20+d,w,.24,.55,'iron',p)
    face(ceramic,p,x-w*.49,x+w*.49,y,y+h-.19,d+.02,'lobby','welcome',
         crop(.29,.60,.2,.61))
    for s in (-1,0,1):
        silver.box(x+s*w*.30,y,.21+d,.083,h-.2,.09,'steel',p)
    for s in (-1,1):
        silver.box(x+s*.15,y+.64,.27+d,.045,1.04,.08,'brass',p)
    face(ceramic,p,x-w*.45,x+w*.45,y+h-.18,y+h-.106,d+.481,'cream','silk')


def tower_wall(p,W,side):
    # Street views show a swept-in lower panel on the south side and a
    # high indentation toward the south end of the Yeongdong-daero side.
    half = W*.5
    base,cap = 13.4,183
    def uv(x,y):
        return (x/W+.5,(y-base)/(cap-base))

    def pane(coords):
        tower.panel([p(x,y,0) for x,y in coords],
                    tuple(a-b for a,b in zip(p(0,0,1),p(0,0,0))),
                    'office0', [uv(x,y) for x,y in coords], 'office2' if side%2 else 'office1')

    def row(x1,x2,y1,y2):
        pane([(x1,y1),(x2,y1),(x2,y2),(x1,y2)])

    lower = side==0
    if lower or side==1:
        # Four tapered jambs with a real recess, visible even from below.
        if lower:
            bottom,top=base,92
            left,right=-17.7,15.6
            dL,dR=-13,14.65
            inset0,inset1=-3.55,-.38
            row(-half,half,top,cap)
        else:
            bottom,top=117.5,cap
            left,right=-13.4,-1.2
            dL,dR=-14.7,4.2
            inset0,inset1=-.45,-3.1
            row(-half,half,base,bottom)
        pane([(-half,bottom),(left,bottom),(dL,top),(-half,top)])
        pane([(right,bottom),(half,bottom),(half,top),(dR,top)])
        normal=tuple(a-b for a,b in zip(p(0,0,1),p(0,0,0)))
        pts=[p(left,bottom,inset0),p(right,bottom,inset0),p(dR,top,inset1),p(dL,top,inset1)]
        # Slight cross fall in the side panels is intentional.
        if lower:
            # The street-facing reveal continues the occupied floors. Map
            # each corner onto the storeys behind it, across the tapered edge.
            section = [(left,bottom),(right,bottom),(dR,top),(dL,top)]
            tower.panel(pts,normal,'recess0',lit='office1',
                        uv2=[uv(x,y) for x,y in section])
        else:
            tower.panel(pts,normal,'recess0',lit='recess1')
        for a,b,s in [(left,dL,1),(right,dR,-1)]:
            out=tuple(i-j for i,j in zip(p(s,0,0),p(0,0,0)))
            silver.panel([p(a,bottom,0),p(a,bottom,inset0),p(b,top,inset1),p(b,top,0)],out,'iron')
            silver.panel([p(a,bottom,.04),p(a-.38*s,bottom,.04),p(b-.38*s,top,.04),p(b,top,.04)],normal,'steel')
        for y,a,b,d,sy in [(bottom,left,right,inset0,1),(top,dL,dR,inset1,-1)]:
            silver.panel([p(a,y,d),p(b,y,d),p(b,y,0),p(a,y,0)],(0,sy,0),'iron')
        # Glazing ribs follow the inclining surface. A folded edge catches
        # the sun when viewed nearly parallel to the glass.
        for j in range(1,12 if lower else 7):
            u=j/(12 if lower else 7)
            a=left*(1-u)+right*u
            b=dL*(1-u)+dR*u
            silver.panel([p(a-.08,bottom,inset0+.115),p(a+.08,bottom,inset0+.115),
                          p(b+.08,top,inset1+.115),p(b-.08,top,inset1+.115)],normal,'mist')
        levels = 17 if lower else 14
        for j in range(1, levels):
            t=j/levels
            y=bottom+(top-bottom)*t
            a=left*(1-t)+dL*t
            b=right*(1-t)+dR*t
            d=inset0*(1-t)+inset1*t
            silver.box((a+b)*.5,y,d+.018,b-a,.19,.17,'shadow',p,wall=True)
    else:
        row(-half,half,base,cap)
    for j in range(1,37):
        y=base+(cap-base)*j/36
        if (lower and y<92) or (side==1 and y>=117.5):
            t=(y-bottom)/(top-bottom)
            strips=[(-half,left*(1-t)+dL*t),(right*(1-t)+dR*t,half)]
        else:
            strips=[(-half,half)]
        for a,b in strips:
            # Continuous, very fine horizontal covers on the slab edges.
            key='steel' if side==0 else 'mist'
            silver.box((a+b)*.5,y-.067,.036,b-a,.135,.11,key,p,wall=True)
            if j in (1,21,34):
                silver.box((a+b)*.5,y-.44,.087,b-a,.37,.23,'shadow',p)
    for sign in (-1,1):
        silver.box(sign*(half-.114),base,.095,.228,cap-base,.19,'refl',p)
    if side<2:
        # Both signs are visible in the Hyatt view. Apply a glass back in
        # the same strip, with a separate night mask for the letter faces.
        centre,width=(1.1,24.8) if lower else (14.25,18.5)
        face(tower,p,centre-width/2,centre+width/2,170.55,176.03,.57,'name0','name1')

    if side==1:
        # The corner has two inset screens in the evening views. A thin
        # side return keeps the LED cabinets from floating above the glass.
        x0, x1 = -half+.2, -half+6.9
        for lo,hi,key in [(22.96,41.46,'lantern'), (13.9,17.98,'silkband')]:
            silver.box((x0+x1)/2,lo-.14,.164,x1-x0+.28,hi-lo+.28,.36,'iron',p)
            face(ceramic,p,x0,x1,lo,hi,.385,key)
            for a in (x0,x1):
                silver.box(a,lo,.388,.077,hi-lo,.13,'shadow',p)
        for j in range(4):
            silver.box(x0+(j+.5)*(x1-x0)/4,22.96,.4,.075,18.5,.08,'shadow',p)
    # Two-storey atrium. Slightly offset structural piers give the corner
    # a lit gap without extending the ground footprint.
    # The east pavement is about 1.5 m lower than the tower anchor.
    # Set each pair of doors above the sampled pavement on its own side.
    floor = .13 if side==0 else -1.36
    soffit = floor+4.72
    face(ceramic,p,-half,half,floor,base,-1.44,'lobby','welcome')
    for i in range(-8,9):
        silver.box(half*i/8,floor-.19,-1.19,.10,base-floor+.19,.32,'shadow',p)
    for i in range(-3,4):
        x=i*W/7
        silver.box(x,floor-.12,-.67,.93,base-floor+.12,.95,'mist',p)
        silver.box(x,floor-.1,-.17,.74,base-floor+.1,.06,'steel',p)
        face(ceramic,p,x-.27,x+.27,floor+.18,floor+1.76,-.118,'brass','silk')
    silver.box(0,soffit+.05,-.82,W,.49,1.34,'iron',p)
    silver.box(0,13.01,-.51,W,.39,2.24,'shadow',p)
    face(ceramic,p,-half,half,12.99,13.105,.62,'brass','silk')
    if side in (0,1):
        portal(p,W/14,floor,4.72,4.27,-1.362)
        portal(p,-W/14,floor,4.72,4.27,-1.362)
        silver.box(0,soffit,1.04,20.9,.53,4,'iron',p)
        silver.box(0,soffit+.53,1.04,21.04,.13,4.15,'steel',p)
        for i in range(-5,6):
            silver.box(i*1.83,soffit-.17,1.23,.11,.17,3.7,'brass',p)
            underside(p,i*1.83+.19,soffit-.062,1.1,.08,3.33)
        for j in (-1,1):
            silver.box(10.3*j,floor-1,2.69,.21,5.72,.21,'steel',p)
        # Level sill below both door pairs, then shallow granite treads.
        silver.box(0,floor-1.65,-.54,12.61,1.65,1.92,'tile',p)
        for j in range(5 if lower else 1):
            silver.box(0,floor-1.64-.141*(j+1),.585+.324*j,12.72+.078*j,1.64,.338,'tile',p)
        # Where the soffit turns back, shelter light washes the end piers.
        for side_u in (-1,1):
            u=side_u*10.3
            face(ceramic,p,u-.089,u+.089,floor+.46,soffit-.18,2.818,'refl','warm')
        face(ceramic,p,-10.26,10.26,soffit+.21,soffit+.248,3.061,'brass','silk')
    silver.box(0,-3.8,-1.368,W,floor+3.8,2.51,'tile',p)



def office():
    x,z=33.88,-16.53
    a,b=26.39,27.01
    corner=1.36
    faces = [(frame(x,z+b,0,1),2*(a-corner)),
             (frame(x+a,z,1,0),2*(b-corner)),
             (frame(x,z-b,0,-1),2*(a-corner)),
             (frame(x-a,z,-1,0),2*(b-corner))]
    for i,(p,w) in enumerate(faces):
        tower_wall(p,w,i)
    for ix in (-1,1):
        for iz in (-1,1):
            p=frame(x+ix*(a-corner*.5),z+iz*(b-corner*.5),ix/math.sqrt(2),iz/math.sqrt(2))
            w=corner/math.sqrt(2)
            face(tower,p,-w,w,13.4,183,0,'office0','office1',crop(.001,.034,0,1))
            face(silver,p,-w,w,-3.8,13.4,0,'mist')
            silver.box(0,1.62,.035,.56,11.47,.23,'steel',p)
    # Roof screens visible from the upper floors of the World Trade Center.
    silver.box(x,178.72,z,2*a-2.7,.56,2*b-2.7,'iron')
    for i,(p,width) in enumerate(faces):
        if i==1:
            # Turn the coping into the notch rather than bridging over air.
            for lo,hi in [(-width*.5,-14.7),(4.2,width*.5)]:
                silver.box((lo+hi)*.5,182.71,0,hi-lo,.29,.35,'refl',p)
            silver.box(-5.25,182.71,-3.14,19.02,.29,.32,'steel',p)
            for u in (-14.7,4.2):
                silver.box(u,182.71,-1.45,.27,.29,3.24,'steel',p)
        else:
            silver.box(0,182.71,0,width,.29,.35,'refl',p)
    silver.box(x,179.23,z,20,3.34,25,'shadow')
    silver.box(x,182.57,z,20.43,.43,25.41,'gray')
    for sign in (-1,1):
        for i in range(6):
            silver.box(x+sign*16.52,179.29,z+i*5.52-13.8,7,2.36,4.65,'louver')
            silver.box(x+sign*16.52,181.65,z+i*5.52-13.8,6.18,.17,4.09,'iron')
    # Plaza columns remain clear of the service road to the south.
    silver.box(x,-3.85,z,2*a-3.6,2.48,2*b-3.6,'stone')


def hotel():
    x,z=-28.55,17.85
    a,b=31.12,16.69
    for side in (-1,1):
        p=frame(x,z+side*b,0,side)
        # Wide curtain facade and the shallow fall beneath the screen.
        face(tower,p,-a,a,16.68,98.1,0,'hotel0','hotel1')
        tower.panel([p(-a,98.1,0),p(a,98.1,0),p(a,101.9,-2.77),p(-a,101.9,-2.77)],
                    (0,.7,side),'hotel0',crop(0,1,.78,.84),'hotel1')
        face(silver,p,-a,a,101.9,111.6,-2.77,'batten')
        for j in (-1,1):
            face(silver,p,j*17.22-10.96,j*17.22+10.96,102.97,108.33,-2.72,'louver')
        # Narrow satin mullions, wider at each third.
        for j in range(-12,13):
            w=.197 if j%4==0 else .11
            u=j*(2*a-.22)/24
            silver.box(u,16.82,.124,w,81.28,.25,'iron',p,wall=True)
            silver.panel([p(u-w/2,98.1,.13),p(u+w/2,98.1,.13),
                          p(u+w/2,102,-2.69),p(u-w/2,102,-2.69)],(0,.7,side),'iron')
        for j in range(21):
            y=16.68+j*4.071
            silver.box(0,y,.096,2*a,.18,.27,'brown',p,wall=True)
            silver.box(0,y+.167,.221,2*a,.099,.12,'gray',p)
        # Two thinner horizontal breaks at the amenity floors.
        for sign in (-1,1):
            u=sign*16.25
            silver.box(u,38.05,.47,26.88,.83,1.14,'iron',p)
            silver.box(u,38.88,.62,27.1,.23,1.41,'steel',p)
            face(ceramic,p,u-12.97,u+12.97,38.14,38.23,1.053,'brass','silk')
    for side in (-1,1):
        p=frame(x+side*a,z,side,0)
        face(silver,p,-b,b,16.67,98.1,0,'brown')
        for s in (-1,1):
            silver.panel([p(s*b,98.1,0),p(s*(b-2.77),98.1,0),p(s*(b-2.77),101.9,0)],(side,0,0),'brown')
        face(silver,p,-b+2.77,b-2.77,98.1,111.6,0,'brown')
        for j in range(-13,14):
            silver.box(j*1.2,16.68,.05,.128,81.42,.18,'shadow',p,wall=True)
        # The long screen faces the station intersection. The north and
        # west walls have no copies of this artwork or invented signage.
        if side==1:
            silver.box(-7.88,28.8,.30,16.12,57,.58,'dark',p)
            face(ceramic,p,-15.44,-.32,29.54,85.13,.61,'ribbon')
            for j in (0,1,2):
                silver.box(-7.9,29.4+18.63*j,.65,15.3,.17,.17,'shadow',p)
        for j in range(4):
            u=2.2+j*3.46
            silver.box(u,16.7,.11,1.6,81.45,.28,'iron',p)
            face(tower,p,u-.68,u+.68,16.9,97.5,.27,'hotel0','hotel1',crop(.25+j/24,.25+(j+1)/24,0,1))
    silver.box(x,108.79,z,2*a,1.33,2*b-5.54,'gray')
    solid_ring(silver,x,z,a,b-2.77,.45,.36,111.26,'iron')
    for sign in (-1,1):
        for j in range(5):
            u=x+j*9.4-18.8
            silver.box(u,110.12,z+sign*6.3,6.6,1.15,4.5,'louver')
            silver.box(u,111.27,z+sign*6.3,5.89,.25,3.8,'iron')



def low_wing(x,z,w,d,h,base,atrium=False):
    # All dimensions below the roofline are visual fits to the contour.
    silver.box(x,-3.8,z,w,base+3.8,d,'tile')
    silver.box(x,h-.47,z,w,.47,d,'gray')
    for s in (-1,1):
        for p,span in [(frame(x,z+s*d*.5,0,s),w),(frame(x+s*w*.5,z,s,0),d)]:
            # The west return of the small east wing is wholly
            # inside the main hotel volume, below its roof.
            if x==11.32 and s==-1 and span==d:
                continue
            n=max(2,round(span/10))
            for i in range(n):
                a,b=-span/2+span*i/n,-span/2+span*(i+1)/n
                if atrium or i%3!=0:
                    face(ceramic,p,a,b,base,h-.47,-.15,'lobby','welcome')
                else:
                    face(silver,p,a,b,base,h-.47,-.15,'batten')
                silver.box(a+.11,base,.005,.46,h-base,.35,'iron',p,ends=False)
                silver.box(a+.11,base+.7,.2,.28,h-base-1.3,.075,'brass',p,wall=True)
            silver.box(span*.5-.15,base,-.05,.3,h-base,.5,'brown',p)
            for y in (base+4.12,h-1.6):
                silver.box(0,y,-.011,span,1.1,.52,'brown',p)
                silver.box(0,y+1.08,.24,span,.15,.11,'steel',p)
                face(ceramic,p,-span*.48,span*.48,y+.118,y+.198,.261,'brass','silk')
    solid_ring(silver,x,z,w*.5,d*.5,.23,.37,h,'mist')


def podium():
    # A stepped podium, leaving the crescent driveway open to its east
    # and the cross-street entrance clear at the southeast corner.
    low_wing(-28.41,17.47,62.89,36.29,16.69,1.54,True)
    low_wing(-26.53,-22.09,64.8,42.78,15.51,-1.49)
    low_wing(-20.15,-48.45,52.53,9.06,14.85,-1.62)
    low_wing(-19.94,44.17,45.71,16.47,12.18,2.15,True)
    low_wing(11.32,23.14,17.68,25.42,11.86,1.7,True)
    for j in range(3):
        x=-40.5+11*j
        silver.box(x,15.51,-28,8.88,1.48,14.5,'louver')
        for u in range(4):
            silver.box(x,16.98,-33.23+3.5*u,7.64,.23,2.67,'iron')
    # Raised street entry with a covered drop-off. The projecting part
    # sits well above head height. Nothing is put on the mapped loop.
    for p,y,w,d in [(frame(-19.95,52.4,0,1),2.17,31.76,6.8),
                     (frame(20.16,24.58,1,0),1.72,14.62,5.22)]:
        for s in (-1,1):
            portal(p,2.56*s,y,4.66,4,.072)
        for i in range(4):
            step=.135
            silver.box(0,y-(i+1)*step-.93,.3+.39*i,w*.55,1.065,.428,'tile',p)
        silver.box(0,y+4.63,d/2,w,.63,d+.1,'shadow',p)
        silver.box(0,y+5.26,d/2,w+.18,.13,d+.24,'refl',p)
        face(ceramic,p,-w/2,w/2,y+4.68,y+4.78,d+.063,'brass','silk')
        for s in (-1,1):
            u=s*(w*.5-.71)
            silver.box(u,y-1.96,d-.65,.48,6.67,.61,'iron',p)
            silver.box(u-.14*s,y-1,d-.312,.19,5.63,.08,'brass',p)
        for j in range(-14,15):
            u=w*j/30
            silver.box(u,y+4.42,d/2,.16,.22,d-.12,'brass',p)
            if j%2==0:
                underside(p,u+.18,y+4.57,d/2,.127,d-.59)
        for s in (1,2):
            face(ceramic,p,-w*.47,w*.47,y+4.45-.025*s,y+4.51-.025*s,d-.42*s,'cream','silk')
    # Skylight over the low front salon.
    silver.box(-20.2,12.16,44.24,24.8,.75,10.3,'shadow')
    for j in range(13):
        x=-32.21+j*1.99
        silver.box(x,12.9,44.24,1.91,.12,9.72,'refl')
    for s in (-1,1):
        for j in range(6):
            silver.box(-20.11,12.91,44.24+s*(.39+j*.839),25.98,.33,.103,'steel')


# The game anchor is the office and hotel. These exterior pieces are in
# the same frame as both doorways and reuse their materials and UVs.
GROUND = Ground(7308,28,6353,.3665)
UP = (0,1,0)
BED_LIGHTS = [(29.11,63.5),(35.21,64.0),(41.43,63.5),(44.2,60.0),
              (48.3,58.6),(53.18,60.32),(55.42,55.1),(57.51,52.4),
              (58.1,72.2),(51.6,76.7),(44.3,77.92),(31.5,80.32),
              (4.14,56.1),(12.4,55.4),(15.2,49.7)]


def underside(p,u,y,d,w,depth):
    # The two centimetre recessed lights only expose the underside.
    ceramic.panel([p(x,y,z) for x,z in rect(u-w/2,u+w/2,d-depth/2,d+depth/2)],
                  (0,-1,0),'cream',lit='silk')


def medallion(x,z,size,d):
    # Flush pools around the glass circle and within the planted curb.
    h = GROUND.height(x,z)+d
    corners = [(x+size*math.cos(i*math.pi/3),h,z+size*sin(i*math.pi/3)) for i in range(6)]
    ceramic.panel(corners,UP,'cream',[(0,0)]*6,'silk')


def court_stone():
    from station_artium_plaza import clip
    # Cuts follow the granite repeat. Clip each resulting polygon a
    # second time against the DEM so the tops never bridge a street fold.
    for points in SITE['walks']:
        xs,zs = zip(*points)
        for i in range(math.floor(min(xs)/17),math.ceil(max(xs)/17)):
            for j in range(math.floor(min(zs)/17),math.ceil(max(zs)/17)):
                poly = clip(points,[(1,0,17*i),(-1,0,-17*(i+1)),
                                    (0,1,17*j),(0,-1,-17*(j+1))])
                if poly:
                    GROUND.surface(ceramic,poly,SITE['paving'],'granite',
                                   lambda x,z:(x/17-i,1-z/17+j),'court-glow',
                                   lambda x,z:((x+59)/132,(83-z)/105))
    for x,z in BED_LIGHTS:
        medallion(x,z,.16,.065)


def raised(points, key, stone):
    xs,zs=zip(*points)
    x0,z0=min(xs),min(zs)
    w,d=max(xs)-x0,max(zs)-z0
    GROUND.surface(silver,points,SITE['grass'],key,lambda x,z:((x-x0)/w,1-(z-z0)/d))
    for i,end in enumerate(points):
        GROUND.edge(silver,points[i-1],end,-.015,SITE['grass'],stone)


def lightwell():
    # The glazed well lies slightly east of the fins, set into the
    # planted island. The illuminated grid is drawn in the atlas.
    raised(SITE['island'],'foliage','stone')
    x,z,r=SITE['lightwell']
    points=[(x+r*math.cos(q*math.pi/14),z+r*sin(q*math.pi/14)) for q in range(28)]
    d=SITE['grass']+.105
    GROUND.surface(ceramic,points,d,'well0',lambda u,v:(.5+(u-x)/(2*r),.5-(v-z)/(2*r)),'well1')
    for i,b in enumerate(points):
        GROUND.edge(silver,points[i-1],b,SITE['grass']-.012,d,'shadow')
    for i in range(12):
        t=i*math.pi/6
        medallion(x+5.81*math.cos(t),z+5.81*sin(t),.28,SITE['grass']+.046)

    # Three tapered groups with open gaps, interpreted from the
    # silhouettes in the original-resolution hotel views.
    for i,(u,v,y,h) in enumerate(SITE['fins']):
        p=frame(u,v,.85,.5268)
        y+=SITE['grass']-.045
        a=h*.351
        for j in range(6):
            f=j/5
            width=a*(1-.77*f)
            top=y+h*(1-.42*f)
            depth=(f-.5)*.61
            for sign in (-1,1):
                u0=sign*(.33+.11*f)
                u1=sign*width
                layer=silver if i!=2 else ceramic
                key=['mist','warm','brass'][i]
                light=None if i!=2 else 'warm'
                for k in (-1,1):
                    points=[p(u0,y,depth),p(u1,top,depth),p(u1-sign*.118,top-.19,depth),
                            p(u0-sign*.14,y,depth)]
                    layer.panel(points,(k*.85,0,k*.5268),key,lit=light)
            silver.box(0,top-.09,depth,2*width,.09,.09,['steel','brown','brass'][i],p,ends=False)


def media_stand():
    # In the full-resolution view the lower screen stands apart from
    # the hotel, on a flared pedestal at the eastern edge of the garden.
    x,z,y,h=SITE['screen']
    p=frame(x,z,1,0)
    peak=y+h
    front=.81
    for s in (-1,1):
        silver.panel([p(-3.24,y-.48,s*.71),p(3.24,y-.48,s*.71),
                      p(5.22,y+5.3,s*front),p(-5.22,y+5.3,s*front)],
                     (s,0,0),'shadow')
        silver.panel([p(s*3.24,y-.48,-.71),p(s*3.24,y-.48,.71),
                      p(s*5.22,y+5.3,front),p(s*5.22,y+5.3,-front)],
                     (0,0,-s),'mist')
    silver.box(0,y+5.3,0,10.44,h-5.3,1.62,'dark',p)
    face(silver,frame(x,z,-1,0),-4.99,4.99,y+5.77,peak-.35,front+.014,'louver')
    # Only the principal face carries the original fan artwork.
    face(ceramic,p,-5.005,5.005,y+7.87,peak-.38,front+.065,'paper')
    face(ceramic,p,-2.44,2.44,y+2.28,y+3.28,front+.014,'name0','name1')
    for s in (-1,1):
        silver.box(s*5.11,y+5.31,front,.153,h-5.31,.218,'steel',p,wall=True)
        silver.box(s*4.99,y+5.4,-front-.041,.14,h-5.7,.14,'iron',p)
    silver.box(0,peak-.19,0,10.52,.19,1.77,'gray',p)
    for j in range(-4,5):
        u=j*.68
        silver.box(u,y-.32,.883,.61,.49,.24,'iron',p)
        face(ceramic,p,u-.146,u+.146,y+.071,y+.138,1.011,'cream','silk')
    for i in range(3):
        silver.box(0,y+5.85+i*.236,front+.021,9.94,.063,.081,'iron',p,wall=True)


def lobby_wing():
    # The folded edge over the drop-off turns at the southeast corner.
    # Span the slim supports but stop before the service loop and the
    # existing utility pole near local (51.87,10.81).
    p=frame(33.88,10.48,0,1)
    corners=[(-12.25,0),(-10.57,3.17),(-10.56,5.88),
             (14.27,6.55),(16.17,2.38),(16.67,0)]
    pts=[p(u,5.82,d) for u,d in corners]
    uv=[((u+12.25)/28.92,d/6.55) for u,d in corners]
    # Split the thin roof into sectors to avoid any concave fan.
    for tri in [(0,1,5),(1,4,5),(1,2,3),(1,3,4)]:
        cap=[pts[i] for i in tri]
        tile=[uv[i] for i in tri]
        silver.panel(cap,UP,'canopy',tile)
        silver.panel([(x,y-.28,z) for x,y,z in cap],(0,-1,0),'batten',tile)
    for i,(u,d) in enumerate(corners):
        a,b=corners[i-1]
        normal=(b-d,0,u-a)
        silver.panel([p(a,5.54,b),p(u,5.54,d),p(u,5.82,d),p(a,5.82,b)],normal,'steel')
        ceramic.panel([p(a,5.484,b),p(u,5.484,d),p(u,5.54,d),p(a,5.54,b)],normal,'brass',lit='silk')
    for j in range(11):
        underside(p,j*2.31-9.44,5.515,4.44,.119,1.89)


def limb(a,b,start,end,key='brown',lamp=None):
    # A tapered triangular section keeps the silhouette continuous from
    # all directions while sharing the surfaces of the metal frames.
    from mathutils import Vector
    a,b = Vector(a),Vector(b)
    w=(b-a).normalized()
    u=w.orthogonal().normalized()
    v=w.cross(u)
    rings=[u*math.cos(t*math.pi*2/3)+v*sin(t*math.pi*2/3) for t in range(3)]
    layer = ceramic if lamp else silver
    for i,p in enumerate(rings):
        q=rings[i-1]
        layer.panel([a+q*start,a+p*start,b+p*end,b+q*end],p+q,key,lit=lamp)


def planted_row():
    # The winter saplings sit in low, pale square surrounds with three
    # timber props each, alongside the upper row of office columns.
    r=random.Random(782)
    for x,z,y,h in SITE['row']:
        raised(rect(x-1.47,x+1.47,z-1.43,z+1.43),'soil','stone')
        for sign in (-1,1):
            a=x+1.32*sign
            b=z+1.29*sign
            for i,j,k,l in [(x-1.44,x+1.44,b-.135,b+.135),(a-.145,a+.145,z-1.15,z+1.15)]:
                GROUND.surface(silver,rect(i,j,k,l),SITE['grass']+.018,'stone',lambda u,v:(0,0))
        limb((x,y,z),(x,y+h,z),.13,.034,'brown')
        for j in range(3):
            q=2*math.pi*j/3
            u,v=x+.93*math.cos(q),z+.93*sin(q)
            limb(GROUND.point(u,v,.178),(x,y+1.92,z),.071,.048,'brass')
        for j in range(5):
            q=2.4*j+r.uniform(-.3,.3)
            a,b=x+.71*math.cos(q),z+.71*sin(q)
            fork=(a,y+h*(.67+.05*j),b)
            limb((x,y+h*(.43+.071*j),z),fork,.065,.024)
            limb(fork,(a+.51*math.cos(q+.6),y+h*(.82+.044*j),b+.48*sin(q+.6)),.034,.009)


# The foliage and the metal trim use the same indexed draw. A separate
# normal field softens only the crowns and keeps sharp edges on the trims.
LEAF_NORMALS = {}


def foliage_normals(mesh):
    values=[None]*len(mesh.vertices)
    for face in mesh.polygons:
        for i in face.vertices:
            values[i]=LEAF_NORMALS.get(i,face.normal)
    mesh.shade_smooth()
    mesh.normals_split_custom_set_from_vertices(values)


def planting():
    from mathutils import Vector
    r=random.Random(9765)
    def branch(x,z,y,h,q):
        return x+h*math.cos(q),y,z+h*sin(q)

    def crown(x,y,z,w,h):
        # Low overlapping tufts and a discontinuous rim, characteristic
        # of the flat pine crowns above the curb. Shaded undersides
        # separate the foliage from its neighbours and the lawn.
        first=len(silver.verts)
        tip=(x+w*.14,y+h,z-.12*w)
        bottom=(x,y-h*.37,z)
        ring=[branch(x,z,y+r.uniform(-.133,.65)*h,w*r.uniform(.86,1.18),
                     math.pi*i/3+r.uniform(-.24,.24)) for i in range(6)]
        for i,a in enumerate(ring):
            b=ring[i-1]
            silver.panel([a,b,tip],UP,'pines',[(0,.34),(1,.24),(.5,1)])
            silver.panel([a,b,bottom],(0,-1,0),'pines',[(0,.64),(1,.57),(.5,0)])
        for i in range(first,len(silver.verts)):
            a,b,c=silver.verts[i]
            LEAF_NORMALS[i]=Vector(((a-x)/w,(b+z)/w,1.44*(c-y)/h+.11)).normalized()

    for i,(x,z,y,h) in enumerate(SITE['trees']):
        origin=(x,y+.14,z)
        if h>4:
            lean=r.uniform(-.41,.28)
            root=(x+lean,y+h*.58,z+.13)
            limb(origin,root,.255,.149)
            crown(x+lean,y+h-.97,z+.18,2.13,1.13)
            for sign in (-1,1):
                top=branch(x+lean,z,y+h-.74,1.16,1.45*sign+.94*i)
                crown(*top,1.44,r.uniform(.64,1.13))
            for j in range(5):
                q=j*math.pi*.4+.5*i
                elbow=branch(root[0],root[2],root[1]+r.uniform(.38,.66),1.27,q)
                top=branch(elbow[0],elbow[2],y+h-r.uniform(.82,1.4),.67,q)
                limb(root,elbow,.122,.091)
                limb(elbow,top,.088,.057)
                crown(*top,r.uniform(1.24,1.66),r.uniform(.52,.91))
        else:
            # Decorative lamps wind up the paired trees beside the hotel.
            limb(origin,(x,y+h*.82,z),.134,.063,'brass','silk')
            for j in range(6):
                q=2.4*j+.65*i
                start=(x,y+h*(.32+.066*j),z)
                fork=branch(x,z,y+h*(.65+.041*j),.53,q)
                leaf=branch(x,z,y+h*(.84+.032*j),.88,q+.33)
                limb(start,fork,.071,.049,'brass','silk')
                limb(fork,leaf,.053,.014,'brass','silk')


    # The long western planting sits either side of a line of recessed
    # light. It remains on the existing walkable surface. The basement
    # itself, visible between the trees in view 7, is not simulated.
    for i in range(20):
        x=-20.17+1.59*i
        z=70.34-.041*x+.84*(-1 if i%2 else 1)
        crown(x,GROUND.height(x,z)+.24,z,r.uniform(.8,1.11),r.uniform(.211,.36))
    for x in range(-19,12,4):
        medallion(x,68.22-.046*x,.147,.255)
    for dz in (-.28,.28):
        a,b=-20.72,10.98
        z0,z1=70.34-.041*a+dz,70.34-.041*b+dz
        strip=[(a,z0),(b,z1),(b,z1+.129),(a,z0+.129)]
        GROUND.surface(ceramic,strip,.221,'brass',lambda u,v:(0,0),'warm')


def forecourt():
    court_stone()
    media_stand()
    lightwell()
    lobby_wing()
    for poly in SITE['beds']:
        raised(poly,'soil','stone')
    planted_row()
    planting()


def export(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    with tempfile.TemporaryDirectory() as temp:
        tex=Path(temp)/'parnas.png'
        atlas().save(tex)
        image=bpy.data.images.load(str(tex))
        office()
        hotel()
        podium()
        forecourt()
        for layer in (tower,silver,ceramic):
            layer.build(image)
            mesh=bpy.data.objects[layer.name].data
            mesh.materials[0]['receiveShadow']=True
            if layer is silver:
                foliage_normals(mesh)
        raw=Path(temp)/'parnas.glb'
        bpy.ops.export_scene.gltf(filepath=str(raw),export_format='GLB',export_yup=True,
                                  export_animations=False,export_cameras=False,export_lights=False,export_extras=True)
        subprocess.run(['node_modules/.bin/gltfpack','-i',raw,'-o',out,
                        '-cc','-ke','-km','-vp','16','-vt','14','-vn','8'],check=True)


if __name__=='__main__':
    export(sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else 'public/models/heroes/samseong-parnas.glb')
