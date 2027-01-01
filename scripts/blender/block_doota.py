"""Dongdaemun, Doota Mall and Doosan Tower, viewed from Jangchungdan-ro.

blender -b -t 1 --python-exit-code 1 -P scripts/blender/block_doota.py -- public/models/heroes/doota-mall.glb
node scripts/compress-heroes.mjs public/models/heroes/doota-mall.glb
node scripts/watermark-assets.mjs --file public/models/heroes/doota-mall.glb
Blender 4.3, fonts-noto-cjk. Use the game's existing asset path to publish.

Game frame from world-static and landmarks-meta, chunk 5,-1 (ODbL).
Keep the 156.2 m envelope within the existing pair of game colliders.
The building and its heights are marked approxDims. The roof plant, back
and lighting are estimates. This is a reconstruction from historical views,
not evidence of current leases. The north wing and foyer are compressed to
fit the existing game footprint. The lettering is plain type in the locations
seen on the 2012 and 2014 photographs. The textiles, visible interiors and
pools of light were drawn for the game. There are no photographic textures.

Visual references only, read from south to north on the east elevation.
https://commons.wikimedia.org/wiki/File:Korea_Lotte_Fitin_Dongdaemun_16_(14439456189).jpg
2014-07-11, stone courses with fasteners, three window rows and sloped atrium.
https://commons.wikimedia.org/wiki/File:Buildings_of_the_Doota_Mall_near_Dongdaemun_Market.jpg
2012-07-23, evening atrium, dining layers, raking glass fins and ceiling.
https://commons.wikimedia.org/wiki/File:The_Doota_Mall_in_Seoul.jpg
2012-07-23, framed display, projecting retail block and vertical glazing.
https://commons.wikimedia.org/wiki/File:Dongdaemun_2017_September.jpg
2017-09-16, short side of tower, corner windows, intermediate and crown vent bands.
https://commons.wikimedia.org/wiki/File:Entrance_of_the_Doota_Mall_near_Dongdaemun_Market.jpg
Inclined piers, side lighting, ventilation screens, planted rail and recessed entrance.
https://commons.wikimedia.org/wiki/File:Seoul-Dongdaemun.Market-01-Doota.jpg
Five tapering glass bays and the folded returns. Earlier advertising differs.
https://www.doota-mall.com/store/floor.do
Ground-floor access and customer information. Storefront dimensions are estimated.
https://ko.wikipedia.org/wiki/두산타워 (34 above-ground floors, 156 m)
"""
from math import hypot
from pathlib import Path
import sys

import bpy

ROOT = Path(__file__).resolve().parents[2]
sys.dont_write_bytecode = True
sys.path.insert(0, str(ROOT / "scripts/blender"))
from sky_hyperion import Plane, Surface, linear
from doota_lighting import embedded_image, coords


class Lit(Surface):
    """Use one packed texture for the night windows, lettering and light pools."""
    def __init__(self, name, key, rough, metal):
        super().__init__(name, rough, metal, (1.,1.,1.))
        self.solid = coords(key)
        self.uv = []

    def add(self, points, color, gain=1):
        super().add(points,color,gain)
        self.uv.extend([self.solid]*len(points))

    def light(self, points, key, color, gain=1, reverse=False):
        self.add(points, color, gain)
        # Front faces run left to right, floor to ceiling. Reverse the
        # pattern on alternating bays so the same desks do not repeat.
        self.uv[-4:] = [coords(key,1-u if reverse else u,v)
                        for u,v in ((0,0),(1,0),(1,1),(0,1))]

    def window(self, p, a, b, lo, hi, d, key, color, gain=1, reverse=False):
        self.light([p(a,lo,d),p(b,lo,d),p(b,hi,d),p(a,hi,d)],key,color,gain,reverse)

    def emit_lit(self, image):
        n = super().emit()
        mesh = bpy.data.meshes[self.name]
        uv = mesh.uv_layers.new(name="Light")
        for loop in mesh.loops:
            uv.data[loop.index].uv = self.uv[loop.vertex_index]
        tree = mesh.materials[0].node_tree
        bsdf = tree.nodes.get("Principled BSDF")
        tex = tree.nodes.new("ShaderNodeTexImage")
        tex.image = image
        tree.links.new(tex.outputs['Color'],bsdf.inputs['Emission Color'])
        if self is inside:
            # The poster ink, garment racks and loggia also read in daylight.
            tint = bsdf.inputs['Base Color'].links[0].from_socket
            mix = tree.nodes.new('ShaderNodeMixRGB')
            mix.blend_type = 'MULTIPLY'
            mix.inputs[0].default_value = 1
            tree.links.new(tex.outputs['Color'],mix.inputs[1])
            tree.links.new(tint,mix.inputs[2])
            tree.links.new(mix.outputs['Color'],bsdf.inputs['Base Color'])
        return n


