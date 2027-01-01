"""Grand Central, Sejong-daero 14. From the repository root run
blender -b -t 1 -P scripts/blender/grand_central.py
Requires Blender 4.3, Pillow, DejaVu Sans Bold and gltfpack. See grand_central.md.
All surfaces and both light states are drawn here. No image input.
"""
import json
import math
from pathlib import Path
import struct
import subprocess
import tempfile

import bpy
from PIL import Image, ImageDraw, ImageFont

OUT = Path('public/models/heroes/grand-central.glb')
PLAN = json.loads(Path(__file__).with_suffix('.json').read_text())
X, Y, Z = PLAN['anchor']
C, S = math.cos(PLAN['yaw']), math.sin(PLAN['yaw'])
W, H = 1024, 1024
PORCH, HALL, OFFICE, TOP = 10.34, 18.46, 25.64, 124.38
FLOOR = (TOP - OFFICE) / 26
# Plate, graphite, highlight, polished reveal, recess, flashing, smoke,
# edge, bronze, cove light, white LED, shadow, fixtures, pale sky, brass.
CHIPS = ['354656', '202932', '75899a', '546677', '0e1b27', '90a6b4',
         '1e3746', '101921', '72513c', 'e1b784', 'd6d8d3', '273344',
         '889397', '9ab5c4', 'b29a7e', '292727']
SOURCES = {9: 'ffb453', 10: 'ffefcd', 8: '8d4c28', 14: 'c28b59'}


def tint(hex_color, value=1):
    return tuple(round(min(255, max(0, c*value))) for c in bytes.fromhex(hex_color))


def moment(x, y):
    return (x*149 + y*271 + x*y*71 + x*x*11 + y*y*31) % 131


class Painter:
    def __init__(self, day, night):
        self.day, self.night = ImageDraw.Draw(day), ImageDraw.Draw(night)
        self.x, self.y = 0, 0

    def rect(self, l, t, r, b, day, night='000000'):
        p = (self.x+l, self.y+t, self.x+r, self.y+b)
        self.day.rectangle(p, '#'+day if isinstance(day,str) else day)
        self.night.rectangle(p, '#'+night if isinstance(night,str) else night)

    def line(self, points, day, night, width=1):
        p = [(self.x+x, self.y+y) for x,y in points]
        self.day.line(p, '#'+day, width)
        self.night.line(p, '#'+night, width)


def cassette(a):
    # A full-bay pitch spans 32 texels. The two outside bays turn
    # the corner after half a pitch. The conference room spans two rows.
    for j in range(27):
        tall = j == 26
        m = 63 if tall else 31
        for i in range(14):
            a.x, a.y = 32*i-12, 4+32*j
            k = moment(i+7, j+2)
            a.rect(0, 0, 31, m, '3e4e5d', '0c1219')
            a.rect(1, 2, 30, m-2, '172532', '080e16')
            a.rect(2, 4, 29, m-3, '586874', '141e29')
            a.rect(4, 5, 27, m-4, '23313e', '080f19')
            a.rect(5, 6, 26, m-5, '0e1721')
            a.rect(5, 6, 5, m-6, '88929a', '3b4651')
            a.rect(6, m-6, 25, m-6, '6e8799', '273748')
            level = j/26
            sky = '7699ad' if i%3 else '82a1b3'
            dim = 1.25 - .52*level + (k%8-4)*.015
            warm = j >= 25 or j in (0, 1) or j%9 == 3 and i > 8
            on = (j > 1 and (k<106 or j in (8,14,23)) and j not in (4,15)) or k<16
            glow = ('ffc580' if warm else 'c4d4db') if on else '22374d'
            a.rect(7, 7, 24, m-7, tint(sky,dim), tint(glow,.54+.005*(k%72)))
            # Head track, roller blinds and a shallow reflected skyline.
            blind = 1+(k%10 if k%6==0 else k%3)
            a.rect(7, 7, 24, 7+blind, tint('9aadba',dim*.94), tint(glow,.64))
            if k%6==0:
                a.rect(7, 8+blind, 24, 8+blind, '4f6270', tint(glow,.37))
            edge = 18 + math.floor(4*math.sin(i*.7)) + i%2
            if j>=edge or tall:
                cut = m-11 if j==edge else m-16 if not tall else 32
                a.rect(7, cut, 24, m-7, tint('3e5d70',dim), tint(glow,.46))
                for u in range(9, 24, 5):
                    a.rect(u, cut, u, m-7, '536677', tint(glow,.59))
            if on:
                dx = round((6-i)*.54)
                if j>=25:
                    a.line([(8, 16), (13, 10), (22, 10)], 'c8af93', 'fff0c4')
                for u in (10, 20) if j > 15 else (14,):
                    y = max(10+blind, m-13 if not tall else 28)
                    a.line([(u, y+3), (u+dx, y-2)], 'c1c1b1', 'ffedd0' if warm else 'fffde8', 2)
                if tall:
                    a.rect(7, 34, 24, 35, '21313f', '352b2b')
                    a.rect(12, 38, 19, 51, '39566c', '86643e')
                    a.rect(8, 48, 23, 50, '344653', '4d3e34')
            a.rect(7, m-8, 24, m-7, '314455', tint(glow,.24))
            a.rect(25, 6, 26, m-7, '192733', '0a1724')
            a.rect(2, 3, 29, 3, '7e929e', '253447')
            a.rect(2, m-2, 29, m-2, '27333e', '101822')


