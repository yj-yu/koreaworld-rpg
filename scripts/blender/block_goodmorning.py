"""Goodmorning City, 247 Jangchungdan-ro, seen from the DDP.

blender -b -t 1 --python-exit-code 1 -P scripts/blender/block_goodmorning.py -- public/models/heroes/goodmorning-city.glb
node scripts/compress-heroes.mjs public/models/heroes/goodmorning-city.glb
node scripts/watermark-assets.mjs --file public/models/heroes/goodmorning-city.glb

The 2023 front view shows the raised glazing, stepped southern wing and
two metal crowns. The 2024 view shows the projecting rim, the open steel
truss, horizontal bands of stone and the blue name on the right wing.
Only the 2023 view shows the curved arch at far right and entrance lamps at
the step in the wall. Bays and buried entrance details there are estimates.
https://biz.chosun.com/real_estate/real_estate_general/2023/02/17/2TOJUCVPWJAQZKBBHPIJJS7VTI/
https://commons.wikimedia.org/wiki/File:20240601_144028_Dongdaemun_Design_Plaza,_Seoul_08.jpg

The shallow faceted enclosures attach to the street wall of the mapped
building. Keep the shop volume and 56 m roof. Heights, depths, lighting
and the north return are estimates. Sign in plain type, original posters.
Requires Blender 4.3, Pillow and fonts-noto-cjk.
"""
from math import cos, pi, sin, exp
from pathlib import Path
import sys

import bpy
from PIL import Image, ImageDraw, ImageFont

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from ddp_street import Skin, footprint, maps, ANODIZED, CHARCOAL, COVE, DUSK, ICE, PEARL, STEEL, STONE

BASE = 5.73
STEEL_GLASS = (200,2,222,18)
POSTERS = ((132,2,193,126),(200,26,254,126))


def print_run(left):
    # Two original banners on the stepped street front. Render at
    # four times the atlas resolution to retain fine petals and the skyline.
    image = Image.new('RGB',(256,512))
    d = ImageDraw.Draw(image)
    for y in range(512):
        t = y/511
        a,b = ((207,53,72),(105,25,60)) if left else ((214,187,199),(249,224,195))
        d.line((0,y,255,y),tuple(round(x+(z-x)*t) for x,z in zip(a,b)))
    if left:
        # Camellia brocade. Serrated leaves against silk, a loose curl of
        # gold thread at the foot, and three flower heads on the diagonal.
        for i in range(11):
            d.line([(x,366+42*sin(x*.018+i*.21)+9*i) for x in range(-2,258,2)],
                   '#edba90' if i%3==0 else '#c45864',2)
        for x,y,scale in ((56,297,.54),(208,89,.44),(100,191,1)):
            for r in (96,103,108):
                d.arc((x-r*scale,y-r*scale,x+r*scale,y+r*scale),16,279,'#f6b477',2)
            for j in range(7):
                a = j*.932+y
                def petal(l,h):
                    return (x+scale*(l*cos(a)-h*sin(a)),y+scale*(l*sin(a)+h*cos(a)))
                d.polygon([petal(19,-6),petal(113,-23),petal(137,-9),petal(65,9)],'#792039')
                d.line([petal(61,1),petal(124,-11)],'#eda170',2)
            for k,c in enumerate(('#86193a','#ef7374','#ffcf98')):
                for j in range(7):
                    a = .8976*j+k*.29
                    petals=[]
                    for t in range(24):
                        u = t*pi/12
                        l,h = scale*(43-9*k)*(1+.87*cos(u)),scale*(32-6*k)*sin(u)
                        petals.append((x+l*cos(a)-h*sin(a),y+l*sin(a)+h*cos(a)))
                    d.polygon(petals,c,outline='#c9444d',width=3)
            d.ellipse((x-scale*17,y-scale*17,x+scale*17,y+scale*17),'#8c2037')
    else:
        # Pale paper, layered mountains and the lights of Namsan.
        d.ellipse((73,49,232,208),'#f3dcb2')
        for y,w in ((91,12),(167,17),(210,12)):
            d.line((18,y,223,y),'#eccbc2',w)
        for j,c in enumerate(('#cea6a8','#b990a0','#9b829e','#776b8e','#504e6e')):
            def ridge(x):
                return 263+j*35-(50+7*j)*cos(x*.017+j*1.1)+11*cos(x*.044+j*.9)+4*sin(x*.095-.7*j)
            edge = [(x,ridge(x)) for x in range(-2,260,2)]
            d.polygon(edge+[(257,520),(-1,520)],c)
            if j==2:
                x=205
                y=round(ridge(x))
                d.polygon([(x-5,y+8),(x-2,y-64),(x+2,y-64),(x+5,y+8)],'#544461')
                d.rectangle((x-11,y-69,x+11,y-58),'#544461')
                d.rectangle((x-9,y-61,x+9,y-59),'#f8da95')
                d.line((x,y-73,x,y-118),'#73455f',4)
            d.line(edge,'#f0cbab',2)
        for i in range(46):
            x,y = 8+(51*i)%239,409+(29*i)%68
            d.line((x,y,x+5,y),'#ffcd9e',3)
    d.rectangle((11,11,244,500),outline='#f4ceac',width=2)
    return image