STONE, SHADE, LIGHT = 0xd9d7cc, 0x918d84, 0xf1eee5
STAINLESS, ANODIZED, CHARCOAL = 0xbebdb9, 0x697274, 0x232d34
SKY, COBALT, INK = 0x547993, 0x2b4a68, 0x172834
AMBER, CHROME = 0xffe3bd, 0xebf6ff
stone = Surface("Pearl_granite", .69, .03)
glass = Surface("Indigo_glazing", .21, .37)
steel = Surface("Brushed_alloy", .39, .50)
warm = Lit("Night_Glow_Dining", "lamp", .34, .07)
cool = Lit("Night_Glow_Sign", "sign", .26, .30)
inside = Lit("Night_Glow_Shopfront", "ochre", .31, .20)
batches = stone, glass, steel, warm, cool, inside


def shade(surface, points, bottom, top, gain=1):
    surface.add(points,bottom,gain)
    surface.colors[-2:] = [linear(top,gain)]*2


def wash(surface, p, a, b, lo, hi, d, bottom, top, gain=1):
    shade(surface,[p(a,lo,d),p(b,lo,d),p(b,hi,d),p(a,hi,d)],bottom,top,gain)


# Street faces east. As seen from DDP, horizontal u grows northward.
def local(u, y, d):
    return (d, y, -u)


east = Plane(local)


def relief(p, surface, a, b, base, top, back, face, color):
    """Project one course. Leave the buried vertical back open."""
    p.panel(surface, a, b, base, top, face, color)
    for y, near, far, gain in [(base,back,face,.57), (top,face,back,1.08)]:
        surface.add([p(a,y,near),p(b,y,near),p(b,y,far),p(a,y,far)],color,gain)


def shell(sections, finish, color):
    """Bridge adjacent octagonal rings, including reveals at the same height."""
    def ring(y, w, d, corner):
        return [local(u,y,v) for u,v in (
            (-w+corner,d),(w-corner,d),(w,d-corner),(w,-d+corner),
            (w-corner,-d),(-w+corner,-d),(-w,-d+corner),(-w,d-corner))]
    lower = ring(*sections[0])
    for section in sections[1:]:
        upper = ring(*section)
        for i in range(8):
            finish.add([lower[i-1],lower[i],upper[i],upper[i-1]],color)
        lower = upper
    finish.add(lower,color)


