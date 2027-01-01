"""Original lighting for Times Square. One 256 px emissive atlas.

The lamps, windows and washes share a draw. When the game turns emission
off in daylight the vertex colours and metalwork remain. All swatches are
computed in Blender. No source images or fonts.
"""
from math import cos, exp, sin
import bpy
from mathutils import Vector

from sky_hyperion import Surface

SIZE = 256
PITCH = SIZE // 8
BORDER = 3


def rgb(a, b=None, t=0, gain=1):
    if b is None:
        b = a
    return [min(255, max(0, round((x*(1-t)+y*t)*gain)))
            for x,y in zip(a.to_bytes(3,'big'), b.to_bytes(3,'big'))]


def lamp(x, y, cx, cy, rx, ry):
    return exp(-((x-cx)/rx)**2-((y-cy)/ry)**2)


def reflection(i, x, y):
    # Broken skyline and low glints in the unlit blue-green panes.
    post = int(x*7)
    skyline = .24+.18*sin(i+.84*post)+.084*cos(i*post)
    gain = .71+.19*cos(1.81*i)+.16*sin(7*x-2*y+i)
    if y < skyline:
        if ((post+i)%7 == 2 and y < .17) or .25 < y < .28:
            return rgb(0x926a49 if i%2 else 0x819b96, gain=.68)
        gain *= .56
    tint = 0x406979 if i%3 else 0x4b7576
    return rgb(0x253944,tint,y,gain)


def office(i, x, y):
    # Dropped ceilings, partitions, blind hems and desks.
    warm = 3 <= i < 6
    c = 0xffdda7 if warm else 0xcbe4dd
    top = .83+.13*cos(i*4.08)
    gain = .6+.5*y if i < 6 else .27+.24*y
    if y > top:
        gain *= .59
    if y < .19+.125*cos(i*.91+int(x*3)):
        gain *= .23
    if i in (1,3,6) and .44 < x < .54:
        gain *= .52
    if i%2 and y > top-.19 and .15 < x < .89:
        gain *= 1.22
    if .14 < y < .36 and abs(x-(.54 if i%2 else .30)) < .16:
        gain *= .31
    return rgb(0x4a5456 if not warm else 0x785d45,c,y**.49,gain)


def hotel(i, x, y):
    # Warm reading lamp behind partially drawn curtains.
    t = x if i%2 == 0 else 1-x
    gain = (.63+.46*y)*(.58 if i >= 4 else 1)
    if t < .30+.063*i or t > .84:
        gain *= .74+.16*cos(48*t)+.11*sin(32*t)
    else:
        gain += lamp(t,y,.658,.61,.23,.29)*.48
    if y < .25-.14*sin(5*t+.87) and t > .52:
        gain *= .34
    if i < 6:
        return rgb(0x633b2b,0xffd299,.32+.68*y,gain)
    return rgb(0x31494a,0x95b7b6,y,gain*.72)


def boutique(i, x, y):
    # Pools of light and display shelves seen through the glass.
    if i in (4,5):
        # One vestibule extends across the six glass door leaves. The two
        # atlas tiles meet at the middle of the doorway. A pale stone floor
        # recedes to a darker pair of inner doors under a coffered ceiling.
        u = (i-4+x)/2
        s = abs(u-.5)
        if y < .28-.26*max(0, s-.17):
            k = .45+.37*y+.15*cos(u*31)+.09*cos(u*74)
            if s < .26-.38*y:
                k *= .68
            return rgb(0x938473,0xcdc6b6,y,k)
        if y > .68+.43*s:
            k = .76+.3*cos((y-s*.3)*34)
            if y > .94 or lamp((u*5)%1,y,.5,.86,.27,.07) > .33:
                k = 1.36
            return rgb(0xfeebb7, gain=k)
        if s < .18:
            k = .6+.17*cos(u*50)
            if s < .017 or s > .155 or y > .67:
                k *= .41
            return rgb(0x5a787c,0xb5d5cf,y,k)
        k = .68+.27*sin(u*47)+.17*cos(u*26)
        if s < .225 or .39 < s < .43:
            k *= .48
        if abs(y-.57-.37*s) < .035 or abs(y-.35) < .022:
            k *= 1.51
        return rgb(0x977e56,0xffdfa1,y,k)
    ceiling = y > .74+.21*min(x,1-x)
    cool = i == 1
    tint = 0xe3e6df if cool else 0xffda9d
    gain = .64+.27*y+.164*sin(x*5+i)
    if ceiling:
        gain = 1.19 if int(18*x+3*y)%6 == 0 or y > .94 else .54
    elif y < .20:
        gain = .49+.24*cos(i*5+x*8)
    elif i < 4:
        shelf = int(y*17)
        gain *= .60+.6*(shelf%3 == 0)
        if .04 < (x*5)%1 < .22 or x < .05:
            gain *= .47
        elif shelf%3 and (int(x*17)+shelf+i)%5 == 0:
            gain *= .31
    else:
        gain *= .45+.71*lamp(x,y,.62,.61,.40,.39)
    return rgb(0x957356 if not cool else 0x7f8988,tint,.29+.71*y**.38,gain)


