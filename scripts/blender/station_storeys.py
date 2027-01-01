"""Illustrative interiors for the entrance and upper commercial floors.

Each variant fills one existing part of the atlas. Window frames, pilasters,
awnings and handles sit outside this backdrop on the actual elevation.
"""
from random import Random

from PIL import Image, ImageDraw, ImageFilter

from station_facades import gradient, mix, panel, region, scale


def room(style):
    rng = Random(220 + style)
    w,h = 512,300
    tile = Image.new('RGB',(w,h))
    d = ImageDraw.Draw(tile)
    neutral = [(176,156,132),(162,168,163),(144,99,65),(124,145,161)][style]
    warm = [(255,227,185),(230,243,246),(255,201,139),(218,233,243)][style]
    steel, dark = (69,73,74),(30,34,37)
    # Perspective toward a rear wall. A thin ceiling cove, perspective
    # floor grooves and a second glazed wall keep the view open at eye level.
    gradient(d,(0,0,w,88),scale(neutral,.36),scale(neutral,.91))
    for u in range(-96,660,51):
        d.line((u,0,.48*u+129,82),scale(neutral,.44),2)
    for y in (16,46,68):
        for x in (18,175,332,489):
            u = 251+(x-251)*(1-y/145)
            if style in (0,1):
                d.line((u-29,y,u+29,y),warm,4)
            else:
                d.ellipse((u-6,y-2,u+6,y+2),warm)
    gradient(d,(0,76,w,235),scale(neutral,1.27),scale(neutral,.64))
    for x in range(0,512,8 if style in (0,2) else 49):
        d.line((x,81,x,232),scale(neutral,.65),2)
    for x in (1,376):
        d.rectangle((x,82,x+129,226),fill=(52,66,72))
        for i in range(4):
            left = x+i*33
            gradient(d,(left+1,88,left+30,211),(136,156,156),(40,48,52))
            depth = rng.randint(101,192)
            d.rectangle((left+2,88,left+29,depth),scale(neutral,1.06))
            for y in range(90,depth,4):
                d.line((left+2,y,left+29,y),scale(neutral,.85))
    d.line((0,76,w,76),warm,5)
    gradient(d,(0,225,w,299),scale(neutral,.76),scale(neutral,.33))
    for x in range(-52,574,42):
        d.line((x,225,x+(x-245)*.6,299),scale(neutral,.48))
    for y in (232,248,273):
        d.line((0,y,w,y),scale(neutral,.61))
    for x in (97,386):
        d.polygon([(x,44),(x+17,53),(x+17,233),(x,239)],scale(neutral,.72))
        gradient(d,(x-21,44,x,239),scale(neutral,1.26),scale(neutral,.91))
        d.line((x-20,66,x-20,232),scale(neutral,1.52),2)
    if style==0:
        for x in (165,263):
            d.rectangle((x-6,97,x+78,222),fill=(53,49,47))
            for j in range(2):
                left=x+37*j
                gradient(d,(left,104,left+35,222),(153,149,136),(88,84,75))
            d.rectangle((x+28,86,x+42,93),warm)
            d.rectangle((x-13,147,x-8,166),steel)
        for x in (-16,346):
            d.rectangle((x,184,x+157,250),(90,63,47))
            for u in range(x,x+157,5):
                d.line((u,189,u,247),(117,83,66),2)
            d.line((x,185,x+157,185),warm,4)
            d.rectangle((x+46,164,x+86,183),dark)
            d.line((x,252,x+157,252),scale(warm,.66),3)
    elif style==2:
        # Pendant lamps, a wall shelf and books behind a common table.
        for y in (129,166,203):
            for j in range(26):
                x = 139+9*j
                c = rng.choice([warm,neutral,(98,55,32),(91,90,66)])
                d.rectangle((x,y-rng.randint(9,26),x+6,y-1),scale(c,rng.uniform(.5,.83)))
            d.line((139,y,371,y),scale(neutral,.4),5)
            d.line((140,y+3,370,y+3),warm,2)
        for i,x in enumerate((56,167,341,464)):
            y = 86+(i%2)*34
            d.line((x,1,x,y),dark,2)
            d.ellipse((x-23,y-12,x+23,y+17),warm)
            d.polygon([(x-6,y-8),(x+6,y-8),(x+26,y+7),(x-26,y+7)],(88,50,29))
        for x in (43,153,348,452):
            d.rounded_rectangle((x,191,x+53,244),radius=7,fill=(57,44,36))
            for k in (6,47):
                d.line((x+k,238,x+k,271),dark,4)
        d.rectangle((82,210,422,222),(183,128,80))
        for x in (102,391):
            d.rectangle((x,222,x+6,271),dark)
    else:
        d.rectangle((137,88,365,214),scale(neutral,.47))
        for j in range(5):
            x = 141+j*45
            gradient(d,(x,91,x+41,210),scale(neutral,1.28),scale(neutral,.56))
            bottom = 118+style*19+(j//3)*15
            d.rectangle((x,92,x+40,bottom),scale(neutral,1.13))
            for y in range(92,bottom,4):
                d.line((x,y,x+41,y),scale(neutral,1.01))
        for x in (34,146,289,400):
            d.rectangle((x-9,204,x+94,249),scale(neutral,.85))
            d.line((x-9,204,x+94,204),scale(warm,.72),4)
            d.rectangle((x+33,193,x+41,204),steel)
            d.rectangle((x+11,160,x+62,193),dark)
            d.rectangle((x+15,163,x+58,190),scale(warm,.39 if style==3 else .74))
            d.rounded_rectangle((x+44,198,x+84,248),radius=7,fill=(48,53,57))
            d.line((x+63,246,x+63,268),steel,5)
            d.line((x+40,268,x+86,268),dark,4)
    for x in ((111,463) if style==0 else (72,378)):
        d.polygon([(x-18,222),(x+18,222),(x+12,258),(x-12,258)],scale(warm,.59))
        for j in range(18):
            u,y = x+rng.randint(-29,29),rng.randint(130,201)
            d.line((x,223,u,y),(52,61,40),3)
            d.ellipse((u-9,y-7,u+11,y+7),scale((49,76,39),rng.uniform(.7,1.36)))
    # The street is much brighter than the interior in the day. Keep the
    # strip lights and a few faces of the furniture visible at both times.
    window = Image.new('RGB',(w,h))
    d = ImageDraw.Draw(window)
    gradient(d,(0,0,w,299),(91,130,161),(173,195,211))
    for i in range(4):
        x = -61+i*142+style*7
        rise = rng.randint(-31,136)
        col = rng.choice([(45,72,89),(86,117,133),(63,84,103)])
        d.rectangle((x,rise,x+138,242),col)
        for y in range(rise,231,32):
            d.line((x,y,x+138,y+8),scale(col,1.48),4)
        for j in range(6):
            d.line((x+j*19,rise,x+j*19,240),scale(col,1.36),2)
    gradient(d,(0,243,w,299),(83,97,99),(44,56,64))
    day = Image.blend(tile,window.filter(ImageFilter.GaussianBlur(1.6)),.43)
    night = tile.point(lambda v: min(255,int(v*(.92 if style!=3 else .57))))
    return day,night


def vestibule(sheet, labels):
    """Cove lighting, a stone reception desk and the lift lobby beyond
    paired entrance leaves. A single perspective runs across all doors."""
    from PIL import ImageFont
    import os

    d = ImageDraw.Draw(sheet)
    face = ImageFont.truetype(os.getenv('STATION_FONT','NotoSansKR-VF.ttf'), 53)
    if hasattr(face, 'get_variation_axes'):
        try:
            face.set_variation_by_axes([680])
        except OSError:
            pass
    # Two full-width lintels instead of the small office bands. Stay
    # above the roof finishes and clear of the remaining nameplates.
    assert len(labels)<=2
    for j, (lot,label) in enumerate(labels.items()):
        y = 768+76*j
        w = min(252, round(62*(.84*len(label)+.65)))
        h = round(w/(.84*len(label)+.65))
        gradient(d, (512,y,767,y+74), (48,56,63), (20,27,36))
        box = d.textbbox((0,0),label,font=face)
        mask = Image.new('L',(box[2]-box[0]+4,box[3]-box[1]+4))
        ImageDraw.Draw(mask).text((2-box[0],2-box[1]),label,font=face,fill=255)
        sw,sh = w-round(.68*h),round(.77*h)
        sheet.paste((251,248,231),(640-sw//2,y+37-sh//2),
                    mask.resize((sw,sh),Image.Resampling.LANCZOS))
        region('title'+str(lot),640-w//2,y+37-h//2,w,h,.75)

    rng = Random(113)
    tile = Image.new('RGB',(512,256))
    d = ImageDraw.Draw(tile)
    gradient(d,(0,0,511,255),(187,166,127),(63,49,35))
    for x in range(-384,900,64):
        d.line((x,0,256+(x-256)*.36,57),(109,89,70),2)
    for y in (10,28,42,51):
        t = (59-y)/59
        l = 50*t
        for x in (-96,82,256,430,608):
            u = 256+(x-256)*(.43+.57*t)
            d.line((u-l,y,u+l,y),(255,239,208),max(1,round(5*t)))
    gradient(d,(0,56,511,176),(209,186,159),(143,129,109))
    for i in range(0,513,43):
        d.line((i,56,i,178),(120,99,85))
    for i in (80,119,159):
        d.line((0,i,511,i),(143,128,107))
    for x in (186,262):
        d.rectangle((x,79,x+64,173),(43,44,43))
        for a in (x+4,x+33):
            gradient(d,(a,82,a+27,173),(200,181,149),(83,77,75))
            d.line((a+2,82,a+2,170),(191,181,160),2)
        d.rectangle((x+25,69,x+39,75),(46,39,26))
        d.polygon([(x+30,74),(x+34,70),(x+37,74)],(255,212,139))
    gradient(d,(0,174,511,255),(184,168,142),(99,91,77))
    for j in range(60):
        x = rng.randrange(512)
        d.line((x,174,x+(x-256)*.55,255),(151,135,112),rng.randrange(1,4))
    for j in (-1,1):
        u = 256-157*j
        d.polygon([(u,32),(u+21*j,55),(u+21*j,179),(u,196)],(82,69,57))
        gradient(d,(u-min(23*j,0)-23,32,u+max(-23*j,0),196),
                 (239,225,196),(165,153,134))
        d.line((u-3*j,36,u-3*j,192),(255,236,191),3)
    d.rectangle((294,145,476,185),(67,54,45))
    for x in range(296,474,5):
        d.line((x,146,x,181),(117,83,56),3)
    d.rectangle((289,139,482,146),(218,202,177))
    d.line((297,182,471,182),(255,224,157),3)
    d.rectangle((374,120,401,139),(42,43,39))
    for x in (48,141,461):
        for j in range(150):
            yy = rng.randrange(89,161)
            dx = rng.randint(-24,24)
            d.line((x,164,x+dx,yy),(50,66,42),1)
            d.ellipse((x+dx-6,yy-5,x+dx+5,yy+5),
                      rng.choice([(43,69,42),(52,93,67),(86,112,76)]))
        d.polygon([(x-19,161),(x+19,161),(x+14,192),(x-14,192)],(61,63,57))
    night = tile.point(lambda v: round(v*.89))
    glass = Image.new('RGB',tile.size)
    gradient(ImageDraw.Draw(glass),(0,0,511,255),(148,182,198),(41,63,77))
    day = Image.blend(tile,glass,.35)
    for image,x,w,name in [(day,512,232,'foyer'),(night,744,132,'litFoyer')]:
        sheet.paste(image.resize((w,124),Image.Resampling.LANCZOS),(x,642))
        region(name,x,642,w,124,1.5)


def fit_rooms(tex,extended=False,south=False):
    # The two narrow entrance crops replace the shared hall atlas here.
    # Wider day and night pairs fit clear of all the lettering and screens.
    crops = [(0,768,384,768,128,128),(0,896,384,896,128,128)]
    if extended:
        crops.append((128,768,128,896,256,128))
    if south:
        crops.append((0,640,256,640,256,128))
    for i,(x,y,u,v,w,h) in enumerate(crops):
        for tile,ox,oy,key in zip(room(i),(x,u),(y,v),('shop','inside')):
            tex.paste(tile.resize((w,h),Image.Resampling.LANCZOS),(ox,oy))
            region(key+str(i),ox,oy,w,h,1.5)


def room_front(b,p,x,right,low,top,d,style,flip=False):
    a,e = (1,0) if flip else (0,1)
    uv = [(a,0),(e,0),(e,1),(a,1)]
    panel(b.glass,p,x,right,low,top,d,'shop'+str(style),'inside'+str(style),uv=uv)