def tower():
    w,d,c = 23.25,12.44,4.15
    corners = [(-w+c,d),(w-c,d),(w,d-c),(w,-d+c),(w-c,-d),
               (-w+c,-d),(-w,-d+c),(-w,d-c)]
    # The long face in the 2014 DDP view has 23 glazed courses with
    # interrupted dark ventilation belts above the second and ninth.
    # These are elevations, not an estimate of the number of storeys.
    base, top = 37.8, 140.5
    step = (top-base-5.16-2*6.18)/20
    for side,(u,v) in enumerate(corners):
        x,z = corners[(side+1)%8]
        width = hypot(x-u,z-v)
        p = Plane(local,u,v,(x-u)/width,(z-v)/width)
        bays = round(width/1.54)
        pitch = width/bays
        p.panel(glass,0,width,base,top,0,INK)
        for i in range(bays):
            a = i*pitch
            p.panel(steel,a,a+.075,base,top,.109,STAINLESS)
            if not side%2:
                p.panel(steel,a+.075,a+.112,base,top,.08,ANODIZED)
        y = base
        for floor in range(23):
            vent = floor in (1,8)
            step_h = 6.18 if vent else 5.16 if floor==0 else step
            h = 3.66 if vent or floor==0 else 2.61
            v0, v1 = y+.13, y+.13+h
            flint = ((11*floor+17*side)%23)/22
            # A dark rocker and a narrow anodised transom follow each
            # strip around the chamfers. The reflections are vertex colours.
            wash(glass,p,0,width,v0,v1,.016,0x293d50,0x537595,
                 (.74+flint*.15+.01*floor)*(1.16 if side%2 else 1.))
            p.panel(steel,0,width,v0+.52,v0+.586,.084,STAINLESS)
            p.panel(glass,0,width,v0,v0+.094,.055,INK)
            for i in range(0,bays,3):
                a,b = i*pitch+.04,min(width,(i+3)*pitch)-.01
                k = (floor*17+i*23+side*31+i*floor)%37
                if k<11:
                    cool.window(p,a,b,v0+.59,v1-.035,.032,"office",
                                0x54728c,.78+flint*.25,k%2)
                if k%3==0:
                    p.panel(glass,a,b,v1-.32-.08*(k%8),v1-.01,.046,0x687f92,.82)
            lintel = v1
            if vent:
                lintel = v1+1.16
                p.panel(steel,0,width,v1,lintel,.039,0x29292a)
                for i in range(1,6):
                    p.panel(steel,0,width,v1+.18*i,v1+.18*i+.057,.069,0x554d43)
                for i in range(0,bays,2):
                    a = i*pitch
                    p.panel(steel,a,a+.145,v1,lintel,.117,LIGHT)
            relief(p,stone,0,width,lintel,y+step_h+.12,.0,.146,STONE)
            p.panel(steel,0,width,lintel+.06,lintel+.128,.157,SHADE)
            for i in range(3,bays,4):
                p.panel(steel,pitch*i,pitch*i+.03,lintel,y+step_h+.115,.166,SHADE)
            y += step_h
        if side%2==0:
            for i in (.12,width-.12):
                p.box(steel,i,base,.093,.18,top-base,.159,LIGHT)
    # Crown slots, panel fasteners and a continuous cap. The screen is
    # only on the east face. Use plain type, without a copied logo.
    shell([(top,23.42,12.61,4.25),(150.5,23.42,12.61,4.25),
           (150.76,23.21,12.4,4.15)],stone,STONE)
    for side,(u,v) in enumerate(corners):
        x,z = corners[(side+1)%8]
        width = hypot(x-u,z-v)
        p = Plane(local,u,v,(x-u)/width,(z-v)/width)
        face = .245 if side%2 else .195
        n = max(2,round(width/1.42))
        for i in range(n):
            a,b = width*i/n,width*(i+1)/n
            p.panel(steel,a,a+.031,top+.18,150.39,face,SHADE)
            if i%2==0:
                right = min(width,b+b-a)-.23
                p.panel(steel,a+.24,right,top+1.05,top+1.94,face+.012,ANODIZED)
                p.panel(glass,a+.24,right,top+1.8,top+1.94,face+.024,CHARCOAL)
            if side==0:
                for j in range(4):
                    y = top+3.25+1.66*j
                    p.panel(steel,a-.051,a+.082,y-.072,y+.072,face+.031,ANODIZED)
        for i in range(5):
            low = top+1.56+1.66*i
            p.panel(steel,0,width,low,low+.024,face+.006,SHADE)
        p.panel(steel,0,width,150.36,150.51,face+.012,STAINLESS)
    plate = Plane(local,-9.8,12.68)
    plate.box(steel,0,143.36,.11,12.45,5.17,.25,CHARCOAL)
    plate.panel(steel,-6.12,6.12,143.48,148.4,.26,0x23475f)
    plate.letters(cool,"DOOSAN",10.86,145.94,.327,LIGHT)
    east.box(steel,-1,150.76,-1,21,1.15,10,ANODIZED)
    for i in range(5):
        u = -9+4*i
        east.box(steel,u,151.91,-1,2.8,.74,6,STAINLESS)
        for k in range(6):
            east.box(steel,u,152.65,-3.25+k*.91,2.28,.03,.38,ANODIZED)
    east.box(steel,-11,150.76,-5,.205,5.44,.205,STAINLESS)
    east.box(steel,-10.24,150.76,-5,.094,4.18,.094,ANODIZED)
    for i in range(6):
        east.box(steel,-10.62,151.4+i*.55,-5,.80,.063,.076,STAINLESS)