def curtains(a):
    # Two long runs of slim clear glass. Reflections share a silhouette
    # across mullions. Lighting changes by tenant suite rather than cell.
    for j in range(26):
        for i in range(32):
            a.x, a.y = 440+14*i, 4+20*j
            k = moment(i+13,j+11)
            zone = moment(i//5+2, j+3)
            warm = (j in (6, 16, 23) and i<4+j%9) or (j==8 and i>24) or j==25
            on = j>0 and (zone<107 or j in (4,6,15,20)) and j not in (2,12,22)
            if j in (0,2,12,22):
                on = k < 27
            glow = ('ebc999' if warm else 'c7dade') if on else '253d51'
            scale = .62+.17*math.sin(.9*i)+.04*(k%6) if on else .78
            # A row of ceiling fixtures and desks against the reflected city.
            dim = 1.18-.32*j/25+.06*math.cos(.25*i)+(k%9-4)*.012
            a.rect(0,0,13,19,'273f53','0e1823')
            a.rect(1,1,12,17,tint('89b1c6',dim),tint(glow,scale))
            a.rect(1,1,12,2,tint('6588a0',dim),tint(glow,.57*scale))
            a.rect(1,3,12,3,'b0bec0',tint(glow,1.21*scale))
            if k%7==0:
                a.rect(1,4,12,7+k%6,tint('b0b8b4',dim),tint(glow,.86*scale))
            if on:
                a.rect(2,4,10,4,'c3cbca','fffce8' if not warm else 'ffe6b9')
                a.rect(5,7,11,7,'aec5c7',tint(glow,1.13))
                if k%4==1:
                    a.rect(3,12,7,15,'516977','536166' if not warm else '483930')
            cut = [21,16,13,10,13,20,24,26,19,17,7,13,12,18,24,22][i//2]
            if j >= cut:
                y = 7+k%5 if j==cut else 1
                col = '40627a' if i%6 else '537b91'
                a.rect(1,y,12,16,tint(col,dim),tint(glow,scale*.77))
                for row in range(y,17,5):
                    a.rect(1,row,12,row,'2e4559',tint(glow,scale*.47))
                    a.rect(2,row+1,11,row+1,'6f8998',tint(glow,scale*.82))
                if on:
                    a.rect(2,4,9,4,'a4b3b9','e9ece3' if not warm else 'ffdea1')
            a.rect(0,1,0,18,'243846','182536')
            a.rect(1,1,1,17,tint('b5ced0',dim),'566574' if on else '1e2b35')
            a.rect(2,16,12,17,'5f8598',tint(glow,.29*scale))
            a.rect(0,18,13,18,'1b2b39','0a1521')
            a.rect(0,19,13,19,'374e63','212e3a')


def atrium(a):
    # Layer reflected office façades over a colonnade and escalator,
    # then hang a warm field of pin lights above the stone gallery.
    a.x, a.y = 440, 532
    a.rect(0,0,447,283,'183246','05111a')
    for i in range(16):
        k = moment(i,37)
        x = 28*i
        for j in range(4):
            y = j*71
            a.rect(x+1,y+1,x+26,y+68,tint('477893',1-j*.15+k%7*.025),'1d303c')
            for v in range(y+3,y+64,9):
                a.rect(x+2,v,x+25,v+2,'234455','182b38')
                a.rect(x+3,v+1,x+17,v+1,'5a889e','304652' if (v+k)%5 else '917552')
            if i in (2,4,5,8,11,13):
                a.rect(x+2,y,x+8,y+67,'163b53','1b2b36')
            if i in (2,6,11,15):
                a.rect(x+10,y,x+19,y+69,'7c918d','7a6042')
                a.rect(x+10,y,x+12,y+69,'445660','2e3131')
                a.rect(x+16,y,x+17,y+69,'acb1a3','b18458')
    for top in (4,114,210):
        # Recessed ceiling baffles, rows of small round downlights.
        a.rect(5,top,440,top+36,'4b5860','554538')
        for x in range(6,440,5):
            a.line([(x,top+35),(round(218+.87*(x-218)),top+2)],'273c4a','2e2c2b',2)
        for y in (9,21,33):
            for x in range(12,430,17):
                u = round(218+(.87+.004*y)*(x-218))
                a.rect(u,top+y,u+2,top+y+1,'adb3ad','ffe0a5')
                a.rect(u+1,top+y,u+1,top+y+1,'e2ccc0','fff9d7')
        a.rect(4,top+38,441,top+39,'a6a290','e5ae62')
    for x in (16,88,266,387):
        a.rect(x,46,x+10,278,'627781','5d513e')
        a.rect(x,46,x+3,278,'243e50','282b2e')
        a.rect(x+4,46,x+5,278,'a6a499','99794f')
    a.rect(18,161,432,178,'355568','493e36')
    a.rect(18,161,432,162,'c2bbaa','ffe4a1')
    a.rect(18,176,432,178,'162d39','191818')
    for offset in (0,17):
        a.line([(98,261+offset),(205,174+offset),(246,174+offset)],'223a47','181d24',10)
        a.line([(98,255+offset),(205,168+offset),(246,168+offset)],'91a5ae','916b44',3)
        a.line([(98,251+offset),(205,164+offset),(246,164+offset)],'d6d2b3','ffe1a0')
    for i in range(16):
        x=28*i
        # Street reflection sliced into each panel, with silk-screen band.
        if i in (0,1,3,5,10,12,13,15):
            for y in range(53+i%2*10,282,19):
                a.rect(x+2,y,x+24,y+3,'35536b','2a3d46')
                a.rect(x+3,y+1,x+21,y+1,'6893a5','4b5a58' if i%2 else '6b6f61')
        a.rect(x,67,x+27,86,'285572','102c43')
        a.rect(x,69,x+27,70,'407891','214059')
        a.rect(x,103,x+27,104,'0a1f30','050d16')
        a.rect(x,197,x+27,199,'102031','0b1623')
        a.rect(x,0,x+1,283,'1d2e3b','0a1721')
        a.rect(x+2,0,x+2,283,'738c96','31475a')
    a.rect(0,281,447,283,'112331','080b0f')


def doors(a):
    # Four twelve-foot storefronts with separate door pulls, mullions
    # and visible furnishings. The game adds its own tenant signs.
    for kind in range(4):
        a.x, a.y = 440 + kind*112, 822
        a.rect(0,0,111,125,'152b39','0d1920')
        for i in range(3):
            x=4+i*35
            a.rect(x,3,x+31,117,'395464','5e5142' if kind!=3 else '244051')
            for j in range(4):
                w=5+j*7
                a.rect(x+w,4,x+w+2,21,'243a43','322720')
            for j in (8,17):
                a.rect(x+6,j,x+25,j+1,'f1dbc2','ffeab1')
            a.rect(x,24,x+31,27,'152a34','191b20')
            a.rect(x,28,x+31,29,'a59379','db9e59')
            a.rect(x,64,x+31,112,'283d43','453730')
            for j in range(34,107,15):
                a.rect(x,j,x+31,j+1,'496274','343c3c')
                for w in range(2,28,10):
                    a.rect(x+w,j+3,x+w+3,j+4,'536d7c','867457' if i else '455361')
            if kind==1:
                for y in (60,78,96):
                    for u in range(2,27,6):
                        a.rect(x+u,y-8,x+u+3,y,'999a83','d79e63' if u%4 else '7d796c')
                    a.rect(x,y,x+31,y+1,'172831','221d17')
                    a.rect(x,y+2,x+31,y+2,'b2977d','f4d292')
            if kind==2:
                for u in (8,22):
                    a.line([(x+u,33),(x+u,61)],'2c2b29','262523')
                    a.rect(x+u-3,59,x+u+3,61,'d1b38a','ffe298')
                    a.rect(x+u-6,92,x+u+5,95,'49575a','382720')
                    a.rect(x+u-1,96,x+u+1,108,'383a38','34271f')
            if not kind:
                a.rect(x+2,40,x+4,109,'657e84','796749')
                a.rect(x+23,37,x+29,109,'859798','b68d54')
                a.rect(x+24,37,x+25,109,'d1cebb','f6dfa5')
            a.line([(x+4,31),(x+12,87)],'5c7780','5c5b55')
            a.rect(x,110,x+31,116,'728184','6c5d53')
            a.rect(x,117,x+31,118,'172127','101418')
            a.rect(x-1,3,x-1,117,'64747b','7c6c5c')
        a.rect(0,0,111,2,'6a7e87','513f30')
        a.rect(0,120,111,124,'66737b','302c26')
        a.rect(3,120,107,120,'b7ae9e','bd8952')
        if kind!=1:
            for x in (50,60):
                a.rect(x,64,x+1,93,'272624','574233')
                a.rect(x+1,64,x+2,93,'d3c5a2','deb889')


def stonework(a):
    # 8 m stretches of split granite, narrow slot drains and warm
    # in-ground wayfinding lamps. No additional signs or raised objects.
    for tile in range(4):
        a.x,a.y=898,256*tile+2
        a.rect(0,0,123,251,'666862','0c0f15')
        for i in range(21):
            y=i*12
            for j in range(11):
                x=12*j-6*(i%2)
                tone=moment(j+tile,i+3*tile)
                shade='929698' if tone>27 else '8a9092'
                if i in (2,18) or tile==1 and j==2:
                    shade='626869'
                a.rect(max(0,x),y+1,min(x+10,123),y+11,
                       tint(shade,.93+.02*(tone%7)),tint('151921',.85+.04*(tone%6)))
        if tile in (1,2,3):
            for y in (42,207):
                a.rect(0,y-1,123,y+2,'44484b','090d13')
                for x in range(0,124,4):
                    a.rect(x,y,x+1,y+1,'a3a098','2d2823')
        if tile in (2,3):
            for i in (30,92):
                for j in (42,207):
                    for r in range(34,1,-1):
                        glow=math.exp(-r*.12)
                        a.night.ellipse((a.x+i-r,a.y+j-r,a.x+i+r,a.y+j+r),
                                        fill=(round(20+218*glow),round(23+120*glow),round(29+45*glow)))
                    a.rect(i-2,j-2,i+2,j+2,'56534c','ae7045')
                    a.rect(i-1,j-1,i+1,j+1,'c9b994','d8af71')
                    a.rect(i,j,i,j,'ebe0c5','ffeeb5')
        if tile==3:
            for y in range(55,199):
                power=math.sin((y-55)*math.pi/144)
                for x in range(6):
                    a.rect(116+x,y,116+x,y,'88796a',tint('995326',power*(x+1)/6))


def clipped(poly,a,b,d):
    out=[]
    for i,(u,v) in enumerate(poly):
        x,z=poly[i-1]
        p,q=a*x+b*z-d,a*u+b*v-d
        if (p>=0)!=(q>=0):
            t=p/(p-q)
            out.append((x+t*(u-x),z+t*(v-z)))
        if q>=0:
            out.append((u,v))
    return out


def paving():
    # Follow the actual ground vertex by vertex. At every 10 m grid cell
    # split on the same diagonal as the terrain and walking physics.
    data=Path('public/chunks/height_-1_0.bin').read_bytes()
    magic,version,tx,tz,step,n,halo=struct.unpack_from('<4sHhhHHH',data)
    assert (magic,version,tx,tz,step,n,halo)==(b'HDEM',1,-1,0,10,105,2)
    def height(x,z):
        i=(x+1000)//10+halo+n*(z//10+halo)
        assert data[16+2*n*n+i]!=3
        return struct.unpack_from('<h',data,16+2*i)[0]/10-Y+.028

    # Rectangular plots avoid the vendor kiosk, annex, western kerb and
    # the existing raised pavement, with a short inlay to the glass doors.
    strips=[]
    for i in range(3):
        for j in range(3):
            a,b=-60.6+i*8.74,-27.02+j*13.34
            strips.append((a,a+8.74,b,b+13.34,int(i==0)))
    strips.extend([(-60.6,-53.3,13,25.75,2),(-53.3,-45.99,13,25.75,3),
                   (-45.99,-42.98,13,15,0),(-45.99,-42.98,24,25.75,0)])
    for x in range(-390,-310,10):
        for z in range(890,970,10):
            for sign in (10,-10):
                a,b=(x,z) if sign>0 else (x+10,z+10)
                h=height(a,b)
                hu=(height(a+sign,b)-h)/sign
                hv=(height(a,b+sign)-h)/sign
                # Local positions and upward winding.
                tri=[(C*(m-X)+S*(n-Z),-S*(m-X)+C*(n-Z))
                     for m,n in [(a,b),(a,b+sign),(a+sign,b)]]
                for l,r,y,t,variant in strips:
                    cut=tri
                    for A,B,D in [(1,0,l),(-1,0,-r),(0,1,y),(0,-1,-t)]:
                        cut=clipped(cut,A,B,D)
                        if len(cut)<3:
                            break
                    for k in range(2,len(cut)):
                        face=[cut[0],cut[k-1],cut[k]]
                        (p,q),(m,nv),(i,j)=face
                        if (m-p)*(j-q)-(nv-q)*(i-p)>-.001:
                            continue
                        xyz=[]
                        uv=[]
                        for u,v in face:
                            xx,zz=world(u,v)
                            xyz.append((xx-X,Z-zz,h+hu*(xx-a)+hv*(zz-b)))
                            uv.append(((900+120*(u-l)/(r-l))/W,1-(4+variant*256+248*(v-y)/(t-y))/H))
                        GLASS.face(xyz,uv)


def atlases(folder):
    day=Image.new('RGB',(W,H),'#394756')
    night=Image.new('RGB',(W,H))
    a=Painter(day,night)
    cassette(a)
    curtains(a)
    atrium(a)
    doors(a)
    stonework(a)
    a.x=a.y=0
    a.rect(0,904,425,951,'1b2c3b','0a151f')
    face=ImageFont.truetype('DejaVuSans-Bold.ttf',30)
    for pen,colour in ((a.day,'#fcf6df'),(a.night,'#fffbe2')):
        pen.text((210,929),'G R A N D  C E N T R A L',fill=colour,font=face,anchor='mm')
    for i,color in enumerate(CHIPS):
        a.rect(i*26,960,i*26+25,1023,color,SOURCES.get(i,'000000'))
    for x in range(440,680,6):
        a.rect(x,960,x+5,1023,'151c22','060b12')
        a.rect(x,960,x+2,1023,'5a656a','2c2930')
        a.rect(x,960,x+1,1023,'83919a','504338')
    for y in range(960,1024,8):
        a.rect(690,y,891,y+7,'795f4c','a0673d')
        a.rect(690,y,891,y+1,'382e29','3f2b20')
    for im,name in [(day,'coffers'),(night,'evening')]:
        im.convert('P',palette=Image.Palette.ADAPTIVE,colors=96).save(folder/(name+'.png'),optimize=True)


def patch(q):
    if isinstance(q,int):
        x=q*26
        return x+7,972,x+19,1008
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
        for tex,socket in [('coffers','Base Color'),('evening','Emission Color')]:
            if not lit and tex=='evening':
                continue
            n=nodes.new('ShaderNodeTexImage')
            n.image=bpy.data.images.load(str(folder/(tex+'.png')),check_existing=True)
            mat.node_tree.links.new(n.outputs['Color'],p.inputs[socket])
        if lit:
            mat['receiveShadow']=True
            p.inputs['Emission Strength'].default_value=1
        p.inputs['Metallic'].default_value=.28 if lit else .36
        p.inputs['Roughness'].default_value=.27 if lit else .61


GLASS, METAL = Batch(), Batch()


def world(u,v):
    return X+C*u-S*v,Z+S*u+C*v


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

    def box(self,l,r,y,h,d,tex,back=.1,edges=(0,1,2,3),layer=METAL):
        f,b=self.path(l,r,y,h,d),self.path(l,r,y,h,back)
        layer.quad(f,tex)
        for i in edges:
            j=(i+1)%4
            METAL.quad([b[i],b[j],f[j],f[i]],(4,1,2,3)[i])

    def soffit(self,l,r,y,back,front,tex,layer=GLASS):
        p=self.point
        layer.quad([p(l,y,back),p(r,y,back),p(r,y,front),p(l,y,front)],tex)


def screen(a,b):
    return Wall(world(*a),world(*b))


def roof(w,end=False):
    r=w.w
    # Penthouse fascia, bright corner catches and continuous flashing.
    w.box(-.47,r+.47,TOP-.34,TOP,.47,0,.12,(0,2))
    w.pane(-.47,r+.47,TOP-.058,TOP,.495,5,METAL)
    if not end:
        w.box(1,r-1,TOP-FLOOR-.34,TOP-FLOOR+.11,.42,4,.14,(0,2))
        w.pane(1,r-1,TOP-FLOOR-.15,TOP-FLOOR-.062,.44,8)


def dark_end(u):
    # Both outer walls have 12 full cassettes flanked by edge returns.
    w=screen((u,-25.75),(u,25.75)) if u<0 else screen((u,25.75),(u,-25.75))
    r=w.w
    start,stop=(4,420) if u<0 else (420,4)
    w.pane(-.17,r+.17,OFFICE,TOP,.175,(start,4,stop,836))
    w.pane(-.17,r+.17,HALL,OFFICE,.175,(start,836,stop,900))
    # Sloped metal lips, light on the upstand and a black shadow return.
    for j in range(13):
        x=r*(j+.5)/13
        w.box(x-.19,x+.19,HALL,TOP,.34,0,.15,(1,3))
        w.pane(x-.18,x-.12,HALL,TOP,.352,3,METAL)
        w.pane(x+.13,x+.18,HALL,TOP,.352,1,METAL)
    for j in range(26):
        y=OFFICE+j*FLOOR
        w.box(-.4,r+.4,y-.14,y+.14,.40,0,.14,(0,2))
        w.pane(-.41,r+.41,y+.083,y+.14,.415,3,METAL)
    for x in (0,r):
        w.box(x-.36,x+.36,HALL,TOP,.37,1,.15,(1,3))
    w.box(-.42,r+.42,HALL-.28,HALL+.09,.43,7,.04,(0,2))
    w.pane(0,r,HALL-.13,HALL-.075,.45,3,METAL)
    for j in range(13):
        x=r*(j+.5)/13
        w.soffit(x-.085,x+.085,HALL-.31,.18,.37,10)
    roof(w,True)


def curtain(w,i,outer=0,reverse=False,core=False):
    r=w.w
    cap = 115.8 if core else TOP
    # At the corner where the long end turns, the edge of one dark
    # coffer remains visible against the clear silver curtain wall.
    l,b = -.14,r+.14
    if outer:
        q = (-.16,2.66) if outer<0 else (r-2.66,r+.16)
        w.pane(*q,OFFICE,TOP,.18,(22,4,51,836))
        w.pane(*q,HALL,OFFICE,.18,(22,836,51,900))
        for x in q:
            w.box(x-.18,x+.18,HALL,TOP,.36,0,.14,(1,3))
        for j in range(26):
            y=OFFICE+j*FLOOR
            w.box(q[0]-.22,q[1]+.22,y-.14,y+.14,.4,0,.16,(0,2))
        if outer<0:
            l=q[1]
        else:
            b=q[0]
    n=round((b-l)/1.69)
    if outer:
        n=16
    start=440+(224 if i%2 else 0)
    stop=start+14*n
    if reverse:
        start,stop=stop,start
    w.pane(l,b,OFFICE,cap,.145,(start,4+(TOP-cap)*20/FLOOR,stop,524))
    if outer:
        w.pane(l,b,HALL,OFFICE,.145,(440,532,888,694))
    else:
        w.pane(l,b,HALL,OFFICE,.145,(440,428,440+14*n,468))
    for j in range(n+1):
        x=l+(b-l)*j/n
        w.box(x-.045,x+.045,HALL,cap,.263,3,.13,(1,3))
    for j in range(26):
        y=OFFICE+j*FLOOR
        if y+.2>cap:
            continue
        if outer or j%3==0:
            w.box(l,b,y-.083,y+.064,.30,1,.135,(0,2))
    if outer:
        # Black band at the base of the penthouse, with bronze lighting
        # traced around the most visible south-facing crown.
        y=TOP-FLOOR
        w.box(l,b,y+.35,TOP-.45,.27,(440,961,678,1022),.13,(0,2))
        for j in range(7):
            x=l+(b-l)*(j+.5)/7
            w.pane(x-1.21,x+1.21,y+.71,y+1.11,.30,8)
        if i==1:
            w.pane(l+.23,b-.16,y-.20,y-.086,.44,9)
            w.pane(b-.14,b,HALL,y-.14,.447,9)
        else:
            w.pane(l+.2,b-.2,y-.20,y-.086,.44,14)
        w.box(l,b,HALL-.16,HALL+.15,.33,1,.125,(0,2))
        roof(w)
    else:
        w.box(-.16,r+.16,cap-.28,cap,.28,0,.13,(0,2))


def skyline():
    dark_end(-34.4)
    dark_end(34.4)
    # The clear twin elevations face Toegye-ro and the station plaza.
    curtain(screen((-34.4,25.75),(-4.85,25.75)),0,-1)
    curtain(screen((4.85,25.75),(34.4,25.75)),1,1)
    curtain(screen((34.4,-25.75),(4.85,-25.75)),2,-1,True)
    curtain(screen((-4.85,-25.75),(-34.4,-25.75)),3,1,True)
    for j,(a,b) in enumerate([(-25.75,-10),(9.5,25.75)]):
        curtain(screen((-4.85,b),(-4.85,a)),j)
        curtain(screen((4.85,a),(4.85,b)),1-j,reverse=True)
    curtain(screen((-4.85,9.5),(4.85,9.5)),0,core=True)
    curtain(screen((4.85,-10),(-4.85,-10)),1,core=True)
    # The two fire walls continue above the recessed service link.
    for x in (-4.85,4.85):
        w=screen((x,9.5),(x,-10)) if x<0 else screen((x,-10),(x,9.5))
        w.pane(-.14,w.w+.14,115.8,TOP,.145,(440,4,594,49))
        w.box(-.16,w.w+.16,TOP-.28,TOP,.28,0,.11,(0,2))


def mullions(w,l,r,base,cap,n,d,accent=False):
    for j in range(n+1):
        x=l+(r-l)*j/n
        w.box(x-.042,x+.042,base,cap,d+.085,4,d-.014,(1,3))
        if accent and not j%4:
            w.pane(x-.03,x+.03,base+.3,cap-.5,d+.096,8)
    for y in (.31,.66):
        h=base+(cap-base)*y
        w.box(l,r,h-.055,h+.055,d+.103,1,d-.01,(0,2))


def gallery(w,grade,limit,wall_index,host,entry=False):
    # Each bottom edge follows the real 10 m terrain triangles. The
    # signed shop band remains behind the 10 cm plaque and 16 cm signs.
    r=w.w
    n=max(1,round(r/4.55))
    d=.045
    def at(t):
        v=max(0,min(t/r,1))*(len(grade)-1)
        i=min(int(v),len(grade)-2)
        return grade[i]+(grade[i+1]-grade[i])*(v-i)

    def slope(l,b,lo,hi,d,tex,layer=GLASS):
        q=w.point
        layer.quad([q(l,lo[0],d),q(b,lo[1],d),q(b,hi[1],d),q(l,hi[0],d)],tex)

    # Top of this entire shopfront aligns with the stepped podium.
    upper=min(limit-.45,max(grade)+4.59)
    for i in range(n):
        l,b=r*i/n,r*(i+1)/n
        p,q=at(l),at(b)
        kind=(i+wall_index+host)%4
        if entry:
            kind=0
        s=440+kind*112
        toe=p-.24,q-.24
        head=min(p+4.49,upper),min(q+4.49,upper)
        slope(l-.02,b+.02,toe,head,d,(s+1,823,s+111,946))
        slope(l-.02,b+.02,(p+.03,q+.03),(p+.135,q+.135),.062,1,METAL)
        # Slope compensation gets its own UVs. A transom rises gradually
        # as the walk falls away, without stretching any ceiling fixture.
        x0=440+98*(i%4)
        x1=x0+94
        y0=595
        base=[w.point(l-.02,head[0],d),w.point(b+.02,head[1],d),
              w.point(b+.02,upper,d),w.point(l-.02,upper,d)]
        GLASS.face(base,[(x0/W,1-(y0+18*(upper-head[0]))/H),
                         (x1/W,1-(y0+18*(upper-head[1]))/H),
                         (x1/W,1-y0/H),(x0/W,1-y0/H)])
        w.pane(l-.038,l+.038,toe[0],upper,.061,3,METAL)
        if kind in (0,2) and (p+q)/2+1.8<upper:
            x=(l+b)/2
            base=at(x)
            for delta in (-.20,.20):
                u=x+delta
                w.pane(u-.022,u+.022,base+.85,base+1.54,.068,14)
    if limit>upper+.01:
        extent=min(448,max(28,round(r/1.8)*28))
        # Keep the escalator on the large atrium elevation only. Short
        # vestibules use separate transoms and reflected office bays.
        top=532
        bottom=top+min(282,round((limit-upper)*21))
        start=888-extent if extent<=200 else 440
        w.pane(-.04,r+.04,upper,limit,.047,(start,top,start+extent,bottom))
        # Exposed mullions are above the high point of hanging blades.
        free=(host==253 and wall_index in (1,2,3)) or (host==196 and wall_index in (0,7))
        outset=max(upper,12.7)
        if host==253 and wall_index==5:
            outset=limit
        if free:
            outset=upper
        if limit-outset>1.2:
            mullions(w,0,r,outset,limit,max(1,round(r/1.77)),.056,True)


def entrance(w,center,y,width,depth):
    # Plain, individually spaced letters above a stepped bronze canopy.
    a,b=center-width/2,center+width/2
    w.box(a,b,y,y+.33,depth,1,.04)
    w.soffit(a+.07,b-.07,y-.025,.07,depth-.07,(690,962,890,1021))
    w.pane(a,b,y+.055,y+.125,depth+.016,9)
    w.pane(a,b,y+.22,y+.284,depth+.017,14)
    for t in (.12,.88):
        # A fine brass hanger joins the front trim to the transom.
        x=a+width*t
        q=w.point
        for side in (-1,1):
            strip=[q(x-.025,y+.31,depth-.22),q(x+.025,y+.31,depth-.22),
                   q(x+.025,y+1.68,.05),q(x-.025,y+1.68,.05)]
            METAL.quad(strip[::side],14)
    for x in (a,b):
        p=w.point
        GLASS.quad([p(x,y+.05,.08),p(x,y+.05,depth),
                    p(x,y+.124,depth),p(x,y+.124,.08)][::1 if x==a else -1],9)
    for j in range(10):
        x=a+width*(j+.5)/10
        for k in (.34,.8):
            t=k*depth
            w.soffit(x-.055,x+.055,y-.04,t-.056,t+.056,10)
    # Mount the name on the canopy lip, keeping the full letter height
    # visible to a pedestrian approaching from either side.
    w.box(center-3.45,center+3.45,y+.328,y+1.14,depth+.016,(3,906,423,950),
          depth-.09,(1,2,3),GLASS)
    METAL.quad(w.path(center-3.45,center+3.45,y+.33,y+1.14,depth-.09)[::-1],1)
    w.box(a+.03,a+.13,y-4.3,y,.069,1,.043,(1,3))
    w.box(b-.13,b-.03,y-4.3,y,.069,1,.043,(1,3))


def podium():
    # Omit the internal boundaries at the tower and gallery junctions.
    skip={196:{2,5},253:{6},249:{1,3},173:{1}}
    for host in (196,249,253,173):
        row=PLAN['next'][str(host)]
        pts=list(zip(row['p'][::2],row['p'][1::2]))
        levels=row['gradeCm']
        for i,p in enumerate(pts):
            if i in skip[host]:
                continue
            j=(i+1)%len(pts)
            w=Wall(pts[j],p)
            grade=[v*.01-Y for v in (levels[i]+[levels[j][0]])[::-1]]
            west=host==173 and i==5
            east=host==253 and i==3
            gallery(w,grade,PORCH if host==173 else HALL,i,host,east or west)
            if west:
                entrance(w,w.w/2,4.83,8.54,2.42)
            if east:
                entrance(w,5.73,15.08,9.12,2.38)
            if host==173:
                w.box(-.12,w.w+.12,PORCH-.23,PORCH,.13,1,.04,(0,2))
            if host==196 and i==6:
                w.pane(-.025,w.w+.025,5.85,6.28,.064,6,METAL)
    # A short return joins the western annex to the main facade above
    # its roof, on the same shared edge where the ground walls stop.
    w=screen((-34.4,13),(-34.4,25.75))
    w.pane(-.12,w.w+.12,PORCH,HALL,.11,(674,532,888,682))
    mullions(w,0,w.w,PORCH,HALL,7,.12)
    projecting_bay(-1)
    projecting_bay(1)


def projecting_bay(side):
    # The projecting meeting room is anchored into the end wall above
    # the entry. The exposed soffit stays clear of the pedestrian band.
    u=34.4*side
    width=11.24
    r=25.75
    w=screen((u,r-width),(u,r)) if side<0 else screen((u,r),(u,r-width))
    depth=3.7
    cap=27.04
    w.box(-.08,width+.08,HALL-.32,HALL,depth+.12,1,.10)
    w.soffit(0,width,HALL-.34,.16,depth,(690,962,890,1021))
    w.pane(0,width,HALL,cap,depth,(440,532,652,690))
    mullions(w,0,width,HALL,cap,6,depth)
    w.box(-.07,width+.07,cap,cap+.17,depth+.09,0,.14)
    for j in (0,1):
        point=w.point
        aa=point(j*width,0,.12)
        bb=point(j*width,0,depth)
        a,b=[(x+X,Z-z) for x,z,_ in (aa,bb)]
        v=Wall(a,b) if j==0 else Wall(b,a)
        v.pane(0,v.w,HALL,cap,.025,(728,532,822,688))
        mullions(v,0,v.w,HALL,cap,2,.034)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    skyline()
    podium()
    paving()
    with tempfile.TemporaryDirectory() as tmp:
        folder=Path(tmp)
        atlases(folder)
        GLASS.create('Grand Central | clear low-e and lobby',folder,True)
        METAL.create('Grand Central | coffer and flashing',folder,False)
        raw=folder/'grand.glb'
        bpy.ops.export_scene.gltf(filepath=str(raw),export_format='GLB',export_yup=True,
                                  export_extras=True,export_image_format='AUTO')
        subprocess.run(['node_modules/.bin/gltfpack','-i',raw,'-o',OUT,
                        '-cc','-vp','15','-vt','12','-ke'],check=True)
        print('Grand Central',OUT.stat().st_size,'bytes,',sum(len(f)-2 for f in GLASS.faces+METAL.faces),'triangles')


if __name__=='__main__':
    build()
