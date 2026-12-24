"""Sejong-daero office at Jongno, Seoul. Original Blender reconstruction.

blender -b -t 1 --python-exit-code 1 -P scripts/blender/block_kyobo.py
node scripts/compress-heroes.mjs public/models/heroes/kyobo-gwanghwamun.glb
Requires Pillow and Noto Serif CJK (OFL 1.1). Optional -- path/to/raw.glb.

The existing landmark carries ry=.03, approxDims=true, DEM 38.64 m and a
33.8 x 90.4 m collider. Keep the 97.2 m game height. Reference photos only:
https://commons.wikimedia.org/wiki/File:High-rise_buildings_along_the_Sejong-daero_near_Gwanghwamun_Square.jpg
(2024-06-02, northwest, twenty ribbon windows above the base, north grille)
https://commons.wikimedia.org/wiki/File:Sejong-daero_looking_north.jpg
(2024-08-22, southwest, off-centre three-level opening and west poetry board)
https://commons.wikimedia.org/wiki/File:Gwanghwamun_Square_4.jpg
(2022-11-29, southwest, twin curtain walls and dark crown on the short end).
The geometry is estimated, especially the unseen east wall, rooftop,
panel sizes, lobby doors and depths. No underground concourse or new walkable
entrance. The poetry and drawing are original, lights are illustrative.
"""
import math
from pathlib import Path
import random
import sys
import tempfile

import bpy
from PIL import Image, ImageDraw, ImageFont

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from station_coex import Layer, UV, direction, frame

OUT = Path("public/models/heroes/kyobo-gwanghwamun.glb")
STONE = Layer("Ceramic courses", .60, .06)
METAL = Layer("Bronze mullions and fins", .34, .44)
GLASS = Layer("Glazing Glow", .23, .25, 1)
SHEET = Layer("Poetry Glow Sheet", .59, .01, .72)
LAMP = Layer("Entrance Glow", .3, .1, 1.1)
X, Z = 16.9, 45.2
CROWN = 94.65
PITCH = 3.95
SILL = 9.05
BAY = 1.6
CENTRE = -12.8
PORTAL = CENTRE-19.2, CENTRE+19.2


def broadside():
    """A small plum tree and an original verse on a cream ground."""
    art = Image.new("RGB", (896, 352), "#fff6dd")
    brush = ImageDraw.Draw(art)
    rng = random.Random(36)
    path = "/usr/share/fonts/opentype/noto/NotoSerifCJK-Regular.ttc"
    regular = ImageFont.truetype(path, 47, index=1)
    brush.text((52, 95), "바람이 책장을 넘긴다", "#283554", font=regular)
    brush.text((89, 168), "오늘은 어느 길을 펼칠까", "#283554", font=regular)
    small = ImageFont.truetype(path, 20, index=1)
    brush.text((55, 264), "광화문글판", "#8a5640", font=small)
    for x, y, u, v, thick in ((895,33,634,188,7), (839,69,673,78,4),
                               (739,126,704,232,5), (787,100,855,246,4)):
        brush.line([(x,y), (u,v)], "#835545", thick)
        for j in range(12):
            t = rng.uniform(.18, 1)
            a = x + (u-x)*t
            b = y + (v-y)*t
            c = a + rng.randrange(-39,40)
            e = b + rng.randrange(-41,43)
            brush.line([(a,b), (c,e)], "#8b6453", 2)
            r = rng.randrange(5,14)
            col = rng.choice(("#df7383", "#f4b0a7", "#f7ccbd"))
            for k in range(5):
                px = c + r*math.cos(k*math.tau/5)
                py = e + r*math.sin(k*math.tau/5)
                brush.ellipse((px-r*.68,py-r*.68,px+r*.68,py+r*.68), fill=col)
            brush.ellipse((c-3,e-3,c+3,e+3), fill="#ba6738")
    return art


