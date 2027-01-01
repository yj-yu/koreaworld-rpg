"""Bake Gwanghwamun at the existing landmark origin, facing +Z (south).

blender -b -t 1 --python-exit-code 1 -P scripts/blender/gen_gwanghwamun_gate.py
Requires Blender 4.3, Pillow and the repository's gltfpack. No downloaded art.
Plan: data/gwanghwamun/overture-square.json, Overture Maps, OSM, ODbL.
Proportions, joinery and light are estimates. Reference photos on Wikimedia
Commons: Gwanghwamun_20240413.jpg, 광화문_월대.jpg and
Nightview_of_the_Gwanghwamun_Square_2024.jpg.
The restored black plaque, dancheong and masonry are hand-built patterns.
See gwanghwamun_paint.py for the additional gate-specific visual references.
"""

import math
import random
import subprocess
import sys
import tempfile
from pathlib import Path

import bpy
from mathutils import Vector
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'public/models/heroes/gwanghwamun-gate.glb'
N = 1024
UV = {}
rng = random.Random(1395)


def artwork():
    """Single atlas. Each repeat has a gutter for filtered mip levels."""
    atlas = Image.new('RGB', (N, N), '#44403c')

    def tile(key, bounds, color):
        nonlocal im, d
        x, y, w, h = bounds
        im = Image.new('RGB', (w, h), color)
        d = ImageDraw.Draw(im)
        UV[key] = (x + 3, y + 3, w - 6, h - 6)

    def put(key):
        x, y = UV[key][:2]
        atlas.paste(im, (x - 3, y - 3))

    def flower(x, y, r):
        for a, c in enumerate(['#391f26', '#75b699', '#153f34', '#df6850', '#863328']):
            k = r * (1 - a * .095)
            d.ellipse((x-k, y-k, x+k, y+k), fill=c)
        for n in range(8):
            t = n * math.pi / 4
            u, v = x + .4*r*math.cos(t), y + .4*r*math.sin(t)
            s = .19*r
            d.ellipse((u-s, v-s, u+s, v+s), fill='#ffb790')
        d.ellipse((x-r*.31, y-r*.31, x+r*.31, y+r*.31), fill='#fee295', outline='#73372a', width=2)

    im = d = None
    for key, x, y, tones in [
        ('granite', 0, 0, ['#dbcfc0','#e4d9ca','#f0e5d7','#e7dbcc','#e6d9c6']),
        ('vault', 512, 0, ['#a78d78','#b5a394','#aa9585','#b6a28f','#b39c88'])
    ]:
        tile(key, (x, y, 512, 256), '#95897a' if key == 'granite' else '#695748')
        for j in range(8):
            v = 3 + j*31.25
            u = 3
            while u < 509:
                w = rng.randint(52, 90)
                if j % 2 and u == 3:
                    w //= 2
                if u + w > 474:
                    w = 509 - u
                d.rectangle([u, v, u+w-2, v+29], fill=rng.choice(tones))
                d.line([u+1, v+1, u+w-2, v+1], fill='#f2e1cd' if key == 'granite' else '#c3afa1')
                u += w
        for _ in range(3900):
            d.point((rng.randrange(512),rng.randrange(256)), fill=rng.choice(['#978673','#cdc4b5','#f1ebde']))
        put(key)

    # Right-to-left 門化光. Brush paths in a 100-unit grid, separate from the frame.
    tile('plaque', (0,256,512,168),'#201b20')
    for i, color in [(5,'#88452e'),(9,'#c9a259'),(14,'#503226')]:
        d.rectangle((i,i,511-i,167-i), outline=color, width=3)
    glyphs = (
        [[(13,14),(11,90)],[(14,16),(40,11),(39,42)],[(15,28),(38,25)],[(13,42),(39,39)],
         [(56,11),(56,43)],[(56,14),(86,9),(84,84),(81,89),(69,80)],[(58,29),(83,24)],[(55,42),(83,38)]],
        [[(35,10),(28,22),(19,34),(5,47)],[(26,31),(23,88)],[(56,10),(52,74),(56,82),(70,85),(89,82),(92,64)],
         [(84,22),(71,37),(52,51),(37,59)]],
        [[(18,23),(31,35)],[(49,8),(48,42)],[(81,17),(64,34)],[(9,49),(52,45),(91,40)],
         [(38,47),(33,63),(24,77),(7,89)],[(58,46),(55,73),(59,81),(74,83),(90,79),(91,63)]],
    )
    for i, strokes in enumerate(glyphs):
        for path in strokes:
            p = [(46+144*i+x*1.34-y*.07, 21+y*1.27) for x,y in path]
            for off, color, w in [(2,'#75472a',11),(0,'#edb95c',9),(-1,'#ffe1a1',3)]:
                d.line([(x,y+off) for x,y in p],fill=color,width=w,joint='curve')
            x, y = p[0]
            d.polygon([(x-5,y-7),(x+7,y-1),(x,y+5)], fill='#efbf65')
    put('plaque')

    tile('beam',(512,256,512,168),'#2a6b53')
    for j, c in enumerate(['#431f27','#c04a33','#f7da84','#115043','#79b68a','#124e46']):
        for v in (3+j*7, 158-j*7):
            d.rectangle((0,v,511,v+6),fill=c)
    for x in [66,446]:
        for j,c in enumerate(['#823531','#d55f44','#ffce70','#193f4b','#388b83','#8bd2a3']):
            r = 67-j*6
            d.ellipse((x-r,84-r,x+r,84+r),fill=c)
        flower(x,84,42)
    for x in [172,256,340]:
        d.polygon([(x-42,84),(x,44),(x+42,84),(x,124)],fill='#1d4e55',outline='#edac67',width=3)
        flower(x,84,31)
    put('beam')

    tile('rail',(0,424,256,128),'#444748')
    for i in range(24):
        for j in range(6):
            x,y = i*12-(j%2)*6,j*22
            d.rectangle((x,y,x+11,y+21),outline='#5d5c59')
    d.rectangle((65,7,191,121),fill='#e9dac2',outline='#bfae94',width=4)
    for x in range(70,190,10):
        for y in range(10,119,9):
            d.polygon([(x,y+4),(x+5,y),(x+10,y+4),(x+5,y+9)],fill='#7c5942')
    d.regular_polygon((128,64,40),n_sides=8,rotation=22.5,fill='#e7decb')
    d.ellipse((122,58,134,70),fill='#382f30')
    put('rail')
    tile('grille',(0,680,128,86),'#493e3a')
    d.rectangle((9,6,119,80),outline='#f5ead3',width=4)
    for i in range(3):
        for j in range(3):
            x,y = 14+i*34,11+j*22
            d.rectangle((x,y,x+30,y+20),fill='#272021',outline='#e3d4b1',width=4)
            d.line((x,y+9,x+30,y+9),fill='#b09c75',width=2)
    put('grille')

    tile('lattice',(256,424,256,128),'#273b39')
    for x in range(6,252,10):
        d.line((x,0,x,128),fill='#57705b',width=3)
    for y in range(11,124,15):
        d.line((0,y,256,y),fill='#45614d',width=3)
    for i,c in [(6,'#461821'),(10,'#9d3c2b'),(14,'#cb6840')]:
        d.rectangle((i,i,255-i,127-i),outline=c,width=4)
    put('lattice')

    tile('rafters',(512,424,512,128),'#1b3530')
    for x in range(35,512,63):
        d.rectangle((x-28,0,x+28,127),fill='#327963',outline='#102a2b',width=5)
        d.line((x-21,0,x-21,128),fill='#90b898',width=3)
        flower(x,84,24)
        d.rectangle((x-22,26,x+22,35),fill='#a53e32')
    put('rafters')

    tile('lotus',(0,552,128,128),'#1a483d')
    flower(64,64,61)
    put('lotus')
    tile('barge',(128,552,128,128),'#447369')
    for y,c in enumerate(['#853127','#f8dd8b','#457257','#044d45','#85b07d','#294e35']):
        d.rectangle((0,y*21,127,y*21+20),fill=c)
    put('barge')
    tile('door',(256,552,256,472),'#712723')
    for x in range(6,250,22):
        d.line((x,0,x,472),fill='#401b1b',width=2)
    for y in range(24,460,56):
        d.rectangle((4,y-6,252,y+6),fill='#511f1e')
        for x in range(19,253,31):
            d.ellipse((x-4,y-4,x+4,y+4),fill='#2b2021')
            d.ellipse((x-3,y-4,x+3,y),fill='#90745b')
    put('door')

    tile('tile',(512,552,512,472),'#353a44')
    for j in range(14):
        y0 = 3+j*33.25
        for i in range(8):
            x0 = 3+i*63.25
            d.rectangle((x0,y0,x0+63,y0+32), fill=rng.choice(['#434951','#4b4f57','#494f59','#414851']))
            d.line((x0,y0+31,x0+63,y0+31),fill='#62646b',width=2)
            d.rectangle((x0+2,y0,x0+11,y0+31),fill='#2b3037')
            d.rectangle((x0+53,y0,x0+62,y0+31),fill='#565e67')
            d.line((x0+7,y0+1,x0+61,y0+1),fill='#282f37',width=2)
    put('tile')
    for i,(k,c) in enumerate(dict(
        stone='#d8cab7', joint='#897864', lime='#efe5d1', grey='#b5a692',
        mint='#72a983', red='#a63d26', dark='#31191a', tileedge='#252c34',
        cap='#666e73', jade='#13413e', shadow='#393f47'
    ).items()):
        tile(k,(128+i%4*32,680+i//4*28,32,28),c)
        put(k)
        x,y,_,_ = UV[k]
        UV[k] = x+13,y+11,0,0

    # Stone uses a second UV set in the same texture. The lamp pools are
    # procedural estimates of the real night lighting, not dynamic lights.
    for k,oy,span in [('wash',768,64),('lantern',896,5.74)]:
        tile(k,(0,oy,256,128),'black')
        for j in range(128):
            y = (125-j)/122*11 - 2.5
            for i in range(256):
                x = abs((i-128)*span/125)
                if k=='wash':
                    lamps = (4.3,12.5,17.9,22,28,36,44,52,60)
                    dist = min(abs(x-l) for l in lamps)
                    spread = 1.18+.29*max(y,0)
                    light = .45+.55*math.exp(-.5*((y-1)/6)**2-.5*(dist/spread)**2)
                    if x>15.7:
                        light *= .8
                    light *= rng.uniform(.98,1)
                    tint = (255,242,224)
                else:
                    dist = abs(x-3.6)
                    light = .24+.76*math.exp(-.5*((y-.8)/2.75)**2-.5*(dist/1.45)**2)
                    tint = (255,168,80)
                d.point((i,j),tuple(int(c*light) for c in tint))
        put(k)
    return atlas


class Surface:
    """Mesh per light response. Coordinates use the same east, up, south axes as Three."""

    def __init__(self, name, emission=None, floodlit=False):
        self.name, self.emission, self.floodlit = name, emission, floodlit
        self.verts, self.faces, self.uv = [], [], []
        self.light_uv = []
        self.portal_depth = 5.74

    def panel(self, pts, swatch, outward, uv=None):
        p = [Vector(q) for q in pts]
        n = (p[1]-p[0]).cross(p[2]-p[0])
        if n.length_squared < 1e-15:
            return
        uv = uv or [(0,0),(1,0),(1,1),(0,1)][:len(pts)]
        if n.dot(Vector(outward)) < 0:
            p.reverse()
            uv = uv[::-1]
        i = len(self.verts)
        self.verts.extend((x,-z,y) for x,y,z in p)
        self.faces.append(tuple(range(i,i+len(p))))
        x0,y0,w,h = UV[swatch]
        self.uv.extend(((x0+u*w)/N, 1-(y0+(1-v)*h)/N) for u,v in uv)
        if self.floodlit:
            if swatch in ('granite','vault','restored','flank','ashlar'):
                vault = swatch == 'vault'
                x0,y0,w,h = UV['lantern' if vault else 'wash']
                for x,y,z in p:
                    if vault and 'flank' in UV:
                        # These wall faces end at the open leaves, |z| >= 1.4.
                        # Sample the same half of the symmetric lamp in both.
                        assert abs(z) >= 1.39
                        z = abs(z)
                    u = .5+.5*(z/self.portal_depth if vault else x/64)
                    self.light_uv.append(((x0+w*u)/N,1-(y0+h*(8.5-y)/11)/N))
            else:
                self.light_uv.extend(self.uv[-len(p):])

    def box(self, x, y, z, w, h, dep, k):
        # y is the bottom
        a,b,c,d = x-w/2,x+w/2,z-dep/2,z+dep/2
        for s in [-1,1]:
            X,Z,Y = (a,c,y) if s<0 else (b,d,y+h)
            self.panel([(a,y,Z),(b,y,Z),(b,y+h,Z),(a,y+h,Z)],k,(0,0,s))
            self.panel([(X,y,c),(X,y,d),(X,y+h,d),(X,y+h,c)],k,(s,0,0))
            self.panel([(a,Y,c),(b,Y,c),(b,Y,d),(a,Y,d)],k,(0,s,0))

    def rod(self, a, b, k, radius, sides=6):
        a,b = Vector(a),Vector(b)
        t = (b-a).normalized()
        u = t.cross(Vector((0,1,0) if abs(t.y)<.9 else (1,0,0))).normalized()*radius
        v = t.cross(u)
        ring = [u*math.cos(i*math.tau/sides) + v*math.sin(i*math.tau/sides) for i in range(sides)]
        for i,p in enumerate(ring):
            q = ring[i-1]
            self.panel([a+p,a+q,b+q,b+p],k,p+q)

    def build(self, tex, yaw=0):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.verts, [], self.faces)
        mesh.update()
        mesh.uv_layers.new().data.foreach_set('uv', [n for p in self.uv for n in p])
        if self.floodlit:
            mesh.uv_layers.new(name='Lamp pools').data.foreach_set('uv', [n for p in self.light_uv for n in p])
        mat = bpy.data.materials.new(self.name)
        mat.use_nodes = True
        mat.use_backface_culling = True
        bsdf = mat.node_tree.nodes.get('Principled BSDF')
        bsdf.inputs['Roughness'].default_value = .78
        node = mat.node_tree.nodes.new('ShaderNodeTexImage')
        node.image = tex
        def tint_atlas(mult, target):
            tint = mat.node_tree.nodes.new('ShaderNodeMix')
            tint.data_type = 'RGBA'
            tint.blend_type = 'MULTIPLY'
            tint.inputs[0].default_value = 1.
            tint.inputs[6].default_value = (*mult,1.)
            mat.node_tree.links.new(node.outputs['Color'],tint.inputs[7])
            mat.node_tree.links.new(tint.outputs[2],bsdf.inputs[target])

        # Brackets under the eaves receive mostly indirect light.
        if self is wood:
            tint_atlas((.48,.54,.50),'Base Color')
        elif self.floodlit:
            # Daylight already cools the shaded side. Keep the granite itself warm.
            tint_atlas((.96,.91,.84),'Base Color')
        else:
            mat.node_tree.links.new(node.outputs['Color'],bsdf.inputs['Base Color'])
        if self.emission:
            if self.floodlit:
                node = mat.node_tree.nodes.new('ShaderNodeTexImage')
                node.image = tex
                lamp = mat.node_tree.nodes.new('ShaderNodeUVMap')
                lamp.uv_map = 'Lamp pools'
                mat.node_tree.links.new(lamp.outputs['UV'],node.inputs['Vector'])
            tint_atlas(self.emission,'Emission Color')
            bsdf.inputs['Emission Strength'].default_value = 1.
        mesh.materials.append(mat)
        obj = bpy.data.objects.new(self.name, mesh)
        obj.rotation_euler.z = yaw
        bpy.context.scene.collection.objects.link(obj)


solid = Surface('Giwa and structure')
stone = Surface('Granite facade', (.66,.49,.30), floodlit=True)
wood = Surface('Painted timber', (1.,.73,.41))
gilt = Surface('Plaque and uplights', (1.,1.,1.))
UP, DOWN = (0,1,0), (0,-1,0)


def ashlar(face, normal):
    """Register bed joints across all the masonry fragments of the three arches."""
    x = sum(p[0] for p in face) / len(face)
    # Only the south face between x=2.8 and x=5.8 meets the raised crest.
    # Orient the two outer piers away from its weathering in the atlas.
    a,b = (-15.7,-5.8) if x < -5.8 else (15.7,5.8) if x > 5.8 else (-5.8,5.8)
    width = .67 if normal[2] < 0 and abs(x) < 5.8 else 1
    stone.panel(face, 'ashlar', normal, [(width*(u-a)/(b-a), (y+2.5)/10.75) for u,y,_ in face])


def portal(x, r, spring, *, top=8.25, dep=5.74, bosses=True, palace=False):
    """The old fpRects are the clear widths, including open leaves."""
    y0 = -2.5
    stone.portal_depth = dep
    n = 21 if x == 0 else 17
    reveal, ceiling = dep-.94, spring+r+.14
    if palace:
        # The front and rear arches have short stone returns. Inside is a
        # high, rectangular timber ceiling, with paired birds in the centre.
        soffit = [(x-r,ceiling,-reveal),(x+r,ceiling,-reveal),
                  (x+r,ceiling,reveal),(x-r,ceiling,reveal)]
        if x == 0:
            stone.panel(soffit, 'phoenix', DOWN)
        else:
            stone.panel(soffit, 'boards', DOWN)
    for s in (-1,1):
        xi = x+r*s
        if palace:
            for t in [-1,1]:
                # The spring meets the throat at both ends of the reveal.
                # Keep corresponding vertices together even after packing.
                for y,Y,edge,near in [(y0,spring,dep,reveal),(y0,spring,reveal,1.4),
                                      (spring,ceiling,reveal,1.4)]:
                    a,b = (dep-edge)/(dep-1.4), (dep-near)/(dep-1.4)
                    v,V = (y-y0)/(ceiling-y0), (Y-y0)/(ceiling-y0)
                    stone.panel([(xi,y,edge*t),(xi,y,near*t),(xi,Y,near*t),(xi,Y,edge*t)],
                                'vault',(-s,0,0),[(a,v),(b,v),(b,V),(a,V)])
            stone.panel([(xi,y0,-1.4),(xi,y0,1.4),(xi,ceiling,1.4),(xi,ceiling,-1.4)],
                        'door',(-s,0,0))
            continue
        for a,b in [(-dep,-1.4),(1.4,dep)]:
            stone.panel([(xi,y0,a),(xi,y0,b),(xi,spring,b),(xi,spring,a)],'vault',(-s,0,0),
                        [(0,0),(.45,0),(.45,1),(0,1)])
        # Doors are opened flat against the reveals. No collision added inside.
        stone.panel([(xi,y0,-1.4),(xi,y0,1.4),(xi,spring,1.4),(xi,spring,-1.4)],'door',(-s,0,0))
    for i in range(n):
        a,b = i*math.pi/n,(i+1)*math.pi/n

        def arc(t,rad,z):
            return (x+math.cos(t)*rad,spring+math.sin(t)*rad,z)

        for s in (-1,1):
            out,z = (0,0,s),dep*s
            p,q = arc(a,r,z),arc(b,r,z)
            panel = [p,q,(q[0],top,z),(p[0],top,z)]
            if palace:
                ashlar(panel, out)
            else:
                stone.panel(panel,'granite',out,[(.5+(u-x)/9,1+(y-top)/5.375) for u,y,z in panel])
            # Pale arch stones and deep radial joints. The middle voussoir projects.
            dz = z+s*(.21 if i==n//2 else .088)
            inner = [arc(a+.003,r,dz),arc(b-.003,r,dz)]
            outer = [arc(b-.003,r+.59,dz),arc(a+.003,r+.59,dz)]
            stone.panel(inner+outer,'wedge' if palace else 'lime' if i%4 else 'stone',out)
            stone.panel([p,q,*inner[::-1]],'grey',(0,-1,0))
            stone.panel([arc(a,r+.59,z),arc(b,r+.59,z),*outer],'grey',(0,1,0))
            if palace:
                u,v = s*reveal, s*dep
                throat = [arc(a,r,u),arc(a,r,v),arc(b,r,v),arc(b,r,u)]
                stone.panel(throat, 'wedge', DOWN)
                # Inside the passage look back at a stone arch, not a void.
                panel = [arc(a,r,u),arc(b,r,u),(q[0],ceiling,u),(p[0],ceiling,u)]
                stone.panel(panel,'vault',(0,0,-s),
                            [(.5+(w-x)/(2*r),(h-y0)/(ceiling-y0)) for w,h,_ in panel])
                solid.panel([arc(a,r+.04,u),arc(a,r+.04,v),arc(b,r+.04,v),arc(b,r+.04,u)],'grey',DOWN)
        if palace:
            continue
        # Preserve a shadow caster behind the lit lining. The near loader
        # excludes emissive primitives from its shadow pass.
        back = dep-.04
        solid.panel([arc(a,r+.04,-back),arc(a,r+.04,back),
                     arc(b,r+.04,back),arc(b,r+.04,-back)],'grey',DOWN)
        for j in range(3):
            u,v = -dep + 2*dep*j/3,-dep + 2*dep*(j+1)/3
            stone.panel([arc(a,r,u),arc(a,r,v),arc(b,r,v),arc(b,r,u)],'vault',DOWN,
                        [(0,0),(.42,0),(.42,.115),(0,.115)])
    if not (palace and bosses):
        return
    for s in (-1,1):
        # Carved crown block, modelled in two bevels to soften the outline.
        cy = spring + r + .315
        def ring(size, dz):
            return [(x+size*math.cos(j*math.pi/4),cy+size*math.sin(j*math.pi/4),s*(dep+dz))
                    for j in range(8)]
        rim, carving = ring(.31,.20), ring(.26,.33)
        for j in range(8):
            a,b = carving[j-1],carving[j]
            stone.panel([rim[j-1],rim[j],b,a], 'stone', (0,0,s))
            face = [a,b,(x,cy,s*(dep+.36))]
            stone.panel(face,'relief',(0,0,s),
                        [(.5+(u-x)/.52,.5+(v-cy)/.52) for u,v,_ in face])


def wall(a,b,z0,z1,top,*,swatch='granite',palace=False):
    low = -2.5
    # Base spans cast the shadow and end precisely at each spring opening.
    core = palace and top == 8.25
    # Above the spring, do not run a hidden return right to the facade.
    # Seen edge-on through a packed join it leaves a dark vertical hairline.
    if core:
        solid.box((a+b)/2,low,0,b-a-.12,4-low,z1-z0-.30,'grey')
    else:
        solid.box((a+b)/2,low,(z0+z1)/2,b-a-.018,top-low-.02,z1-z0-.026,'grey')
    step = (b-a)/math.ceil((b-a)/9)
    for s in (-1,1):
        w,z = (a,z0) if s<0 else (b,z1)
        if palace:
            # Split the two piers at the adjacent springs. A T-junction here
            # lets slivers of the dark shadow shell show through after packing.
            if core:
                d = z-s*.15
                solid.panel([(a,4,d),(b,4,d),(b,top,d),(a,top,d)],'grey',(0,0,s))
                y,Y = [4.3 if abs(u)<3 else 4 for u in (a,b)]
                ashlar([(a,low,z),(b,low,z),(b,Y,z),(a,y,z)], (0,0,s))
                ashlar([(a,y,z),(b,Y,z),(b,top,z),(a,top,z)], (0,0,s))
            else:
                for i in range(math.ceil((b-a)/9)):
                    x = a+i*step
                    if swatch == 'flank':
                        # Twenty-two modules per bay. Only the bay next to a
                        # projecting tower uses the darker first module.
                        near = min(abs(x),abs(x+step)) < 24.01
                        u,v = (0,22/23) if near else (1/23,1)
                    else:
                        u,v = 0,step/9
                    if a < 0:
                        u,v = v,u
                    stone.panel([(x,low,z),(x+step,low,z),(x+step,top,z),(x,top,z)],
                                swatch,(0,0,s),[(u,0),(v,0),(v,1),(u,1)])
            if abs(w)>10:
                width = .69 if swatch == 'granite' else 1
                stone.panel([(w,low,z0),(w,low,z1),(w,top,z1),(w,top,z0)],swatch,(s,0,0),
                            [(0,0),(width,0),(width,1),(0,1)])
            continue
        for j in range(2):
            y = low + j*(top-low)/2
            Y = y+(top-low)/2
            for i in range(math.ceil((b-a)/9)):
                x = a+i*step
                stone.panel([(x,y,z),(x+step,y,z),(x+step,Y,z),(x,Y,z)],swatch,(0,0,s),
                            [(0,0),(step/9,0),(step/9,1),(0,1)])
            if abs(w) > 10:
                stone.panel([(w,y,z0),(w,y,z1),(w,Y,z1),(w,Y,z0)],swatch,(s,0,0))


def base():
    # Preserve the 5.6 / 4 m walk-throughs. Step back in plan at the two
    # shoulders of the measured stone base instead of extending a flat facade.
    portal(0,2.8,4.3,palace=True)
    for side in (-1,1):
        portal(7.8*side,2.,4.,palace=True)
        for x0,x1,z0,z1,top in [
            (2.8,5.8,-5.74,5.74,8.25),(9.8,15.7,-5.74,5.74,8.25),
            (15.7,19.85,-5.45,1.55,6.96),(19.85,24,-5.32,-.84,6.25),
            (24,64,-3.6,-.4,5.2)
        ]:
            a,b = sorted([x0*side,x1*side])
            wall(a,b,z0,z1,top,palace=True,swatch='flank' if x0 == 24 else 'granite')
        for x0,x1,y,z,r in [(15.7,19.85,6.96,-1.95,3.76),(19.85,24,6.25,-3.08,2.5),(24,64,5.2,-2,2)]:
            solid.box((x0+x1)*side/2,y-.05,z,x1-x0,.21,2*r-.25,'tileedge')
            for sign in (-1,1):
                for i in range(math.ceil((x1-x0)/4)):
                    a = (x0+i*4)*side
                    b = min(x0+(i+1)*4,x1)*side
                    solid.panel([(a,y+.15,z+sign*r),(b,y+.15,z+sign*r),(b,y+.68,z),(a,y+.68,z)],'tile',UP)
                    lip = z+sign*r
                    solid.panel([(a,y-.08,lip),(b,y-.08,lip),(b,y+.15,lip),(a,y+.15,lip)],
                                'edge',(0,0,sign),[(0,.51),(1,.51),(1,1),(0,1)])
                x = x1*side
                solid.panel([(x,y+.15,z),(x,y+.15,z+sign*r),(x,y+.68,z)],'tileedge',(side,0,0))
            solid.box((x0+x1)*side/2,y+.6,z,x1-x0,.2,.26,'cap')
        z = side*5.8
        for j in range(13):
            x = (j-6)*2.32
            stone.panel([(x-1.16,8.19,z),(x+1.16,8.19,z),(x+1.16,9.36,z),(x-1.16,9.36,z)],
                        'grille' if j in (2,6,10) else 'rail',(0,0,side))
        for x in (-11.5,-6.2,-2.5,2.5,6.2,11.5):
            stone.rod((x,7.92,z-side*.17),(x,7.83,z+side*.53),'stone',.18,8)
            stone.rod((x,7.83,z+side*.44),(x,7.83,z+side*.54),'lime',.21,8)
            u = z+side*.54
            ring = [(x+.21*math.cos(j*math.pi/4),7.83+.21*math.sin(j*math.pi/4),u) for j in range(8)]
            for j in range(8):
                face = [ring[j-1],ring[j],(x,7.83,u)]
                stone.panel(face,'spout',(0,0,side),
                            [(.5+(a-x)/.42,.5+(b-7.83)/.42) for a,b,_ in face])
        for x in (-15.15,15.15):
            stone.box(x,8.12,z,.61,1.27,.66,'stone')
        solid.box(0,9.34,z,31.6,.16,.69,'tileedge')
        x = side*15.72
        for j in range(5):
            a = (j-2.5)*2.32
            stone.panel([(x,8.24,a),(x,8.24,a+2.32),(x,9.36,a+2.32),(x,9.36,a)],
                        'grille' if j==2 else 'rail',(side,0,0))
        solid.box(x,9.34,0,.38,.16,11.6,'tileedge')
    solid.box(0,8.22,0,31.4,1.12,11.5,'tileedge')
    solid.box(0,9.34,0,31.4,.12,11.6,'cap')


def pavilion(y, hx, hz, beam):
    """The two three-bay floors have paired painted beams and projecting bracket arms."""
    solid.box(0,y,0,hx*2,beam-y,2*hz,'dark')
    for short in [False,True]:
        w,d = (hz,hx) if short else (hx,hz)
        bays = 2 if short else 3
        for s in (-1,1):
            def local(u,dy,v):
                return (s*v,y+dy,u) if short else (u,y+dy,s*v)

            def block(u,h,v,a,b,c,key):
                if key != 'arm':
                    x0,y0,z0 = local(u,h,v)
                    wood.box(x0,y0,z0,c if short else a,b,a if short else c,key)
                    return
                # The arm begins inside the pavilion. Paint its end face directly.
                x1,x2,z1,z2 = u-a/2,u+a/2,d+.04,v+c/2
                wood.panel([local(x1,h,z2),local(x2,h,z2),local(x2,h+b,z2),local(x1,h+b,z2)],
                           'lotus',front)
                for side in [-1,1]:
                    x = x1 if side < 0 else x2
                    wood.panel([local(x,h,z1),local(x,h,z2),local(x,h+b,z2),local(x,h+b,z1)],
                               'barge',(0,0,side) if short else (side,0,0))
                    y0 = h if side < 0 else h+b
                    wood.panel([local(x1,y0,z1),local(x2,y0,z1),local(x2,y0,z2),local(x1,y0,z2)],
                               'jade',(0,side,0))

            front = (s,0,0) if short else (0,0,s)
            for j in range(bays+1):
                u = -w + 2*w*j/bays
                if not short or j not in (0,bays):
                    wood.rod(local(u,0,d),local(u,beam-y,d),'red',.34 if not short else .25,10)
                if j==bays:
                    break
                for k in range(4 if not short else 2):
                    n = 4 if not short else 2
                    span = 2*w/(bays*n)
                    t = u+span*k
                    for mat,h,H in [('lattice',.08,.91),('beam',.91,1.48)]:
                        a,b = (k%2)/2,(k%2+1)/2
                        coords = [(a,0),(b,0),(b,1),(a,1)] if mat=='beam' else None
                        wood.panel([local(t,h,d+.04),local(t+span,h,d+.04),
                                    local(t+span,H,d+.04),local(t,H,d+.04)],mat,front,coords)
                    block(t,.08,d+.065,.1,.83,.14,'red')
            block(0,.86,d+.16,w*2+.16,.09,.26,'jade')
            # Dancheong capitals: alternating balustrade and projecting crossbars.
            spans = 6 if short else 15
            for j in range(spans+1):
                u = w*(2*j/spans-1)
                if j<spans:
                    v = u+2*w/spans
                    wood.panel([local(u,1.48,d+.04),local(v,1.48,d+.04),
                                local(v,beam-y,d+.04),local(u,beam-y,d+.04)],'capital',front)
                block(u,1.38,d+.25,.43,.27,.46,'capital')
                for k in range(3):
                    h = 1.65+k*.29
                    block(u,h,d+.31+k*.16,.32,.2,.95+k*.45,'arm')
                    block(u,h+.2,d+.73+k*.35,.76+k*.2,.1,.21,'red' if k==1 else 'mint')
            block(0,beam-y-.23,d+1.58,w*2+.86,.23,.33,'barge')


def guardian(pos, forward, h, beak):
    """Small seated silhouettes along a hip. The heads face the eaves."""
    f = Vector(forward).normalized()
    cross = f.cross(Vector(UP))
    prev = None
    for dx,y,r in [(-.1,0,.30),(-.14,.3,.35),(.02,.58,.20),
                   (beak,.73,.28),(.02,.98,.13),(-.1,1.16,0)]:
        c = pos + h*(dx*f + y*Vector(UP))
        ring = [c + h*r*(f*math.cos(t*math.tau/5) + .72*cross*math.sin(t*math.tau/5)) for t in range(5)]
        if prev:
            for j in range(5):
                face = [prev[j-1],prev[j],ring[j]]
                if r:
                    face.append(ring[j-1])
                solid.panel(face,'shadow',prev[j-1]+prev[j]-2*centre)
        prev,centre = ring,c


def roof(y, hx, hz, rise, tx, tz, *, inner=None, rows=None, figures=7, palace=False):
    """Curved hip slopes meet along four upturned lime ridges."""
    def profile(t, v):
        # Concave beams and rising corners, shared by both adjoining slopes.
        return y + rise*(.45*v+.55*v*v) + (1.13-.69*v)*abs(t)**4

    def point(t, v, short, s):
        w,d = hx+(tx-hx)*v, hz+(tz-hz)*v
        h = profile(t,v)
        if short and not tz:
            h += (profile(1,v)-h)*v
        return Vector((s*w,h,t*d) if short else (t*w,h,s*d))

    # Close the inside against the pavilion. Without the return, a low side
    # view can see sky through the corners between columns and rafters.
    iw,idp = inner or (hx - 5.1, hz - 2.8)
    solid.box(0,y-.57,0,2*iw,.15,2*idp,'dark')
    for short in (False,True):
        strips = (rows or (12 if tz else 11,5))[int(short)]
        for side in (-1,1):
            def p(t,v):
                return point(t,v,short,side)

            out = Vector((side,0,0) if short else (0,0,side))
            for i in range(strips):
                a,b = 2*i/strips-1,2*(i+1)/strips-1
                for j in range(4):
                    k,l = j/4,(j+1)/4
                    solid.panel([p(a,k),p(b,k),p(b,l),p(a,l)],'tile',UP,[(0,k),(1,k),(1,l),(0,l)])
                # Tilted underside with individually painted rafter ends.
                l0,l1 = p(a,0),p(b,0)
                m0,m1 = l0-Vector((0,.26,0)),l1-Vector((0,.26,0))
                d0,d1 = m0-Vector((0,.24,0)),m1-Vector((0,.24,0))
                solid.panel([m0,m1,l1,l0],'edge' if palace else 'tileedge',out)
                e0,e1 = [p(t,.36)-Vector((0,1.44,0)) for t in (a,b)]
                f0,f1 = [(side*iw,y-.57,t*idp) if short else (t*iw,y-.57,side*idp) for t in (a,b)]
                solid.panel([e0,e1,f1,f0],'rafters',DOWN)
                if palace:
                    # The upper row projects beyond a second line of painted
                    # rafter ends. Join strips exactly at the curved hips.
                    c0,c1 = d0.lerp(e0,.34),d1.lerp(e1,.34)
                    q0,q1 = c0-Vector((0,.23,0)),c1-Vector((0,.23,0))
                    wood.panel([m0,m1,c1,c0],'rafters',DOWN)
                    wood.panel([q0,q1,c1,c0],'ends',out)
                    wood.panel([q0,q1,e1,e0],'rafters',DOWN)
                    continue
                wood.panel([d0,d1,m1,m0],'barge',out)
                wood.panel([d0,d1,e1,e0],'rafters',DOWN)
                for j in range(8):
                    t = a+(j+.5)*(b-a)/8
                    c = p(t,0)+out*.02
                    x = Vector((0,0,.106) if short else (.106,0,0))
                    wood.panel([c-x-Vector((0,.45,0)),c+x-Vector((0,.45,0)),
                                c+x-Vector((0,.25,0)),c-x-Vector((0,.25,0))],'lotus',out)
            # Parallel barrel tile ridges terminate at the diagonal hip.
            edge,peak = (hz,tz) if short else (hx,tx)
            def rib(u,v):
                width = max(.001,edge+(peak-edge)*v)
                return p(max(-1,min(1,u/width)),v)

            for j in range(1,strips*8):
                x = edge*(2*j/(strips*8)-1)
                end = min(1,(edge-abs(x))/(edge-peak))
                for k in range(4):
                    a,b = k/4,min((k+1)/4,end)
                    if b<=a:
                        break
                    for sign in (-1,1):
                        w = x+sign*.11
                        u = Vector((0,.09,0))
                        solid.panel([rib(w,a),rib(x,a)+u,rib(x,b)+u,rib(w,b)],'cap',UP)
            if short:
                continue
            for sg in (-1,1):
                # Plastered hip crest with a dark tiled crown. Small paired
                # silhouettes stand on the crest, in decreasing sizes.
                for j in range(9):
                    a,b = p(sg,j/9),p(sg,(j+1)/9)
                    for offset,r,col in [(.14,.21,'lime'),(.34,.095,'tileedge')]:
                        yoff = Vector((0,offset,0))
                        (stone if col=='lime' else solid).rod(a+yoff,b+yoff,col,r)
                for j in range(figures):
                    a = p(sg,.045+j*.061)
                    guardian(a+Vector((0,.38,0)),(sg*(hx-tx),0,side*(hz-tz)),
                             .31+.019*j,.31 if j%2 else .15)
    if not tz:
        for i in range(18):
            a,b = point(2*i/18-1,1,False,1),point(2*(i+1)/18-1,1,False,1)
            for s in (-1,1):
                p,q = a+Vector((0,0,s*.19)),b+Vector((0,0,s*.19))
                stone.panel([p,q,q+Vector((0,.59,0)),p+Vector((0,.59,0))],'lime',(0,0,s))
            solid.rod(a+Vector((0,.64,0)),b+Vector((0,.64,0)),'cap',.25)
        for s in (-1,1):
            solid.box(s*tx,y+rise+.33,0,.53,.72,.62,'cap')
            guardian(Vector((s*tx,y+rise+.95,0)),(s,0,0),.70,.35)


def build():
    # Keep a cool trace of the painted green in the warm evening wash.
    stone.emission = (.88, .69, .46)
    wood.emission = (1., .89, .65)
    base()
    pavilion(9.44,12.05,4.5,12.37)
    roof(12.86,17.75,7.76,1.77,11.16,3.50,palace=True)
    pavilion(14.33,11.1,3.64,17.32)
    roof(17.80,16.55,6.93,3.21,8.47,0,palace=True)
    solid.box(0,15.55,5.19,5.20,1.70,.31,'dark')
    gilt.panel([(-2.54,15.57,5.37),(2.54,15.57,5.37),(2.54,17.21,5.37),(-2.54,17.21,5.37)],'plaque',(0,0,1))


def palace_artwork():
    # Other gate generators import artwork(). Keep their UV layout intact.
    sys.dont_write_bytecode = True
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    from gwanghwamun_paint import finish
    return finish(artwork(), UV)


def export(*, model=build, paint=palace_artwork, output=OUT, yaw=0):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    with tempfile.TemporaryDirectory() as temp:
        path = Path(temp)
        atlas = path/'gate.png'
        paint().save(atlas)
        tex = bpy.data.images.load(str(atlas))
        model()
        for group in (solid,stone,wood,gilt):
            group.build(tex, yaw)
        raw = path/'gate.glb'
        bpy.ops.export_scene.gltf(filepath=str(raw),export_format='GLB',export_yup=True,
                                  export_animations=False,export_cameras=False,export_lights=False)
        subprocess.run([ROOT/'node_modules/.bin/gltfpack','-i',raw,'-o',output,
                        '-km','-vp','16','-vt','14','-vn','8'],check=True)


if __name__ == '__main__':
    export()
