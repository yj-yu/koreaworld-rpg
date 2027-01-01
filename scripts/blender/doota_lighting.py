"""Doota's original night lighting, baked into one embedded sRGB atlas.

All coordinates run from floor to ceiling. The historical photographs in
block_doota.py informed relative heights and colour temperature. No image,
text, tenant layout or logo is sampled. One texture services every lit face.
"""
from math import cos, exp, pi, sin
from pathlib import Path
import struct
import tempfile
import zlib

SIZE = 256
# Blocks of 64 pixels, with the edges dilated three pixels for filtering.
AREAS = {
    "dining": (0,0,2,1), "office": (2,0,2,1),
    "display": (0,1,2,1), "loggia": (2,1,2,1),
    "door": (0,2,1,1), "apron": (1,2,1,1),
    "soffit": (2,2,1,1), "table": (3,2,1,1),
    "cloth": (0,3,1,1), "frost": (1,3,1,1),
    "vent": (2,3,1,1),
}
SOLIDS = {"lamp": (255,211,152), "sign": (196,219,229),
          "dim": (112,73,42), "ochre": (194,100,51)}


def coords(key, u=.5, v=.5):
    if key in SOLIDS:
        i = list(SOLIDS).index(key)
        return ((6.5+i%2)/8, (6.5+i//2)/8)
    x,y,w,h = AREAS[key]
    return ((x*64+3.5+(w*64-7)*u)/SIZE, (y*64+3.5+(h*64-7)*v)/SIZE)


def modulate(rgb, gain):
    return tuple(v*gain for v in rgb)


def pool(x, y, w, h):
    return exp(-((x/w)**2+(y/h)**2))


def showcase(x, y):
    """Backlit cloth, hanging rails and the shadow below the display plinth."""
    k = int(8*x)
    u = (x*8)%1-.5
    dx,dy = x*4%1-.5,y-.813
    roll = 88+21*cos(17*x)+66*pool(dx,dy,.49,.56)+62*pool(dx,dy,.23,.30)
    color = (1,.847,.662)
    if .58 < y < .61:
        roll *= .49
    # Vary the silhouettes and colour of the fabric. Leave a wider gap for
    # recessed shelves and a pile of folded pieces on the centre plinth.
    if k in (2,3):
        if .29<y<.594 and (.11<y*8%1<.29):
            roll *= .43
        if .14<y<.29 and .271<x<.47:
            roll *= .8 if y*31%1>.24 else .38
            color = (.48,.58,.69)
    else:
        top = .64-.075*abs(2*u)
        hem = (.157,.26,.19,.24,.14,.19,.27,.16)[k%8]
        if hem < y < top and abs(u) < .392+.042*sin(11*y):
            color = ((.8,.38,.20),(.31,.49,.51),(.8,.58,.44),(.84,.61,.39),
                     (.7,.63,.56),(.4,.47,.52),(.71,.37,.24),(.94,.78,.51))[k%8]
            roll *= .81+.16*cos(16*u+y*3)
            if abs(u)<.051 or y<hem+.024:
                roll *= .42
        elif .59<y<.715 and abs(u)<.058:
            roll *= .41
    if y<.101 or .703<y<.725 or .91<y<.937:
        roll *= .38
    if .082<y<.107:
        roll += 69
    if .437<x<.48:
        roll *= .42
    gleam = 21*pool(x-.12+.17*y,0,.07,1)+17*pool(x-.8+.15*y,0,.08,1)
    roll += 113*pool(dx,dy,.126,.069)
    gain = .71+.29*min(1,8*x,8*(1-x),4*y)
    return tuple(c*gain*roll+gleam for c in color)


def counter(x, y, key):
    # Varying brightness behind the ribbed screens and dining counters.
    balcony = key=="loggia"
    dining = key=="dining"
    count = 3 if balcony else 4
    t = x*count
    band = t%1
    k = int(t)
    py = y-.79
    px = band-.5
    rim = abs(px)
    texture = .87 + .10*cos(2*pi*(k*.39+.13)) + .03*cos(68*x)
    wash = 67 + 99*pool(px,py,.53,.47) + 61*pool(px,py,.33,.25)
    if y>.83:
        wash += 32
    if .82<y<.835 or .94<y<.966:
        wash *= .35
    if rim>.477 and y<.82:
        wash *= .33
    if balcony and .13<y<.77:
        wash *= .68 if (25*x)%1<.5 else .98
    if dining:
        # Counter shadows, pendant light pools and a pair of tall dividers.
        if y<.12+.065*cos(24*x) or (y<.29 and (7*x)%1<.43):
            wash *= .23
        if .04<x<.061 or .734<x<.751:
            wash *= .28
        wash += 89*pool(px,py,.16,.084)
    else:
        wash += 140*pool(px,py-.06,.16,.042)
    value = texture*wash*(.61+.39*min(1,9*x,9*(1-x),5*y))
    return modulate((1,.73 if dining else .58,.49 if dining else .33),value)


def office(x, y):
    # The visible ceiling is brighter than the desks beneath it. Individual
    # lights and the dark drop ceiling keep groups of desks readable from DDP.
    t = x*3
    a = t%1
    shade = 1 if int(t)==1 else .87
    if y>.82:
        v = 99 if .15<a<.85 else 76
    else:
        v = 57 + 41*pool(a-.47,y-.75,.66,.38)
    if .75<y<.83 and .21<a<.79:
        v = 195
    elif .48<y<.51 or .62<y<.64:
        v *= .70
    elif y<.19 or y<.39 and (.09<a<.37 or .56<a<.78):
        v *= .30
    return modulate((.85,.91,1),v*shade)


def colour(key,x,y):
    if key=="display":
        return showcase(x,y)
    if key in ("dining", "loggia"):
        return counter(x,y,key)
    if key=="office":
        return office(x,y)
    if key=="door":
        glow = 162+58*pool(x-.5,y-.52,.59,.42)
        if y<.25:
            glow *= .67+.19*cos(21*x)
        if .30<x<.365 or .81<x<.87:
            glow *= .48
        if (.04<x<.06 or .93<x<.96) and y<.84:
            glow *= .28
        if .8<y<.835 or .27<y<.29:
            glow += 77
        if .73<y<.76:
            glow *= .37
        return modulate((1,.852,.74),glow)
    if key=="apron":
        # The outer lip returns to the public pavement's shade. The seams,
        # warm door spill and pooled ceiling light are all on one surface.
        spread = .86-.14*cos(4*pi*x)*y
        door = 152*spread*min(1,y**1.23*1.29)
        spot = 48*pool(x-.5,y-.50,.53,.29)
        v = 8+door+spot
        if x*4%1<.06 or y*4%1<.06:
            v *= .72
        return modulate((1,.857,.72),v)
    if key=="soffit":
        v = 50 + 147*pool(x-.5,y-.5,.24,.23) + 62*pool(x-.5,y-.5,.47,.43)
        return modulate((1,.80,.61),v)
    if key=="table":
        # A single offset ceiling light, softer around the shade.
        v = 69+173*pool(x-.53,y-.65,.46,.46)
        return modulate((1,.69,.41),v)
    if key=="cloth":
        # Original overlapping silk ribbons in the glazed poster frame.
        # No active advertisement is inferred from a historic tenant.
        u = x+.135*sin(6*y)-.21*y
        v = y+.12*cos(4*x)-.34*x
        rgb = (17,46,57)
        if (x-.73)**2+(y-.78)**2<.021:
            rgb = (190,128,76)
        if -.38 < v < -.08:
            rgb = (32,102,108)
        if .23 < u < .69:
            rgb = (204,107,69) if u>.4 else (182,65,53)
        if .01 < v < .18:
            rgb = (202,169,117)
        if .57<u<.83 and y<.62:
            rgb = (44,100,97)
        if .77<u<.80 and y<.62 or .36<u<.38:
            rgb = (205,167,97)
        return modulate(rgb,.71+.21*cos(15*u)+.05*cos(94*u))
    if key=="frost":
        # Narrow clerestories behind the south display panes.
        v = 50+89*pool(x-.5,y-.75,.75,.39)+40*pool(x-.5,y-.91,.22,.12)
        return modulate((.78,.85,.86),v)
    if key=="vent":
        v = 32+29*pool(x-.5,y-.18,.65,.33)+10*cos(10*pi*y)
        return modulate((1,.84,.67),v)
    return SOLIDS[key]


def atlas_png():
    # Store opaque RGB, without camera-dependent colour management. Plain
    # sub filtering keeps the generated source reproducible and inexpensive.
    rows = [bytearray(SIZE*3) for _ in range(SIZE)]
    def paint(key, x, y, w, h):
        for j in range(h):
            v = min(1,max(0,(j-3)/(h-7)))
            row = rows[y+j]
            for i in range(w):
                u = min(1,max(0,(i-3)/(w-7)))
                row[(x+i)*3:(x+i+1)*3] = bytes(
                    min(255,max(0,round(c))) for c in colour(key,u,v))
    for key,(x,y,w,h) in AREAS.items():
        paint(key,64*x,64*y,64*w,64*h)
    for i,key in enumerate(SOLIDS):
        paint(key,192+32*(i%2),192+32*(i//2),32,32)
    def chunk(label, data):
        return struct.pack('>I',len(data))+label+data+struct.pack('>I',zlib.crc32(label+data))
    raw = b''.join(b'\1'+row[:3]+bytes((a-b)&255 for a,b in zip(row[3:],row))
                   for row in rows[::-1])
    return (b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',SIZE,SIZE,8,2,0,0,0))+
            chunk(b'IDAT',zlib.compress(raw,9))+chunk(b'IEND',b''))


def embedded_image():
    import bpy
    with tempfile.TemporaryDirectory() as directory:
        path = Path(directory) / "Doota-after-dark.png"
        path.write_bytes(atlas_png())
        image = bpy.data.images.load(str(path))
        image.pack()
    return image