def cladding(p, a, b, lo, hi, d, nx, ny, pins=False):
    """Smooth stone tiles on a dark backing with visible panel joints."""
    p.panel(stone,a,b,lo,hi,d-.012,SHADE)
    for i in range(nx):
        x = a+i*(b-a)/nx
        for j in range(ny):
            y = lo+j*(hi-lo)/ny
            gain = 1-.013*((7*i+11*j+i*j)%4)
            wash(stone,p,x+.017,x+(b-a)/nx-.017,y+.019,y+(hi-lo)/ny-.019,d,
                 0xc9c8c0 if j==0 else STONE,0xc9c8c0 if j==ny-1 else 0xe6e3d8,gain)
            if pins and i and j:
                steel.add([p(x-.096,y,d+.036),p(x,y-.092,d+.036),
                           p(x+.096,y,d+.036),p(x,y+.092,d+.036)],CHARCOAL)
                p.panel(steel,x-.021,x+.021,y-.021,y+.021,d+.053,STAINLESS)


def clerestory(p, a, b, depth, bays):
    for i in range(3):
        y = 22.2+i*5.2
        h = 3.09 if i!=1 else 2.11
        wash(glass,p,a,b,y,y+h,depth-.14,0x25394f,0x6483a0)
        for j in range(bays):
            x, w = a+j*(b-a)/bays,(b-a)/bays
            p.box(stone,x+.105,y,depth-.047,.204,h,.24,LIGHT)
            p.panel(steel,x+.214,x+w,y+h-.62,y+h-.52,depth-.098,STAINLESS)
            if (i*2+j)%5==2:
                cool.window(p,x+.235,x+w,y+.12,y+h-.68,depth-.096,"office",0x8ca3aa)
        relief(p,stone,a,b,y+h,y+5.2,depth-.14,depth,STONE)
        relief(p,steel,a,b,y-.066,y+.018,depth-.15,depth+.088,STAINLESS)
        p.panel(steel,a,b,y+h+.025,y+h+.09,depth+.01,SHADE)
    p.panel(steel,a,b,37.72,37.8,depth+.017,LIGHT)


def foyer(p, a, b, count, entry=False):
    """A recessed pair of door leaves between display cases."""
    ceiling = 3.83 if entry else 5.46
    depth = 12.83
    p.panel(glass,a,b,-.24,ceiling,depth-.254,INK)
    span = (b-a)/count
    for i in range(count):
        x = a+span*i
        right = x+span
        center = (x+right)*.5
        door = entry and i==count//2
        face = 12.62 if door else 12.717
        mat = "door" if door else "display"
        inside.window(p,x+.065,right-.065,.16,2.97,face,mat,0xe3e8ed,.91,i%2)
        # Reveals beside the glass. A raised frame, door seals and kick
        # plates give a second layer of parallax when walking past the mall.
        for u,side in [(x+.064,1),(right-.064,-1)]:
            t = u-side*.022
            jamb = [p(t,.14,face),p(u,.14,depth),p(u,ceiling,depth),p(t,ceiling,face)]
            if side>0:
                jamb = [jamb[1],jamb[0],jamb[3],jamb[2]]
            shade(steel,jamb,0x595f66,0xaab0b1)
        if door:
            for offset in (-1.36,0,1.36):
                p.box(steel,center+offset,.12,12.731,.065,2.85,.148,STAINLESS)
            for half in (-1,1):
                c = center+half*.68
                p.box(steel,c,.15,12.722,1.30,.167,.111,STAINLESS)
                p.panel(steel,c-.65,c+.65,1.38,1.426,12.806,STAINLESS)
                handle = center+half*.176
                p.box(steel,handle,.79,12.93,.049,1.26,.068,LIGHT)
                for y in (.86,1.93):
                    p.box(steel,handle,y,12.856,.039,.057,.205,STAINLESS)
            cool.window(p,x+.15,right-.15,3.02,3.79,face,"frost",0x8a8275)
            p.box(steel,center,2.91,12.779,span-.19,.103,.215,ANODIZED)
            p.box(steel,center,2.89,12.923,.41,.099,.117,CHARCOAL)
        else:
            header = "table" if entry else "frost"
            cool.window(p,x+.073,right-.073,3.03,ceiling-.044,face,
                        header,0x91a4ad,.89,i%2)
            p.panel(steel,x+.062,right-.062,.12,.266,face+.034,STAINLESS)
            p.panel(steel,x+.062,right-.062,2.94,3.037,depth+.018,ANODIZED)
            # Recessed shelving, light track and front rails.
            if entry:
                p.box(steel,center,.17,12.92,.068,3.57,.132,ANODIZED)
                p.panel(warm,x+.18,right-.18,2.72,2.786,face+.045,AMBER)
                p.box(steel,center,.32,12.835,span-.25,.10,.23,ANODIZED)
                p.panel(glass,x+.164,right-.164,.41,.49,12.919,COBALT)
                # A gap for the lit doorway remains between the two display cases.
                for level in (1.992,2.145):
                    p.panel(steel,x+.19,right-.19,level,level+.037,12.939,ANODIZED)
                for u in (x+.182,right-.182):
                    p.panel(warm,u,u+.047,.49,2.775,12.963,AMBER)
            else:
                p.panel(glass,x+.09,x+.158,.17,2.94,face+.039,SKY)
        p.box(steel,x+.037,.10,depth+.044,.091,ceiling-.06,.215,STAINLESS)
    p.box(steel,b-.034,.10,depth+.044,.102,ceiling-.06,.215,STAINLESS)
    if not entry:
        p.box(steel,(a+b)/2,5.36,depth+.05,b-a,.108,.226,ANODIZED)
    p.box(stone,(a+b)/2,-.29,12.91,b-a,.444,.724,SHADE)