def gallery(i, x, y):
    # Floor edges and posts behind the steel glazing bars.
    if i == 6:
        gain = .72+.27*sin(x*2+y*4)+.05*cos(x*19)
        if .13 <= y <= .17 or .84 < y < .91:
            gain *= .35
        return rgb(0x759081,0xf5eac6,y**.48,gain)
    if i == 7:
        return rgb(0x374849,0x9dc4ce,y,.57+lamp(x,y,.68,.86,.36,.4)*.58)
    gain = .94+.13*sin(4*x+i)+.14*cos(3*y+i)
    if i >= 3:
        gain *= .79
    if y < .36:
        gain *= .84
        if (int(x*18)+i)%5 == 0:
            gain *= .45
    elif y < .61 and i in (0,2,4,5):
        if (int(19*x)+i)%6 == 0 or .47 < y < .51:
            gain *= .44
    elif y > .88:
        gain *= .60
    if .73 < y < .82 and .19 < x < .82:
        gain *= 1.48
    if (i%3 and .38 < y < .43) or ((x*3)%1 < .14 and y > .88):
        gain *= 1.53
    return rgb(0xab8d5f,0xffedbe,.31+.69*y**.62,gain)


def facade(i, x, y):
    if i <= 3:
        # In-ground grazing lights taper rapidly on the upper stone courses.
        dx = abs(x-(.33 if i%2 else .67))
        wash = exp(-(dx/(.12+.37*y))**2-y*2.55)
        # Soft, broken reflections of street lights on cut stone. Separate
        # slabs across both axes keep the reflections from drifting together.
        column = int(x*4)
        course = int(y*10)
        v = y+.014*sin(3*i+column*.81)
        band = .26+.087*sin(2.14*i)+(.16*x-.08)*cos(i*3)
        base = (.26+.054*sin(2*x+y))*(.9+.12*cos(column*29+course*2.6+i))
        k = .73 if i < 2 else .47
        spill = lamp(x,v,.28+.19*i,band,.43,.068)
        glow = base+k*wash+spill*.21
        if i < 3:
            for j in range(4):
                u = (j+.50+.21*sin(j*i+1.4))/4
                h = band+sin(1.35*j+3.1*i)*.062
                ray = lamp(x,v,u,h,.043,.026)
                glow += ray*(.36+.18*sin(7*j+i))
        return rgb(0xffd49a,0x82939d,.37+.31*y-.21*spill,gain=glow)
    if i <= 5:
        return rgb(0x254364 if i == 4 else 0x633544,
                   0x599199 if i == 4 else 0xd48e6e,y,.8+.14*cos(x*6))
    if i == 6:
        # The last rows of this swatch are a warm ramp used along the
        # edges of the paving to blend the plaza into the game's terrain.
        if y >= .79:
            return rgb(0xeec698, gain=.40*x)
        y = min(1,y/.68)
        core = lamp(x,y,.5,.5,.076,.076)
        halo = lamp(x,y,.5,.5,.17,.17)
        course = int(x*5)+3*int(4*y)
        joint = .61 if y < .023 else .91 if x < .032 else 1.
        k = (.238+.011*sin(course*4.16)+.013*cos(y*5.21))*joint
        return rgb(0xeec698,0x8fd2df,min(.95,halo*1.19),k+.064*halo+.24*core)
    return rgb(0x252c33,0x9ea4a1,x,.51+.12*sin(6*y))