def paint():
    """A single atlas. The second UV channel carries independent room lights."""
    rng = random.Random(1980)
    image = Image.new("RGB", (1024,1024), "#292c34")
    d = ImageDraw.Draw(image)
    UV.update(day=(0,0,512,400), night=(512,0,512,400))
    for row in range(10):
        density = rng.choice((.15,.22,.26,.35,.55))
        for col in range(16):
            x, y = col*32, row*40
            if col%3 == 0:
                lit = rng.random() < density
                tint = rng.choice(((240,216,172), (172,205,218), (229,232,221)))
                power = rng.uniform(.55,.85)
            # Bronze seal, shadow under the lintel, and three glazed lights.
            for j in range(40):
                k = .80-.035*row+.015*j-.013*(j%13)
                if j in (0,1,13,26,38,39):
                    k *= .5
                line = tuple(round(v*k) for v in (102,144,163))
                d.line((x+1,y+j,x+30,y+j), line)
            d.rectangle((512+x,y,543+x,y+39), fill="#050b13")
            if lit:
                a = x+514
                for j in range(33):
                    k = power*(1-j/54)*(.48 if j in (10,23) else 1)
                    d.line((a,y+3+j,a+27,y+3+j), tuple(round(v*k) for v in tint))
                d.line((a+4,y+7,a+24,y+7), tint, 2)
                if rng.random() < .57:
                    d.rectangle((a+7,y+26,a+17,y+36), fill="#15202d")
    # Narrow joints in pale terracotta. Edges have a baked bevel highlight.
    UV.update(tile=(0,400,512,192))
    for j in range(4):
        for i in range(8):
            x, y = 64*i, 400+48*j
            tone = rng.choice(("#d7ad80","#d9b084","#d3a577","#d2a77d"))
            d.rectangle((x,y,x+63,y+47), "#846347")
            d.rectangle((x+1,y+1,x+63,y+47), tone)
            d.line((x+2,y+1,x+62,y+1), "#eed4aa")
    for i, key in enumerate(("lobby", "hall", "lit", "dim")):
        x = 512+i*128
        UV[key] = (x+3,404,122,210)
        d.rectangle((x,400,x+127,619), "#223444" if i<2 else "#0e1822")
        # Shallow perspectives, suspended lights and reflections at pavement level.
        for j in range(210):
            glow = max(.0,1-abs(j-90)/110)
            c = ((103,141,150),(69,94,101),(235,181,118),(115,137,160))[i]
            d.line((x+3,404+j,x+124,404+j), tuple(round(v*(.2+.6*glow)) for v in c))
        # Soft reflected transoms and the distant door line. Only the night
        # layer has bright ceiling strips, avoiding repeated daytime flares.
        d.rectangle((x+3,424,x+125,428), "#334959" if i<2 else "#725a49")
        if i>=2:
            for u,y,w in ((15,419,95),(34,452,63)):
                d.rectangle((x+u,y,x+u+w,y+3), "#ffe0af" if i==2 else "#adc7d2")
        for j in range(3):
            a=x+5+40*j
            d.rectangle((a,472,a+38,560), "#1d2f3b")
            d.rectangle((a+2,476,a+36,556), "#775735" if i==2 else "#35505f")
            d.line((a+2,491,a+36,491),"#293d49")
            d.rectangle((a+4,562,a+34,599), "#304652")
        if i<2:
            for j in range(60):
                # Glazed reflection of the opposite street, no photograph.
                v = j*1.68
                d.line((x+10+v,552,x+10+v,572),
                       "#4e6871" if (j+6*i)%22<12 else "#5d767f")
            d.line((x+3,517,x+125,517), "#6d8a90", 2)
    UV["poem"] = (5,635,886,342)
    image.paste(broadside(), (0,630))
    colors = {"bronze":"#624b3f", "rim":"#a4856d", "iron":"#403a3b",
              "shade":"#28282e", "grille":"#63837b", "foil":"#a7c0b3",
              "stone":"#b7987f", "step":"#a99b92", "white":"#fff3d5",
              "black":"#101b25", "gold":"#f8cc79", "zinc":"#797b7c"}
    for i, (name, color) in enumerate(colors.items()):
        x, y = 896+64*(i%2), 632+64*(i//2)
        d.rectangle((x,y,x+63,y+63), color)
        UV[name] = (x+24,y+24,16,16)
    return image


def rect(a,b,u,v):
    return [(a,b),(u,b),(u,v),(a,v)]


def face(layer,p,left,right,lo,hi,z,key,uv=None,lit=None,uv2=None):
    points = [p(x,y,z) for x,y in rect(left,lo,right,hi)]
    layer.panel(points,direction(p),key,uv,lit,uv2)


def tile(p,a,b,base,top,rows):
    span = max(1,round((b-a)/BAY))
    for i in range(0,span,8):
        n = min(8,span-i)
        face(STONE,p,a+(b-a)*i/span,a+(b-a)*(i+n)/span,base,top,-.05,
             "tile",rect(0,0,n/8,rows/4))


def ribbon(p,a,b,y,row,side):
    span = round((b-a)/BAY)
    for i in range(0,span,8):
        n=min(8,span-i)
        u = (i//8+row+side)%2 * .5
        v = (row//2)*.1
        k = ((row*13+i*3+side*7)%10)*.1
        face(GLASS,p,a+i*BAY,a+(i+n)*BAY,y,y+1.96,-.24,"day",
             rect(u,v,u+n/16,v+.1),"night",rect(u,k,u+n/16,k+.1))
    # Angled returns and projecting metal sill provide real shadow at oblique views.
    for height,s,key in [(y,1,"rim"),(y+1.96,-1,"iron")]:
        METAL.panel([p(x,height,z) for x,z in rect(a,-.25,b,-.04)],(0,s,0),key)
    for j in range(0,span+1,4):
        x=a+j*BAY
        # The glass plane closes the back, the lintel and sill cap the ends.
        face(METAL,p,x-.025,x+.025,y,y+1.96,-.056,"bronze")
        for side in (-1,1):
            u = x + side*.025
            edge = [p(u,h,z) for z,h in rect(-.24,y,-.056,y+1.96)]
            norm = tuple(a-b for a,b in zip(p(side,0),p(0,0)))
            METAL.panel(edge,norm,"iron")


def elevation(p, west):
    for i in range(20):
        y = SILL + PITCH*i
        for a,b in ([(-44.8,PORTAL[0]), (PORTAL[1],44.8)] if west and i<3 else [(-44.8,44.8)]):
            ribbon(p,a,b,y,i,int(west))
            tile(p,a,b,y+1.96,y+PITCH,2)
    top = SILL+20*PITCH
    for i in range(2):
        tile(p,-44.8,44.8,top+(CROWN-top)*i/2,top+(CROWN-top)*(i+1)/2,4)
    for a,b in ([(-44.8,PORTAL[0]), (PORTAL[1],44.8)] if west else [(-44.8,44.8)]):
        tile(p,a,b,4.86,SILL,4)
        STONE.box((a+b)/2,-4,-.28,b-a,5.18,.4,"bronze",p)
        for j in range(round((b-a)/BAY)):
            x=a+j*BAY
            face(GLASS,p,x,x+BAY,1.18,4.86,-.18,"hall",lit="dim" if j%7 else "lit")
            METAL.box(x+.03,1.18,-.12,.058,3.68,.16,"iron",p)
        METAL.box((a+b)/2,4.61,-.112,b-a,.27,.224,"bronze",p)
    for s in (-1,1):
        METAL.box(s*44.99,-4,-.32,.38,4+CROWN,.61,"bronze",p)
        METAL.box(s*44.87,1.18,-.045,.06,CROWN-.04-1.18,.09,"rim",p)


def end(p):
    # Two 12 metre glass leaves alternating with black floor spandrels.
    for s in (-1,1):
        a,b=sorted((s*4.1,s*16.12))
        METAL.box((a+b)/2,-4,-.51,b-a,90.2,.42,"shade",p)
        for i in range(22):
            y = -1.1+i*3.965
            v = (i*4%9)*.1
            k = max(0,(i-2)//2)*.1
            face(GLASS,p,a,b,y,y+3.89,-.21,"day",rect(0,k,.5,k+.1),
                 "night",rect(.5,v,1,v+.1))
            for x in (a,b):
                METAL.box(x,y+.24,-.11,.22,2.36,.21,"bronze",p)
        for j in range(9):
            METAL.box(a+(b-a)*j/8,-1.1,-.153,.046,87.3,.12,"iron",p)
        # Set the corner post behind the short bronze caps at each floor.
        METAL.box(s*16.415,-3.94,-.27,.62,90.34,.40,"bronze",p)
        METAL.box(s*3.8,-4,-.15,.6,90.4,.27,"iron",p)
    for i in range(128):
        y=.14+i*.67
        METAL.panel([p(-3.54,y,-.15),p(3.54,y,-.15),
                     p(3.54,y+.39,-.40),p(-3.54,y+.39,-.40)],direction(p),"grille")
        face(METAL,p,-3.54,3.54,y,y+.042,-.14,"foil")
    METAL.box(0,-4,-.72,7.2,90.3,.6,"black",p)
    for x in (-3.45,0,3.45):
        METAL.box(x,0,-.1,.11,86,.10,"iron",p)
    METAL.box(0,86.13,-.22,33.1,CROWN-.02-86.13,.42,"iron",p)
    for i in range(20):
        face(METAL,p,-16.5+i*1.65,-16.46+i*1.65,86.13,CROWN,-.008,"shade")


def vestibule(p):
    # The camera stops at the existing collider. The west pavement slopes
    # across the entrance. Local heights at the two ends of the flight come
    # from height_-1_-1.bin with ry=.03 and the 38.64 m landmark datum.
    width = 12.8
    half = 6.09
    door = -2.25
    grade = (-.415, -.16)
    previous = (-.69, -.69)
    for i in range(4):
        front = -.08-i*.38
        back = door if i==3 else front-.38
        left,right = (y+(.29-y)*(i+1)/4 for y in grade)
        a,b = previous
        # Share the nosing and tread edges. The last tread is the level
        # landing and extends all the way to the glazing.
        for lo,hi,top,base,key in ((a,b,right-.03,left-.03,"stone"),
                                  (left-.03,right-.03,right,left,"rim")):
            METAL.panel([p(-half,lo,front),p(half,hi,front),
                         p(half,top,front),p(-half,base,front)],direction(p),key)
        METAL.panel([p(-half,left,front),p(half,right,front),
                     p(half,right,back),p(-half,left,back)],(0,1,0),"step")
        previous = left,right

    # Four door pairs. Each leaf uses one glazed light from the three-light
    # lobby tile. Map only the high lights into the transom above.
    for i in range(9):
        x = -6+i*1.5
        w = .18 if i in (0,8) else .085
        METAL.box(x,.29,-2.17,w,3.95,.16,"bronze",p,wall=True,ends=False)
    for i in range(8):
        x = -6+i*1.5
        u = (1+40*(i%3))/122
        face(GLASS,p,x,x+1.5,.49,3.42,door,"lobby",rect(u,.035,u+39/122,.683),"lit")
        face(GLASS,p,x,x+1.5,3.42,4.24,door,"hall",rect(.02,.69,.98,.996),"dim")
        METAL.box(x+.75,.29,-2.20,1.43,.23,.1,"rim",p,wall=True)
        h = x + (.18 if i%2 else 1.32)
        METAL.box(h,1.17,-2.01,.055,1.15,.065,"rim",p)
        for y in (1.2,2.23):
            METAL.box(h,y,-2.14,.049,.053,.23,"iron",p,wall=True)
    METAL.box(0,3.34,-2.14,12,.17,.22,"bronze",p,wall=True)
    METAL.box(0,4.24,-1.15,width,.3,2.30,"iron",p)
    for i in range(18):
        METAL.box((i-8.5)*.68,4.17,-1.22,.066,.09,2.1,"rim",p)
    for i in (-1.81,-.48):
        LAMP.box(0,4.176,i,12.52,.069,.085,"white",p)
    METAL.box(0,4.25,-.105,width-.16,.48,.15,"bronze",p)
    LAMP.box(0,4.28,-.014,width,.033,.024,"gold",p)


def portal(p):
    # The recessed western screen is north of the middle of the long wall.
    STONE.box(0,-4,-1.41,38.30,3.45,2.69,"bronze",p)
    METAL.box(0,-.56,-2.99,38.4,21.47,.8,"shade",p)
    for i in range(6):
        a = (i-3)*6.4
        for j in range(4):
            if j == 0 and i in (2,3):
                continue
            y = [-.56,5.35,10.45,15.5][j]
            top = [4.52,9.12,14.26,19.51][j]
            for k in range(4):
                x = a+k*BAY
                face(GLASS,p,x,x+BAY,y,top,-1.62,"hall" if j else "lobby",
                     lit="lit" if (i+j+k//3)%3==0 else "dim")
                METAL.box(x,y,-1.52,.083,top-y,.13,"bronze",p)
            if j==0:
                METAL.box(a+3.2,2.67,-1.48,6.4,.081,.1,"rim",p)
                STONE.box(a+3.2,-.58,-.855,6.4,.74,1.54,"stone",p)
    for i in range(7):
        if i==3:
            continue
        x = (i-3)*6.4
        METAL.box(x,-.535,-1.27,.65,21.375,2.19,"bronze",p)
        METAL.box(x,-.55,-.127,.76,21.32,.15,"rim",p)
        STONE.box(x,-.6,-.96,.84,1.21,1.84,"stone",p)
        for s in (-1,1):
            METAL.box(x+s*.28,.62,-.078,.069,19.85,.084,"iron",p)
        LAMP.box(x,1.54,-.042,.126,1.55,.05,"white",p)
    for y, h in [(4.46,.95),(9.11,1.35),(14.25,1.31),(19.5,1.4)]:
        # The last head meets the first continuous window sill at 20.9 m.
        depth,thickness = (-1.015,1.49) if y==19.5 else (-.984,1.55)
        METAL.box(0,y,depth,38.43,h,thickness,"bronze",p)
        METAL.box(0,y+h-.115,-.166,38.46,.11,.17,"rim",p)
    vestibule(p)
    METAL.box(0,9.36,-.14,20.28,8.52,.26,"iron",p)
    face(SHEET,p,-10,10,9.5,17.74,0,"poem")


def roof():
    # Wrap the coping over the deck. The raised standing seams stop at
    # the original 97.2 m envelope with 18 cm of relief below them.
    def cap(layer,x,y,z,w,h,d,key):
        layer.box(x,y,z,w,h,d,key,ends=False)
        layer.panel([(u,y+h,v) for u,v in rect(x-w/2,z-d/2,x+w/2,z+d/2)],(0,1,0),key)

    STONE.box(0,CROWN-.25,0,33.74,.22,90.34,"zinc")
    STONE.box(0,CROWN-.05,0,24.6,97.07-CROWN,68.4,"iron")
    for s in (-1,1):
        cap(METAL,s*16.68,CROWN-.04,0,.33,.23,90.4,"rim")
        cap(METAL,0,CROWN-.04,s*45,33.03,.21,.37,"rim")
        cap(STONE,0,97.02,s*34.1,24.6,.18,.2,"iron")
        for j in range(8):
            METAL.box(s*12.34,CROWN+j*.29,0,.1,.125,68.42,"zinc")
    for j in range(8):
        cap(METAL,0,97.02,(j-3.5)*8,24.6,.18,.16,"zinc")


def build(output):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    paint_image = paint()
    # All façade coordinates are local metres. The game applies the site rotation.
    elevation(frame(-X,0,-math.pi/2), True)
    elevation(frame(X,0,math.pi/2), False)
    end(frame(0,Z))
    end(frame(0,-Z,math.pi))
    portal(frame(-X,CENTRE,-math.pi/2))
    roof()
    with tempfile.TemporaryDirectory() as tmp:
        path = Path(tmp)/"envelope.png"
        paint_image.save(path)
        image = bpy.data.images.load(str(path))
        for layer in (STONE,METAL,GLASS,SHEET,LAMP):
            layer.build(image)
            print(layer.name, len(layer.faces)*2, "triangles")
        bpy.ops.export_scene.gltf(filepath=str(output), export_format="GLB",
                                  export_yup=True, export_animations=False,
                                  export_cameras=False, export_lights=False)


if __name__ == "__main__":
    build(Path(sys.argv[sys.argv.index("--")+1]) if "--" in sys.argv else OUT)