def atrium():
    # Five flared steel bays. The first four storeys slope back towards
    # the blue upper pair. The edge rails continue down through the arcade.
    def point(t,y,offset):
        f = min(1,(y-8.88)/16.92)
        l,r = -5.55+6.26*f,13.62-1.15*f
        return local(l+(r-l)*t,y,16.78-3.08*f+offset)

    def pane(a,b,lo,hi,d):
        return [point(a,lo,d),point(b,lo,d),point(b,hi,d),point(a,hi,d)]

    for j in range(6):
        y = 8.88+j*4.23 if j<4 else 25.8+(j-4)*5.91
        h = 4.23 if j<4 else 5.91
        backing = -.205 if j<4 else -.077
        lo = y+(.24 if j==0 else .175)*h
        hi = y+(.51 if j>=4 else .63)*h
        for i in range(5):
            a,b = i*.2,(i+1)*.2
            gain = .95+.048*((i+j)%3)
            shade(glass,pane(a,b,y,y+h,backing),
                  0x14202b if j<4 else 0x2d4b64,0x423f3c if j<4 else 0x597d9a,gain)
            # Light in the recess, slim dark stiles in the glazing plane,
            # fittings and handrail on the projecting room side.
            mat = inside if j<4 else warm
            lit = "dining" if j or i%2 else "loggia"
            mat.light(pane(a+.002,b-.002,lo,hi,backing+.023),lit,
                      0x9e948a if j<4 else 0x4c6a87,gain,(i+j)%2)
            for n in range(4):
                x = a+.05*n
                steel.add(pane(x,x+.003,y+.02,y+h-.02,.007),CHARCOAL)
                if (n+3*i+j)%4:
                    t = x+.025
                    bottom = hi-.36-.22*((n+i+2*j)%3)
                    steel.add(pane(t-.00091,t+.00091,bottom,hi,backing+.045),INK)
                    warm.add(pane(t-.0041,t+.0041,bottom-.11,bottom+.015,backing+.058),AMBER)
            for level in (lo-.035,lo+.44,hi-.028,y+h-.082):
                steel.add(pane(a,b,level,level+.077,.021),CHARCOAL)
            for t in ([a] if i<4 else [a,b-.012]):
                shade(steel,pane(t,t+.012,y,y+h,.108),0xa6a59d,LIGHT)
                for u,near,far in ((t,backing,.108),(t+.012,.108,backing)):
                    steel.add([point(u,y,near),point(u,y,far),point(u,y+h,far),
                               point(u,y+h,near)],ANODIZED)
        if j%2==0:
            steel.add(pane(0,1,y,y+.43,.09),STAINLESS)
            steel.add(pane(0,1,y+.34,y+.42,.114),SHADE)
            steel.add(pane(0,1,y+.04,y+.104,.114),LIGHT)
        for t,sgn in ((0,-1),(1,1)):
            low,high = point(t,y,.0),point(t,y+h,.0)
            a,b = (13.4,low[1],low[2]),(13.4,high[1],high[2])
            pts = [a,low,high,b]
            glass.add(pts if sgn<0 else pts[::-1],INK)
    stone.add(pane(0,1,36.64,37.62,.139),LIGHT)
    a,b = point(0,37.62,.139),point(1,37.62,.139)
    steel.add([a,b,(13.4,b[1],b[2]),(13.4,a[1],a[2])],STAINLESS)