def roof(i, x, y):
    if i == 0:
        return rgb(0x405668,0xb8b497,y,.54+.21*sin(x*3.14))
    if i in (1,2):
        # A single broad reflection crosses the whole width of the veil.
        k = .79+.14*cos(x*5)+.067*sin(8*x+y*2)+.08*sin(37*x)
        k *= 1.06-.13*(int(x*9)%2)
        if i == 1:
            k += lamp(x,y,.25,.49,.37,.34)*.3
            return rgb(0x515954,0xfcc592,.45+.29*cos(5*x),k)
        return rgb(0x405662,0x9aa5aa,.33+.25*sin(13*x),k)
    if i in (3,4):
        gain = .94 if i == 3 else .72
        return rgb(0xfff1d9,0xc3d3db,y,gain*(.93+.08*sin(x*9)))
    if i == 5:
        return rgb(0x474036,0xbead89,y,.68)
    if i == 6:
        return rgb(0x29464a,0x39636a,y,.74+.18*cos(6*x))
    return rgb(0x1a2e43,0x477387,y,.63)


def atlas():
    # Blender packs the byte image as supplied. The shader samples sRGB.
    channel = [v/255 for v in range(256)]
    lamps = (0xfff6e3, 0xffcb87, 0xadd7ee, 0x896c50, 0x545756, 0x76c1e4, 0xc49e67, 0x2e4056)

    def swatch(i, _x, _y):
        return rgb(lamps[i])

    draws = (swatch,reflection,office,hotel,boutique,gallery,facade,roof)

    def coord(k):
        return max(0,min(1,((k%PITCH)-BORDER)/(PITCH-2*BORDER-1)))

    pixels = []
    for j in range(SIZE):
        for i in range(SIZE):
            r,g,b = draws[j//PITCH](i//PITCH,coord(i),coord(j))
            pixels.extend((channel[r],channel[g],channel[b],1.))
    image = bpy.data.images.new('Yeongdeungpo_lights',width=SIZE,height=SIZE,alpha=False)
    image.pixels.foreach_set(pixels)
    image.update()
    image.file_format = 'PNG'
    image.pack()
    return image


class LightSurface(Surface):
    def __init__(self):
        super().__init__('Glow_Times_Square', .32, .12, (1.,1.,1.))
        self.uv = []

    def emit(self):
        tris = super().emit()
        mesh = bpy.data.meshes[self.name]
        layer = mesh.uv_layers.new()
        assert len(layer.data) == len(self.uv)
        for item,uv in zip(layer.data,self.uv):
            item.uv = uv
        tree = mesh.materials[0].node_tree
        tex = tree.nodes.new('ShaderNodeTexImage')
        tex.image = atlas()
        tree.links.new(tex.outputs['Color'], tree.nodes['Principled BSDF'].inputs['Emission Color'])
        return tris


class Tile:
    """UV corners for a pane. Thin strips and glyphs use a constant point."""
    def __init__(self, batch, row, col, segment=0, count=1):
        self.batch = batch
        self.colors = batch.colors
        x,y = col*PITCH,row*PITCH
        center = ((x+PITCH/2)/SIZE,(y+PITCH/2)/SIZE)
        margin = BORDER+.5
        self.flat = [center]*4
        step = (PITCH-2*margin)/count
        l, r = margin+segment*step, margin+(segment+1)*step
        self.uv = [((x+a)/SIZE,(y+b)/SIZE) for a,b in
                   ((l,margin),(r,margin),(r,PITCH-margin),(l,PITCH-margin))]
        if row == 0:
            self.uv = self.flat

    def add(self, points, color, gain=1):
        if len(points) == 3:
            # Skip collinear glyph caps and sub-5 mm edges on the small sign.
            # A single meshopt position step spans 4.4 mm across this site.
            a,b,c = map(Vector,points)
            if min((b-a).length,(c-b).length,(a-c).length) < .005 or (b-a).cross(c-a).length < 2e-5:
                return
        self.batch.add(points,color,gain)
        self.batch.uv.extend(self.uv if len(points)==4 else self.flat[:len(points)])


light = LightSurface()
tiles = [[Tile(light, row, col) for col in range(8)] for row in range(8)]

vestibule = [Tile(light, 4, 4+i//3, i%3, 3) for i in range(6)]
