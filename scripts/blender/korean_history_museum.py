"""National Museum of Korean Contemporary History, Jongno-gu, Seoul.
From the project root, run blender -b -t 1 -P scripts/blender/korean_history_museum.py
Blender 4.3, Pillow, Noto Sans CJK, DejaVu Sans and gltfpack.
See korean_history_museum.md for the site, references and fixture checks.
"""
import json
import math
from pathlib import Path
import subprocess
import tempfile

import bpy
from PIL import Image, ImageDraw, ImageFont


OUT = Path('public/models/heroes/korean-history-museum.glb')
PLAN = json.loads(Path(__file__).with_suffix('.json').read_text())
X,Y,Z = PLAN['anchor']
TOP = PLAN['roof']
W,H = 1024,1024
# The finish chips in the margin also serve as the edges of all reveals.
# Day albedo, then additive night light. No photographs or logo input.
CHIPS = [
    ('d1cfc7','141630'), ('6a7480','080e1f'), ('f8f8ee','1e1c42'),
    ('a7afb3','1a1a33'), ('303a43','05090e'), ('b8bcb7','19162a'),
    ('4f5a63','091124'), ('22303c','070b16'), ('bcd4db','25293f'),
    ('dac7aa','b88b55'), ('fff6d9','ffe6b6'), ('e2c497','824d28'),
    ('888c8c','161926'), ('aec1c2','1d2b36'), ('6b5442','151012'),
    ('354e32','050b09'), ('687d43','0d1207'), ('93a28a','0a1615'),
    ('98adae','2a4454'), ('9b8063','492d20'), ('f0ebde','b3c6ec'),
    ('555a55','110f15'), ('d3d6d8','404a85'), ('222d4e','07081a')
]


def paint(rgb, power=1):
    if isinstance(rgb,str):
        rgb=bytes.fromhex(rgb)
    return tuple(round(min(255,max(0,c*power))) for c in rgb)


def mix(a,b,t):
    return tuple(round(x+(y-x)*t) for x,y in zip(paint(a),paint(b)))


class Paint:
    def __init__(self,day,night):
        self.d=ImageDraw.Draw(day)
        self.n=ImageDraw.Draw(night)

    def both(self,method,points,a,b,**opts):
        for ink,col in ((self.d,a),(self.n,b)):
            getattr(ink,method)(points,fill=paint(col),**opts)

    def rect(self,l,t,r,b,a,n='000000'):
        self.both('rectangle',(l,t,r,b),a,n)

    def line(self,p,a,n='000000',width=1):
        self.both('line',p,a,n,width=width)

    def poly(self,p,a,n):
        self.both('polygon',p,a,n)

    def disc(self,x,y,r,a,n):
        self.both('ellipse',(x-r,y-r,x+r,y+r),a,n)