def reflection(image,dark):
    # A single strip runs around the forward glass drum. Long reflections
    # and the softened floor behind them replace the ordinary stair tiles.
    d = ImageDraw.Draw(image)
    for x in range(104):
        u = x/103
        gleam = .65*exp(-((u-.25)/.082)**2)+.18*exp(-((u-.79)/.15)**2)
        for j in range(64):
            v = j/63
            rail = v<.077 or .698<v<.735 or v>.96
            lift = .37 < u < .57
            darken = (.72 if lift else 1)*(.55 if rail else 1)
            if dark:
                k = 8+13*gleam+(40 if u<.18 or .43<u<.49 else 24)*exp(-((v-.26)/.24)**2)
                if .73 < u < .94 and .14<v<.21:
                    k += 72
                color = (k*.96,k,k*1.13)
            else:
                k = 96+73*gleam+13*sin(v*5)+8*cos(x*.7)
                color = (k*.75,k,k*1.2)
            d.point((x,128+j),tuple(round(a*darken) for a in color))
        if (x+2)%11==0:
            d.line((x,128,x,191),'#12212a' if dark else '#374b5a')
    for j in range(64):
        color = (18,26,36) if not dark else (12+j//2,21+j//3,47+j//2)
        d.line((106,128+j,127,128+j),color)
    if dark:
        for k in range(4):
            d.line([(x,157+5*sin((x+2*k)*.24)+3*k) for x in range(106,128)],
                   ['#d6a576','#679990','#89acc2','#7083a1'][k],3)
    for j in range(20):
        k = 1.05-j*.019
        color = (115,170,197) if not dark else (73,117,153)
        d.line((198,236+j,223,236+j),tuple(round(a*k) for a in color))



def frontage(image,dark):
    # One of the eight office cells becomes the shop window at street level.
    # A counter in the recess, shaded ceiling, and warm ceiling lamps.
    for u in range(64):
        for v in range(64):
            x,y = (u-32)/32,1-v/63
            k = 1-.27*x*x
            if dark:
                glow = exp(-((x-.35)/.47)**2-((y-.79)/.28)**2)
                h = 65+54*y+92*glow
                if y<.36:
                    h *= .42 if y>.21 else .67
                if .339<y<.38:
                    h += 49
                if .16<y<.33 and .03<(4*x)%1<.13:
                    h *= .31
                color = (h,h*.79,h*.56)
            else:
                h = 69+61*exp(-((x+.50+.54*y)/.32)**2)+30*y
                if y<.36 or y>.82:
                    h *= .58
                color = (.61*h,.83*h,h)
            if .19<x<.226 or -.57<x<-.51 or .621<y<.647:
                k *= .34
            if y>.91:
                k *= .56
            image.putpixel((192+u,64+v),tuple(round(c*k) for c in color))


def displays():
    day,night = maps(247)
    path = '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
    for dark,image in enumerate((day,night)):
        # One type panel, two narrow art panels and a continuous curved screen.
        label = Image.new('RGB',(512,208),'#515059' if dark else '#bdc1c2')
        d = ImageDraw.Draw(label)
        for y in (1,68,135,202):
            d.line((0,y,511,y),'#474d57' if dark else '#9b9fa5',3)
        # Retain the blue name in plain type without the branded symbol.
        for x,y,size,s in ((60,59,18,'GOODMORNING'),(80,82,54,'CITY'),(215,77,48,'굿모닝시티')):
            d.text((x,y),s,font=ImageFont.truetype(path,size),anchor='lt',
                   fill='#88c1ff' if dark else '#163879')
        image.paste(label.resize((128,52),Image.Resampling.LANCZOS),(0,196))
        reflection(image,dark)
        frontage(image,dark)
        for i,(l,b,r,t) in enumerate(POSTERS):
            poster = print_run(i==0).resize((r-l+4,t-b+4),Image.Resampling.LANCZOS)
            if dark:
                poster = poster.point(lambda k: round(.85*k))
            image.paste(poster,(l-2,254-t))
    return day,night


def crown(p,center,w,d,lo,hi):
    # A shallow cantilever attached to the back wall. The live map roof
    # sits behind the ring, so the back half would be inside solid masonry.
    p.coat(center-w*.5,center+w*.5,lo-.17,hi,.147,CHARCOAL)
    for u in (-.26,0,.26):
        p.rib(center+w*u-.15,center+w*u+.15,lo,hi-.21,.156,d*.29,STEEL)
    def point(t,k,h):
        return p(center+w*.5*k*sin(t),h,.17+d*k*cos(t))
    for i in range(18):
        a,b = (-pi/2+pi*t/18 for t in (i,i+1))
        for h,j,k,t,c in ((hi-.42,.78,1,hi-.42,ANODIZED),(hi-.42,1,1,hi,0xc49d77),
                          (hi,1,.78,hi,0xa38259),(hi,.78,.78,hi-.42,0x484347)):
            p.frame.add((point(a,j,h),point(b,j,h),point(b,k,t),point(a,k,t)),c)
        if i%3==2:
            p.skin.panel([point(a,.79,hi-.44),point(b,.79,hi-.44),
                          point(b,.95,hi-.44),point(a,.95,hi-.44)],COVE)


def tower(p,center,w,d,hi,roundhouse=False):
    """A glass drum with continuous reflections and inset vertical rails."""
    lo = BASE
    n = 12 if roundhouse else 8
    def point(i,h,depth):
        s = i/n*2-1
        return p(center+w*.5*s,h,.217+d*(1-s*s)+depth)
    for i in range(n):
        def face(a,b,y,z):
            return [point(i,a,y),point(i+1,a,y),point(i+1,b,z),point(i,b,z)]
        # Let the literal building and back wall fill the dark edge return.
        if roundhouse:
            for j in range(10):
                y = lo+(hi-lo)*j/10
                z = lo+(hi-lo)*(j+1)/10
                l = 1+102*i/n
                p.skin.panel(face(y,z,0,0),(l,65,l+102/n,127))
            p.frame.add([point(i,lo,.014),point(i+.07,lo,.014),
                         point(i+.07,hi,.014),point(i,hi,.014)],ANODIZED)
            if i in (1,4,8,11):
                p.frame.add([point(i,lo,.018),point(i+.125,lo,.018),
                             point(i+.125,hi,.018),point(i,hi,.018)],STEEL)
        else:
            p.frame.add(face(lo,hi-3.42,0,0),STONE,.95+.1*cos(.34*i))
            p.frame.add([point(i,lo,.014),point(i+.031,lo,.014),
                         point(i+.031,hi-3.42,.014),point(i,hi-3.42,.014)],DUSK)
            # Gaps between the reflective bands on the south stair turret.
            for j in range(24):
                y = lo+1.661*j+.44
                p.frame.add(face(y,y+.058,.037,.037),ANODIZED)
            if 1<=i<7:
                # Plain lettering in the upper band, visible on the 2023 view.
                a = 3+(i-1)*8
                p.skin.panel(face(hi-8.6,hi-5.8,.181,.181),(a,9,a+8,59))
            p.skin.panel(face(hi-3.42,hi,0,0),STEEL_GLASS)
        for j in range(12 if not roundhouse else 9):
            a = (lo+.3+j*3.32) if not roundhouse else (hi-13.09+j*1.15)
            if roundhouse and i < 2 and j<8:
                continue
            p.frame.add(face(a,a+.19,.13,.13),STEEL)
            if (roundhouse and j in (0,3,6,8)) or (not roundhouse and j%3==0):
                p.frame.add(face(a-.096,a-.015,.112,.112),CHARCOAL)
                p.frame.add(face(a+.138,a+.217,.135,.135),PEARL)
            p.frame.add(face(a,a,0,.13),ANODIZED)
        if roundhouse and 1<=i<n-1:
            a,b = 18.80,24.63
            p.frame.add(face(a-.17,b+.17,.171,.171),CHARCOAL)
            l = 107+19*(i-1)/(n-2)
            p.skin.panel(face(a,b,.259,.259),(l,66,l+19/(n-2),126))
        p.frame.add(face(lo-.09,lo,.009,.13),ANODIZED)
        p.frame.add(face(hi-.18,hi,.081,.081),STEEL)
        p.frame.add(face(hi,hi,.089,-d),DUSK)
    crown(p,center,w*.92,d+.47,hi,hi+2.48)


def poster(p,x,y,w,h,side=1):
    a,b = x-w*.5,x+w*.5
    p.box(p.frame,x,y,.713,w+.74,h+.46,.75,ANODIZED)
    p.rib(a-.27,a,y+.11,y+h+.18,1.05,1.29,STEEL)
    p.rib(b,b+.27,y+.11,y+h+.18,1.05,1.29,STEEL)
    p.print(a,b,y+.16,y+h+.15,1.173,POSTERS[side])
    p.lip(a-.39,b+.39,y+h+.21,.31,1.08,1.407,STONE)
    p.print(a,b,y+h+.21,y+h+.284,1.43,COVE)


def north(p):
    """Blue glazing, stainless ribbons and a raised frame of exposed ironwork."""
    w = p.w
    p.coat(0,w,BASE,55.24,.094,CHARCOAL)
    p.panes(0,w,BASE,45.1,.191,12,11,seed=20)
    p.rib(47,w,BASE,48.84,.175,.54,STONE)
    p.rib(29.41,42.3,9.44,33.1,.207,.439,STONE)
    for j in range(10):
        y = 5.78+3.6*j
        p.lip(18,w,y,.34,.141,.681,PEARL)
        p.coat(18,w,y-.076,y,.673,DUSK)
        p.coat(47,w,y+1.7,y+1.758,.594,DUSK)
    p.rib(24.2,48.4,31.3,45.28,.196,.738,STONE)
    for j in range(11):
        y = 31.47+1.33*j
        p.coat(24.2,48.4,y,y+.044,.792,DUSK)
    p.print(24.8,47.62,33.89,36.47,.842,STEEL_GLASS)
    p.print(25.64,46.47,37.11,45.13,.872,(1,8,127,60))
    for x in (28,31,34,37,40,43):
        p.box(p.frame,x,36.905,1.027,.28,.12,.52,CHARCOAL)
        p.print(x-.12,x+.12,36.96,37.042,1.34,COVE)
    poster(p,35.84,12.79,10.58,16.0)
    p.lip(25.66,46.08,10.40,.35,.25,.735,STEEL)
    p.print(26.02,45.36,10.81,11.73,.539,(107,66,126,126))
    # Shadow behind the top screen, visible crossbars and rolled coping.
    p.coat(18.2,w,45.12,55.24,.202,CHARCOAL)
    for x in (20.9,26.7,32.5,38.3,44.1,49.9):
        p.rib(x-.258,x+.258,45.13,49.04,.283,.68,STEEL)
    p.lip(18.2,w,48.74,.61,.21,.92,STONE)
    for a,b in ((18.19,26.28),(46.42,w)):
        p.rib(a,b,49.28,55.45,.079,.612,STONE)
        for y in (50.61,51.94,53.27,54.60):
            p.coat(a,b,y,y+.052,.661,ANODIZED)
    p.coat(26.28,46.42,49.35,55.41,.237,0x352f35)
    for i in range(9):
        a,b = 26.28+2.238*i,26.28+2.238*(i+1)
        p.rib(a-.06,a+.06,49.39,55.33,.25,.43,0x753c37)
        for j in range(3):
            y = 49.39+1.97*j
            l,r = (a,b) if (i+j)%2 else (b,a)
            p.frame.add([p(a,y+(1.91 if l==b else 0),.377),p(b,y+(1.91 if r==b else 0),.377),
                         p(b,y+(2.02 if r==b else .11),.377),p(a,y+(2.02 if l==b else .11),.377)],0x5a4d48)
    p.lip(18,w,55.3,.23,.143,.794,STEEL)
    p.lip(17.9,w,BASE,.41,.07,1.39,STEEL)
    for i in range(11):
        a = 18.39 + i*3.36
        p.print(a,a+2.88,BASE+.01,BASE+.105,1.41,COVE)
    for x in (27.66,32.09,35.74,39.47,43.91):
        p.rib(x-.151,x+.151,BASE+.36,10.36,.11,.81,STEEL)
    tower(p,10.68,14.84,2.02,53.12,True)


def south(skin):
    # Stepped return at the south end and the smaller recessed stair turret.
    p = skin.wall(2)
    p.panes(0,p.w,BASE,46.92,.192,5,10,seed=8)
    p.rib(6.94,p.w,BASE,47.18,.185,.59,STONE)
    for i in range(34):
        y = 5.85+1.21*i
        p.coat(6.94,p.w,y,y+.051,.644,DUSK)
        if i%3==0:
            p.lip(0,p.w,y,.14,.174,.784,STEEL)
    poster(p,11.36,18.0,6.34,11.95,0)
    p.lip(0,p.w,BASE,.53,.09,1.36,ANODIZED)
    for i in range(5):
        a = .28 + i*3.13
        p.print(a,a+2.78,BASE+.01,BASE+.10,1.38,COVE)
    # The return has a comb of shallow steel louvres above the art panel.
    for i in range(8):
        p.lip(7.41,p.w-.41,33.5+1.48*i,.28,.64,.91,STEEL)
    for x in (6.88,p.w-.26):
        p.rib(x,x+.217,BASE+.51,47.36,.11,.82,ANODIZED)
    p.rib(0,.73,BASE,54.28,.11,.585,PEARL)
    p.coat(.73,p.w,46.88,54.28,.155,CHARCOAL)
    for x in (3.2,6.6,10,13.4):
        p.rib(x-.126,x+.126,46.94,54.28,.134,.36,STEEL)
    p.lip(0,p.w,53.78,.71,.133,.79,STEEL)
    for i in range(4):
        a,b = .52+3.68*i,.52+3.68*(i+1)
        l,r = (a,b) if i%2==0 else (b,a)
        p.frame.add([p(l,47.32,.48),p(l+.23,47.32,.48),
                     p(r+.23,53.81,.48),p(r,53.81,.48)],STEEL)
    p = skin.wall(4)
    p.coat(0,p.w,BASE,54.28,.11,CHARCOAL)
    p.panes(0,p.w,BASE,49.66,.16,4,11,seed=4)
    tower(p,5.34,10.41,1.37,49.86)
    for i in (1,3,5,12):
        p = skin.wall(i)
        p.rib(0,p.w,BASE,54.78,.058,.274,STONE)
        for j in range(13):
            y = BASE+.16+j*3.59
            p.lip(0,p.w,y,.132,.107,.447,STEEL)
        if i in (5,12):
            p.panes(1.56,p.w*.79,BASE+.26,45.28,.301,max(2,round(p.w/6)),11,seed=i)
            p.print(1.58,p.w*.79,45.51,45.633,.305,ICE)


def vestibule(skin):
    """Only on the three faces with no game shop slots. Keep every panel
    against the mapped wall. Door locations represent exterior glass only.

    Relative pavement heights sampled from the game terrain in chunks
    5,-1 and 5,0. Over a metre of relief along the longest wall.
    """
    for edge,columns,ground in (
        (0,13,((0,.49),(.19,.24),(.40,-.13),(.56,.85),(.62,1.11),
               (.70,1.10),(.82,.95),(.92,1.04),(1,1.04))),
        (2,4,((0,.78),(.25,.60),(.76,.27),(1,.60))),
        (4,3,((0,.93),(.82,.78),(1,.69)))
    ):
        p = skin.wall(edge)
        def heel(u):
            for (t,a),(v,b) in zip(ground,ground[1:]):
                if u<=v:
                    return a+(u-t)/(v-t)*(b-a)
        pitch = p.w/columns
        for i in range(columns):
            a,b = i*pitch,(i+1)*pitch
            g,h = heel(i/columns),heel((i+1)/columns)
            lo = min(g,h)-.19
            door = (edge==0 and i>=columns-2) or (edge==2 and i<2)
            top = (3.99 if edge==0 else 3.65) if door else BASE-.64
            p.coat(a,b,lo,BASE+.03,.083,CHARCOAL)
            # Slightly lifted counter and glass, sloped sill buried at both ends.
            if edge==4:
                # Dark base under the smaller drum, clear of the east shops.
                p.coat(a+.06,b-.06,lo+.08,top,.114,0x313b45)
                p.print(a+.09,b-.09,top-.68,top,.146,STEEL_GLASS)
            else:
                left,right = (193,255) if i%2==0 else (254,194)
                sill = 130 if door else 131+i*7%10
                p.print(a+.066,b-.066,lo+.065,top,.108,(left,sill,right,191))
            p.frame.add([p(a,g-.19,.129),p(b,h-.19,.129),
                         p(b,h+.17,.129),p(a,g+.17,.129)],ANODIZED)
            p.rib(a,a+.125,lo,BASE,.12,.198,STEEL)
            x = (a+b)*.5
            p.coat(x-.044,x+.044,lo,top,.143,ANODIZED)
            p.lip(a,b,top,.17,.13,.236,ANODIZED)
            if door:
                for u in (x-.203,x+.203):
                    p.coat(u-.037,u+.037,lo+1.06,lo+2.011,.182,PEARL)
                p.coat(a+.11,b-.11,lo+1.48,lo+1.537,.15,STEEL)
                for k in range(4):
                    u = a+.125*pitch+k*.25*pitch
                    p.print(u-.136,u+.136,top+.039,top+.117,.264,COVE)
            elif edge!=4:
                p.print(a+.26,b-.26,top+.22,BASE-.087,.128,STEEL_GLASS)
        p.coat(p.w-.093,p.w,min(x[1] for x in ground)-.18,BASE,.157,STEEL)
    # A slim arch over the far right pair, matching the curvature visible
    # under the cornice. The wall and roof retain their original collisions.
    p = skin.wall(0)
    def arch(t,y):
        return p(p.w*(11+2*t)/13,4.216+1.31*4*t*(1-t)+y,.248)
    for j in range(14):
        a,b = j/14,(j+1)/14
        p.frame.add([arch(a,0),arch(b,0),arch(b,.158),arch(a,.158)],PEARL)
        p.frame.add([arch(a,-.127),arch(b,-.127),arch(b,-.008),arch(a,-.008)],STEEL)


def build(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    skin = Skin('Goodmorning',footprint(-1,56,13),suites=7)
    assert 55 < skin.wall(0).w < 56 and 15 < skin.wall(2).w < 16
    north(skin.wall(0))
    south(skin)
    vestibule(skin)
    skin.save(out,displays())


if __name__=='__main__':
    build(Path(sys.argv[sys.argv.index('--')+1]))