def canopy():
    # Raking piers carry the mezzanine and divide the upper loggia into
    # five bays. Nothing projects beyond the paired in-game colliders.
    def line(t,y):
        f = y/8.88
        return -6.97+1.42*f + t*(21.29-2.12*f)

    def depth(y):
        return 17.113-.056*y

    def point(t,y,d):
        return local(line(t,y),y,depth(y)+d)

    def face(a,b,lo,hi,d):
        return [point(a,lo,d),point(b,lo,d),point(b,hi,d),point(a,hi,d)]

    def soffit(a,b,y,back,n):
        width = (b-a)/n
        for j in range(n):
            u,v = a+j*width,a+(j+1)*width
            d = depth(y)
            # The underside is wound towards the visitor at pavement height.
            warm.light([local(u,y,back),local(v,y,back),local(v,y,d),local(u,y,d)],
                       'soffit',0xb9b9b6)
            x,z = (u+v)/2,(d+back)/2
            east.box(steel,x,y-.065,z,.245,.066,.237,CHARCOAL)
            east.box(warm,x,y-.081,z,.206,.03,.206,CHROME)

    # Recessed pavement, lit from the doors and covered by two rows of
    # soffits. At the outer lip the local 10 m DEM ranges from -.05 to +.02 m.
    front = 17.42
    a,b = -7.25,14.61
    east.panel(stone,a,b,-.31,.075,front,0x636366)
    for side, u in ((-1,a),(1,b)):
        pts = [local(u,-.3,12.91),local(u,-.3,front),local(u,.075,front),local(u,.13,12.91)]
        stone.add(pts if side<0 else pts[::-1],SHADE)
    for i in range(5):
        t,u = i*.2,(i+1)*.2
        x,x1 = a+(b-a)*t,a+(b-a)*u
        warm.light([local(x,.075,front),local(x1,.075,front),
                    local(x1,.14,12.68),local(x,.14,12.68)],"apron",0x9a9894)
        soffit(line(t,3.83),line(u,3.83),3.83,12.59,3)
        soffit(line(t,8.04),line(u,8.04),8.04,13.405,3)
        # The gallery behind the loggia is deep red in the July 2012 view.
        l,r = line(t,5.53),line(u,5.53)
        inside.window(east,l,r,5.56,8.04,13.49,'loggia',0xdfbfaa,1,i%2)
        for j in range(5):
            x = l+j*(r-l)/5
            east.panel(steel,x,x+.06,5.59,8.05,13.527,CHARCOAL)
        east.panel(steel,l,r,7.49,7.58,13.539,ANODIZED)
        cool.light(face(t,u,3.85,5.451,-.065),"vent",0x8d9294)
        for j in range(11):
            y = 3.906+.144*j
            steel.add(face(t,u,y,y+.031,-.017),0x404b51)
        # Recessed channels between the tilted piers. Only one thin edge
        # is lit. Light falls on the inside of the stone pier and ceiling.
        warm.add(face(t+.015,u-.015,3.814,3.858,-.021),AMBER)
        steel.add(face(t,u,5.407,5.457,.051),ANODIZED)
        # Planter and narrow metal rail visible over the ventilation louvres.
        shade(steel,face(t,u,5.451,5.70,.022),0x485055,0x8b8d81)
        steel.add(face(t,u,6.39,6.456,-.45),CHARCOAL)
        for j in range(14):
            x = t+(j+.5)/70
            steel.add(face(x,x+.00155,5.61,6.415,-.443),ANODIZED)
            low,high = x-.0072,x+.0072
            h = 5.77+.058*((j*11+i)%4)
            shade(stone,[point(low,5.68,-.037),point(high,5.68,-.037),
                         point(high+.001,h,-.063),point(low-.001,h+.116,-.091)],
                  0x203932,0x78825b,.82+.13*((j+i)%3))
    for t,sign in ((0,-1),(1,1)):
        for lo,hi in ((3.83,5.57),(8.04,8.88)):
            x,y = line(t,lo),line(t,hi)
            pts=[local(x,lo,12.59),point(t,lo,0),point(t,hi,0),local(y,hi,12.59)]
            steel.add(pts if sign<0 else pts[::-1],ANODIZED)
    # Raised coping and the shadow reveal between the balcony and the main glass.
    stone.add(face(0,1,8.035,8.88,.218),LIGHT)
    steel.add(face(0,1,8.05,8.114,.231),STAINLESS)
    steel.add(face(0,1,8.703,8.755,.231),SHADE)
    for i in range(6):
        t = i*.2
        for lo,hi in ((-.22,.33),(.33,3.83),(3.83,5.57),(5.57,8.045),(8.045,8.88)):
            width = .266 if lo<3.83 else .212
            def edge(y,side,d):
                return local(line(t,y)+side*width,y,depth(y)+d)
            shade(steel if hi<=.33 else stone,
                  [edge(lo,-1,.247),edge(lo,1,.247),edge(hi,1,.247),edge(hi,-1,.247)],
                  ANODIZED if hi<=.33 else 0xb7b5ae,LIGHT)
            for side in (-1,1):
                pts = [edge(lo,side,-.44),edge(lo,side,.247),edge(hi,side,.247),edge(hi,side,-.44)]
                if side>0: pts = [pts[1],pts[0],pts[3],pts[2]]
                if lo in (.33,5.57):
                    warm.light(pts,'table',0xb5afa5)
                else:
                    stone.add(pts,0x91908b)
            stone.add([edge(lo,1,-.44),edge(lo,-1,-.44),edge(hi,-1,-.44),edge(hi,1,-.44)],SHADE)
        for y in (.32,1.49,2.69,3.84,5.56,6.83,8.04):
            w = .266 if y<3.83 else .212
            x = line(t,y)
            east.panel(steel,x-w,x+w,y,y+.029,depth(y)+.262,ANODIZED)