def moon(a):
    # Original panorama for Gwanghwa Byeokhwa. The bend crosses calm sky
    # between the two ridges. Thin shell inlays break into fireflies.
    for j in range(176):
        if j<107:
            p=(j/106)**1.42
            c=mix('0e1d3c','bd787a',p)
            n=mix('0c1949','db8c73',p)
        else:
            c,n='132037','10193c'
        a.rect(0,j,1023,j,c,n)
    cx,cy=735,67
    for r in range(64,32,-1):
        t=(64-r)/32
        for y in range(cy-r,cy+r+1):
            x=int(math.sqrt(r*r-(cy-y)**2))
            c=(min(106,y)/106)**1.42
            a.rect(cx-x,y,cx+x,y,mix(mix('0e1d3c','bd787a',c),'eb9161',t*t*.6),
                   mix(mix('0c1949','db8c73',c),'ff9952',t*t*.64))
    a.disc(cx,cy,33,'ffefd2','fff7e5')
    for j in range(-30,31):
        r=math.floor(math.sqrt(31**2-j*j))
        t=.5+.5*math.sin(j*2.1)
        a.rect(cx-r,cy+j,cx+r,cy+j,mix('fff8d4','f8dda2',t*.38),mix('fffce6','fff4cb',t))
    for i in range(104):
        x=(i*467+57)%1017
        y=(i*i*89+7*i)%69+7
        if abs(x-cx)<57:
            continue
        a.rect(x,y,x,y,'c8b9ba','cec3d0')
        if i%6==0:
            a.line([(x-1,y),(x+1,y)],'fff4bb','ffedb6')
            a.line([(x,y-1),(x,y+1)],'fff8ce','fff2cd')
    # Bands of mist. Their serrated trim is continuous around the corner.
    for x,y,w in [(273,59,122),(58,73,130),(554,78,122),(778,45,74),(421,65,74)]:
        for k in range(3):
            p=[(x+k*6,y+k*2),(x+w//2,y+k*2-1),(x+w-k*7,y+k*2)]
            a.line(p,('deae88','e6b79d','e4c2ad')[k],('ea9e71','f4a578','ea9e71')[k])
    # Distant silhouettes, four bands of mountains and copper roofs.
    slopes=[
        [(0,76),(60,65),(138,83),(222,95),(330,72),(430,90),(490,67),(561,91),
         (624,80),(690,98),(728,90),(760,107),(815,78),(940,61),(1024,74)],
        [(0,62),(48,79),(70,72),(159,108),(254,97),(328,104),(466,82),(528,78),
         (622,92),(676,111),(699,107),(746,118),(778,101),(886,78),(930,90),(1024,59)],
        [(0,108),(71,96),(170,101),(194,112),(253,85),(333,100),(406,63),(428,67),
         (450,59),(499,90),(534,94),(607,124),(702,137),(779,119),(881,108),(950,100),(1024,91)],
        [(0,87),(38,103),(148,122),(289,110),(352,94),(397,115),(447,93),(522,124),
         (685,151),(752,149),(853,118),(882,120),(919,103),(989,108),(1024,88)],
        [(0,122),(84,99),(173,134),(238,121),(327,133),(386,119),(471,137),(568,139),
         (668,157),(757,159),(817,144),(861,131),(907,135),(955,114),(1024,136)]]
    for k,anchors in enumerate(slopes):
        p=[]
        for (l,y),(r,z) in zip(anchors,anchors[1:]):
            for x in range(l,r):
                q=x*(.031+k*.0017)
                jitter=3.6*math.sin(q*2.7)+2.1*math.sin(q*5.2)+1.9*math.cos(q*9.1)+.75*math.sin(q*33)
                p.append((x,round(y+(x-l)/(r-l)*(z-y)+jitter)))
        c=['965768','565172','2f576c','18485c','102839'][k]
        n=['9f5465','4f4e83','1d6081','13455c','0c2344'][k]
        a.poly(p+[(1023,175),(0,175)],c,n)
        crest=['f6966c','e38b78','65c1c3','43aaa8','2d888d'][k]
        a.line(p,crest,paint(crest,1.1),1)
        for i,(x,y) in enumerate(p):
            if i%5 or i%31<7 or k<2:
                continue
            h=2+(i*37+11*k)%11
            a.line([(x,y+1),(x-h//2,y+h)],mix(c,crest,.28),mix(n,crest,.35))
        if k>1:
            for x,y in p[12::7]:
                if (x*31+k*13)%29<11:
                    a.rect(x,y+9,x+1,y+9,'f9ca7d','ffd07c')
    for i in range(21):
        x=25+i*48
        y=157+round(7*math.sin(x*.019))
        a.line([(x,y),(x+35,y-2),(x+75,y+1)],'34545e','146086')
    # Three small folded birds cross the sky, drawn with pearl wedges.
    for x,y,s in [(634,58,21),(603,46,15),(669,48,11)]:
        a.poly([(x,y),(x-s,y-s*.62),(x-5,y-6),(x+2,y-1)],'fff9e9','fffef5')
        a.poly([(x-2,y),(x+3,y-7),(x+s,y-s*.66),(x+2,y+1)],'e7d8d5','e1f4ff')


def porcelain(a):
    # 16 translucent, fluted U-glass channels at 16 texels each.
    for variant in range(3):
        x=variant*266
        for j in range(16):
            u=x+4+j*16
            t=(j*9+7*variant)%17
            for i in range(16):
                g=(.66,.81,.95,.99,1,.99,.992,.99,.99,1,1,1,1,.99,.96,.91)[i]
                for m in range(40):
                    level=(m+.5)/40
                    base=('e4e1da','e2e8e6','acc7c6')[variant]
                    emiss=('4f5aab','3c568e','495569')[variant]
                    k=1-.26*math.exp(-level*15)-.08*math.exp((level-1)*17)
                    l=(.12+.82*level**2.15)*(.92+.07*math.sin(j*.26)) if variant<2 else .48
                    a.rect(u+i,184+m*4,u+i,187+m*4,paint(base,g*k*(.963+t*.003)),paint(emiss,g*l))
        # Narrow, opaque horizontal fixing profiles at both ends.
        a.rect(x+4,184,x+259,186,'777e87','0d1227')
        a.rect(x+4,340,x+259,341,'7a8483','2b365f')
    # Open bays in the top ribbon and the side of the conference room.
    for i in range(6):
        x=805+35*i
        for j in range(119):
            q=j/119
            a.rect(x,185+j,x+32,185+j,paint('aac9cb',1-.26*q),
                   paint(('ecd6ab','5f8292','d6e3d9')[i%3],.31+.37*q))
        a.rect(x,185,x+2,305,'445458','151c2d')
        a.rect(x+2,187,x+3,299,'d8ece4','4d555b')
        a.rect(x+4,192,x+31,201+i*2,'b0c1bd','3b444a')
        a.rect(x+3,250,x+32,270,'54636a','152131')
        for j in range(4):
            a.rect(x+5,251+j*5,x+32,252+j*5,'20353d','0a111d')
        a.rect(x+3,271,x+32,272,'efefe5','31475b')
        a.rect(x+4,302,x+32,305,'364752','0e151b')
    # The second floor above the clear door is a deep dark gallery.
    # The blue-grey reflected sky continues across all four bays, with
    # a warmer patch from downlights near the inside of the ceiling.
    for i in range(12):
        x=431+20*i
        a.rect(x,621,x+19,664,'33414a','161b27')
        q=(i*31+5)%19
        for j in range(38):
            a.rect(x+1,623+j,x+18,623+j,paint('536673',.92+.25*math.cos(j*.17)),
                   paint('758394' if q>8 else 'a27a52',.67-j*.007+.008*q))
        a.rect(x+1,624,x+18,624,'8e9aa0','656048')
        a.rect(x+2,627,x+17,627,'7a7e78','8e7a58')
        if q>9:
            a.line([(x+4,629),(x+10,629),(x+13,632)],'c0b9ab','e6d4af')
        a.rect(x+1,636,x+18,637,'435360','202027')
        a.rect(x+5,638,x+7,661,'637782','485062')
        a.rect(x+1,653+(q%5),x+18,662,'273842','1a202e')
        a.rect(x+1,660,x+18,661,'647582','494855')
    # Matte pier and pale stone courses. Edge falloff is drawn per tile.
    for j in range(16):
        y=356+16*j
        for i in range(-1,7):
            x=420+40*i+20*(j%2)
            if x<414 or x>676:
                continue
            v=(i*29+j*31+19*i*j)%29
            a.rect(x,y,x+39,y+15,'807f7c','12121b')
            a.rect(x,y,x+38,y+14,paint('c6c4bf',.922+.004*v),'252537')
            a.rect(x,y,x+38,y,'d7d5cc','2e2e42')
    # Side office glazing, two close-spaced fins and alternating blinds.
    for j in range(2):
        for i in range(10):
            x=702+32*i
            y=356+126*j
            glow=('deb886','567991','969492','96b9c5','41546a')[(i*3+j*2)%5]
            a.rect(x,y,x+31,y+120,'344b5b','15182c')
            for m in range(109):
                g=1.08-.39*m/109
                a.rect(x+2,y+3+m,x+30,y+3+m,paint('9bb9be',g),paint(glow,.31+.35*g))
            a.rect(x+1,y,x+3,y+120,'a1bfc3','242933')
            a.rect(x+4,y+4,x+6,y+112,'c2dbd7','303a45')
            a.rect(x+5,y+8,x+30,y+13,'809da4','36434c')
            a.rect(x+5,y+15,x+30,y+20+(i*7+j*5)%16,'bed3d0',paint(glow,.83))
            a.rect(x+9,y+44,x+27,y+46,'bdd1d2','f6e8cf' if i%2 else '5c6264')
            a.rect(x,y+89,x+31,y+92,'708687','1d2138')
            a.rect(x+1,y+94,x+30,y+114,'6c848f','222e3c')
            a.rect(x+1,y+112,x+30,y+113,'abbcbf','27354a')


def stairwell(a):
    # A shallow bas-relief continues up from the six physical steps.
    # The shell and its collider stay intact behind the opening.
    a.rect(0,354,408,669,'151c21','070c12')
    a.poly([(3,358),(404,358),(322,455),(91,455)],'20262c','0d1426')
    for i in range(12):
        x=13+(i+.5)*32
        u=(x-205)*.55+205
        a.line([(x,357),(u,453)],'3f4749','171f2a',2)
    for i in [0,1,2]:
        y=382+i*26
        for x in (66,168,242,343):
            u=x+(205-x)*i*.086
            a.rect(u-6,y,u+6,y+2,'cdbd9c','f6d292')
    for i in (-1,1):
        b=204+i*201
        c=204+i*112
        a.poly([(b,359),(c,455),(c,536),(b,664)],'6d7473','313848')
        a.poly([(b,359),(c,455),(c,497),(b,510)],'556e73','465a64')
        for j in range(10):
            k=j/10
            x=b+(c-b)*k
            a.line([(x,359+k*96),(x,510-k*13)],'95a39f','4d5557',3)
            a.line([(x+i*2,359+k*96),(x+i*2,510-k*13)],'29383b','202433')
        a.poly([(b,516),(c,501),(c,532),(b,664)],'757771','30313a')
        for j in range(8):
            a.line([(b,516+j*18),(c,501+j*4)],'646867','252834')
    # A slot of cool light on the landing, glass at the far side.
    a.rect(93,455,315,533,'39414a','312c30')
    a.rect(96,468,313,532,'85a4aa','595965')
    for i in range(13):
        x=99+18*i
        a.rect(x,470,x+2,533,'414c52','302b32')
        if i%3:
            a.rect(x+3,475,x+16,526,'68817d','31343d')
    a.rect(93,460,315,462,'d0c5ac','e6c694')
    for j in range(24):
        k=j/24
        k2=(j+1)/24
        y=531+round(133*(.66*k+.34*k*k))
        e=530+round(133*(.66*k2+.34*k2*k2))
        l=93-round(89*k2)
        a.rect(l,y,408-l,e,paint('555b5c',.83+k*.4),'24272e')
        a.rect(l,y,408-l,y+1,paint('9ca4a4',.72+k*.55),'555355')
        if j%8==7:
            a.rect(l,y,408-l,y+2,'cbc0aa','926640')
    for side in (-1,1):
        for offset in (15,188):
            far=204+side*offset*.54
            near=204+side*offset
            for j in range(6):
                x=far+(near-far)*j/5
                y=530+131*j/5
                a.line([(x,y),(x,y-20-j*2)],'e5e0cd','b1afa1',2)
            a.line([(far,512),(near,636)],'384044','181f29',5)
            a.line([(far,509),(near,633)],'d4ddda','c2b9a3',3)
def lobby(a):
    # Twelve high panes. The street trees and cloud breaks reflected in
    # the outer lite continue across the double glass sliding doors.
    for i in range(12):
        x=5+i*56
        open_bay=i in (3,4,5,6,7,8)
        a.rect(x,676,x+55,867,'21313a','131514')
        warm=('9e7954','70593e','634938','947248','92734e','98724e')[i//2]
        for j in range(164):
            c=mix('687379','191f2b',min(.95,.18+j/120))
            glow=paint(warm,max(.53,1-abs(j-74)/116))
            a.rect(x+3,686+j,x+52,686+j,c,glow)
        # Oiled timber wall panels and a stepped ceiling.
        for j in range(3):
            u=x+6+j*14
            a.rect(u,741,u+11,825,'293135',paint(warm,.79+.08*((i+j)%3)))
            a.rect(u+1,746,u+10,813,'313137',paint(warm,.86+.035*((i+j)%5)))
        a.rect(x+5,741,x+50,745,'5d5149','bd8947')
        for j in range(5):
            l=x+8+j
            y=689+j*8
            a.line([(l,y),(x+48-j,y)],'747572','7f6d53')
            a.line([(l+4,y+4),(x+43-j,y+4)],'676a6a','b69565')
        # Warm, slender downlights set in pairs.
        for j in (0,1):
            l=x+16+j*16
            a.line([(l,692),(l+(6-i)*1.25,721)],'9c9487','e5cca2',2)
            a.rect(l-2,696,l+3,698,'beac94','fff6d8')
        if open_bay:
            a.rect(x+4,751,x+52,812,'272a30','4b3d31')
            a.rect(x+8,756,x+48,806,'292633',paint(warm,.74))
            a.rect(x+9,758,x+12,806,'4b4544','e4c498')
            a.rect(x+42,758,x+45,806,'615a53','e1c391')
            a.rect(x+11,764,x+45,767,'504847','cf9153')
        elif i%2:
            a.rect(x+14,751,x+43,798,'202735','261e1a')
            a.rect(x+16,753,x+41,793,'65645e','dbc08b')
            a.disc(x+29,765,8,'938e80','ffeeda')
            a.poly([(x+16,792),(x+35,776),(x+42,792)],'2c3443','8c6740')
        else:
            a.rect(x+8,751,x+48,791,'202735','332d2b')
            a.rect(x+12,754,x+45,787,'384754','8a9182')
            a.line([(x+14,780),(x+31,766),(x+39,770)],'869694','e7cc99',2)
        # Low street silhouettes in the reflected plane.
        for u in range(x+3,x+53):
            r=round(794+8*math.sin(u*.056)+3*math.cos(u*.3))
            g=1+math.cos(u*.25)*.1
            a.rect(u,r,u,816,paint('283942',g),paint(warm,.43*g))
            if u%5==0:
                a.rect(u,r-4,u,r+1,'46504f','634d3f')
        if i in (4,5,6,7):
            # Tall pale piers, a cooler floor and the exhibition hall
            # behind the two inner doors prevent a repeated shop pattern.
            a.rect(x+5,743,x+50,810,'2b3946','5e5350')
            for k in range(5):
                u=x+6+k*9
                a.rect(u,744,u+8,774,paint('425163',.9+.02*k),paint('d3c0a9',.66+.045*k))
                a.line([(u+1,743),(u+1,751)],'a5a095','e9d7b3')
            a.rect(x+10,764,x+42,779,'1d353f','3e3c43')
            if i in (5,6):
                l,r=(x+23,x+53) if i==5 else (x+2,x+32)
                a.rect(l,762,r,778,'345372','5275a4')
                a.line([(l,774),(l+14,768 if i==5 else 773),(r,770)],'85a2b4','bbd0e3',2)
            else:
                a.rect(x+17,754,x+35,782,'3c4f60','8c8275')
                a.rect(x+19,756,x+31,778,'465975','92825d')
                a.rect(x+23,758,x+29,769,'72828c','c5ab8e')
            a.rect(x+7,779,x+47,800,'3d484f','867868')
            a.poly([(x+7,802),(x+18,780),(x+38,780),(x+49,802)],'545b5f','988775')
            a.rect(x+3,739,x+9,807,'485259','ae906c')
            a.rect(x+47,739,x+54,807,'485259','ae906c')
            a.line([(x+5,741),(x+5,803)],'7f8b91','c9b698',2)
            a.rect(x+4,786,x+51,787,'708190','453e3b')
            a.rect(x+6,807,x+50,811,'304356','4e403b')
        a.rect(x+6,814,x+47,816,'7f887e','a2784e')
        for j in range(5):
            y=819+j*7
            a.rect(x+6,y,x+50,y+1,'47545a','876543')
        if i%4:
            a.poly([(x+4,691),(x+14,691),(x+27,817),(x+21,817)],'455665','554d42')
        for u in (x+2,x+52):
            a.rect(u,686,u+1,854,'67737a','414347')
        a.rect(x,731,x+55,735,'1e2c33','2e2a29')
        a.rect(x,731,x+55,731,'a3a6a3','8d8066')
        a.rect(x,850,x+55,864,'28333a','302b2a')
        a.rect(x,854,x+55,855,'8d887d','7d725f')
    # Continuous ceiling strip and bright pool below the entrance canopy.
    for j in range(36):
        a.rect(802,312+j,1017,312+j,paint('9ea5a2',.84+j*.003),paint('d49e69',.5+.3*math.sin(j*.087)))
    for i in range(12):
        x=802+18*i
        a.rect(x,313,x+1,345,'737a7a','473c34')
        a.rect(x+2,314,x+2,345,'d5d6ca','bb8b5c')
        if i%2:
            a.rect(x+5,327,x+11,330,'eae8d5','fff5d1')


def garden(a):
    # Lawn, narrow windbreak and a series of square stepping stones.
    a.rect(686,618,1020,720,'445639','101425')
    for i in range(1700):
        x=688+(i*61+i*i*103)%329
        y=619+(i*53+(x-688)*47)%98
        k=(x*7+y*23)%83
        a.rect(x,y,x+2+k%6,y+2+k%3,paint('879452',.58+k*.006),paint('28311c',.4+k*.004))
    for i in range(9):
        x=701+i*36
        a.rect(x,656,x+17,670,'36443a','0a0d14')
        a.rect(x,656,x+16,668,'a9aa97','252032')
        a.rect(x,657,x+16,658,'c9c8b5','47433e')
    # Reflect the longer boards in the paving instead of scaling the
    # timber grain over the entire roof.
    for j in range(15):
        y=727+9*j
        a.rect(686,y,885,y+8,'4b3f37','140f1f')
        for k in range(3):
            x=687+k*66
            a.rect(x,y,x+64,y+6,paint('9e795e',.77+.036*((j+4*k)%7)),'271d20')
            a.rect(x,y,x+64,y+1,'a78769','452e23')
    a.rect(892,727,1018,864,'273a53','090f20')
    for x in range(893,1010,15):
        for y in range(728,859,14):
            a.rect(x,y,x+13,y+12,'314264','0f132a')
            a.rect(x,y,x+13,y,'a3b9be','283562')
            a.rect(x,y+7,x+13,y+7,'465976','212645')


def legends(a):
    # Only the two public names visible above the media surface.
    a.rect(1,880,1022,959,'c4cdca','333a46')
    for x in range(4,1020,14):
        a.rect(x,880,x+2,958,'9fa9ab','2a303d')
    ko=ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc',57,index=1)
    en=ImageFont.truetype('DejaVuSans-Bold.ttf',14)
    for font,s,x in ((ko,'대한민국역사박물관',267),
                     (en,'NATIONAL MUSEUM OF KOREAN CONTEMPORARY HISTORY',781)):
        a.d.text((x+2,921),s,font=font,anchor='mm',fill='#6f7579')
        a.d.text((x,919),s,font=font,anchor='mm',fill='#172933')
        a.n.text((x+1,920),s,font=font,anchor='mm',fill='#171e2a',stroke_width=1)
        a.n.text((x,919),s,font=font,anchor='mm',fill='#e5effb')


def atlases(folder):
    day=Image.new('RGB',(W,H),'#253244')
    night=Image.new('RGB',(W,H))
    p=Paint(day,night)
    moon(p)
    porcelain(p)
    stairwell(p)
    lobby(p)
    garden(p)
    legends(p)
    for i,(d,n) in enumerate(CHIPS):
        p.rect(i*42,968,i*42+41,1023,d,n)
    for im,name in ((day,'porcelain'),(night,'evening')):
        im.convert('P',palette=Image.Palette.ADAPTIVE,colors=160).save(folder/(name+'.png'),optimize=True)


def patch(q):
    if isinstance(q,int):
        x=q*42
        return x+9,977,x+33,1011
    return q


class Batch:
    def __init__(self):
        self.xyz, self.uv, self.faces = [], [], []

    def face(self,pts,uv):
        self.faces.append(tuple(range(len(self.xyz),len(self.xyz)+len(pts))))
        self.xyz.extend(pts)
        self.uv.extend(uv)

    def quad(self, pts, tex):
        l,t,r,b=patch(tex)
        self.face(pts,[(x/W,1-y/H) for x,y in ((l,b),(r,b),(r,t),(l,t))])

    def create(self, name, folder, lit):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.xyz, [], self.faces)
        obj = bpy.data.objects.new(name,mesh)
        bpy.context.collection.objects.link(obj)
        mat = bpy.data.materials.new(name)
        mat.use_nodes = True
        mat.use_backface_culling = True
        mesh.materials.append(mat)
        layer=mesh.uv_layers.new()
        for uv,item in zip(self.uv,layer.data):
            item.uv=uv
        nodes=mat.node_tree.nodes
        p=nodes['Principled BSDF']
        for tex,socket in [('porcelain','Base Color'),('evening','Emission Color')]:
            if not lit and tex=='evening':
                continue
            n=nodes.new('ShaderNodeTexImage')
            n.image=bpy.data.images.load(str(folder/(tex+'.png')),check_existing=True)
            mat.node_tree.links.new(n.outputs['Color'],p.inputs[socket])
        if lit:
            mat['receiveShadow']=True
            p.inputs['Emission Strength'].default_value=1
        p.inputs['Metallic'].default_value=.11 if lit else .34
        p.inputs['Roughness'].default_value=.42 if lit else .54


GLASS, METAL = Batch(), Batch()


class Wall:
    """Left to right as seen from outside. The back datum is the fixed shell."""
    def __init__(self, a,b):
        self.x,self.z=a[0]-X,a[1]-Z
        dx,dz=b[0]-a[0],b[1]-a[1]
        self.w=math.hypot(dx,dz)
        self.dx,self.dz=dx/self.w,dz/self.w

    def point(self, s,y,d):
        return self.x+s*self.dx-d*self.dz,-self.z-s*self.dz-d*self.dx,y

    def path(self,l,r,y,h,d):
        return [self.point(l,y,d),self.point(r,y,d),self.point(r,h,d),self.point(l,h,d)]

    def pane(self,l,r,y,h,d,tex,layer=GLASS):
        layer.quad(self.path(l,r,y,h,d),tex)

    def box(self,l,r,y,h,d,tex,back=.035,edges=(0,1,2,3),layer=METAL):
        f,b=self.path(l,r,y,h,d),self.path(l,r,y,h,back)
        layer.quad(f,tex)
        for i in edges:
            j=(i+1)%4
            METAL.quad([b[i],b[j],f[j],f[i]],(4,1,2,3)[i])

    def soffit(self,l,r,y,back,front,tex,layer=GLASS):
        p=self.point
        layer.quad([p(l,y,back),p(r,y,back),p(r,y,front),p(l,y,front)],tex)



    def cap(self,l,r,y,back,front,tex,layer=METAL):
        p=self.point
        layer.quad([p(l,y,front),p(r,y,front),p(r,y,back),p(l,y,back)],tex)

    def solid(self,l,r,y,h,d,tex,back,layer=METAL):
        self.box(l,r,y,h,d,tex,back,layer=layer)
        layer.quad(self.path(l,r,y,h,back)[::-1],tex)


WEST=Wall(*PLAN['west'])
NORTH=Wall(PLAN['east'][0],PLAN['west'][0])
EAST=Wall(*PLAN['east'][::-1])
SOUTH=Wall(PLAN['west'][1],PLAN['east'][1])
PENT=PLAN['penthouse']
FLOORS=[0,4.54,8.61,12.54,16.47,20.40,24.33,28.26,32.19]
CHANNEL=(5,185,259,342)
STONE=(441,358,678,610)
WOOD=(689,729,882,855)
CEILING=(805,315,1014,344)
SOLAR=(895,729,1014,863)
GRASS=(688,620,1016,716)


def world(u,v):
    x,y,_=WEST.point(u,0,v)
    return X+x,Z-y


def rim(w,l,r,y,depth=.51):
    # A folded lip, a shadowed throat and the thin highlight on each slab.
    w.box(l,r,y-.16,y+.13,depth,5,.065,(0,2))
    w.pane(l,r,y+.073,y+.119,depth+.02,2,METAL)
    w.pane(l,r,y-.145,y-.074,depth+.01,1,METAL)


def channels(w,l,r,b,t,variant=0,d=.255):
    # Modules of 16 channels, scaled only within half a pitch.
    n=max(1,round((r-l)/7.23))
    for i in range(n):
        a=l+(r-l)*i/n
        c=l+(r-l)*(i+1)/n
        x=266*variant
        w.pane(a,c,b,t,d,(x+5,185,x+259,342))
        for j in range(4):
            u=a+(c-a)*(j+.5)/4
            w.box(u-.017,u+.017,b+.044,t-.044,d+.065,0,d-.006,(1,3))


def operable(w,l,r,b,t,n,d=.156):
    # Clear and frosted panes alternate with deep vertical glass sun fins.
    for j in range(n):
        a=l+(r-l)*j/n
        c=l+(r-l)*(j+1)/n
        u=805+35*((j+1)%6)
        w.pane(a,c,b,t,d,(u+1,186,u+32,304))
        w.box(a-.051,a+.051,b+.02,t,d+.29,8,d-.004,(1,3))
    w.box(l,r,b,b+.095,d+.19,1,d)
    w.box(l,r,t-.108,t,d+.38,2,d)


def office(w,l,r,b,t,j,d=.128):
    n=max(1,round((r-l)/12.38))
    for i in range(n):
        a=l+(r-l)*i/n
        c=l+(r-l)*(i+1)/n
        y=356+126*((j+i)%2)
        w.pane(a,c,b,t,d,(703,y+1,1020,y+119))
        for k in range(5):
            u=a+(c-a)*k/5
            w.box(u,u+.085,b+.04,t-.02,d+.21,0,d-.008,(1,3))


def stone(w,l,r,b,t,d=.158):
    n=max(1,round((r-l)/6.1))
    for i in range(n):
        a=l+(r-l)*i/n
        c=l+(r-l)*(i+1)/n
        w.pane(a,c,b,t,d,STONE)
    w.box(l,r,b,b+.27,d+.035,1,d-.006,(2,))


def wall_names():
    w=WEST
    # Two backlit lettering strips fixed to the south end of the roof band.
    for x in [43.2,46.8,50.4,53.7,56.85]:
        w.box(x-.053,x+.053,29.09,32.24,.706,6,.153)
    w.box(48.36,55.93,30.45,31.54,.78,(16,887,522,952),.66,layer=GLASS)
    w.box(42.23,57.31,29.65,30.29,.79,(544,909,1018,929),.66,layer=GLASS)
    for y in (29.59,30.38,31.58):
        w.box(42.06 if y<30 else 48.22,57.41 if y<30 else 56.13,y,y+.058,.826,3,.66)


def media():
    # One curved screen. Follow the facade from the north to the west
    # over a radius tangent to both walls, including an opaque back trim.
    w=WEST
    r=1.53
    t=.823
    u=r-t
    b=FLOORS[4]+.10
    h=FLOORS[7]-.075
    length=53.03
    inset=15.62
    xy=[(-t,-inset)]
    for j in range(11):
        a=math.pi*j/20
        xy.append((u-r*math.cos(a),-u+r*math.sin(a)))
    xy.append((length,t))
    dist=[0]
    for p,q in zip(xy,xy[1:]):
        dist.append(dist[-1]+math.dist(p,q))
    for j,(p,q) in enumerate(zip(xy,xy[1:])):
        v=Wall(world(*p),world(*q))
        l=4+1015*dist[j]/dist[-1]
        right=4+1015*dist[j+1]/dist[-1]
        v.pane(0,v.w,b,h,0,(l,4,right,171))
        for y in (b-.15,h):
            v.box(-.015,v.w+.015,y,y+.15,.021,1,-.61,(0,2))
            v.pane(-.011,v.w+.011,y+.067,y+.122,.036,8,METAL)
        if j==0 or j==len(xy)-2:
            x=0 if not j else v.w
            v.box(x-.055,x+.055,b-.15,h+.15,.039,0,-.62)
    # Visible soffit over the staircase and the short blind return.
    w.box(-.26,12.74,b-.396,b-.147,2.30,0,.02)
    w.pane(-.21,12.69,b-.253,b-.202,2.318,20)
    w.soffit(0,12.67,b-.404,.046,2.253,CEILING)
    w.box(-.3,12.89,b-.207,b-.15,2.345,1,.89)


def shell():
    w=WEST
    r=w.w
    for i in range(2,8):
        b,t=FLOORS[i:i+2]
        if i<4:
            channels(w,12.61,r+.24,b,t)
        elif i<7:
            channels(w,52.98,r+.24,b,t)
        else:
            channels(w,-.26,12.58,b,t)
            operable(w,12.58,47.93,b,t,34)
            channels(w,47.93,r+.24,b,t)
        l=12.5 if i<=4 else (52.91 if i<7 else -.48)
        rim(w,l,r+.46,b)
    wall_names()
    # The northern canopy belongs to the base game. Keep its frontage
    # free at ground level and carry the opening round the corner.
    n=NORTH
    stone(n,-.18,8.2,-.3,7.65)
    stone(n,15.43,n.w+.21,-.3,7.65)
    n.pane(8.2,15.43,-.24,4.27,.082,(171,737,510,856))
    stone(n,8.2,15.43,4.27,7.65)
    for j in range(5):
        u=8.32+j*1.75
        n.box(u-.039,u+.039,-.16,4.27,.17,3,.06,(1,3))
    n.box(-.22,n.w+.29,7.36,7.71,.35,0,.1)
    for j in range(4):
        a=j*n.w/4
        c=(j+1)*n.w/4
        n.pane(a,c,7.65,FLOORS[4],.09,(705,357,1018,600))
        n.box(a-.32,a+.32,7.62,FLOORS[4],.38,0,.065,(1,3))
    for i in range(4,8):
        b,t=FLOORS[i:i+2]
        if i<7:
            channels(n,-.24,n.w-15.57,b,t,1)
        else:
            channels(n,-.24,n.w-14.83,b,t,1)
            operable(n,n.w-14.83,n.w+.23,b,t,16)
        rim(n,-.47,n.w+.45 if i==7 else n.w-15.38,b)
    n.box(n.w-.27,n.w+.31,-.19,FLOORS[4]-.08,.49,0,.024)
    # Southern service bay follows the small dog-leg of the game's ring.
    pts=[PLAN['west'][1],*PLAN['south'],PLAN['east'][1]]
    for j,(a,c) in enumerate(zip(pts,pts[1:])):
        s=Wall(a,c)
        stone(s,-.16,s.w+.18,-.24,4.48)
        if j==4:
            office(s,-.11,s.w+.11,4.48,8.64,0)
        else:
            channels(s,-.15,s.w+.17,4.48,8.64,2)
        for i in range(2,8):
            b,t=FLOORS[i:i+2]
            if j==0:
                channels(s,-.21,s.w+.2,b,t,1)
            elif j==2:
                office(s,-.13,s.w+.15,b,t,i)
            elif j==4:
                operable(s,-.19,s.w+.125,b,t,8)
            else:
                s.pane(-.24,s.w+.24,b,t,.238,(539,185,618,339))
            rim(s,-.44,s.w+.46,b)
        rim(s,-.44,s.w+.46,4.48)
        rim(s,-.44,s.w+.46,32.19)
        s.box(-.26,s.w+.27,32.19,33.74,.244,0,.05,(2,))
    e=EAST
    stone(e,-.15,e.w+.14,-.64,FLOORS[1])
    for i in range(1,8):
        b,t=FLOORS[i:i+2]
        office(e,-.15,e.w+.15,b,t,i)
        rim(e,-.44,e.w+.46,b)
    for side in (n,w,e):
        rim(side,-.44,side.w+.46,32.19)
        side.box(-.28,side.w+.26,32.23,33.74,.242,0,-.38,(2,))
        side.pane(-.26,side.w+.27,33.09,33.57,.264,13,METAL)
        for i in range(round(side.w/2.88)+1):
            t=side.w*i/round(side.w/2.88)
            side.box(t-.022,t+.022,33.04,33.72,.314,3,.235,(1,3))
        side.box(-.34,side.w+.32,33.645,33.757,.335,2,-.32,(2,))
        if side is w or side is e:
            for u in (0,side.w):
                # A mitred corner flashing hides the aluminium return.
                side.box(u-.41,u+.41,33.625,33.777,.395,2,-.45)
    media()


def stairs():
    w=WEST
    s=PLAN['steps']
    l,r=s['l'],s['r']
    top=FLOORS[4]-.17
    last=s['first']+(s['count']-1)*s['rise']
    w.pane(l-.05,r+.05,last-.05,top,.062,(4,359,404,664))
    # Six real treads and nosings. The same dimensions define the
    # independently checked walking surfaces in fit-korean-history-museum.mjs.
    for j in range(s['count']):
        d=s['back']+s['tread']*(s['count']-j)
        y=s['first']+j*s['rise']
        w.pane(l,r,y-s['rise']-.025 if j else -.17,y,d,12,METAL)
        w.cap(l,r,y,.058 if j==s['count']-1 else d-s['tread']-.012,d,5)
        w.cap(l,r,y+.007,d-.062,d,0)
    for j,(a,b,d,q) in enumerate(PLAN['piers']):
        h=7.31 if j==0 else 1.49
        w.box(a,b,-.16,h,q,STONE,d)
        w.box(a,b,h,top,q,0,d)
        w.box(a-.012,b+.012,h-.077,h+.042,q+.029,3,d)
        w.box(a+.056,a+.115,h+.084,top-.012,q+.021,5,q)
        for v in range(2,10):
            if v*1.55>h+.2:
                w.pane(a,b,v*1.55,v*1.55+.016,q+.027,1,METAL)
    # Two parallel handrails per flight. Continue the slope towards
    # the relief without blocking the central line of either staircase.
    for x in (l+.19,6.25,7.37,r-.19):
        d0,d1=.086,2.133
        y0,y1=last+.94,s['first']+.94
        for k in (0,.44,1):
            d=d0+(d1-d0)*k
            y=y0+(y1-y0)*k
            w.solid(x-.027,x+.027,y-1.05,y,d+.031,3,d-.031)
        for j in (0,-.35):
            p=w.point
            for k in (-1,1):
                u=x+.031*k
                pts=[p(u,y0+j-.032,d0),p(u,y1+j-.032,d1),p(u,y1+j+.032,d1),p(u,y0+j+.032,d0)]
                METAL.quad(pts[::k],3)
            METAL.quad([p(x-.033,y1+j+.032,d1),p(x+.033,y1+j+.032,d1),
                        p(x+.033,y0+j+.032,d0),p(x-.033,y0+j+.032,d0)],2)


def entry():
    w=WEST
    e=w.w
    stone(w,12.66,20.12,-.08,8.62)
    channels(w,20.12,24.68,.16,8.62,2,.108)
    stone(w,24.68,31.51,-.09,8.62)
    for i in range(5):
        x=20.13+1.137*i
        w.box(x-.043,x+.043,.16,8.57,.208,2,.102,(1,3))
    w.box(20.01,24.78,.05,1.02,.258,5,.081)
    w.cap(20.03,24.76,1.031,.106,.251,15)
    # Full-height entrance and its tall reflected upper bank.
    l,r=31.51,e+.16
    for j in range(2):
        left,right=(l,51.12) if not j else (51.12,r)
        n=12 if not j else 5
        for i in range(n):
            g=left+(right-left)*i/n
            k=left+(right-left)*(i+1)/n
            x=5+i*56
            w.pane(g,k,-.12,4.55,.069,(x+1,729,x+54,852))
            u=431+20*((i+3*j)%12)
            w.pane(g,k,4.55,8.59,.076,(u+.5,621,u+19.5,664))
            w.box(g+.003,k-.003,7.29,7.35,.139,6,.066,(0,))
            w.box(g-.044,g+.044,.16,8.48,.158,6,.061,(1,3))
            w.box(g-.026,g+.026,4.5,8.56,.176,3,.132,(1,3))
            if not j and 3<=i<=8:
                # Bottom rail and handle of each sliding leaf.
                w.box(g+.02,k-.02,.62,.824,.13,4,.063,(2,))
                w.box(g+.04,k-.04,3.91,4.058,.142,1,.043)
                mid=g+.12 if i%2 else k-.12
                w.solid(mid-.024,mid+.024,1.41,2.41,.203,2,.156)
                for y in (1.41,2.375):
                    w.box(mid-.048,mid+.048,y,y+.048,.184,1,.068)
                w.pane(g+.045,k-.045,1.596,1.647,.126,13,METAL)
            else:
                w.box(g,k,.03,.875,.216,5,.049,(2,))
    for x in [31.51,36.43,41.3,46.21,51.12,55.97,e-.17]:
        w.box(x-.23,x+.23,4.31,8.61,.524,0,.042,(0,1,3))
        w.pane(x-.211,x+.214,6.34,6.371,.535,3,METAL)
    for x in [31.52,51.12,55.97,e-.17]:
        w.box(x-.17,x+.17,-.04,4.64,.23,5,.058)
    w.box(31.42,e+.16,4.358,4.655,.279,6,.066)
    w.box(31.42,e+.16,4.647,4.712,.316,5,.086)
    # A thin, flat, glass-edged entrance canopy. Four lighting runs
    # share the same UV rectangle, no active spotlights.
    l,r=30.64,50.19
    y=4.285
    w.box(l,r,y,y+.447,2.873,5,.029)
    w.box(l-.038,r+.036,y+.395,y+.487,2.92,2,.026)
    w.pane(l,r,y+.068,y+.277,2.884,18)
    w.pane(l,r,y+.03,y+.087,2.895,9)
    w.box(l-.012,r+.014,y-.031,y+.017,2.916,3,2.664)
    for i in range(4):
        a=l+.075+(r-l-.15)*i/4
        c=l+.075+(r-l-.15)*(i+1)/4
        w.soffit(a,c,y-.016,.167,2.637,CEILING)
    for i in range(10):
        x=l+(r-l)*(i+.5)/10
        w.pane(x-.015,x+.015,y+.04,y+.398,2.908,1,METAL)
        for v in (.73,2.21):
            w.soffit(x-.056,x+.056,y-.024,v-.048,v+.048,10)


def terrace():
    # Retain the generic roof and its core beneath this rooftop garden.
    w=WEST
    l,r,d,v,h=PENT
    y=TOP+.033
    w.cap(.07,59.91,y,-23.41,-.033,12)
    for j in range(6):
        w.cap(.46+j*9.84,.46+(j+1)*9.84,y+.01,-8.39,-.37,WOOD)
    w.cap(.54,21.75,y+.009,-22.73,-9.21,GRASS)
    # Low, silver-edged grass beds screen the mechanical core.
    for a,b,m,n in [(.86,8.12,-8.67,-1.12),(23.48,44.66,-6.33,-1.31),
                    (47.28,57.68,-6.33,-1.31),(.81,57.76,-23.17,-21.38)]:
        w.solid(a,b,y,y+.245,n,5,m)
        w.cap(a+.097,b-.097,y+.253,m+.097,n-.097,GRASS)
        for j in range(max(1,int((b-a)/2.43))):
            # A low clipped hedge. Alternate short leaf-coloured ridges.
            x=a+.48+j*2.43
            t=m+.45
            k=math.sin(j*13.42+a)
            shade=16 if j%3 else 17
            peak=y+.61+.085*k
            front,back=t+.36,t-.26
            p=w.point
            lo,hi=x+.17,x+1.72
            tips=[p(lo,peak-.029,front-.15),p(hi,peak,front-.17),
                  p(hi-.05,peak+.03,back+.13),p(lo+.043,peak+.041,back+.06)]
            base=[p(x,y+.24,front),p(x+1.92,y+.24,front),
                  p(x+1.91,y+.24,back),p(x+.018,y+.24,back)]
            for edge in range(4):
                i=(edge+1)%4
                METAL.quad([base[edge],base[i],tips[i],tips[edge]],15 if edge else 16)
            METAL.quad(tips,shade)
    # Benches, narrow safety glazing and subdued inset deck lights.
    for x in [9.02,13.56,18.12]:
        for k in (.25,2.15):
            w.solid(x+k,x+k+.18,y,y+.39,-2.05,1,-2.82)
        w.solid(x,x+2.66,y+.36,y+.49,-2.019,14,-2.886)
        w.cap(x,x+2.66,y+.493,-2.885,-2.02,WOOD)
        w.pane(x+.15,x+2.51,y+.34,y+.36,-2.013,9)
    for i in range(23):
        x=1.8+2.47*i
        w.cap(x-.059,x+.059,y+.033,-1.003,-.87,10,GLASS)
    # Step-back glass attic above the terrace. The original 3 m service
    # box remains inside this volume in both detail settings.
    ring=[(l,v),(r,v),(r,d),(l,d)]
    for j,(p,q) in enumerate(zip(ring,ring[1:]+ring[:1])):
        z=Wall(world(*p),world(*q))
        office(z,.01,z.w-.01,TOP+.005,h-.27,j,.026)
        z.box(-.294,z.w+.294,h-.352,h,.272,5,.008,(0,2))
        z.box(-.233,z.w+.233,h-.094,h+.012,.302,2,.135,(2,))
        z.box(-.04,z.w+.04,y+.036,y+.239,.15,1,.014,(2,))
    w.cap(l-.16,r+.16,h,d-.11,v+.14,3)
    for j in range(10):
        x=l+.06+(r-l-.12)*(j+.5)/10
        w.cap(x-.015,x+.015,h+.008,d-.095,v+.125,2)
    # Tilted photovoltaic tables on the attic and two small shade frames.
    for base,roof,run in [(24.03,h,4),(47.31,h,3),(10.04,y,2)]:
        for i in range(run):
            x=base+3.34*i
            low=roof+(2.57 if run==2 else .16)
            m=-14.52
            n=-10.34
            for u in (x+.13,x+2.94):
                for z in (m+.26,n-.26):
                    w.solid(u-.056,u+.056,roof-.012,low+(.398 if z==m+.26 else .055),z+.071,3,z-.071)
            p=w.point
            xyz=[p(x,low,n),p(x+3.15,low,n),p(x+3.15,low+.44,m),p(x,low+.44,m)]
            METAL.quad(xyz,SOLAR)
            METAL.quad([(a,b,c-.028) for a,b,c in xyz[::-1]],6)
            w.box(x,x+3.15,low-.063,low+.034,n+.03,1,n-.05)
            if run==2:
                w.soffit(x+.088,x+2.996,low-.04,n-.156,n-.096,9)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    shell()
    entry()
    stairs()
    terrace()
    with tempfile.TemporaryDirectory() as tmp:
        folder=Path(tmp)
        atlases(folder)
        GLASS.create('MUCH | cast glass, night and moon',folder,True)
        METAL.create('MUCH | stone, fins and aluminium',folder,False)
        raw=folder/'much.glb'
        bpy.ops.export_scene.gltf(filepath=str(raw),export_format='GLB',export_yup=True,
                                  export_extras=True,export_image_format='AUTO')
        subprocess.run(['node_modules/.bin/gltfpack','-i',raw,'-o',OUT,
                        '-cc','-vp','15','-vt','12','-ke'],check=True)
        print('Korean history museum',OUT.stat().st_size,'bytes,',
              sum(len(f)-2 for f in GLASS.faces+METAL.faces),'triangles')


if __name__=='__main__':
    build()
