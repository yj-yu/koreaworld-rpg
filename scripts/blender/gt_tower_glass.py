"""Original glass reflections, blinds, ceilings and evening illumination.

A pair of small, aligned colour and emission maps for the four elevations.
The lower strip holds the lobby, terrace, soffit and roof swatches. Blender
embeds both PNGs. No source image, live light or opacity pass is required.
"""
from math import pi
import bpy
import numpy as np

WIDTH, HEIGHT = 256, 512
BAYS = 24, 28, 24, 28
BORDER, ROWS, STRIP = 4, 24, 64
PANEL = (HEIGHT-STRIP)//2
QUAD = ((0,0), (1,0), (1,1), (0,1))


def face_uv(side, u, v):
    return (((side%2)*(WIDTH//2)+BORDER+(WIDTH//2-2*BORDER)*u)/WIDTH,
            (STRIP+PANEL*(side//2)+BORDER+(PANEL-2*BORDER)*v)/HEIGHT)


def tile_uv(i, u, v):
    return ((i*WIDTH/8+3+(WIDTH/8-6)*u)/WIDTH, (3+(STRIP-6)*v)/HEIGHT)


def field(a):
    return np.asarray(a)[...,None]


def blend(a, b, w):
    return np.asarray(a)+(np.asarray(b)-a)*field(np.clip(w,0,1))


def hash2(a, b, seed):
    return np.mod(np.sin(47.519*a+13.7*b+seed*73.8)*833.683,1.)


def elevation(side, u, v):
    bays = BAYS[side]
    bx, by = np.floor(bays*u), np.floor(ROWS*v)
    x, y = u*bays-bx, v*ROWS-by
    rim = by >= 22
    tint = (.98, .76, .91, 1.08)[side]
    # The ribbon glass catches both the sky and the opposite bank of towers.
    # Reflect these in a sloping, segmented horizon. Its displacement follows
    # the tilt of the facade, and changes on opposite sides of the tower.
    wave = np.cos(v*4*pi+side*.27)
    ray = v+.105*wave*(-1 if side>1 else 1)+.075*(u-.5)
    sx = u+.065*wave+.25*v*(-1 if side%2 else 1)+.14*side
    sky = blend([40,70,95],[107,155,199],.28+.63*ray+.15*np.sin(side+12*sx-4*v))
    soft = .78+.17*np.cos((v+.08*u)*4*pi+side*pi/2)+.045*np.sin(sx*10+side)
    day = sky*field(soft*tint)
    # Even a dark office reflects haze and the city on the opposite block.
    # Soft blue shoulders follow the bend of the glass, not the lit rooms.
    shine = .34+.36*v+.20*wave+.08*np.cos(12*sx+side)
    night = blend([21,34,46],[51,74,98],shine)*field(.92+.14*np.sin(sx*9))
    # Bands, blind hems, louvers and lit slits in the buildings across the road.
    blocks = ((.30,.226,.536),(.61,.085,.29),(.866,.11,.36))
    for j,(center,radius,level) in enumerate(blocks):
        at = center+.05*np.sin(2*side+j)
        dx = sx-.14*side-at
        roof = level*(1 if not side else .74)+dx*(.21 if j==0 else -.27)
        inside = (abs(dx)<radius)&(ray<roof)
        relief = 1-.23*((ray*57)%1<.27)-.13*((dx*92)%1<.26)
        relief *= np.where(dx>.16*radius,.73,1.)
        opposite = blend([20,35,47],[51,78,101],ray*2)*field(relief)
        day = np.where(field(inside),opposite,day)
        echo = hash2(np.floor(dx*62),np.floor(ray*54),j+side)
        dot = (echo>.85)&((ray*54)%1<.51)
        horizon = blend([25,35,45],[51,72,90],.25+.39*shine)*field(relief)
        city = blend(horizon,[115,99,75],dot*(.68 if j==0 else .47))
        night = np.where(field(inside),city,night)
    # Most offices light up in clusters. A few left-on screens, low partitions
    # and occluded chairs make an occupied window different from a light box.
    unit = np.floor((bx+.1+by%3)/(2+(by+side)%4))
    room = hash2(unit,by,side+2)
    tenant = hash2(by,1,side+6)
    pane = hash2(bx,by,side+8)
    occupied = (room>.80-.40*tenant)&(pane>.08)&~rim
    warm = hash2(unit,by,side+19) > .48
    tone = blend([184,207,214],[246,194,135],warm*.78+.10*pane)
    bright = (.29+.34*room+.24*tenant+.16*pane)*(.58+.45*y)
    blind = (y > .62+.38*pane) & (room < .91)
    bright *= np.where(blind,.44+.21*np.cos(54*y),1.)
    bright *= np.where((y<.24+.16*pane)&(abs(x-.5)<.34),.22,1.)
    bright *= np.where((y<.17)|(y>.91),.135,1.)
    tube = (y>.71)&(y<.86)&~blind & ((x<.75)|(room>.91))
    bright += .46*tube
    occupied_light = blend([18,27,35],tone,bright)
    night = np.where(field(occupied),occupied_light,night*field(.90+.17*pane))
    day = blend(day, [127,151,155], occupied*(.045+bright*.12))
    # Large blue screen behind the rooftop sky garden, with horizontal rails.
    day = np.where(field(rim), blend([48,81,107],[126,171,194],y),day)
    night = np.where(field(rim),blend([23,40,58],[65,125,154],.26+y*.65),night)
    rail = (y<.08)|((y>.66)&(y<.724))|(rim&(y>.33)&(y<.48))
    seam = .94+.095*pane-.27*rail
    return day*field(seam)*[1.,1.047,1.12], night*field(np.where(rail,.39,1.))


def lobby(i,x,y):
    """The curtain's shaded return, lobby clerestory and recessed lighting."""
    if i in (0,1,2):
        glass = np.cos((x*(11 if i==0 else 4)+y*.35)*pi)
        reveal = .72+.15*glass+.09*np.sin(x*32)
        sky = blend([25,43,52],[102,137,156],y)*field(reveal)
        inside = .28+.34*y+.20*np.cos(x*12)
        inside *= np.where((y>.79)|(y<.14),.36,1.)
        inside += .26*((y>.69)&(y<.77)&(abs(x-.5)<.41))
        inside *= np.where((x>.5)&(x<.58),.39,1.)
        inside *= np.where((y<.43)&(abs(x-.27)<.19),.29,1.)
        lamps = blend([34,34,32],[241,182,112],inside)
        if i==1:
            sky = sky*.67
            lamps = blend(lamps,[42,62,74],.68)*field(.82+.24*glass)
        elif i==2:
            lamps = blend([25,37,42],[140,183,211],inside*.81)
        return sky, lamps
    if i==3:
        h = .046+.48*np.exp(-((x-.5)**2+(y-.5)**2)*16)
        return blend([40,42,43],[125,111,95],h), blend([11,10,9],[235,169,94],h)
    return [181,184,177], ([251,219,173],[127,180,205],[106,86,64],[185,48,27])[i-4]


def images():
    albedo,emission = [np.empty((HEIGHT,WIDTH,3)) for _ in range(2)]
    for n in range(4):
        w,h = WIDTH//2,PANEL
        j,i = np.mgrid[0:h,0:w]
        u,v = (i+.5-BORDER)/(w-2*BORDER),(j+.5-BORDER)/(h-2*BORDER)
        t,b = STRIP+n//2*h,n%2*w
        a,e = elevation(n,u.clip(.001,.999),v.clip(.001,.999))
        albedo[t:t+h,b:b+w],emission[t:t+h,b:b+w] = a,e
    for n in range(8):
        w,h = WIDTH//8,STRIP
        j,i = np.mgrid[0:h,0:w]
        u,v = (i+.5-3)/(w-6),(j+.5-3)/(h-6)
        a,e = lobby(n,u.clip(0,1),v.clip(0,1))
        albedo[:h,n*w:(n+1)*w],emission[:h,n*w:(n+1)*w] = a,e
    for name, data in (('GT_reflections',albedo),('GT_offices',emission)):
        rgba = np.ones((HEIGHT,WIDTH,4),np.float32)
        rgba[:,:,:3] = np.clip(np.rint(data/5)*5,0,255)/255
        img = bpy.data.images.new(name, width=WIDTH, height=HEIGHT, alpha=False)
        img.pixels.foreach_set(rgba.ravel())
        img.update()
        img.file_format = 'PNG'
        img.pack()
        yield img


class Glass:
    """A single opaque, textured draw. Emission is enabled by the game at dusk."""
    name = 'GT_Glow_Glazing'

    def __init__(self):
        self.points, self.faces, self.uv = {}, [], []

    def add(self, points, tile, gain=1):
        uv = [tile_uv(tile,u,v) for u,v in QUAD] if isinstance(tile,int) else tile
        self.faces.append(tuple(self.points.setdefault((x,-z,y),len(self.points)) for x,y,z in points))
        self.uv.extend(uv[:len(points)])

    def emit(self):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(list(self.points), [], self.faces)
        mesh.update()
        layer = mesh.uv_layers.new(name='Glazing')
        assert len(layer.data) == len(self.uv)
        layer.data.foreach_set('uv', np.asarray(self.uv,dtype=np.float32).ravel())
        material = bpy.data.materials.new(self.name)
        material.use_backface_culling = True
        material.use_nodes = True
        tree = material.node_tree
        shader = tree.nodes.get('Principled BSDF')
        shader.inputs['Roughness'].default_value = .22
        shader.inputs['Metallic'].default_value = .32
        for name,img in zip(('Base Color','Emission Color'),images()):
            tex = tree.nodes.new('ShaderNodeTexImage')
            tex.image = img
            tree.links.new(tex.outputs['Color'], shader.inputs[name])
        shader.inputs['Emission Strength'].default_value = 1
        mesh.materials.append(material)
        bpy.context.collection.objects.link(bpy.data.objects.new(self.name, mesh))
        mesh.calc_loop_triangles()
        return len(mesh.loop_triangles)