def display(width, height):
    """A glazed frame for the original game textile composition."""
    p = Plane(lambda u,y,d: local(u+18.39,y+8.19,d+13.41))
    p.box(steel,0,-.21,-.08,width+.42,height+.42,.20,CHARCOAL)
    p.box(steel,0,-.089,.02,width+.178,height+.178,.117,STAINLESS)
    inside.window(p,-width/2,width/2,0,height,.108,'cloth',0xffffff)
    for j in (-1,0,1):
        x = j*width*.36
        p.box(steel,x,height+.139,.119,.41,.109,.077,CHARCOAL)
        p.panel(warm,x-.17,x+.17,height+.088,height+.116,.169,AMBER)


def wing():
    # The north elevation has two high rows above the poster and two
    # polygonal glass ribbons. Keep the plain mall name on that elevation.
    a,b = 13.4,25.24
    cladding(east,a,b,5.63,37.8,13.39,7,20)
    for j in range(2):
        y = 25.17+5.01*j
        for i in range(6):
            x = a+i*1.51
            wash(glass,east,x,x+1.37,y,y+3.12,13.43,0x243d57,0x698096)
            if (i+3*j)%4==0:
                cool.window(east,x+.05,x+1.32,y+.53,y+2.78,13.459,'office',0x688199)
            east.panel(steel,x+.651,x+.7,y,y+3.077,13.502,STAINLESS)
            east.panel(steel,x,x+1.37,y+.33,y+.462,13.482,ANODIZED)
            east.panel(steel,x,x+1.37,y+2.82,y+3.11,13.456,CHARCOAL)
        relief(east,stone,a,22.46,y-.26,y,13.34,13.55,LIGHT)
    relief(east,steel,a,b,5.36,5.672,12.5,13.55,STAINLESS)
    east.box(stone,13.7,5.58,12.97,.83,32.13,.794,STONE)
    for center in (23.36,24.53):
        # Front and chamfered sides are actual surfaces, not decals.
        for x0,z0,x1,z1 in ((-.51,13.39,-.36,13.84),(-.36,13.84,.36,13.84),(.36,13.84,.51,13.39)):
            span = hypot(x1-x0,z1-z0)
            p = Plane(local,center+x0,z0,(x1-x0)/span,(z1-z0)/span)
            wash(glass,p,0,span,5.65,36.64,0,0x243e56,0x557790)
            p.panel(steel,0,.045,5.65,36.64,.018,STAINLESS)
            for j in range(14):
                y=5.65+2.20*j
                p.panel(steel,0,span,y,y+.072,.024,ANODIZED)
                if j in (4,9) and span>.65:
                    cool.window(p,.057,span-.045,y+.24,y+1.99,.017,'office',SKY)
        stone.add([local(center-.51,36.64,13.39), local(center-.36,36.64,13.84),
                   local(center+.36,36.64,13.84), local(center+.51,36.64,13.39)],STONE)
    display(7.86,14.85)
    sign = Plane(local,18.17,13.446)
    sign.letters(steel,"doota!",5.24,35.277,.016,0x53352e)
    sign.letters(inside,"doota!",5.24,35.431,.141,0xfec69e)


def retail():
    # Recess the room behind the window planes all the way to the plinth.
    east.box(stone,0,-4.2,-.29,50.1,42,25.58,SHADE)
    east.box(steel,0,37.71,-.16,50.44,.09,25.69,ANODIZED)
    # The southern stone panel and the stepped glass entrance are both
    # visible from across the road. Keep the panel clips off the window band.
    cladding(east,-25.23,13.42,5.57,22.2,13.395,22,10,True)
    clerestory(east,-25.23,13.42,13.394,18)
    relief(east,steel,-25.23,13.42,5.45,5.617,12.3,13.51,ANODIZED)
    foyer(east,-25.17,-6.97,10)
    foyer(east,-6.97,14.32,5,True)
    foyer(east,14.32,25.19,6)
    wing()
    atrium()
    canopy()


def returns():
    for sign in (-1,1):
        p = Plane(local,sign*25.19,0,0,-sign)
        left,right = (-13.39,13.41) if sign>0 else (-13.41,13.39)
        cladding(p,left,right,5.51,22.2,.06,16,10)
        clerestory(p,left,right,.064,12)
        # Side entrance display glazing and piers.
        p.panel(stone,left,right,-4.18,.36,.07,SHADE)
        p.panel(glass,left,right,.36,5.52,.001,COBALT)
        for i in range(12):
            x,w = left+i*(right-left)/12,(right-left)/12
            p.box(steel,x+.047,.34,.043,.091,5.16,.166,STAINLESS)
            if i%4==0:
                p.box(stone,x+.135,-.19,.167,.29,5.74,.279,LIGHT)
            if (i+2*sign)%5!=1:
                warm.window(p,x+.29,x+w-.08,1.61,4.14,.042,"display",0x354c60)
            p.panel(glass,x+.29,x+w-.046,.47,1.23,.027,INK)
        for y in (3.36,5.22):
            relief(p,steel,left,right,y,y+.17,.018,.221,ANODIZED)
        for i in (0,1):
            x = left+2.8+i*1.71
            p.panel(glass,x,x+1.51,5.58,22.2,.105,COBALT)
            for j in range(4):
                y = 5.65+j*4.132
                p.panel(steel,x,x+1.51,y,y+.134,.127,ANODIZED)
    p = Plane(local,0,-13.38,-1,0)
    cladding(p,-25.1,25.1,5.48,22.2,0,24,7)
    clerestory(p,-25.1,25.1,0,23)
    for i in range(5):
        x = -22+i*9
        p.panel(steel,x,x+7.64,-.1,5.46,.021,ANODIZED)
        p.panel(steel,x+.26,x+7.38,.06,4.76,.041,CHARCOAL)
        for k in range(20):
            y = .07+k*.228
            p.panel(steel,x+.28,x+7.36,y,y+.195,.061,0x70777a)
        p.panel(warm,x+2.31,x+5.33,5.07,5.18,.063,AMBER)
        for j in (0,1):
            u = x+.33+j*6.90
            p.box(steel,u,-.56,.076,.21,1.7,.248,ANODIZED)
            p.panel(stone,u-.106,u+.106,.83,1.03,.211,0xeea431)


def build(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for surface in batches:
        surface.points.clear()
        surface.faces.clear()
        surface.colors.clear()
        if isinstance(surface,Lit):
            surface.uv.clear()
    tower()
    retail()
    returns()
    # Blender's planar type tessellation emits slivers that collapse at
    # 16-bit position precision. Omit those triangles before compression.
    def printable(s,face):
        if len(face) != 3:
            return True
        (_,a,b),(_,c,d),(_,e,f) = (s.points[i] for i in face)
        return abs((c-a)*(f-b)-(d-b)*(e-a)) > .00006

    image = embedded_image()
    budget = {}
    for s in batches:
        s.faces[:] = [f for f in s.faces if printable(s,f)]
        budget[s.name] = s.emit_lit(image) if isinstance(s,Lit) else s.emit()
    print('Doota',budget,sum(budget.values()),'triangles')
    bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',
                              export_yup=True,export_texcoords=True,export_vertex_color="ACTIVE",
                              export_normals=True,export_attributes=True,
                              export_animations=False,export_cameras=False,
                              export_lights=False)


if __name__=='__main__':
    build(Path(sys.argv[sys.argv.index('--')+1]))
